import { Logger } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { config } from 'dotenv';
import { resolve } from 'path';

import { PrismaClient } from '../src/generated/prisma/client';

// Load .env from root directory (3 levels up from prisma/seed.ts)
config({ path: resolve(__dirname, '../../../.env') });

const databaseUrl = process.env['DATABASE_URL'];
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set in environment variables');
}

const adapter = new PrismaPg({
  connectionString: databaseUrl,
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

  // Create demo categories
  logger.log('Creating demo categories...');
  const categories = [
    { name: 'Đồ uống', displayOrder: 0, isActive: true },
    { name: 'Món khai vị', displayOrder: 1, isActive: true },
    { name: 'Món chính', displayOrder: 2, isActive: true },
    { name: 'Món tráng miệng', displayOrder: 3, isActive: true },
  ];

  const createdCategories = [];
  for (const catData of categories) {
    // Check if category already exists
    let category = await prisma.category.findFirst({
      where: {
        tenantId: tenant.id,
        name: catData.name,
        deletedAt: null,
      },
    });

    if (!category) {
      category = await prisma.category.create({
        data: {
          tenantId: tenant.id,
          ...catData,
        },
      });
      logger.log(`Created category: ${category.name}`);
    } else {
      logger.log(`Category already exists: ${category.name}`);
    }
    createdCategories.push(category);
  }

  // Create demo menu items
  logger.log('Creating demo menu items...');
  const menuItems = [
    {
      name: 'Cà phê đen',
      description: 'Cà phê đen đậm đà',
      price: 25000,
      categoryName: 'Đồ uống',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: 'Cà phê sữa',
      description: 'Cà phê sữa đá',
      price: 30000,
      categoryName: 'Đồ uống',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: 'Nước cam ép',
      description: 'Nước cam tươi ép',
      price: 40000,
      categoryName: 'Đồ uống',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: 'Gỏi cuốn',
      description: 'Gỏi cuốn tôm thịt',
      price: 60000,
      categoryName: 'Món khai vị',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: 'Chả giò',
      description: 'Chả giò chiên giòn',
      price: 70000,
      categoryName: 'Món khai vị',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: 'Phở bò',
      description: 'Phở bò truyền thống',
      price: 80000,
      categoryName: 'Món chính',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: 'Bún chả',
      description: 'Bún chả Hà Nội',
      price: 75000,
      categoryName: 'Món chính',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: 'Cơm gà',
      description: 'Cơm gà nướng',
      price: 90000,
      categoryName: 'Món chính',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: 'Chè đậu xanh',
      description: 'Chè đậu xanh mát lạnh',
      price: 35000,
      categoryName: 'Món tráng miệng',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: 'Kem dừa',
      description: 'Kem dừa tươi',
      price: 40000,
      categoryName: 'Món tráng miệng',
      imageUrl: null,
      isAvailable: true,
    },
  ];

  for (const itemData of menuItems) {
    const category = createdCategories.find(
      (c) => c.name === itemData.categoryName,
    );
    if (category) {
      const { categoryName, ...itemCreateData } = itemData;
      // Check if menu item already exists
      const existing = await prisma.menuItem.findFirst({
        where: {
          tenantId: tenant.id,
          name: itemCreateData.name,
          deletedAt: null,
        },
      });

      if (!existing) {
        await prisma.menuItem.create({
          data: {
            tenantId: tenant.id,
            categoryId: category.id,
            ...itemCreateData,
          },
        });
        logger.log(`Created menu item: ${itemCreateData.name}`);
      } else {
        logger.log(`Menu item already exists: ${itemCreateData.name}`);
      }
    }
  }

  // Create demo tables
  logger.log('Creating demo tables...');
  const tables = [
    { number: '1', capacity: 4 },
    { number: '2', capacity: 4 },
    { number: '3', capacity: 2 },
    { number: '4', capacity: 6 },
    { number: '5', capacity: 4 },
    { number: '6', capacity: 8 },
    { number: '7', capacity: 2 },
    { number: '8', capacity: 4 },
  ];

  for (const tableData of tables) {
    const table = await prisma.table.upsert({
      where: {
        tenantId_number: {
          tenantId: tenant.id,
          number: tableData.number,
        },
      },
      update: {},
      create: {
        tenantId: tenant.id,
        ...tableData,
      },
    });
    logger.log(`Created table: ${table.number} (capacity: ${table.capacity})`);
  }

  // Create demo orders
  logger.log('Creating demo orders...');

  // Get menu items for creating orders
  const allMenuItems = await prisma.menuItem.findMany({
    where: { tenantId: tenant.id, deletedAt: null },
  });

  // Get tables
  const allTables = await prisma.table.findMany({
    where: { tenantId: tenant.id, deletedAt: null },
  });

  // Check if orders already exist
  const existingOrders = await prisma.order.count({
    where: { tenantId: tenant.id },
  });

  if (existingOrders === 0 && allMenuItems.length > 0 && allTables.length > 0) {
    // Create sample orders with different statuses
    const orderConfigs = [
      {
        tableIndex: 0,
        customerName: 'Nguyễn Văn A',
        status: 'PENDING' as const,
        items: [0, 5], // Cà phê đen, Phở bò
      },
      {
        tableIndex: 1,
        customerName: 'Trần Thị B',
        status: 'CONFIRMED' as const,
        items: [1, 3, 8], // Cà phê sữa, Gỏi cuốn, Chè đậu xanh
      },
      {
        tableIndex: 2,
        customerName: 'Lê Văn C',
        status: 'PREPARING' as const,
        items: [6, 2], // Bún chả, Nước cam
      },
      {
        tableIndex: 3,
        customerName: 'Phạm Thị D',
        status: 'READY' as const,
        items: [7, 4, 9], // Cơm gà, Chả giò, Kem dừa
      },
    ];

    for (let i = 0; i < orderConfigs.length; i++) {
      const config = orderConfigs[i];
      const table = allTables[config.tableIndex % allTables.length];
      const orderItems = config.items.map(
        (idx) => allMenuItems[idx % allMenuItems.length],
      );

      // Calculate totals
      let subtotal = 0;
      const itemsData = orderItems.map((item, idx) => {
        const quantity = (idx % 2) + 1; // 1 or 2
        const unitPrice = Number(item.price);
        const totalPrice = unitPrice * quantity;
        subtotal += totalPrice;
        return {
          menuItemId: item.id,
          quantity,
          unitPrice,
          totalPrice,
          menuItemName: item.name,
          menuItemImage: item.imageUrl,
          status:
            config.status === 'PENDING'
              ? ('PENDING' as const)
              : config.status === 'CONFIRMED'
                ? ('PENDING' as const)
                : config.status === 'PREPARING'
                  ? ('PREPARING' as const)
                  : ('READY' as const),
        };
      });

      const orderNumber = `ORD-DEMO-${String(i + 1).padStart(4, '0')}`;

      const order = await prisma.order.create({
        data: {
          tenantId: tenant.id,
          tableId: table?.id,
          orderNumber,
          customerName: config.customerName,
          status: config.status,
          subtotal,
          tax: 0,
          total: subtotal,
          confirmedAt: config.status !== 'PENDING' ? new Date() : null,
          items: {
            create: itemsData,
          },
        },
      });

      // Create status history
      await prisma.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: null,
          toStatus: 'PENDING',
          note: 'Order created (seed)',
        },
      });

      if (config.status !== 'PENDING') {
        await prisma.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: 'PENDING',
            toStatus: 'CONFIRMED',
            note: 'Order confirmed (seed)',
          },
        });
      }

      if (config.status === 'PREPARING' || config.status === 'READY') {
        await prisma.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: 'CONFIRMED',
            toStatus: 'PREPARING',
            note: 'Order preparing (seed)',
          },
        });
      }

      if (config.status === 'READY') {
        await prisma.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: 'PREPARING',
            toStatus: 'READY',
            note: 'Order ready (seed)',
          },
        });
      }

      logger.log(`Created order: ${orderNumber} (${config.status})`);
    }
  } else if (existingOrders > 0) {
    logger.log(`Orders already exist (${existingOrders}), skipping...`);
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
