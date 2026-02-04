/* global describe, it, expect, jest */
import { render, screen } from '@testing-library/react';

import PaymentsPage from './page';

jest.mock('@tanstack/react-query', () => ({
  useQuery: jest
    .fn()
    .mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
      if ((queryKey[0] as string) === 'payments-summary') {
        return {
          data: { paymentCount: 1, totalAmount: 100000 },
        };
      }
      return {
        data: {
          data: [
            {
              id: 'p1',
              orderId: 'o1',
              tenantId: 't1',
              method: 'CASH',
              amount: 100000,
              note: 'Test',
              paidAt: new Date().toISOString(),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              order: { id: 'o1', orderNumber: 'ORD-1' },
            },
          ],
          meta: { totalPages: 1 },
        },
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      };
    }),
}));

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, string>) => {
    if (key === 'todaySummary') {
      return `Today: ${values?.count} | ${values?.total}`;
    }
    return key;
  },
}));

describe('PaymentsPage (integration)', () => {
  it('renders summary widget and payments table', () => {
    render(<PaymentsPage />);

    expect(screen.getByText('title')).toBeInTheDocument();
    expect(screen.getByText(/Today:/)).toBeInTheDocument();
    expect(screen.getByText('ORD-1')).toBeInTheDocument();
  });
});
