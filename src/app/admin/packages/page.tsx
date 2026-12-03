"use client";

import { useCallback, useEffect, useState } from "react";
import { Edit, MessageCircle, Package, Plus, Save, Trash2, X } from "lucide-react";

interface AdminPackage {
  id: string;
  title: string;
  prep_focus: string;
  subjects: string;
  planned_exam_count: number;
  price_bdt: number;
  description: string | null;
  is_active: boolean;
  createdExamCount: number;
}

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState<AdminPackage[]>([]);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [waSaving, setWaSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [prepFocus, setPrepFocus] = useState("JU A Unit Admission Preparation");
  const [subjects, setSubjects] = useState("");
  const [plannedExamCount, setPlannedExamCount] = useState(10);
  const [priceBdt, setPriceBdt] = useState(500);
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [savingPkg, setSavingPkg] = useState(false);

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadPackages = useCallback(async () => {
    const res = await fetch("/api/admin/packages");
    const data = await res.json();
    if (res.ok) {
      setPackages(data.packages ?? []);
      setWhatsappNumber(data.whatsappNumber ?? "");
    }
  }, []);

  useEffect(() => {
    void loadPackages();
  }, [loadPackages]);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setPrepFocus("JU A Unit Admission Preparation");
    setSubjects("");
    setPlannedExamCount(10);
    setPriceBdt(500);
    setDescription("");
    setIsActive(true);
  }

  function startEdit(pkg: AdminPackage) {
    setEditingId(pkg.id);
    setTitle(pkg.title);
    setPrepFocus(pkg.prep_focus);
    setSubjects(pkg.subjects);
    setPlannedExamCount(pkg.planned_exam_count);
    setPriceBdt(pkg.price_bdt);
    setDescription(pkg.description ?? "");
    setIsActive(pkg.is_active);
    setMsg(null);
    setErr(null);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function saveWhatsApp(e: React.FormEvent) {
    e.preventDefault();
    setWaSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/packages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsappNumber }),
      });
      if (res.ok) {
        setMsg("WhatsApp নম্বর সংরক্ষণ হয়েছে।");
      }
    } finally {
      setWaSaving(false);
    }
  }

  async function handleSavePackage(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setSavingPkg(true);

    const payload = {
      title,
      prepFocus,
      subjects,
      plannedExamCount: Number(plannedExamCount),
      priceBdt: Number(priceBdt),
      description: description || null,
      isActive,
    };

    try {
      const url = editingId
        ? `/api/admin/packages/${editingId}`
        : "/api/admin/packages";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.message ?? "প্যাকেজ সংরক্ষণ করা যায়নি।");
        return;
      }
      setMsg(
        editingId
          ? `"${data.package.title}" প্যাকেজ আপডেট হয়েছে।`
          : `"${data.package.title}" প্যাকেজ তৈরি হয়েছে।`
      );
      resetForm();
      await loadPackages();
    } finally {
      setSavingPkg(false);
    }
  }

  async function toggleActive(pkg: AdminPackage) {
    await fetch(`/api/admin/packages/${pkg.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: pkg.title,
        prepFocus: pkg.prep_focus,
        subjects: pkg.subjects,
        plannedExamCount: pkg.planned_exam_count,
        priceBdt: pkg.price_bdt,
        description: pkg.description,
        isActive: !pkg.is_active,
      }),
    });
    await loadPackages();
  }

  async function deletePackage(id: string) {
    await fetch(`/api/admin/packages/${id}`, { method: "DELETE" });
    if (editingId === id) resetForm();
    await loadPackages();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#7C2D1D]">
          <Package className="h-6 w-6 text-[#9E3E28]" />
          এক্সাম প্যাকেজ ও WhatsApp পেমেন্ট সেটিংস
        </h1>
        <p className="mt-1 text-sm text-[#5C4D47]">
          JU A Full, JU A H.Math, JU A Physics, JU A Chemistry ইত্যাদি প্যাকেজ তৈরি ও আপডেট করুন এবং পেমেন্টের জন্য WhatsApp নম্বর সেট করুন।
        </p>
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

      {/* WhatsApp Payment Number */}
      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#7C2D1D]">
          <MessageCircle className="h-5 w-5 text-green-600" />
          পেমেন্টের জন্য WhatsApp নম্বর
        </h2>
        <p className="mt-1 text-xs text-[#5C4D47]">
          শিক্ষার্থীরা রেজিস্ট্রেশনের পর তাদের ID নম্বর সহ এই WhatsApp নম্বরে সরাসরি মেসেজ পাঠাতে পারবে।
        </p>
        <form onSubmit={saveWhatsApp} className="mt-3 flex flex-wrap gap-3">
          <input
            type="text"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            placeholder="যেমন: 8801712345678 বা 01712345678"
            className="min-w-[260px] flex-1 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={waSaving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-700"
          >
            <Save className="h-4 w-4" />
            {waSaving ? "সংরক্ষণ হচ্ছে..." : "নম্বর সংরক্ষণ করুন"}
          </button>
        </form>
      </section>

      {/* Create or Edit Package */}
      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#7C2D1D]">
            {editingId
              ? "প্যাকেজ সম্পাদনা করুন"
              : "নতুন এক্সাম প্যাকেজ তৈরি করুন"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E6DDD4] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#5C4D47]"
            >
              <X className="h-3.5 w-3.5" />
              বাতিল করুন
            </button>
          )}
        </div>

        <form onSubmit={handleSavePackage} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              প্যাকেজের নাম *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="যেমন: JU A Full / JU A Physics / JU A H.Math"
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              কিসের প্রস্তুতি *
            </label>
            <input
              required
              value={prepFocus}
              onChange={(e) => setPrepFocus(e.target.value)}
              placeholder="JU A Unit Admission Preparation"
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              কোন কোন বিষয়ের পরীক্ষা হবে *
            </label>
            <input
              required
              value={subjects}
              onChange={(e) => setSubjects(e.target.value)}
              placeholder="যেমন: Physics, Chemistry, Higher Math, Biology, Bangla, English"
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              মোট কতগুলো এক্সাম থাকবে *
            </label>
            <input
              type="number"
              min={1}
              max={500}
              required
              value={plannedExamCount}
              onChange={(e) => setPlannedExamCount(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              প্যাকেজ ফি (টাকা) *
            </label>
            <input
              type="number"
              min={0}
              required
              value={priceBdt}
              onChange={(e) => setPriceBdt(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#7C2D1D]">
              বিস্তারিত (ঐচ্ছিক)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="প্যাকেজে কী কী সুবিধা থাকছে তা লিখুন"
              className="mt-1 w-full rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#7C2D1D]">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#9E3E28]"
              />
              প্যাকেজটি সক্রিয় রাখুন
            </label>

            <button
              type="submit"
              disabled={savingPkg}
              className="inline-flex items-center gap-2 rounded-xl bg-[#9E3E28] px-5 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#7C2D1D]"
            >
              {editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {savingPkg
                ? "সংরক্ষণ হচ্ছে..."
                : editingId
                  ? "প্যাকেজ আপডেট করুন"
                  : "প্যাকেজ তৈরি করুন"}
            </button>
          </div>
        </form>
      </section>

      {/* Existing Packages */}
      <section className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#7C2D1D]">
          বিদ্যমান প্যাকেজসমূহ ({packages.length})
        </h2>
        <div className="mt-4 space-y-3">
          {packages.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E6DDD4] bg-[#FAF7F2] p-4 text-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-[#7C2D1D]">
                    {p.title}
                  </h3>
                  <span className="rounded-full bg-[#F5EBE6] px-2.5 py-0.5 text-xs font-bold text-[#9E3E28]">
                    ৳{p.price_bdt}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      p.is_active
                        ? "bg-green-100 text-green-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {p.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#5C4D47]">
                  <strong>প্রস্তুতি:</strong> {p.prep_focus} •{" "}
                  <strong>বিষয়:</strong> {p.subjects}
                </p>
                <p className="mt-0.5 text-xs text-[#5C4D47]">
                  পরিকল্পিত এক্সাম: {p.planned_exam_count}টি • তৈরি করা এক্সাম:{" "}
                  {p.createdExamCount}টি
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(p)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E6DDD4] bg-white px-3 py-1.5 text-xs font-bold text-[#7C2D1D] hover:bg-[#F5EBE6]"
                >
                  <Edit className="h-3.5 w-3.5" />
                  সম্পাদনা
                </button>
                <button
                  type="button"
                  onClick={() => void toggleActive(p)}
                  className="rounded-lg border border-[#E6DDD4] bg-white px-3 py-1.5 text-xs font-semibold text-[#7C2D1D]"
                >
                  {p.is_active ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"}
                </button>
                <button
                  type="button"
                  onClick={() => void deletePackage(p.id)}
                  className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
