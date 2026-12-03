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

  const { data: updated, error } = await supabase
    .from("exams")
    .update({ status: "CANCELLED" })
    .eq("id", examId)
    .select("*")
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "এক্সাম বাতিল করা যায়নি।" },
      { status: 404 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "CANCEL_EXAM",
    entityType: "exam",
    entityId: examId,
    metadata: { title: updated.title },
  });

  return NextResponse.json({ exam: updated });
}
