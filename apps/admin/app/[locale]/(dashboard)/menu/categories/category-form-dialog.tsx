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
  categoriesApi,
  type Category,
  type CreateCategoryDto,
  type UpdateCategoryDto,
} from '@/lib/categories-api';

function createCategorySchema(t: ReturnType<typeof useTranslations>) {
  return z
    .object({
      nameVi: z.string().optional(),
      nameEn: z.string().optional(),
      displayOrder: z.number().int().min(0),
    })
    .refine(
      (d) =>
        (d.nameVi?.trim() ?? '').length > 0 ||
        (d.nameEn?.trim() ?? '').length > 0,
      {
        message: t('categoryNameRequired'),
        path: ['nameVi'],
      },
    );
}

type FormData = z.infer<ReturnType<typeof createCategorySchema>>;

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
  const t = useTranslations('UI.menu');
  const queryClient = useQueryClient();
  const isEditing = !!category;

  const categorySchema = React.useMemo(() => createCategorySchema(t), [t]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      nameVi: '',
      nameEn: '',
      displayOrder: 0,
    },
  });

  React.useEffect(() => {
    if (category) {
      reset({
        nameVi: category.name?.vi ?? '',
        nameEn: category.name?.en ?? '',
        displayOrder: category.displayOrder,
      });
    } else {
      reset({
        nameVi: '',
        nameEn: '',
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
    const name: Record<string, string> = {};
    if (data.nameVi?.trim()) name.vi = data.nameVi.trim();
    if (data.nameEn?.trim()) name.en = data.nameEn.trim();
    const submitData: CreateCategoryDto | UpdateCategoryDto = {
      name,
      displayOrder: data.displayOrder ?? 0,
    };
    if (isEditing) {
      await updateMutation.mutateAsync(submitData as UpdateCategoryDto);
    } else {
      await createMutation.mutateAsync(submitData as CreateCategoryDto);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t('editCategory') : t('createCategory')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="nameVi">{t('nameVi')}</Label>
              <Input
                id="nameVi"
                placeholder={t('nameViPlaceholder')}
                {...register('nameVi')}
              />
              {errors.nameVi && (
                <p className="text-sm text-red-500">{errors.nameVi.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="nameEn">{t('nameEn')}</Label>
              <Input
                id="nameEn"
                placeholder={t('nameEnPlaceholder')}
                {...register('nameEn')}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="displayOrder">{t('displayOrder')}</Label>
            <Input
              id="displayOrder"
              type="number"
              min="0"
              placeholder={t('displayOrderPlaceholder')}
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
              {t('displayOrderHint')}
            </p>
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
