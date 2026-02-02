'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Plus, QrCode, Search } from 'lucide-react';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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
  const [search, setSearch] = React.useState('');
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingTable, setEditingTable] = React.useState<Table | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [tableToDelete, setTableToDelete] = React.useState<Table | null>(null);
  const [bulkCreateDialogOpen, setBulkCreateDialogOpen] = React.useState(false);

  const { data: tables = [], isLoading } = useQuery({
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Quản lý bàn</h1>
          <p className="text-muted-foreground">
            Quản lý bàn ăn ({filteredTables.length} bàn)
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setBulkCreateDialogOpen(true)}
          >
            Tạo nhiều bàn
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Thêm bàn
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Tìm kiếm bàn..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Tables Grid */}
      {filteredTables.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Plus className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">
              {search ? 'Không tìm thấy bàn' : 'Chưa có bàn nào'}
            </p>
            <p className="text-muted-foreground">
              {search
                ? 'Thử tìm kiếm với từ khóa khác'
                : 'Thêm bàn mới để bắt đầu'}
            </p>
            {!search && (
              <Button className="mt-4" onClick={handleCreate}>
                <Plus className="mr-2 h-4 w-4" />
                Thêm bàn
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
                  <CardTitle className="text-lg">Bàn {table.number}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Sức chứa: {table.capacity} người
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
                      Chỉnh sửa
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        toggleStatusMutation.mutate({
                          id: table.id,
                          isActive: table.isActive,
                        })
                      }
                    >
                      {table.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-red-600"
                      onClick={() => handleDeleteClick(table)}
                    >
                      Xóa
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
                          Đã có QR Code
                        </span>
                      </>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        Chưa có QR Code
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
                    {table.isActive ? 'Hoạt động' : 'Vô hiệu'}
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
                    Quản lý QR Code
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Table Form Dialog */}
      <TableFormDialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        table={editingTable}
      />

      {/* Bulk Create Dialog */}
      <BulkCreateTableDialog
        open={bulkCreateDialogOpen}
        onClose={() => setBulkCreateDialogOpen(false)}
      />

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setTableToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Xóa bàn"
        description={`Bạn có chắc muốn xóa bàn "${tableToDelete?.number}"? Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
