import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const countOnly = url.searchParams.get("countOnly") === "1";
  const statusFilter = url.searchParams.get("status") || "ALL";
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();

  const supabase = getSupabaseAdmin();
  if (countOnly) {
    const { count } = await supabase
      .from("package_enrollments")
      .select("id", { count: "exact", head: true })
      .eq("status", "PENDING");
    return NextResponse.json({ pendingCount: count ?? 0 });
  }
  let query = supabase
    .from("package_enrollments")
    .select(
      "id, status, payment_note, approved_at, created_at, user_id, package_id, users!package_enrollments_user_id_fkey(id, student_code, name, phone), exam_packages(id, title, price_bdt)"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (statusFilter !== "ALL" && ["PENDING", "APPROVED", "REJECTED"].includes(statusFilter)) {
    query = query.eq("status", statusFilter as "PENDING" | "APPROVED" | "REJECTED");
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "এনরোলমেন্ট তালিকা লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  const filtered = (data ?? []).filter((row) => {
    if (!q) return true;
    const u = row.users;
    const p = row.exam_packages;
    return (
      (u?.student_code ?? "").toLowerCase().includes(q) ||
      (u?.name ?? "").toLowerCase().includes(q) ||
      (u?.phone ?? "").toLowerCase().includes(q) ||
      (p?.title ?? "").toLowerCase().includes(q)
    );
  });

  return NextResponse.json({ enrollments: filtered });
}

export async function PATCH(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  let body: {
    enrollmentId?: string;
    status?: "PENDING" | "APPROVED" | "REJECTED";
    paymentNote?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  if (
    !body.enrollmentId ||
    !body.status ||
    !["PENDING", "APPROVED", "REJECTED"].includes(body.status)
  ) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "enrollmentId এবং সঠিক status দিন।" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { data: updated, error } = await supabase
    .from("package_enrollments")
    .update({
      status: body.status,
      payment_note: body.paymentNote ?? null,
      approved_by: body.status === "APPROVED" ? auth.user.id : null,
      approved_at: body.status === "APPROVED" ? new Date().toISOString() : null,
    })
    .eq("id", body.enrollmentId)
    .select("*")
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "এনরোলমেন্ট পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: `ENROLLMENT_${body.status}`,
    entityType: "package_enrollment",
    entityId: updated.id,
    metadata: { userId: updated.user_id, packageId: updated.package_id },
  });

  return NextResponse.json({ enrollment: updated });
}
