import "server-only";
import { NextResponse } from "next/server";
import type { SessionUser } from "./session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";

export async function verifyStaffExamAccess(examId: string, user: SessionUser) {
  const supabase = getSupabaseAdmin();
  const { data: exam, error } = await supabase
    .from("exams")
    .select("*")
    .eq("id", examId)
    .maybeSingle();

  if (error || !exam) {
    return {
      error: NextResponse.json(
        { code: "EXAM_NOT_FOUND", message: "এক্সামটি পাওয়া যায়নি।" },
        { status: 404 }
      ),
    };
  }

  if (user.role === "INSTRUCTOR" && exam.created_by !== user.id) {
    return {
      error: NextResponse.json(
        { code: "FORBIDDEN", message: "এই এক্সামে আপনার প্রবেশাধিকার নেই।" },
        { status: 403 }
      ),
    };
  }

  return { exam };
}
