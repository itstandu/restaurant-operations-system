'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from '@/components/ui';
import { Textarea } from '@/components/ui/textarea';
import { categoriesApi, getCategoryDisplayName } from '@/lib/categories-api';
import {
  type CreateMenuItemDto,
  type MenuItem,
  menuItemsApi,
  type UpdateMenuItemDto,
} from '@/lib/menu-items-api';

function createMenuItemSchema(t: ReturnType<typeof useTranslations>) {
  return z
    .object({
      categoryId: z.string().min(1, t('categoryRequired')),
      nameVi: z.string().optional(),
      nameEn: z.string().optional(),
      descriptionVi: z.string().optional(),
      descriptionEn: z.string().optional(),
      price: z.number().min(0, t('priceMin')),
      imageUrl: z
        .string()
        .url(t('imageUrlInvalid'))
        .optional()
        .or(z.literal('')),
    })
    .refine(
      (d) =>
        (d.nameVi?.trim() ?? '').length > 0 ||
        (d.nameEn?.trim() ?? '').length > 0,
      { message: t('itemNameRequired'), path: ['nameVi'] },
    );
}

type FormData = z.infer<ReturnType<typeof createMenuItemSchema>>;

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
  const t = useTranslations('UI.menu');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const isEditing = !!menuItem;

  const menuItemSchema = React.useMemo(() => createMenuItemSchema(t), [t]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      categoryId: '',
      nameVi: '',
      nameEn: '',
      descriptionVi: '',
      descriptionEn: '',
      price: 0,
      imageUrl: '',
    },
  });

  React.useEffect(() => {
    if (menuItem) {
      reset({
        categoryId: menuItem.categoryId,
        nameVi: menuItem.name?.vi ?? '',
        nameEn: menuItem.name?.en ?? '',
        descriptionVi: menuItem.description?.vi ?? '',
        descriptionEn: menuItem.description?.en ?? '',
        price: menuItem.price,
        imageUrl: menuItem.imageUrl || '',
      });
    } else {
      reset({
        categoryId: '',
        nameVi: '',
        nameEn: '',
        descriptionVi: '',
        descriptionEn: '',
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
    const name: Record<string, string> = {};
    if (data.nameVi?.trim()) name.vi = data.nameVi.trim();
    if (data.nameEn?.trim()) name.en = data.nameEn.trim();
    const description: Record<string, string> = {};
    if (data.descriptionVi?.trim()) description.vi = data.descriptionVi.trim();
    if (data.descriptionEn?.trim()) description.en = data.descriptionEn.trim();
    const submitData = {
      categoryId: data.categoryId,
      name,
      ...(Object.keys(description).length > 0 && { description }),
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
            {isEditing ? t('editItem') : t('createItem')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="categoryId">{t('category')} *</Label>
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value || '_'}
                  onValueChange={(v) => field.onChange(v === '_' ? '' : v)}
                >
                  <SelectTrigger id="categoryId" className="w-full">
                    <SelectValue placeholder={t('selectCategory')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_">{t('selectCategory')}</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {getCategoryDisplayName(cat, locale)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.categoryId && (
              <p className="text-sm text-red-500">
                {errors.categoryId.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="nameVi">{t('itemNameVi')} *</Label>
              <Input
                id="nameVi"
                placeholder={t('itemNamePlaceholder')}
                {...register('nameVi')}
              />
              {errors.nameVi && (
                <p className="text-sm text-red-500">{errors.nameVi.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="nameEn">{t('itemNameEn')}</Label>
              <Input
                id="nameEn"
                placeholder={t('itemNamePlaceholder')}
                {...register('nameEn')}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="descriptionVi">{t('itemDescriptionVi')}</Label>
              <Textarea
                id="descriptionVi"
                placeholder={t('itemDescriptionPlaceholder')}
                rows={3}
                {...register('descriptionVi')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="descriptionEn">{t('itemDescriptionEn')}</Label>
              <Textarea
                id="descriptionEn"
                placeholder={t('itemDescriptionPlaceholder')}
                rows={3}
                {...register('descriptionEn')}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">{t('price')} *</Label>
              <Input
                id="price"
                type="number"
                min="0"
                step="1000"
                placeholder={t('pricePlaceholder')}
                {...register('price', { valueAsNumber: true, value: 0 })}
              />
              {errors.price && (
                <p className="text-sm text-red-500">{errors.price.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="imageUrl">{t('imageUrl')}</Label>
              <Input
                id="imageUrl"
                type="url"
                placeholder={t('imageUrlPlaceholder')}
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
