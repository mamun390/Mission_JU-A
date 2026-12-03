import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";

interface SnapshotItem {
  questionId: string;
  displayOrder: number;
  questionText: string;
  options: Array<{ key: "A" | "B" | "C" | "D"; text: string }>;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string | null;
  tag: string | null;
  imageUrl: string | null;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ guestAttemptId: string }> }
) {
  const { guestAttemptId } = await context.params;
  let answers: Array<{ questionId: string; selectedOption: string | null }> = [];
  let isAuto = false;

  try {
    const body = (await req.json()) as {
      answers?: Array<{ questionId: string; selectedOption: string | null }>;
      isAuto?: boolean;
    };
    if (Array.isArray(body.answers)) answers = body.answers;
    isAuto = Boolean(body.isAuto);
  } catch {
    answers = [];
  }

  const supabase = getSupabaseAdmin();
  const { data: attempt } = await supabase
    .from("guest_exam_attempts")
    .select("*, exams(*)")
    .eq("id", guestAttemptId)
    .maybeSingle();

  if (!attempt || !attempt.exams) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "অ্যাটাম্পট পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  if (attempt.status !== "IN_PROGRESS") {
    return NextResponse.json({
      attemptId: attempt.id,
      status: attempt.status,
      score: attempt.final_score,
      totalMarks: attempt.total_marks,
      correct: attempt.correct_count,
      wrong: attempt.wrong_count,
      skipped: attempt.skipped_count,
      solutions: attempt.answers_payload ?? [],
    });
  }

  const exam = attempt.exams;
  const snapshots = (attempt.snapshot_payload ?? []) as unknown as SnapshotItem[];
  const answerMap = new Map<string, string | null>();
  for (const a of answers) {
    const norm = a.selectedOption?.toUpperCase().trim() ?? null;
    answerMap.set(
      a.questionId,
      norm && ["A", "B", "C", "D"].includes(norm) ? norm : null
    );
  }

  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  let score = 0;

  const solutions = snapshots.map((q) => {
    const selected = answerMap.get(q.questionId) ?? null;
    let isCorrect: boolean | null = null;
    let awardedMarks = 0;

    if (!selected) {
      skipped += 1;
    } else if (selected === q.correctOption) {
      correct += 1;
      isCorrect = true;
      awardedMarks = exam.marks_per_question;
      score += awardedMarks;
    } else {
      wrong += 1;
      isCorrect = false;
      awardedMarks = exam.negative_marking_enabled
        ? -1 * exam.negative_mark_value
        : 0;
      score += awardedMarks;
    }

    return {
      questionId: q.questionId,
      displayOrder: q.displayOrder,
      questionText: q.questionText,
      options: q.options,
      selectedOption: selected,
      correctOption: q.correctOption,
      isCorrect,
      awardedMarks,
      explanation: q.explanation,
      tag: q.tag,
    };
  });

  const finalScore = Number(score.toFixed(2));
  const finalStatus = isAuto ? "AUTO_SUBMITTED" : "SUBMITTED";
  const submittedAt = new Date().toISOString();

  await supabase
    .from("guest_exam_attempts")
    .update({
      status: finalStatus,
      submitted_at: submittedAt,
      correct_count: correct,
      wrong_count: wrong,
      skipped_count: skipped,
      final_score: finalScore,
      answers_payload: solutions,
    })
    .eq("id", attempt.id);

  return NextResponse.json({
    attemptId: attempt.id,
    status: finalStatus,
    score: finalScore,
    totalMarks: attempt.total_marks,
    correct,
    wrong,
    skipped,
    solutions,
  });
}
