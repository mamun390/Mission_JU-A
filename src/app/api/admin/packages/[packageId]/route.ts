import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";
import { packageSchema } from "@/lib/validation/schemas";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ packageId: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const { packageId } = await context.params;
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
        message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।",
      },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const supabase = getSupabaseAdmin();

  const { data: updated, error } = await supabase
    .from("exam_packages")
    .update({
      title: d.title,
      prep_focus: d.prepFocus,
      subjects: d.subjects,
      planned_exam_count: d.plannedExamCount,
      price_bdt: d.priceBdt,
      description: d.description ?? null,
      is_active: d.isActive,
    })
    .eq("id", packageId)
    .select("*")
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "প্যাকেজটি পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "UPDATE_PACKAGE",
    entityType: "exam_package",
    entityId: packageId,
    metadata: { title: updated.title, isActive: updated.is_active },
  });

  return NextResponse.json({ package: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ packageId: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const { packageId } = await context.params;
  const supabase = getSupabaseAdmin();

  const { error } = await supabase
    .from("exam_packages")
    .delete()
    .eq("id", packageId);

  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "প্যাকেজটি মুছে ফেলা যায়নি।" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
