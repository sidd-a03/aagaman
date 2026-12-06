import { url } from "inspector";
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
            secret: env.BETTER_AUTH_SECRET
        },

        keepAlive: {
            url: env.KEEP_ALIVE_URL
        }
    }
}

export type AppConfig = ReturnType<typeof configuration>;

export default configuration; 
