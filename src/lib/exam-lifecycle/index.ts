import type { Database } from "@/lib/db/database.types";

export type ExamRow = Database["public"]["Tables"]["exams"]["Row"];
export type ExamMode = Database["public"]["Enums"]["exam_mode"];

export type ComputedExamLifecycle =
  | "DRAFT"
  | "CANCELLED"
  | "FREE_OPEN"
  | "SELF_TEST_OPEN"
  | "UPCOMING"
  | "LIVE"
  | "RESULT_PENDING"
  | "RESULT_PUBLISHED";

/**
 * Computes the authoritative server-side exam lifecycle state.
 */
export function computeExamLifecycle(
  exam: Pick<
    ExamRow,
    "status" | "exam_mode" | "live_start_at" | "live_end_at" | "result_policy" | "result_release_at"
  >,
  now: Date = new Date()
): ComputedExamLifecycle {
  if (exam.status === "DRAFT") return "DRAFT";
  if (exam.status === "CANCELLED") return "CANCELLED";

  if (exam.exam_mode === "FREE_GUEST") return "FREE_OPEN";
  if (exam.exam_mode === "SELF_TEST") return "SELF_TEST_OPEN";

  if (!exam.live_start_at || !exam.live_end_at) return "DRAFT";

  const nowMs = now.getTime();
  const startMs = new Date(exam.live_start_at).getTime();
  const endMs = new Date(exam.live_end_at).getTime();

  if (nowMs < startMs) return "UPCOMING";
  if (nowMs <= endMs) return "LIVE";

  return isResultReleased(exam, now) ? "RESULT_PUBLISHED" : "RESULT_PENDING";
}

export function isResultReleased(
  exam: Pick<
    ExamRow,
    "status" | "exam_mode" | "live_end_at" | "result_policy" | "result_release_at"
  >,
  now: Date = new Date()
): boolean {
  if (exam.status !== "PUBLISHED") return false;
  if (exam.exam_mode === "FREE_GUEST" || exam.exam_mode === "SELF_TEST") {
    return true;
  }
  if (!exam.live_end_at) return false;

  const nowMs = now.getTime();
  const endMs = new Date(exam.live_end_at).getTime();
  if (nowMs <= endMs) return false;

  if (exam.result_policy === "IMMEDIATE_AFTER_END") {
    return true;
  }
  if (!exam.result_release_at) return false;
  return nowMs >= new Date(exam.result_release_at).getTime();
}

export function canTakePractice(
  exam: Pick<ExamRow, "status" | "exam_mode" | "live_end_at">,
  now: Date = new Date()
): boolean {
  if (exam.status !== "PUBLISHED") return false;
  if (exam.exam_mode === "SELF_TEST" || exam.exam_mode === "FREE_GUEST") {
    return true;
  }
  if (!exam.live_end_at) return false;
  return now.getTime() > new Date(exam.live_end_at).getTime();
}

export function lifecycleLabelBn(state: ComputedExamLifecycle): string {
  switch (state) {
    case "DRAFT":
      return "খসড়া (Draft)";
    case "CANCELLED":
      return "বাতিল";
    case "FREE_OPEN":
      return "ফ্রি এক্সাম (লগইন ছাড়াই)";
    case "SELF_TEST_OPEN":
      return "সেল্ফ টেস্ট (যেকোনো সময়)";
    case "UPCOMING":
      return "আসন্ন লাইভ";
    case "LIVE":
      return "লাইভ চলছে";
    case "RESULT_PENDING":
      return "শেষ • প্র্যাকটিস উন্মুক্ত";
    case "RESULT_PUBLISHED":
      return "রি-এক্সাম / প্র্যাকটিস উন্মুক্ত";
  }
}

export function examModeLabelBn(mode: ExamMode): string {
  switch (mode) {
    case "SCHEDULED_LIVE":
      return "নির্ধারিত লাইভ এক্সাম";
    case "SELF_TEST":
      return "সেল্ফ টেস্ট (যেকোনো সময়)";
    case "FREE_GUEST":
      return "ফ্রি এক্সাম (লগইন ছাড়া)";
  }
}

export function buildWhatsAppPaymentUrl(
  rawWhatsappNumber: string,
  params: {
    studentCode: string;
    studentName: string;
    phone: string;
    packageTitle: string;
    priceBdt?: number;
  }
): string | null {
  const digits = rawWhatsappNumber.replace(/[^\d]/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("01") ? `88${digits}` : digits;

  const text = [
    `আসসালামু আলাইকুম, আমি Mission JU-A Unit তে পেমেন্ট ও প্যাকেজ অ্যাপ্রুভাল নিতে চাই।`,
    `Student ID: ${params.studentCode}`,
    `নাম: ${params.studentName}`,
    `মোবাইল: ${params.phone}`,
    `প্যাকেজ: ${params.packageTitle}${
      typeof params.priceBdt === "number" ? ` (৳${params.priceBdt})` : ""
    }`,
  ].join("\n");

  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export function formatDhakaDateTime(iso: string | Date | null | undefined): string {
  if (!iso) return "সময় নির্ধারিত হয়নি";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function formatDhakaDateOnly(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}

export function formatDhakaTimeOnly(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function toDhakaInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const dhaka = new Date(d.getTime() + 6 * 60 * 60 * 1000);
  return dhaka.toISOString().slice(0, 16);
}

export function dhakaInputToIso(value: string): string {
  if (!value) return "";
  if (value.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(value)) {
    return new Date(value).toISOString();
  }
  return new Date(`${value}:00+06:00`).toISOString();
}

export function createExamSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^\w\u0980-\u09FF\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || "ju-a-exam"}-${suffix}`;
}
