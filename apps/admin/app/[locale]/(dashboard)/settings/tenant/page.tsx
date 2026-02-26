'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from '@/components/ui';
import { tenantsApi, type UpdateTenantDto } from '@/lib/tenants-api';
import { useAuth } from '@/providers/auth-provider';

export default function TenantSettingsPage() {
  const t = useTranslations('UI.settings');
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const tenantId = user?.tenantId ?? null;

  const tenantSettingsSchema = z
    .object({
      nameVi: z.string().optional(),
      nameEn: z.string().optional(),
      timezone: z.string().optional(),
      currency: z.string().optional(),
      businessHoursOpen: z.string().optional(),
      businessHoursClose: z.string().optional(),
    })
    .refine(
      (d) =>
        (d.nameVi?.trim() ?? '').length > 0 ||
        (d.nameEn?.trim() ?? '').length > 0,
      { message: t('restaurantNameRequired'), path: ['nameVi'] },
    );

  type TenantSettingsFormData = z.infer<typeof tenantSettingsSchema>;

  const { data: tenant, isLoading } = useQuery({
    queryKey: ['tenant', tenantId],
    queryFn: () => (tenantId ? tenantsApi.getById(tenantId) : null),
    enabled: !!tenantId,
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isDirty },
  } = useForm<TenantSettingsFormData>({
    resolver: zodResolver(tenantSettingsSchema),
    defaultValues: {
      nameVi: '',
      nameEn: '',
      timezone: 'Asia/Ho_Chi_Minh',
      currency: 'VND',
      businessHoursOpen: '08:00',
      businessHoursClose: '22:00',
    },
  });

  React.useEffect(() => {
    if (tenant) {
      reset({
        nameVi: tenant.name?.vi ?? '',
        nameEn: tenant.name?.en ?? '',
        timezone: tenant.settings?.timezone || 'Asia/Ho_Chi_Minh',
        currency: tenant.settings?.currency || 'VND',
        businessHoursOpen: tenant.settings?.businessHours?.open || '08:00',
        businessHoursClose: tenant.settings?.businessHours?.close || '22:00',
      });
    }
  }, [tenant, reset]);

  const updateMutation = useMutation({
    mutationFn: (data: UpdateTenantDto) => {
      if (!tenantId) throw new Error('No tenant ID');
      return tenantsApi.update(tenantId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant', tenantId] });
    },
  });

  const onSubmit = async (data: TenantSettingsFormData) => {
    const name: Record<string, string> = {};
    if (data.nameVi?.trim()) name.vi = data.nameVi.trim();
    if (data.nameEn?.trim()) name.en = data.nameEn.trim();
    await updateMutation.mutateAsync({
      name,
      settings: {
        timezone: data.timezone,
        currency: data.currency,
        businessHours: {
          open: data.businessHoursOpen || '08:00',
          close: data.businessHoursClose || '22:00',
        },
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-muted-foreground">{t('tenantNotFound')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('tenantSettingsTitle')}</h1>
        <p className="text-muted-foreground">{t('tenantSettingsSubtitle')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              {t('basicInfoTitle')}
            </CardTitle>
            <CardDescription>{t('basicInfoDescription')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="nameVi">{t('restaurantNameVi')}</Label>
                <Input
                  id="nameVi"
                  placeholder={t('restaurantNamePlaceholder')}
                  {...register('nameVi')}
                />
                {errors.nameVi && (
                  <p className="text-sm text-red-500">
                    {errors.nameVi.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="nameEn">{t('restaurantNameEn')}</Label>
                <Input
                  id="nameEn"
                  placeholder={t('restaurantNamePlaceholder')}
                  {...register('nameEn')}
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="timezone">{t('timezone')}</Label>
                <Controller
                  name="timezone"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="timezone" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Asia/Ho_Chi_Minh">
                          Việt Nam (GMT+7)
                        </SelectItem>
                        <SelectItem value="Asia/Bangkok">
                          Bangkok (GMT+7)
                        </SelectItem>
                        <SelectItem value="Asia/Singapore">
                          Singapore (GMT+8)
                        </SelectItem>
                        <SelectItem value="Asia/Tokyo">
                          Tokyo (GMT+9)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency">{t('currency')}</Label>
                <Controller
                  name="currency"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="currency" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="VND">VND - Việt Nam Đồng</SelectItem>
                        <SelectItem value="USD">USD - US Dollar</SelectItem>
                        <SelectItem value="EUR">EUR - Euro</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('businessHours')}</CardTitle>
            <CardDescription>{t('businessHoursDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="businessHoursOpen">{t('openTime')}</Label>
                <Input
                  id="businessHoursOpen"
                  type="time"
                  {...register('businessHoursOpen')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="businessHoursClose">{t('closeTime')}</Label>
                <Input
                  id="businessHoursClose"
                  type="time"
                  {...register('businessHoursClose')}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={!isDirty || updateMutation.isPending}>
            {updateMutation.isPending ? (
              <>
                <Spinner size="sm" className="mr-2" />
                {t('saving')}
              </>
            ) : (
              t('saveChanges')
            )}
          </Button>
        </div>

        {updateMutation.isSuccess && (
          <p className="text-center text-sm text-green-600">{t('saved')}</p>
        )}

        {updateMutation.isError && (
          <p className="text-center text-sm text-red-600">
            {t('errorOccurred')}
          </p>
        )}
      </form>
    </div>
  );
}
