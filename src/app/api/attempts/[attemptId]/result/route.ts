import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { isResultReleased } from "@/lib/exam-lifecycle";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { attemptId } = await context.params;
  const supabase = getSupabaseAdmin();

  const { data: attempt, error } = await supabase
    .from("exam_attempts")
    .select(
      "id, exam_id, user_id, attempt_type, status, started_at, expires_at, submitted_at, correct_count, wrong_count, skipped_count, final_score, total_marks, exams(*)"
    )
    .eq("id", attemptId)
    .maybeSingle();

  if (error || !attempt) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "রেজাল্ট পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  if (
    attempt.user_id !== auth.user.id &&
    auth.user.role !== "ADMIN" &&
    auth.user.role !== "INSTRUCTOR"
  ) {
    return NextResponse.json(
      { code: "FORBIDDEN", message: "এই রেজাল্ট দেখার অনুমতি নেই।" },
      { status: 403 }
    );
  }

  if (attempt.status === "IN_PROGRESS") {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "পরীক্ষা এখনো সাবমিট হয়নি।" },
      { status: 400 }
    );
  }

  const exam = attempt.exams;
  if (!exam) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "এক্সাম পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  const now = new Date();
  const released =
    attempt.attempt_type === "PRACTICE"
      ? true
      : isResultReleased(exam, now);

  if (!released) {
    return NextResponse.json({
      attemptId: attempt.id,
      examId: attempt.exam_id,
      examTitle: exam.title,
      attemptType: attempt.attempt_type,
      status: attempt.status,
      submittedAt: attempt.submitted_at,
      resultReleased: false,
      resultReleaseAt: exam.result_release_at ?? exam.live_end_at,
      solutions: [],
    });
  }

  // Calculate official rank if official live attempt
  let rank: number | null = null;
  let totalParticipants: number | null = null;
  if (
    attempt.attempt_type === "OFFICIAL_LIVE" &&
    (attempt.status === "SUBMITTED" || attempt.status === "AUTO_SUBMITTED")
  ) {
    const { data: rankedRows } = await supabase
      .from("exam_attempts")
      .select("id")
      .eq("exam_id", attempt.exam_id)
      .eq("attempt_type", "OFFICIAL_LIVE")
      .in("status", ["SUBMITTED", "AUTO_SUBMITTED"])
      .order("final_score", { ascending: false })
      .order("submitted_at", { ascending: true })
      .order("id", { ascending: true });

    if (rankedRows) {
      totalParticipants = rankedRows.length;
      const idx = rankedRows.findIndex((r) => r.id === attempt.id);
      rank = idx >= 0 ? idx + 1 : null;
    }
  }

  const [{ data: snapshots }, { data: answers }] = await Promise.all([
    supabase
      .from("attempt_question_snapshots")
      .select(
        "question_id, display_order, question_text_snapshot, options_snapshot, correct_option_snapshot, explanation_snapshot, tag_snapshot, image_url_snapshot"
      )
      .eq("attempt_id", attempt.id)
      .order("display_order", { ascending: true }),
    supabase
      .from("attempt_answers")
      .select("question_id, selected_option, is_correct, awarded_marks")
      .eq("attempt_id", attempt.id),
  ]);

  const ansMap = new Map(
    (answers ?? []).map((a) => [a.question_id, a])
  );

  const solutions = (snapshots ?? []).map((s) => {
    const ans = ansMap.get(s.question_id);
    return {
      questionId: s.question_id,
      displayOrder: s.display_order,
      questionText: s.question_text_snapshot,
      options: s.options_snapshot,
      selectedOption: ans?.selected_option ?? null,
      correctOption: s.correct_option_snapshot,
      isCorrect: ans?.is_correct ?? null,
      awardedMarks: ans?.awarded_marks ?? 0,
      explanation: s.explanation_snapshot,
      tag: s.tag_snapshot,
      imageUrl: s.image_url_snapshot,
    };
  });

  return NextResponse.json({
    attemptId: attempt.id,
    examId: attempt.exam_id,
    examTitle: exam.title,
    attemptType: attempt.attempt_type,
    status: attempt.status,
    submittedAt: attempt.submitted_at,
    score: attempt.final_score,
    totalMarks: attempt.total_marks,
    correct: attempt.correct_count,
    wrong: attempt.wrong_count,
    skipped: attempt.skipped_count,
    rank,
    totalParticipants,
    resultReleased: true,
    solutions,
  });
}
