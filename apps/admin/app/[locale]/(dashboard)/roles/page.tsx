'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Filter,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldPlus,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import * as React from 'react';

import {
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
  Spinner,
} from '@/components/ui';
import {
  getRoleDescription,
  getRoleDisplayName,
  rolesApi,
} from '@/lib/roles-api';
import type { Role } from '@/types';

import { ConfirmDialog } from '../users/confirm-dialog';

import { RoleFormDialog } from './role-form-dialog';

export default function RolesPage() {
  const queryClient = useQueryClient();
  const t = useTranslations('UI.roles');
  const tCommon = useTranslations('UI.common');
  const locale = useLocale();
  const [search, setSearch] = React.useState('');
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingRole, setEditingRole] = React.useState<Role | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [roleToDelete, setRoleToDelete] = React.useState<Role | null>(null);
  const [advancedFilterOpen, setAdvancedFilterOpen] = React.useState(false);

  const {
    data: roles = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['roles'],
    queryFn: rolesApi.getAll,
  });

  const deleteMutation = useMutation({
    mutationFn: rolesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      setDeleteDialogOpen(false);
      setRoleToDelete(null);
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: rolesApi.duplicate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    },
  });

  const filteredRoles = roles.filter((role) => {
    const nameStr = getRoleDisplayName(role, locale);
    const descStr = role.description?.[locale] ?? '';
    const searchLower = search.toLowerCase();
    return (
      nameStr.toLowerCase().includes(searchLower) ||
      descStr.toLowerCase().includes(searchLower)
    );
  });

  const handleEdit = (role: Role) => {
    setEditingRole(role);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingRole(null);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingRole(null);
  };

  const handleDeleteClick = (role: Role) => {
    setRoleToDelete(role);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (roleToDelete) {
      deleteMutation.mutate(roleToDelete.id);
    }
  };

  const handleDuplicate = (role: Role) => {
    duplicateMutation.mutate(role.id);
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
        <p className="text-muted-foreground">{t('subtitle')}</p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {tCommon('refresh')}
          </Button>
          <Button onClick={handleCreate}>
            <ShieldPlus className="mr-2 h-4 w-4" />
            {t('addRole')}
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

      {filteredRoles.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Plus className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">{t('noRoles')}</p>
            <p className="text-muted-foreground">{t('noRolesDesc')}</p>
            <Button className="mt-4" onClick={handleCreate}>
              <ShieldPlus className="mr-2 h-4 w-4" />
              {t('addRole')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredRoles.map((role) => (
            <Card key={role.id}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-3">
                  <div
                    className={`rounded-full p-2 ${
                      role.isSystemRole
                        ? 'bg-purple-100 text-purple-600'
                        : 'bg-blue-100 text-blue-600'
                    }`}
                  >
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base">
                      {getRoleDisplayName(role, locale)}
                    </CardTitle>
                    {getRoleDescription(role, locale) && (
                      <p className="text-sm text-muted-foreground">
                        {getRoleDescription(role, locale)}
                      </p>
                    )}
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleEdit(role)}>
                      {role.isSystemRole ? t('viewDetails') : t('edit')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleDuplicate(role)}>
                      {t('duplicate')}
                    </DropdownMenuItem>
                    {!role.isSystemRole && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-red-600"
                          onClick={() => handleDeleteClick(role)}
                        >
                          {t('delete')}
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    {role.rolePermissions?.length || 0} {t('permissions')}
                  </span>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${
                      role.isSystemRole
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {role.isSystemRole ? t('systemRole') : t('customRole')}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <RoleFormDialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        role={editingRole}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setRoleToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title={t('deleteTitle')}
        description={t('deleteMessage', {
          name: roleToDelete ? getRoleDisplayName(roleToDelete, locale) : '',
        })}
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
