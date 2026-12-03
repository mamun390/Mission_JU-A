import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { checkRateLimit, getRequestClientKey } from "@/lib/rate-limit";
import { saveDraftSchema } from "@/lib/validation/schemas";

const GRACE_WINDOW_MS = 15_000;

export async function PATCH(
  req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const rl = checkRateLimit(
    getRequestClientKey(req, `draft:${auth.user.id}`),
    120,
    60_000
  );
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "অতিরিক্ত অনুরোধ পাঠানো হয়েছে।" },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  const parsed = saveDraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "ড্রাফট তথ্য সঠিক নয়।" },
      { status: 400 }
    );
  }

  const { attemptId } = await context.params;
  const supabase = getSupabaseAdmin();

  const { data: attempt } = await supabase
    .from("exam_attempts")
    .select("id, user_id, status, expires_at, draft_revision")
    .eq("id", attemptId)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "অ্যাটাম্পট পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  if (attempt.user_id !== auth.user.id) {
    return NextResponse.json(
      { code: "FORBIDDEN", message: "অনুমতি নেই।" },
      { status: 403 }
    );
  }

  if (attempt.status !== "IN_PROGRESS") {
    return NextResponse.json(
      { code: "ATTEMPT_ALREADY_SUBMITTED", message: "পরীক্ষা ইতিমধ্যেই সাবমিট হয়েছে।" },
      { status: 409 }
    );
  }

  const now = Date.now();
  if (now > new Date(attempt.expires_at).getTime() + GRACE_WINDOW_MS) {
    return NextResponse.json(
      { code: "EXAM_WINDOW_CLOSED", message: "পরীক্ষার সময় শেষ হয়ে গেছে।" },
      { status: 410 }
    );
  }

  if (parsed.data.revision < attempt.draft_revision) {
    return NextResponse.json(
      {
        code: "DRAFT_REVISION_CONFLICT",
        message: "নতুনতর ড্রাফট সার্ভারে সংরক্ষিত আছে।",
        serverRevision: attempt.draft_revision,
      },
      { status: 409 }
    );
  }

  // Validate question IDs belong to this attempt's frozen snapshots
  const { data: snapshots } = await supabase
    .from("attempt_question_snapshots")
    .select("question_id")
    .eq("attempt_id", attemptId);

  const validQIds = new Set((snapshots ?? []).map((s) => s.question_id));
  const upsertRows = parsed.data.answers
    .filter((a) => validQIds.has(a.questionId))
    .map((a) => ({
      attempt_id: attemptId,
      question_id: a.questionId,
      selected_option: a.selectedOption,
      is_marked_for_review: a.markedForReview,
    }));

  if (upsertRows.length > 0) {
    const { error: upsertErr } = await supabase
      .from("attempt_answers")
      .upsert(upsertRows, { onConflict: "attempt_id,question_id" });

    if (upsertErr) {
      return NextResponse.json(
        { code: "INTERNAL_ERROR", message: "উত্তর সেভ করা যায়নি।" },
        { status: 500 }
      );
    }
  }

  const nextRevision = attempt.draft_revision + 1;
  await supabase
    .from("exam_attempts")
    .update({
      draft_revision: nextRevision,
      draft_updated_at: new Date().toISOString(),
    })
    .eq("id", attemptId);

  return NextResponse.json({
    ok: true,
    revision: nextRevision,
    savedAt: new Date().toISOString(),
  });
}
