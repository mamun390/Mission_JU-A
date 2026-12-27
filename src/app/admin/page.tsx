"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  CheckCircle2,
  Copy,
  Edit,
  FileSpreadsheet,
  Megaphone,
  Plus,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import {
  examModeLabelBn,
  formatDhakaDateTime,
  lifecycleLabelBn,
  type ComputedExamLifecycle,
  type ExamMode,
} from "@/lib/exam-lifecycle";

interface AdminExamItem {
  id: string;
  title: string;
  category: string | null;
  exam_mode: ExamMode;
  exam_packages?: { id: string; title: string } | null;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED";
  lifecycle: ComputedExamLifecycle;
  live_start_at: string;
  live_end_at: string;
  duration_minutes: number;
  questionCount: number;
  attemptCount: number;
}

interface NoticeItem {
  id: string;
  title: string;
  body: string;
  is_active: boolean;
}

export default function AdminDashboardPage() {
  const [exams, setExams] = useState<AdminExamItem[]>([]);
  const [summary, setSummary] = useState({
    totalExams: 0,
    publishedExams: 0,
    liveOrUpcoming: 0,
    totalStudents: 0,
    totalAttempts: 0,
  });
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [examsRes, noticesRes] = await Promise.all([
        fetch("/api/admin/exams"),
        fetch("/api/admin/notices"),
      ]);
      const examsData = await examsRes.json();
      if (examsRes.ok) {
        setExams(examsData.exams ?? []);
        if (examsData.summary) setSummary(examsData.summary);
      }
      if (noticesRes.ok) {
        const noticesData = await noticesRes.json();
        setNotices(noticesData.notices ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function runExamAction(
    examId: string,
    action: "publish" | "cancel" | "duplicate"
  ) {
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/admin/exams/${examId}/${action}`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.message ?? "কাজটি সম্পন্ন করা যায়নি।");
      return;
    }
    setMessage(
      action === "publish"
        ? "এক্সাম প্রকাশিত হয়েছে।"
        : action === "cancel"
          ? "এক্সাম বাতিল করা হয়েছে।"
          : "এক্সাম ডুপ্লিকেট করে নতুন ড্রাফট তৈরি হয়েছে।"
    );
    await loadData();
  }

  async function createNotice(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/notices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: noticeTitle,
        body: noticeBody,
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.message ?? "নোটিশ যোগ করা যায়নি।");
      return;
    }
    setNoticeTitle("");
    setNoticeBody("");
    await loadData();
  }

  async function toggleNotice(n: NoticeItem) {
    await fetch("/api/admin/notices", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: n.id, isActive: !n.is_active }),
    });
    await loadData();
  }

  async function deleteExam(exam: AdminExamItem) {
    const warning =
      exam.attemptCount > 0
        ? `\n\nএই এক্সামের ${exam.attemptCount}টি অ্যাটাম্পট ও তাদের রেজাল্টও মুছে যাবে।`
        : "";
    if (
      !window.confirm(
        `"${exam.title}" এক্সামটি স্থায়ীভাবে মুছে ফেলবেন? এর ${exam.questionCount}টি প্রশ্নসহ সব তথ্য মুছে যাবে, ফিরিয়ে আনা যাবে না।${warning}`
      )
    ) {
      return;
    }
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/admin/exams/${exam.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.message ?? "এক্সামটি মুছে ফেলা যায়নি।");
      return;
    }
    setMessage("এক্সামটি মুছে ফেলা হয়েছে।");
    await loadData();
  }

  async function deleteNotice(id: string) {
    await fetch(`/api/admin/notices?id=${id}`, { method: "DELETE" });
    await loadData();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#7C2D1D] sm:text-3xl">
            অ্যাডমিন ড্যাশবোর্ড
          </h1>
          <p className="text-sm text-[#5C4D47]">
            এক্সাম তৈরি, বাংলা এক্সেল ইমপোর্ট, ফলাফল ও অ্যানালিটিক্স পরিচালনা
          </p>
        </div>
        <Link
          href="/admin/exams/new"
          className="inline-flex items-center gap-2 rounded-xl bg-[#9E3E28] px-5 py-3 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
        >
          <Plus className="h-4 w-4" />
          নতুন এক্সাম তৈরি করুন
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm">
          <p className="text-xs font-medium text-[#5C4D47]">মোট এক্সাম</p>
          <p className="mt-1 text-2xl font-extrabold text-[#7C2D1D]">
            {summary.totalExams}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm">
          <p className="text-xs font-medium text-[#5C4D47]">প্রকাশিত এক্সাম</p>
          <p className="mt-1 text-2xl font-extrabold text-green-700">
            {summary.publishedExams}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm">
          <p className="text-xs font-medium text-[#5C4D47]">লাইভ / আসন্ন</p>
          <p className="mt-1 text-2xl font-extrabold text-red-700">
            {summary.liveOrUpcoming}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm">
          <p className="text-xs font-medium text-[#5C4D47]">নিবন্ধিত শিক্ষার্থী</p>
          <p className="mt-1 text-2xl font-extrabold text-[#7C2D1D]">
            {summary.totalStudents}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm">
          <p className="text-xs font-medium text-[#5C4D47]">মোট অ্যাটাম্পট</p>
          <p className="mt-1 text-2xl font-extrabold text-sky-800">
            {summary.totalAttempts}
          </p>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3.5 text-sm text-green-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Exams List */}
      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
        <h2 className="text-lg font-bold text-[#7C2D1D]">এক্সাম তালিকা</h2>

        {loading ? (
          <p className="mt-4 text-sm text-[#5C4D47]">লোড হচ্ছে...</p>
        ) : exams.length === 0 ? (
          <div className="mt-4 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-8 text-center">
            <p className="font-semibold text-[#7C2D1D]">
              এখনো কোনো এক্সাম তৈরি করা হয়নি।
            </p>
            <Link
              href="/admin/exams/new"
              className="mt-3 inline-block rounded-xl bg-[#9E3E28] px-4 py-2 text-xs font-bold text-[#FAF7F2]"
            >
              প্রথম এক্সাম তৈরি করুন
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {exams.map((exam) => (
              <div
                key={exam.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2]/60 p-4 lg:flex-row lg:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F5EBE6] px-2.5 py-0.5 text-xs font-bold text-[#7C2D1D]">
                      {lifecycleLabelBn(exam.lifecycle)}
                    </span>
                    <span className="rounded-full border border-[#E6DDD4] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5C4D47]">
                      {examModeLabelBn(exam.exam_mode ?? "SCHEDULED_LIVE")}
                    </span>
                    {exam.exam_packages?.title && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                        {exam.exam_packages.title}
                      </span>
                    )}
                    {exam.category && (
                      <span className="text-xs font-medium text-[#5C4D47]">
                        {exam.category}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-[#7C2D1D]">
                    {exam.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#5C4D47]">
                    {formatDhakaDateTime(exam.live_start_at)} —{" "}
                    {formatDhakaDateTime(exam.live_end_at)} •{" "}
                    {exam.duration_minutes} মিনিট •{" "}
                    <strong>{exam.questionCount}</strong> প্রশ্ন •{" "}
                    <strong>{exam.attemptCount}</strong> অ্যাটাম্পট
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/exams/${exam.id}/questions`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E6DDD4] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#7C2D1D] hover:bg-[#F5EBE6]"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    প্রশ্ন / এক্সেল
                  </Link>
                  <Link
                    href={`/admin/exams/${exam.id}/edit`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E6DDD4] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#7C2D1D] hover:bg-[#F5EBE6]"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    সেটিংস
                  </Link>
                  <Link
                    href={`/admin/exams/${exam.id}/participants`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E6DDD4] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#7C2D1D] hover:bg-[#F5EBE6]"
                  >
                    <Users className="h-3.5 w-3.5" />
                    অংশগ্রহণকারী
                  </Link>
                  <Link
                    href={`/admin/exams/${exam.id}/analytics`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E6DDD4] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#7C2D1D] hover:bg-[#F5EBE6]"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    অ্যানালিটিক্স
                  </Link>

                  {exam.status === "DRAFT" && (
                    <button
                      type="button"
                      onClick={() => void runExamAction(exam.id, "publish")}
                      className="inline-flex items-center gap-1 rounded-lg bg-green-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      প্রকাশ করুন
                    </button>
                  )}

                  {exam.status === "PUBLISHED" && (
                    <button
                      type="button"
                      onClick={() => void runExamAction(exam.id, "cancel")}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      বাতিল
                    </button>
                  )}

                  {exam.status === "CANCELLED" && (
                    <button
                      type="button"
                      onClick={() => void deleteExam(exam)}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      মুছে ফেলুন
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void runExamAction(exam.id, "duplicate")}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E6DDD4] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#5C4D47] hover:bg-[#F5EBE6]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    ডুপ্লিকেট
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Notice Banner Manager */}
      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-[#9E3E28]" />
          <h2 className="text-lg font-bold text-[#7C2D1D]">
            হোমপেজ নোটিশ ব্যানার
          </h2>
        </div>

        <form onSubmit={createNotice} className="mt-4 grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={noticeTitle}
            onChange={(e) => setNoticeTitle(e.target.value)}
            placeholder="নোটিশের শিরোনাম"
            className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            value={noticeBody}
            onChange={(e) => setNoticeBody(e.target.value)}
            placeholder="সংক্ষিপ্ত বার্তা"
            className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-2 text-sm sm:col-span-2"
          />
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="rounded-xl bg-[#9E3E28] px-4 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
            >
              নোটিশ প্রকাশ করুন
            </button>
          </div>
        </form>

        {notices.length > 0 && (
          <div className="mt-4 space-y-2">
            {notices.map((n) => (
              <div
                key={n.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-4 py-2.5 text-sm"
              >
                <div>
                  <strong className="text-[#7C2D1D]">{n.title}:</strong>{" "}
                  <span className="text-[#5C4D47]">{n.body}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleNotice(n)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      n.is_active
                        ? "bg-green-100 text-green-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {n.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteNotice(n.id)}
                    className="rounded-lg p-1 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
