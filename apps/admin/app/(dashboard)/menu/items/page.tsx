'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  Checkbox,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Pagination,
  Spinner,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { categoriesApi } from '@/lib/categories-api';
import {
  menuItemsApi,
  type MenuItem,
} from '@/lib/menu-items-api';

import { ConfirmDialog } from './confirm-dialog';
import { MenuItemFormDialog } from './menu-item-form-dialog';

const ITEMS_PER_PAGE = 10;

export default function MenuItemsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [categoryFilter, setCategoryFilter] = React.useState<string>('');
  const [availabilityFilter, setAvailabilityFilter] = React.useState<
    boolean | undefined
  >(undefined);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<MenuItem | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [itemToDelete, setItemToDelete] = React.useState<MenuItem | null>(
    null,
  );
  const [selectedItems, setSelectedItems] = React.useState<Set<string>>(
    new Set(),
  );

  // Debounce search input
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const { data, isLoading } = useQuery({
    queryKey: [
      'menu-items',
      page,
      debouncedSearch,
      categoryFilter,
      availabilityFilter,
    ],
    queryFn: () =>
      menuItemsApi.getAll({
        page,
        limit: ITEMS_PER_PAGE,
        search: debouncedSearch || undefined,
        categoryId: categoryFilter || undefined,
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
      // Toggle each item individually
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

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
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
          <h1 className="text-2xl font-bold">Quản lý món ăn</h1>
          <p className="text-muted-foreground">
            Quản lý menu items ({total} món ăn)
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/menu/preview">Xem trước Menu</Link>
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Thêm món ăn
          </Button>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedItems.size > 0 && (
        <Card>
          <CardContent className="flex items-center justify-between py-3">
            <span className="text-sm text-muted-foreground">
              Đã chọn {selectedItems.size} món ăn
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkEnable}
                disabled={bulkToggleMutation.isPending}
              >
                Bật tất cả
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkDisable}
                disabled={bulkToggleMutation.isPending}
              >
                Tắt tất cả
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedItems(new Set())}
              >
                Bỏ chọn
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm món ăn..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        <select
          value={
            availabilityFilter === undefined
              ? ''
              : availabilityFilter
                ? 'available'
                : 'unavailable'
          }
          onChange={(e) => {
            const value = e.target.value;
            setAvailabilityFilter(
              value === ''
                ? undefined
                : value === 'available'
                  ? true
                  : false,
            );
            setPage(1);
          }}
          className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Tất cả</option>
          <option value="available">Có sẵn</option>
          <option value="unavailable">Hết hàng</option>
        </select>
      </div>

      {/* Menu Items Table */}
      {menuItems.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Plus className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">
              {debouncedSearch || categoryFilter || availabilityFilter !== undefined
                ? 'Không tìm thấy món ăn'
                : 'Chưa có món ăn nào'}
            </p>
            <p className="text-muted-foreground">
              {debouncedSearch || categoryFilter || availabilityFilter !== undefined
                ? 'Thử tìm kiếm với từ khóa khác'
                : 'Thêm món ăn mới để bắt đầu'}
            </p>
            {!debouncedSearch &&
              !categoryFilter &&
              availabilityFilter === undefined && (
                <Button className="mt-4" onClick={handleCreate}>
                  <Plus className="mr-2 h-4 w-4" />
                  Thêm món ăn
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
                        menuItems.every((item) =>
                          selectedItems.has(item.id),
                        )
                      }
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead>Hình ảnh</TableHead>
                  <TableHead>Tên món</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead>Giá</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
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
                          alt={item.name}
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
                        <div className="font-medium">{item.name}</div>
                        {item.description && (
                          <div className="text-sm text-muted-foreground">
                            {item.description}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{item.category.name}</TableCell>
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
                          {item.isAvailable ? 'Có sẵn' : 'Hết hàng'}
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
                            Chỉnh sửa
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => handleDeleteClick(item)}
                          >
                            Xóa
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center pt-4">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </>
      )}

      {/* Menu Item Form Dialog */}
      <MenuItemFormDialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        menuItem={editingItem}
      />

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setItemToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Xóa món ăn"
        description={`Bạn có chắc muốn xóa món ăn "${itemToDelete?.name}"? Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
