'use client';

import * as React from 'react';

import { useHotkeys } from '@/hooks/use-hotkeys';
import { useRouter } from '@/lib/i18n/routing';
import { cn } from '@/lib/utils';

import { Header } from './header';
import { Sidebar } from './sidebar';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const router = useRouter();

  useHotkeys(
    React.useMemo(
      () => [
        {
          key: 'b',
          ctrl: true,
          handler: () => setSidebarCollapsed((prev) => !prev),
          description: 'Toggle sidebar',
        },
        {
          key: 'h',
          alt: true,
          handler: () => router.push('/'),
          description: 'Go to dashboard',
        },
        {
          key: 'o',
          alt: true,
          handler: () => router.push('/orders'),
          description: 'Go to orders',
        },
        {
          key: 'a',
          alt: true,
          handler: () => router.push('/analytics'),
          description: 'Go to analytics',
        },
        {
          key: 'r',
          alt: true,
          handler: () => router.push('/reports'),
          description: 'Go to reports',
        },
        {
          key: 's',
          alt: true,
          handler: () => router.push('/settings'),
          description: 'Go to settings',
        },
      ],
      [router],
    ),
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="hidden lg:block">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      </div>

      {mobileMenuOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      <div
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 transform transition-transform duration-300 lg:hidden',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <Sidebar onToggle={() => setMobileMenuOpen(false)} />
      </div>

      <div
        className={cn(
          'flex min-h-screen flex-col transition-all duration-300',
          sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64',
        )}
      >
        <Header onMenuClick={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
