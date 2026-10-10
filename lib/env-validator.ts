import { parseEnv } from "@/lib/schemas/envSchema";

export const env = parseEnv(process.env);

export function isProduction(): boolean {
  return env.NEXT_PUBLIC_APP_ENV === "production";
}

export function isDevelopment(): boolean {
  return env.NEXT_PUBLIC_APP_ENV !== "production";
}

export function assertServerOnly(secret?: string, name = "secret"): string {
  if (!secret) {
    throw new Error(`Missing server-only environment variable: ${name}`);
  }
  return secret;
}
