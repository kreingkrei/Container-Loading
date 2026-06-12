import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // ── Demo users ─────────────────────────────────────────────────────────────
  const adminHash  = await bcrypt.hash('Admin1234!', 12);
  const managerHash = await bcrypt.hash('Manager1234!', 12);
  const userHash   = await bcrypt.hash('User1234!', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@cargo.com' },
    update: { passwordHash: adminHash, role: 'ADMIN', isActive: true },
    create: { email: 'admin@cargo.com', name: 'Admin User', passwordHash: adminHash, role: 'ADMIN' },
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@cargo.com' },
    update: { passwordHash: managerHash, role: 'MANAGER', isActive: true },
    create: { email: 'manager@cargo.com', name: 'Manager User', passwordHash: managerHash, role: 'MANAGER' },
  });

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@cargo.com' },
    update: { passwordHash: userHash, role: 'USER', isActive: true },
    create: { email: 'demo@cargo.com', name: 'Demo User', passwordHash: userHash, role: 'USER' },
  });

  // ── Containers ─────────────────────────────────────────────────────────────
  const container20ft = await prisma.container.upsert({
    where: { id: 'container-20ft' },
    update: {},
    create: {
      id: 'container-20ft',
      name: '20ft Standard Container',
      description: 'Standard 20-foot shipping container',
      length: 589, width: 235, height: 239,
      maxWeight: 28000, unit: 'cm', weightUnit: 'kg',
    },
  });

  const container40ft = await prisma.container.upsert({
    where: { id: 'container-40ft' },
    update: {},
    create: {
      id: 'container-40ft',
      name: '40ft Standard Container',
      description: 'Standard 40-foot shipping container',
      length: 1203, width: 235, height: 239,
      maxWeight: 26680, unit: 'cm', weightUnit: 'kg',
    },
  });

  const truckSmall = await prisma.container.upsert({
    where: { id: 'truck-small' },
    update: {},
    create: {
      id: 'truck-small',
      name: 'Small Truck (4-ton)',
      description: 'Small delivery truck, 4-ton capacity',
      length: 430, width: 180, height: 180,
      maxWeight: 4000, unit: 'cm', weightUnit: 'kg',
    },
  });

  // ── Items ──────────────────────────────────────────────────────────────────
  const items = await Promise.all([
    prisma.item.upsert({
      where: { id: 'item-box-small' },
      update: {},
      create: {
        id: 'item-box-small',
        name: 'Small Box',
        description: 'Small cardboard box',
        length: 30, width: 20, height: 20, weight: 5,
        color: '#4F8EF7',
        canRotate: true, canStack: true,
        fragile: false, heavy: false, keepUpright: false,
        stackLimit: null, priority: 0,
      },
    }),
    prisma.item.upsert({
      where: { id: 'item-box-medium' },
      update: {},
      create: {
        id: 'item-box-medium',
        name: 'Medium Box',
        description: 'Medium cardboard box',
        length: 50, width: 40, height: 30, weight: 15,
        color: '#F7A64F',
        canRotate: true, canStack: true,
        fragile: false, heavy: false, keepUpright: false,
        stackLimit: null, priority: 0,
      },
    }),
    prisma.item.upsert({
      where: { id: 'item-box-large' },
      update: {},
      create: {
        id: 'item-box-large',
        name: 'Large Box',
        description: 'Large cardboard box — no stacking',
        length: 80, width: 60, height: 60, weight: 30,
        color: '#4FF7A6',
        canRotate: true, canStack: false,
        fragile: false, heavy: false, keepUpright: false,
        stackLimit: 0, priority: 0,
      },
    }),
    prisma.item.upsert({
      where: { id: 'item-pallet' },
      update: {},
      create: {
        id: 'item-pallet',
        name: 'Standard Pallet',
        description: 'Standard EUR pallet — heavy, keep upright',
        length: 120, width: 80, height: 15, weight: 25,
        color: '#C4A55A',
        canRotate: false, canStack: true,
        fragile: false, heavy: true, keepUpright: true,
        stackLimit: 3, priority: 10,
      },
    }),
    prisma.item.upsert({
      where: { id: 'item-fragile-glass' },
      update: {},
      create: {
        id: 'item-fragile-glass',
        name: 'Fragile Glass Case',
        description: 'Glass display case — fragile, keep upright',
        length: 40, width: 30, height: 50, weight: 8,
        color: '#7DD3FC',
        canRotate: false, canStack: false,
        fragile: true, heavy: false, keepUpright: true,
        stackLimit: 0, priority: 5,
      },
    }),
    prisma.item.upsert({
      where: { id: 'item-heavy-machinery' },
      update: {},
      create: {
        id: 'item-heavy-machinery',
        name: 'Heavy Machinery Part',
        description: 'Dense metal component — heavy, high priority',
        length: 60, width: 50, height: 40, weight: 120,
        color: '#F87171',
        canRotate: true, canStack: false,
        fragile: false, heavy: true, keepUpright: false,
        stackLimit: 0, priority: 20,
      },
    }),
  ]);

  // ── Demo shipment (owned by manager) ──────────────────────────────────────
  const shipment = await prisma.shipment.upsert({
    where: { id: 'shipment-demo' },
    update: {},
    create: {
      id: 'shipment-demo',
      name: 'Demo Shipment #001',
      description: 'Sample shipment for demonstration',
      status: 'DRAFT',
      containerId: container20ft.id,
      userId: manager.id,
    },
  });

  await prisma.shipmentItem.upsert({
    where: { shipmentId_itemId: { shipmentId: shipment.id, itemId: items[0].id } },
    update: {},
    create: { shipmentId: shipment.id, itemId: items[0].id, quantity: 10, deliveryOrder: 1 },
  });
  await prisma.shipmentItem.upsert({
    where: { shipmentId_itemId: { shipmentId: shipment.id, itemId: items[1].id } },
    update: {},
    create: { shipmentId: shipment.id, itemId: items[1].id, quantity: 5, deliveryOrder: 2 },
  });
  await prisma.shipmentItem.upsert({
    where: { shipmentId_itemId: { shipmentId: shipment.id, itemId: items[2].id } },
    update: {},
    create: { shipmentId: shipment.id, itemId: items[2].id, quantity: 3, deliveryOrder: 3 },
  });

  console.log('Seeding complete!');
  console.log(`Users: admin@cargo.com (ADMIN), manager@cargo.com (MANAGER), demo@cargo.com (USER)`);
  console.log(`Containers: ${container20ft.name}, ${container40ft.name}, ${truckSmall.name}`);
  console.log(`Items: ${items.map((i) => i.name).join(', ')}`);
  console.log(`Shipment: ${shipment.name}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
