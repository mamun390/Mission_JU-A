import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import {
  canTakePractice,
  computeExamLifecycle,
  isResultReleased,
} from "@/lib/exam-lifecycle";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = getSupabaseAdmin();
  const now = new Date();

  const [{ data: exams, error }, { data: notices }] = await Promise.all([
    supabase
      .from("exams")
      .select(
        "id, title, slug, description, category, exam_mode, package_id, live_start_at, live_end_at, duration_minutes, marks_per_question, negative_marking_enabled, negative_mark_value, result_policy, result_release_at, status, published_at, exam_packages(id, title), questions(count)"
      )
      .in("status", ["PUBLISHED", "CANCELLED"])
      .order("live_start_at", { ascending: false }),
    supabase
      .from("notices")
      .select("id, title, body, created_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);

  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "এক্সাম তালিকা লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  // questions(count) is counted in the database; fetching question rows instead is capped at 1000 rows.
  const enriched = (exams ?? []).map(({ questions, ...exam }) => {
    const qCount = questions[0]?.count ?? 0;
    const lifecycle = computeExamLifecycle(exam, now);
    return {
      ...exam,
      packageTitle: exam.exam_packages?.title ?? null,
      questionCount: qCount,
      totalMarks: Number((qCount * exam.marks_per_question).toFixed(3)),
      lifecycle,
      practiceAvailable: canTakePractice(exam, now),
      resultReleased: isResultReleased(exam, now),
    };
  });

  return NextResponse.json({
    serverNow: now.toISOString(),
    notice: notices?.[0] ?? null,
    exams: enriched,
  });
}
