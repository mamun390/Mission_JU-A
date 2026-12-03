import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";
import { createExamSlug } from "@/lib/exam-lifecycle";
import { packageSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const supabase = getSupabaseAdmin();
  const [{ data: packages, error }, { data: setting }, { data: exams }] =
    await Promise.all([
      supabase
        .from("exam_packages")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
      supabase
        .from("site_settings")
        .select("value")
        .eq("key", "whatsapp_number")
        .maybeSingle(),
      supabase.from("exams").select("package_id").not("package_id", "is", null),
    ]);

  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "প্যাকেজ তালিকা লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  const examCountMap = new Map<string, number>();
  for (const e of exams ?? []) {
    if (e.package_id) {
      examCountMap.set(e.package_id, (examCountMap.get(e.package_id) ?? 0) + 1);
    }
  }

  return NextResponse.json({
    whatsappNumber: setting?.value ?? "",
    packages: (packages ?? []).map((p) => ({
      ...p,
      createdExamCount: examCountMap.get(p.id) ?? 0,
    })),
  });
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

  const parsed = packageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "প্যাকেজ তথ্য সঠিক নয়।",
      },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const supabase = getSupabaseAdmin();

  const { data: created, error } = await supabase
    .from("exam_packages")
    .insert({
      title: d.title,
      slug: createExamSlug(d.title),
      prep_focus: d.prepFocus,
      subjects: d.subjects,
      planned_exam_count: d.plannedExamCount,
      price_bdt: d.priceBdt,
      description: d.description ?? null,
      is_active: d.isActive,
      created_by: auth.user.id,
    })
    .select("*")
    .single();

  if (error || !created) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "প্যাকেজ তৈরি করা যায়নি।" },
      { status: 500 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "CREATE_PACKAGE",
    entityType: "exam_package",
    entityId: created.id,
    metadata: { title: created.title, priceBdt: created.price_bdt },
  });

  return NextResponse.json({ package: created }, { status: 201 });
}

export async function PUT(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  let body: { whatsappNumber?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  const num = (body.whatsappNumber ?? "").trim();
  const supabase = getSupabaseAdmin();
  await supabase.from("site_settings").upsert(
    {
      key: "whatsapp_number",
      value: num,
    },
    { onConflict: "key" }
  );

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "UPDATE_WHATSAPP_SETTING",
    entityType: "site_settings",
    metadata: { whatsappNumber: num },
  });

  return NextResponse.json({ whatsappNumber: num });
}
