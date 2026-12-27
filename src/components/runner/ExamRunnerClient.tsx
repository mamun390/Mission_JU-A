"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutGrid,
  List,
  Send,
  Wifi,
  WifiOff,
} from "lucide-react";
import { MathText } from "@/components/MathText";

type OptionKey = "A" | "B" | "C" | "D";

interface RunnerQuestion {
  questionId: string;
  displayOrder: number;
  questionText: string;
  options: Array<{ key: OptionKey; text: string }>;
  tag: string | null;
  imageUrl: string | null;
}

interface AnswerState {
  selectedOption: OptionKey | null;
  markedForReview: boolean;
}

interface InitialPayload {
  attemptId: string;
  examId: string;
  examTitle: string;
  mode: "OFFICIAL_LIVE" | "PRACTICE";
  expiresAt: string;
  serverNow: string;
  draftRevision: number;
  questions: RunnerQuestion[];
  answers: Array<{
    questionId: string;
    selectedOption: OptionKey | null;
    markedForReview: boolean;
  }>;
}

const BN_OPT_LABELS: Record<OptionKey, string> = {
  A: "ক",
  B: "খ",
  C: "গ",
  D: "ঘ",
};

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0
    ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
    : `${pad(mins)}:${pad(secs)}`;
}

export function ExamRunnerClient({ initial }: { initial: InitialPayload }) {
  const router = useRouter();
  const storageKey = `mission_ju_a_draft_${initial.attemptId}`;

  // Server clock offset to stay immune to wrong client device clocks
  const serverOffsetRef = useRef(
    new Date(initial.serverNow).getTime() - Date.now()
  );
  const expiresMs = useMemo(
    () => new Date(initial.expiresAt).getTime(),
    [initial.expiresAt]
  );

  const [remainingMs, setRemainingMs] = useState<number>(() =>
    Math.max(0, expiresMs - (Date.now() + serverOffsetRef.current))
  );
  const [viewMode, setViewMode] = useState<"ALL" | "ONE">("ALL");
  const [activeIndex, setActiveIndex] = useState(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const [syncState, setSyncState] = useState<"SAVED" | "SYNCING" | "OFFLINE">(
    "SAVED"
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const revisionRef = useRef(initial.draftRevision);
  const dirtyRef = useRef(false);
  const submittedRef = useRef(false);

  const [answerMap, setAnswerMap] = useState<Record<string, AnswerState>>(() => {
    const base: Record<string, AnswerState> = {};
    for (const q of initial.questions) {
      base[q.questionId] = { selectedOption: null, markedForReview: false };
    }
    for (const a of initial.answers) {
      if (base[a.questionId]) {
        base[a.questionId] = {
          selectedOption: a.selectedOption,
          markedForReview: a.markedForReview,
        };
      }
    }
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            answers?: Record<string, AnswerState>;
          };
          if (parsed.answers) {
            for (const [qId, val] of Object.entries(parsed.answers)) {
              if (base[qId]) {
                base[qId] = {
                  selectedOption: val.selectedOption ?? base[qId].selectedOption,
                  markedForReview: Boolean(val.markedForReview),
                };
              }
            }
          }
        }
      } catch {
        // ignore corrupt localStorage
      }
    }
    return base;
  });

  const answerMapRef = useRef(answerMap);
  useEffect(() => {
    answerMapRef.current = answerMap;
  }, [answerMap]);

  const persistLocal = useCallback(
    (next: Record<string, AnswerState>) => {
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ updatedAt: Date.now(), answers: next })
        );
      } catch {
        // ignore storage quota errors
      }
    },
    [storageKey]
  );

  const syncToServer = useCallback(async () => {
    if (submittedRef.current || !dirtyRef.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncState("OFFLINE");
      return;
    }

    setSyncState("SYNCING");
    const payloadAnswers = Object.entries(answerMapRef.current).map(
      ([questionId, st]) => ({
        questionId,
        selectedOption: st.selectedOption,
        markedForReview: st.markedForReview,
      })
    );

    try {
      const res = await fetch(`/api/attempts/${initial.attemptId}/draft`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          revision: revisionRef.current,
          answers: payloadAnswers,
        }),
      });

      const data = await res.json();
      if (res.status === 409 && typeof data.serverRevision === "number") {
        revisionRef.current = data.serverRevision;
        return;
      }
      if (res.status === 409 || res.status === 410) {
        // Already submitted or expired
        return;
      }
      if (!res.ok) {
        setSyncState("OFFLINE");
        return;
      }
      if (typeof data.revision === "number") {
        revisionRef.current = data.revision;
      }
      dirtyRef.current = false;
      setSyncState("SAVED");
    } catch {
      setSyncState("OFFLINE");
    }
  }, [initial.attemptId]);

  const submitExam = useCallback(
    async (isAuto: boolean) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      if (isAuto) setAutoSubmitting(true);
      setErrorMsg(null);

      const answersPayload = Object.entries(answerMapRef.current).map(
        ([questionId, st]) => ({
          questionId,
          selectedOption: st.selectedOption,
        })
      );

      try {
        const res = await fetch(`/api/attempts/${initial.attemptId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: answersPayload,
            idempotencyKey: `submit-${initial.attemptId}`,
            isAuto,
          }),
        });

        if (res.ok) {
          try {
            window.localStorage.removeItem(storageKey);
          } catch {
            // ignore
          }
          router.replace(`/results/${initial.attemptId}`);
          return;
        }
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.message ?? "সাবমিট করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
        submittedRef.current = false;
        setSubmitting(false);
        setAutoSubmitting(false);
      } catch {
        setErrorMsg("নেটওয়ার্ক সংযোগ নেই। সংযোগ পেলে আবার সাবমিট করুন।");
        submittedRef.current = false;
        setSubmitting(false);
        setAutoSubmitting(false);
      }
    },
    [initial.attemptId, router, storageKey]
  );

  // Countdown tick + auto-submit when server deadline reaches 0
  useEffect(() => {
    const interval = setInterval(() => {
      const left = Math.max(0, expiresMs - (Date.now() + serverOffsetRef.current));
      setRemainingMs(left);
      if (left <= 0 && !submittedRef.current) {
        clearInterval(interval);
        void submitExam(true);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [expiresMs, submitExam]);

  // Debounced autosave + periodic sync + online recovery
  useEffect(() => {
    const periodic = setInterval(() => {
      void syncToServer();
    }, 8000);

    const handleOnline = () => {
      void syncToServer();
    };
    window.addEventListener("online", handleOnline);

    return () => {
      clearInterval(periodic);
      window.removeEventListener("online", handleOnline);
    };
  }, [syncToServer]);

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  function triggerDebouncedSync() {
    dirtyRef.current = true;
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      void syncToServer();
    }, 1200);
  }

  function selectOption(questionId: string, opt: OptionKey) {
    setAnswerMap((prev) => {
      const current = prev[questionId] ?? {
        selectedOption: null,
        markedForReview: false,
      };
      const nextSelected = current.selectedOption === opt ? null : opt;
      const updated = {
        ...prev,
        [questionId]: { ...current, selectedOption: nextSelected },
      };
      persistLocal(updated);
      return updated;
    });
    triggerDebouncedSync();
  }

  function toggleReview(questionId: string) {
    setAnswerMap((prev) => {
      const current = prev[questionId] ?? {
        selectedOption: null,
        markedForReview: false,
      };
      const updated = {
        ...prev,
        [questionId]: {
          ...current,
          markedForReview: !current.markedForReview,
        },
      };
      persistLocal(updated);
      return updated;
    });
    triggerDebouncedSync();
  }

  const totalQuestions = initial.questions.length;
  const answeredCount = useMemo(
    () =>
      Object.values(answerMap).filter((a) => a.selectedOption !== null).length,
    [answerMap]
  );
  const unansweredCount = totalQuestions - answeredCount;
  const isUrgent = remainingMs < 5 * 60 * 1000;

  const visibleQuestions =
    viewMode === "ALL"
      ? initial.questions
      : [initial.questions[activeIndex]].filter(Boolean);

  function jumpToQuestion(idx: number) {
    setActiveIndex(idx);
    if (viewMode === "ALL") {
      const q = initial.questions[idx];
      if (q) {
        document
          .getElementById(`question-${q.questionId}`)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      {/* Sticky Exam Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6DDD4] bg-[#FFFDF9]/95 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  initial.mode === "OFFICIAL_LIVE"
                    ? "bg-red-50 text-red-700"
                    : "bg-sky-50 text-sky-700"
                }`}
              >
                {initial.mode === "OFFICIAL_LIVE" ? "লাইভ" : "প্র্যাকটিস"}
              </span>
              <h1 className="truncate text-sm font-bold text-[#7C2D1D] sm:text-base">
                {initial.examTitle}
              </h1>
            </div>
            <p className="mt-0.5 text-xs text-[#5C4D47]">
              উত্তর দেওয়া হয়েছে: {answeredCount}/{totalQuestions}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Sync Status */}
            <div
              className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:inline-flex ${
                syncState === "SAVED"
                  ? "bg-green-50 text-green-700"
                  : syncState === "SYNCING"
                    ? "bg-sky-50 text-sky-700"
                    : "bg-amber-50 text-amber-800"
              }`}
            >
              {syncState === "OFFLINE" ? (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>সংযোগ বিচ্ছিন্ন — এই ডিভাইসে সেভ হচ্ছে</span>
                </>
              ) : syncState === "SYNCING" ? (
                <>
                  <Wifi className="h-3.5 w-3.5 animate-pulse" />
                  <span>সিঙ্ক হচ্ছে…</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>সব উত্তর সেভ হয়েছে</span>
                </>
              )}
            </div>

            {/* Countdown Timer */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold sm:text-base ${
                isUrgent
                  ? "border-red-300 bg-red-50 text-red-700"
                  : "border-[#E6DDD4] bg-[#F5EBE6] text-[#7C2D1D]"
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatCountdown(remainingMs)}</span>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowSubmitModal(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#9E3E28] px-4 py-2 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>সাবমিট</span>
            </button>
          </div>
        </div>

        {/* Mobile Sync Strip */}
        <div
          className={`flex items-center justify-center gap-1.5 px-3 py-1 text-[11px] font-medium sm:hidden ${
            syncState === "SAVED"
              ? "bg-green-50 text-green-700"
              : syncState === "SYNCING"
                ? "bg-sky-50 text-sky-700"
                : "bg-amber-50 text-amber-800"
          }`}
        >
          {syncState === "OFFLINE"
            ? "সংযোগ বিচ্ছিন্ন — উত্তর এই ডিভাইসে সংরক্ষিত হচ্ছে"
            : syncState === "SYNCING"
              ? "সিঙ্ক হচ্ছে…"
              : "সব উত্তর সেভ হয়েছে"}
        </div>
      </header>

      {errorMsg && (
        <div className="mx-auto mt-4 max-w-6xl px-4">
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {errorMsg}
          </div>
        </div>
      )}

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_290px]">
        {/* Questions Column */}
        <div className="space-y-5">
          {/* View Mode Switch */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-3">
            <span className="text-xs font-semibold text-[#5C4D47]">
              প্রশ্ন দেখার ধরন:
            </span>
            <div className="inline-flex rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-1">
              <button
                type="button"
                onClick={() => setViewMode("ALL")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === "ALL"
                    ? "bg-[#9E3E28] text-[#FAF7F2]"
                    : "text-[#5C4D47] hover:text-[#7C2D1D]"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                সব প্রশ্ন একসাথে
              </button>
              <button
                type="button"
                onClick={() => setViewMode("ONE")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === "ONE"
                    ? "bg-[#9E3E28] text-[#FAF7F2]"
                    : "text-[#5C4D47] hover:text-[#7C2D1D]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                একটি করে প্রশ্ন
              </button>
            </div>
          </div>

          {visibleQuestions.map((q) => {
            const st = answerMap[q.questionId] ?? {
              selectedOption: null,
              markedForReview: false,
            };
            return (
              <section
                key={q.questionId}
                id={`question-${q.questionId}`}
                className="scroll-mt-24 rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#9E3E28] px-2 text-sm font-bold text-[#FAF7F2]">
                      {q.displayOrder}
                    </span>
                    {q.tag && (
                      <span className="rounded-full bg-[#F5EBE6] px-2.5 py-0.5 text-xs font-medium text-[#7C2D1D]">
                        {q.tag}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleReview(q.questionId)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-semibold transition ${
                      st.markedForReview
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : "border-[#E6DDD4] bg-[#FAF7F2] text-[#5C4D47] hover:bg-amber-50/50"
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {st.markedForReview ? "রিভিউ চিহ্নিত" : "পরে দেখব"}
                  </button>
                </div>

                <p className="mt-4 whitespace-pre-line text-base font-medium leading-relaxed text-[#1F1715]">
                  <MathText text={q.questionText} />
                </p>

                {q.imageUrl && (
                  <img
                    src={q.imageUrl}
                    alt={`প্রশ্ন ${q.displayOrder}`}
                    className="mt-3 max-h-64 rounded-xl border border-[#E6DDD4] object-contain"
                  />
                )}

                <div className="mt-4 grid gap-2.5">
                  {q.options.map((opt) => {
                    const selected = st.selectedOption === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => selectOption(q.questionId, opt.key)}
                        className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition sm:text-base ${
                          selected
                            ? "border-sky-500 bg-sky-50 font-semibold text-sky-950 ring-1 ring-sky-400"
                            : "border-[#E6DDD4] bg-[#FAF7F2]/60 text-[#1F1715] hover:border-[#9E3E28]/50 hover:bg-[#F5EBE6]/50"
                        }`}
                      >
                        <span
                          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                            selected
                              ? "border-sky-600 bg-sky-600 text-white"
                              : "border-[#E6DDD4] bg-[#FFFDF9] text-[#7C2D1D]"
                          }`}
                        >
                          {BN_OPT_LABELS[opt.key]}
                        </span>
                        <span className="flex-1"><MathText text={opt.text} /></span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {viewMode === "ONE" && totalQuestions > 0 && (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E6DDD4] bg-[#FFFDF9] px-4 py-2 text-sm font-semibold text-[#7C2D1D] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                পূর্ববর্তী
              </button>
              <span className="text-sm font-medium text-[#5C4D47]">
                প্রশ্ন {activeIndex + 1} / {totalQuestions}
              </span>
              <button
                type="button"
                disabled={activeIndex >= totalQuestions - 1}
                onClick={() =>
                  setActiveIndex((i) => Math.min(totalQuestions - 1, i + 1))
                }
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#9E3E28] px-4 py-2 text-sm font-semibold text-[#FAF7F2] disabled:opacity-40"
              >
                পরবর্তী
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Question Palette Sidebar */}
        <aside className="h-fit rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-4 shadow-sm lg:sticky lg:top-24">
          <h2 className="text-sm font-bold text-[#7C2D1D]">প্রশ্ন প্যালেট</h2>
          <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[#5C4D47]">
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-sky-500" /> উত্তরিত
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-amber-400" /> পরে দেখব
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded border border-[#E6DDD4] bg-[#FAF7F2]" />{" "}
              বাকি
            </span>
          </div>

          <div className="mt-4 grid grid-cols-5 gap-2">
            {initial.questions.map((q, idx) => {
              const st = answerMap[q.questionId];
              const hasAnswer = Boolean(st?.selectedOption);
              const isReview = Boolean(st?.markedForReview);
              let cls =
                "border-[#E6DDD4] bg-[#FAF7F2] text-[#5C4D47] hover:border-[#9E3E28]";
              if (hasAnswer && isReview) {
                cls =
                  "border-amber-500 bg-sky-100 text-sky-950 ring-2 ring-amber-400";
              } else if (hasAnswer) {
                cls = "border-sky-500 bg-sky-500 text-white";
              } else if (isReview) {
                cls = "border-amber-400 bg-amber-100 text-amber-900";
              }

              return (
                <button
                  key={q.questionId}
                  type="button"
                  onClick={() => jumpToQuestion(idx)}
                  className={`flex h-10 items-center justify-center rounded-lg border text-xs font-bold transition ${cls}`}
                >
                  {q.displayOrder}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => setShowSubmitModal(true)}
            className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#9E3E28] px-4 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            পরীক্ষা সাবমিট করুন
          </button>
        </aside>
      </div>

      {/* Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#7C2D1D]">
                  পরীক্ষা সাবমিট করবেন?
                </h3>
                <p className="mt-1 text-sm text-[#5C4D47]">
                  আপনি {totalQuestions}টির মধ্যে {answeredCount}টি প্রশ্নের
                  উত্তর দিয়েছেন।{" "}
                  {unansweredCount > 0
                    ? `${unansweredCount}টি প্রশ্ন বাকি আছে।`
                    : "সব প্রশ্নের উত্তর দেওয়া হয়েছে।"}
                </p>
                <p className="mt-2 text-xs font-semibold text-red-700">
                  সাবমিট করার পর উত্তর আর পরিবর্তন করা যাবে না।
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowSubmitModal(false)}
                className="rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold text-[#5C4D47]"
              >
                ফিরে যান
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitExam(false)}
                className="rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D] disabled:opacity-50"
              >
                {submitting ? "সাবমিট হচ্ছে..." : "হ্যাঁ, সাবমিট করুন"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auto-Submit Overlay */}
      {autoSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="rounded-2xl bg-[#FFFDF9] p-6 text-center shadow-xl">
            <p className="text-lg font-bold text-[#7C2D1D]">
              সময় শেষ হয়েছে!
            </p>
            <p className="mt-1 text-sm text-[#5C4D47]">
              আপনার উত্তর স্বয়ংক্রিয়ভাবে সাবমিট করা হচ্ছে…
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
