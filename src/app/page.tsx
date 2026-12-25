"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  HelpCircle,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import type { HeroScenario } from "@/components/CartoonHero3D";
import {
  computeSettlementPlan,
  type ExpenseItem,
  type ExternalCredit,
} from "@/lib/mvp/settlement-math";
import type { MvpParseResult } from "@/lib/mvp/extractor";

const CartoonHero3D = dynamic(() => import("@/components/CartoonHero3D"), {
  ssr: false,
  loading: () => (
    <div className="h-56 w-full rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center text-xs text-slate-500">
      Loading 3D cartoon scene...
    </div>
  ),
});

const SAMPLE_SCENARIOS: Record<
  HeroScenario,
  { label: string; prompt: string; subtitle: string }
> = {
  trip: {
    label: "Friends Trip",
    subtitle: "Goa weekend · Hinglish + outside GPay credit",
    prompt:
      "Goa trip: Me paid 4200 hotel, Member A paid 1800 cab, Member B paid 1500 dinner. Member A already sent 1000 on GPay to Me.",
  },
  flatmates: {
    label: "Flatmates",
    subtitle: "Monthly rent, WiFi & maid · mixed payers",
    prompt:
      "Flatmates: Me paid 18000 rent, Member A paid 1200 wifi, Member B paid 3000 maid and groceries. Member B already paid 5000 cash to Me.",
  },
  colleagues: {
    label: "Office Lunch",
    subtitle: "Friday team lunch · quick same-week wrap-up",
    prompt:
      "Friday lunch: Me paid 2400 pizza, Member A paid 600 coffee. Member C didn't have coffee.",
  },
};

export default function HomePage() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [scenario, setScenario] = useState<HeroScenario>("trip");
  const [use2DFallback, setUse2DFallback] = useState(false);

  const [rawNotes, setRawNotes] = useState(SAMPLE_SCENARIOS.trip.prompt);
  const [parsing, setParsing] = useState(false);
  const [parseResult, setParseResult] = useState<MvpParseResult | null>(null);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [credits, setCredits] = useState<ExternalCredit[]>([]);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefersReducedMotion) setUse2DFallback(true);
  }, [prefersReducedMotion]);

  const liveSettlement = useMemo(() => {
    if (expenses.length === 0) return null;
    return computeSettlementPlan(expenses, credits);
  }, [expenses, credits]);

  async function runParse(inputText = rawNotes) {
    setParsing(true);
    setError(null);
    setCopied(false);
    try {
      const res = await fetch("/api/mvp/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawNotes: inputText }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not parse expenses");
        return;
      }
      setParseResult(json);
      setExpenses(json.extracted.expenses);
      setCredits(json.extracted.externalCredits);
    } catch {
      setError("Network error while parsing.");
    } finally {
      setParsing(false);
    }
  }

  function selectScenario(next: HeroScenario) {
    setScenario(next);
    const prompt = SAMPLE_SCENARIOS[next].prompt;
    setRawNotes(prompt);
    void runParse(prompt);
  }

  function toggleSettledOutside(id: string) {
    setExpenses((prev) =>
      prev.map((e) =>
        e.id === id ? { ...e, settledOutside: !e.settledOutside } : e
      )
    );
  }

  function copyClosureSummary() {
    if (!parseResult || !liveSettlement) return;
    const transfersText =
      liveSettlement.transfers.length === 0
        ? "All balances are settled (₹0 pending)."
        : liveSettlement.transfers
            .map((t) => `- ${t.from} → ${t.to}: ₹${t.amountInr}`)
            .join("\n");

    const text = `${parseResult.extracted.neutralClosureNote}\n\nVerified Transfers:\n${transfersText}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-8 py-2">
      {/* Hero with 3D Cartoon Characters + 2D Fallback */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm grid gap-6 lg:grid-cols-2 items-center">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 border border-teal-200">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Native 7-Day Settlement Wrap-Up MVP
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Turn Messy Group Bills into Calm, Auditable 7-Day Closure
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Paste trip, flatmate, or lunch notes in English or Hinglish.
            SettleLoop structures splits, credits outside UPI payments, and
            proves every rupee in code—with zero automated nudges or payment
            access.
          </p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(SAMPLE_SCENARIOS) as HeroScenario[]).map((key) => (
              <button
                key={key}
                onClick={() => selectScenario(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  scenario === key
                    ? "bg-teal-700 text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                Try {SAMPLE_SCENARIOS[key].label} (&lt;60s)
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {use2DFallback ? (
            <div className="h-56 w-full rounded-xl border border-slate-200 bg-gradient-to-b from-slate-100 to-teal-50 p-4 flex flex-col items-center justify-center text-center">
              <div className="flex items-end gap-4">
                {["Me", "Member A", "Member B"].map((m, idx) => (
                  <motion.div
                    key={m}
                    animate={
                      prefersReducedMotion ? undefined : { y: [0, -6, 0] }
                    }
                    transition={{
                      repeat: Infinity,
                      duration: 2.2,
                      delay: idx * 0.35,
                    }}
                    className="flex flex-col items-center"
                  >
                    <div className="h-10 w-10 rounded-full bg-amber-300 border-2 border-slate-800 flex items-center justify-center text-xs font-bold">
                      {m === "Me" ? "Me" : m.slice(-1)}
                    </div>
                    <div
                      className={`mt-1 h-12 w-9 rounded-t-xl border-2 border-slate-800 ${
                        idx === 0
                          ? "bg-teal-700"
                          : idx === 1
                          ? "bg-orange-500"
                          : "bg-blue-600"
                      }`}
                    />
                  </motion.div>
                ))}
              </div>
              <p className="mt-3 text-xs font-medium text-slate-700">
                2D Cartoon Mode · {SAMPLE_SCENARIOS[scenario].subtitle}
              </p>
            </div>
          ) : (
            <CartoonHero3D
              scenario={scenario}
              reducedMotion={prefersReducedMotion}
            />
          )}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{SAMPLE_SCENARIOS[scenario].subtitle}</span>
            <button
              onClick={() => setUse2DFallback((v) => !v)}
              className="underline hover:text-slate-800"
            >
              {use2DFallback ? "Switch to 3D Cartoon" : "Use 2D Fallback"}
            </button>
          </div>
        </div>
      </section>

      {/* Main AI-Native Workspace */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <Wand2 className="h-4 w-4 text-teal-700" />
              1. Paste Messy Expense Notes
            </h2>
            <span className="text-[11px] font-medium text-slate-500">
              No login required
            </span>
          </div>
          <textarea
            rows={5}
            value={rawNotes}
            onChange={(e) => setRawNotes(e.target.value)}
            placeholder="Paste trip or flatmate notes in English, Hindi, or Hinglish..."
            className="w-full rounded-xl border border-slate-300 p-3 text-sm"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => void runParse()}
              disabled={parsing || !rawNotes.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {parsing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Structuring...
                </>
              ) : (
                <>
                  Structure &amp; Verify Math
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
            <span className="text-xs text-slate-500 inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
              PII masked pre-LLM
            </span>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
              {error}
            </div>
          )}

          {/* Why AI Earns Its Place */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1">
            <div className="font-semibold text-slate-900">
              Why AI genuinely earns its place here:
            </div>
            <p>
              A non-AI form forces users to manually enter 6–10 fields per bill
              and calculate partial UPI offsets. The LLM converts messy Hinglish
              notes into structured items and flags missing participants, while
              deterministic <strong>integer-paise code</strong> computes 100% of
              the money math.
            </p>
          </div>
        </div>

        {/* Result Screen: Clear & Calm */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-5">
          {!parseResult || !liveSettlement ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Click <strong>Try Friends Trip (&lt;60s)</strong> or{" "}
              <strong>Structure &amp; Verify Math</strong> to see the live
              structured breakdown and auditable transfers.
            </div>
          ) : (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-xs font-semibold uppercase text-teal-700">
                    {parseResult.extracted.groupContext} · Provider:{" "}
                    {parseResult.provider}
                  </span>
                  <h2 className="text-lg font-bold text-slate-900">
                    Auditable Settlement Plan (₹{liveSettlement.totalSpendInr}{" "}
                    total)
                  </h2>
                </div>
                <div className="rounded-lg bg-teal-50 border border-teal-200 px-3 py-1.5 text-xs font-semibold text-teal-900">
                  Closure Progress: {liveSettlement.completionPct}%
                </div>
              </div>

              {parseResult.extracted.clarifyingQuestion && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 flex items-start gap-2">
                  <HelpCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                  <div>
                    <strong>Clarifying check:</strong>{" "}
                    {parseResult.extracted.clarifyingQuestion}
                  </div>
                </div>
              )}

              {/* Extracted Line Items with Mark Settled Outside */}
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase text-slate-500">
                  Structured Line Items (Tap to mark settled outside)
                </div>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="flex items-center justify-between px-3 py-2.5 text-xs"
                    >
                      <div>
                        <span
                          className={`font-semibold ${
                            exp.settledOutside
                              ? "line-through text-slate-400"
                              : "text-slate-900"
                          }`}
                        >
                          {exp.title}
                        </span>{" "}
                        <span className="text-slate-500">
                          · ₹{exp.amountInr} paid by {exp.paidBy} (split:{" "}
                          {exp.splitAmong.join(", ")})
                        </span>
                      </div>
                      <button
                        onClick={() => toggleSettledOutside(exp.id)}
                        className={`rounded px-2.5 py-1 font-semibold ${
                          exp.settledOutside
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {exp.settledOutside ? "Settled" : "Mark Settled"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Verified Minimum Transfers */}
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase text-slate-500">
                  Code-Verified Transfers (After Outside UPI Credits)
                </div>
                {liveSettlement.transfers.length === 0 ? (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    All balances are fully settled!
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {liveSettlement.transfers.map((t, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-teal-200 bg-teal-50/50 px-3 py-2.5 text-sm font-semibold text-slate-900 flex items-center justify-between"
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

              {/* Copy-Ready Neutral Closure Summary */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Optional Neutral Group Wrap-Up (User-Copied Only)
                  </span>
                  <button
                    onClick={copyClosureSummary}
                    className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Copy className="h-3 w-3" />
                    {copied ? "Copied!" : "Copy Summary"}
                  </button>
                </div>
                <p className="text-xs text-slate-600">
                  {parseResult.extracted.neutralClosureNote}
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </section>

      <div className="flex flex-wrap gap-3 text-xs text-slate-600">
        <Link href="/discovery" className="underline hover:text-slate-900">
          Go to Phase 1: AI Discovery Engine →
        </Link>
        <Link href="/research" className="underline hover:text-slate-900">
          Go to Phase 2: Research &amp; Problem →
        </Link>
        <Link href="/metrics" className="underline hover:text-slate-900">
          Go to Phase 6: Success Metrics &amp; Risks →
        </Link>
      </div>
    </div>
  );
}
