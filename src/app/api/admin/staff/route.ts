import { NextResponse } from "next/server";
import { hashPassword, requireApiAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";
import { staffCreateSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("users")
    .select("id, name, phone, role, is_blocked, created_at")
    .in("role", ["ADMIN", "INSTRUCTOR"])
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "স্টাফ তালিকা লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  return NextResponse.json({ staff: data ?? [] });
}

export async function POST(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  const parsed = staffCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from("users")
    .select("id")
    .eq("phone", parsed.data.phone)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "এই মোবাইল নম্বর ইতিমধ্যেই ব্যবহৃত হয়েছে।" },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const { data: created, error } = await supabase
    .from("users")
    .insert({
      name: parsed.data.name,
      phone: parsed.data.phone,
      password_hash: passwordHash,
      role: parsed.data.role,
    })
    .select("id, name, phone, role, is_blocked, created_at")
    .single();

  if (error || !created) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "স্টাফ অ্যাকাউন্ট তৈরি করা যায়নি।" },
      { status: 500 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "CREATE_STAFF",
    entityType: "user",
    entityId: created.id,
    metadata: { role: created.role },
  });

  return NextResponse.json({ staff: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  let body: { userId?: string; isBlocked?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  if (!body.userId || typeof body.isBlocked !== "boolean") {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "userId এবং isBlocked প্রয়োজন।" },
      { status: 400 }
    );
  }

  if (body.userId === auth.user.id && body.isBlocked) {
    return NextResponse.json(
      { code: "FORBIDDEN", message: "নিজের অ্যাকাউন্ট ব্লক করা যাবে না।" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { data: updated, error } = await supabase
    .from("users")
    .update({ is_blocked: body.isBlocked })
    .eq("id", body.userId)
    .in("role", ["ADMIN", "INSTRUCTOR"])
    .select("id, name, phone, role, is_blocked")
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "স্টাফ অ্যাকাউন্ট পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: body.isBlocked ? "BLOCK_STAFF" : "UNBLOCK_STAFF",
    entityType: "user",
    entityId: updated.id,
  });

  return NextResponse.json({ staff: updated });
}
