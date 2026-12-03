"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, ShieldAlert, ShieldCheck } from "lucide-react";

interface StudentRow {
  id: string;
  name: string;
  phone: string;
  is_blocked: boolean;
  created_at: string;
}

export default function AdminStudentsPage() {
  const [query, setQuery] = useState("");
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadStudents = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/students?q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      if (res.ok) setStudents(data.students ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStudents("");
  }, [loadStudents]);

  async function toggleBlock(s: StudentRow) {
    await fetch("/api/admin/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: s.id, isBlocked: !s.is_blocked }),
    });
    await loadStudents(query);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-8">
      <h1 className="text-2xl font-bold text-[#7C2D1D]">
        শিক্ষার্থী ব্যবস্থাপনা
      </h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadStudents(query);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#5C4D47]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নাম বা মোবাইল নম্বর দিয়ে খুঁজুন..."
            className="w-full rounded-xl border border-[#E6DDD4] bg-[#FFFDF9] py-2.5 pl-9 pr-3 text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-bold text-[#FAF7F2]"
        >
          খুঁজুন
        </button>
      </form>

      <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
        {loading ? (
          <p className="text-sm text-[#5C4D47]">লোড হচ্ছে...</p>
        ) : students.length === 0 ? (
          <p className="text-sm text-[#5C4D47]">কোনো শিক্ষার্থী পাওয়া যায়নি।</p>
        ) : (
          <div className="space-y-2.5">
            {students.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-bold text-[#7C2D1D]">{s.name}</p>
                  <p className="font-mono text-xs text-[#5C4D47]">{s.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleBlock(s)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
                    s.is_blocked
                      ? "bg-green-100 text-green-800 hover:bg-green-200"
                      : "bg-red-50 text-red-700 hover:bg-red-100"
                  }`}
                >
                  {s.is_blocked ? (
                    <>
                      <ShieldCheck className="h-4 w-4" /> আনব্লক করুন
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-4 w-4" /> ব্লক করুন
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
