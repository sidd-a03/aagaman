import { validateEnv } from "./env.js";

const configuration = () => {
    const env = validateEnv(process.env);

    return {
        nodeEnv: env.NODE_ENV,
        port: env.PORT,

        database: {
            url: env.DATABASE_URL
        }
    }
}

export type AppConfig = ReturnType<typeof configuration>;

export default configuration; 
