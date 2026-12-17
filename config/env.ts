import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const envSchema = z.object({
  BASE_URL: z
    .string()
    .url()
    .default('http://10.102.11.101:9999/rds_advising/')
    .transform((url) => (url.endsWith('/') ? url : `${url}/`)),
  TEST_ID_ATTRIBUTE: z.enum(['data-testid', 'id']).default('data-testid'),
  USER_EMAIL: z.string().min(1, 'USER_EMAIL is required in .env'),
  USER_PASSWORD: z.string().min(1, 'USER_PASSWORD is required in .env'),
  ADMIN_EMAIL: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
  WORKERS: z.coerce.number().int().positive().default(1),
  PARALLEL_EXECUTION: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  AUTH_MAX_AGE_MINUTES: z.coerce.number().int().positive().default(5),
});

export type EnvConfig = z.infer<typeof envSchema>;

const DEFAULTED_OR_OPTIONAL_KEYS = [
  'BASE_URL',
  'TEST_ID_ATTRIBUTE',
  'ADMIN_EMAIL',
  'ADMIN_PASSWORD',
  'WORKERS',
  'PARALLEL_EXECUTION',
  'AUTH_MAX_AGE_MINUTES',
] as const;

function normalizeEnvInput(rawEnv: NodeJS.ProcessEnv): Record<string, string | undefined> {
  const normalized: Record<string, string | undefined> = { ...rawEnv };
  for (const key of DEFAULTED_OR_OPTIONAL_KEYS) {
    if (normalized[key]?.trim() === '') {
      normalized[key] = undefined;
    }
  }
  return normalized;
}

function loadEnv(): EnvConfig {
  const parsed = envSchema.safeParse(normalizeEnvInput(process.env));
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'ENV'}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Invalid environment configuration. Check .env against .env.example:\n${details}`,
    );
  }
  return parsed.data;
}

export const env: EnvConfig = loadEnv();
