import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("audit_logs")
    .select("id, action, entity_type, entity_id, metadata, created_at, users(name, role)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "অডিট লগ লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  return NextResponse.json({ logs: data ?? [] });
}
