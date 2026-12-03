import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { checkRateLimit, getRequestClientKey } from "@/lib/rate-limit";

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  const rl = checkRateLimit(getRequestClientKey(req, "free-start"), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      { status: 429 }
    );
  }

  let guestName: string | null = null;
  try {
    const body = (await req.json()) as { guestName?: string };
    if (body.guestName && typeof body.guestName === "string") {
      guestName = body.guestName.trim().slice(0, 120) || null;
    }
  } catch {
    guestName = null;
  }

  const { examId } = await context.params;
  const supabase = getSupabaseAdmin();

  const { data: exam } = await supabase
    .from("exams")
    .select("*")
    .eq("id", examId)
    .maybeSingle();

  if (!exam || exam.status !== "PUBLISHED" || exam.exam_mode !== "FREE_GUEST") {
    return NextResponse.json(
      {
        code: "EXAM_NOT_FOUND",
        message: "এই ফ্রি এক্সামটি পাওয়া যায়নি বা লগইন ছাড়া উন্মুক্ত নয়।",
      },
      { status: 404 }
    );
  }

  const { data: questions } = await supabase
    .from("questions")
    .select("*")
    .eq("exam_id", exam.id)
    .order("sort_order", { ascending: true });

  if (!questions || questions.length === 0) {
    return NextResponse.json(
      { code: "NO_QUESTIONS", message: "এই এক্সামে এখনো প্রশ্ন যোগ করা হয়নি।" },
      { status: 400 }
    );
  }

  const orderedQuestions = exam.shuffle_questions
    ? shuffleArray(questions)
    : questions;

  const snapshotPayload = orderedQuestions.map((q, idx) => {
    const keys: Array<"A" | "B" | "C" | "D"> = exam.shuffle_options
      ? shuffleArray(["A", "B", "C", "D"] as const)
      : ["A", "B", "C", "D"];

    const origText: Record<"A" | "B" | "C" | "D", string> = {
      A: q.option_a,
      B: q.option_b,
      C: q.option_c,
      D: q.option_d,
    };

    const displayKeys: Array<"A" | "B" | "C" | "D"> = ["A", "B", "C", "D"];
    const options = displayKeys.map((dispKey, i) => ({
      key: dispKey,
      text: origText[keys[i]],
    }));

    const origCorrectIdx = keys.indexOf(q.correct_option as "A" | "B" | "C" | "D");
    const mappedCorrect = displayKeys[origCorrectIdx >= 0 ? origCorrectIdx : 0];

    return {
      questionId: q.id,
      displayOrder: idx + 1,
      questionText: q.question_text,
      options,
      correctOption: mappedCorrect,
      explanation: q.explanation,
      tag: q.tag,
      imageUrl: q.image_url,
    };
  });

  const now = new Date();
  const expiresAt = new Date(now.getTime() + exam.duration_minutes * 60 * 1000);
  const totalMarks = Number(
    (snapshotPayload.length * exam.marks_per_question).toFixed(2)
  );

  const { data: created, error } = await supabase
    .from("guest_exam_attempts")
    .insert({
      exam_id: exam.id,
      guest_name: guestName,
      status: "IN_PROGRESS",
      started_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      total_marks: totalMarks,
      snapshot_payload: snapshotPayload,
    })
    .select("id")
    .single();

  if (error || !created) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "ফ্রি এক্সাম শুরু করা যায়নি।" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    guestAttemptId: created.id,
    examId: exam.id,
  });
}
