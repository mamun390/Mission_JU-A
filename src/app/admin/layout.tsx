import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/db/supabase-admin";
import { AppShell } from "@/components/layout/AppShell";
import { AdminSubNav } from "@/components/admin/AdminSubNav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await getSessionUser();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (user.role !== "ADMIN" && user.role !== "INSTRUCTOR") {
    redirect("/dashboard");
  }

  let pendingCount = 0;
  if (user.role === "ADMIN") {
    const supabase = getSupabaseAdmin();
    const { count } = await supabase
      .from("package_enrollments")
      .select("id", { count: "exact", head: true })
      .eq("status", "PENDING");
    pendingCount = count ?? 0;
  }

  return (
    <AppShell user={user}>
      <AdminSubNav role={user.role} initialPendingCount={pendingCount} />
      {children}
    </AppShell>
  );
}
