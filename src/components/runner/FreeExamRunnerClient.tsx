"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  LayoutGrid,
  List,
  MinusCircle,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import { MathText } from "@/components/MathText";

type OptionKey = "A" | "B" | "C" | "D";

interface FreeQuestion {
  questionId: string;
  displayOrder: number;
  questionText: string;
  options: Array<{ key: OptionKey; text: string }>;
  tag: string | null;
  imageUrl: string | null;
}

interface GradedSolution {
  questionId: string;
  displayOrder: number;
  questionText: string;
  options: Array<{ key: OptionKey; text: string }>;
  selectedOption: string | null;
  correctOption: string;
  isCorrect: boolean | null;
  awardedMarks: number;
  explanation: string | null;
}

interface GradedResult {
  score: number;
  totalMarks: number;
  correct: number;
  wrong: number;
  skipped: number;
  solutions: GradedSolution[];
}

const BN_LABEL: Record<string, string> = {
  A: "ক",
  B: "খ",
  C: "গ",
  D: "ঘ",
};

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function FreeExamRunnerClient({
  guestAttemptId,
  examTitle,
  expiresAt,
  serverNow,
  questions,
  initialResult,
}: {
  guestAttemptId: string;
  examTitle: string;
  expiresAt: string;
  serverNow: string;
  questions: FreeQuestion[];
  initialResult: GradedResult | null;
}) {
  const offsetRef = useRef(new Date(serverNow).getTime() - Date.now());
  const expiresMs = useMemo(() => new Date(expiresAt).getTime(), [expiresAt]);

  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, expiresMs - (Date.now() + offsetRef.current))
  );
  const [answers, setAnswers] = useState<Record<string, OptionKey | null>>({});
  const [viewMode, setViewMode] = useState<"ALL" | "ONE">("ALL");
  const [activeIdx, setActiveIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<GradedResult | null>(initialResult);
  const submittedRef = useRef(Boolean(initialResult));

  const submitFreeExam = useCallback(
    async (isAuto: boolean) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      try {
        const res = await fetch(
          `/api/free-exams/attempts/${guestAttemptId}/submit`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              answers: questions.map((q) => ({
                questionId: q.questionId,
                selectedOption: answers[q.questionId] ?? null,
              })),
              isAuto,
            }),
          }
        );
        const data = await res.json();
        if (res.ok) {
          setResult(data);
        } else {
          submittedRef.current = false;
        }
      } finally {
        setSubmitting(false);
      }
    },
    [answers, guestAttemptId, questions]
  );

  useEffect(() => {
    if (result) return;
    const t = setInterval(() => {
      const left = Math.max(0, expiresMs - (Date.now() + offsetRef.current));
      setRemainingMs(left);
      if (left <= 0 && !submittedRef.current) {
        clearInterval(t);
        void submitFreeExam(true);
      }
    }, 500);
    return () => clearInterval(t);
  }, [expiresMs, result, submitFreeExam]);

  if (result) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm">
          <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
            ফ্রি গেস্ট এক্সাম ফলাফল
          </span>
          <h1 className="mt-2 text-2xl font-bold text-[#7C2D1D]">{examTitle}</h1>

          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E6DDD4] bg-[#F5EBE6]/70 p-4">
              <p className="text-xs text-[#5C4D47]">প্রাপ্ত নম্বর</p>
              <p className="mt-1 text-2xl font-extrabold text-[#7C2D1D]">
                {result.score} / {result.totalMarks}
              </p>
            </div>
            <div className="rounded-xl border border-green-200 bg-green-50 p-4">
              <p className="text-xs text-green-800">সঠিক</p>
              <p className="mt-1 text-2xl font-extrabold text-green-700">
                {result.correct}
              </p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-xs text-red-800">ভুল</p>
              <p className="mt-1 text-2xl font-extrabold text-red-700">
                {result.wrong}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-4">
              <p className="text-xs text-[#5C4D47]">বাকি</p>
              <p className="mt-1 text-2xl font-extrabold text-[#5C4D47]">
                {result.skipped}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#9E3E28]/30 bg-[#F5EBE6] p-5">
            <div>
              <p className="flex items-center gap-1.5 text-base font-bold text-[#7C2D1D]">
                <Sparkles className="h-5 w-5 text-[#9E3E28]" />
                আরও এক্সাম দিতে প্যাকেজে এনরোল করুন!
              </p>
              <p className="mt-0.5 text-xs text-[#5C4D47]">
                বিষয়ভিত্তিক এবং ফুল মডেল টেস্ট, অফিশিয়াল মেরিট লিস্ট ও সেল্ফ টেস্টের জন্য প্যাকেজ বেছে নিন।
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.location.assign("/exams?filter=free")}
                className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
              >
                আবার / অন্য ফ্রি এক্সাম দিন
              </button>
              <Link
                href="/packages"
                className="rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
              >
                প্যাকেজসমূহ দেখুন
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-[#7C2D1D]">উত্তর ও ব্যাখ্যা</h2>
          {result.solutions.map((q) => (
            <div
              key={q.questionId}
              className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#7C2D1D]">
                  প্রশ্ন #{q.displayOrder}
                </span>
                {q.isCorrect === true ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-bold text-green-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> সঠিক
                  </span>
                ) : q.isCorrect === false ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700">
                    <XCircle className="h-3.5 w-3.5" /> ভুল
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                    <MinusCircle className="h-3.5 w-3.5" /> বাকি
                  </span>
                )}
              </div>
              <p className="mt-2 whitespace-pre-line font-medium text-[#1F1715]"><MathText text={q.questionText} /></p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.options.map((opt) => {
                  const isCorrect = opt.key === q.correctOption;
                  const isUser = opt.key === q.selectedOption;
                  let cls = "border-[#E6DDD4] bg-[#FAF7F2]/60";
                  if (isCorrect) cls = "border-green-400 bg-green-50 font-semibold text-green-900";
                  else if (isUser) cls = "border-red-400 bg-red-50 font-semibold text-red-900";
                  return (
                    <div key={opt.key} className={`rounded-xl border px-3 py-2 text-sm ${cls}`}>
                      <strong>{BN_LABEL[opt.key]}.</strong> <MathText text={opt.text} />
                    </div>
                  );
                })}
              </div>
              {q.explanation && (
                <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950">
                  <strong>ব্যাখ্যা:</strong> <MathText text={q.explanation} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const answeredCount = Object.values(answers).filter(Boolean).length;
  const visible =
    viewMode === "ALL" ? questions : [questions[activeIdx]].filter(Boolean);

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <header className="sticky top-0 z-30 border-b border-[#E6DDD4] bg-[#FFFDF9]/95 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
              ফ্রি এক্সাম (লগইন ছাড়া)
            </span>
            <h1 className="text-sm font-bold text-[#7C2D1D] sm:text-base">
              {examTitle}
            </h1>
            <p className="text-xs text-[#5C4D47]">
              উত্তর: {answeredCount}/{questions.length}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DDD4] bg-[#F5EBE6] px-3 py-1.5 font-mono text-sm font-bold text-[#7C2D1D]">
              <Clock className="h-4 w-4" />
              {formatCountdown(remainingMs)}
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitFreeExam(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#9E3E28] px-4 py-2 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
            >
              <Send className="h-4 w-4" />
              {submitting ? "সাবমিট হচ্ছে..." : "সাবমিট"}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-5 px-4 py-6">
        <div className="flex items-center justify-between rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-3">
          <span className="text-xs font-semibold text-[#5C4D47]">দেখার ধরন:</span>
          <div className="inline-flex rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-1">
            <button
              type="button"
              onClick={() => setViewMode("ALL")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold ${
                viewMode === "ALL" ? "bg-[#9E3E28] text-[#FAF7F2]" : "text-[#5C4D47]"
              }`}
            >
              <List className="h-3.5 w-3.5" /> সব প্রশ্ন
            </button>
            <button
              type="button"
              onClick={() => setViewMode("ONE")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold ${
                viewMode === "ONE" ? "bg-[#9E3E28] text-[#FAF7F2]" : "text-[#5C4D47]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> একটি করে
            </button>
          </div>
        </div>

        {visible.map((q) => {
          const sel = answers[q.questionId] ?? null;
          return (
            <section
              key={q.questionId}
              className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm"
            >
              <p className="whitespace-pre-line font-bold text-[#7C2D1D]">
                {q.displayOrder}. <MathText text={q.questionText} />
              </p>
              <div className="mt-4 grid gap-2.5">
                {q.options.map((opt) => {
                  const active = sel === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.questionId]: active ? null : opt.key,
                        }))
                      }
                      className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm ${
                        active
                          ? "border-sky-500 bg-sky-50 font-semibold text-sky-950"
                          : "border-[#E6DDD4] bg-[#FAF7F2]/60 hover:bg-[#F5EBE6]/50"
                      }`}
                    >
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E6DDD4] bg-white text-xs font-bold text-[#7C2D1D]">
                        {BN_LABEL[opt.key]}
                      </span>
                      <span><MathText text={opt.text} /></span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}

        {viewMode === "ONE" && questions.length > 0 && (
          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={activeIdx === 0}
              onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
              className="rounded-xl border border-[#E6DDD4] bg-[#FFFDF9] px-4 py-2 text-sm font-semibold disabled:opacity-40"
            >
              পূর্ববর্তী
            </button>
            <span className="text-xs text-[#5C4D47]">
              {activeIdx + 1} / {questions.length}
            </span>
            <button
              type="button"
              disabled={activeIdx >= questions.length - 1}
              onClick={() =>
                setActiveIdx((i) => Math.min(questions.length - 1, i + 1))
              }
              className="rounded-xl bg-[#9E3E28] px-4 py-2 text-sm font-semibold text-[#FAF7F2] disabled:opacity-40"
            >
              পরবর্তী
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
