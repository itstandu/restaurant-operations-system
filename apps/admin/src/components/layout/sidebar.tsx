'use client';

import {
  Activity,
  BarChart3,
  ChefHat,
  ClipboardList,
  CreditCard,
  FileText,
  Home,
  LogOut,
  Menu as MenuIcon,
  Receipt,
  Settings,
  Shield,
  Table,
  Tag,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui';
import { Link, usePathname } from '@/lib/i18n/routing';
import { cn } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

const navigation = [
  { key: 'dashboard', href: '/', icon: Home },
  { key: 'orders', href: '/orders', icon: ClipboardList },
  { key: 'orderHistory', href: '/orders/history', icon: Receipt },
  { key: 'payments', href: '/payments', icon: CreditCard },
  { key: 'kitchen', href: '/kitchen', icon: ChefHat },
  { key: 'users', href: '/users', icon: Users },
  { key: 'roles', href: '/roles', icon: Shield },
  {
    key: 'menu',
    href: '/menu/categories',
    icon: UtensilsCrossed,
  },
  { key: 'tables', href: '/tables', icon: Table },
  { key: 'promotions', href: '/promotions', icon: Tag },
  { key: 'reports', href: '/reports', icon: BarChart3 },
  { key: 'analytics', href: '/analytics', icon: TrendingUp },
  { key: 'monitoring', href: '/monitoring', icon: Activity },
  { key: 'auditLogs', href: '/audit-logs', icon: FileText },
  { key: 'settings', href: '/settings', icon: Settings },
];

interface SidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

export function Sidebar({ collapsed = false, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const t = useTranslations('UI.nav');
  const tCommon = useTranslations('UI.common');

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 flex h-screen flex-col border-r bg-sidebar-background transition-all duration-300',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      <div className="flex h-16 items-center justify-between border-b px-4">
        {!collapsed && (
          <Link href="/" className="flex items-center gap-2">
            <ChefHat className="h-8 w-8 text-primary" />
            <span className="text-lg font-semibold">{tCommon('appName')}</span>
          </Link>
        )}
        {collapsed && (
          <Link href="/" className="mx-auto">
            <ChefHat className="h-8 w-8 text-primary" />
          </Link>
        )}
        {onToggle && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onToggle}
                  className={cn(collapsed && 'mx-auto')}
                  aria-label={
                    collapsed ? t('expandSidebar') : t('collapseSidebar')
                  }
                >
                  <MenuIcon className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>{collapsed ? t('expandSidebar') : t('collapseSidebar')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-2">
        <TooltipProvider delayDuration={300}>
          {navigation.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/' && pathname.startsWith(item.href));
            const itemName = t(item.key);

            const linkContent = (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                  collapsed && 'justify-center px-2',
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span>{itemName}</span>}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.key}>
                  <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                  <TooltipContent side="right">
                    <p>{itemName}</p>
                  </TooltipContent>
                </Tooltip>
              );
            }

            return linkContent;
          })}
        </TooltipProvider>
      </nav>

      <div className="border-t p-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                className={cn(
                  'w-full justify-start gap-3 text-sidebar-foreground',
                  collapsed && 'justify-center px-2',
                )}
                onClick={() => logout()}
              >
                <LogOut className="h-5 w-5" />
                {!collapsed && <span>{t('logout')}</span>}
              </Button>
            </TooltipTrigger>
            {collapsed && (
              <TooltipContent side="right">
                <p>{t('logout')}</p>
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
      </div>
    </aside>
  );
}
