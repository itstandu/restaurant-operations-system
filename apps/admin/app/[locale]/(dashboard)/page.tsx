'use client';

import {
  ChefHat,
  ClipboardList,
  DollarSign,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { useAuth } from '@/providers/auth-provider';

export default function DashboardPage() {
  const { user } = useAuth();
  const t = useTranslations('UI.dashboard');

  const stats = [
    {
      title: t('todayRevenue'),
      value: '12,500,000 VND',
      change: '+12%',
      icon: DollarSign,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: t('orders'),
      value: '48',
      change: '+8%',
      icon: ClipboardList,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: t('customers'),
      value: '156',
      change: '+15%',
      icon: Users,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      title: t('servingTables'),
      value: '12/20',
      change: '60%',
      icon: UtensilsCrossed,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          {t('greeting')}, {user?.firstName || user?.email}!
        </h1>
        <p className="text-muted-foreground">{t('overview')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className={`rounded-full p-2 ${stat.bgColor}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <div className="flex items-center text-xs text-muted-foreground">
                <TrendingUp className="mr-1 h-3 w-3 text-green-500" />
                <span className="text-green-500">{stat.change}</span>
                <span className="ml-1">{t('comparedToYesterday')}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="cursor-pointer transition-shadow hover:shadow-md">
          <CardHeader className="flex flex-row items-center gap-4">
            <div className="rounded-full bg-blue-100 p-3">
              <ClipboardList className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <CardTitle className="text-lg">{t('newOrder')}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {t('newOrderDesc')}
              </p>
            </div>
          </CardHeader>
        </Card>

        <Card className="cursor-pointer transition-shadow hover:shadow-md">
          <CardHeader className="flex flex-row items-center gap-4">
            <div className="rounded-full bg-orange-100 p-3">
              <ChefHat className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <CardTitle className="text-lg">{t('kitchenTitle')}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {t('kitchenDesc')}
              </p>
            </div>
          </CardHeader>
        </Card>

        <Card className="cursor-pointer transition-shadow hover:shadow-md">
          <CardHeader className="flex flex-row items-center gap-4">
            <div className="rounded-full bg-green-100 p-3">
              <DollarSign className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <CardTitle className="text-lg">{t('paymentTitle')}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {t('paymentDesc')}
              </p>
            </div>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
