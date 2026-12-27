import { NextResponse } from "next/server";
import { requireApiStaff } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";
import { computeExamLifecycle, createExamSlug } from "@/lib/exam-lifecycle";
import { examCreateSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiStaff();
  if (auth.error) return auth.error;

  const supabase = getSupabaseAdmin();
  let query = supabase
    .from("exams")
    // Counted in the database; fetching question/attempt rows instead is capped at 1000 rows.
    .select("*, exam_packages(id, title), questions(count), exam_attempts(count)")
    .order("created_at", { ascending: false });

  if (auth.user.role === "INSTRUCTOR") {
    query = query.eq("created_by", auth.user.id);
  }

  const [{ data: exams, error }, { count: studentCount }, { count: attemptCount }] =
    await Promise.all([
      query,
      supabase
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "STUDENT"),
      supabase
        .from("exam_attempts")
        .select("id", { count: "exact", head: true }),
    ]);

  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "এক্সাম তালিকা লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  const now = new Date();
  const list = (exams ?? []).map(({ questions, exam_attempts, ...exam }) => ({
    ...exam,
    questionCount: questions[0]?.count ?? 0,
    attemptCount: exam_attempts[0]?.count ?? 0,
    lifecycle: computeExamLifecycle(exam, now),
  }));

  return NextResponse.json({
    exams: list,
    summary: {
      totalExams: list.length,
      publishedExams: list.filter((e) => e.status === "PUBLISHED").length,
      liveOrUpcoming: list.filter(
        (e) => e.lifecycle === "LIVE" || e.lifecycle === "UPCOMING"
      ).length,
      totalStudents: studentCount ?? 0,
      totalAttempts: attemptCount ?? 0,
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireApiStaff();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  const parsed = examCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।",
      },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const supabase = getSupabaseAdmin();

  const { data: created, error } = await supabase
    .from("exams")
    .insert({
      title: d.title,
      slug: createExamSlug(d.title),
      description: d.description ?? null,
      instructions: d.instructions ?? null,
      syllabus: d.syllabus ?? null,
      category: d.category ?? null,
      exam_mode: d.examMode,
      package_id: d.examMode === "FREE_GUEST" ? null : (d.packageId ?? null),
      live_start_at: d.liveStartAt,
      live_end_at: d.liveEndAt,
      duration_minutes: d.durationMinutes,
      marks_per_question: d.marksPerQuestion,
      negative_marking_enabled: d.negativeMarkingEnabled,
      negative_mark_value: d.negativeMarkValue,
      shuffle_questions: d.shuffleQuestions,
      shuffle_options: d.shuffleOptions,
      result_policy: d.resultPolicy,
      result_release_at:
        d.resultPolicy === "CUSTOM_TIME" ? d.resultReleaseAt ?? null : null,
      status: "DRAFT",
      created_by: auth.user.id,
    })
    .select("*")
    .single();

  if (error || !created) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "এক্সাম তৈরি করা যায়নি।" },
      { status: 500 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "CREATE_EXAM",
    entityType: "exam",
    entityId: created.id,
    metadata: { title: created.title },
  });

  return NextResponse.json({ exam: created }, { status: 201 });
}
