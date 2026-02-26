'use client';

import { useQuery } from '@tanstack/react-query';
import { Filter, Plus, RefreshCw, Search, Tag } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useQueryParams } from '@/hooks/use-query-params';
import { Link } from '@/lib/i18n/routing';
import { type Promotion, promotionsApi } from '@/lib/promotions-api';
import { promotionsParamsParser } from '@/lib/query-params';
import dayjs from '@/utils/dayjs';

export default function PromotionsPage() {
  const t = useTranslations('UI.promotions');
  const tCommon = useTranslations('UI.common');
  const locale = useLocale();

  const [params, setParams] = useQueryParams(promotionsParamsParser);

  const [searchInput, setSearchInput] = React.useState(params.q);
  React.useEffect(() => setSearchInput(params.q), [params.q]);

  const [advancedFilterOpen, setAdvancedFilterOpen] = React.useState(false);

  const filters: { isActive?: boolean; search?: string } = {};
  const activeStr = String(params.active || '');
  if (activeStr !== 'all') {
    filters.isActive = activeStr === 'active';
  }
  const qStr = String(params.q || '');
  if (qStr) {
    filters.search = qStr;
  }

  const {
    data: promotions = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['promotions', params.q, params.active],
    queryFn: () => promotionsApi.getAll(filters),
  });

  const handleSearch = () => {
    setParams({ q: searchInput });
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
      <div>
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('description')}</p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchPlaceholder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {tCommon('refresh')}
          </Button>
          <Link href="/promotions/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              {t('createPromotion')}
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={activeStr || 'all'}
            onValueChange={(v) => setParams({ active: v })}
          >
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
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAdvancedFilterOpen(true)}>
            <Filter className="mr-2 h-4 w-4" />
            {tCommon('advancedSearch')}
          </Button>
        </div>
      </div>

      {isLoading ? (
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
            <Link href="/promotions/new">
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
            <Link key={promotion.id} href={`/promotions/${promotion.id}`}>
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
                      {t('period')}: {dayjs(promotion.startDate).format('L')} -{' '}
                      {dayjs(promotion.endDate).format('L')}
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
      <Dialog open={advancedFilterOpen} onOpenChange={setAdvancedFilterOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{tCommon('advancedSearch')}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {t('advancedFilterComingSoon')}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
