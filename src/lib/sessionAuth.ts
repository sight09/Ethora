import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import type { NextResponse } from "next/server";
import type { EthoraRole } from "@/lib/authRole";
import { getRequestRole } from "@/lib/authRole";

export const SESSION_COOKIE_NAME = "ethora_session";
export const ROLE_COOKIE_NAME = "ethora_role";

const SESSION_SECRET =
  process.env.AUTH_SECRET ||
  process.env.NEXTAUTH_SECRET ||
  "ethora-platform-session-secret-2026";

export interface SignedSessionPayload {
  userId: string;
  role: EthoraRole;
  tag: string;
  name: string;
  email: string;
  avatar: string;
  gamerId?: string;
  organizationId?: string;
  verified?: boolean;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 32).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  if (storedHash.startsWith("scrypt:")) {
    const parts = storedHash.split(":");
    if (parts.length !== 3) return false;
    const [, salt, originalHex] = parts;
    const derived = scryptSync(password, salt, 32);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return timingSafeEqual(derived, original);
  }
  // Demo compatibility for seeded demo accounts (password123 -> h_92a7e4b1)
  if (storedHash === "h_92a7e4b1") {
    return password === "password123";
  }
  return password === storedHash;
}

export function createSessionToken(
  payload: Omit<SignedSessionPayload, "exp">,
  ttlSeconds = 60 * 60 * 24 * 7
): string {
  const full: SignedSessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(full), "utf8").toString("base64url");
  const sig = createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SignedSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  try {
    const expectedSig = createHmac("sha256", SESSION_SECRET)
      .update(encoded)
      .digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SignedSessionPayload;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.get("cookie") || "";
  const out: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export function getSignedSessionFromRequest(req: Request): SignedSessionPayload | null {
  const cookies = parseCookies(req);
  return verifySessionToken(cookies[SESSION_COOKIE_NAME]);
}

export function getServerRole(req: Request): EthoraRole {
  const signed = getSignedSessionFromRequest(req);
  if (signed?.role) return signed.role;
  return getRequestRole(req);
}

export function getServerCallerId(req: Request): string {
  const signed = getSignedSessionFromRequest(req);
  if (signed) return signed.gamerId || signed.organizationId || signed.userId || "";
  return req.headers.get("x-ethora-id") || "";
}

export function attachSessionCookies(
  res: NextResponse,
  payload: Omit<SignedSessionPayload, "exp">
): void {
  const token = createSessionToken(payload);
  const isProd = process.env.NODE_ENV === "production";
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isProd,
    maxAge: 60 * 60 * 24 * 7,
  });
  res.cookies.set(ROLE_COOKIE_NAME, payload.role, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    secure: isProd,
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookies(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  res.cookies.set(ROLE_COOKIE_NAME, "guest", {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}
