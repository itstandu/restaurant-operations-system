'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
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
  type CreateTableDto,
  type Table,
  tablesApi,
  type UpdateTableDto,
} from '@/lib/tables-api';

function createTableSchema(t: ReturnType<typeof useTranslations>) {
  return z.object({
    number: z.string().min(1, t('UI.tables.numberRequired')),
    capacity: z.number().int().min(1, t('UI.tables.capacityRequired')),
  });
}

type FormData = z.infer<ReturnType<typeof createTableSchema>>;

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
  const t = useTranslations('UI.tables');
  const queryClient = useQueryClient();
  const isEditing = !!table;

  const tableSchema = React.useMemo(() => createTableSchema(t), [t]);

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
            {isEditing ? t('editTable') : t('createTable')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="number">{t('number')} *</Label>
            <Input
              id="number"
              placeholder={t('numberPlaceholder')}
              {...register('number')}
            />
            {errors.number && (
              <p className="text-sm text-red-500">{errors.number.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="capacity">
              {t('capacity')} ({t('capacityLabel')}) *
            </Label>
            <Input
              id="capacity"
              type="number"
              min="1"
              placeholder={t('capacityPlaceholder')}
              {...register('capacity', {
                valueAsNumber: true,
                value: 4,
              })}
            />
            {errors.capacity && (
              <p className="text-sm text-red-500">{errors.capacity.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner size="sm" className="mr-2" />
                  {t('saving')}
                </>
              ) : isEditing ? (
                t('update')
              ) : (
                t('create')
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
