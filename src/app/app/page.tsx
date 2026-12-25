"use client";

import React, { useMemo, useState } from "react";
import {
  computeSettlementPlan,
  type ExpenseItem,
  type ExternalCredit,
} from "@/lib/mvp/settlement-math";
import {
  extractExpensesFallback,
  type MvpParseResult,
} from "@/lib/mvp/extractor";
import { maskPersonalData } from "@/lib/discovery/masker";

type SampleKey = "trip" | "flatmates" | "lunch";

const SAMPLES: Record<SampleKey, { label: string; text: string }> = {
  trip: {
    label: "Goa trip",
    text: "Goa trip: Me paid 4200 hotel, Member A paid 1800 cab, Member B paid 1500 dinner. Member A already sent 1000 on GPay to Me.",
  },
  flatmates: {
    label: "Flatmates",
    text: "Flatmates: Me paid 18000 rent, Member A paid 1200 wifi, Member B paid 3000 maid and groceries. Member B already paid 5000 cash to Me.",
  },
  lunch: {
    label: "Office lunch",
    text: "Friday lunch: Me paid 2400 pizza, Member A paid 600 coffee. Member C didn't have coffee.",
  },
};

export default function AppFlowPage() {
  const [step, setStep] = useState<"paste" | "loading" | "check" | "result">(
    "paste"
  );
  const [rawNotes, setRawNotes] = useState(SAMPLES.trip.text);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [provider, setProvider] = useState<string>("");
  const [redactionsCount, setRedactionsCount] = useState<number>(0);
  const [clarifyingQuestion, setClarifyingQuestion] = useState<string | null>(
    null
  );
  const [clarifyingAnswer, setClarifyingAnswer] = useState("");
  const [neutralNote, setNeutralNote] = useState("");

  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [credits, setCredits] = useState<ExternalCredit[]>([]);
  const [editing, setEditing] = useState(false);

  // Per-payment "Mark as paid outside" state keyed by transfer index
  const [paidTransfers, setPaidTransfers] = useState<Record<number, boolean>>(
    {}
  );
  const [copied, setCopied] = useState(false);

  const settlement = useMemo(() => {
    if (expenses.length === 0) return null;
    return computeSettlementPlan(expenses, credits);
  }, [expenses, credits]);

  const stepLabels: Record<typeof step, string> = {
    paste: "Step 1 of 3: Paste",
    loading: "Step 1 of 3: Paste",
    check: "Step 2 of 3: Check",
    result: "Step 3 of 3: Settle",
  };

  async function handleReadNotes(input = rawNotes) {
    if (!input.trim()) return;
    setErrorMsg(null);
    setStep("loading");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const res = await fetch("/api/mvp/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawNotes: input }),
        signal: controller.signal,
      });
      const json = (await res.json()) as MvpParseResult & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Could not read those notes.");
      }

      setProvider(json.provider);
      setRedactionsCount(json.redactionsCount);
      setClarifyingQuestion(json.extracted.clarifyingQuestion);
      setClarifyingAnswer("");
      setNeutralNote(json.extracted.neutralClosureNote);
      setExpenses(json.extracted.expenses);
      setCredits(json.extracted.externalCredits);
      setPaidTransfers({});
      setEditing(false);
      setStep("check");
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setErrorMsg(
        isAbort
          ? "The request timed out. You can retry or use instant offline mode."
          : err instanceof Error
          ? err.message
          : "Something went wrong while reading your notes."
      );
      setStep("paste");
    } finally {
      clearTimeout(timeout);
    }
  }

  function handleOfflineFallback() {
    const masked = maskPersonalData(rawNotes);
    const fallback = extractExpensesFallback(masked.maskedText);
    setProvider("rules_fallback");
    setRedactionsCount(masked.redactionsCount);
    setClarifyingQuestion(fallback.clarifyingQuestion);
    setClarifyingAnswer("");
    setNeutralNote(fallback.neutralClosureNote);
    setExpenses(fallback.expenses);
    setCredits(fallback.externalCredits);
    setPaidTransfers({});
    setEditing(false);
    setErrorMsg(null);
    setStep("check");
  }

  function updateExpense(id: string, patch: Partial<ExpenseItem>) {
    setExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch } : e))
    );
  }

  function updateCredit(idx: number, patch: Partial<ExternalCredit>) {
    setCredits((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, ...patch } : c))
    );
  }

  function copySummary() {
    if (!settlement) return;
    const lines =
      settlement.transfers.length === 0
        ? "All shares are settled (₹0 pending)."
        : settlement.transfers
            .map((t, i) => {
              const paidTag = paidTransfers[i] ? " (paid outside)" : "";
              return `• ${t.from} pays ${t.to} ₹${t.amountInr}${paidTag}`;
            })
            .join("\n");

    const text = `${neutralNote}\n\n${lines}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const paidCount = settlement
    ? settlement.transfers.filter((_, i) => Boolean(paidTransfers[i])).length
    : 0;

  const totalTransfers = settlement?.transfers.length ?? 0;

  const resultHeadline = (() => {
    if (!settlement) return "Verified wrap-up";
    if (settlement.transfers.length === 0) return "Everyone is settled";
    if (paidCount === totalTransfers && totalTransfers > 0) {
      return "All payments marked paid outside";
    }
    const uniqueDebtors = Array.from(
      new Set(settlement.transfers.map((t) => t.from))
    );
    if (uniqueDebtors.length === 1) {
      const totalOwed = settlement.transfers.reduce(
        (sum, t) => sum + t.amountInr,
        0
      );
      return `${uniqueDebtors[0]} owes ₹${totalOwed.toLocaleString("en-IN")}`;
    }
    return `Total ₹${settlement.totalSpendInr.toLocaleString("en-IN")} wrap-up`;
  })();

  return (
    <div className="min-h-[820px] bg-[#F5F6FD] text-[#161A3A] px-6 py-6">
      <div className="mx-auto max-w-[760px] flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold text-[#3438B8]">{stepLabels[step]}</div>
          {provider && step !== "paste" && (
            <span className="text-sm text-[#464B6B]">
              {provider === "rules_fallback"
                ? "Offline rules mode"
                : `AI (${provider}) + code maths`}{" "}
              · {redactionsCount} PII masked
            </span>
          )}
        </div>

        {/* Error banner with Retry & Fallback */}
        {errorMsg && step === "paste" && (
          <div className="rounded-[24px] border-2 border-[#F08A3C] bg-white p-6 flex flex-col gap-3">
            <p className="font-semibold text-[#A84B0C]">{errorMsg}</p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleReadNotes()}
                className="min-h-[44px] rounded-full bg-[#3438B8] px-6 font-semibold text-white hover:bg-[#232680] cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={handleOfflineFallback}
                className="min-h-[44px] rounded-full border-2 border-[#3438B8] bg-white px-6 font-semibold text-[#3438B8] hover:bg-[#F5F6FD] cursor-pointer"
              >
                Use offline mode
              </button>
            </div>
          </div>
        )}

        {/* STEP 1: PASTE */}
        {step === "paste" && (
          <div className="rounded-[24px] bg-white p-6 sm:p-8 flex flex-col gap-5 shadow-sm">
            <h1 className="font-display text-3xl sm:text-[36px] font-bold text-[#161A3A]">
              What did everyone pay?
            </h1>

            <div className="flex flex-wrap gap-2">
              {(Object.keys(SAMPLES) as SampleKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRawNotes(SAMPLES[key].text)}
                  className="rounded-full border border-[#C3C7F4] bg-[#F5F6FD] px-4 py-2 text-sm font-semibold text-[#3438B8] hover:bg-[#DFE1FB] cursor-pointer"
                >
                  {SAMPLES[key].label}
                </button>
              ))}
            </div>

            <label htmlFor="notes" className="font-semibold text-[#161A3A]">
              Your trip notes
            </label>
            <textarea
              id="notes"
              rows={4}
              value={rawNotes}
              onChange={(e) => setRawNotes(e.target.value)}
              placeholder="Paste messy trip, flatmate, or lunch notes in English or Hinglish..."
              className="w-full rounded-[16px] border-2 border-[#C3C7F4] p-4 text-base sm:text-[18px] text-[#161A3A] focus:border-[#3438B8] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleReadNotes()}
              disabled={!rawNotes.trim()}
              className="min-h-[52px] rounded-full bg-[#3438B8] px-8 font-semibold text-white hover:bg-[#232680] disabled:opacity-50 cursor-pointer"
            >
              Read my notes
            </button>
            <p className="text-xs text-[#464B6B]">
              <strong>Why AI here:</strong> A non-AI form forces manual fields
              per bill and misses messy Hinglish notes or partial exclusions; AI
              structures them while code computes exact paise.
            </p>
          </div>
        )}

        {/* LOADING */}
        {step === "loading" && (
          <div className="rounded-[24px] bg-white px-8 py-16 text-center shadow-sm flex flex-col items-center gap-4">
            <svg viewBox="0 0 200 90" width="200" aria-hidden="true">
              <circle
                cx="40"
                cy="50"
                r="24"
                fill="#3438B8"
                className="animate-hop-1"
              />
              <circle
                cx="100"
                cy="50"
                r="24"
                fill="#F08A3C"
                className="animate-hop-2"
              />
              <circle
                cx="160"
                cy="50"
                r="24"
                fill="#138A7E"
                className="animate-hop-3"
              />
            </svg>
            <div role="status" className="text-[20px] font-semibold text-[#161A3A]">
              Reading your notes…
            </div>
          </div>
        )}

        {/* STEP 2: CHECK */}
        {step === "check" && (
          <div className="rounded-[24px] bg-white p-6 sm:p-8 flex flex-col gap-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="font-display text-3xl sm:text-[36px] font-bold text-[#161A3A]">
                Is this right?
              </h1>
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="text-sm font-semibold text-[#3438B8] underline cursor-pointer"
              >
                {editing ? "Done editing" : "Edit details"}
              </button>
            </div>

            {clarifyingQuestion && (
              <div className="rounded-[16px] bg-[#FEF3C7] p-4 flex flex-col gap-2">
                <div className="text-sm font-semibold text-[#A84B0C]">
                  Quick check: {clarifyingQuestion}
                </div>
                <input
                  value={clarifyingAnswer}
                  onChange={(e) => setClarifyingAnswer(e.target.value)}
                  placeholder="Optional note (e.g. everyone except Member C)"
                  className="rounded-xl border border-[#F08A3C] bg-white px-3 py-2 text-sm text-[#161A3A]"
                />
              </div>
            )}

            {expenses.map((exp) =>
              editing ? (
                <div
                  key={exp.id}
                  className="grid gap-2 sm:grid-cols-12 rounded-[16px] bg-[#F5F6FD] p-4"
                >
                  <label className="sm:col-span-4 text-xs font-medium text-[#464B6B]">
                    Item
                    <input
                      value={exp.title}
                      onChange={(e) =>
                        updateExpense(exp.id, { title: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-[#C3C7F4] bg-white px-3 py-2 text-sm text-[#161A3A]"
                    />
                  </label>
                  <label className="sm:col-span-2 text-xs font-medium text-[#464B6B]">
                    Amount (₹)
                    <input
                      type="number"
                      min={0}
                      value={exp.amountInr}
                      onChange={(e) =>
                        updateExpense(exp.id, {
                          amountInr: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#C3C7F4] bg-white px-3 py-2 text-sm font-semibold text-[#161A3A]"
                    />
                  </label>
                  <label className="sm:col-span-2 text-xs font-medium text-[#464B6B]">
                    Paid by
                    <input
                      value={exp.paidBy}
                      onChange={(e) =>
                        updateExpense(exp.id, { paidBy: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-[#C3C7F4] bg-white px-3 py-2 text-sm text-[#161A3A]"
                    />
                  </label>
                  <label className="sm:col-span-4 text-xs font-medium text-[#464B6B]">
                    Split among
                    <input
                      value={exp.splitAmong.join(", ")}
                      onChange={(e) =>
                        updateExpense(exp.id, {
                          splitAmong: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#C3C7F4] bg-white px-3 py-2 text-sm text-[#161A3A]"
                    />
                  </label>
                </div>
              ) : (
                <div
                  key={exp.id}
                  className="flex justify-between items-center gap-4 p-4 bg-[#F5F6FD] rounded-[16px]"
                >
                  <span>
                    {exp.title}, paid by {exp.paidBy}
                  </span>
                  <strong>₹{exp.amountInr.toLocaleString("en-IN")}</strong>
                </div>
              )
            )}

            {credits.map((c, idx) =>
              editing ? (
                <div
                  key={idx}
                  className="grid gap-2 sm:grid-cols-3 rounded-[16px] bg-[#E3F4F1] p-4"
                >
                  <label className="text-xs font-medium text-[#0C6B61]">
                    From
                    <input
                      value={c.from}
                      onChange={(e) =>
                        updateCredit(idx, { from: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-[#138A7E] bg-white px-3 py-2 text-sm text-[#161A3A]"
                    />
                  </label>
                  <label className="text-xs font-medium text-[#0C6B61]">
                    To
                    <input
                      value={c.to}
                      onChange={(e) => updateCredit(idx, { to: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#138A7E] bg-white px-3 py-2 text-sm text-[#161A3A]"
                    />
                  </label>
                  <label className="text-xs font-medium text-[#0C6B61]">
                    Amount (₹)
                    <input
                      type="number"
                      min={0}
                      value={c.amountInr}
                      onChange={(e) =>
                        updateCredit(idx, {
                          amountInr: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#138A7E] bg-white px-3 py-2 text-sm font-semibold text-[#161A3A]"
                    />
                  </label>
                </div>
              ) : (
                <div
                  key={idx}
                  className="flex justify-between items-center gap-4 p-4 bg-[#E3F4F1] rounded-[16px]"
                >
                  <span>
                    Already sent by {c.from} to {c.to}
                  </span>
                  <strong>₹{c.amountInr.toLocaleString("en-IN")}</strong>
                </div>
              )
            )}

            <div className="text-sm text-[#464B6B]">
              Split across{" "}
              {Array.from(
                new Set(expenses.flatMap((e) => e.splitAmong))
              ).join(", ")}
              .
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep("result")}
                className="min-h-[52px] rounded-full bg-[#3438B8] px-8 font-semibold text-white hover:bg-[#232680] cursor-pointer"
              >
                Yes, show who pays
              </button>
              <button
                type="button"
                onClick={() => setStep("paste")}
                className="min-h-[52px] rounded-full border-2 border-[#3438B8] bg-white px-8 font-semibold text-[#3438B8] hover:bg-[#F5F6FD] cursor-pointer"
              >
                Back
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: RESULT */}
        {step === "result" && settlement && (
          <div className="rounded-[24px] bg-white p-6 sm:p-8 flex flex-col gap-4 shadow-sm">
            <h1 className="font-display text-3xl sm:text-[36px] font-bold text-[#161A3A]">
              {resultHeadline}
            </h1>

            {settlement.transfers.length === 0 ? (
              <div className="rounded-[16px] bg-[#E3F4F1] p-5 text-[18px] font-semibold text-[#0C6B61]">
                Everyone is square (₹0 pending).
              </div>
            ) : (
              settlement.transfers.map((t, idx) => {
                const isPaid = Boolean(paidTransfers[idx]);
                return (
                  <div
                    key={idx}
                    className={`rounded-[16px] p-5 flex flex-wrap items-center justify-between gap-3 ${
                      isPaid
                        ? "bg-[#E3F4F1] text-[#0C6B61]"
                        : "bg-[#161A3A] text-white"
                    }`}
                  >
                    <span className="text-[20px] font-semibold">
                      {t.from} pays {t.to} ₹{t.amountInr.toLocaleString("en-IN")}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPaidTransfers((prev) => ({
                          ...prev,
                          [idx]: !prev[idx],
                        }))
                      }
                      className={`min-h-[40px] rounded-full px-5 text-sm font-semibold cursor-pointer ${
                        isPaid
                          ? "bg-white text-[#0C6B61] border border-[#138A7E]"
                          : "bg-[#3438B8] text-white hover:bg-[#232680]"
                      }`}
                    >
                      {isPaid ? "Undo" : "Mark as paid outside"}
                    </button>
                  </div>
                );
              })
            )}

            <div className="text-sm sm:text-base text-[#464B6B] space-y-1">
              <p>
                Total ₹{settlement.totalSpendInr.toLocaleString("en-IN")}.{" "}
                {settlement.auditLines.join(" ")}
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={copySummary}
                className="min-h-[52px] rounded-full bg-[#3438B8] px-8 font-semibold text-white hover:bg-[#232680] cursor-pointer"
              >
                {copied ? "Copied summary" : "Copy summary"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep("paste");
                  setPaidTransfers({});
                }}
                className="min-h-[52px] rounded-full border-2 border-[#3438B8] bg-white px-8 font-semibold text-[#3438B8] hover:bg-[#F5F6FD] cursor-pointer"
              >
                Start again
              </button>
            </div>

            {paidCount > 0 && (
              <div role="status" className="font-semibold text-[#0C6B61]">
                {paidCount === totalTransfers
                  ? "All payments recorded as paid outside the app."
                  : `${paidCount} of ${totalTransfers} payment(s) recorded as paid outside the app.`}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
