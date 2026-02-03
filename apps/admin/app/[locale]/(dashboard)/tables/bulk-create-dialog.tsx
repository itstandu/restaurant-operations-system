'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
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

function buildTableDtos(data: FormData): CreateTableDto[] {
  const tables: CreateTableDto[] = [];
  for (let i = 0; i < data.count; i++) {
    const number = data.prefix
      ? `${data.prefix}${data.startNumber + i}`
      : String(data.startNumber + i);
    tables.push({ number, capacity: data.capacity });
  }
  return tables;
}

interface BulkCreateTableDialogProps {
  open: boolean;
  onClose: () => void;
}

export function BulkCreateTableDialog({
  open,
  onClose,
}: BulkCreateTableDialogProps) {
  const t = useTranslations('UI.tables');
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
      const tables = buildTableDtos(data);
      const results = [];
      let failed = 0;
      for (const table of tables) {
        try {
          results.push(await tablesApi.create(table));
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
          title: t('bulkCreateFailed'),
          description: t('bulkCreateFailedDesc', { failed: data.failed }),
          variant: 'destructive',
        });
        return;
      }
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      onClose();
      reset();
      if (data.failed > 0) {
        toast({
          title: t('bulkCreatePartial'),
          description: t('bulkCreatePartialDesc', {
            created,
            failed: data.failed,
          }),
          variant: 'destructive',
        });
      } else if (created > 0) {
        toast({
          title: t('bulkCreateSuccess'),
          description: t('bulkCreateSuccessDesc', { count: created }),
        });
      }
    },
  });

  const onSubmit = (data: FormData) => bulkCreateMutation.mutateAsync(data);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('bulkCreateTitle')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="count">{t('count')} *</Label>
            <Input
              id="count"
              type="number"
              min="1"
              max="50"
              placeholder={t('countPlaceholder')}
              {...register('count', {
                valueAsNumber: true,
              })}
            />
            {errors.count && (
              <p className="text-sm text-red-500">{errors.count.message}</p>
            )}
            <p className="text-xs text-muted-foreground">{t('countMax')}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="prefix">{t('prefix')}</Label>
            <Input
              id="prefix"
              placeholder={t('prefixPlaceholder')}
              {...register('prefix')}
            />
            <p className="text-xs text-muted-foreground">
              {t('prefixExample')}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startNumber">{t('startNumber')}</Label>
              <Input
                id="startNumber"
                type="number"
                min="1"
                placeholder={t('startNumberPlaceholder')}
                {...register('startNumber', {
                  valueAsNumber: true,
                })}
              />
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
                })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner size="sm" className="mr-2" />
                  {t('creating')}
                </>
              ) : (
                t('createTables')
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
