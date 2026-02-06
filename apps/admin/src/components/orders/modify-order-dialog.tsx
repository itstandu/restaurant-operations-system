'use client';

import { useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Textarea,
} from '@/components/ui';
import { type Order } from '@/lib/orders-api';

interface ModifyOrderDialogProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onModify: (data: { customerName?: string; note?: string }) => Promise<void>;
}

export function ModifyOrderDialog({
  order,
  open,
  onOpenChange,
  onModify,
}: ModifyOrderDialogProps) {
  const t = useTranslations('UI.orders');
  const [loading, setLoading] = React.useState(false);
  const [formData, setFormData] = React.useState({
    customerName: '',
    note: '',
  });

  React.useEffect(() => {
    if (order) {
      setFormData({
        customerName: order.customerName || '',
        note: order.note || '',
      });
    }
  }, [order]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    try {
      setLoading(true);
      await onModify(formData);
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  if (!order) return null;

  const canModify = order.status === 'PENDING' || order.status === 'CONFIRMED';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('modifyOrderTitle')}</DialogTitle>
          <DialogDescription>{t('modifyOrderDesc')}</DialogDescription>
        </DialogHeader>

        {!canModify ? (
          <div className="py-4 text-center text-sm text-muted-foreground">
            {t('cannotModify')}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="customerName">{t('customerName')}</Label>
              <Input
                id="customerName"
                value={formData.customerName}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    customerName: e.target.value,
                  }))
                }
                placeholder={t('customerName')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="note">{t('note')}</Label>
              <Textarea
                id="note"
                value={formData.note}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, note: e.target.value }))
                }
                placeholder={t('note')}
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={loading}
              >
                {t('cancel')}
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? t('updating') : t('update')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
