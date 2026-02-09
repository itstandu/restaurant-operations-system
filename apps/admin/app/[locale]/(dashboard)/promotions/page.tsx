'use client';

import axios from 'axios';
import { Plus, Search, Tag } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useErrorTranslation } from '@/hooks/useErrorTranslation';
import { type Promotion, promotionsApi } from '@/lib/promotions-api';

export default function PromotionsPage() {
  const t = useTranslations('UI.promotions');
  const { toast } = useToast();
  const { translateError } = useErrorTranslation();
  const params = useParams();
  const locale = params.locale as string;

  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterActive, setFilterActive] = useState<string>('all');

  const loadPromotions = useCallback(async () => {
    try {
      setLoading(true);
      const filters: { isActive?: boolean; search?: string } = {};
      if (filterActive !== 'all') {
        filters.isActive = filterActive === 'active';
      }
      if (search) {
        filters.search = search;
      }
      const data = await promotionsApi.getAll(filters);
      setPromotions(data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 429) {
        toast({
          title: t('loadFailed'),
          description: translateError(error),
          variant: 'destructive',
        });
        return;
      }

      toast({
        title: t('loadFailed'),
        description: translateError(error),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [filterActive, search, t, toast, translateError]);

  useEffect(() => {
    void loadPromotions();
  }, [loadPromotions]);

  const handleSearch = () => {
    loadPromotions();
  };

  const getDiscountTypeLabel = (type: string) => {
    switch (type) {
      case 'PERCENTAGE':
        return t('discountTypePercentage');
      case 'FIXED':
        return t('discountTypeFixed');
      case 'BOGO':
        return t('discountTypeBogo');
      default:
        return type;
    }
  };

  const getDiscountDisplay = (promotion: Promotion) => {
    switch (promotion.discountType) {
      case 'PERCENTAGE':
        return `${promotion.discountValue}%`;
      case 'FIXED':
        return `${promotion.discountValue.toLocaleString()} đ`;
      case 'BOGO':
        return 'BOGO';
      default:
        return promotion.discountValue;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t('title')}</h1>
          <p className="text-muted-foreground">{t('description')}</p>
        </div>
        <Link href={`/${locale}/promotions/new`}>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            {t('createPromotion')}
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('searchAndFilter')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t('searchPlaceholder')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={filterActive} onValueChange={setFilterActive}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filterAll')}</SelectItem>
                <SelectItem value="active">{t('filterActive')}</SelectItem>
                <SelectItem value="inactive">{t('filterInactive')}</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleSearch}>{t('search')}</Button>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">{t('loading')}</p>
        </div>
      ) : promotions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Tag className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium">{t('noPromotions')}</p>
            <p className="text-muted-foreground mb-4">
              {t('noPromotionsDescription')}
            </p>
            <Link href={`/${locale}/promotions/new`}>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t('createPromotion')}
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {promotions.map((promotion) => (
            <Link
              key={promotion.id}
              href={`/${locale}/promotions/${promotion.id}`}
            >
              <Card className="cursor-pointer hover:border-primary transition-colors">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">
                      {promotion.name[locale as 'vi' | 'en'] ||
                        promotion.name.vi}
                    </CardTitle>
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        promotion.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {promotion.isActive ? t('active') : t('inactive')}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {t('code')}:{' '}
                    <span className="font-mono font-bold">
                      {promotion.code}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      {t('discountType')}:
                    </span>
                    <span className="font-medium">
                      {getDiscountTypeLabel(promotion.discountType)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      {t('discountValue')}:
                    </span>
                    <span className="font-bold text-lg text-primary">
                      {getDiscountDisplay(promotion)}
                    </span>
                  </div>
                  {promotion.minOrderAmount && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        {t('minOrder')}:
                      </span>
                      <span>{promotion.minOrderAmount.toLocaleString()} đ</span>
                    </div>
                  )}
                  <div className="pt-2 border-t">
                    <div className="text-xs text-muted-foreground">
                      {t('period')}:{' '}
                      {new Date(promotion.startDate).toLocaleDateString()} -{' '}
                      {new Date(promotion.endDate).toLocaleDateString()}
                    </div>
                    {promotion.usageLimit && (
                      <div className="text-xs text-muted-foreground">
                        {t('usage')}: {promotion.usageCount} /{' '}
                        {promotion.usageLimit}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
