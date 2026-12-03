import { NextResponse } from "next/server";
import { requireApiStaff } from "@/lib/auth/session";
import { verifyStaffExamAccess } from "@/lib/auth/exam-access";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";
import { questionSchema } from "@/lib/validation/schemas";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ examId: string; questionId: string }> }
) {
  const auth = await requireApiStaff();
  if (auth.error) return auth.error;

  const { examId, questionId } = await context.params;
  const access = await verifyStaffExamAccess(examId, auth.user);
  if (access.error) return access.error;

  const supabase = getSupabaseAdmin();
  const { count: attemptCount } = await supabase
    .from("exam_attempts")
    .select("id", { count: "exact", head: true })
    .eq("exam_id", examId);

  if ((attemptCount ?? 0) > 0) {
    return NextResponse.json(
      { code: "FORBIDDEN", message: "পরীক্ষায় অ্যাটাম্পট থাকায় প্রশ্ন সম্পাদনা করা যাবে না।" },
      { status: 409 }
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

  const parsed = questionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const { data: updated, error } = await supabase
    .from("questions")
    .update({
      question_text: d.questionText,
      option_a: d.optionA,
      option_b: d.optionB,
      option_c: d.optionC,
      option_d: d.optionD,
      correct_option: d.correctOption,
      explanation: d.explanation ?? null,
      tag: d.tag ?? null,
      image_url: d.imageUrl ?? null,
    })
    .eq("id", questionId)
    .eq("exam_id", examId)
    .select("*")
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "প্রশ্নটি পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "UPDATE_QUESTION",
    entityType: "question",
    entityId: questionId,
    metadata: { examId },
  });

  return NextResponse.json({ question: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ examId: string; questionId: string }> }
) {
  const auth = await requireApiStaff();
  if (auth.error) return auth.error;

  const { examId, questionId } = await context.params;
  const access = await verifyStaffExamAccess(examId, auth.user);
  if (access.error) return access.error;

  const supabase = getSupabaseAdmin();
  const { count: attemptCount } = await supabase
    .from("exam_attempts")
    .select("id", { count: "exact", head: true })
    .eq("exam_id", examId);

  if ((attemptCount ?? 0) > 0) {
    return NextResponse.json(
      { code: "FORBIDDEN", message: "পরীক্ষায় অ্যাটাম্পট থাকায় প্রশ্ন মুছে ফেলা যাবে না।" },
      { status: 409 }
    );
  }

  const { error } = await supabase
    .from("questions")
    .delete()
    .eq("id", questionId)
    .eq("exam_id", examId);

  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "প্রশ্নটি মুছে ফেলা যায়নি।" },
      { status: 500 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "DELETE_QUESTION",
    entityType: "question",
    entityId: questionId,
    metadata: { examId },
  });

  return NextResponse.json({ ok: true });
}
