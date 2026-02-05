'use client';

import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Button,
  Calendar,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { type OrdersQueryParams, type OrderStatus } from '@/lib/orders-api';
import { type Table as TableType } from '@/lib/tables-api';
import { cn } from '@/lib/utils';

interface AdvancedSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSearch: (params: OrdersQueryParams) => void;
  tables: TableType[];
}

export function AdvancedSearchDialog({
  open,
  onOpenChange,
  onSearch,
  tables,
}: AdvancedSearchDialogProps) {
  const t = useTranslations('UI.orders');
  const tCommon = useTranslations('UI.common');
  const [formData, setFormData] = React.useState<OrdersQueryParams>({
    search: '',
    status: undefined,
    tableId: undefined,
    startDate: undefined,
    endDate: undefined,
    scheduledStartDate: undefined,
    scheduledEndDate: undefined,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });

  const [startDate, setStartDate] = React.useState<Date>();
  const [endDate, setEndDate] = React.useState<Date>();
  const [scheduledStartDate, setScheduledStartDate] = React.useState<Date>();
  const [scheduledEndDate, setScheduledEndDate] = React.useState<Date>();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params: OrdersQueryParams = {
      ...formData,
      startDate: startDate ? format(startDate, 'yyyy-MM-dd') : undefined,
      endDate: endDate ? format(endDate, 'yyyy-MM-dd') : undefined,
      scheduledStartDate: scheduledStartDate
        ? format(scheduledStartDate, 'yyyy-MM-dd')
        : undefined,
      scheduledEndDate: scheduledEndDate
        ? format(scheduledEndDate, 'yyyy-MM-dd')
        : undefined,
    };
    onSearch(params);
    onOpenChange(false);
  };

  const handleReset = () => {
    setFormData({
      search: '',
      status: undefined,
      tableId: undefined,
      startDate: undefined,
      endDate: undefined,
      scheduledStartDate: undefined,
      scheduledEndDate: undefined,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
    setStartDate(undefined);
    setEndDate(undefined);
    setScheduledStartDate(undefined);
    setScheduledEndDate(undefined);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('advancedSearchTitle')}</DialogTitle>
          <DialogDescription>{t('advancedSearch')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="search">{t('searchPlaceholder')}</Label>
              <Input
                id="search"
                value={formData.search}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, search: e.target.value }))
                }
                placeholder={t('searchPlaceholder')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">{t('status')}</Label>
              <Select
                value={formData.status || 'ALL'}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    status:
                      value === 'ALL' ? undefined : (value as OrderStatus),
                  }))
                }
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t('statusAll')}</SelectItem>
                  <SelectItem value="PENDING">{t('statusPending')}</SelectItem>
                  <SelectItem value="CONFIRMED">
                    {t('statusConfirmed')}
                  </SelectItem>
                  <SelectItem value="PREPARING">
                    {t('statusPreparing')}
                  </SelectItem>
                  <SelectItem value="READY">{t('statusReady')}</SelectItem>
                  <SelectItem value="COMPLETED">
                    {t('statusCompleted')}
                  </SelectItem>
                  <SelectItem value="CANCELLED">
                    {t('statusCancelled')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="table">{t('table')}</Label>
              <Select
                value={formData.tableId || 'ALL'}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    tableId: value === 'ALL' ? undefined : value,
                  }))
                }
              >
                <SelectTrigger id="table">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t('allTables')}</SelectItem>
                  {tables.map((table) => (
                    <SelectItem key={table.id} value={table.id}>
                      {t('table')} {table.number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t('time')}</Label>
              <div className="flex gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        'flex-1 justify-start text-left font-normal',
                        !startDate && 'text-muted-foreground',
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? format(startDate, 'dd/MM/yyyy') : 'Từ'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={setStartDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        'flex-1 justify-start text-left font-normal',
                        !endDate && 'text-muted-foreground',
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {endDate ? format(endDate, 'dd/MM/yyyy') : 'Đến'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={endDate}
                      onSelect={setEndDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t('scheduledFor')}</Label>
              <div className="flex gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        'flex-1 justify-start text-left font-normal',
                        !scheduledStartDate && 'text-muted-foreground',
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {scheduledStartDate
                        ? format(scheduledStartDate, 'dd/MM/yyyy')
                        : 'Từ'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={scheduledStartDate}
                      onSelect={setScheduledStartDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        'flex-1 justify-start text-left font-normal',
                        !scheduledEndDate && 'text-muted-foreground',
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {scheduledEndDate
                        ? format(scheduledEndDate, 'dd/MM/yyyy')
                        : 'Đến'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={scheduledEndDate}
                      onSelect={setScheduledEndDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sortBy">{t('sortBy')}</Label>
              <Select
                value={formData.sortBy}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, sortBy: value }))
                }
              >
                <SelectTrigger id="sortBy">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt">{t('createdAt')}</SelectItem>
                  <SelectItem value="scheduledFor">
                    {t('scheduledFor')}
                  </SelectItem>
                  <SelectItem value="total">{t('total')}</SelectItem>
                  <SelectItem value="orderNumber">
                    {t('orderNumber')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sortOrder">{t('sortOrder')}</Label>
              <Select
                value={formData.sortOrder}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    sortOrder: value as 'asc' | 'desc',
                  }))
                }
              >
                <SelectTrigger id="sortOrder">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="asc">{t('sortAsc')}</SelectItem>
                  <SelectItem value="desc">{t('sortDesc')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleReset}>
              {tCommon('reset')}
            </Button>
            <Button type="submit">{t('search')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
