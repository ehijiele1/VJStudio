import { z } from "zod";

export const envSchema = z.object({
  NEXT_PUBLIC_FIREBASE_API_KEY: z.string().min(1),
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: z.string().min(1),
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: z.string().min(1),
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: z.string().optional(),
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: z.string().optional(),
  NEXT_PUBLIC_FIREBASE_APP_ID: z.string().optional(),

  FIREBASE_PROJECT_ID: z.string().min(1),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  FIREBASE_DATABASE_URL: z.string().optional(),

  GEMINI_API_KEY: z.string().min(1),
  GEMINI_MODEL: z.string().default("gemini-3.6-flash"),
  GEMINI_FALLBACK_MODELS: z.string().default("gemini-3.5-flash,gemini-2.5-flash"),

  NEXT_PUBLIC_APP_NAME: z.string().default("VannieJay Content Studio"),
  NEXT_PUBLIC_APP_VERSION: z.string().default("1.2.0"),
  NEXT_PUBLIC_APP_ENV: z.enum(["development", "production", "staging"]).default("development"),

  ENCRYPTION_KEY: z.string().optional(),
  RATE_LIMIT_WINDOW_MS: z.string().default("900000"),
  RATE_LIMIT_MAX: z.string().default("100"),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(env: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        `Environment validation failed: ${result.error.errors
          .map((e) => e.path.join("."))
          .join(", ")}`,
      );
    }
    return env as unknown as Env;
  }
  return result.data;
}
