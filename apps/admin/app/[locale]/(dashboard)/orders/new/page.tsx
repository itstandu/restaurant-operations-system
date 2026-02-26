'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Textarea,
} from '@/components/ui';
import { useToast } from '@/hooks/use-toast';
import { categoriesApi, getCategoryDisplayName } from '@/lib/categories-api';
import {
  getMenuItemDisplayName,
  type MenuItem,
  menuItemsApi,
} from '@/lib/menu-items-api';
import {
  type CreateOrderDto,
  type CreateOrderItemDto,
  ordersApi,
} from '@/lib/orders-api';
import { tablesApi } from '@/lib/tables-api';
import { formatPrice } from '@/lib/utils';

interface OrderItemRow extends CreateOrderItemDto {
  id: string;
}

export default function NewOrderPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('UI.orders');
  const tCommon = useTranslations('UI.common');
  const { toast } = useToast();
  const [tableId, setTableId] = React.useState('');
  const [customerName, setCustomerName] = React.useState('');
  const [note, setNote] = React.useState('');
  const [items, setItems] = React.useState<OrderItemRow[]>([]);
  const [addItemSelectByCategory, setAddItemSelectByCategory] = React.useState<
    Record<string, string>
  >({});

  const { data: tables = [], isLoading: loadingTables } = useQuery({
    queryKey: ['tables'],
    queryFn: tablesApi.getAll,
  });

  const { data: categories = [], isLoading: loadingCategories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const { data: menuItemsData, isLoading: loadingMenuItems } = useQuery({
    queryKey: ['menu-items-all', categories.length],
    queryFn: () =>
      menuItemsApi.getAll({
        limit: 500,
        isAvailable: true,
      }),
  });

  const menuItems = React.useMemo(
    () => menuItemsData?.data ?? [],
    [menuItemsData?.data],
  );

  const menuItemsByCategory = React.useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const item of menuItems) {
      const list = map.get(item.categoryId) ?? [];
      list.push(item);
      map.set(item.categoryId, list);
    }
    const sortedCategories = [...categories].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
    return sortedCategories.map((cat) => ({
      category: cat,
      items: map.get(cat.id) ?? [],
    }));
  }, [menuItems, categories]);

  const addItem = (
    menuItemId: string,
    quantity: number = 1,
    itemNote?: string,
  ) => {
    setItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        menuItemId,
        quantity,
        note: itemNote,
      },
    ]);
  };

  const updateItemQuantity = (id: string, quantity: number) => {
    if (quantity < 1) return;
    setItems((prev) =>
      prev.map((row) => (row.id === id ? { ...row, quantity } : row)),
    );
  };

  const updateItemNote = (id: string, itemNote: string | undefined) => {
    setItems((prev) =>
      prev.map((row) => (row.id === id ? { ...row, note: itemNote } : row)),
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((row) => row.id !== id));
  };

  const createMutation = useMutation({
    mutationFn: (data: CreateOrderDto) => ordersApi.create(data),
    onSuccess: () => {
      toast({
        title: t('newOrderToastSuccess'),
        description: t('newOrderToastSuccessDesc'),
      });
      router.push('/orders');
    },
    onError: (err: Error) => {
      toast({
        title: t('newOrderToastError'),
        description: err.message || t('newOrderToastErrorDesc'),
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      toast({
        title: t('newOrderToastNoItems'),
        description: t('newOrderToastNoItemsDesc'),
        variant: 'destructive',
      });
      return;
    }
    createMutation.mutate({
      tableId: tableId || undefined,
      customerName: customerName.trim() || undefined,
      note: note.trim() || undefined,
      locale,
      items: items.map(({ menuItemId, quantity, note: itemNote }) => ({
        menuItemId,
        quantity,
        note: itemNote,
      })),
    });
  };

  const subtotal = React.useMemo(() => {
    return items.reduce((sum, row) => {
      const item = menuItems.find((m) => m.id === row.menuItemId);
      return sum + (item ? Number(item.price) * row.quantity : 0);
    }, 0);
  }, [items, menuItems]);

  const isLoading = loadingTables || loadingCategories || loadingMenuItems;

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/orders">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {tCommon('back')}
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{t('newOrderPageTitle')}</h1>
          <p className="text-muted-foreground">{t('newOrderPageSubtitle')}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('orderInfoTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tableId">{t('table')}</Label>
                <Select
                  value={tableId || '_'}
                  onValueChange={(v) => setTableId(v === '_' ? '' : v)}
                >
                  <SelectTrigger id="tableId" className="w-full">
                    <SelectValue placeholder={t('noTableOption')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_">{t('noTableOption')}</SelectItem>
                    {tables.map((table) => (
                      <SelectItem key={table.id} value={table.id}>
                        {t('tableWithCapacity', {
                          number: table.number,
                          capacity: table.capacity,
                        })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="customerName">{t('customerName')}</Label>
                <Input
                  id="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t('placeholderTableOption')}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">{t('note')}</Label>
              <Textarea
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('placeholderNote')}
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('orderItemsCardTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>{t('addItemLabel')}</Label>
              <div className="flex flex-wrap gap-2">
                {menuItemsByCategory.map(({ category, items: catItems }) =>
                  catItems.length > 0 ? (
                    <Select
                      key={category.id}
                      value={addItemSelectByCategory[category.id] ?? '_'}
                      onValueChange={(id) => {
                        if (id && id !== '_') {
                          addItem(id, 1);
                          setAddItemSelectByCategory((prev) => ({
                            ...prev,
                            [category.id]: '_',
                          }));
                        }
                      }}
                    >
                      <SelectTrigger className="h-10 min-w-[200px]">
                        <SelectValue
                          placeholder={`${getCategoryDisplayName(category, locale)} ${t('selectItemSuffix')}`}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="_">
                          {getCategoryDisplayName(category, locale)}{' '}
                          {t('selectItemSuffix')}
                        </SelectItem>
                        {catItems.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {getMenuItemDisplayName(m, locale)} —{' '}
                            {formatPrice(m.price)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : null,
                )}
              </div>
            </div>

            {items.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">
                {t('noItemsHint')}
              </p>
            ) : (
              <div className="space-y-2">
                <div className="rounded-md border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="p-2 text-left font-medium">
                          {t('item')}
                        </th>
                        <th className="w-24 p-2 text-center">
                          {t('quantity')}
                        </th>
                        <th className="w-32 p-2 text-right">
                          {t('unitPrice')}
                        </th>
                        <th className="p-2 text-left">
                          {t('placeholderItemNote')}
                        </th>
                        <th className="w-12 p-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((row) => {
                        const menuItem = menuItems.find(
                          (m) => m.id === row.menuItemId,
                        );
                        return (
                          <tr key={row.id} className="border-b">
                            <td className="p-2 font-medium">
                              {menuItem
                                ? getMenuItemDisplayName(menuItem, locale)
                                : row.menuItemId}
                            </td>
                            <td className="p-2 text-center">
                              <Input
                                type="number"
                                min={1}
                                value={row.quantity}
                                onChange={(e) =>
                                  updateItemQuantity(
                                    row.id,
                                    parseInt(e.target.value, 10) || 1,
                                  )
                                }
                                className="h-8 w-16 text-center"
                              />
                            </td>
                            <td className="p-2 text-right">
                              {menuItem
                                ? formatPrice(menuItem.price * row.quantity)
                                : '-'}
                            </td>
                            <td className="p-2">
                              <Input
                                value={row.note ?? ''}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  updateItemNote(row.id, value || undefined);
                                }}
                                onBlur={(e) => {
                                  const trimmed = e.target.value.trim();
                                  if (trimmed !== e.target.value) {
                                    updateItemNote(
                                      row.id,
                                      trimmed || undefined,
                                    );
                                  }
                                }}
                                placeholder={t('placeholderItemNote')}
                                className="h-8"
                              />
                            </td>
                            <td className="p-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeItem(row.id)}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="flex justify-end border-t pt-2 text-lg font-semibold">
                  {t('subtotal')}: {formatPrice(subtotal)}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" asChild>
            <Link href="/orders">{tCommon('cancel')}</Link>
          </Button>
          <Button
            type="submit"
            disabled={items.length === 0 || createMutation.isPending}
          >
            {createMutation.isPending ? (
              <Spinner className="mr-2 h-4 w-4" />
            ) : (
              <Plus className="mr-2 h-4 w-4" />
            )}
            {t('createOrderButton')}
          </Button>
        </div>
      </form>
    </div>
  );
}
