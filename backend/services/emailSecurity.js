import { createHash, randomBytes, createCipheriv, createDecipheriv } from "node:crypto";

export const digestToken = (token) => createHash("sha256").update(token).digest("hex");
export const validToken = (token) => typeof token === "string" && /^[a-f0-9]{64}$/.test(token);
export const createToken = () => randomBytes(32).toString("hex");
export const normalizeEmail = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
export const validEmail = (value) => typeof value === "string" && value.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value);
export const validPassword = (value) => typeof value === "string" && value.length >= 12 && Buffer.byteLength(value, "utf8") <= 72;

function encryptionKey() {
  const value = process.env.EMAIL_ENCRYPTION_KEY || "";
  if (!/^[a-f0-9]{64}$/i.test(value)) throw new Error("EMAIL_ENCRYPTION_KEY must contain 64 hex characters");
  return Buffer.from(value, "hex");
}
export function encryptMail(payload) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map(part => part.toString("base64")).join(".");
}
export function decryptMail(value) {
  const [iv, tag, data] = value.split(".").map(part => Buffer.from(part, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return JSON.parse(Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8"));
}
export function storefrontOrigin() {
  const url = new URL(process.env.STOREFRONT_URL || "");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(local && url.protocol === "http:")) || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("STOREFRONT_URL must be an HTTPS origin (HTTP allowed only on localhost)");
  }
  return url.origin;
}
export function actionUrl(purpose, token) {
  if (!["reset", "verify"].includes(purpose) || !validToken(token)) throw new Error("Invalid email action");
  return `${storefrontOrigin()}/${purpose === "reset" ? "reset-password" : "verify-email"}#token=${token}`;
}