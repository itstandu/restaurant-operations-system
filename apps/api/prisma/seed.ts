import { Logger } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import 'dotenv/config';

import { PrismaClient } from '../src/generated/prisma/client';

const adapter = new PrismaPg({
  connectionString: process.env['DATABASE_URL'],
});
const prisma = new PrismaClient({ adapter });
const logger = new Logger('Seed');

// Define all permissions based on the design
const PERMISSIONS = [
  // Order permissions
  { resource: 'order', action: 'create', description: 'Create new orders' },
  { resource: 'order', action: 'read', description: 'View orders' },
  { resource: 'order', action: 'update', description: 'Update orders' },
  { resource: 'order', action: 'delete', description: 'Cancel/delete orders' },
  { resource: 'order', action: 'manage', description: 'Full order management' },

  // Menu permissions
  { resource: 'menu', action: 'create', description: 'Create menu items' },
  { resource: 'menu', action: 'read', description: 'View menu items' },
  { resource: 'menu', action: 'update', description: 'Update menu items' },
  { resource: 'menu', action: 'delete', description: 'Delete menu items' },
  { resource: 'menu', action: 'manage', description: 'Full menu management' },

  // Table permissions
  { resource: 'table', action: 'create', description: 'Create tables' },
  { resource: 'table', action: 'read', description: 'View tables' },
  { resource: 'table', action: 'update', description: 'Update tables' },
  { resource: 'table', action: 'delete', description: 'Delete tables' },
  { resource: 'table', action: 'manage', description: 'Full table management' },

  // User permissions
  { resource: 'user', action: 'create', description: 'Create users' },
  { resource: 'user', action: 'read', description: 'View users' },
  { resource: 'user', action: 'update', description: 'Update users' },
  { resource: 'user', action: 'delete', description: 'Delete users' },
  { resource: 'user', action: 'manage', description: 'Full user management' },

  // Role permissions
  { resource: 'role', action: 'create', description: 'Create roles' },
  { resource: 'role', action: 'read', description: 'View roles' },
  { resource: 'role', action: 'update', description: 'Update roles' },
  { resource: 'role', action: 'delete', description: 'Delete roles' },
  { resource: 'role', action: 'manage', description: 'Full role management' },

  // Payment permissions
  { resource: 'payment', action: 'create', description: 'Process payments' },
  { resource: 'payment', action: 'read', description: 'View payments' },
  { resource: 'payment', action: 'update', description: 'Update payments' },
  { resource: 'payment', action: 'delete', description: 'Refund payments' },
  {
    resource: 'payment',
    action: 'manage',
    description: 'Full payment management',
  },

  // Report permissions
  { resource: 'report', action: 'read', description: 'View reports' },
  { resource: 'report', action: 'manage', description: 'Full report access' },

  // Tenant permissions
  { resource: 'tenant', action: 'read', description: 'View tenant settings' },
  {
    resource: 'tenant',
    action: 'update',
    description: 'Update tenant settings',
  },
  {
    resource: 'tenant',
    action: 'manage',
    description: 'Full tenant management',
  },
];

// System roles with their permissions
const SYSTEM_ROLES = {
  'Super Admin': {
    description: 'Full system access',
    permissions: PERMISSIONS.map((p) => `${p.resource}:${p.action}`),
  },
  'Tenant Admin': {
    description: 'Full tenant access',
    permissions: PERMISSIONS.filter(
      (p) => p.resource !== 'tenant' || p.action !== 'manage',
    ).map((p) => `${p.resource}:${p.action}`),
  },
  Manager: {
    description: 'Restaurant manager',
    permissions: [
      'order:read',
      'order:update',
      'order:manage',
      'menu:read',
      'menu:update',
      'table:read',
      'table:update',
      'table:manage',
      'user:read',
      'payment:read',
      'payment:create',
      'report:read',
    ],
  },
  Waiter: {
    description: 'Waiter/Server',
    permissions: [
      'order:create',
      'order:read',
      'order:update',
      'menu:read',
      'table:read',
      'table:update',
      'payment:read',
    ],
  },
  'Kitchen Staff': {
    description: 'Kitchen staff',
    permissions: ['order:read', 'order:update', 'menu:read'],
  },
  Cashier: {
    description: 'Cashier',
    permissions: [
      'order:read',
      'order:update',
      'menu:read',
      'table:read',
      'payment:create',
      'payment:read',
      'payment:update',
    ],
  },
};

async function main() {
  logger.log('Starting seed...');

  // Create permissions
  logger.log('Creating permissions...');
  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: {
        resource_action: { resource: perm.resource, action: perm.action },
      },
      update: { description: perm.description },
      create: perm,
    });
  }
  logger.log(`Created ${PERMISSIONS.length} permissions`);

  // Create a demo tenant
  logger.log('Creating demo tenant...');
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-restaurant' },
    update: {},
    create: {
      name: 'Demo Restaurant',
      slug: 'demo-restaurant',
      settings: {
        timezone: 'Asia/Ho_Chi_Minh',
        currency: 'VND',
        businessHours: {
          open: '08:00',
          close: '22:00',
        },
      },
    },
  });
  logger.log(`Created tenant: ${tenant.name} (${tenant.id})`);

  // Create system roles for this tenant
  logger.log('Creating system roles...');
  const allPermissions = await prisma.permission.findMany();
  const permissionMap = new Map(
    allPermissions.map((p) => [`${p.resource}:${p.action}`, p.id]),
  );

  for (const [roleName, roleData] of Object.entries(SYSTEM_ROLES)) {
    const role = await prisma.role.upsert({
      where: {
        tenantId_name: { tenantId: tenant.id, name: roleName },
      },
      update: { description: roleData.description },
      create: {
        tenantId: tenant.id,
        name: roleName,
        description: roleData.description,
        isSystemRole: true,
      },
    });

    // Assign permissions to role
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    const permissionIds = roleData.permissions
      .map((p) => permissionMap.get(p))
      .filter((id): id is string => id !== undefined);

    if (permissionIds.length > 0) {
      await prisma.rolePermission.createMany({
        data: permissionIds.map((permissionId) => ({
          roleId: role.id,
          permissionId,
        })),
        skipDuplicates: true,
      });
    }

    logger.log(
      `Created role: ${roleName} with ${permissionIds.length} permissions`,
    );
  }

  // Create a demo admin user
  logger.log('Creating demo admin user...');
  const adminRole = await prisma.role.findFirst({
    where: { tenantId: tenant.id, name: 'Tenant Admin' },
  });

  if (adminRole) {
    const passwordHash = await bcrypt.hash('admin123', 10);
    const adminUser = await prisma.user.upsert({
      where: {
        tenantId_email: { tenantId: tenant.id, email: 'admin@demo.com' },
      },
      update: {},
      create: {
        tenantId: tenant.id,
        email: 'admin@demo.com',
        passwordHash,
        firstName: 'Admin',
        lastName: 'User',
      },
    });

    await prisma.userRole.upsert({
      where: {
        userId_roleId: { userId: adminUser.id, roleId: adminRole.id },
      },
      update: {},
      create: {
        userId: adminUser.id,
        roleId: adminRole.id,
      },
    });

    logger.log(`Created admin user: ${adminUser.email}`);
  }

  logger.log('Seed completed!');
}

main()
  .catch((e) => {
    logger.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
