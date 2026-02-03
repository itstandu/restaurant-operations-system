'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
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
import {
  categoriesApi,
  type Category,
  type CreateCategoryDto,
  type UpdateCategoryDto,
} from '@/lib/categories-api';

const categorySchema = z.object({
  name: z.string().min(1, 'Tên danh mục không được để trống'),
  displayOrder: z.number().int().min(0),
});

type FormData = z.infer<typeof categorySchema>;

interface CategoryFormDialogProps {
  open: boolean;
  onClose: () => void;
  category: Category | null;
}

export function CategoryFormDialog({
  open,
  onClose,
  category,
}: CategoryFormDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = !!category;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      displayOrder: 0,
    },
  });

  React.useEffect(() => {
    if (category) {
      reset({
        name: category.name,
        displayOrder: category.displayOrder,
      });
    } else {
      reset({
        name: '',
        displayOrder: 0,
      });
    }
  }, [category, reset]);

  const createMutation = useMutation({
    mutationFn: (data: CreateCategoryDto) => categoriesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: UpdateCategoryDto) => {
      if (!category) throw new Error('No category to update');
      return categoriesApi.update(category.id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      onClose();
    },
  });

  const onSubmit = async (data: FormData) => {
    const submitData = {
      name: data.name,
      displayOrder: data.displayOrder ?? 0,
    };
    if (isEditing) {
      await updateMutation.mutateAsync(submitData);
    } else {
      await createMutation.mutateAsync(submitData);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Tên danh mục</Label>
            <Input
              id="name"
              placeholder="Ví dụ: Món chính, Đồ uống..."
              {...register('name')}
            />
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="displayOrder">Thứ tự hiển thị</Label>
            <Input
              id="displayOrder"
              type="number"
              min="0"
              placeholder="0"
              {...register('displayOrder', {
                valueAsNumber: true,
                value: 0,
              })}
            />
            {errors.displayOrder && (
              <p className="text-sm text-red-500">
                {errors.displayOrder.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Số nhỏ hơn sẽ hiển thị trước
            </p>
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
