import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";

export async function POST(
  _req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const { examId } = await context.params;
  const supabase = getSupabaseAdmin();

  const { data: exam } = await supabase
    .from("exams")
    .select("id, title, status")
    .eq("id", examId)
    .maybeSingle();

  if (!exam) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "এক্সামটি পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  const { count: qCount } = await supabase
    .from("questions")
    .select("id", { count: "exact", head: true })
    .eq("exam_id", examId);

  if ((qCount ?? 0) === 0) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "কমপক্ষে ১টি প্রশ্ন যোগ না করে প্রকাশ করা যাবে না।" },
      { status: 400 }
    );
  }

  const { data: updated, error } = await supabase
    .from("exams")
    .update({
      status: "PUBLISHED",
      published_at: new Date().toISOString(),
    })
    .eq("id", examId)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "এক্সাম প্রকাশ করা যায়নি।" },
      { status: 500 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "PUBLISH_EXAM",
    entityType: "exam",
    entityId: examId,
    metadata: { title: exam.title, questionCount: qCount ?? 0 },
  });

  return NextResponse.json({ exam: updated });
}
