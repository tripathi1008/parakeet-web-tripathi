import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { db } from "./db";

/* ---------------------------------------------------------------------------
   Auth.

   A signed JWT in an httpOnly cookie rather than a full auth library: this app
   has one credential provider and no OAuth, and a session table would add a
   database round trip to every request on the live-call path, where latency is
   the product.
   --------------------------------------------------------------------------- */

const COOKIE = "parakeet_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error(
      "AUTH_SECRET is missing or too short — put a 32+ character random string in .env.local",
    );
  }
  return new TextEncoder().encode(value);
}

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  sttProvider: string;
};

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(
  plain: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function createSessionCookie(userId: string): Promise<void> {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secret());

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

/** Current user, or null. Never throws on a bad/expired cookie. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret());
    const userId = payload.sub;
    if (typeof userId !== "string") return null;

    const user = await db.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, sttProvider: true },
    });
    return user ?? null;
  } catch {
    // Expired or tampered — treat as signed out.
    return null;
  }
}

/** For server components and actions behind /dashboard. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/auth/signin");
  return user;
}

/**
 * For route handlers, which must return a 401 rather than redirect —
 * a redirect on a fetch from the live page would be followed silently and the
 * caller would parse an HTML sign-in page as JSON.
 */
export async function requireUserApi(): Promise<SessionUser | null> {
  return getSessionUser();
}
