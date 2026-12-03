import { NextResponse } from "next/server";
import { requireApiStaff } from "@/lib/auth/session";
import { verifyStaffExamAccess } from "@/lib/auth/exam-access";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";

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
  const [{ data: officialAttempts }, { data: questions }] = await Promise.all([
    supabase
      .from("exam_attempts")
      .select("id, final_score, total_marks, correct_count, wrong_count, skipped_count, status")
      .eq("exam_id", examId)
      .eq("attempt_type", "OFFICIAL_LIVE")
      .in("status", ["SUBMITTED", "AUTO_SUBMITTED"]),
    supabase
      .from("questions")
      .select("id, sort_order, question_text, tag")
      .eq("exam_id", examId)
      .order("sort_order", { ascending: true }),
  ]);

  const attempts = officialAttempts ?? [];
  const attemptIds = attempts.map((a) => a.id);

  let averageScore = 0;
  let highestScore = 0;
  let lowestScore = 0;

  const scores = attempts.map((a) => a.final_score ?? 0);
  if (scores.length > 0) {
    averageScore = Number(
      (scores.reduce((sum, s) => sum + s, 0) / scores.length).toFixed(2)
    );
    highestScore = Math.max(...scores);
    lowestScore = Math.min(...scores);
  }

  // Score distribution buckets (percentage of totalMarks)
  const buckets = [
    { label: "< 25%", count: 0 },
    { label: "25% - 49%", count: 0 },
    { label: "50% - 74%", count: 0 },
    { label: "75% - 100%", count: 0 },
  ];

  for (const a of attempts) {
    const pct = a.total_marks > 0 ? ((a.final_score ?? 0) / a.total_marks) * 100 : 0;
    if (pct < 25) buckets[0].count += 1;
    else if (pct < 50) buckets[1].count += 1;
    else if (pct < 75) buckets[2].count += 1;
    else buckets[3].count += 1;
  }

  const questionStatsMap = new Map<
    string,
    { correct: number; wrong: number; skipped: number }
  >();
  for (const q of questions ?? []) {
    questionStatsMap.set(q.id, { correct: 0, wrong: 0, skipped: 0 });
  }

  if (attemptIds.length > 0) {
    const { data: answers } = await supabase
      .from("attempt_answers")
      .select("question_id, is_correct")
      .in("attempt_id", attemptIds);

    for (const ans of answers ?? []) {
      const stat = questionStatsMap.get(ans.question_id);
      if (!stat) continue;
      if (ans.is_correct === true) stat.correct += 1;
      else if (ans.is_correct === false) stat.wrong += 1;
      else stat.skipped += 1;
    }
  }

  const questionAnalytics = (questions ?? []).map((q) => {
    const stat = questionStatsMap.get(q.id) ?? { correct: 0, wrong: 0, skipped: 0 };
    const total = stat.correct + stat.wrong + stat.skipped;
    const accuracyPct = total > 0 ? Number(((stat.correct / total) * 100).toFixed(1)) : 0;
    return {
      questionId: q.id,
      sortOrder: q.sort_order,
      questionText: q.question_text,
      tag: q.tag,
      correct: stat.correct,
      wrong: stat.wrong,
      skipped: stat.skipped,
      accuracyPct,
    };
  });

  const mostMissed = [...questionAnalytics]
    .sort((a, b) => b.wrong - a.wrong)
    .slice(0, 5);

  return NextResponse.json({
    exam: access.exam,
    participantCount: attempts.length,
    averageScore,
    highestScore,
    lowestScore,
    distribution: buckets,
    questionAnalytics,
    mostMissed,
  });
}
