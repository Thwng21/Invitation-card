import { z } from 'zod';

/**
 * Environment contract, validated once at startup. Services receive the parsed
 * `AppConfig` through DI (APP_CONFIG token) and never read process.env.
 */
const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== '' && !v.includes('[') ? v.trim() : undefined));

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  APP_URL: z.url().default('http://localhost:3000'),
  API_PUBLIC_URL: z.url().default('http://localhost:4000'),

  DATABASE_URL: z.string().min(1),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  APP_ENCRYPTION_KEY: z.string().min(32),
  ANALYTICS_IP_SALT: z.string().min(16),

  STORAGE_PROVIDER: z.enum(['supabase', 'local']).default('local'),
  SUPABASE_URL: optional,
  SUPABASE_SERVICE_ROLE_KEY: optional,
  SUPABASE_BUCKET: z.string().default('assets'),

  RESEND_API_KEY: optional,
  MAIL_FROM: z.string().default('Thiệp Mời <hello@example.com>'),

  VNPAY_TMN_CODE: optional,
  VNPAY_HASH_SECRET: optional,
  VNPAY_URL: z.string().default('https://sandbox.vnpayment.vn/paymentv2/vpcpay.html'),
  MOMO_PARTNER_CODE: optional,
  MOMO_ACCESS_KEY: optional,
  MOMO_SECRET_KEY: optional,
  MOMO_ENDPOINT: z.string().default('https://test-payment.momo.vn/v2/gateway/api/create'),

  /** Bank transfer instructions shown at checkout. */
  BANK_NAME: optional,
  BANK_ACCOUNT_NO: optional,
  BANK_ACCOUNT_NAME: optional,
  /** VietQR bank BIN (e.g. 970436 Vietcombank) for transfer QR codes. */
  BANK_BIN: optional,
});

export type AppConfig = z.infer<typeof envSchema> & {
  isProd: boolean;
  /** Effective storage provider: falls back to local disk if Supabase is not configured. */
  storage: 'supabase' | 'local';
};

export const APP_CONFIG = Symbol('APP_CONFIG');

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${lines}`);
  }
  const c = parsed.data;
  const supabaseReady = Boolean(c.SUPABASE_URL && c.SUPABASE_SERVICE_ROLE_KEY);
  return {
    ...c,
    isProd: c.NODE_ENV === 'production',
    storage: c.STORAGE_PROVIDER === 'supabase' && supabaseReady ? 'supabase' : 'local',
  };
}
