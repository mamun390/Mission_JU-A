import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { writeAuditLog } from "@/lib/audit";
import { noticeSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("notices")
    .select("*")
    .order("created_at", { ascending: false });

  return NextResponse.json({ notices: data ?? [] });
}

export async function POST(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" }, { status: 400 });
  }

  const parsed = noticeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { data: created, error } = await supabase
    .from("notices")
    .insert({
      title: parsed.data.title,
      body: parsed.data.body,
      is_active: parsed.data.isActive,
      created_by: auth.user.id,
    })
    .select("*")
    .single();

  if (error || !created) {
    return NextResponse.json({ code: "INTERNAL_ERROR", message: "নোটিশ যোগ করা যায়নি।" }, { status: 500 });
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: "CREATE_NOTICE",
    entityType: "notice",
    entityId: created.id,
  });

  return NextResponse.json({ notice: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  let body: { id?: string; isActive?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" }, { status: 400 });
  }

  if (!body.id || typeof body.isActive !== "boolean") {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: "id এবং isActive প্রয়োজন।" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data: updated } = await supabase
    .from("notices")
    .update({ is_active: body.isActive })
    .eq("id", body.id)
    .select("*")
    .maybeSingle();

  return NextResponse.json({ notice: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: "id প্রয়োজন।" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  await supabase.from("notices").delete().eq("id", id);

  return NextResponse.json({ ok: true });
}
