"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Save,
  XCircle,
} from "lucide-react";
import { formatDhakaDateTime } from "@/lib/exam-lifecycle";

interface StudentDetailResponse {
  student: {
    id: string;
    studentCode: string;
    name: string;
    phone: string;
    plainPassword: string | null;
    collegeName: string | null;
    hscBatch: string | null;
    guardianPhone: string | null;
    address: string | null;
    isBlocked: boolean;
    createdAt: string;
  };
  enrollments: Array<{
    id: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    created_at: string;
    exam_packages: {
      id: string;
      title: string;
      prep_focus: string;
      price_bdt: number;
    } | null;
  }>;
  attempts: Array<{
    id: string;
    exam_id: string;
    attempt_type: string;
    status: string;
    started_at: string;
    submitted_at: string | null;
    final_score: number | null;
    total_marks: number;
    correct_count: number | null;
    wrong_count: number | null;
    skipped_count: number | null;
    exams: { id: string; title: string; exam_mode: string } | null;
  }>;
}

export default function AdminStudentDetailPage() {
  const params = useParams<{ studentId: string }>();
  const studentId = params.studentId;

  const [data, setData] = useState<StudentDetailResponse | null>(null);
  const [showPw, setShowPw] = useState(true);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [hscBatch, setHscBatch] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [address, setAddress] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    const res = await fetch(`/api/admin/students/${studentId}`);
    const d = (await res.json()) as StudentDetailResponse;
    if (res.ok && d.student) {
      setData(d);
      setName(d.student.name);
      setPhone(d.student.phone);
      setCollegeName(d.student.collegeName ?? "");
      setHscBatch(d.student.hscBatch ?? "");
      setGuardianPhone(d.student.guardianPhone ?? "");
      setAddress(d.student.address ?? "");
    }
  }, [studentId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  async function saveStudent(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const payload: Record<string, unknown> = {
        name,
        phone,
        collegeName: collegeName || null,
        hscBatch: hscBatch || null,
        guardianPhone: guardianPhone || null,
        address: address || null,
      };
      if (newPassword.trim()) {
        payload.newPassword = newPassword.trim();
      }
      const res = await fetch(`/api/admin/students/${studentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const resData = await res.json();
      if (!res.ok) {
        setErr(resData.message ?? "আপডেট করা যায়নি।");
        return;
      }
      setNewPassword("");
      setMsg("শিক্ষার্থীর তথ্য ও পাসওয়ার্ড আপডেট হয়েছে।");
      await loadDetail();
    } finally {
      setSaving(false);
    }
  }

  async function updateEnrollment(
    enrollmentId: string,
    status: "APPROVED" | "REJECTED"
  ) {
    await fetch("/api/admin/enrollments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enrollmentId, status }),
    });
    await loadDetail();
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-[#5C4D47]">
        শিক্ষার্থীর তথ্য লোড হচ্ছে...
      </div>
    );
  }

  const s = data.student;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <Link
        href="/admin/students"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C2D1D] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        শিক্ষার্থী তালিকায় ফিরে যান
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm">
        <div>
          <span className="rounded-lg bg-[#9E3E28] px-3 py-1 font-mono text-xs font-bold text-[#FAF7F2]">
            {s.studentCode}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-[#7C2D1D]">{s.name}</h1>
          <p className="text-xs text-[#5C4D47]">
            যোগদান: {formatDhakaDateTime(s.createdAt)} • ফোন:{" "}
            <strong className="font-mono text-[#1F1715]">{s.phone}</strong>
          </p>
        </div>

        <div className="rounded-xl border border-[#E6DDD4] bg-[#F5EBE6] px-4 py-3 text-sm">
          <p className="flex items-center gap-1 text-xs font-semibold text-[#5C4D47]">
            <KeyRound className="h-3.5 w-3.5 text-[#9E3E28]" />
            বর্তমান পাসওয়ার্ড
          </p>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-mono text-base font-bold text-[#7C2D1D]">
              {s.plainPassword
                ? showPw
                  ? s.plainPassword
                  : "••••••••"
                : "সংরক্ষিত নেই (নিচে নতুন পাসওয়ার্ড দিন)"}
            </span>
            {s.plainPassword && (
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="rounded p-1 hover:bg-white"
              >
                {showPw ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3.5 text-sm text-green-800">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          {err}
        </div>
      )}

      {/* Edit Student Info & Password */}
      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#7C2D1D]">
          শিক্ষার্থীর বিস্তারিত তথ্য ও পাসওয়ার্ড আপডেট
        </h2>
        <form onSubmit={saveStudent} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#7C2D1D]">নাম</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              মোবাইল নম্বর
            </label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              কলেজের নাম
            </label>
            <input
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              placeholder="কলেজের নাম"
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              HSC ব্যাচ
            </label>
            <input
              value={hscBatch}
              onChange={(e) => setHscBatch(e.target.value)}
              placeholder="HSC 2026"
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              অভিভাবকের মোবাইল
            </label>
            <input
              value={guardianPhone}
              onChange={(e) => setGuardianPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              নতুন পাসওয়ার্ড সেট করুন (ঐচ্ছিক)
            </label>
            <input
              type="text"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="পরিবর্তন করতে চাইলে নতুন পাসওয়ার্ড দিন"
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              ঠিকানা
            </label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="পূর্ণ ঠিকানা"
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
            >
              <Save className="h-4 w-4" />
              {saving ? "সংরক্ষণ হচ্ছে..." : "তথ্য সংরক্ষণ করুন"}
            </button>
          </div>
        </form>
      </section>

      {/* Enrollments */}
      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#7C2D1D]">
          প্যাকেজ এনরোলমেন্টসমূহ ({data.enrollments.length})
        </h2>
        {data.enrollments.length === 0 ? (
          <p className="mt-3 text-sm text-[#5C4D47]">কোনো প্যাকেজে এনরোল করা নেই।</p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {data.enrollments.map((enr) => (
              <div
                key={enr.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-4 text-sm"
              >
                <div>
                  <p className="font-bold text-[#7C2D1D]">
                    {enr.exam_packages?.title} (৳
                    {enr.exam_packages?.price_bdt ?? 0})
                  </p>
                  <p className="text-xs text-[#5C4D47]">
                    স্ট্যাটাস: <strong>{enr.status}</strong> • অনুরোধ:{" "}
                    {formatDhakaDateTime(enr.created_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  {enr.status !== "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => void updateEnrollment(enr.id, "APPROVED")}
                      className="inline-flex items-center gap-1 rounded-xl bg-green-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> অনুমোদন
                    </button>
                  )}
                  {enr.status !== "REJECTED" && (
                    <button
                      type="button"
                      onClick={() => void updateEnrollment(enr.id, "REJECTED")}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700"
                    >
                      <XCircle className="h-3.5 w-3.5" /> বাতিল
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All Exam Attempts */}
      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#7C2D1D]">
          সব পরীক্ষার বিস্তারিত ({data.attempts.length})
        </h2>
        {data.attempts.length === 0 ? (
          <p className="mt-3 text-sm text-[#5C4D47]">
            এই শিক্ষার্থী এখনো কোনো পরীক্ষায় অংশগ্রহণ করেনি।
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E6DDD4] text-[#5C4D47]">
                  <th className="py-2 pr-3">পরীক্ষা</th>
                  <th className="py-2 pr-3">ধরন</th>
                  <th className="py-2 pr-3">স্ট্যাটাস</th>
                  <th className="py-2 pr-3">স্কোর</th>
                  <th className="py-2 pr-3">সঠিক / ভুল / বাকি</th>
                  <th className="py-2 pr-3">সময়</th>
                  <th className="py-2">উত্তরপত্র</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DDD4]">
                {data.attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3 font-bold text-[#7C2D1D]">
                      {a.exams?.title ?? "এক্সাম"}
                    </td>
                    <td className="py-2.5 pr-3">{a.attempt_type}</td>
                    <td className="py-2.5 pr-3">{a.status}</td>
                    <td className="py-2.5 pr-3 font-bold">
                      {a.final_score ?? 0} / {a.total_marks}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="text-green-700">{a.correct_count ?? 0}</span>{" "}
                      /{" "}
                      <span className="text-red-700">{a.wrong_count ?? 0}</span>{" "}
                      / {a.skipped_count ?? 0}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-[#5C4D47]">
                      {formatDhakaDateTime(a.submitted_at ?? a.started_at)}
                    </td>
                    <td className="py-2.5">
                      {a.status !== "IN_PROGRESS" && (
                        <Link
                          href={`/results/${a.id}`}
                          className="rounded-lg bg-[#9E3E28] px-2.5 py-1 text-xs font-bold text-[#FAF7F2]"
                        >
                          দেখুন
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
