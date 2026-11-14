import crypto from "node:crypto";
import { cookies } from "next/headers";
import prisma from "@/lib/db/prisma";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "MEMBER";
}

const COOKIE_NAME = "urumsima_session";
const SESSION_EXPIRY_DAYS = 7;

function getSecretKey(): string {
  return process.env.AUTH_SECRET || "fallback-urumsima-secret-key-32-chars-long";
}

// Sign payload with HMAC SHA-256
export function signSessionPayload(payload: Record<string, any>): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSecretKey())
    .update(data)
    .digest("base64url");
  return `${data}.${signature}`;
}

// Verify payload signature and expiry
export function verifySessionToken(token: string): Record<string, any> | null {
  try {
    const [data, signature] = token.split(".");
    if (!data || !signature) return null;

    const expectedSignature = crypto
      .createHmac("sha256", getSecretKey())
      .update(data)
      .digest("base64url");

    if (crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
      const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf-8"));
      if (parsed.exp && parsed.exp < Date.now()) {
        return null; // Expired
      }
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export async function createSessionCookie(user: SessionUser): Promise<void> {
  const cookieStore = await cookies();
  const exp = Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
  const token = signSessionPayload({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    exp,
  });

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const tokenCookie = cookieStore.get(COOKIE_NAME);
  if (!tokenCookie?.value) return null;

  const payload = verifySessionToken(tokenCookie.value);
  if (!payload || !payload.sub) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, name: true, role: true },
  });

  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as "ADMIN" | "MEMBER",
  };
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

