import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = getSupabaseAdmin();

  const [{ data: packages, error }, { data: setting }, { data: exams }] =
    await Promise.all([
      supabase
        .from("exam_packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
      supabase
        .from("site_settings")
        .select("value")
        .eq("key", "whatsapp_number")
        .maybeSingle(),
      supabase
        .from("exams")
        .select("package_id")
        .eq("status", "PUBLISHED")
        .not("package_id", "is", null),
    ]);

  if (error) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "প্যাকেজ তালিকা লোড করা যায়নি।" },
      { status: 500 }
    );
  }

  const publishedCountMap = new Map<string, number>();
  for (const e of exams ?? []) {
    if (e.package_id) {
      publishedCountMap.set(
        e.package_id,
        (publishedCountMap.get(e.package_id) ?? 0) + 1
      );
    }
  }

  return NextResponse.json({
    whatsappNumber: setting?.value ?? "",
    packages: (packages ?? []).map((p) => ({
      ...p,
      // The Combine package holds every package's exams.
      publishedExamCount: p.includes_all_packages
        ? (exams ?? []).length
        : (publishedCountMap.get(p.id) ?? 0),
    })),
  });
}
