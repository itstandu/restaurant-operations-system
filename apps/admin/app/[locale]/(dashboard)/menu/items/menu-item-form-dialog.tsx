'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { Textarea } from '@/components/ui/textarea';
import { categoriesApi } from '@/lib/categories-api';
import {
  type CreateMenuItemDto,
  type MenuItem,
  menuItemsApi,
  type UpdateMenuItemDto,
} from '@/lib/menu-items-api';

function createMenuItemSchema(t: ReturnType<typeof useTranslations>) {
  return z.object({
    categoryId: z.string().min(1, t('UI.menu.categoryRequired')),
    name: z.string().min(1, t('UI.menu.itemNameRequired')),
    description: z.string().optional(),
    price: z.number().min(0, t('UI.menu.priceMin')),
    imageUrl: z
      .string()
      .url(t('UI.menu.imageUrlInvalid'))
      .optional()
      .or(z.literal('')),
  });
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
            {isEditing ? t('editItem') : t('createItem')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="categoryId">{t('category')} *</Label>
            <select
              id="categoryId"
              {...register('categoryId')}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">{t('selectCategory')}</option>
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
            <Label htmlFor="name">{t('itemName')} *</Label>
            <Input
              id="name"
              placeholder={t('itemNamePlaceholder')}
              {...register('name')}
            />
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">{t('itemDescription')}</Label>
            <Textarea
              id="description"
              placeholder={t('itemDescriptionPlaceholder')}
              rows={3}
              {...register('description')}
            />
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
