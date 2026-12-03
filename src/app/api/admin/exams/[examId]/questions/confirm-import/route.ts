import { NextResponse } from "next/server";
import { requireApiStaff } from "@/lib/auth/session";
import { verifyStaffExamAccess } from "@/lib/auth/exam-access";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { confirmImportSchema } from "@/lib/validation/schemas";

export async function POST(
  req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  const auth = await requireApiStaff();
  if (auth.error) return auth.error;

  const { examId } = await context.params;
  const access = await verifyStaffExamAccess(examId, auth.user);
  if (access.error) return access.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  const parsed = confirmImportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "ইমপোর্ট ডাটা সঠিক নয়।",
      },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const d = parsed.data;

  const { data: rpcRaw, error } = await supabase.rpc("confirm_excel_import", {
    p_exam_id: examId,
    p_uploaded_by: auth.user.id,
    p_filename: d.filename,
    p_total_rows: d.totalRows,
    p_valid_rows: d.validRows,
    p_error_rows: d.errorRows,
    p_questions: d.questions,
  });

  if (error || !rpcRaw) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "প্রশ্ন ইমপোর্ট সংরক্ষণ করা যায়নি।" },
      { status: 500 }
    );
  }

  const res = rpcRaw as { error?: string; status?: number; inserted?: number };
  if (res.error) {
    return NextResponse.json(
      {
        code: res.error,
        message:
          res.error === "EXAM_HAS_ATTEMPTS"
            ? "পরীক্ষায় ইতিমধ্যেই শিক্ষার্থী অংশ নিয়েছে, তাই প্রশ্ন পরিবর্তন করা যাবে না।"
            : "ইমপোর্ট করা যায়নি।",
      },
      { status: res.status ?? 400 }
    );
  }

  return NextResponse.json({ inserted: res.inserted ?? d.questions.length });
}
