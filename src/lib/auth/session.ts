import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import type { Database } from "@/lib/db/database.types";

export type UserRole = Database["public"]["Enums"]["user_role"];

export interface SessionUser {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  isBlocked: boolean;
  sessionId: string;
}

const COOKIE_NAME = "mission_ju_a_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getAuthSecretBytes(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET environment variable is not configured.");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function generateSessionId(): string {
  return crypto.randomBytes(24).toString("hex");
}

export async function signSessionToken(payload: {
  sub: string;
  role: UserRole;
  sid: string;
}): Promise<string> {
  return new SignJWT({ role: payload.role, sid: payload.sid })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getAuthSecretBytes());
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/**
 * Reads and verifies the current session cookie against the database.
 * Returns null when unauthenticated or invalid.
 */
export async function getSessionUser(): Promise<{
  user: SessionUser | null;
  invalidReason?: "UNAUTHENTICATED" | "ACCOUNT_BLOCKED" | "SESSION_INVALIDATED";
}> {
  try {
    const store = await cookies();
    const token = store.get(COOKIE_NAME)?.value;
    if (!token) {
      return { user: null, invalidReason: "UNAUTHENTICATED" };
    }

    const verified = await jwtVerify(token, getAuthSecretBytes());
    const userId = verified.payload.sub;
    const sid = verified.payload.sid as string | undefined;

    if (!userId || !sid) {
      return { user: null, invalidReason: "UNAUTHENTICATED" };
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("users")
      .select("id, name, phone, role, is_blocked, active_session_id")
      .eq("id", userId)
      .maybeSingle();

    if (error || !data) {
      return { user: null, invalidReason: "UNAUTHENTICATED" };
    }

    if (data.is_blocked) {
      return { user: null, invalidReason: "ACCOUNT_BLOCKED" };
    }

    return {
      user: {
        id: data.id,
        name: data.name,
        phone: data.phone,
        role: data.role,
        isBlocked: data.is_blocked,
        sessionId: sid,
      },
    };
  } catch {
    return { user: null, invalidReason: "UNAUTHENTICATED" };
  }
}

export function authErrorResponse(
  reason?: "UNAUTHENTICATED" | "ACCOUNT_BLOCKED" | "SESSION_INVALIDATED"
) {
  if (reason === "ACCOUNT_BLOCKED") {
    return NextResponse.json(
      { code: "ACCOUNT_BLOCKED", message: "আপনার অ্যাকাউন্ট ব্লক করা হয়েছে।" },
      { status: 403 }
    );
  }
  if (reason === "SESSION_INVALIDATED") {
    return NextResponse.json(
      { code: "SESSION_INVALIDATED", message: "অন্য ডিভাইসে লগইন হওয়ায় সেশন বাতিল হয়েছে।" },
      { status: 401 }
    );
  }
  return NextResponse.json(
    { code: "UNAUTHENTICATED", message: "অনুগ্রহ করে লগইন করুন।" },
    { status: 401 }
  );
}

export async function requireApiAuth(): Promise<
  { user: SessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const { user, invalidReason } = await getSessionUser();
  if (!user) {
    return { error: authErrorResponse(invalidReason) };
  }
  return { user };
}

export async function requireApiStaff(): Promise<
  { user: SessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const res = await requireApiAuth();
  if (res.error) return res;
  if (res.user.role !== "ADMIN" && res.user.role !== "INSTRUCTOR") {
    return {
      error: NextResponse.json(
        { code: "FORBIDDEN", message: "এই কাজের অনুমতি আপনার নেই।" },
        { status: 403 }
      ),
    };
  }
  return res;
}

export async function requireApiAdmin(): Promise<
  { user: SessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const res = await requireApiAuth();
  if (res.error) return res;
  if (res.user.role !== "ADMIN") {
    return {
      error: NextResponse.json(
        { code: "FORBIDDEN", message: "শুধুমাত্র অ্যাডমিনের অনুমতি রয়েছে।" },
        { status: 403 }
      ),
    };
  }
  return res;
}
