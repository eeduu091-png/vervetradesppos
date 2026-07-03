import crypto from "crypto";

// AES-256-GCM encryption for MT5 credentials at rest
// Per SRS §2.2: "MT5 credentials (passwords) must be encrypted at rest using AES-256."

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // GCM standard IV length
const TAG_LENGTH = 16;

function getKey(): Buffer {
  const raw = process.env.MT5_ENC_KEY;
  if (!raw) {
    // Fallback for dev — generate a stable key from a known seed
    return crypto.scryptSync("verve-trades-dev-key-fallback", "salt", 32);
  }
  // Hash whatever the user provides into 32 bytes
  return crypto.scryptSync(raw, "verve-salt", 32);
}

export function encrypt(plaintext: string): string {
  const key = getKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  // Format: iv:tag:ciphertext (all base64)
  return [iv.toString("base64"), tag.toString("base64"), encrypted.toString("base64")].join(":");
}

export function decrypt(ciphertext: string): string {
  const key = getKey();
  const [ivB64, tagB64, dataB64] = ciphertext.split(":");
  if (!ivB64 || !tagB64 || !dataB64) throw new Error("Invalid ciphertext format");
  const iv = Buffer.from(ivB64, "base64");
  const tag = Buffer.from(tagB64, "base64");
  const data = Buffer.from(dataB64, "base64");
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return decrypted.toString("utf8");
}

// Generate a random token for email verification, password reset, etc.
export function generateToken(length: number = 32): string {
  return crypto.randomBytes(length).toString("hex");
}

// Mask sensitive credentials for display
export function maskPassword(cipher: string): string {
  return "••••••••";
}
