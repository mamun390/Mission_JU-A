import { NextResponse } from "next/server";
import { hashPassword, requireApiAdmin } from "@/lib/auth/session";
import {
  decryptPasswordForAdmin,
  encryptPasswordForAdmin,
} from "@/lib/auth/password-vault";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import type { Database } from "@/lib/db/database.types";
import { writeAuditLog } from "@/lib/audit";
import { adminStudentUpdateSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ studentId: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const { studentId } = await context.params;
  const supabase = getSupabaseAdmin();

  const [{ data: student }, { data: enrollments }, { data: attempts }] =
    await Promise.all([
      supabase
        .from("users")
        .select(
          "id, student_code, name, phone, encrypted_password, college_name, hsc_batch, guardian_phone, address, role, is_blocked, created_at"
        )
        .eq("id", studentId)
        .maybeSingle(),
      supabase
        .from("package_enrollments")
        .select(
          "id, status, payment_note, approved_at, created_at, exam_packages(id, title, prep_focus, subjects, price_bdt)"
        )
        .eq("user_id", studentId)
        .order("created_at", { ascending: false }),
      supabase
        .from("exam_attempts")
        .select(
          "id, exam_id, attempt_type, status, started_at, submitted_at, final_score, total_marks, correct_count, wrong_count, skipped_count, exams(id, title, exam_mode, category)"
        )
        .eq("user_id", studentId)
        .order("created_at", { ascending: false }),
    ]);

  if (!student) {
    return NextResponse.json(
      { code: "EXAM_NOT_FOUND", message: "শিক্ষার্থী পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    student: {
      id: student.id,
      studentCode: student.student_code,
      name: student.name,
      phone: student.phone,
      plainPassword: decryptPasswordForAdmin(student.encrypted_password),
      collegeName: student.college_name,
      hscBatch: student.hsc_batch,
      guardianPhone: student.guardian_phone,
      address: student.address,
      role: student.role,
      isBlocked: student.is_blocked,
      createdAt: student.created_at,
    },
    enrollments: enrollments ?? [],
    attempts: attempts ?? [],
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ studentId: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const { studentId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "অবৈধ অনুরোধ।" },
      { status: 400 }
    );
  }

  const parsed = adminStudentUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।",
      },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updatePayload: Database["public"]["Tables"]["users"]["Update"] = {};

  if (d.name !== undefined) updatePayload.name = d.name;
  if (d.phone !== undefined) updatePayload.phone = d.phone;
  if (d.collegeName !== undefined) updatePayload.college_name = d.collegeName;
  if (d.hscBatch !== undefined) updatePayload.hsc_batch = d.hscBatch;
  if (d.guardianPhone !== undefined) updatePayload.guardian_phone = d.guardianPhone;
  if (d.address !== undefined) updatePayload.address = d.address;
  if (d.isBlocked !== undefined) updatePayload.is_blocked = d.isBlocked;

  if (d.newPassword) {
    updatePayload.password_hash = await hashPassword(d.newPassword);
    updatePayload.encrypted_password = encryptPasswordForAdmin(d.newPassword);
  }

  const supabase = getSupabaseAdmin();
  const { data: updated, error } = await supabase
    .from("users")
    .update(updatePayload)
    .eq("id", studentId)
    .select(
      "id, student_code, name, phone, encrypted_password, college_name, hsc_batch, guardian_phone, address, is_blocked"
    )
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: "শিক্ষার্থীর তথ্য আপডেট করা যায়নি।" },
      { status: 500 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.user.id,
    action: d.newPassword ? "ADMIN_UPDATE_STUDENT_PASSWORD" : "ADMIN_UPDATE_STUDENT",
    entityType: "user",
    entityId: studentId,
  });

  return NextResponse.json({
    student: {
      id: updated.id,
      studentCode: updated.student_code,
      name: updated.name,
      phone: updated.phone,
      plainPassword: decryptPasswordForAdmin(updated.encrypted_password),
      collegeName: updated.college_name,
      hscBatch: updated.hsc_batch,
      guardianPhone: updated.guardian_phone,
      address: updated.address,
      isBlocked: updated.is_blocked,
    },
  });
}
