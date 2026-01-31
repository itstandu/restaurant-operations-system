'use client';

import { useRouter } from 'next/navigation';
import * as React from 'react';

import { Spinner } from '@/components/ui';
import { useAuth } from '@/providers/auth-provider';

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

  // Check required roles
  if (requiredRoles.length > 0 && user) {
    const hasRole = requiredRoles.some((role) => user.roles.includes(role));
    if (!hasRole) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">
              Không có quyền truy cập
            </h1>
            <p className="mt-2 text-gray-600">
              Bạn không có quyền truy cập trang này.
            </p>
          </div>
        </div>
      );
    }
  }

  // Check required permissions
  if (requiredPermissions.length > 0 && user) {
    const hasPermission = requiredPermissions.every((perm) =>
      user.permissions.includes(perm),
    );
    if (!hasPermission) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">
              Không có quyền truy cập
            </h1>
            <p className="mt-2 text-gray-600">
              Bạn không có quyền truy cập trang này.
            </p>
          </div>
        </div>
      );
    }
  }

  return <>{children}</>;
}
