'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { wsClient } from '@/lib/websocket/client';
import type { ConnectionInfo } from '@/lib/websocket/types';

interface UseWebSocketOptions {
  autoConnect?: boolean;
}

interface UseWebSocketReturn {
  isConnected: boolean;
  connectionInfo: ConnectionInfo | null;
  connect: () => void;
  disconnect: () => void;
  reconnect: () => void;
  joinRoom: (room: string) => Promise<{ success: boolean; error?: string }>;
  leaveRoom: (room: string) => Promise<{ success: boolean }>;
}

export function useWebSocket(
  options: UseWebSocketOptions = {},
): UseWebSocketReturn {
  const { autoConnect = true } = options;
  const [isConnected, setIsConnected] = useState(wsClient.isConnected);
  const [connectionInfo, setConnectionInfo] = useState<ConnectionInfo | null>(
    wsClient.getConnectionInfo(),
  );

  useEffect(() => {
    // Set up connection status listener
    const unsubscribeStatus = wsClient.on(
      'connection:status',
      (data: unknown) => {
        const { connected } = data as { connected: boolean };
        setIsConnected(connected);
        if (!connected) {
          setConnectionInfo(null);
        }
      },
    );

    const unsubscribeConnected = wsClient.on('connected', (data: unknown) => {
      setConnectionInfo(data as ConnectionInfo);
    });

    // Auto-connect if enabled
    if (autoConnect && !wsClient.isConnected) {
      wsClient.connect();
    }

    return () => {
      unsubscribeStatus();
      unsubscribeConnected();
    };
  }, [autoConnect]);

  const connect = useCallback(() => {
    wsClient.connect();
  }, []);

  const disconnect = useCallback(() => {
    wsClient.disconnect();
  }, []);

  const reconnect = useCallback(() => {
    wsClient.reconnect();
  }, []);

  const joinRoom = useCallback((room: string) => wsClient.joinRoom(room), []);

  const leaveRoom = useCallback((room: string) => wsClient.leaveRoom(room), []);

  return {
    isConnected,
    connectionInfo,
    connect,
    disconnect,
    reconnect,
    joinRoom,
    leaveRoom,
  };
}

// Hook for subscribing to specific WebSocket events
export function useWebSocketEvent<T = unknown>(
  event: string,
  callback: (data: T) => void,
): void {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    const handler = (data: unknown) => {
      callbackRef.current(data as T);
    };

    const unsubscribe = wsClient.on(event, handler);

    return () => {
      unsubscribe();
    };
  }, [event]);
}

// Hook for order-related events
export function useOrderEvents(callbacks: {
  onOrderCreated?: (data: unknown) => void;
  onOrderUpdated?: (data: unknown) => void;
  onOrderStatusChanged?: (data: unknown) => void;
  onOrderCancelled?: (data: unknown) => void;
  onOrderCompleted?: (data: unknown) => void;
  onOrderPaid?: (data: unknown) => void;
}): void {
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const unsubscribers: (() => void)[] = [];

    if (callbacksRef.current.onOrderCreated) {
      unsubscribers.push(
        wsClient.on('order:created', callbacksRef.current.onOrderCreated),
      );
    }
    if (callbacksRef.current.onOrderUpdated) {
      unsubscribers.push(
        wsClient.on('order:updated', callbacksRef.current.onOrderUpdated),
      );
    }
    if (callbacksRef.current.onOrderStatusChanged) {
      unsubscribers.push(
        wsClient.on(
          'order:status_changed',
          callbacksRef.current.onOrderStatusChanged,
        ),
      );
    }
    if (callbacksRef.current.onOrderCancelled) {
      unsubscribers.push(
        wsClient.on('order:cancelled', callbacksRef.current.onOrderCancelled),
      );
    }
    if (callbacksRef.current.onOrderCompleted) {
      unsubscribers.push(
        wsClient.on('order:completed', callbacksRef.current.onOrderCompleted),
      );
    }
    if (callbacksRef.current.onOrderPaid) {
      unsubscribers.push(
        wsClient.on('order:paid', callbacksRef.current.onOrderPaid),
      );
    }

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, []);
}

// Hook for kitchen-related events
export function useKitchenEvents(callbacks: {
  onNewOrder?: (data: unknown) => void;
  onItemStatusChanged?: (data: unknown) => void;
  onOrderReady?: (data: unknown) => void;
}): void {
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const unsubscribers: (() => void)[] = [];

    if (callbacksRef.current.onNewOrder) {
      unsubscribers.push(
        wsClient.on('kitchen:new_order', callbacksRef.current.onNewOrder),
      );
    }
    if (callbacksRef.current.onItemStatusChanged) {
      unsubscribers.push(
        wsClient.on(
          'kitchen:item_status_changed',
          callbacksRef.current.onItemStatusChanged,
        ),
      );
    }
    if (callbacksRef.current.onOrderReady) {
      unsubscribers.push(
        wsClient.on('kitchen:order_ready', callbacksRef.current.onOrderReady),
      );
    }

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, []);
}

// Hook for payment-related events
export function usePaymentEvents(callbacks: {
  onPaymentCreated?: (data: unknown) => void;
  onPaymentCompleted?: (data: unknown) => void;
}): void {
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const unsubscribers: (() => void)[] = [];

    if (callbacksRef.current.onPaymentCreated) {
      unsubscribers.push(
        wsClient.on('payment:created', callbacksRef.current.onPaymentCreated),
      );
    }
    if (callbacksRef.current.onPaymentCompleted) {
      unsubscribers.push(
        wsClient.on(
          'payment:completed',
          callbacksRef.current.onPaymentCompleted,
        ),
      );
    }

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, []);
}
