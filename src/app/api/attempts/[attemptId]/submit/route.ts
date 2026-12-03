import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { submitAttemptSchema } from "@/lib/validation/schemas";

export async function POST(
  req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const parsed = submitAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "সাবমিট তথ্য সঠিক নয়।" },
      { status: 400 }
    );
  }

  const { attemptId } = await context.params;
  const supabase = getSupabaseAdmin();

  const { data: rpcRaw, error } = await supabase.rpc("grade_and_submit_attempt", {
    p_attempt_id: attemptId,
    p_user_id: auth.user.id,
    p_answers: parsed.data.answers,
    p_idempotency_key: parsed.data.idempotencyKey ?? undefined,
    p_is_auto: parsed.data.isAuto,
  });

  if (error || !rpcRaw) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "পরীক্ষা সাবমিট করা যায়নি।" },
      { status: 500 }
    );
  }

  const result = rpcRaw as { error?: string; status?: number };
  if (result.error) {
    return NextResponse.json(
      { code: result.error, message: "পরীক্ষা সাবমিট করা যায়নি।" },
      { status: result.status ?? 400 }
    );
  }

  return NextResponse.json(rpcRaw);
}
