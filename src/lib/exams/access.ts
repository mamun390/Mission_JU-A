import type { UserRole } from "@/lib/auth/session";

export function isStaffRole(role: UserRole | null | undefined): boolean {
  return role === "ADMIN" || role === "INSTRUCTOR";
}

/**
 * Whether an exam shows in a viewer's lists. A signed-in student sees package
 * exams only for packages they are approved in; free exams and exams outside any
 * package show to everyone. Guests (the public catalogue) and staff see all.
 */
export function examVisibleToViewer(
  exam: { package_id?: string | null; exam_mode?: string | null },
  viewer: { role: UserRole } | null,
  approvedPackageIds: ReadonlySet<string>
): boolean {
  if (!viewer || isStaffRole(viewer.role)) return true;
  if (!exam.package_id || exam.exam_mode === "FREE_GUEST") return true;
  return approvedPackageIds.has(exam.package_id);
}
