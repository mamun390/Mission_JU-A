import { NextResponse } from "next/server";
import { requireApiStaff } from "@/lib/auth/session";
import { verifyStaffExamAccess } from "@/lib/auth/exam-access";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";
import { questionSchema } from "@/lib/validation/schemas";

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
  const [{ data: questions, error }, { count: attemptCount }, { data: imports }] =
    await Promise.all([
      supabase
        .from("questions")
        .select("*")
        .eq("exam_id", examId)
        .order("sort_order", { ascending: true }),
      supabase
        .from("exam_attempts")
        .select("id", { count: "exact", head: true })
        .eq("exam_id", examId),
      supabase
        .from("exam_imports")
        .select("id, original_filename, total_rows, valid_rows, error_rows, created_at")
        .eq("exam_id", examId)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "প্রশ্ন লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    exam: access.exam,
    locked: (attemptCount ?? 0) > 0,
    questions: questions ?? [],
    imports: imports ?? [],
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  const auth = await requireApiStaff();
  if (auth.error) return auth.error;

  const { examId } = await context.params;
  const access = await verifyStaffExamAccess(examId, auth.user);
  if (access.error) return access.error;

  const supabase = getSupabaseAdmin();
  const { count: attemptCount } = await supabase
    .from("exam_attempts")
    .select("id", { count: "exact", head: true })
    .eq("exam_id", examId);

  if ((attemptCount ?? 0) > 0) {
    return NextResponse.json(
      {
        code: "FORBIDDEN",
        message: "এই এক্সামে ইতিমধ্যেই শিক্ষার্থী অংশ নিয়েছে, তাই প্রশ্ন যোগ করা যাবে না।",
      },
      { status: 409 }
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

  const parsed = questionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "প্রশ্নের তথ্য সঠিক নয়।",
      },
      { status: 400 }
    );
  }

  const { data: maxRow } = await supabase
    .from("questions")
    .select("sort_order")
    .eq("exam_id", examId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextOrder = (maxRow?.sort_order ?? 0) + 1;
  const d = parsed.data;

  const { data: created, error } = await supabase
    .from("questions")
    .insert({
      exam_id: examId,
      question_text: d.questionText,
      option_a: d.optionA,
      option_b: d.optionB,
      option_c: d.optionC,
      option_d: d.optionD,
      correct_option: d.correctOption,
      explanation: d.explanation ?? null,
      tag: d.tag ?? null,
      image_url: d.imageUrl ?? null,
      sort_order: nextOrder,
    })
    .select("*")
    .single();

  if (error || !created) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "প্রশ্ন যোগ করা যায়নি।" },
      { status: 500 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "CREATE_QUESTION",
    entityType: "question",
    entityId: created.id,
    metadata: { examId, sortOrder: nextOrder },
  });

  return NextResponse.json({ question: created }, { status: 201 });
}
