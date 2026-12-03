import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim();

  const supabase = getSupabaseAdmin();
  let query = supabase
    .from("users")
    .select("id, name, phone, role, is_blocked, created_at")
    .eq("role", "STUDENT")
    .order("created_at", { ascending: false })
    .limit(100);

  if (q) {
    query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "শিক্ষার্থী তালিকা লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  return NextResponse.json({ students: data ?? [] });
}

export async function PATCH(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  let body: { userId?: string; isBlocked?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  if (!body.userId || typeof body.isBlocked !== "boolean") {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "userId এবং isBlocked প্রয়োজন।" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { data: updated, error } = await supabase
    .from("users")
    .update({ is_blocked: body.isBlocked })
    .eq("id", body.userId)
    .eq("role", "STUDENT")
    .select("id, name, phone, is_blocked")
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "শিক্ষার্থী পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: body.isBlocked ? "BLOCK_STUDENT" : "UNBLOCK_STUDENT",
    entityType: "user",
    entityId: updated.id,
    metadata: { name: updated.name },
  });

  return NextResponse.json({ student: updated });
}
