'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Filter,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Avatar,
  AvatarFallback,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Pagination,
  Spinner,
} from '@/components/ui';
import { useLatest } from '@/hooks/use-latest';
import { useQueryParams } from '@/hooks/use-query-params';
import { usersParamsParser } from '@/lib/query-params';
import { getRoleDisplayName } from '@/lib/roles-api';
import { usersApi } from '@/lib/users-api';
import type { User } from '@/types';

import { ConfirmDialog } from './confirm-dialog';
import { UserFormDialog } from './user-form-dialog';

const ITEMS_PER_PAGE = 9;

export default function UsersPage() {
  const queryClient = useQueryClient();
  const t = useTranslations('UI.users');
  const tCommon = useTranslations('UI.common');
  const locale = useLocale();

  const [params, setParams] = useQueryParams(usersParamsParser);
  const setParamsRef = useLatest(setParams);

  const [searchInput, setSearchInput] = React.useState(params.q);
  React.useEffect(() => setSearchInput(params.q), [params.q]);
  React.useEffect(() => {
    const id = setTimeout(
      () => setParamsRef.current({ q: searchInput, page: 1 }),
      300,
    );
    return () => clearTimeout(id);
  }, [searchInput, setParamsRef]);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<User | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [userToDelete, setUserToDelete] = React.useState<User | null>(null);
  const [advancedFilterOpen, setAdvancedFilterOpen] = React.useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['users', params.page, params.q],
    queryFn: () =>
      usersApi.getAll({
        page: Number(params.page) || 1,
        limit: ITEMS_PER_PAGE,
        search: String(params.q || '') || undefined,
      }),
  });

  const users = data?.data ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;
  const total = data?.meta?.total ?? 0;

  const deleteMutation = useMutation({
    mutationFn: usersApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setDeleteDialogOpen(false);
      setUserToDelete(null);
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      usersApi.toggleStatus(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingUser(null);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingUser(null);
  };

  const handleDeleteClick = (user: User) => {
    setUserToDelete(user);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (userToDelete) {
      deleteMutation.mutate(userToDelete.id);
    }
  };

  const getInitials = (user: User) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    return user.email[0]?.toUpperCase() ?? 'U';
  };

  const getRoleBadges = (user: User) => {
    return (
      user.userRoles
        .map((ur) => getRoleDisplayName(ur.role, locale))
        .join(', ') || t('noRoles')
    );
  };

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">
          {t('subtitle')} ({total} {t('totalUsers')})
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchPlaceholder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {tCommon('refresh')}
          </Button>
          <Button onClick={handleCreate}>
            <UserPlus className="mr-2 h-4 w-4" />
            {t('addUser')}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAdvancedFilterOpen(true)}>
            <Filter className="mr-2 h-4 w-4" />
            {tCommon('advancedSearch')}
          </Button>
        </div>
      </div>

      {users.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Plus className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">
              {params.q ? t('noResults') : t('noUsers')}
            </p>
            <p className="text-muted-foreground">
              {params.q ? t('noResultsDesc') : t('noUsersDesc')}
            </p>
            {!params.q && (
              <Button className="mt-4" onClick={handleCreate}>
                <UserPlus className="mr-2 h-4 w-4" />
                {t('addUser')}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {users.map((user) => (
              <Card key={user.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarFallback>{getInitials(user)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-base">
                        {user.firstName && user.lastName
                          ? `${user.firstName} ${user.lastName}`
                          : user.email}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleEdit(user)}>
                        {t('edit')}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          toggleStatusMutation.mutate({
                            id: user.id,
                            isActive: !user.isActive,
                          })
                        }
                      >
                        {user.isActive ? t('deactivate') : t('activate')}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => handleDeleteClick(user)}
                      >
                        {t('delete')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      {getRoleBadges(user)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${
                        user.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {user.isActive ? t('statusActive') : t('statusInactive')}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center pt-4">
              <Pagination
                currentPage={Number(params.page) || 1}
                totalPages={totalPages}
                onPageChange={(p) => setParams({ page: p })}
              />
            </div>
          )}
        </>
      )}

      <UserFormDialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        user={editingUser}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setUserToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title={t('deleteTitle')}
        description={t('deleteMessage', { email: userToDelete?.email || '' })}
        confirmText={t('delete')}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />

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
