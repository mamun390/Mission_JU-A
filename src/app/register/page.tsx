"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, UserPlus } from "lucide-react";

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/dashboard";

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [needsInitialAdmin, setNeedsInitialAdmin] = useState(false);
  const [setupAsAdmin, setSetupAsAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.needsInitialAdmin) {
          setNeedsInitialAdmin(true);
        }
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          password,
          setupAsAdmin: needsInitialAdmin ? setupAsAdmin : false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "রেজিস্ট্রেশন ব্যর্থ হয়েছে।");
        return;
      }
      router.push(data.user?.role === "ADMIN" ? "/admin" : nextUrl);
      router.refresh();
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9]/95 p-6 shadow-md sm:p-8">
        <Link href="/" className="inline-flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#9E3E28] text-base font-bold text-[#FAF7F2]">
            JU
          </span>
          <span className="text-xl font-bold text-[#7C2D1D]">Mission_JU-A</span>
        </Link>

        <h1 className="mt-5 text-2xl font-bold text-[#7C2D1D]">
          নতুন অ্যাকাউন্ট খুলুন
        </h1>
        <p className="mt-1 text-sm text-[#5C4D47]">
          পরীক্ষায় অংশ নিতে আপনার নাম ও বাংলাদেশি মোবাইল নম্বর দিন।
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#7C2D1D]">
              পূর্ণ নাম
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="আপনার নাম লিখুন"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
            />
          </div>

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
              পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#9E3E28] focus:outline-none"
            />
          </div>

          {needsInitialAdmin && (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
              <input
                type="checkbox"
                checked={setupAsAdmin}
                onChange={(e) => setSetupAsAdmin(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#9E3E28]"
              />
              <span>
                <strong className="flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  প্রথম অ্যাডমিন অ্যাকাউন্ট হিসেবে সেটআপ করুন
                </strong>
                প্ল্যাটফর্মে এখনো কোনো অ্যাডমিন নেই। এটি চালু রাখলে প্রথম অ্যাকাউন্টটি অ্যাডমিন হবে।
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#9E3E28] px-4 py-3 text-sm font-bold text-[#FAF7F2] transition hover:bg-[#7C2D1D] disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            {loading ? "তৈরি হচ্ছে..." : "রেজিস্ট্রেশন সম্পন্ন করুন"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E6DDD4] pt-4 text-center text-sm text-[#5C4D47]">
          আগেই অ্যাকাউন্ট আছে?{" "}
          <Link
            href={`/login?next=${encodeURIComponent(nextUrl)}`}
            className="font-bold text-[#9E3E28] hover:underline"
          >
            লগইন করুন
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterFormInner />
    </Suspense>
  );
}
