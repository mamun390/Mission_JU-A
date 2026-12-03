import { NextResponse } from "next/server";
import { requireApiStaff } from "@/lib/auth/session";
import { verifyStaffExamAccess } from "@/lib/auth/exam-access";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";
import { createExamSlug } from "@/lib/exam-lifecycle";

export async function POST(
  _req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  const auth = await requireApiStaff();
  if (auth.error) return auth.error;

  const { examId } = await context.params;
  const access = await verifyStaffExamAccess(examId, auth.user);
  if (access.error) return access.error;

  const src = access.exam;
  const supabase = getSupabaseAdmin();
  const newTitle = `${src.title} (কপি)`;

  const { data: created, error } = await supabase
    .from("exams")
    .insert({
      title: newTitle,
      slug: createExamSlug(newTitle),
      description: src.description,
      instructions: src.instructions,
      syllabus: src.syllabus,
      category: src.category,
      live_start_at: src.live_start_at,
      live_end_at: src.live_end_at,
      duration_minutes: src.duration_minutes,
      marks_per_question: src.marks_per_question,
      negative_marking_enabled: src.negative_marking_enabled,
      negative_mark_value: src.negative_mark_value,
      shuffle_questions: src.shuffle_questions,
      shuffle_options: src.shuffle_options,
      result_policy: src.result_policy,
      result_release_at: src.result_release_at,
      status: "DRAFT",
      created_by: auth.user.id,
    })
    .select("*")
    .single();

  if (error || !created) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "এক্সাম ডুপ্লিকেট করা যায়নি।" },
      { status: 500 }
    );
  }

  const { data: questions } = await supabase
    .from("questions")
    .select("*")
    .eq("exam_id", src.id)
    .order("sort_order", { ascending: true });

  if (questions && questions.length > 0) {
    await supabase.from("questions").insert(
      questions.map((q) => ({
        exam_id: created.id,
        question_text: q.question_text,
        option_a: q.option_a,
        option_b: q.option_b,
        option_c: q.option_c,
        option_d: q.option_d,
        correct_option: q.correct_option,
        explanation: q.explanation,
        tag: q.tag,
        image_url: q.image_url,
        sort_order: q.sort_order,
      }))
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "DUPLICATE_EXAM",
    entityType: "exam",
    entityId: created.id,
    metadata: { sourceExamId: src.id, questionCount: questions?.length ?? 0 },
  });

  return NextResponse.json({ exam: created }, { status: 201 });
}
