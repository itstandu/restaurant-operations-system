import { io, type Socket } from 'socket.io-client';

import { sessionStore } from '../session-store';

import { type ConnectionInfo, WebSocketEvent, WebSocketRoom } from './types';

type EventCallback = (data: unknown) => void;

class WebSocketClient {
  private socket: Socket | null = null;
  private eventListeners = new Map<string, Set<EventCallback>>();
  private connectionInfo: ConnectionInfo | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private isManuallyDisconnected = false;

  get isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  get socketId(): string | null {
    return this.socket?.id ?? null;
  }

  connect(): void {
    if (this.socket?.connected) {
      return;
    }

    this.isManuallyDisconnected = false;

    const token = sessionStore.getAccessToken();
    if (!token) {
      return;
    }

    // Connect to API server (same origin or configured URL)
    const apiUrl =
      typeof window !== 'undefined'
        ? window.location.origin.replace(':3333', ':8080')
        : 'http://localhost:8080';

    this.socket = io(apiUrl, {
      auth: {
        token,
      },
      query: {
        token,
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
      withCredentials: true,
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      this.reconnectAttempts = 0;
      this.emit('connection:status', { connected: true });
    });

    this.socket.on('disconnect', (reason) => {
      this.connectionInfo = null;
      this.emit('connection:status', { connected: false, reason });
    });

    this.socket.on('connect_error', (error) => {
      this.reconnectAttempts++;
      this.emit('connection:error', { error: error.message });
    });

    this.socket.on(WebSocketEvent.CONNECTED, (data: ConnectionInfo) => {
      this.connectionInfo = data;
      this.emit(WebSocketEvent.CONNECTED, data);

      // Auto-join kitchen room if needed
      this.joinRoom(WebSocketRoom.kitchen(data.tenantId));
    });

    this.socket.on(WebSocketEvent.ERROR, (data) => {
      this.emit(WebSocketEvent.ERROR, data);
    });

    // Forward all events to registered listeners
    const allEvents = Object.values(WebSocketEvent);
    allEvents.forEach((event) => {
      this.socket?.on(event, (data) => {
        this.emit(event, data);
      });
    });

    // Handle ping/pong for heartbeat
    this.socket.on('pong', (data) => {
      this.emit('pong', data);
    });
  }

  disconnect(): void {
    this.isManuallyDisconnected = true;
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.connectionInfo = null;
    this.eventListeners.clear();
  }

  reconnect(): void {
    this.disconnect();
    this.connect();
  }

  // Room management
  joinRoom(
    room: string,
  ): Promise<{ success: boolean; room?: string; error?: string }> {
    return new Promise((resolve) => {
      if (!this.socket?.connected) {
        resolve({ success: false, error: 'Not connected' });
        return;
      }

      this.socket.emit(
        WebSocketEvent.JOIN_ROOM,
        { room },
        (response: { success: boolean; room?: string; error?: string }) => {
          resolve(response);
        },
      );
    });
  }

  leaveRoom(room: string): Promise<{ success: boolean; room?: string }> {
    return new Promise((resolve) => {
      if (!this.socket?.connected) {
        resolve({ success: false });
        return;
      }

      this.socket.emit(
        WebSocketEvent.LEAVE_ROOM,
        { room },
        (response: { success: boolean; room?: string }) => {
          resolve(response);
        },
      );
    });
  }

  // Event subscription
  on(event: string, callback: EventCallback): () => void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.add(callback);
    }

    // Return unsubscribe function
    return () => {
      this.eventListeners.get(event)?.delete(callback);
    };
  }

  off(event: string, callback?: EventCallback): void {
    if (callback) {
      this.eventListeners.get(event)?.delete(callback);
    } else {
      this.eventListeners.delete(event);
    }
  }

  private emit(event: string, data: unknown): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach((callback) => {
        try {
          callback(data);
        } catch {}
      });
    }
  }

  // Utility
  ping(): void {
    this.socket?.emit('ping');
  }

  getConnectionInfo(): ConnectionInfo | null {
    return this.connectionInfo;
  }
}

// Singleton instance
export const wsClient = new WebSocketClient();

export default wsClient;
