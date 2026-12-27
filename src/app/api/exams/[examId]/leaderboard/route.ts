import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { isResultReleased } from "@/lib/exam-lifecycle";
import { formatDisplayName } from "@/lib/validation/phone";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  const { examId } = await context.params;
  const url = new URL(req.url);
  const page = Math.max(1, Number(url.searchParams.get("page") || "1"));
  const pageSize = Math.min(100, Math.max(10, Number(url.searchParams.get("limit") || "50")));

  const supabase = getSupabaseAdmin();
  const { data: exam, error } = await supabase
    .from("exams")
    .select("id, title, status, exam_mode, live_end_at, result_policy, result_release_at, marks_per_question")
    .eq("id", examId)
    .maybeSingle();

  if (error || !exam || exam.status !== "PUBLISHED") {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "এক্সাম পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  const released = isResultReleased(exam, new Date());
  if (!released) {
    return NextResponse.json({
      examId: exam.id,
      examTitle: exam.title,
      resultReleased: false,
      resultReleaseAt: exam.result_release_at ?? exam.live_end_at,
      totalParticipants: 0,
      entries: [],
    });
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data: rows, count } = await supabase
    .from("exam_attempts")
    .select(
      "id, final_score, total_marks, correct_count, wrong_count, skipped_count, submitted_at, users(name)",
      { count: "exact" }
    )
    .eq("exam_id", examId)
    .eq("attempt_type", "OFFICIAL_LIVE")
    .in("status", ["SUBMITTED", "AUTO_SUBMITTED"])
    .order("final_score", { ascending: false })
    .order("submitted_at", { ascending: true })
    .order("id", { ascending: true })
    .range(from, to);

  // Never expose phone numbers on public leaderboard
  const entries = (rows ?? []).map((r, index) => ({
    rank: from + index + 1,
    attemptId: r.id,
    displayName: formatDisplayName(r.users?.name ?? "শিক্ষার্থী"),
    score: r.final_score ?? 0,
    totalMarks: r.total_marks,
    correct: r.correct_count ?? 0,
    wrong: r.wrong_count ?? 0,
    skipped: r.skipped_count ?? 0,
    submittedAt: r.submitted_at,
  }));

  return NextResponse.json({
    examId: exam.id,
    examTitle: exam.title,
    resultReleased: true,
    page,
    pageSize,
    totalParticipants: count ?? entries.length,
    entries,
  });
}
