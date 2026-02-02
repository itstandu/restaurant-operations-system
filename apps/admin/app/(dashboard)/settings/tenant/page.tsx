'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2 } from 'lucide-react';
import * as React from 'react';
import { useForm } from 'react-hook-form';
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
  Spinner,
} from '@/components/ui';
import { tokenManager } from '@/lib/api-client';
import { tenantsApi, type UpdateTenantDto } from '@/lib/tenants-api';

const tenantSettingsSchema = z.object({
  name: z.string().min(1, 'Tên nhà hàng không được để trống'),
  timezone: z.string().optional(),
  currency: z.string().optional(),
  businessHoursOpen: z.string().optional(),
  businessHoursClose: z.string().optional(),
});

type TenantSettingsFormData = z.infer<typeof tenantSettingsSchema>;

export default function TenantSettingsPage() {
  const queryClient = useQueryClient();
  const tenantId = tokenManager.getTenantId();

  const { data: tenant, isLoading } = useQuery({
    queryKey: ['tenant', tenantId],
    queryFn: () => (tenantId ? tenantsApi.getById(tenantId) : null),
    enabled: !!tenantId,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<TenantSettingsFormData>({
    resolver: zodResolver(tenantSettingsSchema),
    defaultValues: {
      name: '',
      timezone: 'Asia/Ho_Chi_Minh',
      currency: 'VND',
      businessHoursOpen: '08:00',
      businessHoursClose: '22:00',
    },
  });

  React.useEffect(() => {
    if (tenant) {
      reset({
        name: tenant.name,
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
    await updateMutation.mutateAsync({
      name: data.name,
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
        <p className="text-muted-foreground">Không tìm thấy thông tin tenant</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Cài đặt nhà hàng</h1>
        <p className="text-muted-foreground">
          Quản lý thông tin và cài đặt của nhà hàng
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Thông tin cơ bản
            </CardTitle>
            <CardDescription>
              Thông tin chung về nhà hàng của bạn
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Tên nhà hàng</Label>
              <Input
                id="name"
                placeholder="Nhập tên nhà hàng"
                {...register('name')}
              />
              {errors.name && (
                <p className="text-sm text-red-500">{errors.name.message}</p>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="timezone">Múi giờ</Label>
                <select
                  id="timezone"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  {...register('timezone')}
                >
                  <option value="Asia/Ho_Chi_Minh">Việt Nam (GMT+7)</option>
                  <option value="Asia/Bangkok">Bangkok (GMT+7)</option>
                  <option value="Asia/Singapore">Singapore (GMT+8)</option>
                  <option value="Asia/Tokyo">Tokyo (GMT+9)</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency">Đơn vị tiền tệ</Label>
                <select
                  id="currency"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  {...register('currency')}
                >
                  <option value="VND">VND - Việt Nam Đồng</option>
                  <option value="USD">USD - US Dollar</option>
                  <option value="EUR">EUR - Euro</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Business Hours */}
        <Card>
          <CardHeader>
            <CardTitle>Giờ hoạt động</CardTitle>
            <CardDescription>
              Thiết lập giờ mở cửa và đóng cửa của nhà hàng
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="businessHoursOpen">Giờ mở cửa</Label>
                <Input
                  id="businessHoursOpen"
                  type="time"
                  {...register('businessHoursOpen')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="businessHoursClose">Giờ đóng cửa</Label>
                <Input
                  id="businessHoursClose"
                  type="time"
                  {...register('businessHoursClose')}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button type="submit" disabled={!isDirty || updateMutation.isPending}>
            {updateMutation.isPending ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Đang lưu...
              </>
            ) : (
              'Lưu thay đổi'
            )}
          </Button>
        </div>

        {updateMutation.isSuccess && (
          <p className="text-center text-sm text-green-600">
            Đã lưu thay đổi thành công!
          </p>
        )}

        {updateMutation.isError && (
          <p className="text-center text-sm text-red-600">
            Có lỗi xảy ra. Vui lòng thử lại.
          </p>
        )}
      </form>
    </div>
  );
}
