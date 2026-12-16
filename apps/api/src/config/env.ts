import { z } from "zod";

const required = z.string().trim().min(1, "it is required");

const optional = z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().trim().min(1).optional());

export const envSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(8080),
    
    DATABASE_URL: z.url(),

    BETTER_AUTH_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32, 'must be at least 32 characters'),

    REDIS_URL: z.preprocess(
        (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
        z.url({ protocol: /^rediss?$/, error: 'must be a redis:// or rediss:// URL' }).optional(),
    ),

    KEEP_ALIVE_URL: z.preprocess((val) => (typeof val === 'string' && val.trim() === '' ? undefined : val), z.url().optional()),

    GOOGLE_WEB_CLIENT_ID: required,
    GOOGLE_CLIENT_SECRET: required,

    PASSKEY_RP_ID: optional,
    PASSKEY_ORIGINS: optional,
})

export type ENV = z.infer<typeof envSchema>

export const validateEnv = (raw: Record<string, unknown>): ENV => {
    const result = envSchema.safeParse(raw);

    if (!result.success) {
        const problems = result.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`).join('\n');
        throw new Error(`Invalid environment variables in apps/api/.env:\n${problems}`);
    }
    return result.data;
}