'use client';

import dayjs from 'dayjs';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import {
  DatePicker,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useErrorTranslation } from '@/hooks/useErrorTranslation';
import { calculateDiscountPreview } from '@/lib/promotion-utils';
import {
  type CreatePromotionDto,
  type Promotion,
  promotionsApi,
} from '@/lib/promotions-api';

export default function EditPromotionPage() {
  const t = useTranslations('UI.promotions');
  const { toast } = useToast();
  const { translateError } = useErrorTranslation();
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const locale = params.locale as string;

  const [promotion, setPromotion] = useState<Promotion | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    code: '',
    nameVi: '',
    nameEn: '',
    descriptionVi: '',
    descriptionEn: '',
    discountType: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED' | 'BOGO',
    discountValue: '',
    minOrderAmount: '',
    maxDiscountAmount: '',
    startDate: undefined as Date | undefined,
    endDate: undefined as Date | undefined,
    usageLimit: '',
    isActive: true,
  });
  const [previewSubtotal, setPreviewSubtotal] = useState('');

  const previewResult = calculateDiscountPreview(parseFloat(previewSubtotal), {
    discountType: formData.discountType,
    discountValue: formData.discountValue,
    minOrderAmount: formData.minOrderAmount,
    maxDiscountAmount: formData.maxDiscountAmount,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const data = await promotionsApi.getById(id);
        if (cancelled) return;
        setPromotion(data);
        const startDateValue = dayjs(data.startDate).toDate();
        const endDateValue = dayjs(data.endDate).toDate();
        setFormData({
          code: data.code,
          nameVi: data.name?.vi ?? '',
          nameEn: data.name?.en ?? '',
          descriptionVi: data.description?.vi ?? '',
          descriptionEn: data.description?.en ?? '',
          discountType: data.discountType,
          discountValue: String(data.discountValue),
          minOrderAmount: data.minOrderAmount
            ? String(data.minOrderAmount)
            : '',
          maxDiscountAmount: data.maxDiscountAmount
            ? String(data.maxDiscountAmount)
            : '',
          startDate: startDateValue,
          endDate: endDateValue,
          usageLimit: data.usageLimit != null ? String(data.usageLimit) : '',
          isActive: data.isActive,
        });
      } catch {
        if (!cancelled) router.replace(`/${locale}/promotions`);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, locale, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promotion) return;
    if (!formData.startDate || !formData.endDate) {
      toast({
        title: t('updateFailed'),
        description: t('startDate') + ' & ' + t('endDate') + ' bắt buộc',
        variant: 'destructive',
      });
      return;
    }
    try {
      setSaving(true);
      const dto: CreatePromotionDto = {
        code: formData.code,
        name: {
          vi: formData.nameVi,
          en: formData.nameEn,
        },
        description:
          formData.descriptionVi || formData.descriptionEn
            ? {
                vi: formData.descriptionVi,
                en: formData.descriptionEn,
              }
            : undefined,
        discountType: formData.discountType,
        discountValue: parseFloat(formData.discountValue),
        minOrderAmount: formData.minOrderAmount
          ? parseFloat(formData.minOrderAmount)
          : undefined,
        maxDiscountAmount: formData.maxDiscountAmount
          ? parseFloat(formData.maxDiscountAmount)
          : undefined,
        startDate: dayjs(formData.startDate).toISOString(),
        endDate: dayjs(formData.endDate).toISOString(),
        usageLimit: formData.usageLimit
          ? parseInt(formData.usageLimit, 10)
          : undefined,
        isActive: formData.isActive,
      };
      await promotionsApi.update(id, dto);
      toast({ title: t('updateSuccess') });
      router.push(`/${locale}/promotions`);
    } catch (error) {
      toast({
        title: t('updateFailed'),
        description: translateError(error),
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !promotion) {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-muted-foreground">{t('loading')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/${locale}/promotions`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">{t('editPromotion')}</h1>
          <p className="text-muted-foreground">
            {t('editPromotionDescription')}
          </p>
        </div>
      </div>

      {promotion && (
        <Card>
          <CardHeader>
            <CardTitle>{t('usageStatistics')}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {t('usageCountLabel')}: {promotion.usageCount}
              {promotion.usageLimit != null ? ` / ${promotion.usageLimit}` : ''}
            </p>
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit}>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('basicInfo')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="code">{t('code')} *</Label>
                <Input
                  id="code"
                  required
                  value={formData.code}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      code: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="SUMMER2024"
                />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="nameVi">{t('nameVi')} *</Label>
                  <Input
                    id="nameVi"
                    required
                    value={formData.nameVi}
                    onChange={(e) =>
                      setFormData({ ...formData, nameVi: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="nameEn">{t('nameEn')} *</Label>
                  <Input
                    id="nameEn"
                    required
                    value={formData.nameEn}
                    onChange={(e) =>
                      setFormData({ ...formData, nameEn: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="descriptionVi">{t('descriptionVi')}</Label>
                  <Textarea
                    id="descriptionVi"
                    value={formData.descriptionVi}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        descriptionVi: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="descriptionEn">{t('descriptionEn')}</Label>
                  <Textarea
                    id="descriptionEn"
                    value={formData.descriptionEn}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        descriptionEn: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('discountSettings')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="discountType">{t('discountType')} *</Label>
                <Select
                  value={formData.discountType}
                  onValueChange={(value: 'PERCENTAGE' | 'FIXED' | 'BOGO') =>
                    setFormData({ ...formData, discountType: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">
                      {t('discountTypePercentage')}
                    </SelectItem>
                    <SelectItem value="FIXED">
                      {t('discountTypeFixed')}
                    </SelectItem>
                    <SelectItem value="BOGO">
                      {t('discountTypeBogo')}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="discountValue">{t('discountValue')} *</Label>
                <Input
                  id="discountValue"
                  type="number"
                  required
                  min={0}
                  step={formData.discountType === 'PERCENTAGE' ? '0.01' : '1'}
                  value={formData.discountValue}
                  onChange={(e) =>
                    setFormData({ ...formData, discountValue: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="minOrderAmount">{t('minOrder')}</Label>
                  <Input
                    id="minOrderAmount"
                    type="number"
                    min={0}
                    value={formData.minOrderAmount}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        minOrderAmount: e.target.value,
                      })
                    }
                  />
                </div>
                {formData.discountType === 'PERCENTAGE' && (
                  <div>
                    <Label htmlFor="maxDiscountAmount">
                      {t('maxDiscountAmount')}
                    </Label>
                    <Input
                      id="maxDiscountAmount"
                      type="number"
                      min={0}
                      value={formData.maxDiscountAmount}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          maxDiscountAmount: e.target.value,
                        })
                      }
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('previewTitle')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="previewSubtotal">{t('previewSubtotal')}</Label>
                <Input
                  id="previewSubtotal"
                  type="number"
                  min={0}
                  step={1000}
                  value={previewSubtotal}
                  onChange={(e) => setPreviewSubtotal(e.target.value)}
                  placeholder="500000"
                />
                {previewResult != null && (
                  <div className="space-y-1 pt-2 text-sm">
                    <p>
                      {t('previewDiscount')}:{' '}
                      <span className="font-medium">
                        {previewResult.discount.toLocaleString()} đ
                      </span>
                    </p>
                    <p>
                      {t('previewFinal')}:{' '}
                      <span className="font-bold">
                        {previewResult.final.toLocaleString()} đ
                      </span>
                    </p>
                  </div>
                )}
                {formData.discountType === 'BOGO' && (
                  <p className="text-sm text-muted-foreground">
                    {t('previewBogoNote')}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('validity')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <DatePicker
                    mode="single"
                    hasTime
                    label={t('startDate')}
                    value={formData.startDate}
                    onChange={(val) => {
                      if (val) setFormData({ ...formData, startDate: val[0] });
                    }}
                    placeholder="Chọn ngày và giờ"
                  />
                </div>
                <div>
                  <DatePicker
                    mode="single"
                    hasTime
                    label={t('endDate')}
                    value={formData.endDate}
                    onChange={(val) => {
                      if (val) setFormData({ ...formData, endDate: val[0] });
                    }}
                    placeholder="Chọn ngày và giờ"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="usageLimit">{t('usageLimit')}</Label>
                <Input
                  id="usageLimit"
                  type="number"
                  min={1}
                  value={formData.usageLimit}
                  onChange={(e) =>
                    setFormData({ ...formData, usageLimit: e.target.value })
                  }
                  placeholder={t('usageLimitPlaceholder')}
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isActive: checked })
                  }
                />
                <Label htmlFor="isActive">{t('active')}</Label>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Link href={`/${locale}/promotions`}>
              <Button type="button" variant="outline">
                {t('cancel')}
              </Button>
            </Link>
            <Button type="submit" disabled={saving}>
              {saving ? t('saving') : t('save')}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
