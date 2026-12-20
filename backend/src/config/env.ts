import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required').optional(),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('dev_fallback_secret_change_in_production_123456'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().min(1, 'CLIENT_URL is required').default('http://localhost:5173'),
  COOKIE_NAME: z.string().min(1).default('campusfix_token'),
  COOKIE_SAMESITE: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z.enum(['lax', 'strict', 'none']).optional()
  ),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  SEED_ADMIN_NAME: z.string().optional().default(''),
  SEED_ADMIN_EMAIL: z.string().optional().default(''),
  SEED_ADMIN_PASSWORD: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const isFirebaseRuntime = Boolean(
  process.env.K_SERVICE || process.env.FUNCTION_TARGET || process.env.FIREBASE_CONFIG
);

if (parsed.data.NODE_ENV === 'production' && !isFirebaseRuntime) {
  if (!parsed.data.MONGODB_URI) {
    console.error('❌ MONGODB_URI is required in production.');
    process.exit(1);
  }
  if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET === 'dev_fallback_secret_change_in_production_123456'
  ) {
    console.error('❌ A strong JWT_SECRET must be configured in production.');
    process.exit(1);
  }
}

export const allowedOrigins = [
  ...parsed.data.CLIENT_URL.split(',').map((origin) => origin.trim()),
  ...(process.env.RENDER_EXTERNAL_URL ? [process.env.RENDER_EXTERNAL_URL] : []),
].filter(Boolean);

export const isServerless = isFirebaseRuntime;

export const env = {
  ...parsed.data,
  MONGODB_URI: parsed.data.MONGODB_URI || 'mongodb://127.0.0.1:27017/campusfix',
  isCloudinaryConfigured: Boolean(
    parsed.data.CLOUDINARY_CLOUD_NAME &&
      parsed.data.CLOUDINARY_API_KEY &&
      parsed.data.CLOUDINARY_API_SECRET
  ),
};
