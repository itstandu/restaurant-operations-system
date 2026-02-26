/* global describe, it, expect, jest, beforeEach */
import dayjs from 'dayjs';

import { OrderItemStatus, OrderStatus } from '../generated/prisma/client';
import { WebSocketEvent, WebSocketGatewayService } from '../websocket';

import { EventsService } from './events.service';

describe('EventsService', () => {
  let service: EventsService;
  let wsGateway: jest.Mocked<
    Pick<
      WebSocketGatewayService,
      'emitToTenant' | 'emitToKitchen' | 'emitToUser'
    >
  >;

  const baseOrder = {
    id: 'order-1',
    orderNumber: 'ORD-001',
    tenantId: 'tenant-1',
    status: OrderStatus.PENDING,
    customerName: 'Customer',
    total: 100,
    table: { number: 'T1' },
    items: [
      {
        id: 'item-1',
        menuItemName: 'Item',
        quantity: 2,
        status: OrderItemStatus.PENDING,
        note: null,
      },
    ],
  };

  beforeEach(() => {
    wsGateway = {
      emitToTenant: jest.fn(),
      emitToKitchen: jest.fn(),
      emitToUser: jest.fn(),
    };
    service = new EventsService(
      wsGateway as unknown as WebSocketGatewayService,
    );
  });

  describe('emitOrderCreated', () => {
    it('emits ORDER_CREATED to tenant and kitchen new order', () => {
      service.emitOrderCreated(baseOrder);

      expect(wsGateway.emitToTenant).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.ORDER_CREATED,
        expect.objectContaining({
          orderId: 'order-1',
          orderNumber: 'ORD-001',
          tenantId: 'tenant-1',
          status: OrderStatus.PENDING,
          tableName: 'T1',
          customerName: 'Customer',
          total: 100,
          itemsCount: 1,
        }),
      );
      expect(wsGateway.emitToKitchen).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.KITCHEN_NEW_ORDER,
        expect.objectContaining({
          orderId: 'order-1',
          orderNumber: 'ORD-001',
          tableName: 'T1',
        }),
      );
    });

    it('handles order with Decimal-like total via toNumber', () => {
      const orderWithDecimal = {
        ...baseOrder,
        total: { toNumber: () => 99 },
      };
      service.emitOrderCreated(orderWithDecimal as any);
      expect(wsGateway.emitToTenant).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.ORDER_CREATED,
        expect.objectContaining({ total: 99 }),
      );
    });
  });

  describe('emitOrderStatusChanged', () => {
    it('emits ORDER_STATUS_CHANGED and KITCHEN_ORDER_READY when status is READY', () => {
      const order = { ...baseOrder, status: OrderStatus.READY };
      service.emitOrderStatusChanged(order, OrderStatus.PREPARING);

      expect(wsGateway.emitToTenant).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.ORDER_STATUS_CHANGED,
        expect.any(Object),
      );
      expect(wsGateway.emitToKitchen).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.KITCHEN_ORDER_READY,
        expect.any(Object),
      );
    });

    it('emits ORDER_CANCELLED when status is CANCELLED', () => {
      const order = { ...baseOrder, status: OrderStatus.CANCELLED };
      service.emitOrderStatusChanged(order, OrderStatus.PENDING);
      expect(wsGateway.emitToTenant).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.ORDER_CANCELLED,
        expect.any(Object),
      );
    });

    it('emits ORDER_COMPLETED when status is COMPLETED', () => {
      const order = { ...baseOrder, status: OrderStatus.COMPLETED };
      service.emitOrderStatusChanged(order, OrderStatus.READY);
      expect(wsGateway.emitToTenant).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.ORDER_COMPLETED,
        expect.any(Object),
      );
    });

    it('emits ORDER_PAID when status is PAID', () => {
      const order = { ...baseOrder, status: OrderStatus.PAID };
      service.emitOrderStatusChanged(order, OrderStatus.COMPLETED);
      expect(wsGateway.emitToTenant).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.ORDER_PAID,
        expect.any(Object),
      );
    });

    it('emits CONFIRMED and kitchen new order when status is CONFIRMED', () => {
      const order = { ...baseOrder, status: OrderStatus.CONFIRMED };
      service.emitOrderStatusChanged(order, OrderStatus.PENDING);
      expect(wsGateway.emitToKitchen).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.KITCHEN_NEW_ORDER,
        expect.any(Object),
      );
    });
  });

  describe('emitOrderUpdated', () => {
    it('emits ORDER_UPDATED to tenant', () => {
      service.emitOrderUpdated(baseOrder);
      expect(wsGateway.emitToTenant).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.ORDER_UPDATED,
        expect.objectContaining({
          orderId: 'order-1',
          orderNumber: 'ORD-001',
          status: OrderStatus.PENDING,
        }),
      );
    });
  });

  describe('emitKitchenItemStatusChanged', () => {
    it('emits to kitchen and tenant', () => {
      const item = {
        id: 'item-1',
        menuItemName: 'Dish',
        status: OrderItemStatus.READY,
      };
      service.emitKitchenItemStatusChanged(
        baseOrder,
        item,
        OrderItemStatus.PREPARING,
      );
      expect(wsGateway.emitToKitchen).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.KITCHEN_ITEM_STATUS_CHANGED,
        expect.objectContaining({
          orderId: 'order-1',
          itemId: 'item-1',
          menuItemName: 'Dish',
          status: OrderItemStatus.READY,
          previousStatus: OrderItemStatus.PREPARING,
        }),
      );
      expect(wsGateway.emitToTenant).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.KITCHEN_ITEM_STATUS_CHANGED,
        expect.any(Object),
      );
    });
  });

  describe('emitPaymentCreated', () => {
    it('emits PAYMENT_CREATED with payload', () => {
      const payment = {
        id: 'pay-1',
        orderId: 'order-1',
        orderNumber: 'ORD-001',
        tenantId: 'tenant-1',
        amount: 50,
        method: 'CASH',
        status: 'PENDING',
      };
      service.emitPaymentCreated(payment);
      expect(wsGateway.emitToTenant).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.PAYMENT_CREATED,
        expect.objectContaining({
          paymentId: 'pay-1',
          orderId: 'order-1',
          orderNumber: 'ORD-001',
          amount: 50,
          method: 'CASH',
          status: 'PENDING',
        }),
      );
    });
  });

  describe('emitPaymentCompleted', () => {
    it('emits PAYMENT_COMPLETED with payload', () => {
      const payment = {
        id: 'pay-1',
        orderId: 'order-1',
        orderNumber: 'ORD-001',
        tenantId: 'tenant-1',
        amount: 100,
        method: 'CARD',
        status: 'COMPLETED',
      };
      service.emitPaymentCompleted(payment);
      expect(wsGateway.emitToTenant).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.PAYMENT_COMPLETED,
        expect.objectContaining({
          paymentId: 'pay-1',
          amount: 100,
          method: 'CARD',
          status: 'COMPLETED',
        }),
      );
    });
  });

  describe('emitNotification', () => {
    it('emits to user room when userId is set', () => {
      service.emitNotification('tenant-1', {
        id: 'n1',
        type: 'info',
        title: 'Title',
        message: 'Msg',
        userId: 'user-1',
        read: false,
        createdAt: dayjs().toISOString(),
      });
      expect(wsGateway.emitToUser).toHaveBeenCalledWith(
        'user-1',
        WebSocketEvent.NOTIFICATION,
        expect.objectContaining({
          tenantId: 'tenant-1',
          title: 'Title',
          userId: 'user-1',
        }),
      );
    });

    it('emits to tenant when userId is not set', () => {
      service.emitNotification('tenant-1', {
        id: 'n2',
        type: 'system',
        title: 'Alert',
        message: 'Text',
        read: false,
        createdAt: dayjs().toISOString(),
      });
      expect(wsGateway.emitToTenant).toHaveBeenCalledWith(
        'tenant-1',
        WebSocketEvent.NOTIFICATION,
        expect.objectContaining({
          tenantId: 'tenant-1',
          title: 'Alert',
        }),
      );
    });
  });
});
