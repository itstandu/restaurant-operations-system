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
  tablesApi,
  type Table,
  type CreateTableDto,
  type UpdateTableDto,
} from '@/lib/tables-api';

const tableSchema = z.object({
  number: z.string().min(1, 'Số bàn không được để trống'),
  capacity: z.number().int().min(1, 'Sức chứa phải lớn hơn 0'),
});

type FormData = z.infer<typeof tableSchema>;

interface TableFormDialogProps {
  open: boolean;
  onClose: () => void;
  table: Table | null;
}

export function TableFormDialog({
  open,
  onClose,
  table,
}: TableFormDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = !!table;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(tableSchema),
    defaultValues: {
      number: '',
      capacity: 4,
    },
  });

  React.useEffect(() => {
    if (table) {
      reset({
        number: table.number,
        capacity: table.capacity,
      });
    } else {
      reset({
        number: '',
        capacity: 4,
      });
    }
  }, [table, reset]);

  const createMutation = useMutation({
    mutationFn: (data: CreateTableDto) => tablesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: UpdateTableDto) => {
      if (!table) throw new Error('No table to update');
      return tablesApi.update(table.id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      onClose();
    },
  });

  const onSubmit = async (data: FormData) => {
    if (isEditing) {
      await updateMutation.mutateAsync(data);
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Chỉnh sửa bàn' : 'Thêm bàn mới'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="number">Số bàn *</Label>
            <Input
              id="number"
              placeholder="Ví dụ: 1, 2, A1..."
              {...register('number')}
            />
            {errors.number && (
              <p className="text-sm text-red-500">{errors.number.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="capacity">Sức chứa (người) *</Label>
            <Input
              id="capacity"
              type="number"
              min="1"
              placeholder="4"
              {...register('capacity', {
                valueAsNumber: true,
                value: 4,
              })}
            />
            {errors.capacity && (
              <p className="text-sm text-red-500">
                {errors.capacity.message}
              </p>
            )}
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
