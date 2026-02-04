import { Injectable, Logger } from '@nestjs/common';

import { OrderItemStatus, OrderStatus } from '../generated/prisma/client';
import {
  KitchenEventPayload,
  NotificationPayload,
  OrderEventPayload,
  OrderItemEventPayload,
  PaymentEventPayload,
  WebSocketEvent,
  WebSocketGatewayService,
} from '../websocket';

type OrderWithDetails = {
  id: string;
  orderNumber: string;
  tenantId: string;
  status: OrderStatus;
  customerName?: string | null;
  total: { toNumber?: () => number } | number;
  table?: { number: string } | null;
  items?: Array<{
    id: string;
    menuItemName: string;
    quantity: number;
    status: OrderItemStatus;
    note?: string | null;
  }>;
};

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(private readonly wsGateway: WebSocketGatewayService) {}

  // === ORDER EVENTS ===

  emitOrderCreated(order: OrderWithDetails) {
    const payload: OrderEventPayload = {
      orderId: order.id,
      orderNumber: order.orderNumber,
      tenantId: order.tenantId,
      status: order.status,
      tableName: order.table?.number,
      customerName: order.customerName || undefined,
      total: this.toNumber(order.total),
      itemsCount: order.items?.length || 0,
      timestamp: new Date().toISOString(),
    };

    this.wsGateway.emitToTenant(
      order.tenantId,
      WebSocketEvent.ORDER_CREATED,
      payload,
    );

    // Also emit to kitchen if order is new
    this.emitKitchenNewOrder(order);

    this.logger.debug(`Emitted order:created for order ${order.orderNumber}`);
  }

  emitOrderStatusChanged(order: OrderWithDetails, previousStatus: OrderStatus) {
    const payload: OrderEventPayload = {
      orderId: order.id,
      orderNumber: order.orderNumber,
      tenantId: order.tenantId,
      status: order.status,
      previousStatus,
      tableName: order.table?.number,
      customerName: order.customerName || undefined,
      total: this.toNumber(order.total),
      itemsCount: order.items?.length || 0,
      timestamp: new Date().toISOString(),
    };

    this.wsGateway.emitToTenant(
      order.tenantId,
      WebSocketEvent.ORDER_STATUS_CHANGED,
      payload,
    );

    // Emit specific events based on status
    if (order.status === OrderStatus.CONFIRMED) {
      this.emitKitchenNewOrder(order);
    } else if (order.status === OrderStatus.READY) {
      this.wsGateway.emitToKitchen(
        order.tenantId,
        WebSocketEvent.KITCHEN_ORDER_READY,
        payload,
      );
    } else if (order.status === OrderStatus.CANCELLED) {
      this.wsGateway.emitToTenant(
        order.tenantId,
        WebSocketEvent.ORDER_CANCELLED,
        payload,
      );
    } else if (order.status === OrderStatus.COMPLETED) {
      this.wsGateway.emitToTenant(
        order.tenantId,
        WebSocketEvent.ORDER_COMPLETED,
        payload,
      );
    } else if (order.status === OrderStatus.PAID) {
      this.wsGateway.emitToTenant(
        order.tenantId,
        WebSocketEvent.ORDER_PAID,
        payload,
      );
    }

    this.logger.debug(
      `Emitted order:status_changed for order ${order.orderNumber}: ${previousStatus} -> ${order.status}`,
    );
  }

  emitOrderUpdated(order: OrderWithDetails) {
    const payload: OrderEventPayload = {
      orderId: order.id,
      orderNumber: order.orderNumber,
      tenantId: order.tenantId,
      status: order.status,
      tableName: order.table?.number,
      customerName: order.customerName || undefined,
      total: this.toNumber(order.total),
      itemsCount: order.items?.length || 0,
      timestamp: new Date().toISOString(),
    };

    this.wsGateway.emitToTenant(
      order.tenantId,
      WebSocketEvent.ORDER_UPDATED,
      payload,
    );

    this.logger.debug(`Emitted order:updated for order ${order.orderNumber}`);
  }

  // === KITCHEN EVENTS ===

  emitKitchenNewOrder(order: OrderWithDetails) {
    const payload: KitchenEventPayload = {
      orderId: order.id,
      orderNumber: order.orderNumber,
      tenantId: order.tenantId,
      tableName: order.table?.number,
      customerName: order.customerName || undefined,
      items: order.items?.map((item) => ({
        id: item.id,
        menuItemName: item.menuItemName,
        quantity: item.quantity,
        status: item.status,
        note: item.note || undefined,
      })),
      timestamp: new Date().toISOString(),
    };

    this.wsGateway.emitToKitchen(
      order.tenantId,
      WebSocketEvent.KITCHEN_NEW_ORDER,
      payload,
    );

    this.logger.debug(
      `Emitted kitchen:new_order for order ${order.orderNumber}`,
    );
  }

  emitKitchenItemStatusChanged(
    order: OrderWithDetails,
    item: {
      id: string;
      menuItemName: string;
      status: OrderItemStatus;
    },
    previousStatus: OrderItemStatus,
  ) {
    const payload: OrderItemEventPayload = {
      orderId: order.id,
      orderNumber: order.orderNumber,
      itemId: item.id,
      menuItemName: item.menuItemName,
      status: item.status,
      previousStatus,
      tenantId: order.tenantId,
      timestamp: new Date().toISOString(),
    };

    this.wsGateway.emitToKitchen(
      order.tenantId,
      WebSocketEvent.KITCHEN_ITEM_STATUS_CHANGED,
      payload,
    );

    // Also emit to tenant room for order list updates
    this.wsGateway.emitToTenant(
      order.tenantId,
      WebSocketEvent.KITCHEN_ITEM_STATUS_CHANGED,
      payload,
    );

    this.logger.debug(
      `Emitted kitchen:item_status_changed for item ${item.menuItemName}: ${previousStatus} -> ${item.status}`,
    );
  }

  // === PAYMENT EVENTS ===

  emitPaymentCreated(payment: {
    id: string;
    orderId: string;
    orderNumber: string;
    tenantId: string;
    amount: number;
    method: string;
    status: string;
  }) {
    const payload: PaymentEventPayload = {
      paymentId: payment.id,
      orderId: payment.orderId,
      orderNumber: payment.orderNumber,
      tenantId: payment.tenantId,
      amount: payment.amount,
      method: payment.method,
      status: payment.status,
      timestamp: new Date().toISOString(),
    };

    this.wsGateway.emitToTenant(
      payment.tenantId,
      WebSocketEvent.PAYMENT_CREATED,
      payload,
    );

    this.logger.debug(
      `Emitted payment:created for order ${payment.orderNumber}`,
    );
  }

  emitPaymentCompleted(payment: {
    id: string;
    orderId: string;
    orderNumber: string;
    tenantId: string;
    amount: number;
    method: string;
    status: string;
  }) {
    const payload: PaymentEventPayload = {
      paymentId: payment.id,
      orderId: payment.orderId,
      orderNumber: payment.orderNumber,
      tenantId: payment.tenantId,
      amount: payment.amount,
      method: payment.method,
      status: payment.status,
      timestamp: new Date().toISOString(),
    };

    this.wsGateway.emitToTenant(
      payment.tenantId,
      WebSocketEvent.PAYMENT_COMPLETED,
      payload,
    );

    this.logger.debug(
      `Emitted payment:completed for order ${payment.orderNumber}`,
    );
  }

  // === NOTIFICATION EVENTS ===

  emitNotification(
    tenantId: string,
    notification: Omit<NotificationPayload, 'tenantId'>,
  ) {
    const payload: NotificationPayload = {
      ...notification,
      tenantId,
    };

    if (notification.userId) {
      this.wsGateway.emitToUser(
        notification.userId,
        WebSocketEvent.NOTIFICATION,
        payload,
      );
    } else {
      this.wsGateway.emitToTenant(
        tenantId,
        WebSocketEvent.NOTIFICATION,
        payload,
      );
    }

    this.logger.debug(`Emitted notification: ${notification.title}`);
  }

  // Helper method
  private toNumber(value: { toNumber?: () => number } | number): number {
    if (typeof value === 'number') return value;
    if (typeof value?.toNumber === 'function') return value.toNumber();
    return Number(value) || 0;
  }
}
