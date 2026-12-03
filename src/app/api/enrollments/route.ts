import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const supabase = getSupabaseAdmin();
  const [{ data: enrollments }, { data: setting }] = await Promise.all([
    supabase
      .from("package_enrollments")
      .select(
        "id, package_id, status, payment_note, approved_at, created_at, exam_packages(id, title, prep_focus, subjects, planned_exam_count, price_bdt)"
      )
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "whatsapp_number")
      .maybeSingle(),
  ]);

  return NextResponse.json({
    studentCode: auth.user.studentCode,
    whatsappNumber: setting?.value ?? "",
    enrollments: enrollments ?? [],
  });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  let body: { packageId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  if (!body.packageId) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "প্যাকেজ নির্বাচন করুন।" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { data: pkg } = await supabase
    .from("exam_packages")
    .select("id, title, is_active")
    .eq("id", body.packageId)
    .maybeSingle();

  if (!pkg || !pkg.is_active) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "প্যাকেজটি পাওয়া যায়নি বা সক্রিয় নয়।" },
      { status: 404 }
    );
  }

  const { data: existing } = await supabase
    .from("package_enrollments")
    .select("id, status")
    .eq("user_id", auth.user.id)
    .eq("package_id", pkg.id)
    .maybeSingle();

  if (existing) {
    if (existing.status === "REJECTED") {
      const { data: updated } = await supabase
        .from("package_enrollments")
        .update({ status: "PENDING" })
        .eq("id", existing.id)
        .select("*")
        .single();
      return NextResponse.json({ enrollment: updated, studentCode: auth.user.studentCode });
    }
    return NextResponse.json({
      enrollment: existing,
      studentCode: auth.user.studentCode,
    });
  }

  const { data: created, error } = await supabase
    .from("package_enrollments")
    .insert({
      user_id: auth.user.id,
      package_id: pkg.id,
      status: "PENDING",
    })
    .select("*")
    .single();

  if (error || !created) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "এনরোলমেন্ট অনুরোধ তৈরি করা যায়নি।" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { enrollment: created, studentCode: auth.user.studentCode },
    { status: 201 }
  );
}
