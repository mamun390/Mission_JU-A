import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";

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
      "id, exam_id, user_id, attempt_type, status, started_at, expires_at, submitted_at, total_marks, draft_revision, exams(id, title, duration_minutes, marks_per_question, negative_marking_enabled, negative_mark_value)"
    )
    .eq("id", attemptId)
    .maybeSingle();

  if (error || !attempt) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "অ্যাটাম্পট পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  if (attempt.user_id !== auth.user.id) {
    return NextResponse.json(
      { code: "FORBIDDEN", message: "এই পরীক্ষায় প্রবেশের অনুমতি নেই।" },
      { status: 403 }
    );
  }

  // If expired and still IN_PROGRESS, auto-finalize via RPC
  const now = new Date();
  if (attempt.status === "IN_PROGRESS" && now.getTime() > new Date(attempt.expires_at).getTime()) {
    await supabase.rpc("grade_and_submit_attempt", {
      p_attempt_id: attempt.id,
      p_user_id: auth.user.id,
      p_answers: [],
      p_idempotency_key: `auto-fetch-${attempt.id}`,
      p_is_auto: true,
    });
    return NextResponse.json(
      {
        code: "ATTEMPT_ALREADY_SUBMITTED",
        message: "সময় শেষ হওয়ায় পরীক্ষা স্বয়ংক্রিয়ভাবে সাবমিট হয়েছে।",
        attemptId: attempt.id,
        finalized: true,
      },
      { status: 409 }
    );
  }

  if (attempt.status !== "IN_PROGRESS") {
    return NextResponse.json(
      {
        code: "ATTEMPT_ALREADY_SUBMITTED",
        message: "এই পরীক্ষা ইতিমধ্যেই সাবমিট হয়েছে।",
        attemptId: attempt.id,
        finalized: true,
      },
      { status: 409 }
    );
  }

  // Never select correct_option_snapshot or explanation_snapshot!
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

  return NextResponse.json({
    attemptId: attempt.id,
    examId: attempt.exam_id,
    exam: attempt.exams,
    mode: attempt.attempt_type,
    status: attempt.status,
    startedAt: attempt.started_at,
    expiresAt: attempt.expires_at,
    serverNow: now.toISOString(),
    draftRevision: attempt.draft_revision,
    questions: (snapshots ?? []).map((s) => ({
      questionId: s.question_id,
      displayOrder: s.display_order,
      questionText: s.question_text_snapshot,
      options: s.options_snapshot,
      tag: s.tag_snapshot,
      imageUrl: s.image_url_snapshot,
    })),
    answers: (answers ?? []).map((a) => ({
      questionId: a.question_id,
      selectedOption: a.selected_option,
      markedForReview: a.is_marked_for_review,
    })),
  });
}
