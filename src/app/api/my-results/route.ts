import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { isResultReleased } from "@/lib/exam-lifecycle";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const supabase = getSupabaseAdmin();
  const { data: attempts, error } = await supabase
    .from("exam_attempts")
    .select(
      "id, exam_id, attempt_type, status, started_at, submitted_at, final_score, total_marks, correct_count, wrong_count, skipped_count, exams!inner(id, title, category, exam_mode, live_end_at, result_policy, result_release_at, status)"
    )
    .eq("user_id", auth.user.id)
    .neq("exams.status", "CANCELLED")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "রেজাল্ট ইতিহাস লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  const now = new Date();
  const items = (attempts ?? []).map((a) => {
    const exam = a.exams;
    const released =
      a.attempt_type === "PRACTICE"
        ? true
        : exam
          ? isResultReleased(exam, now)
          : false;

    return {
      attemptId: a.id,
      examId: a.exam_id,
      examTitle: exam?.title ?? "এক্সাম",
      category: exam?.category ?? null,
      attemptType: a.attempt_type,
      status: a.status,
      startedAt: a.started_at,
      submittedAt: a.submitted_at,
      score: released ? a.final_score : null,
      totalMarks: a.total_marks,
      correct: released ? a.correct_count : null,
      wrong: released ? a.wrong_count : null,
      skipped: released ? a.skipped_count : null,
      resultReleased: released,
    };
  });

  return NextResponse.json({ results: items });
}
