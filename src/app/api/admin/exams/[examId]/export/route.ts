import { NextResponse } from "next/server";
import { requireApiStaff } from "@/lib/auth/session";
import { verifyStaffExamAccess } from "@/lib/auth/exam-access";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { generateResultsExportBuffer } from "@/lib/excel-import";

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
  const { data: attempts } = await supabase
    .from("exam_attempts")
    .select(
      "attempt_type, status, final_score, total_marks, correct_count, wrong_count, skipped_count, submitted_at, users(name, phone)"
    )
    .eq("exam_id", examId)
    .order("final_score", { ascending: false, nullsFirst: false })
    .order("submitted_at", { ascending: true, nullsFirst: false });

  let rank = 0;
  const rows = (attempts ?? []).map((a) => {
    const isOfficial =
      a.attempt_type === "OFFICIAL_LIVE" &&
      (a.status === "SUBMITTED" || a.status === "AUTO_SUBMITTED");
    if (isOfficial) rank += 1;
    return {
      rank: isOfficial ? rank : null,
      name: a.users?.name ?? "শিক্ষার্থী",
      phone: a.users?.phone ?? "",
      attemptType: a.attempt_type,
      status: a.status,
      score: a.final_score,
      totalMarks: a.total_marks,
      correct: a.correct_count,
      wrong: a.wrong_count,
      skipped: a.skipped_count,
      submittedAt: a.submitted_at,
    };
  });

  const buffer = await generateResultsExportBuffer(access.exam.title, rows);

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Mission_JU-A_Unit_Results_${examId.slice(0, 8)}.xlsx"`,
    },
  });
}
