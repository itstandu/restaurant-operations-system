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
import { useToast } from '@/hooks/use-toast';
import { type CreateTableDto, tablesApi } from '@/lib/tables-api';

const bulkCreateSchema = z.object({
  count: z.number().int().min(1).max(50),
  prefix: z.string().optional(),
  startNumber: z.number().int().min(1),
  capacity: z.number().int().min(1),
});

type FormData = z.infer<typeof bulkCreateSchema>;

interface BulkCreateTableDialogProps {
  open: boolean;
  onClose: () => void;
}

export function BulkCreateTableDialog({
  open,
  onClose,
}: BulkCreateTableDialogProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(bulkCreateSchema),
    defaultValues: {
      count: 5,
      prefix: '',
      startNumber: 1,
      capacity: 4,
    },
  });

  const bulkCreateMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const tables: CreateTableDto[] = [];
      for (let i = 0; i < data.count; i++) {
        const number = data.prefix
          ? `${data.prefix}${data.startNumber + i}`
          : String(data.startNumber + i);
        tables.push({
          number,
          capacity: data.capacity,
        });
      }

      const results = [];
      let failed = 0;
      for (const table of tables) {
        try {
          const result = await tablesApi.create(table);
          results.push(result);
        } catch {
          failed += 1;
        }
      }
      return { results, failed };
    },
    onSuccess: (data) => {
      const created = data.results.length;
      if (data.failed > 0 && created === 0) {
        toast({
          title: 'Tạo bàn thất bại',
          description: `Không thể tạo bàn nào. ${data.failed} lần thử đã thất bại (có thể trùng số).`,
          variant: 'destructive',
        });
        return;
      }
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      onClose();
      reset();
      if (data.failed > 0) {
        toast({
          title: 'Tạo bàn một phần',
          description: `Đã tạo ${created} bàn, ${data.failed} thất bại (có thể trùng số).`,
          variant: 'destructive',
        });
      } else if (created > 0) {
        toast({
          title: 'Đã tạo bàn',
          description: `Đã tạo ${created} bàn thành công.`,
        });
      }
    },
  });

  const onSubmit = async (data: FormData) => {
    await bulkCreateMutation.mutateAsync(data);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tạo nhiều bàn cùng lúc</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="count">Số lượng bàn *</Label>
            <Input
              id="count"
              type="number"
              min="1"
              max="50"
              placeholder="5"
              {...register('count', {
                valueAsNumber: true,
              })}
            />
            {errors.count && (
              <p className="text-sm text-red-500">{errors.count.message}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Tối đa 50 bàn mỗi lần
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="prefix">Tiền tố (tùy chọn)</Label>
            <Input
              id="prefix"
              placeholder="Ví dụ: A, Bàn..."
              {...register('prefix')}
            />
            <p className="text-xs text-muted-foreground">
              Ví dụ: "A" sẽ tạo A1, A2, A3...
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startNumber">Số bắt đầu</Label>
              <Input
                id="startNumber"
                type="number"
                min="1"
                placeholder="1"
                {...register('startNumber', {
                  valueAsNumber: true,
                })}
              />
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
                })}
              />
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
                  Đang tạo...
                </>
              ) : (
                'Tạo bàn'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
