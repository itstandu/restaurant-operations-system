/* global describe, it, expect, jest */
import { render, screen } from '@testing-library/react';
import dayjs from 'dayjs';
import { axe, toHaveNoViolations } from 'jest-axe';

import type { Order } from '@/lib/orders-api';

import { OrderReceipt } from './order-receipt';

jest.mock('next-intl', () => ({
  useLocale: () => 'vi',
  useTranslations: () => (key: string, values?: any) => {
    if (values?.orderNumber) return `ORDER ${values.orderNumber}`;
    return key;
  },
}));

expect.extend(toHaveNoViolations);

describe('OrderReceipt', () => {
  it('renders receipt title and order number', () => {
    const order: Order = {
      id: 'o1',
      tenantId: 't1',
      orderNumber: 'ORD-1',
      status: 'COMPLETED',
      subtotal: 100,
      tax: 0,
      total: 100,
      createdAt: dayjs().toISOString(),
      updatedAt: dayjs().toISOString(),
      items: [
        {
          id: 'i1',
          orderId: 'o1',
          menuItemId: 'm1',
          status: 'PENDING',
          quantity: 1,
          unitPrice: 100,
          totalPrice: 100,
          menuItemName: 'Phở',
          createdAt: dayjs().toISOString(),
          updatedAt: dayjs().toISOString(),
          menuItem: { id: 'm1', name: 'Phở' },
        },
      ],
      table: null,
    };

    render(<OrderReceipt order={order} payments={[]} />);
    expect(screen.getByText('title')).toBeInTheDocument();
    expect(screen.getByText(/ORD-1/)).toBeInTheDocument();
  });

  it('has no obvious accessibility violations', async () => {
    const order: Order = {
      id: 'o1',
      tenantId: 't1',
      orderNumber: 'ORD-1',
      status: 'COMPLETED',
      subtotal: 100,
      tax: 0,
      total: 100,
      createdAt: dayjs().toISOString(),
      updatedAt: dayjs().toISOString(),
      items: [],
      table: null,
    };

    const { container } = render(<OrderReceipt order={order} payments={[]} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
