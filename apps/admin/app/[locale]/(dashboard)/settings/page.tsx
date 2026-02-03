'use client';

import { Building2, Shield } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { Link } from '@/lib/i18n/routing';

const settingsLinks = [
  {
    key: 'tenant',
    href: '/settings/tenant',
    icon: Building2,
  },
  {
    key: 'roles',
    href: '/roles',
    icon: Shield,
  },
];

export default function SettingsPage() {
  const t = useTranslations('UI.settings');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('subtitle')}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {settingsLinks.map((link) => (
          <Link key={link.href} href={link.href}>
            <Card className="cursor-pointer transition-colors hover:bg-accent">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <link.icon className="h-5 w-5" />
                  {link.key === 'tenant'
                    ? t('tenantSettingsTitle')
                    : t('rolesPermissionsTitle')}
                </CardTitle>
                <CardDescription>
                  {link.key === 'tenant'
                    ? t('tenantSettingsDescription')
                    : t('rolesPermissionsDescription')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-sm text-primary">
                  {t('viewDetails')} →
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
