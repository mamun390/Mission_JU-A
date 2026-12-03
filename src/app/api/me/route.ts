import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user } = await getSessionUser();
  const supabase = getSupabaseAdmin();
  const { count } = await supabase
    .from("users")
    .select("id", { count: "exact", head: true })
    .eq("role", "ADMIN");

  return NextResponse.json({
    user: user
      ? {
          id: user.id,
          studentCode: user.studentCode,
          name: user.name,
          phone: user.phone,
          role: user.role,
        }
      : null,
    needsInitialAdmin: (count ?? 0) === 0,
  });
}
