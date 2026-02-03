'use client';

import { Building2, Shield } from 'lucide-react';
import Link from 'next/link';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';

const settingsLinks = [
  {
    title: 'Cài đặt nhà hàng',
    description: 'Quản lý thông tin và cài đặt của nhà hàng',
    href: '/settings/tenant',
    icon: Building2,
  },
  {
    title: 'Vai trò & Quyền',
    description: 'Quản lý vai trò và phân quyền người dùng',
    href: '/roles',
    icon: Shield,
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Cài đặt</h1>
        <p className="text-muted-foreground">Quản lý các cài đặt hệ thống</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {settingsLinks.map((link) => (
          <Link key={link.href} href={link.href}>
            <Card className="cursor-pointer transition-colors hover:bg-accent">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <link.icon className="h-5 w-5" />
                  {link.title}
                </CardTitle>
                <CardDescription>{link.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-sm text-primary">Xem chi tiết →</span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
