'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Spinner,
} from '@/components/ui';
import { categoriesApi, getCategoryDisplayName } from '@/lib/categories-api';
import {
  getMenuItemDescription,
  getMenuItemDisplayName,
  menuItemsApi,
} from '@/lib/menu-items-api';
import { formatPrice } from '@/lib/utils';

export default function MenuPreviewPage() {
  const locale = useLocale();
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const { data: menuItemsData, isLoading: itemsLoading } = useQuery({
    queryKey: ['menu-items', 'preview'],
    queryFn: () => menuItemsApi.getAll({ limit: 1000 }),
  });

  const menuItems = React.useMemo(
    () => menuItemsData?.data ?? [],
    [menuItemsData?.data],
  );
  const isLoading = categoriesLoading || itemsLoading;

  const menuItemsByCategory = React.useMemo(() => {
    const grouped: Record<string, typeof menuItems> = {};
    categories.forEach((cat) => {
      grouped[cat.id] = menuItems.filter(
        (item) => item.categoryId === cat.id && item.isAvailable,
      );
    });
    return grouped;
  }, [categories, menuItems]);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Xem trước Menu</h1>
          <p className="text-muted-foreground">
            Xem menu như khách hàng sẽ thấy
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/menu/items">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Quay lại
          </Link>
        </Button>
      </div>

      <div className="space-y-8">
        {categories
          .filter((cat) => cat.isActive)
          .map((category) => {
            const items = menuItemsByCategory[category.id] || [];
            if (items.length === 0) return null;

            return (
              <div key={category.id} className="space-y-4">
                <h2 className="text-xl font-semibold">
                  {getCategoryDisplayName(category, locale)}
                </h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => (
                    <Card key={item.id}>
                      {item.imageUrl && (
                        <div className="aspect-video w-full overflow-hidden rounded-t-lg">
                          <img
                            src={item.imageUrl}
                            alt={getMenuItemDisplayName(item, locale)}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <CardHeader>
                        <CardTitle className="text-lg">
                          {getMenuItemDisplayName(item, locale)}
                        </CardTitle>
                        {getMenuItemDescription(item, locale) && (
                          <p className="text-sm text-muted-foreground">
                            {getMenuItemDescription(item, locale)}
                          </p>
                        )}
                      </CardHeader>
                      <CardContent>
                        <p className="text-lg font-semibold text-primary">
                          {formatPrice(item.price)}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
      </div>

      {categories.filter((cat) => cat.isActive).length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-lg font-medium">Chưa có danh mục nào</p>
            <p className="text-muted-foreground">
              Thêm danh mục và món ăn để xem preview
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
