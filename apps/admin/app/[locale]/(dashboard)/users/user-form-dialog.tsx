'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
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
  getRoleDescription,
  getRoleDisplayName,
  rolesApi,
} from '@/lib/roles-api';
import {
  type CreateUserDto,
  type UpdateUserDto,
  usersApi,
} from '@/lib/users-api';
import type { User } from '@/types';

function createUserSchemas(t: ReturnType<typeof useTranslations>) {
  const createSchema = z.object({
    email: z.string().email(t('UI.users.emailInvalid')),
    password: z.string().min(8, t('UI.users.passwordMinLength')),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    roleIds: z.array(z.string()).optional(),
  });

  const updateSchema = z.object({
    password: z
      .string()
      .min(8, t('UI.users.passwordMinLength'))
      .optional()
      .or(z.literal('')),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    roleIds: z.array(z.string()).optional(),
  });

  return { createSchema, updateSchema };
}

type CreateFormData = z.infer<
  ReturnType<typeof createUserSchemas>['createSchema']
>;
type UpdateFormData = z.infer<
  ReturnType<typeof createUserSchemas>['updateSchema']
>;

interface UserFormDialogProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
}

export function UserFormDialog({ open, onClose, user }: UserFormDialogProps) {
  const t = useTranslations('UI.users');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const isEditing = !!user;

  const { createSchema, updateSchema } = React.useMemo(
    () => createUserSchemas(t),
    [t],
  );

  const { data: roles = [] } = useQuery({
    queryKey: ['roles'],
    queryFn: rolesApi.getAll,
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateFormData | UpdateFormData>({
    resolver: zodResolver(isEditing ? updateSchema : createSchema),
    defaultValues: {
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      roleIds: [],
    },
  });

  const selectedRoles = watch('roleIds') || [];

  React.useEffect(() => {
    if (user) {
      reset({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        roleIds: user.userRoles.map((ur) => ur.roleId),
        password: '',
      });
    } else {
      reset({
        email: '',
        password: '',
        firstName: '',
        lastName: '',
        roleIds: [],
      });
    }
  }, [user, reset]);

  const createMutation = useMutation({
    mutationFn: (data: CreateUserDto) => usersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: UpdateUserDto) => {
      if (!user) throw new Error('No user to update');
      return usersApi.update(user.id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onClose();
    },
  });

  const onSubmit = async (data: CreateFormData | UpdateFormData) => {
    if (isEditing) {
      const updateData: UpdateUserDto = {
        firstName: data.firstName || undefined,
        lastName: data.lastName || undefined,
        roleIds: data.roleIds,
      };
      if (data.password && data.password.length >= 8) {
        updateData.password = data.password;
      }
      await updateMutation.mutateAsync(updateData);
    } else {
      await createMutation.mutateAsync(data as CreateUserDto);
    }
  };

  const handleRoleToggle = (roleId: string) => {
    const current = selectedRoles;
    if (current.includes(roleId)) {
      setValue(
        'roleIds',
        current.filter((id) => id !== roleId),
      );
    } else {
      setValue('roleIds', [...current, roleId]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t('editUser') : t('createUser')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {!isEditing && (
            <div className="space-y-2">
              <Label htmlFor="email">{t('email')}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t('emailPlaceholder')}
                {...register('email')}
              />
              {'email' in errors && errors.email && (
                <p className="text-sm text-red-500">{errors.email.message}</p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="password">
              {isEditing ? t('passwordNewOptional') : t('password')}
            </Label>
            <Input
              id="password"
              type="password"
              placeholder={t('passwordPlaceholder')}
              {...register('password')}
            />
            {errors.password && (
              <p className="text-sm text-red-500">{errors.password.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">{t('lastName')}</Label>
              <Input
                id="firstName"
                placeholder={t('firstNamePlaceholder')}
                {...register('firstName')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">{t('firstName')}</Label>
              <Input
                id="lastName"
                placeholder={t('lastNamePlaceholder')}
                {...register('lastName')}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t('roles')}</Label>
            <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border p-3">
              {roles.map((role) => (
                <label
                  key={role.id}
                  className="flex cursor-pointer items-center gap-2"
                >
                  <input
                    type="checkbox"
                    checked={selectedRoles.includes(role.id)}
                    onChange={() => handleRoleToggle(role.id)}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <span className="text-sm">
                    {getRoleDisplayName(role, locale)}
                  </span>
                  {getRoleDescription(role, locale) && (
                    <span className="text-xs text-muted-foreground">
                      - {getRoleDescription(role, locale)}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('cancel')}
            </Button>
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
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
