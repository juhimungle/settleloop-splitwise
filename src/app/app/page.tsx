"use client";

import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  Pencil,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  computeSettlementPlan,
  type ExpenseItem,
  type ExternalCredit,
} from "@/lib/mvp/settlement-math";
import { extractExpensesFallback, type MvpParseResult } from "@/lib/mvp/extractor";
import { maskPersonalData } from "@/lib/discovery/masker";

type SampleKey = "trip" | "flatmates" | "lunch";

const SAMPLES: Record<SampleKey, { label: string; hint: string; text: string }> = {
  trip: {
    label: "Friends Trip",
    hint: "3 friends · Hinglish + GPay credit",
    text: "Goa trip: Me paid 4200 hotel, Member A paid 1800 cab, Member B paid 1500 dinner. Member A already sent 1000 on GPay to Me.",
  },
  flatmates: {
    label: "Flatmates",
    hint: "Monthly rent, WiFi & maid",
    text: "Flatmates: Me paid 18000 rent, Member A paid 1200 wifi, Member B paid 3000 maid and groceries. Member B already paid 5000 cash to Me.",
  },
  lunch: {
    label: "Office Lunch",
    hint: "Team lunch · partial exclusion",
    text: "Friday lunch: Me paid 2400 pizza, Member A paid 600 coffee. Member C didn't have coffee.",
  },
};

const LOADING_STAGES = [
  "Masking personal details...",
  "Structuring bills & outside payments...",
  "Computing exact paise transfers...",
];

export default function GuidedToolPage() {
  const prefersReducedMotion = useReducedMotion() ?? false;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rawNotes, setRawNotes] = useState(SAMPLES.trip.text);
  const [loading, setLoading] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [parseMeta, setParseMeta] = useState<{
    provider: string;
    redactionsCount: number;
    clarifyingQuestion: string | null;
    neutralClosureNote: string;
  } | null>(null);

  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [credits, setCredits] = useState<ExternalCredit[]>([]);
  const [clarifyingAnswer, setClarifyingAnswer] = useState("");
  const [showCalcProof, setShowCalcProof] = useState(false);
  const [copied, setCopied] = useState(false);

  const settlement = useMemo(() => {
    if (expenses.length === 0) return null;
    return computeSettlementPlan(expenses, credits);
  }, [expenses, credits]);

  async function handleAnalyze(inputText = rawNotes) {
    if (!inputText.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    setStageIdx(0);

    const t1 = setTimeout(() => setStageIdx(1), 450);
    const t2 = setTimeout(() => setStageIdx(2), 1100);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const res = await fetch("/api/mvp/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawNotes: inputText }),
        signal: controller.signal,
      });
      const json = (await res.json()) as MvpParseResult & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Could not process those notes.");
      }

      setParseMeta({
        provider: json.provider,
        redactionsCount: json.redactionsCount,
        clarifyingQuestion: json.extracted.clarifyingQuestion,
        neutralClosureNote: json.extracted.neutralClosureNote,
      });
      setExpenses(json.extracted.expenses);
      setCredits(json.extracted.externalCredits);
      setClarifyingAnswer("");
      setStep(2);
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setErrorMsg(
        isAbort
          ? "The request took too long. You can retry or use the instant offline mode."
          : err instanceof Error
          ? err.message
          : "Something went wrong while structuring your notes."
      );
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(timeout);
      setLoading(false);
    }
  }

  function handleOfflineFallback() {
    const masked = maskPersonalData(rawNotes);
    const fallback = extractExpensesFallback(masked.maskedText);
    setParseMeta({
      provider: "rules_fallback",
      redactionsCount: masked.redactionsCount,
      clarifyingQuestion: fallback.clarifyingQuestion,
      neutralClosureNote: fallback.neutralClosureNote,
    });
    setExpenses(fallback.expenses);
    setCredits(fallback.externalCredits);
    setErrorMsg(null);
    setStep(2);
  }

  function updateExpense(id: string, patch: Partial<ExpenseItem>) {
    setExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch } : e))
    );
  }

  function updateCredit(idx: number, amountInr: number) {
    setCredits((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, amountInr } : c))
    );
  }

  function copySummary() {
    if (!settlement || !parseMeta) return;
    const lines =
      settlement.transfers.length === 0
        ? "All shares are marked settled (₹0 pending)."
        : settlement.transfers
            .map((t) => `• ${t.from} → ${t.to}: ₹${t.amountInr}`)
            .join("\n");

    const note = `${parseMeta.neutralClosureNote}\n\nVerified wrap-up:\n${lines}`;
    navigator.clipboard.writeText(note);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header + 3-Step Progress Bar */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Group Expense Wrap-Up
          </h1>
          <span className="text-xs font-medium text-slate-600 inline-flex items-center gap-1">
            <ShieldCheck className="h-4 w-4 text-teal-700" />
            PII masked pre-AI
          </span>
        </div>

        <nav aria-label="Progress" className="grid grid-cols-3 gap-2">
          {[
            [1, "1. Paste notes"],
            [2, "2. Check split"],
            [3, "3. Wrap up"],
          ].map(([num, label]) => {
            const active = step === num;
            const done = step > Number(num);
            return (
              <button
                key={String(num)}
                type="button"
                disabled={Number(num) > 1 && expenses.length === 0}
                onClick={() => setStep(num as 1 | 2 | 3)}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs sm:text-sm font-semibold transition ${
                  active
                    ? "border-teal-700 bg-teal-700 text-white"
                    : done
                    ? "border-teal-300 bg-teal-50 text-teal-900"
                    : "border-[#E7E2D8] bg-white text-slate-500 disabled:opacity-50"
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* LOADING STATE: Short Cartoon Loader + Real Stages + Skeleton */}
      {loading && (
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-4">
            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
              transition={{ repeat: Infinity, duration: 1.1 }}
              className="h-12 w-12 shrink-0 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center"
              aria-hidden="true"
            >
              <svg viewBox="0 0 40 40" className="h-8 w-8">
                <circle cx="20" cy="20" r="14" fill="#FDBA74" />
                <circle cx="15" cy="18" r="2.2" fill="#0F172A" />
                <circle cx="25" cy="18" r="2.2" fill="#0F172A" />
                <path
                  d="M15 24 Q20 28 25 24"
                  stroke="#0F172A"
                  strokeWidth="2"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </motion.div>
            <div>
              <p className="font-semibold text-slate-900">
                {LOADING_STAGES[stageIdx]}
              </p>
              <p className="text-xs text-slate-600">
                Step {stageIdx + 1} of {LOADING_STAGES.length} · Computing
                money math in code
              </p>
            </div>
          </div>

          <div className="space-y-3 animate-pulse">
            <div className="h-10 rounded-xl bg-slate-100" />
            <div className="h-10 rounded-xl bg-slate-100 w-5/6" />
            <div className="h-10 rounded-xl bg-slate-100 w-2/3" />
          </div>
        </div>
      )}

      {/* ERROR / RETRY / FALLBACK STATE */}
      {errorMsg && !loading && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 space-y-3">
          <p className="text-sm font-semibold text-rose-900">{errorMsg}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleAnalyze()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
            <button
              type="button"
              onClick={handleOfflineFallback}
              className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100"
            >
              Use Instant Offline Mode
            </button>
          </div>
        </div>
      )}

      {/* STEP 1: PASTE NOTES OR PICK A SAMPLE */}
      {!loading && step === 1 && (
        <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              Step 1: Paste notes or pick a sample
            </h2>
            <p className="text-sm text-slate-600">
              Works in English or Hinglish. Avoid real phone numbers or UPI
              IDs—any detected details are masked automatically.
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(SAMPLES) as SampleKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setRawNotes(SAMPLES[key].text);
                  void handleAnalyze(SAMPLES[key].text);
                }}
                className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-3 text-left hover:border-teal-600 transition"
              >
                <div className="text-sm font-semibold text-slate-900">
                  {SAMPLES[key].label}
                </div>
                <div className="text-xs text-slate-600">
                  {SAMPLES[key].hint}
                </div>
              </button>
            ))}
          </div>

          <textarea
            rows={5}
            aria-label="Group expense notes"
            value={rawNotes}
            onChange={(e) => setRawNotes(e.target.value)}
            placeholder="e.g. Goa trip: Me paid 4200 hotel, Member A paid 1800 cab..."
            className="w-full rounded-xl border border-slate-300 p-3.5 text-sm sm:text-base focus:border-teal-700 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void handleAnalyze()}
              disabled={!rawNotes.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              Continue to Step 2
              <ArrowRight className="h-4 w-4" />
            </button>
            <span className="text-xs text-slate-500">
              No login required · Never contacts anyone
            </span>
          </div>
        </section>
      )}

      {/* STEP 2: CHECK & EDIT PEOPLE, PAYERS, AMOUNTS, CLARIFYING QUESTION */}
      {!loading && step === 2 && (
        <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Step 2: Check &amp; edit the split
              </h2>
              <p className="text-xs text-slate-600">
                Parsed via {parseMeta?.provider} ·{" "}
                {parseMeta?.redactionsCount ?? 0} PII redaction(s) applied
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Edit raw notes
            </button>
          </div>

          {parseMeta?.clarifyingQuestion && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2">
              <div className="flex items-start gap-2 text-sm font-semibold text-amber-950">
                <HelpCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{parseMeta.clarifyingQuestion}</span>
              </div>
              <input
                value={clarifyingAnswer}
                onChange={(e) => setClarifyingAnswer(e.target.value)}
                placeholder="Optional note (e.g. Everyone joined except Member C on coffee)"
                className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs"
              />
            </div>
          )}

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Pencil className="h-3.5 w-3.5" />
              Line items (edit any field)
            </h3>
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="grid gap-2.5 sm:grid-cols-12 rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-3"
              >
                <label className="sm:col-span-4 text-[11px] font-medium text-slate-600">
                  <span className="block sm:hidden mb-1">Item</span>
                  <input
                    aria-label="Expense title"
                    value={exp.title}
                    onChange={(e) => updateExpense(exp.id, { title: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900"
                  />
                </label>
                <label className="sm:col-span-2 text-[11px] font-medium text-slate-600">
                  <span className="block sm:hidden mb-1">Amount (₹)</span>
                  <input
                    aria-label="Amount in INR"
                    type="number"
                    min={0}
                    value={exp.amountInr}
                    onChange={(e) =>
                      updateExpense(exp.id, {
                        amountInr: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                  />
                </label>
                <label className="sm:col-span-2 text-[11px] font-medium text-slate-600">
                  <span className="block sm:hidden mb-1">Paid by</span>
                  <input
                    aria-label="Paid by"
                    value={exp.paidBy}
                    onChange={(e) => updateExpense(exp.id, { paidBy: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </label>
                <label className="sm:col-span-4 text-[11px] font-medium text-slate-600">
                  <span className="block sm:hidden mb-1">Split among</span>
                  <input
                    aria-label="Split among (comma separated)"
                    value={exp.splitAmong.join(", ")}
                    onChange={(e) =>
                      updateExpense(exp.id, {
                        splitAmong: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </label>
              </div>
            ))}
          </div>

          {credits.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Outside UPI / Cash Credits
              </h3>
              {credits.map((c, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/50 px-3 py-2 text-xs"
                >
                  <span>
                    <strong>{c.from}</strong> already paid{" "}
                    <strong>{c.to}</strong>
                  </span>
                  <input
                    aria-label="Outside payment amount"
                    type="number"
                    min={0}
                    value={c.amountInr}
                    onChange={(e) =>
                      updateCredit(idx, Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-28 rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-semibold"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800"
            >
              See Who Pays Whom
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: WHO PAYS WHOM, PROOF, MARK PAID OUTSIDE, COPY SUMMARY */}
      {!loading && step === 3 && settlement && (
        <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E2D8] pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Step 3: Verified wrap-up (₹{settlement.totalSpendInr} total)
              </h2>
              <p className="text-xs text-slate-600">
                All transfers computed in integer-paise code
              </p>
            </div>
            <div className="rounded-xl bg-teal-50 border border-teal-200 px-3 py-1.5 text-xs font-semibold text-teal-900">
              Settled: {settlement.completionPct}%
            </div>
          </div>

          {/* Transfers */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Who pays whom
            </h3>
            {settlement.transfers.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Every share is settled (₹0 pending).
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {settlement.transfers.map((t, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-teal-200 bg-[#F0FDFA] px-4 py-3 text-sm font-semibold text-slate-900"
                  >
                    <span>
                      {t.from} → {t.to}
                    </span>
                    <span className="text-teal-800">₹{t.amountInr}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mark paid outside toggles */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Mark items paid outside
            </h3>
            <div className="divide-y divide-slate-100 rounded-xl border border-[#E7E2D8]">
              {expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between px-3.5 py-2.5 text-xs sm:text-sm"
                >
                  <span
                    className={
                      exp.settledOutside
                        ? "line-through text-slate-400"
                        : "text-slate-800 font-medium"
                    }
                  >
                    {exp.title} (₹{exp.amountInr} · paid by {exp.paidBy})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateExpense(exp.id, {
                        settledOutside: !exp.settledOutside,
                      })
                    }
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      exp.settledOutside
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {exp.settledOutside ? "Paid outside" : "Mark paid"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* How it was calculated */}
          <div className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4 space-y-2">
            <button
              type="button"
              onClick={() => setShowCalcProof((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-semibold text-slate-800"
            >
              <span>How it was calculated (audit log)</span>
              {showCalcProof ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {showCalcProof && (
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 pt-1">
                {settlement.auditLines.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            )}
          </div>

          {/* Copy Neutral Summary */}
          <div className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                Neutral group summary (you copy &amp; share if you want)
              </span>
              <button
                type="button"
                onClick={copySummary}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "Copied" : "Copy summary"}
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {parseMeta?.neutralClosureNote}
            </p>
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to edit
            </button>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs font-semibold text-teal-800 underline"
            >
              Start another wrap-up
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
