import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { checkRateLimit, getRequestClientKey } from "@/lib/rate-limit";
import { startAttemptSchema } from "@/lib/validation/schemas";

export async function POST(
  req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const rl = checkRateLimit(
    getRequestClientKey(req, `start:${auth.user.id}`),
    20,
    60_000
  );
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।" },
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

  const parsed = startAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অ্যাটাম্পট মোড সঠিক নয়।" },
      { status: 400 }
    );
  }

  const { examId } = await context.params;
  const supabase = getSupabaseAdmin();

  const { data: rpcRaw, error: rpcError } = await supabase.rpc(
    "start_or_resume_attempt",
    {
      p_exam_id: examId,
      p_user_id: auth.user.id,
      p_mode: parsed.data.mode,
    }
  );

  if (rpcError || !rpcRaw) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "এক্সাম শুরু করা যায়নি।" },
      { status: 500 }
    );
  }

  const rpcResult = rpcRaw as {
    error?: string;
    status?: number;
    attemptId?: string;
    resumed?: boolean;
  };

  if (rpcResult.error || !rpcResult.attemptId) {
    const code = rpcResult.error ?? "INTERNAL_ERROR";
    const status = rpcResult.status ?? 400;
    const messageMap: Record<string, string> = {
      UNAUTHENTICATED: "অনুগ্রহ করে লগইন করুন।",
      ACCOUNT_BLOCKED: "আপনার অ্যাকাউন্ট ব্লক করা হয়েছে।",
      PACKAGE_APPROVAL_REQUIRED:
        "এই এক্সামটি দিতে সংশ্লিষ্ট প্যাকেজে এনরোল ও অ্যাডমিন অনুমোদন প্রয়োজন।",
      EXAM_NOT_FOUND: "এক্সামটি পাওয়া যায়নি বা প্রকাশিত নয়।",
      EXAM_NOT_STARTED: "লাইভ এক্সাম এখনো শুরু হয়নি।",
      EXAM_WINDOW_CLOSED: "লাইভ এক্সামের সময় শেষ হয়ে গেছে।",
      PRACTICE_NOT_OPEN_YET: "লাইভ সময় শেষ হওয়ার পর প্র্যাকটিস চালু হবে।",
      OFFICIAL_ATTEMPT_ALREADY_USED: "আপনি ইতিমধ্যেই এই এক্সামের অফিশিয়াল লাইভ পরীক্ষা দিয়েছেন।",
      NO_QUESTIONS: "এই এক্সামে এখনো কোনো প্রশ্ন যোগ করা হয়নি।",
    };
    return NextResponse.json(
      {
        code,
        message: messageMap[code] ?? "এক্সাম শুরু করা যায়নি।",
        attemptId: rpcResult.attemptId,
      },
      { status }
    );
  }

  // Fetch attempt + safe snapshots (NO correct_option_snapshot or explanation_snapshot)
  const [{ data: attempt }, { data: snapshots }, { data: answers }] =
    await Promise.all([
      supabase
        .from("exam_attempts")
        .select("id, exam_id, attempt_type, status, started_at, expires_at, total_marks, draft_revision")
        .eq("id", rpcResult.attemptId)
        .single(),
      supabase
        .from("attempt_question_snapshots")
        .select("question_id, display_order, question_text_snapshot, options_snapshot, tag_snapshot, image_url_snapshot")
        .eq("attempt_id", rpcResult.attemptId)
        .order("display_order", { ascending: true }),
      supabase
        .from("attempt_answers")
        .select("question_id, selected_option, is_marked_for_review")
        .eq("attempt_id", rpcResult.attemptId),
    ]);

  if (!attempt) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "অ্যাটাম্পট লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    attemptId: attempt.id,
    examId: attempt.exam_id,
    mode: attempt.attempt_type,
    startedAt: attempt.started_at,
    expiresAt: attempt.expires_at,
    serverNow: new Date().toISOString(),
    draftRevision: attempt.draft_revision,
    resumed: Boolean(rpcResult.resumed),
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
