'use client';

import dayjs from 'dayjs';
import { Bookmark, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Button,
  DatePicker,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { type OrdersQueryParams, type OrderStatus } from '@/lib/orders-api';
import { type Table as TableType } from '@/lib/tables-api';

const ORDER_SAVED_FILTERS_KEY = 'orderSavedFilters';

interface SavedFilter {
  id: string;
  name: string;
  params: OrdersQueryParams;
}

function loadSavedFilters(): SavedFilter[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ORDER_SAVED_FILTERS_KEY);
    return raw ? (JSON.parse(raw) as SavedFilter[]) : [];
  } catch {
    return [];
  }
}

function saveSavedFilters(filters: SavedFilter[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ORDER_SAVED_FILTERS_KEY, JSON.stringify(filters));
}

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

  const [savedFilters, setSavedFilters] = React.useState<SavedFilter[]>([]);
  const [selectedFilterId, setSelectedFilterId] = React.useState<string>('');
  const [saveFilterName, setSaveFilterName] = React.useState('');
  const [showSaveFilterInput, setShowSaveFilterInput] = React.useState(false);

  React.useEffect(() => {
    if (open) setSavedFilters(loadSavedFilters());
  }, [open]);

  const currentParams = (): OrdersQueryParams => ({
    ...formData,
    startDate: startDate ? dayjs(startDate).format('YYYY-MM-DD') : undefined,
    endDate: endDate ? dayjs(endDate).format('YYYY-MM-DD') : undefined,
    scheduledStartDate: scheduledStartDate
      ? dayjs(scheduledStartDate).format('YYYY-MM-DD')
      : undefined,
    scheduledEndDate: scheduledEndDate
      ? dayjs(scheduledEndDate).format('YYYY-MM-DD')
      : undefined,
  });

  const handleOpenSaveFilter = () => {
    setSaveFilterName('');
    setShowSaveFilterInput(true);
  };

  const handleConfirmSaveFilter = () => {
    const name = saveFilterName.trim();
    if (!name) return;
    const params = currentParams();
    const next: SavedFilter[] = [
      ...savedFilters,
      {
        id: crypto.randomUUID(),
        name,
        params,
      },
    ];
    setSavedFilters(next);
    saveSavedFilters(next);
    setShowSaveFilterInput(false);
    setSaveFilterName('');
  };

  const handleLoadSavedFilter = () => {
    const filter = savedFilters.find((f) => f.id === selectedFilterId);
    if (!filter) return;
    const p = filter.params;
    setFormData({
      search: p.search ?? '',
      status: p.status,
      tableId: p.tableId,
      startDate: p.startDate,
      endDate: p.endDate,
      scheduledStartDate: p.scheduledStartDate,
      scheduledEndDate: p.scheduledEndDate,
      sortBy: p.sortBy ?? 'createdAt',
      sortOrder: p.sortOrder ?? 'desc',
    });
    setStartDate(p.startDate ? dayjs(p.startDate).toDate() : undefined);
    setEndDate(p.endDate ? dayjs(p.endDate).toDate() : undefined);
    setScheduledStartDate(
      p.scheduledStartDate ? dayjs(p.scheduledStartDate).toDate() : undefined,
    );
    setScheduledEndDate(
      p.scheduledEndDate ? dayjs(p.scheduledEndDate).toDate() : undefined,
    );
    onSearch(filter.params);
    onOpenChange(false);
  };

  const handleDeleteSavedFilter = () => {
    if (!selectedFilterId) return;
    const next = savedFilters.filter((f) => f.id !== selectedFilterId);
    setSavedFilters(next);
    setSelectedFilterId('');
    saveSavedFilters(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params: OrdersQueryParams = {
      ...formData,
      startDate: startDate ? dayjs(startDate).format('YYYY-MM-DD') : undefined,
      endDate: endDate ? dayjs(endDate).format('YYYY-MM-DD') : undefined,
      scheduledStartDate: scheduledStartDate
        ? dayjs(scheduledStartDate).format('YYYY-MM-DD')
        : undefined,
      scheduledEndDate: scheduledEndDate
        ? dayjs(scheduledEndDate).format('YYYY-MM-DD')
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

        <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
          <Bookmark className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">{t('savedFiltersTitle')}</span>
          {savedFilters.length > 0 && (
            <>
              <Select
                value={selectedFilterId || '_'}
                onValueChange={(v) => setSelectedFilterId(v === '_' ? '' : v)}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder={t('savedFilterSelect')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_">{t('savedFilterSelect')}</SelectItem>
                  {savedFilters.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLoadSavedFilter}
                disabled={!selectedFilterId}
              >
                {t('loadFilter')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDeleteSavedFilter}
                disabled={!selectedFilterId}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          )}
          {showSaveFilterInput ? (
            <div className="flex flex-wrap items-center gap-2">
              <Input
                placeholder={t('savedFilterPrompt')}
                value={saveFilterName}
                onChange={(e) => setSaveFilterName(e.target.value)}
                className="h-8 w-40"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleConfirmSaveFilter();
                  if (e.key === 'Escape') setShowSaveFilterInput(false);
                }}
              />
              <Button
                type="button"
                size="sm"
                onClick={handleConfirmSaveFilter}
                disabled={!saveFilterName.trim()}
              >
                {tCommon('save')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowSaveFilterInput(false);
                  setSaveFilterName('');
                }}
              >
                {tCommon('cancel')}
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenSaveFilter}
            >
              {t('saveCurrentFilter')}
            </Button>
          )}
        </div>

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
              <DatePicker
                mode="range"
                value={
                  startDate || endDate
                    ? { from: startDate ?? undefined, to: endDate ?? undefined }
                    : undefined
                }
                onChange={(val) => {
                  if (val) {
                    setStartDate(val[0]);
                    setEndDate(val[1]);
                  }
                }}
                placeholder={t('dateRangePlaceholder')}
              />
            </div>

            <div className="space-y-2">
              <Label>{t('scheduledFor')}</Label>
              <DatePicker
                mode="range"
                value={
                  scheduledStartDate || scheduledEndDate
                    ? {
                        from: scheduledStartDate ?? undefined,
                        to: scheduledEndDate ?? undefined,
                      }
                    : undefined
                }
                onChange={(val) => {
                  if (val) {
                    setScheduledStartDate(val[0]);
                    setScheduledEndDate(val[1]);
                  }
                }}
                placeholder={t('dateRangePlaceholder')}
              />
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
