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

  const hasRequiredRole =
    requiredRoles.length === 0 ||
    (user !== null && requiredRoles.some((r) => user.roles.includes(r)));
  const hasRequiredPermission =
    requiredPermissions.length === 0 ||
    (user !== null &&
      requiredPermissions.every((p) => user.permissions.includes(p)));
  if (!hasRequiredRole || !hasRequiredPermission) {
    return <AccessDenied />;
  }

  return <>{children}</>;
}
