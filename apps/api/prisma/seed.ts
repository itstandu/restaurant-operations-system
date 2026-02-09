import { Logger } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { config } from 'dotenv';
import { resolve } from 'path';

import { PrismaClient } from '../src/generated/prisma/client';

config({ path: resolve(__dirname, '../.env') });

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

  // Promotion permissions
  {
    resource: 'promotion',
    action: 'create',
    description: 'Create promotions',
  },
  {
    resource: 'promotion',
    action: 'read',
    description: 'View promotions',
  },
  {
    resource: 'promotion',
    action: 'update',
    description: 'Update promotions',
  },
  {
    resource: 'promotion',
    action: 'delete',
    description: 'Delete promotions',
  },
  {
    resource: 'promotion',
    action: 'manage',
    description: 'Full promotion management',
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

// System roles with their permissions (name/description as vi/en)
const SYSTEM_ROLES: Array<{
  name: Record<string, string>;
  description: Record<string, string>;
  permissions: string[];
}> = [
  {
    name: { vi: 'Super Admin', en: 'Super Admin' },
    description: { vi: 'Toàn quyền hệ thống', en: 'Full system access' },
    permissions: PERMISSIONS.map((p) => `${p.resource}:${p.action}`),
  },
  {
    name: { vi: 'Admin Tenant', en: 'Tenant Admin' },
    description: { vi: 'Toàn quyền tenant', en: 'Full tenant access' },
    permissions: PERMISSIONS.filter(
      (p) => p.resource !== 'tenant' || p.action !== 'manage',
    ).map((p) => `${p.resource}:${p.action}`),
  },
  {
    name: { vi: 'Quản lý', en: 'Manager' },
    description: { vi: 'Quản lý nhà hàng', en: 'Restaurant manager' },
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
  {
    name: { vi: 'Phục vụ', en: 'Waiter' },
    description: { vi: 'Nhân viên phục vụ', en: 'Waiter/Server' },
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
  {
    name: { vi: 'Nhân viên bếp', en: 'Kitchen Staff' },
    description: { vi: 'Nhân viên bếp', en: 'Kitchen staff' },
    permissions: ['order:read', 'order:update', 'menu:read'],
  },
  {
    name: { vi: 'Thu ngân', en: 'Cashier' },
    description: { vi: 'Thu ngân', en: 'Cashier' },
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
];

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
      name: { vi: 'Nhà hàng Demo', en: 'Demo Restaurant' },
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
  logger.log(
    `Created tenant: ${(tenant.name as Record<string, string>).vi} (${tenant.id})`,
  );

  // Create system roles for this tenant
  logger.log('Creating system roles...');
  const allPermissions = await prisma.permission.findMany();
  const permissionMap = new Map(
    allPermissions.map((p) => [`${p.resource}:${p.action}`, p.id]),
  );

  const existingRoles = await prisma.role.findMany({
    where: { tenantId: tenant.id },
    select: { id: true, name: true },
  });

  for (const roleData of SYSTEM_ROLES) {
    const nameKey = roleData.name.en;
    const existing = existingRoles.find(
      (r) => (r.name as Record<string, string>).en === nameKey,
    );

    let role: { id: string };
    if (existing) {
      await prisma.role.update({
        where: { id: existing.id },
        data: {
          description: roleData.description as object,
        },
      });
      role = existing;
    } else {
      const created = await prisma.role.create({
        data: {
          tenantId: tenant.id,
          name: roleData.name as object,
          description: roleData.description as object,
          isSystemRole: true,
        },
      });
      role = created;
      existingRoles.push(created);
    }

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
      `Created role: ${nameKey} with ${permissionIds.length} permissions`,
    );
  }

  // Create a demo admin user
  logger.log('Creating demo admin user...');
  const allRoles = await prisma.role.findMany({
    where: { tenantId: tenant.id },
    select: { id: true, name: true },
  });
  const adminRole = allRoles.find(
    (r) => (r.name as Record<string, string>).en === 'Tenant Admin',
  );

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

  // Create a demo kitchen user
  logger.log('Creating demo kitchen user...');
  const kitchenRole = allRoles.find(
    (r) => (r.name as Record<string, string>).en === 'Kitchen Staff',
  );

  if (kitchenRole) {
    const passwordHash = await bcrypt.hash('kitchen123', 10);
    const kitchenUser = await prisma.user.upsert({
      where: {
        tenantId_email: { tenantId: tenant.id, email: 'kitchen@demo.com' },
      },
      update: {},
      create: {
        tenantId: tenant.id,
        email: 'kitchen@demo.com',
        passwordHash,
        firstName: 'Kitchen',
        lastName: 'Staff',
      },
    });

    await prisma.userRole.upsert({
      where: {
        userId_roleId: { userId: kitchenUser.id, roleId: kitchenRole.id },
      },
      update: {},
      create: {
        userId: kitchenUser.id,
        roleId: kitchenRole.id,
      },
    });

    logger.log(`Created kitchen user: ${kitchenUser.email}`);
  }

  // Create demo categories
  logger.log('Creating demo categories...');
  const categories = [
    {
      name: { vi: 'Đồ uống', en: 'Drinks' },
      displayOrder: 0,
      isActive: true,
    },
    {
      name: { vi: 'Món khai vị', en: 'Starters' },
      displayOrder: 1,
      isActive: true,
    },
    {
      name: { vi: 'Món chính', en: 'Main dishes' },
      displayOrder: 2,
      isActive: true,
    },
    {
      name: { vi: 'Món tráng miệng', en: 'Desserts' },
      displayOrder: 3,
      isActive: true,
    },
  ];

  const existingCategories: { id: string; name: unknown }[] =
    await prisma.category.findMany({
      where: { tenantId: tenant.id, deletedAt: null },
      select: { id: true, name: true },
    });

  const createdCategories = [];
  for (const catData of categories) {
    const nameObj = catData.name as Record<string, string>;
    const existing = existingCategories.find(
      (c) => (c.name as Record<string, string>).vi === nameObj.vi,
    );

    let category: { id: string; name: unknown };
    if (!existing) {
      category = await prisma.category.create({
        data: {
          tenantId: tenant.id,
          name: catData.name as object,
          displayOrder: catData.displayOrder,
          isActive: catData.isActive,
        },
      });
      logger.log(`Created category: ${nameObj.vi}`);
      existingCategories.push(category);
    } else {
      category = existing;
      logger.log(`Category already exists: ${nameObj.vi}`);
    }
    createdCategories.push(category);
  }

  // Create demo menu items
  logger.log('Creating demo menu items...');
  const menuItems = [
    {
      name: { vi: 'Cà phê đen', en: 'Black coffee' },
      description: { vi: 'Cà phê đen đậm đà', en: 'Rich black coffee' },
      price: 25000,
      categoryName: 'Đồ uống',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: { vi: 'Cà phê sữa', en: 'Milk coffee' },
      description: { vi: 'Cà phê sữa đá', en: 'Iced milk coffee' },
      price: 30000,
      categoryName: 'Đồ uống',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: { vi: 'Nước cam ép', en: 'Orange juice' },
      description: { vi: 'Nước cam tươi ép', en: 'Fresh orange juice' },
      price: 40000,
      categoryName: 'Đồ uống',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: { vi: 'Gỏi cuốn', en: 'Fresh spring rolls' },
      description: { vi: 'Gỏi cuốn tôm thịt', en: 'Shrimp and pork rolls' },
      price: 60000,
      categoryName: 'Món khai vị',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: { vi: 'Chả giò', en: 'Fried spring rolls' },
      description: { vi: 'Chả giò chiên giòn', en: 'Crispy fried rolls' },
      price: 70000,
      categoryName: 'Món khai vị',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: { vi: 'Phở bò', en: 'Beef pho' },
      description: { vi: 'Phở bò truyền thống', en: 'Traditional beef pho' },
      price: 80000,
      categoryName: 'Món chính',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: { vi: 'Bún chả', en: 'Grilled pork & noodles' },
      description: { vi: 'Bún chả Hà Nội', en: 'Hanoi-style bun cha' },
      price: 75000,
      categoryName: 'Món chính',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: { vi: 'Cơm gà', en: 'Chicken rice' },
      description: { vi: 'Cơm gà nướng', en: 'Grilled chicken rice' },
      price: 90000,
      categoryName: 'Món chính',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: { vi: 'Chè đậu xanh', en: 'Mung bean dessert' },
      description: {
        vi: 'Chè đậu xanh mát lạnh',
        en: 'Chilled mung bean sweet soup',
      },
      price: 35000,
      categoryName: 'Món tráng miệng',
      imageUrl: null,
      isAvailable: true,
    },
    {
      name: { vi: 'Kem dừa', en: 'Coconut ice cream' },
      description: { vi: 'Kem dừa tươi', en: 'Fresh coconut ice cream' },
      price: 40000,
      categoryName: 'Món tráng miệng',
      imageUrl: null,
      isAvailable: true,
    },
  ];

  const existingMenuItems = await prisma.menuItem.findMany({
    where: { tenantId: tenant.id, deletedAt: null },
    select: { id: true, name: true },
  });

  for (const itemData of menuItems) {
    const category = createdCategories.find(
      (c) => (c.name as Record<string, string>).vi === itemData.categoryName,
    );
    if (category) {
      const nameVi = itemData.name.vi;
      const existing = existingMenuItems.find(
        (m) => (m.name as Record<string, string>).vi === nameVi,
      );

      if (!existing) {
        await prisma.menuItem.create({
          data: {
            tenantId: tenant.id,
            categoryId: category.id,
            name: itemData.name as object,
            description: itemData.description as object,
            price: itemData.price,
            imageUrl: itemData.imageUrl,
            isAvailable: itemData.isAvailable,
          },
        });
        logger.log(`Created menu item: ${nameVi}`);
      } else {
        logger.log(`Menu item already exists: ${nameVi}`);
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

  // Get menu items for creating orders and promotions
  const allMenuItems = await prisma.menuItem.findMany({
    where: { tenantId: tenant.id, deletedAt: null },
  });

  // Create demo promotions
  logger.log('Creating demo promotions...');

  const existingPromotions = await prisma.promotion.count({
    where: { tenantId: tenant.id },
  });

  if (existingPromotions === 0) {
    const now = new Date();
    const daysFromNow = (days: number) =>
      new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const coffeeItems = allMenuItems.filter((item) => {
      const name = item.name as Record<string, string>;
      const vi = name.vi ?? '';
      const en = name.en ?? '';
      return vi.includes('Cà phê') || en.toLowerCase().includes('coffee');
    });
    const coffeeItemIds = coffeeItems.map((item) => item.id);

    const { count } = await prisma.promotion.createMany({
      data: [
        {
          tenantId: tenant.id,
          code: 'WELCOME10',
          name: {
            vi: 'Giảm 10% cho toàn bộ hóa đơn',
            en: '10% off entire order',
          } as object,
          description: {
            vi: 'Áp dụng cho mọi đơn hàng trong tháng này',
            en: 'Applies to all orders this month',
          } as object,
          discountType: 'PERCENTAGE',
          discountValue: 10,
          minOrderAmount: 100_000,
          maxDiscountAmount: 50_000,
          applicableItems: [],
          startDate: daysFromNow(-1),
          endDate: daysFromNow(30),
          usageLimit: null,
          isActive: true,
        },
        {
          tenantId: tenant.id,
          code: 'COFFEE-BOGO',
          name: {
            vi: 'Mua 1 tặng 1 cho cà phê',
            en: 'Buy 1 get 1 for coffee',
          } as object,
          description: {
            vi: 'Áp dụng cho các món cà phê được chọn',
            en: 'Applies to selected coffee drinks',
          } as object,
          discountType: 'BOGO',
          discountValue: 0,
          minOrderAmount: null,
          maxDiscountAmount: null,
          applicableItems: coffeeItemIds,
          startDate: daysFromNow(-1),
          endDate: daysFromNow(14),
          usageLimit: null,
          isActive: true,
        },
        {
          tenantId: tenant.id,
          code: 'LUNCH-FIXED-50K',
          name: {
            vi: 'Giảm 50.000đ cho bữa trưa',
            en: '50,000 VND off lunch',
          } as object,
          description: {
            vi: 'Áp dụng cho hóa đơn từ 300.000đ trở lên trong khung 11h-14h',
            en: 'Applies to orders from 300,000 VND between 11am-2pm',
          } as object,
          discountType: 'FIXED',
          discountValue: 50_000,
          minOrderAmount: 300_000,
          maxDiscountAmount: null,
          applicableItems: [],
          startDate: daysFromNow(-1),
          endDate: daysFromNow(30),
          usageLimit: null,
          isActive: true,
        },
      ],
      skipDuplicates: true,
    });

    logger.log(`Created ${count} demo promotions`);
  } else {
    logger.log(
      `Promotions already exist for tenant (${existingPromotions}), skipping...`,
    );
  }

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
      const orderConfig = orderConfigs[i];
      const table = allTables[orderConfig.tableIndex % allTables.length];
      const orderItems = orderConfig.items.map(
        (idx) => allMenuItems[idx % allMenuItems.length],
      );

      // Calculate totals
      let subtotal = 0;
      const itemsData = orderItems.map((item, idx) => {
        const quantity = (idx % 2) + 1; // 1 or 2
        const unitPrice = Number(item.price);
        const totalPrice = unitPrice * quantity;
        subtotal += totalPrice;
        const nameObj = item.name as Record<string, string>;
        const menuItemName =
          nameObj?.vi ?? nameObj?.en ?? Object.values(nameObj ?? {})[0] ?? '';
        return {
          menuItemId: item.id,
          quantity,
          unitPrice,
          totalPrice,
          menuItemName,
          menuItemImage: item.imageUrl,
          status:
            orderConfig.status === 'PENDING'
              ? ('PENDING' as const)
              : orderConfig.status === 'CONFIRMED'
                ? ('PENDING' as const)
                : orderConfig.status === 'PREPARING'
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
          customerName: orderConfig.customerName,
          status: orderConfig.status,
          subtotal,
          tax: 0,
          total: subtotal,
          confirmedAt: orderConfig.status !== 'PENDING' ? new Date() : null,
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

      if (orderConfig.status !== 'PENDING') {
        await prisma.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: 'PENDING',
            toStatus: 'CONFIRMED',
            note: 'Order confirmed (seed)',
          },
        });
      }

      if (
        orderConfig.status === 'PREPARING' ||
        orderConfig.status === 'READY'
      ) {
        await prisma.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: 'CONFIRMED',
            toStatus: 'PREPARING',
            note: 'Order preparing (seed)',
          },
        });
      }

      if (orderConfig.status === 'READY') {
        await prisma.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: 'PREPARING',
            toStatus: 'READY',
            note: 'Order ready (seed)',
          },
        });
      }

      logger.log(`Created order: ${orderNumber} (${orderConfig.status})`);
    }
  } else if (existingOrders > 0) {
    logger.log(`Orders already exist (${existingOrders}), skipping...`);
  }

  // Phase 3 - Kitchen workflow demo (KDS-like) based on order item statuses
  const existingKitchenOrders = await prisma.order.count({
    where: { tenantId: tenant.id, orderNumber: { startsWith: 'KDS-DEMO-' } },
  });

  if (
    existingKitchenOrders === 0 &&
    allMenuItems.length > 0 &&
    allTables.length > 0
  ) {
    logger.log('Creating Phase 3 kitchen workflow demo orders...');

    const now = Date.now();
    const minutesAgo = (m: number) => new Date(now - m * 60 * 1000);

    const kitchenOrderConfigs = [
      {
        orderNumber: 'KDS-DEMO-0001',
        tableIndex: 0,
        customerName: 'KDS Demo 1',
        status: 'PREPARING' as const,
        items: [
          { menuIndex: 5, status: 'PENDING' as const }, // Phở bò
          { menuIndex: 6, status: 'PREPARING' as const }, // Bún chả
          { menuIndex: 4, status: 'READY' as const }, // Chả giò
        ],
      },
      {
        orderNumber: 'KDS-DEMO-0002',
        tableIndex: 1,
        customerName: 'KDS Demo 2',
        status: 'READY' as const,
        items: [
          { menuIndex: 7, status: 'READY' as const }, // Cơm gà
          { menuIndex: 3, status: 'READY' as const }, // Gỏi cuốn
        ],
      },
      {
        orderNumber: 'KDS-DEMO-0003',
        tableIndex: 2,
        customerName: 'KDS Demo 3',
        status: 'COMPLETED' as const,
        items: [
          { menuIndex: 2, status: 'SERVED' as const }, // Nước cam
          { menuIndex: 0, status: 'SERVED' as const }, // Cà phê đen
        ],
      },
    ];

    for (const kitchenOrderConfig of kitchenOrderConfigs) {
      const existing = await prisma.order.findFirst({
        where: {
          tenantId: tenant.id,
          orderNumber: kitchenOrderConfig.orderNumber,
        },
      });
      if (existing) continue;

      const table =
        allTables[kitchenOrderConfig.tableIndex % allTables.length] ?? null;

      let subtotal = 0;
      const itemsData = kitchenOrderConfig.items.map((it, idx) => {
        const menuItem = allMenuItems[it.menuIndex % allMenuItems.length];
        const quantity = (idx % 2) + 1;
        const unitPrice = Number(menuItem.price);
        const totalPrice = unitPrice * quantity;
        subtotal += totalPrice;

        const nameObj = menuItem.name as Record<string, string>;
        const menuItemName =
          nameObj?.vi ?? nameObj?.en ?? Object.values(nameObj ?? {})[0] ?? '';
        return {
          menuItemId: menuItem.id,
          quantity,
          unitPrice,
          totalPrice,
          menuItemName,
          menuItemImage: menuItem.imageUrl,
          status: it.status,
          preparedAt: it.status === 'PREPARING' ? minutesAgo(10) : null,
          readyAt: it.status === 'READY' ? minutesAgo(5) : null,
          servedAt: it.status === 'SERVED' ? minutesAgo(2) : null,
        };
      });

      const order = await prisma.order.create({
        data: {
          tenantId: tenant.id,
          tableId: table?.id,
          orderNumber: kitchenOrderConfig.orderNumber,
          customerName: kitchenOrderConfig.customerName,
          status: kitchenOrderConfig.status,
          subtotal,
          tax: 0,
          total: subtotal,
          confirmedAt: minutesAgo(15),
          completedAt:
            kitchenOrderConfig.status === 'COMPLETED' ? minutesAgo(1) : null,
          items: { create: itemsData },
        },
      });

      await prisma.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: null,
          toStatus: 'PENDING',
          note: 'Order created (seed)',
        },
      });
      await prisma.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: 'PENDING',
          toStatus: 'CONFIRMED',
          note: 'Order confirmed (seed)',
        },
      });

      if (
        kitchenOrderConfig.status === 'PREPARING' ||
        kitchenOrderConfig.status === 'READY' ||
        kitchenOrderConfig.status === 'COMPLETED'
      ) {
        await prisma.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: 'CONFIRMED',
            toStatus: 'PREPARING',
            note: 'Order preparing (seed)',
          },
        });
      }

      if (
        kitchenOrderConfig.status === 'READY' ||
        kitchenOrderConfig.status === 'COMPLETED'
      ) {
        await prisma.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: 'PREPARING',
            toStatus: 'READY',
            note: 'Order ready (seed)',
          },
        });
      }

      if (kitchenOrderConfig.status === 'COMPLETED') {
        await prisma.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: 'READY',
            toStatus: 'COMPLETED',
            note: 'Order completed (seed)',
          },
        });
      }

      logger.log(
        `Created kitchen workflow order: ${order.orderNumber} (${kitchenOrderConfig.status})`,
      );
    }
  } else if (existingKitchenOrders > 0) {
    logger.log(
      `Kitchen workflow demo orders already exist (${existingKitchenOrders}), skipping...`,
    );
  }

  // Create demo payments
  logger.log('Creating demo payments...');

  const existingPayments = await prisma.payment.count({
    where: { tenantId: tenant.id },
  });

  if (existingPayments === 0) {
    const completedOrders = await prisma.order.findMany({
      where: {
        tenantId: tenant.id,
        status: { in: ['COMPLETED', 'PAID'] },
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true, total: true, status: true },
    });

    if (completedOrders.length > 0) {
      const adminUser = await prisma.user.findFirst({
        where: {
          tenantId: tenant.id,
          email: 'admin@demo.com',
        },
        select: { id: true },
      });

      const targetOrder = completedOrders[0];

      const payment = await prisma.payment.create({
        data: {
          tenantId: tenant.id,
          orderId: targetOrder.id,
          method: 'CASH',
          amount: targetOrder.total,
          note: 'Seed payment for demo order',
          createdBy: adminUser?.id,
        },
      });

      if (targetOrder.status === 'COMPLETED') {
        await prisma.order.update({
          where: { id: targetOrder.id },
          data: {
            status: 'PAID',
            paidAt: payment.paidAt,
          },
        });

        await prisma.orderStatusHistory.create({
          data: {
            orderId: targetOrder.id,
            fromStatus: 'COMPLETED',
            toStatus: 'PAID',
            note: 'Order paid (seed)',
          },
        });
      }

      logger.log(
        `Created demo payment for order ${payment.orderId} (amount: ${payment.amount})`,
      );
    } else {
      logger.log(
        'No completed orders found for demo payments, skipping payment seeding...',
      );
    }
  } else {
    logger.log(
      `Payments already exist for tenant (${existingPayments}), skipping...`,
    );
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
