import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { InventoryLog } from '../models/InventoryLog.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { INVENTORY_REASONS, USER_ROLES } from '../utils/constants.js';

const DEMO_PRODUCTS = [
  {
    name: 'Keychron K2 Mechanical Keyboard',
    sku: 'OF-KB-001',
    category: 'peripherals',
    priceCents: 8999,
    stock: 12,
    lowStockThreshold: 4,
    description: 'Compact 75% wireless mechanical keyboard with tactile switches and aluminum frame.',
  },
  {
    name: 'Logitech MX Master 3S Mouse',
    sku: 'OF-MS-002',
    category: 'peripherals',
    priceCents: 9999,
    stock: 8,
    lowStockThreshold: 3,
    description: 'Ergonomic wireless mouse with MagSpeed electromagnetic scrolling and 8K DPI sensor.',
  },
  {
    name: 'Sony WH-1000XM5 Headphones',
    sku: 'OF-AU-003',
    category: 'audio',
    priceCents: 34999,
    stock: 3,
    lowStockThreshold: 4,
    description: 'Industry-leading active noise cancelling wireless over-ear headphones.',
  },
  {
    name: 'Anker 7-in-1 USB-C Hub',
    sku: 'OF-AC-004',
    category: 'accessories',
    priceCents: 3999,
    stock: 25,
    lowStockThreshold: 5,
    description: '4K HDMI, 100W Power Delivery, SD/microSD card reader, and dual USB-A 3.0 ports.',
  },
  {
    name: 'Dell 27" 4K USB-C Monitor',
    sku: 'OF-EL-005',
    category: 'electronics',
    priceCents: 42999,
    stock: 5,
    lowStockThreshold: 2,
    description: 'IPS 4K UHD display with single-cable 90W USB-C power delivery and ergonomic stand.',
  },
];

async function upsertDemoUser({ name, email, password, role }) {
  let user = await User.findOne({ email });
  if (!user) {
    const passwordHash = await bcrypt.hash(password, 10);
    user = await User.create({ name, email, passwordHash, role });
    console.log(`[Seed] Created ${role}: ${email}`);
  } else {
    console.log(`[Seed] Existing ${role} kept: ${email}`);
  }
  return user;
}

async function runSeed() {
  if (env.isProduction) {
    throw new Error('Refusing to run demo seed script in production environment');
  }

  try {
    await connectDB(env.mongodbUri);

    const admin = await upsertDemoUser({
      name: 'OrderFlow Admin',
      email: 'admin@orderflow.dev',
      password: 'Password123!',
      role: USER_ROLES.ADMIN,
    });

    await upsertDemoUser({
      name: 'Demo Customer',
      email: 'customer@orderflow.dev',
      password: 'Password123!',
      role: USER_ROLES.CUSTOMER,
    });

    for (const item of DEMO_PRODUCTS) {
      const existing = await Product.findOne({ sku: item.sku });
      if (existing) {
        console.log(`[Seed] Existing product kept: ${item.sku}`);
        continue;
      }

      const product = await Product.create(item);
      if (product.stock > 0) {
        await InventoryLog.create({
          productId: product._id,
          changeAmount: product.stock,
          previousStock: 0,
          newStock: product.stock,
          reason: INVENTORY_REASONS.ADMIN_RESTOCK,
          referenceId: 'DEMO_SEED',
          actorId: admin._id,
        });
      }
      console.log(`[Seed] Created product: ${product.sku} (stock: ${product.stock})`);
    }

    console.log('[Seed] Done! Demo logins -> Admin: admin@orderflow.dev / Customer: customer@orderflow.dev (Password123!)');
  } finally {
    await disconnectDB();
  }
}

runSeed().catch((err) => {
  console.error('[Seed] Failed:', err.message);
  process.exit(1);
});
