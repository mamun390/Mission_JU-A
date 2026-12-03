import type { Database } from "@/lib/db/database.types";

export type ExamRow = Database["public"]["Tables"]["exams"]["Row"];

export type ComputedExamLifecycle =
  | "DRAFT"
  | "CANCELLED"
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
    "status" | "live_start_at" | "live_end_at" | "result_policy" | "result_release_at"
  >,
  now: Date = new Date()
): ComputedExamLifecycle {
  if (exam.status === "DRAFT") return "DRAFT";
  if (exam.status === "CANCELLED") return "CANCELLED";

  const nowMs = now.getTime();
  const startMs = new Date(exam.live_start_at).getTime();
  const endMs = new Date(exam.live_end_at).getTime();

  if (nowMs < startMs) return "UPCOMING";
  if (nowMs <= endMs) return "LIVE";

  return isResultReleased(exam, now) ? "RESULT_PUBLISHED" : "RESULT_PENDING";
}

export function isResultReleased(
  exam: Pick<ExamRow, "status" | "live_end_at" | "result_policy" | "result_release_at">,
  now: Date = new Date()
): boolean {
  if (exam.status !== "PUBLISHED") return false;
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
  exam: Pick<ExamRow, "status" | "live_end_at">,
  now: Date = new Date()
): boolean {
  if (exam.status !== "PUBLISHED") return false;
  return now.getTime() > new Date(exam.live_end_at).getTime();
}

export function lifecycleLabelBn(state: ComputedExamLifecycle): string {
  switch (state) {
    case "DRAFT":
      return "খসড়া (Draft)";
    case "CANCELLED":
      return "বাতিল";
    case "UPCOMING":
      return "আসন্ন";
    case "LIVE":
      return "লাইভ চলছে";
    case "RESULT_PENDING":
      return "শেষ • রেজাল্ট অপেক্ষমাণ";
    case "RESULT_PUBLISHED":
      return "প্র্যাকটিস / রেজাল্ট প্রকাশিত";
  }
}

export function formatDhakaDateTime(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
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

/**
 * Formats an ISO UTC timestamp into `YYYY-MM-DDTHH:mm` in Asia/Dhaka (+06:00) for `<input type="datetime-local">`.
 */
export function toDhakaInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  // Asia/Dhaka is UTC+06:00 with no DST
  const dhaka = new Date(d.getTime() + 6 * 60 * 60 * 1000);
  return dhaka.toISOString().slice(0, 16);
}

/**
 * Parses a `YYYY-MM-DDTHH:mm` Asia/Dhaka string to UTC ISO string.
 */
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
