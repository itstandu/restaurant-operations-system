// WebSocket event names
export const WebSocketEvent = {
  // Connection events
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  ERROR: 'error',

  // Room events
  JOIN_ROOM: 'join:room',
  LEAVE_ROOM: 'leave:room',

  // Order events
  ORDER_CREATED: 'order:created',
  ORDER_UPDATED: 'order:updated',
  ORDER_STATUS_CHANGED: 'order:status_changed',
  ORDER_ITEM_ADDED: 'order:item_added',
  ORDER_ITEM_REMOVED: 'order:item_removed',
  ORDER_CANCELLED: 'order:cancelled',
  ORDER_COMPLETED: 'order:completed',
  ORDER_PAID: 'order:paid',

  // Kitchen events
  KITCHEN_NEW_ORDER: 'kitchen:new_order',
  KITCHEN_ITEM_STATUS_CHANGED: 'kitchen:item_status_changed',
  KITCHEN_ORDER_READY: 'kitchen:order_ready',

  // Payment events
  PAYMENT_CREATED: 'payment:created',
  PAYMENT_COMPLETED: 'payment:completed',

  // Table events
  TABLE_STATUS_CHANGED: 'table:status_changed',

  // Notification events
  NOTIFICATION: 'notification',
  NOTIFICATION_READ: 'notification:read',
  NOTIFICATION_CLEAR: 'notification:clear',
} as const;

export type WebSocketEventType =
  (typeof WebSocketEvent)[keyof typeof WebSocketEvent];

// Room naming conventions
export const WebSocketRoom = {
  tenant: (tenantId: string) => `tenant:${tenantId}`,
  kitchen: (tenantId: string) => `tenant:${tenantId}:kitchen`,
  orders: (tenantId: string) => `tenant:${tenantId}:orders`,
  order: (tenantId: string, orderId: string) =>
    `tenant:${tenantId}:order:${orderId}`,
  table: (tenantId: string, tableId: string) =>
    `tenant:${tenantId}:table:${tableId}`,
  user: (userId: string) => `user:${userId}`,
} as const;

// Event payloads
export interface OrderEventPayload {
  orderId: string;
  orderNumber: string;
  tenantId: string;
  status?: string;
  previousStatus?: string;
  tableName?: string;
  customerName?: string;
  total?: number;
  itemsCount?: number;
  timestamp: string;
}

export interface OrderItemEventPayload {
  orderId: string;
  orderNumber: string;
  itemId: string;
  menuItemName: string;
  status: string;
  previousStatus?: string;
  tenantId: string;
  timestamp: string;
}

export interface KitchenEventPayload {
  orderId: string;
  orderNumber: string;
  tenantId: string;
  tableName?: string;
  customerName?: string;
  items?: Array<{
    id: string;
    menuItemName: string;
    quantity: number;
    status: string;
    note?: string;
  }>;
  timestamp: string;
}

export interface PaymentEventPayload {
  paymentId: string;
  orderId: string;
  orderNumber: string;
  tenantId: string;
  amount: number;
  method: string;
  status: string;
  timestamp: string;
}

export interface NotificationPayload {
  id: string;
  type:
    | 'order'
    | 'kitchen'
    | 'payment'
    | 'system'
    | 'info'
    | 'warning'
    | 'error';
  title: string;
  message: string;
  data?: Record<string, unknown>;
  tenantId: string;
  userId?: string;
  read: boolean;
  createdAt: string;
}

export interface TableEventPayload {
  tableId: string;
  tableName: string;
  tenantId: string;
  status: string;
  previousStatus?: string;
  orderId?: string;
  timestamp: string;
}
