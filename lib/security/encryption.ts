import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function getKey(): Buffer {
  const secret = process.env.ENCRYPTION_KEY;
  if (!secret) {
    throw new Error("ENCRYPTION_KEY is required for data-at-rest encryption");
  }
  // SHA-256 to normalize any key length to 32 bytes for AES-256
  return createHash("sha256").update(secret).digest();
}

export interface EncryptedPayload {
  iv: string;
  tag: string;
  data: string;
}

export function encrypt(plaintext: string): EncryptedPayload {
  const key = getKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const data = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return {
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: data.toString("base64"),
  };
}

export function decrypt(payload: EncryptedPayload): string {
  const key = getKey();
  const iv = Buffer.from(payload.iv, "base64");
  const tag = Buffer.from(payload.tag, "base64");
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const data = Buffer.from(payload.data, "base64");
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

export function encryptToString(plaintext: string): string {
  const payload = encrypt(plaintext);
  return `${payload.iv}:${payload.tag}:${payload.data}`;
}

export function decryptFromString(value: string): string {
  const [iv, tag, data] = value.split(":");
  return decrypt({ iv, tag, data });
}
