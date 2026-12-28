import type { UserRole } from "@/lib/auth/session";

export function isStaffRole(role: UserRole | null | undefined): boolean {
  return role === "ADMIN" || role === "INSTRUCTOR";
}

/** Which packages' exams a student may take, from their approved enrollments. */
export interface PackageAccess {
  /** Packages the student is approved in directly. */
  approvedIds: ReadonlySet<string>;
  /** Approved packages that include every other package (the Combine package). */
  allAccessIds: ReadonlySet<string>;
}

export const NO_PACKAGE_ACCESS: PackageAccess = {
  approvedIds: new Set(),
  allAccessIds: new Set(),
};

/** Builds access from a student's enrollments; only APPROVED ones count. */
export function buildPackageAccess(
  enrollments: ReadonlyArray<{
    package_id: string;
    status?: string | null;
    exam_packages?: { includes_all_packages?: boolean | null } | null;
  }>
): PackageAccess {
  const approved = enrollments.filter((e) => (e.status ?? "APPROVED") === "APPROVED");
  return {
    approvedIds: new Set(approved.map((e) => e.package_id)),
    allAccessIds: new Set(
      approved.filter((e) => e.exam_packages?.includes_all_packages).map((e) => e.package_id)
    ),
  };
}

/** Whether the student may take this package's exams, directly or through the Combine package. */
export function canAccessPackage(access: PackageAccess, packageId: string): boolean {
  return access.allAccessIds.size > 0 || access.approvedIds.has(packageId);
}

/**
 * Whether an exam shows in a viewer's lists. A signed-in student sees package
 * exams only for packages they can access; free exams and exams outside any
 * package show to everyone. Guests (the public catalogue) and staff see all.
 */
export function examVisibleToViewer(
  exam: { package_id?: string | null; exam_mode?: string | null },
  viewer: { role: UserRole } | null,
  access: PackageAccess
): boolean {
  if (!viewer || isStaffRole(viewer.role)) return true;
  if (!exam.package_id || exam.exam_mode === "FREE_GUEST") return true;
  return canAccessPackage(access, exam.package_id);
}
