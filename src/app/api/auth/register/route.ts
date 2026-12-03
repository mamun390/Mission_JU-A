import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import {
  generateSessionId,
  hashPassword,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth/session";
import { checkRateLimit, getRequestClientKey } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  const rl = checkRateLimit(getRequestClientKey(req, "register"), 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।" },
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

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।",
      },
      { status: 400 }
    );
  }

  const { name, phone, password, setupAsAdmin } = parsed.data;
  const supabase = getSupabaseAdmin();

  const { data: existing } = await supabase
    .from("users")
    .select("id")
    .eq("phone", phone)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "এই মোবাইল নম্বর দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে।" },
      { status: 409 }
    );
  }

  let role: "STUDENT" | "ADMIN" = "STUDENT";
  if (setupAsAdmin) {
    const { count } = await supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .eq("role", "ADMIN");
    if ((count ?? 0) > 0) {
      return NextResponse.json(
        { code: "FORBIDDEN", message: "অ্যাডমিন অ্যাকাউন্ট ইতিমধ্যেই তৈরি করা হয়েছে।" },
        { status: 403 }
      );
    }
    role = "ADMIN";
  }

  const passwordHash = await hashPassword(password);
  const sessionId = generateSessionId();

  const { data: created, error } = await supabase
    .from("users")
    .insert({
      name,
      phone,
      password_hash: passwordHash,
      role,
      active_session_id: sessionId,
    })
    .select("id, name, phone, role")
    .single();

  if (error || !created) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "অ্যাকাউন্ট তৈরি করা যায়নি।" },
      { status: 500 }
    );
  }

  const token = await signSessionToken({
    sub: created.id,
    role: created.role,
    sid: sessionId,
  });
  await setSessionCookie(token);

  return NextResponse.json({ user: created }, { status: 201 });
}
