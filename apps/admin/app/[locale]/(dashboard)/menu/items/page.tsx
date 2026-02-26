'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Filter, MoreHorizontal, Plus, RefreshCw, Search } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  Checkbox,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Pagination,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { useLatest } from '@/hooks/use-latest';
import { useQueryParams } from '@/hooks/use-query-params';
import { categoriesApi, getCategoryDisplayName } from '@/lib/categories-api';
import {
  getMenuItemDescription,
  getMenuItemDisplayName,
  type MenuItem,
  menuItemsApi,
} from '@/lib/menu-items-api';
import { menuItemsParamsParser } from '@/lib/query-params';
import { formatPrice } from '@/lib/utils';

import { ConfirmDialog } from './confirm-dialog';
import { MenuItemFormDialog } from './menu-item-form-dialog';

const ITEMS_PER_PAGE = 10;

export default function MenuItemsPage() {
  const queryClient = useQueryClient();
  const t = useTranslations('UI.menu');
  const tCommon = useTranslations('UI.common');
  const locale = useLocale();
  const [params, setParams] = useQueryParams(menuItemsParamsParser);
  const setParamsRef = useLatest(setParams);

  const [searchInput, setSearchInput] = React.useState(params.q);
  React.useEffect(() => setSearchInput(params.q), [params.q]);
  React.useEffect(() => {
    const id = setTimeout(
      () => setParamsRef.current({ q: searchInput, page: 1 }),
      300,
    );
    return () => clearTimeout(id);
  }, [searchInput, setParamsRef]);

  const availabilityFilter =
    params.available === 'available'
      ? true
      : params.available === 'unavailable'
        ? false
        : undefined;

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<MenuItem | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [itemToDelete, setItemToDelete] = React.useState<MenuItem | null>(null);
  const [selectedItems, setSelectedItems] = React.useState<Set<string>>(
    new Set(),
  );
  const [advancedFilterOpen, setAdvancedFilterOpen] = React.useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: [
      'menu-items',
      params.page,
      params.q,
      params.categoryId,
      params.available,
    ],
    queryFn: () =>
      menuItemsApi.getAll({
        page: Number(params.page) || 1,
        limit: ITEMS_PER_PAGE,
        search: String(params.q || '') || undefined,
        categoryId: String(params.categoryId || '') || undefined,
        isAvailable: availabilityFilter,
      }),
  });

  const menuItems = data?.data ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;
  const total = data?.meta?.total ?? 0;

  const deleteMutation = useMutation({
    mutationFn: menuItemsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      setDeleteDialogOpen(false);
      setItemToDelete(null);
    },
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: menuItemsApi.toggleAvailability,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
    },
  });

  const bulkToggleMutation = useMutation({
    mutationFn: async ({
      itemIds,
      isAvailable,
    }: {
      itemIds: string[];
      isAvailable: boolean;
    }) => {
      await Promise.all(
        itemIds.map(async (id) => {
          const item = menuItems.find((i) => i.id === id);
          if (item && item.isAvailable !== isAvailable) {
            await menuItemsApi.toggleAvailability(id);
          }
        }),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      setSelectedItems(new Set());
    },
  });

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedItems(new Set(menuItems.map((item) => item.id)));
    } else {
      setSelectedItems(new Set());
    }
  };

  const handleSelectItem = (itemId: string, checked: boolean) => {
    const newSelected = new Set(selectedItems);
    if (checked) {
      newSelected.add(itemId);
    } else {
      newSelected.delete(itemId);
    }
    setSelectedItems(newSelected);
  };

  const handleBulkEnable = () => {
    if (selectedItems.size === 0) return;
    bulkToggleMutation.mutate({
      itemIds: Array.from(selectedItems),
      isAvailable: true,
    });
  };

  const handleBulkDisable = () => {
    if (selectedItems.size === 0) return;
    bulkToggleMutation.mutate({
      itemIds: Array.from(selectedItems),
      isAvailable: false,
    });
  };

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingItem(null);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingItem(null);
  };

  const handleDeleteClick = (item: MenuItem) => {
    setItemToDelete(item);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (itemToDelete) {
      deleteMutation.mutate(itemToDelete.id);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('itemsTitle')}</h1>
        <p className="text-muted-foreground">
          {t('itemsSubtitle')} ({total} {t('itemsCount')})
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchItemsPlaceholder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {tCommon('refresh')}
          </Button>
          <Button variant="outline" asChild>
            <Link href="/menu/preview">{t('preview')}</Link>
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            {t('addItem')}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={String(params.categoryId ?? '_')}
            onValueChange={(v) =>
              setParams({ categoryId: v === '_' ? '' : v, page: 1 })
            }
          >
            <SelectTrigger className="h-10 w-[180px]">
              <SelectValue placeholder={t('allCategories')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_">{t('allCategories')}</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {getCategoryDisplayName(cat, locale)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={String(params.available ?? '_')}
            onValueChange={(v) =>
              setParams({
                available: (v === '_' ? '' : v) as
                  | ''
                  | 'available'
                  | 'unavailable',
                page: 1,
              })
            }
          >
            <SelectTrigger className="h-10 w-[140px]">
              <SelectValue placeholder={tCommon('all')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_">{tCommon('all')}</SelectItem>
              <SelectItem value="available">{t('available')}</SelectItem>
              <SelectItem value="unavailable">{t('unavailable')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAdvancedFilterOpen(true)}>
            <Filter className="mr-2 h-4 w-4" />
            {tCommon('advancedSearch')}
          </Button>
        </div>
      </div>
      {selectedItems.size > 0 && (
        <Card>
          <CardContent className="flex items-center justify-between py-3">
            <span className="text-sm text-muted-foreground">
              {tCommon('select')} {selectedItems.size} {t('itemsCount')}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkEnable}
                disabled={bulkToggleMutation.isPending}
              >
                {t('activate')} {tCommon('all')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkDisable}
                disabled={bulkToggleMutation.isPending}
              >
                {t('deactivate')} {tCommon('all')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedItems(new Set())}
              >
                {tCommon('clear')}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {menuItems.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Plus className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">
              {params.q || params.categoryId || params.available
                ? t('noResults')
                : t('noItems')}
            </p>
            <p className="text-muted-foreground">
              {params.q || params.categoryId || params.available
                ? t('noResultsDesc')
                : t('noItemsDesc')}
            </p>
            {!params.q && !params.categoryId && !params.available && (
              <Button className="mt-4" onClick={handleCreate}>
                <Plus className="mr-2 h-4 w-4" />
                {t('addItem')}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        menuItems.length > 0 &&
                        menuItems.every((item) => selectedItems.has(item.id))
                      }
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead>{t('image')}</TableHead>
                  <TableHead>{t('itemName')}</TableHead>
                  <TableHead>{t('category')}</TableHead>
                  <TableHead>{t('price')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead className="text-right">
                    {tCommon('actions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {menuItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedItems.has(item.id)}
                        onCheckedChange={(checked) =>
                          handleSelectItem(item.id, checked === true)
                        }
                      />
                    </TableCell>
                    <TableCell>
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={getMenuItemDisplayName(item, locale)}
                          className="h-12 w-12 rounded object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded bg-muted">
                          <span className="text-xs text-muted-foreground">
                            No image
                          </span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {getMenuItemDisplayName(item, locale)}
                        </div>
                        {getMenuItemDescription(item, locale) && (
                          <div className="text-sm text-muted-foreground">
                            {getMenuItemDescription(item, locale)}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getCategoryDisplayName(item.category, locale)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatPrice(item.price)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={item.isAvailable}
                          onCheckedChange={() =>
                            toggleAvailabilityMutation.mutate(item.id)
                          }
                        />
                        <span
                          className={`text-xs ${
                            item.isAvailable
                              ? 'text-green-600'
                              : 'text-gray-500'
                          }`}
                        >
                          {item.isAvailable ? t('available') : t('unavailable')}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(item)}>
                            {t('edit')}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => handleDeleteClick(item)}
                          >
                            {t('delete')}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          {totalPages > 1 && (
            <div className="flex justify-center pt-4">
              <Pagination
                currentPage={Number(params.page) || 1}
                totalPages={totalPages}
                onPageChange={(p) => setParams({ page: p })}
              />
            </div>
          )}
        </>
      )}

      <MenuItemFormDialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        menuItem={editingItem}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setItemToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title={t('deleteItem')}
        description={t('deleteItemMessage', {
          name: itemToDelete
            ? getMenuItemDisplayName(itemToDelete, locale)
            : '',
        })}
        confirmText={t('delete')}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />

      <Dialog open={advancedFilterOpen} onOpenChange={setAdvancedFilterOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{tCommon('advancedSearch')}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {t('advancedFilterComingSoon')}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
