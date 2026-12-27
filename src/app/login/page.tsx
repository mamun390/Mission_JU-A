"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { DiscountPromoCard } from "@/components/layout/DiscountPromoCard";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/dashboard";

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "লগইন ব্যর্থ হয়েছে।");
        return;
      }
      if (data.user?.role === "ADMIN" || data.user?.role === "INSTRUCTOR") {
        router.push(nextUrl.startsWith("/admin") ? nextUrl : "/admin");
      } else {
        router.push(nextUrl);
      }
      router.refresh();
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-md sm:p-8">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <img
            src="/images/site-logo.png"
            alt="Mission JU-A Unit"
            className="h-10 w-10 shrink-0 rounded-xl bg-[#FAF7F2] object-contain p-0.5 shadow-sm ring-1 ring-[#E6DDD4]"
          />
          <span className="text-xl font-bold text-[#7C2D1D]">Mission JU-A Unit</span>
        </Link>

        <h1 className="mt-5 text-2xl font-bold text-[#7C2D1D]">লগইন করুন</h1>
        <p className="mt-1 text-sm text-[#5C4D47]">
          আপনার নিবন্ধিত মোবাইল নম্বর এবং পাসওয়ার্ড দিন।
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#7C2D1D]">
              মোবাইল নম্বর
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#7C2D1D]">
              পাসওয়ার্ড
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#9E3E28] px-4 py-3 text-sm font-bold text-[#FAF7F2] transition hover:bg-[#7C2D1D] disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {loading ? "লগইন হচ্ছে..." : "লগইন করুন"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E6DDD4] pt-4 text-center text-sm text-[#5C4D47]">
          নতুন শিক্ষার্থী?{" "}
          <Link
            href={`/register?next=${encodeURIComponent(nextUrl)}`}
            className="font-bold text-[#9E3E28] hover:underline"
          >
            রেজিস্ট্রেশন করুন
          </Link>
        </div>
      </div>

      <div className="w-full max-w-md">
        <DiscountPromoCard compact />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginFormInner />
    </Suspense>
  );
}
