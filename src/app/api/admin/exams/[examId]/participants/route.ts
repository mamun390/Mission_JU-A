import { NextResponse } from "next/server";
import { requireApiStaff } from "@/lib/auth/session";
import { verifyStaffExamAccess } from "@/lib/auth/exam-access";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";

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
  const { data: attempts, error } = await supabase
    .from("exam_attempts")
    .select(
      "id, attempt_type, status, started_at, expires_at, submitted_at, final_score, total_marks, correct_count, wrong_count, skipped_count, users(id, name, phone)"
    )
    .eq("exam_id", examId)
    .order("final_score", { ascending: false, nullsFirst: false })
    .order("submitted_at", { ascending: true, nullsFirst: false });

  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "অংশগ্রহণকারী তালিকা লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  // Assign official ranks
  let rankCounter = 0;
  const participants = (attempts ?? []).map((a) => {
    const isOfficialFinal =
      a.attempt_type === "OFFICIAL_LIVE" &&
      (a.status === "SUBMITTED" || a.status === "AUTO_SUBMITTED");
    if (isOfficialFinal) {
      rankCounter += 1;
    }
    return {
      attemptId: a.id,
      rank: isOfficialFinal ? rankCounter : null,
      studentName: a.users?.name ?? "শিক্ষার্থী",
      studentPhone: a.users?.phone ?? "",
      attemptType: a.attempt_type,
      status: a.status,
      score: a.final_score,
      totalMarks: a.total_marks,
      correct: a.correct_count,
      wrong: a.wrong_count,
      skipped: a.skipped_count,
      startedAt: a.started_at,
      submittedAt: a.submitted_at,
    };
  });

  return NextResponse.json({
    exam: access.exam,
    participants,
  });
}
