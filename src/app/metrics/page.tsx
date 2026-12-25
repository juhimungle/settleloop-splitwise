import React from "react";
import { AlertTriangle, CheckSquare, ShieldCheck, Target } from "lucide-react";

export default function MetricsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Success Metrics &amp; Risks
        </h1>
        <p className="mt-1 text-sm sm:text-base text-slate-600">
          How we measure 7-day settlement, verify AI extraction accuracy against
          hand-checked ground truth, and mitigate group-level risks.
        </p>
      </div>

      {/* North Star & Metrics */}
      <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <Target className="h-5 w-5 text-teal-700" />
          Success Metrics Framework
        </div>
        <div className="rounded-xl bg-teal-50 border border-teal-200 p-4 text-sm text-teal-950 space-y-1">
          <p>
            <strong>North Star Metric:</strong> Percentage of shared expenses
            fully settled within 7 days of being added (every participant&apos;s
            share paid in-app or marked paid outside).
          </p>
          <p>
            <strong>Solution Outcome Metric:</strong>{" "}
            <strong>% of wrap-ups fully paid within 7 days</strong> (all
            participant shares marked paid).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#FAF8F5] text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Metric &amp; Definition</th>
                <th className="px-4 py-3">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-4 py-3 font-semibold">Outcome</td>
                <td className="px-4 py-3">
                  <strong>% of wrap-ups fully paid within 7 days</strong> (all
                  shares marked paid)
                </td>
                <td className="px-4 py-3 text-slate-600">
                  Directly tracks whether a group wrap-up actually closes every
                  participant&apos;s share within the 7-day target.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">Leading</td>
                <td className="px-4 py-3">
                  Wrap-up completion rate (% of messy inputs reaching a verified
                  transfer plan in &lt;60s) &amp; &ldquo;Mark Paid Outside&rdquo; rate
                </td>
                <td className="px-4 py-3 text-slate-600">
                  Measures whether outside UPI/cash reconciliation removes
                  stalled balances early.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">AI Accuracy</td>
                <td className="px-4 py-3">
                  Exact-match accuracy on <strong>payer</strong>,{" "}
                  <strong>amount</strong>, and <strong>participants</strong>{" "}
                  compared against answers checked by hand (a valid JSON format
                  alone does not count as correct), plus 0 arithmetic errors
                </td>
                <td className="px-4 py-3 text-slate-600">
                  Ensures users can trust the numbers; schema-valid but wrong
                  payer/split data would break settlement trust.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">Guardrail</td>
                <td className="px-4 py-3">
                  Unmasked PII rate = 0 · Automated nudge count = 0 · Manual
                  edit / dispute rate after sharing summary
                </td>
                <td className="px-4 py-3 text-slate-600">
                  Detects if the tool creates privacy leaks, social friction, or
                  new arguments for the group.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Risks & Mitigations */}
      <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <AlertTriangle className="h-5 w-5 text-amber-700" />
          Key Risks &amp; Mitigations
        </div>
        <div className="grid gap-3 sm:grid-cols-2 text-xs sm:text-sm">
          {[
            [
              "The organiser uses the app, but the people who owe still don't act",
              "Without automated reminders or incentives, give the organiser a neutral, audit-ready wrap-up card (showing exact item math and outside payments already credited) that lowers social awkwardness when shared once in the group's existing chat, plus a 1-tap 'Mark paid outside' view so payers see zero ambiguity.",
            ],
            [
              "AI misreads Hinglish splits or partial exclusions",
              "Measure payer, amount, and participant accuracy against hand-checked scenarios; show an editable Step 2 review + clarifying question + deterministic paise math in code.",
            ],
            [
              "Users paste real names, phone numbers, or UPI IDs",
              "Deterministic pre-LLM PII masker strips UPI IDs, phones, emails, IFSC, and name patterns before storage or any LLM call.",
            ],
            [
              "Free-tier LLM rate limits (429) during testing",
              "Groq → Gemini → deterministic non-AI fallback ladder ensures the tool always returns a valid settlement plan.",
            ],
          ].map(([risk, mit]) => (
            <div
              key={risk}
              className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4 space-y-1.5"
            >
              <div className="font-semibold text-slate-900">{risk}</div>
              <div className="text-slate-600 leading-relaxed">{mit}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3-User Testing Script */}
      <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6 space-y-3">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <CheckSquare className="h-5 w-5 text-teal-700" />
          Usability Test Script (3 Target Users)
        </div>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700">
          <li>
            Ask the participant to recall a real group expense from the last 3
            months (without sharing real names, phone numbers, or UPI IDs).
          </li>
          <li>
            Have them enter those notes on a phone and observe whether they
            reach a verified transfer plan in under 60 seconds.
          </li>
          <li>
            Ask: &ldquo;Do you trust these numbers? Would you feel comfortable
            sharing this summary with your group, and what would you change?&rdquo;
          </li>
        </ol>
        <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
          <ShieldCheck className="h-4 w-4 text-teal-700" />
          Usability test observations: <strong>Not collected yet.</strong>
        </div>
      </section>
    </div>
  );
}
