'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { wsClient } from '@/lib/websocket/client';
import {
  type ConnectionInfo,
  type NotificationPayload,
  WebSocketEvent,
} from '@/lib/websocket/types';

interface WebSocketContextValue {
  isConnected: boolean;
  connectionInfo: ConnectionInfo | null;
  notifications: NotificationPayload[];
  unreadCount: number;
  connect: () => void;
  disconnect: () => void;
  reconnect: () => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;
}

const WebSocketContext = createContext<WebSocketContextValue | null>(null);

const MAX_NOTIFICATIONS = 50;

export function WebSocketProvider({ children }: { children: ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionInfo, setConnectionInfo] = useState<ConnectionInfo | null>(
    null,
  );
  const [notifications, setNotifications] = useState<NotificationPayload[]>([]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    // Connection status handler
    const unsubStatus = wsClient.on('connection:status', (data: unknown) => {
      const { connected } = data as { connected: boolean };
      setIsConnected(connected);
      if (!connected) {
        setConnectionInfo(null);
      }
    });

    // Connected handler
    const unsubConnected = wsClient.on(
      WebSocketEvent.CONNECTED,
      (data: unknown) => {
        setConnectionInfo(data as ConnectionInfo);
      },
    );

    // Notification handler
    const unsubNotification = wsClient.on(
      WebSocketEvent.NOTIFICATION,
      (data: unknown) => {
        const notification = data as NotificationPayload;
        setNotifications((prev) => {
          const updated = [notification, ...prev].slice(0, MAX_NOTIFICATIONS);
          return updated;
        });
      },
    );

    // Auto-generate notifications from order events
    const unsubOrderCreated = wsClient.on(
      WebSocketEvent.ORDER_CREATED,
      (data: unknown) => {
        const payload = data as {
          orderNumber: string;
          tableName?: string;
          tenantId: string;
        };
        const notification: NotificationPayload = {
          id: `order-${Date.now()}`,
          type: 'order',
          title: 'New Order',
          message: `Order ${payload.orderNumber} received${payload.tableName ? ` for ${payload.tableName}` : ''}`,
          data: payload,
          tenantId: payload.tenantId,
          read: false,
          createdAt: new Date().toISOString(),
        };
        setNotifications((prev) =>
          [notification, ...prev].slice(0, MAX_NOTIFICATIONS),
        );
      },
    );

    const unsubKitchenReady = wsClient.on(
      WebSocketEvent.KITCHEN_ORDER_READY,
      (data: unknown) => {
        const payload = data as {
          orderNumber: string;
          tableName?: string;
          tenantId: string;
        };
        const notification: NotificationPayload = {
          id: `kitchen-${Date.now()}`,
          type: 'kitchen',
          title: 'Order Ready',
          message: `Order ${payload.orderNumber} is ready${payload.tableName ? ` for ${payload.tableName}` : ''}`,
          data: payload,
          tenantId: payload.tenantId,
          read: false,
          createdAt: new Date().toISOString(),
        };
        setNotifications((prev) =>
          [notification, ...prev].slice(0, MAX_NOTIFICATIONS),
        );
      },
    );

    const unsubPaymentCompleted = wsClient.on(
      WebSocketEvent.PAYMENT_COMPLETED,
      (data: unknown) => {
        const payload = data as {
          orderNumber: string;
          amount: number;
          tenantId: string;
        };
        const notification: NotificationPayload = {
          id: `payment-${Date.now()}`,
          type: 'payment',
          title: 'Payment Received',
          message: `Payment of ${payload.amount.toLocaleString()} received for order ${payload.orderNumber}`,
          data: payload,
          tenantId: payload.tenantId,
          read: false,
          createdAt: new Date().toISOString(),
        };
        setNotifications((prev) =>
          [notification, ...prev].slice(0, MAX_NOTIFICATIONS),
        );
      },
    );

    // Initial connection check
    setIsConnected(wsClient.isConnected);
    setConnectionInfo(wsClient.getConnectionInfo());

    return () => {
      unsubStatus();
      unsubConnected();
      unsubNotification();
      unsubOrderCreated();
      unsubKitchenReady();
      unsubPaymentCompleted();
    };
  }, []);

  const connect = useCallback(() => {
    wsClient.connect();
  }, []);

  const disconnect = useCallback(() => {
    wsClient.disconnect();
  }, []);

  const reconnect = useCallback(() => {
    wsClient.reconnect();
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <WebSocketContext.Provider
      value={{
        isConnected,
        connectionInfo,
        notifications,
        unreadCount,
        connect,
        disconnect,
        reconnect,
        markNotificationRead,
        clearNotifications,
      }}
    >
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocketContext(): WebSocketContextValue {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error(
      'useWebSocketContext must be used within a WebSocketProvider',
    );
  }
  return context;
}
