import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/session";
import { decryptPasswordForAdmin } from "@/lib/auth/password-vault";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim();

  const supabase = getSupabaseAdmin();
  let query = supabase
    .from("users")
    .select(
      "id, student_code, name, phone, encrypted_password, college_name, hsc_batch, guardian_phone, address, role, is_blocked, created_at"
    )
    .eq("role", "STUDENT")
    .order("created_at", { ascending: false })
    .limit(150);

  if (q) {
    query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%,student_code.ilike.%${q}%`);
  }

  const { data: students, error } = await query;
  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "শিক্ষার্থী তালিকা লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  const ids = (students ?? []).map((s) => s.id);
  const enrollCount = new Map<string, number>();
  const attemptCount = new Map<string, number>();

  if (ids.length > 0) {
    const [{ data: enrs }, { data: atts }] = await Promise.all([
      supabase
        .from("package_enrollments")
        .select("user_id")
        .in("user_id", ids),
      supabase.from("exam_attempts").select("user_id").in("user_id", ids),
    ]);
    for (const e of enrs ?? []) {
      enrollCount.set(e.user_id, (enrollCount.get(e.user_id) ?? 0) + 1);
    }
    for (const a of atts ?? []) {
      attemptCount.set(a.user_id, (attemptCount.get(a.user_id) ?? 0) + 1);
    }
  }

  return NextResponse.json({
    students: (students ?? []).map((s) => ({
      id: s.id,
      student_code: s.student_code,
      name: s.name,
      phone: s.phone,
      plainPassword: decryptPasswordForAdmin(s.encrypted_password),
      college_name: s.college_name,
      hsc_batch: s.hsc_batch,
      guardian_phone: s.guardian_phone,
      address: s.address,
      is_blocked: s.is_blocked,
      created_at: s.created_at,
      enrollmentCount: enrollCount.get(s.id) ?? 0,
      attemptCount: attemptCount.get(s.id) ?? 0,
    })),
  });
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

  const supabase = getSupabaseAdmin();
  const { data: updated, error } = await supabase
    .from("users")
    .update({ is_blocked: body.isBlocked })
    .eq("id", body.userId)
    .eq("role", "STUDENT")
    .select("id, name, phone, is_blocked")
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "শিক্ষার্থী পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: body.isBlocked ? "BLOCK_STUDENT" : "UNBLOCK_STUDENT",
    entityType: "user",
    entityId: updated.id,
    metadata: { name: updated.name },
  });

  return NextResponse.json({ student: updated });
}
