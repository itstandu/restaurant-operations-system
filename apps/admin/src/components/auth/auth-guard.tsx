'use client';

import { useRouter } from 'next/navigation';
import * as React from 'react';

import { Spinner } from '@/components/ui';
import { useAuth } from '@/providers/auth-provider';

import { AccessDenied } from './access-denied';

interface AuthGuardProps {
  children: React.ReactNode;
  requiredPermissions?: string[];
  requiredRoles?: string[];
  fallback?: React.ReactNode;
}

export function AuthGuard({
  children,
  requiredPermissions = [],
  requiredRoles = [],
  fallback,
}: AuthGuardProps) {
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useAuth();

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      fallback ?? (
        <div className="flex min-h-screen items-center justify-center">
          <Spinner size="lg" />
        </div>
      )
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (!user) {
    return <AccessDenied />;
  }

  const hasRole =
    requiredRoles.length === 0 ||
    requiredRoles.some((r) => user.roles.includes(r));
  const hasPermission =
    requiredPermissions.length === 0 ||
    requiredPermissions.every((p) => user.permissions.includes(p));

  if (!hasRole || !hasPermission) {
    return <AccessDenied />;
  }

  return <>{children}</>;
}
