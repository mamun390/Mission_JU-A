import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import {
  generateSessionId,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth/session";
import { checkRateLimit, getRequestClientKey } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  const rl = checkRateLimit(getRequestClientKey(req, "login"), 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।" },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।",
      },
      { status: 400 }
    );
  }

  const { phone, password } = parsed.data;
  const supabase = getSupabaseAdmin();

  const { data: user, error } = await supabase
    .from("users")
    .select("id, name, phone, password_hash, role, is_blocked")
    .eq("phone", phone)
    .maybeSingle();

  if (error || !user) {
    return NextResponse.json(
      { code: "UNAUTHENTICATED", message: "মোবাইল নম্বর বা পাসওয়ার্ড সঠিক নয়।" },
      { status: 401 }
    );
  }

  if (user.is_blocked) {
    return NextResponse.json(
      { code: "ACCOUNT_BLOCKED", message: "আপনার অ্যাকাউন্ট ব্লক করা হয়েছে।" },
      { status: 403 }
    );
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    return NextResponse.json(
      { code: "UNAUTHENTICATED", message: "মোবাইল নম্বর বা পাসওয়ার্ড সঠিক নয়।" },
      { status: 401 }
    );
  }

  const sessionId = generateSessionId();
  await supabase
    .from("users")
    .update({ active_session_id: sessionId })
    .eq("id", user.id);

  const token = await signSessionToken({
    sub: user.id,
    role: user.role,
    sid: sessionId,
  });
  await setSessionCookie(token);

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role,
    },
  });
}
