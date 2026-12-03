import { NextResponse } from "next/server";
import { requireApiStaff } from "@/lib/auth/session";
import { verifyStaffExamAccess } from "@/lib/auth/exam-access";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";
import { computeExamLifecycle } from "@/lib/exam-lifecycle";
import { examUpdateSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  const auth = await requireApiStaff();
  if (auth.error) return auth.error;

  const { examId } = await context.params;
  const access = await verifyStaffExamAccess(examId, auth.user);
  if (access.error) return access.error;

  const supabase = getSupabaseAdmin();
  const [{ count: questionCount }, { count: attemptCount }] = await Promise.all([
    supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("exam_id", examId),
    supabase
      .from("exam_attempts")
      .select("id", { count: "exact", head: true })
      .eq("exam_id", examId),
  ]);

  return NextResponse.json({
    exam: {
      ...access.exam,
      questionCount: questionCount ?? 0,
      attemptCount: attemptCount ?? 0,
      lifecycle: computeExamLifecycle(access.exam, new Date()),
    },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  const auth = await requireApiStaff();
  if (auth.error) return auth.error;

  const { examId } = await context.params;
  const access = await verifyStaffExamAccess(examId, auth.user);
  if (access.error) return access.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  const parsed = examUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।",
      },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { count: attemptCount } = await supabase
    .from("exam_attempts")
    .select("id", { count: "exact", head: true })
    .eq("exam_id", examId);

  if ((attemptCount ?? 0) > 0) {
    return NextResponse.json(
      {
        code: "FORBIDDEN",
        message:
          "এই এক্সামে ইতিমধ্যেই শিক্ষার্থী অংশগ্রহণ করেছে। পরিবর্তন করতে চাইলে ডুপ্লিকেট করে নতুন এক্সাম তৈরি করুন।",
      },
      { status: 409 }
    );
  }

  const d = parsed.data;
  const { data: updated, error } = await supabase
    .from("exams")
    .update({
      title: d.title,
      description: d.description ?? null,
      instructions: d.instructions ?? null,
      syllabus: d.syllabus ?? null,
      category: d.category ?? null,
      exam_mode: d.examMode,
      package_id: d.examMode === "FREE_GUEST" ? null : (d.packageId ?? null),
      live_start_at: d.liveStartAt,
      live_end_at: d.liveEndAt,
      duration_minutes: d.durationMinutes,
      marks_per_question: d.marksPerQuestion,
      negative_marking_enabled: d.negativeMarkingEnabled,
      negative_mark_value: d.negativeMarkValue,
      shuffle_questions: d.shuffleQuestions,
      shuffle_options: d.shuffleOptions,
      result_policy: d.resultPolicy,
      result_release_at:
        d.resultPolicy === "CUSTOM_TIME" ? d.resultReleaseAt ?? null : null,
    })
    .eq("id", examId)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "এক্সাম আপডেট করা যায়নি।" },
      { status: 500 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "UPDATE_EXAM",
    entityType: "exam",
    entityId: examId,
    metadata: { title: updated.title },
  });

  return NextResponse.json({ exam: updated });
}
