"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  GitBranch,
  Loader2,
  MessageSquarePlus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import type { ResearchStoreData } from "@/lib/research/store";

const CANDIDATE_PROBLEMS = [
  {
    id: "P1_invisible_reconciliation",
    title: "P1: Cross-App UPI Settlement Blind Spot (Paid Outside, Still Open Inside)",
    segment: "Frequent group spenders (trips & flatmates) settling via UPI outside Splitwise",
    statement:
      "Users pay their share via GPay/PhonePe/cash outside the app, but never mark it settled inside Splitwise—or get confused by partial/multi-payer offsets—leaving balances artificially open past 7 days.",
    controllableLever:
      "AI-assisted user-provided reconciliation & clear closure summary without touching UPI rails or sending automated nudges.",
  },
  {
    id: "P2_social_friction_closure",
    title: "P2: Social Awkwardness & Waiting-for-Everyone Inertia",
    segment: "Post-trip friend groups & monthly flatmates (3–8 people)",
    statement:
      "Even when everyone sees the balance, payers wait for 'everyone to finish adding bills' and creditors avoid chasing friends because bringing up money feels awkward—pushing settlement beyond 7 days.",
    controllableLever:
      "Structured, neutral, user-initiated batch closure brief (no automated reminders/nudges) that turns messy group expenses into a clear, verifiable wrap-up.",
  },
  {
    id: "P3_balance_trust_and_messy_splits",
    title: "P3: Balance Doubt & Itemized Split Friction",
    segment: "Large-group dinners, trips, and shared households with unequal shares",
    statement:
      "Users hesitate to settle within 7 days when simplified debts or itemized splits look opaque or unfair, causing silent delays while people avoid questioning the math.",
    controllableLever:
      "Prompted LLM itemized-split structuring + deterministic, auditable per-person math explanation.",
  },
];

const INTERVIEW_QUESTIONS = [
  "Think back to the last time you shared an expense with a group in the past 3 months. Walk me through what happened from the moment someone paid to when (or if) it was settled.",
  "When you opened the app and saw the balance, what did you check first? Was there anything in the numbers you doubted or wanted to double-check?",
  "How did the actual payment happen (inside the app, UPI, cash, or something else), and what happened in the app afterwards?",
  "What did people say to each other outside the app (e.g., WhatsApp or in person) about the money owed—and what did you or others leave unsaid?",
  "For expenses that stayed open longer than a week, what stood in the way of closing them sooner?",
  "If you could change one thing about how your group wraps up shared expenses, what would make settling happen sooner without making things awkward?",
];

export default function ResearchPage() {
  const [store, setStore] = useState<ResearchStoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // Note form state
  const [respondentType, setRespondentType] = useState<
    "quick_settler" | "slow_settler" | "mixed"
  >("slow_settler");
  const [groupContext, setGroupContext] = useState<
    "trip" | "flatmates" | "colleagues" | "couples" | "family" | "friends_general"
  >("trip");
  const [channel, setChannel] = useState<"interview" | "survey">("interview");
  const [rawSummary, setRawSummary] = useState("");
  const [settlementBehavior, setSettlementBehavior] = useState("");
  const [keyQuote, setKeyQuote] = useState("");
  const [customProblem, setCustomProblem] = useState("");

  const loadResearch = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch("/api/research", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Research API returned HTTP ${res.status}`);
      }
      const json = (await res.json()) as ResearchStoreData;
      setStore(json);
      if (json.customProblemStatement) {
        setCustomProblem(json.customProblemStatement);
      }
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setLoadError(
        isAbort
          ? "Loading Research timed out. The server may be waking up."
          : err instanceof Error
          ? err.message
          : "Failed to load research data."
      );
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResearch();
  }, [loadResearch]);

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_note",
          respondentType,
          groupContext,
          channel,
          rawSummary,
          settlementBehavior,
          keyQuote,
        }),
      });
      if (res.ok) {
        setRawSummary("");
        setSettlementBehavior("");
        setKeyQuote("");
        setMsg("Real research note masked and saved.");
        await loadResearch();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleApproveProblem(problemId: string) {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve_problem",
          problemId,
          customStatement: customProblem || undefined,
        }),
      });
      if (res.ok) {
        setMsg("Problem statement approved for Phase 3 MVP design.");
        await loadResearch();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteNote(noteId: string) {
    await fetch("/api/research", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_note", noteId }),
    });
    await loadResearch();
  }

  if (loading && !store) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 flex flex-col items-center justify-center text-slate-600 gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
        <p className="text-sm font-medium">Loading Research Workspace...</p>
      </div>
    );
  }

  if (loadError && !store) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-16">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 space-y-3">
          <h1 className="text-lg font-bold text-rose-950">
            Could not load Research Workspace
          </h1>
          <p className="text-sm text-rose-900">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadResearch()}
            className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1112px] px-6 py-8 space-y-8 text-[#161A3A]">
      <div>
        <h1 className="font-display text-3xl sm:text-[40px] font-bold text-[#161A3A]">
          Metric Decomposition, User Research &amp; Problem Definition
        </h1>
        <p className="mt-2 text-base text-[#464B6B]">
          Breaking down the 7-day settlement metric, running non-leading
          interviews, and validating the core problem from real responses.
        </p>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          {msg}
        </div>
      )}

      {/* 1. Metric Decomposition */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <GitBranch className="h-5 w-5 text-teal-700" />
          1. Business Metric Decomposition
        </div>
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm">
          <span className="font-semibold text-slate-900">North Star:</span>{" "}
          % of shared expenses <strong>fully settled within 7 days</strong> of
          being added (every participant&apos;s share paid in-app or marked paid
          outside).
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-4 space-y-2">
            <h3 className="text-sm font-semibold text-teal-950">
              Product-Controllable Behaviors (In Scope)
            </h3>
            <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1.5">
              <li>
                <strong>Timely &amp; accurate capture:</strong> Adding messy/unequal
                bills right away instead of postponing to month-end.
              </li>
              <li>
                <strong>Balance trust &amp; auditability:</strong> Verifying how
                &ldquo;who owes whom&rdquo; was calculated without doubting simplified debts.
              </li>
              <li>
                <strong>External UPI reconciliation:</strong> Recording payments
                made via GPay/PhonePe/cash cleanly so expenses don&apos;t stay open.
              </li>
              <li>
                <strong>Batch closure readiness:</strong> Knowing when a trip/month
                is ready to wrap up without awkward manual chasing.
              </li>
            </ul>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Group-Dependent / External Factors (Context &amp; Segmentation)
            </h3>
            <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1.5">
              <li>
                <strong>Group type &amp; cadence:</strong> Trips (burst, end-of-trip
                wrap-up) vs. flatmates (monthly rent/utilities) vs. colleagues
                (same-day lunch).
              </li>
              <li>
                <strong>Group size &amp; amount:</strong> 2-person splits settle
                differently from 6-person trips; ₹200 vs. ₹15,000 changes urgency.
              </li>
              <li>
                <strong>Liquidity timing:</strong> Waiting for salary day (external).
              </li>
              <li>
                <strong>Forbidden levers (excluded):</strong> Automated nudges,
                monetary rewards/gamification, or modifying UPI rails.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 2. Non-Leading Interview & Survey Guide */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <ClipboardList className="h-5 w-5 text-teal-700" />
          2. Non-Leading Survey &amp; 5–6 User Interview Guide
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <span>
            <strong>Screener &amp; Privacy Rule:</strong> Respondents must have
            shared ≥1 group expense in the last 3 months (mix of quick and slow
            settlers). <strong>Do NOT</strong> collect UPI IDs, bank details,
            payment screenshots, phone numbers, or names of people in their
            groups.
          </span>
        </div>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700">
          {INTERVIEW_QUESTIONS.map((q, i) => (
            <li key={i}>{q}</li>
          ))}
        </ol>
      </section>

      {/* 3. Real Notes Log */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <MessageSquarePlus className="h-5 w-5 text-teal-700" />
          3. Real Research Notes ({store?.notes.length ?? 0} logged)
        </div>

        <form onSubmit={handleAddNote} className="grid gap-3 sm:grid-cols-3">
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value as "interview" | "survey")}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="interview">User Interview</option>
            <option value="survey">Survey Response</option>
          </select>
          <select
            value={respondentType}
            onChange={(e) =>
              setRespondentType(
                e.target.value as "quick_settler" | "slow_settler" | "mixed"
              )
            }
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="slow_settler">Slow Settler (&gt;7 days)</option>
            <option value="quick_settler">Quick Settler (≤7 days)</option>
            <option value="mixed">Mixed</option>
          </select>
          <select
            value={groupContext}
            onChange={(e) =>
              setGroupContext(
                e.target.value as ResearchStoreData["notes"][number]["groupContext"]
              )
            }
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="trip">Trip</option>
            <option value="flatmates">Flatmates</option>
            <option value="colleagues">Colleagues</option>
            <option value="couples">Couples</option>
            <option value="family">Family</option>
            <option value="friends_general">Friends (General)</option>
          </select>
          <textarea
            required
            rows={2}
            placeholder="Paste anonymized interview/survey summary (PII is auto-masked)..."
            value={rawSummary}
            onChange={(e) => setRawSummary(e.target.value)}
            className="sm:col-span-3 rounded-lg border border-slate-300 p-2.5 text-sm"
          />
          <input
            required
            placeholder="Observed settlement behavior (e.g. Paid via UPI, forgot to mark)"
            value={settlementBehavior}
            onChange={(e) => setSettlementBehavior(e.target.value)}
            className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Verbatim anonymized quote"
            value={keyQuote}
            onChange={(e) => setKeyQuote(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={saving}
            className="sm:col-span-3 w-fit rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Mask &amp; Save Real Note
          </button>
        </form>

        {!store?.notes.length ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
            <strong>Not collected yet.</strong> Conduct 5–6 interviews or a
            survey and paste your real notes above.
          </div>
        ) : (
          <div className="space-y-2">
            {store.notes.map((n) => (
              <div
                key={n.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between text-slate-500">
                  <span>
                    {n.channel.toUpperCase()} · {n.respondentType} ·{" "}
                    {n.groupContext}
                  </span>
                  <button
                    onClick={() => void handleDeleteNote(n.id)}
                    className="text-rose-700 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                </div>
                <p className="text-sm text-slate-900">{n.maskedSummary}</p>
                <p className="text-slate-600">
                  <strong>Behavior:</strong> {n.settlementBehavior} ·{" "}
                  <strong>Quote:</strong> &ldquo;{n.keyQuote}&rdquo;
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Candidate Problem Statements */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-semibold text-slate-900">
          4. Candidate Problem Statements
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {CANDIDATE_PROBLEMS.map((p) => {
            const isApproved = store?.approvedProblemId === p.id;
            return (
              <div
                key={p.id}
                className={`rounded-xl border p-4 flex flex-col justify-between space-y-3 ${
                  isApproved
                    ? "border-teal-600 bg-teal-50/40"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-slate-900">
                    {p.title}
                  </div>
                  <div className="text-xs text-slate-500">
                    <strong>Segment:</strong> {p.segment}
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {p.statement}
                  </p>
                  <div className="text-xs text-teal-900 bg-teal-50 rounded p-2">
                    <strong>Lever:</strong> {p.controllableLever}
                  </div>
                </div>
                <button
                  onClick={() => void handleApproveProblem(p.id)}
                  className={`w-full rounded-lg px-3 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                    isApproved
                      ? "bg-teal-700 text-white"
                      : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  {isApproved && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {isApproved ? "Approved Problem" : "Select & Approve"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
