import { connectDatabase, disconnectDatabase } from '../config/database';
import { env } from '../config/env';
import { User } from '../models/User';
import { ROLES } from '../utils/constants';

async function seedAdmin() {
  if (!env.SEED_ADMIN_EMAIL || !env.SEED_ADMIN_PASSWORD || !env.SEED_ADMIN_NAME) {
    console.error(
      '❌ Missing SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, or SEED_ADMIN_PASSWORD in environment variables.'
    );
    process.exit(1);
  }

  await connectDatabase();

  const existing = await User.findOne({ email: env.SEED_ADMIN_EMAIL.toLowerCase() });
  if (existing) {
    console.log(`ℹ️ Admin user already exists: ${existing.email}`);
  } else {
    const admin = await User.create({
      name: env.SEED_ADMIN_NAME,
      email: env.SEED_ADMIN_EMAIL.toLowerCase(),
      password: env.SEED_ADMIN_PASSWORD,
      role: ROLES.ADMIN,
      department: 'Campus Administration',
      isActive: true,
    });
    console.log(`✅ Seeded administrator account: ${admin.email}`);
  }

  await disconnectDatabase();
}

seedAdmin().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
