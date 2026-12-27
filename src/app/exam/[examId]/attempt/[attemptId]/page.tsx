import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { ExamRunnerClient } from "@/components/runner/ExamRunnerClient";

export const dynamic = "force-dynamic";

export default async function ExamRunnerPage({
  params,
}: {
  params: Promise<{ examId: string; attemptId: string }>;
}) {
  const [{ examId, attemptId }, { user }] = await Promise.all([
    params,
    getSessionUser(),
  ]);

  if (!user) {
    redirect(`/login?next=/exam/${examId}/attempt/${attemptId}`);
  }

  const supabase = getSupabaseAdmin();
  const { data: attempt } = await supabase
    .from("exam_attempts")
    .select(
      "id, exam_id, user_id, attempt_type, status, started_at, expires_at, draft_revision, exams(title, status)"
    )
    .eq("id", attemptId)
    .maybeSingle();

  if (!attempt || attempt.exam_id !== examId) {
    notFound();
  }

  if (attempt.user_id !== user.id || attempt.exams?.status === "CANCELLED") {
    notFound();
  }

  const now = new Date();
  if (
    attempt.status === "IN_PROGRESS" &&
    now.getTime() > new Date(attempt.expires_at).getTime()
  ) {
    await supabase.rpc("grade_and_submit_attempt", {
      p_attempt_id: attempt.id,
      p_user_id: user.id,
      p_answers: [],
      p_idempotency_key: `auto-page-${attempt.id}`,
      p_is_auto: true,
    });
    redirect(`/results/${attempt.id}`);
  }

  if (attempt.status !== "IN_PROGRESS") {
    redirect(`/results/${attempt.id}`);
  }

  // Strictly exclude correct_option_snapshot and explanation_snapshot!
  const [{ data: snapshots }, { data: answers }] = await Promise.all([
    supabase
      .from("attempt_question_snapshots")
      .select(
        "question_id, display_order, question_text_snapshot, options_snapshot, tag_snapshot, image_url_snapshot"
      )
      .eq("attempt_id", attempt.id)
      .order("display_order", { ascending: true }),
    supabase
      .from("attempt_answers")
      .select("question_id, selected_option, is_marked_for_review")
      .eq("attempt_id", attempt.id),
  ]);

  return (
    <ExamRunnerClient
      initial={{
        attemptId: attempt.id,
        examId: attempt.exam_id,
        examTitle: attempt.exams?.title ?? "Mission JU-A Unit Exam",
        mode: attempt.attempt_type,
        expiresAt: attempt.expires_at,
        serverNow: now.toISOString(),
        draftRevision: attempt.draft_revision,
        questions: (snapshots ?? []).map((s) => ({
          questionId: s.question_id,
          displayOrder: s.display_order,
          questionText: s.question_text_snapshot,
          options: s.options_snapshot as Array<{
            key: "A" | "B" | "C" | "D";
            text: string;
          }>,
          tag: s.tag_snapshot,
          imageUrl: s.image_url_snapshot,
        })),
        answers: (answers ?? []).map((a) => ({
          questionId: a.question_id,
          selectedOption: a.selected_option as "A" | "B" | "C" | "D" | null,
          markedForReview: a.is_marked_for_review,
        })),
      }}
    />
  );
}
