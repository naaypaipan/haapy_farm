import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/happy_farm'),
  USE_MEMORY_DB: z.enum(['auto', 'true', 'false']).default('auto'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('happy-farm-dev-access-secret-key-please-override'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('happy-farm-dev-refresh-secret-key-please-override'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(30),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  DEFAULT_OWNER_USERNAME: z.string().default('owner'),
  DEFAULT_OWNER_PASSWORD: z.string().min(6).default('password123'),
  DEFAULT_OWNER_NAME: z.string().default('เจ้าของฟาร์ม Happy Farm'),
  DEFAULT_OWNER_EMAIL: z.string().default('owner@happyfarm.local'),
});

export const env = envSchema.parse(process.env);

