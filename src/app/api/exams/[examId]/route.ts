import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import {
  canTakePractice,
  computeExamLifecycle,
  isResultReleased,
} from "@/lib/exam-lifecycle";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  const { examId } = await context.params;
  const supabase = getSupabaseAdmin();
  const now = new Date();

  const { data: exam, error } = await supabase
    .from("exams")
    .select(
      "id, title, slug, description, instructions, syllabus, category, exam_mode, package_id, live_start_at, live_end_at, duration_minutes, marks_per_question, negative_marking_enabled, negative_mark_value, shuffle_questions, shuffle_options, result_policy, result_release_at, status, published_at"
    )
    .eq("id", examId)
    .maybeSingle();

  if (error || !exam || exam.status !== "PUBLISHED") {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "এক্সামটি পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  const { count: questionCount } = await supabase
    .from("questions")
    .select("id", { count: "exact", head: true })
    .eq("exam_id", exam.id);

  const { user } = await getSessionUser();
  let officialAttempt: {
    id: string;
    status: string;
    expires_at: string;
    final_score: number | null;
  } | null = null;
  let activePracticeAttempt: { id: string; expires_at: string } | null = null;

  if (user) {
    const { data: attempts } = await supabase
      .from("exam_attempts")
      .select("id, attempt_type, status, expires_at, final_score")
      .eq("exam_id", exam.id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    for (const a of attempts ?? []) {
      if (a.attempt_type === "OFFICIAL_LIVE" && !officialAttempt) {
        officialAttempt = {
          id: a.id,
          status: a.status,
          expires_at: a.expires_at,
          final_score: a.final_score,
        };
      }
      if (
        a.attempt_type === "PRACTICE" &&
        a.status === "IN_PROGRESS" &&
        new Date(a.expires_at).getTime() > now.getTime() &&
        !activePracticeAttempt
      ) {
        activePracticeAttempt = { id: a.id, expires_at: a.expires_at };
      }
    }
  }

  const qCount = questionCount ?? 0;

  return NextResponse.json({
    serverNow: now.toISOString(),
    exam: {
      ...exam,
      questionCount: qCount,
      totalMarks: Number((qCount * exam.marks_per_question).toFixed(2)),
      lifecycle: computeExamLifecycle(exam, now),
      practiceAvailable: canTakePractice(exam, now),
      resultReleased: isResultReleased(exam, now),
    },
    viewer: user
      ? {
          id: user.id,
          name: user.name,
          role: user.role,
          officialAttempt,
          activePracticeAttempt,
        }
      : null,
  });
}
