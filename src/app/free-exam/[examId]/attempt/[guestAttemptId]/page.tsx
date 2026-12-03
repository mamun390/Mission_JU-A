import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { FreeExamRunnerClient } from "@/components/runner/FreeExamRunnerClient";

export const dynamic = "force-dynamic";

interface SnapshotItem {
  questionId: string;
  displayOrder: number;
  questionText: string;
  options: Array<{ key: "A" | "B" | "C" | "D"; text: string }>;
  tag: string | null;
  imageUrl: string | null;
}

export default async function FreeGuestExamAttemptPage({
  params,
}: {
  params: Promise<{ examId: string; guestAttemptId: string }>;
}) {
  const { examId, guestAttemptId } = await params;
  const supabase = getSupabaseAdmin();

  const { data: attempt } = await supabase
    .from("guest_exam_attempts")
    .select("*, exams(title)")
    .eq("id", guestAttemptId)
    .maybeSingle();

  if (!attempt || attempt.exam_id !== examId) {
    notFound();
  }

  const rawSnapshots = (attempt.snapshot_payload ?? []) as unknown as SnapshotItem[];
  const safeQuestions = rawSnapshots.map((q) => ({
    questionId: q.questionId,
    displayOrder: q.displayOrder,
    questionText: q.questionText,
    options: q.options,
    tag: q.tag,
    imageUrl: q.imageUrl,
  }));

  const initialResult =
    attempt.status !== "IN_PROGRESS"
      ? {
          score: attempt.final_score ?? 0,
          totalMarks: attempt.total_marks,
          correct: attempt.correct_count ?? 0,
          wrong: attempt.wrong_count ?? 0,
          skipped: attempt.skipped_count ?? 0,
          solutions: (attempt.answers_payload ?? []) as never[],
        }
      : null;

  return (
    <FreeExamRunnerClient
      guestAttemptId={attempt.id}
      examTitle={attempt.exams?.title ?? "Free Exam"}
      expiresAt={attempt.expires_at}
      serverNow={new Date().toISOString()}
      questions={safeQuestions}
      initialResult={initialResult}
    />
  );
}
