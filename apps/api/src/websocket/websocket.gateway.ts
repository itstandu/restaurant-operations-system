import { Logger, UseFilters, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import dayjs from 'dayjs';
import { Server, Socket } from 'socket.io';

import { WebSocketExceptionFilter } from './filters/websocket-exception.filter';
import { WebSocketEvent, WebSocketRoom } from './websocket.types';

interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email: string;
    tenantId: string;
    roles: string[];
    permissions: string[];
  };
}

@WebSocketGateway({
  cors: {
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      const isDevelopment = process.env.NODE_ENV !== 'production';
      if (!origin) {
        callback(null, true);
        return;
      }
      if (
        isDevelopment &&
        (origin.startsWith('http://localhost:') ||
          origin.startsWith('http://127.0.0.1:'))
      ) {
        callback(null, true);
        return;
      }
      const corsOrigins =
        process.env.CORS_ORIGINS?.split(',').map((o) => o.trim()) || [];
      const adminUrl = process.env.ADMIN_URL || 'http://localhost:3333';
      if (corsOrigins.includes(origin) || origin === adminUrl) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  },
  namespace: '/',
  transports: ['websocket', 'polling'],
})
@UseFilters(WebSocketExceptionFilter)
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class WebSocketGatewayService
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(WebSocketGatewayService.name);
  private readonly connectedClients = new Map<string, AuthenticatedSocket>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  afterInit() {
    this.logger.log('WebSocket Gateway initialized');
  }

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token = this.extractToken(client);

      if (!token) {
        this.logger.warn(`Client ${client.id} connected without token`);
        client.emit(WebSocketEvent.ERROR, {
          message: 'Authentication required',
          code: 'AUTH_REQUIRED',
        });
        client.disconnect();
        return;
      }

      const payload = await this.verifyToken(token);

      if (!payload) {
        this.logger.warn(`Client ${client.id} has invalid token`);
        client.emit(WebSocketEvent.ERROR, {
          message: 'Invalid token',
          code: 'INVALID_TOKEN',
        });
        client.disconnect();
        return;
      }

      client.user = {
        id: payload.sub,
        email: payload.email,
        tenantId: payload.tenantId,
        roles: payload.roles || [],
        permissions: payload.permissions || [],
      };

      this.connectedClients.set(client.id, client);
      const tenantRoom = WebSocketRoom.tenant(payload.tenantId);
      await client.join(tenantRoom);

      this.logger.log(
        `Client ${client.id} connected (user: ${payload.email}, tenant: ${payload.tenantId})`,
      );

      client.emit(WebSocketEvent.CONNECTED, {
        socketId: client.id,
        userId: payload.sub,
        tenantId: payload.tenantId,
      });
    } catch (error) {
      this.logger.error(`Connection error for client ${client.id}:`, error);
      client.emit(WebSocketEvent.ERROR, {
        message: 'Connection failed',
        code: 'CONNECTION_ERROR',
      });
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.connectedClients.delete(client.id);

    const userEmail = client.user?.email || 'unknown';
    this.logger.log(`Client ${client.id} disconnected (user: ${userEmail})`);
  }

  private extractToken(client: Socket): string | null {
    const authHeader = client.handshake.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.slice(7);
    }

    const queryToken = client.handshake.query.token;
    if (typeof queryToken === 'string') {
      return queryToken;
    }

    const cookies = client.handshake.headers.cookie;
    if (cookies) {
      const accessTokenCookie = cookies
        .split(';')
        .find((c) => c.trim().startsWith('access_token='));
      if (accessTokenCookie) {
        return accessTokenCookie.split('=')[1];
      }
    }

    return null;
  }

  private async verifyToken(token: string): Promise<{
    sub: string;
    email: string;
    tenantId: string;
    roles?: string[];
    permissions?: string[];
  } | null> {
    try {
      const secret = this.configService.get<string>('JWT_SECRET');
      const payload = await this.jwtService.verifyAsync(token, { secret });
      return payload;
    } catch {
      return null;
    }
  }

  @SubscribeMessage(WebSocketEvent.JOIN_ROOM)
  async handleJoinRoom(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { room: string },
  ) {
    if (!client.user) {
      return { success: false, error: 'Not authenticated' };
    }
    const tenantRoomPrefix = `tenant:${client.user.tenantId}`;
    if (!data.room.startsWith(tenantRoomPrefix)) {
      return { success: false, error: 'Access denied to this room' };
    }

    await client.join(data.room);
    this.logger.debug(`Client ${client.id} joined room: ${data.room}`);

    return { success: true, room: data.room };
  }

  @SubscribeMessage(WebSocketEvent.LEAVE_ROOM)
  async handleLeaveRoom(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { room: string },
  ) {
    if (!client.user) {
      return { success: false, error: 'Not authenticated' };
    }
    const tenantRoomPrefix = `tenant:${client.user.tenantId}`;
    if (!data.room.startsWith(tenantRoomPrefix)) {
      return { success: false, error: 'Access denied to this room' };
    }

    await client.leave(data.room);
    this.logger.debug(`Client ${client.id} left room: ${data.room}`);

    return { success: true, room: data.room };
  }

  @SubscribeMessage('ping')
  handlePing() {
    return { event: 'pong', data: { timestamp: dayjs().valueOf() } };
  }

  emitToTenant(tenantId: string, event: string, data: unknown) {
    const room = WebSocketRoom.tenant(tenantId);
    this.server.to(room).emit(event, data);
    this.logger.debug(`Emitted ${event} to tenant room: ${room}`);
  }

  emitToKitchen(tenantId: string, event: string, data: unknown) {
    const room = WebSocketRoom.kitchen(tenantId);
    this.server.to(room).emit(event, data);
    this.logger.debug(`Emitted ${event} to kitchen room: ${room}`);
  }

  emitToOrder(tenantId: string, orderId: string, event: string, data: unknown) {
    const room = WebSocketRoom.order(tenantId, orderId);
    this.server.to(room).emit(event, data);
    this.logger.debug(`Emitted ${event} to order room: ${room}`);
  }

  emitToUser(userId: string, event: string, data: unknown) {
    const room = WebSocketRoom.user(userId);
    this.server.to(room).emit(event, data);
    this.logger.debug(`Emitted ${event} to user room: ${room}`);
  }

  broadcast(event: string, data: unknown) {
    this.server.emit(event, data);
    this.logger.debug(`Broadcast ${event} to all clients`);
  }

  getConnectedClientsCount(): number {
    return this.connectedClients.size;
  }

  getConnectedClientsByTenant(tenantId: string): AuthenticatedSocket[] {
    return Array.from(this.connectedClients.values()).filter(
      (client) => client.user?.tenantId === tenantId,
    );
  }
}
