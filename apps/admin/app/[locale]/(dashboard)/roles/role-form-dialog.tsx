'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Spinner,
} from '@/components/ui';
import {
  type CreateRoleDto,
  permissionsApi,
  rolesApi,
  type UpdateRoleDto,
} from '@/lib/roles-api';
import type { Permission, Role } from '@/types';

function createRoleSchema(t: ReturnType<typeof useTranslations>) {
  return z.object({
    name: z.string().min(1, t('UI.roles.nameRequired')),
    description: z.string().optional(),
    permissionIds: z.array(z.string()).optional(),
  });
}

type RoleFormData = z.infer<ReturnType<typeof createRoleSchema>>;

interface RoleFormDialogProps {
  open: boolean;
  onClose: () => void;
  role: Role | null;
}

function groupPermissionsByResource(
  permissions: Permission[],
): Record<string, Permission[]> {
  return permissions.reduce(
    (acc, perm) => {
      const resource = perm.resource;
      if (!acc[resource]) {
        acc[resource] = [];
      }
      acc[resource]?.push(perm);
      return acc;
    },
    {} as Record<string, Permission[]>,
  );
}

export function RoleFormDialog({ open, onClose, role }: RoleFormDialogProps) {
  const t = useTranslations('UI.roles');
  const queryClient = useQueryClient();
  const isEditing = !!role;
  const isReadOnly = role?.isSystemRole ?? false;

  const roleSchema = React.useMemo(() => createRoleSchema(t), [t]);

  const { data: permissions = [] } = useQuery({
    queryKey: ['permissions'],
    queryFn: permissionsApi.getAll,
  });

  const groupedPermissions = React.useMemo(
    () => groupPermissionsByResource(permissions),
    [permissions],
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RoleFormData>({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      name: '',
      description: '',
      permissionIds: [],
    },
  });

  const selectedPermissions = watch('permissionIds') || [];

  React.useEffect(() => {
    if (role) {
      reset({
        name: role.name,
        description: role.description || '',
        permissionIds: role.rolePermissions?.map((rp) => rp.permissionId) || [],
      });
    } else {
      reset({
        name: '',
        description: '',
        permissionIds: [],
      });
    }
  }, [role, reset]);

  const createMutation = useMutation({
    mutationFn: (data: CreateRoleDto) => rolesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: UpdateRoleDto) => {
      if (!role) throw new Error('No role to update');
      return rolesApi.update(role.id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      onClose();
    },
  });

  const onSubmit = async (data: RoleFormData) => {
    if (isReadOnly) return;

    if (isEditing) {
      await updateMutation.mutateAsync({
        name: data.name,
        description: data.description,
        permissionIds: data.permissionIds,
      });
    } else {
      await createMutation.mutateAsync({
        name: data.name,
        description: data.description,
        permissionIds: data.permissionIds,
      });
    }
  };

  const handlePermissionToggle = (permissionId: string) => {
    if (isReadOnly) return;

    const current = selectedPermissions;
    if (current.includes(permissionId)) {
      setValue(
        'permissionIds',
        current.filter((id) => id !== permissionId),
      );
    } else {
      setValue('permissionIds', [...current, permissionId]);
    }
  };

  const handleToggleAllInResource = (resource: string) => {
    if (isReadOnly) return;

    const resourcePerms = groupedPermissions[resource];
    if (!resourcePerms) return;

    const resourcePermIds = resourcePerms.map((p) => p.id);
    const allSelected = resourcePermIds.every((id) =>
      selectedPermissions.includes(id),
    );

    if (allSelected) {
      setValue(
        'permissionIds',
        selectedPermissions.filter((id) => !resourcePermIds.includes(id)),
      );
    } else {
      setValue('permissionIds', [
        ...new Set([...selectedPermissions, ...resourcePermIds]),
      ]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isReadOnly
              ? t('roleDetailsTitle', { name: role?.name || '' })
              : isEditing
                ? t('editRole')
                : t('createRole')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">{t('name')}</Label>
            <Input
              id="name"
              placeholder={t('namePlaceholder')}
              disabled={isReadOnly}
              {...register('name')}
            />
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">{t('description')}</Label>
            <Input
              id="description"
              placeholder={t('descriptionPlaceholder')}
              disabled={isReadOnly}
              {...register('description')}
            />
          </div>

          <div className="space-y-2">
            <Label>{t('permissionsLabel')}</Label>
            <div className="max-h-80 space-y-4 overflow-y-auto rounded-md border p-3">
              {Object.entries(groupedPermissions).map(([resource, perms]) => {
                const allSelected = perms.every((p) =>
                  selectedPermissions.includes(p.id),
                );
                const someSelected =
                  !allSelected &&
                  perms.some((p) => selectedPermissions.includes(p.id));

                return (
                  <div key={resource} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleAllInResource(resource)}
                        disabled={isReadOnly}
                        className={`flex h-5 w-5 items-center justify-center rounded border ${
                          allSelected
                            ? 'border-primary bg-primary text-white'
                            : someSelected
                              ? 'border-primary bg-primary/20'
                              : 'border-gray-300'
                        } ${isReadOnly ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                      >
                        {allSelected && <Check className="h-3 w-3" />}
                        {someSelected && !allSelected && (
                          <div className="h-2 w-2 rounded-sm bg-primary" />
                        )}
                      </button>
                      <span className="font-medium capitalize">{resource}</span>
                    </div>
                    <div className="ml-7 grid grid-cols-2 gap-2">
                      {perms.map((perm) => (
                        <label
                          key={perm.id}
                          className={`flex items-center gap-2 ${isReadOnly ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          <input
                            type="checkbox"
                            checked={selectedPermissions.includes(perm.id)}
                            onChange={() => handlePermissionToggle(perm.id)}
                            disabled={isReadOnly}
                            className="h-4 w-4 rounded border-gray-300"
                          />
                          <span className="text-sm">{perm.action}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {isReadOnly ? t('close') : t('cancel')}
            </Button>
            {!isReadOnly && (
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Spinner size="sm" className="mr-2" />
                    {t('saving')}
                  </>
                ) : isEditing ? (
                  t('update')
                ) : (
                  t('create')
                )}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
