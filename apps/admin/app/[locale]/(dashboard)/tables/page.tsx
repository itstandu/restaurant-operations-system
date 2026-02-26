'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Filter,
  MoreHorizontal,
  Plus,
  QrCode,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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
  Spinner,
} from '@/components/ui';
import { type Table, tablesApi } from '@/lib/tables-api';

import { BulkCreateTableDialog } from './bulk-create-dialog';
import { ConfirmDialog } from './confirm-dialog';
import { TableFormDialog } from './table-form-dialog';

export default function TablesPage() {
  const queryClient = useQueryClient();
  const t = useTranslations('UI.tables');
  const tCommon = useTranslations('UI.common');
  const [search, setSearch] = React.useState('');
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingTable, setEditingTable] = React.useState<Table | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [tableToDelete, setTableToDelete] = React.useState<Table | null>(null);
  const [bulkCreateDialogOpen, setBulkCreateDialogOpen] = React.useState(false);
  const [advancedFilterOpen, setAdvancedFilterOpen] = React.useState(false);

  const {
    data: tables = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['tables'],
    queryFn: tablesApi.getAll,
  });

  const filteredTables = React.useMemo(() => {
    if (!search.trim()) return tables;
    const searchLower = search.toLowerCase();
    return tables.filter(
      (table) =>
        table.number.toLowerCase().includes(searchLower) ||
        String(table.capacity).includes(searchLower),
    );
  }, [tables, search]);

  const deleteMutation = useMutation({
    mutationFn: tablesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      setDeleteDialogOpen(false);
      setTableToDelete(null);
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      tablesApi.update(id, { isActive: !isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
    },
  });

  const handleEdit = (table: Table) => {
    setEditingTable(table);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingTable(null);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingTable(null);
  };

  const handleDeleteClick = (table: Table) => {
    setTableToDelete(table);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (tableToDelete) {
      deleteMutation.mutate(tableToDelete.id);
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
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">
          {t('subtitle')} ({filteredTables.length} {t('totalTables')})
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {tCommon('refresh')}
          </Button>
          <Button
            variant="outline"
            onClick={() => setBulkCreateDialogOpen(true)}
          >
            {t('createMultiple')}
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            {t('addTable')}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAdvancedFilterOpen(true)}>
            <Filter className="mr-2 h-4 w-4" />
            {tCommon('advancedSearch')}
          </Button>
        </div>
      </div>

      {filteredTables.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Plus className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">
              {search ? t('noResults') : t('noTables')}
            </p>
            <p className="text-muted-foreground">
              {search ? t('noResultsDesc') : t('noTablesDesc')}
            </p>
            {!search && (
              <Button className="mt-4" onClick={handleCreate}>
                <Plus className="mr-2 h-4 w-4" />
                {t('addTable')}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTables.map((table) => (
            <Card key={table.id}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-lg">
                    {t('tableNumber')} {table.number}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {t('capacity')}: {table.capacity} {t('capacityLabel')}
                  </p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleEdit(table)}>
                      {t('edit')}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        toggleStatusMutation.mutate({
                          id: table.id,
                          isActive: table.isActive,
                        })
                      }
                    >
                      {table.isActive ? t('deactivate') : t('activate')}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-red-600"
                      onClick={() => handleDeleteClick(table)}
                    >
                      {t('delete')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {table.qrCode ? (
                      <>
                        <QrCode className="h-4 w-4 text-green-600" />
                        <span className="text-sm text-green-600">
                          {t('hasQrCode')}
                        </span>
                      </>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        {t('noQrCode')}
                      </span>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${
                      table.isActive
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {table.isActive ? t('statusActive') : t('statusInactive')}
                  </span>
                </div>
                {table.qrCode && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 w-full"
                    onClick={() => {
                      window.location.href = `/tables/${table.id}/qr`;
                    }}
                  >
                    <QrCode className="mr-2 h-4 w-4" />
                    {t('manageQrCode')}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <TableFormDialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        table={editingTable}
      />

      <BulkCreateTableDialog
        open={bulkCreateDialogOpen}
        onClose={() => setBulkCreateDialogOpen(false)}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setTableToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title={t('deleteTitle')}
        description={t('deleteMessage', {
          number: tableToDelete?.number || '',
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
