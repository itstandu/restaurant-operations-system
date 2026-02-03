'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Spinner,
} from '@/components/ui';
import { Textarea } from '@/components/ui/textarea';
import { categoriesApi } from '@/lib/categories-api';
import {
  type CreateMenuItemDto,
  type MenuItem,
  menuItemsApi,
  type UpdateMenuItemDto,
} from '@/lib/menu-items-api';

const menuItemSchema = z.object({
  categoryId: z.string().min(1, 'Vui lòng chọn danh mục'),
  name: z.string().min(1, 'Tên món ăn không được để trống'),
  description: z.string().optional(),
  price: z.number().min(0, 'Giá phải lớn hơn hoặc bằng 0'),
  imageUrl: z
    .string()
    .url('URL hình ảnh không hợp lệ')
    .optional()
    .or(z.literal('')),
});

type FormData = z.infer<typeof menuItemSchema>;

interface MenuItemFormDialogProps {
  open: boolean;
  onClose: () => void;
  menuItem: MenuItem | null;
}

export function MenuItemFormDialog({
  open,
  onClose,
  menuItem,
}: MenuItemFormDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = !!menuItem;

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      categoryId: '',
      name: '',
      description: '',
      price: 0,
      imageUrl: '',
    },
  });

  React.useEffect(() => {
    if (menuItem) {
      reset({
        categoryId: menuItem.categoryId,
        name: menuItem.name,
        description: menuItem.description || '',
        price: menuItem.price,
        imageUrl: menuItem.imageUrl || '',
      });
    } else {
      reset({
        categoryId: '',
        name: '',
        description: '',
        price: 0,
        imageUrl: '',
      });
    }
  }, [menuItem, reset]);

  const createMutation = useMutation({
    mutationFn: (data: CreateMenuItemDto) => menuItemsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: UpdateMenuItemDto) => {
      if (!menuItem) throw new Error('No menu item to update');
      return menuItemsApi.update(menuItem.id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      onClose();
    },
  });

  const onSubmit = async (data: FormData) => {
    const submitData = {
      categoryId: data.categoryId,
      name: data.name,
      description: data.description || undefined,
      price: data.price,
      imageUrl: data.imageUrl || undefined,
    };
    if (isEditing) {
      await updateMutation.mutateAsync(submitData);
    } else {
      await createMutation.mutateAsync(submitData);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Chỉnh sửa món ăn' : 'Thêm món ăn mới'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="categoryId">Danh mục *</Label>
            <select
              id="categoryId"
              {...register('categoryId')}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Chọn danh mục</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.categoryId && (
              <p className="text-sm text-red-500">
                {errors.categoryId.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Tên món ăn *</Label>
            <Input
              id="name"
              placeholder="Ví dụ: Phở Bò..."
              {...register('name')}
            />
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Mô tả</Label>
            <Textarea
              id="description"
              placeholder="Mô tả về món ăn..."
              rows={3}
              {...register('description')}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Giá (VND) *</Label>
              <Input
                id="price"
                type="number"
                min="0"
                step="1000"
                placeholder="50000"
                {...register('price', { valueAsNumber: true, value: 0 })}
              />
              {errors.price && (
                <p className="text-sm text-red-500">{errors.price.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="imageUrl">URL hình ảnh</Label>
              <Input
                id="imageUrl"
                type="url"
                placeholder="https://example.com/image.jpg"
                {...register('imageUrl')}
              />
              {errors.imageUrl && (
                <p className="text-sm text-red-500">
                  {errors.imageUrl.message}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner size="sm" className="mr-2" />
                  Đang lưu...
                </>
              ) : isEditing ? (
                'Cập nhật'
              ) : (
                'Tạo'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
