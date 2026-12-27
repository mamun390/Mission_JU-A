"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageCircle,
  Shield,
  User,
} from "lucide-react";
import { DiscountPromoCard } from "@/components/layout/DiscountPromoCard";

export interface ShellUser {
  id: string;
  studentCode?: string;
  name: string;
  phone: string;
  role: "STUDENT" | "INSTRUCTOR" | "ADMIN";
}

export function AppShell({
  user,
  children,
}: {
  user: ShellUser | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const isStaff = user?.role === "ADMIN" || user?.role === "INSTRUCTOR";

  const navLinkClass = (href: string) => {
    const active =
      href === "/" ? pathname === "/" : pathname.startsWith(href);
    return `rounded-lg px-3 py-2 text-sm font-medium transition ${
      active
        ? "bg-[#F5EBE6] text-[#7C2D1D] font-semibold"
        : "text-[#5C4D47] hover:bg-[#F5EBE6]/70 hover:text-[#7C2D1D]"
    }`;
  };

  const mobileTabClass = (href: string) => {
    const active =
      href === "/" ? pathname === "/" : pathname.startsWith(href);
    return `flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${
      active ? "text-[#9E3E28] font-semibold" : "text-[#5C4D47]"
    }`;
  };

  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      <div className="sticky top-0 z-30">
        <header className="border-b border-[#E6DDD4] bg-[#FFFDF9]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
            <Link href="/" className="flex items-center gap-3">
              <img
                src="/images/site-logo.png"
                alt="Mission JU-A Unit"
                className="h-12 w-12 shrink-0 object-contain drop-shadow-sm sm:h-14 sm:w-14"
              />
              <div className="leading-tight">
                <span className="block text-lg font-extrabold text-[#7C2D1D] sm:text-xl">
                  Mission JU-A Unit
                </span>
                <span className="hidden text-[11px] font-medium text-[#5C4D47] sm:block">
                  JU A Unit Admission Preparation
                </span>
              </div>
            </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link href="/" className={navLinkClass("/")}>
              হোম
            </Link>
            <Link href="/packages" className={navLinkClass("/packages")}>
              প্যাকেজসমূহ
            </Link>
            <Link href="/exams" className={navLinkClass("/exams")}>
              এক্সামসমূহ
            </Link>
            <Link href="/my-results" className={navLinkClass("/my-results")}>
              আমার রেজাল্ট
            </Link>
            {user && (
              <Link href="/dashboard" className={navLinkClass("/dashboard")}>
                ড্যাশবোর্ড
              </Link>
            )}
            {isStaff && (
              <Link href="/admin" className={navLinkClass("/admin")}>
                অ্যাডমিন প্যানেল
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link
                  href="/profile"
                  className="hidden items-center gap-1.5 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-1.5 text-sm font-medium text-[#7C2D1D] hover:bg-[#F5EBE6] sm:inline-flex"
                >
                  <User className="h-4 w-4" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                </Link>
                {isStaff && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1 rounded-xl bg-[#9E3E28] px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#7C2D1D] md:hidden"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    অ্যাডমিন
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6DDD4] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#5C4D47] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">লগআউট</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DDD4] bg-[#FFFDF9] px-3 py-2 text-sm font-semibold text-[#7C2D1D] hover:bg-[#F5EBE6]"
                >
                  <LogIn className="h-4 w-4" />
                  লগইন
                </Link>
                <Link
                  href="/register"
                  className="hidden rounded-xl bg-[#9E3E28] px-3.5 py-2 text-sm font-semibold text-[#FAF7F2] hover:bg-[#7C2D1D] sm:inline-flex"
                >
                  রেজিস্ট্রেশন
                </Link>
              </div>
            )}
          </div>
        </div>
        </header>

        <div className="border-b border-[#E6DDD4]/80 bg-[#FAF7F2]/92 px-3 py-2 backdrop-blur-md sm:px-4">
          <div className="mx-auto max-w-6xl">
            <DiscountPromoCard pinned />
          </div>
        </div>
      </div>

      <main className="flex-1">{children}</main>

      <footer className="mt-16 border-t border-[#E6DDD4] bg-[#5C1F14] text-[#F5EBE6]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 py-8 text-center md:flex-row md:text-left">
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <img
              src="/images/site-logo.png"
              alt="Mission JU-A Unit"
              className="h-20 w-20 shrink-0 rounded-2xl bg-[#FAF7F2] object-contain p-1 shadow-md"
            />
            <div>
              <p className="text-lg font-extrabold text-[#FAF7F2]">Mission JU-A Unit</p>
              <p className="mt-0.5 text-xs text-[#F5EBE6]/85">
                জাহাঙ্গীরনগর বিশ্ববিদ্যালয় A ইউনিট ভর্তি প্রস্তুতি • অনলাইন MCQ পরীক্ষা প্ল্যাটফর্ম
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs sm:justify-start">
                <Link href="/packages" className="hover:underline">
                  প্যাকেজসমূহ
                </Link>
                <Link href="/exams" className="hover:underline">
                  এক্সামসমূহ
                </Link>
                <Link href="/my-results" className="hover:underline">
                  আমার রেজাল্ট
                </Link>
                <Link href="/login" className="hover:underline">
                  লগইন
                </Link>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[#FAF7F2]/20 bg-[#FAF7F2]/10 p-3 backdrop-blur-sm">
            <div className="rounded-xl bg-white p-1.5 shadow-sm">
              <img
                src="/images/whatsapp-qr.svg"
                alt="WhatsApp QR Code"
                className="h-20 w-20 object-contain"
              />
            </div>
            <div className="text-left">
              <span className="inline-flex items-center gap-1 rounded-full bg-green-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                <MessageCircle className="h-3 w-3" />
                WhatsApp QR
              </span>
              <p className="mt-1.5 text-xs font-bold text-[#FAF7F2]">
                সরাসরি চ্যাট করতে স্ক্যান করুন
              </p>
              <p className="mt-0.5 text-[11px] text-[#F5EBE6]/80">
                ক্যামেরা দিয়ে স্ক্যান করলেই WhatsApp ইনবক্স খুলবে
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-[#E6DDD4] bg-[#FFFDF9]/95 backdrop-blur-md md:hidden">
        <Link href="/" className={mobileTabClass("/")}>
          <Home className="h-5 w-5" />
          <span>হোম</span>
        </Link>
        <Link href="/exams" className={mobileTabClass("/exams")}>
          <BookOpen className="h-5 w-5" />
          <span>এক্সাম</span>
        </Link>
        <Link href="/my-results" className={mobileTabClass("/my-results")}>
          <Award className="h-5 w-5" />
          <span>রেজাল্ট</span>
        </Link>
        <Link
          href={user ? "/dashboard" : "/login"}
          className={mobileTabClass(user ? "/dashboard" : "/login")}
        >
          {user ? <LayoutDashboard className="h-5 w-5" /> : <User className="h-5 w-5" />}
          <span>{user ? "প্রোফাইল" : "লগইন"}</span>
        </Link>
      </nav>
    </div>
  );
}
