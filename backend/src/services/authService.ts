import crypto from "crypto";
import jwt from "jsonwebtoken";
import { promisify } from "util";
import { env } from "../config/env";

const scryptAsync = promisify(crypto.scrypt);

export interface JwtUserPayload {
  sub: string;
  email: string;
  fullName?: string;
}

interface OAuthStatePayload {
  next: string;
}

/** Hashes a password with a per-user random salt using scrypt. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

/** Constant-time password verification against a stored scrypt hash. */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const keyBuffer = Buffer.from(keyHex, "hex");
  const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
  if (keyBuffer.length !== derivedKey.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedKey);
}

/** Signs a 7-day Bearer JWT for an authenticated Kounta user. */
export function signAuthToken(user: {
  id: string;
  email: string;
  fullName?: string | null;
}): string {
  const payload: JwtUserPayload = {
    sub: user.id,
    email: user.email,
    ...(user.fullName ? { fullName: user.fullName } : {}),
  };
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "7d" });
}

/** Verifies and decodes a Kounta Bearer JWT. */
export function verifyAuthToken(token: string): JwtUserPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
  if (!decoded || typeof decoded.sub !== "string" || typeof decoded.email !== "string") {
    throw new Error("Invalid token payload");
  }
  return {
    sub: decoded.sub,
    email: decoded.email,
    fullName: typeof decoded.fullName === "string" ? decoded.fullName : undefined,
  };
}

/** Generates a random opaque token and its SHA-256 hex digest for DB storage. */
export function generateOpaqueToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("hex");
  return { rawToken, tokenHash: hashToken(rawToken) };
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/** Sanitizes post-auth redirect paths to relative app routes only. */
export function sanitizeRedirectPath(nextPath?: string | null): string {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return "/";
  }
  return nextPath;
}

export function signOAuthState(nextPath: string): string {
  return jwt.sign({ next: sanitizeRedirectPath(nextPath) }, env.JWT_SECRET, {
    expiresIn: "5m",
  });
}

export function verifyOAuthState(state: string): string {
  const decoded = jwt.verify(state, env.JWT_SECRET) as OAuthStatePayload;
  return sanitizeRedirectPath(decoded?.next);
}
