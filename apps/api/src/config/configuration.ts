import { validateEnv } from "./env.js";

const configuration = () => {
    const env = validateEnv(process.env);

    return {
        nodeEnv: env.NODE_ENV,
        port: env.PORT,

        database: {
            url: env.DATABASE_URL
        },

        auth: {
            url: env.BETTER_AUTH_URL,
            secret: env.BETTER_AUTH_SECRET,

            google: {
                webClientId: env.GOOGLE_WEB_CLIENT_ID,
                clientSecret: env.GOOGLE_CLIENT_SECRET
            },

            passkey: {
                rpID: env.PASSKEY_RP_ID ?? new URL(env.BETTER_AUTH_URL).hostname,
                origins: [
                    new URL(env.BETTER_AUTH_URL).origin,
                    ...(env.PASSKEY_ORIGINS?.split(',').map((o) => o.trim()).filter(Boolean) ?? []),
                ],
            }
        },

        redis: {
            url: env.REDIS_URL
        },

        keepAlive: {
            url: env.KEEP_ALIVE_URL
        }
    }
}

export type AppConfig = ReturnType<typeof configuration>;

export default configuration; 
