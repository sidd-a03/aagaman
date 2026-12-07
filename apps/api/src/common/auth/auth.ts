import { ConfigService } from "@nestjs/config";
import { prisma } from "@repo/database";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import configuration, { AppConfig } from "../../config/configuration.js";
import { getAuthenticatorName, passkey } from "@better-auth/passkey"
import { expo } from "@better-auth/expo"
import { v7 as uuidv7} from "uuid"

const APP_ORIGIN = "aagaman://"


const config = new ConfigService<AppConfig, true>(configuration());
const env = config.getOrThrow('auth', { infer: true });

export const auth = betterAuth({
    baseURL: env.url,
    secret: env.secret,
    trustedOrigins: [APP_ORIGIN],

    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),

    advanced: {
        database: {
            generateId: () => uuidv7(),
        },
    },

    session: {
        expiresIn: 60 * 60 * 24 * 90, 
        updateAge: 60 * 60 * 24, 
    },

    socialProviders: {
        google: {
            clientId: [
                env.google.webClientId
            ],
            clientSecret: env.google.clientSecret
        }
    },

    plugins: [
        expo(),
        passkey({
            rpID: env.passkey.rpID,
            rpName: "Aagaman",
            origin: env.passkey.origins,
            registration: {
                afterVerification: async ({ verification }) => ({
                    name: getAuthenticatorName(verification.registrationInfo?.aaguid),
                }),
            }
        })
    ]
});
