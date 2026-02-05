/* global describe, it, expect, jest, beforeEach */
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import { WebSocketGatewayService } from './websocket.gateway';
import { WebSocketEvent, WebSocketRoom } from './websocket.types';

function createMockSocket(
  overrides: Partial<{
    id: string;
    handshake: {
      headers: Record<string, string>;
      query: Record<string, string>;
    };
    emit: jest.Mock;
    disconnect: jest.Mock;
    join: jest.Mock;
    leave: jest.Mock;
  }> = {},
) {
  return {
    id: 'socket-1',
    handshake: {
      headers: {} as Record<string, string>,
      query: {} as Record<string, string>,
    },
    emit: jest.fn(),
    disconnect: jest.fn(),
    join: jest.fn().mockResolvedValue(undefined),
    leave: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as ReturnType<typeof createMockSocket> & {
    user?: {
      id: string;
      email: string;
      tenantId: string;
      roles: string[];
      permissions: string[];
    };
  };
}

function createMockServer() {
  return {
    to: jest.fn().mockReturnThis(),
    emit: jest.fn(),
  };
}

describe('WebSocketGatewayService', () => {
  let gateway: WebSocketGatewayService;
  let jwtService: jest.Mocked<Pick<JwtService, 'verifyAsync'>>;
  let configService: jest.Mocked<Pick<ConfigService, 'get'>>;
  let mockServer: ReturnType<typeof createMockServer>;

  beforeEach(() => {
    jwtService = {
      verifyAsync: jest.fn(),
    };
    configService = {
      get: jest.fn().mockReturnValue('test-secret'),
    };
    mockServer = createMockServer();
    gateway = new WebSocketGatewayService(
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
    );
    gateway.server = mockServer as any;
  });

  describe('handleConnection', () => {
    it('disconnects client when no token is provided', async () => {
      const client = createMockSocket({
        handshake: { headers: {}, query: {} },
      });

      await gateway.handleConnection(client as any);

      expect(client.emit).toHaveBeenCalledWith(
        WebSocketEvent.ERROR,
        expect.objectContaining({
          message: 'Authentication required',
          code: 'AUTH_REQUIRED',
        }),
      );
      expect(client.disconnect).toHaveBeenCalled();
    });

    it('disconnects client when token is invalid', async () => {
      const client = createMockSocket({
        handshake: {
          headers: { authorization: 'Bearer invalid-token' },
          query: {},
        },
      });
      (jwtService.verifyAsync as jest.Mock).mockRejectedValue(
        new Error('Invalid'),
      );

      await gateway.handleConnection(client as any);

      expect(client.emit).toHaveBeenCalledWith(
        WebSocketEvent.ERROR,
        expect.objectContaining({
          message: 'Invalid token',
          code: 'INVALID_TOKEN',
        }),
      );
      expect(client.disconnect).toHaveBeenCalled();
    });

    it('authenticates client and joins tenant room when token is valid', async () => {
      const client = createMockSocket({
        handshake: {
          headers: { authorization: 'Bearer valid-token' },
          query: {},
        },
      });
      const payload = {
        sub: 'user-1',
        email: 'user@test.com',
        tenantId: 'tenant-1',
        roles: ['admin'],
        permissions: [],
      };
      (jwtService.verifyAsync as jest.Mock).mockResolvedValue(payload);

      await gateway.handleConnection(client as any);

      expect(client.user).toEqual({
        id: 'user-1',
        email: 'user@test.com',
        tenantId: 'tenant-1',
        roles: ['admin'],
        permissions: [],
      });
      expect(client.join).toHaveBeenCalledWith(
        WebSocketRoom.tenant('tenant-1'),
      );
      expect(client.emit).toHaveBeenCalledWith(
        WebSocketEvent.CONNECTED,
        expect.objectContaining({
          socketId: client.id,
          userId: 'user-1',
          tenantId: 'tenant-1',
        }),
      );
      expect(gateway.getConnectedClientsCount()).toBe(1);
    });

    it('extracts token from query when not in Authorization header', async () => {
      const client = createMockSocket({
        handshake: {
          headers: {},
          query: { token: 'query-token' },
        },
      });
      (jwtService.verifyAsync as jest.Mock).mockResolvedValue({
        sub: 'u',
        email: 'e@e.com',
        tenantId: 't1',
        roles: [],
        permissions: [],
      });

      await gateway.handleConnection(client as any);

      expect(jwtService.verifyAsync).toHaveBeenCalledWith(
        'query-token',
        expect.any(Object),
      );
    });
  });

  describe('handleDisconnect', () => {
    it('removes client from connected clients', async () => {
      const client = createMockSocket({
        handshake: { headers: { authorization: 'Bearer t' }, query: {} },
      });
      (jwtService.verifyAsync as jest.Mock).mockResolvedValue({
        sub: 'u',
        email: 'e@e.com',
        tenantId: 't1',
        roles: [],
        permissions: [],
      });
      await gateway.handleConnection(client as any);
      expect(gateway.getConnectedClientsCount()).toBe(1);

      gateway.handleDisconnect(client as any);

      expect(gateway.getConnectedClientsCount()).toBe(0);
    });
  });

  describe('handleJoinRoom', () => {
    it('returns error when client is not authenticated', async () => {
      const client = createMockSocket();
      (client as any).user = undefined;

      const result = await gateway.handleJoinRoom(client as any, {
        room: 'tenant:t1:kitchen',
      });

      expect(result).toEqual({ success: false, error: 'Not authenticated' });
    });

    it('denies access when room does not belong to client tenant', async () => {
      const client = createMockSocket();
      (client as any).user = {
        id: 'u',
        email: 'e',
        tenantId: 'tenant-1',
        roles: [],
        permissions: [],
      };

      const result = await gateway.handleJoinRoom(client as any, {
        room: 'tenant:other-tenant:kitchen',
      });

      expect(result).toEqual({
        success: false,
        error: 'Access denied to this room',
      });
      expect(client.join).not.toHaveBeenCalled();
    });

    it('allows join when room starts with tenant prefix', async () => {
      const client = createMockSocket();
      (client as any).user = {
        id: 'u',
        email: 'e',
        tenantId: 'tenant-1',
        roles: [],
        permissions: [],
      };

      const result = await gateway.handleJoinRoom(client as any, {
        room: 'tenant:tenant-1:kitchen',
      });

      expect(result).toEqual({
        success: true,
        room: 'tenant:tenant-1:kitchen',
      });
      expect(client.join).toHaveBeenCalledWith('tenant:tenant-1:kitchen');
    });
  });

  describe('emit methods', () => {
    it('emitToTenant sends to tenant room', () => {
      gateway.emitToTenant('t1', 'test:event', { foo: 1 });
      expect(mockServer.to).toHaveBeenCalledWith('tenant:t1');
      expect(mockServer.emit).toHaveBeenCalledWith('test:event', { foo: 1 });
    });

    it('emitToKitchen sends to kitchen room', () => {
      gateway.emitToKitchen('t1', 'kitchen:event', {});
      expect(mockServer.to).toHaveBeenCalledWith('tenant:t1:kitchen');
      expect(mockServer.emit).toHaveBeenCalledWith('kitchen:event', {});
    });

    it('emitToOrder sends to order room', () => {
      gateway.emitToOrder('t1', 'order-1', 'order:event', {});
      expect(mockServer.to).toHaveBeenCalledWith('tenant:t1:order:order-1');
      expect(mockServer.emit).toHaveBeenCalledWith('order:event', {});
    });

    it('emitToUser sends to user room', () => {
      gateway.emitToUser('user-1', 'user:event', {});
      expect(mockServer.to).toHaveBeenCalledWith('user:user-1');
      expect(mockServer.emit).toHaveBeenCalledWith('user:event', {});
    });

    it('broadcast sends to all', () => {
      gateway.broadcast('global', {});
      expect(mockServer.emit).toHaveBeenCalledWith('global', {});
    });
  });

  describe('getConnectedClientsByTenant', () => {
    it('returns only clients for given tenant', async () => {
      const c1 = createMockSocket({
        id: 's1',
        handshake: { headers: { authorization: 'Bearer token1' }, query: {} },
      });
      const c2 = createMockSocket({
        id: 's2',
        handshake: { headers: { authorization: 'Bearer token2' }, query: {} },
      });
      (jwtService.verifyAsync as jest.Mock)
        .mockResolvedValueOnce({
          sub: 'u1',
          email: 'e1',
          tenantId: 't1',
          roles: [],
          permissions: [],
        })
        .mockResolvedValueOnce({
          sub: 'u2',
          email: 'e2',
          tenantId: 't2',
          roles: [],
          permissions: [],
        });
      await gateway.handleConnection(c1 as any);
      await gateway.handleConnection(c2 as any);

      const t1Clients = gateway.getConnectedClientsByTenant('t1');
      expect(t1Clients).toHaveLength(1);
      expect(t1Clients[0].user?.tenantId).toBe('t1');
    });
  });
});
