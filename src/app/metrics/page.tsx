import React from "react";
import { AlertTriangle, CheckSquare, ShieldCheck, Target } from "lucide-react";

export default function MetricsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Phase 5 &amp; 6: User Testing Script, Success Metrics &amp; Risks
        </h1>
        <p className="text-sm text-slate-600">
          Measurement framework for 7-day settlement, structured LLM output
          accuracy, group-harm guardrails, and solution risks.
        </p>
      </div>

      {/* North Star & Metrics */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <Target className="h-5 w-5 text-teal-700" />
          Success Metrics Framework
        </div>
        <div className="rounded-lg bg-teal-50 border border-teal-200 p-4 text-sm text-teal-950">
          <strong>North Star Metric:</strong> Percentage of shared expenses
          fully settled within 7 days of being added (every participant&apos;s
          share paid in-app or marked paid outside).
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Level</th>
                <th className="px-4 py-2.5">Metric &amp; Definition</th>
                <th className="px-4 py-2.5">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-4 py-3 font-semibold">Leading</td>
                <td className="px-4 py-3">
                  Wrap-up completion rate (% of messy inputs reaching a verified
                  settlement plan in &lt;60s) &amp; &ldquo;Mark Settled Outside&rdquo; rate
                </td>
                <td className="px-4 py-3 text-slate-600">
                  Measures whether AI structuring + outside UPI crediting
                  removes the friction before day 7.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">AI Accuracy</td>
                <td className="px-4 py-3">
                  Zod schema pass rate (target 100%), clarifying-question
                  relevance, and 0 LLM arithmetic errors (100% code math)
                </td>
                <td className="px-4 py-3 text-slate-600">
                  Prevents balance distrust; users won&apos;t settle if numbers
                  look wrong.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">Guardrail</td>
                <td className="px-4 py-3">
                  Unmasked PII rate = 0 · Automated nudge count = 0 · Dispute /
                  manual-edit rate after copying summary
                </td>
                <td className="px-4 py-3 text-slate-600">
                  Detects if the solution creates new arguments, privacy leaks,
                  or social friction for the group.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Risks & Mitigations */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <AlertTriangle className="h-5 w-5 text-amber-700" />
          Key Risks &amp; Mitigations
        </div>
        <div className="grid gap-3 sm:grid-cols-2 text-xs sm:text-sm">
          {[
            [
              "LLM misreads Hinglish splits or partial exclusions",
              "Zod schema validation + explicit clarifying question + editable 'Mark Settled' toggles + deterministic paise math in code.",
            ],
            [
              "Users paste real names, phone numbers, or UPI IDs",
              "Deterministic pre-LLM PII masker strips UPI IDs, phones, emails, IFSC, and name patterns before storage or API calls.",
            ],
            [
              "Free-tier LLM rate limits (429) during mentor testing",
              "Groq → Gemini → deterministic non-AI fallback ladder ensures the MVP always returns a valid settlement plan.",
            ],
            [
              "Group-harm risk: copied summary feels pushy",
              "Neutral, transparent wording focused on shared verification—never guilt-tripping or automated.",
            ],
          ].map(([risk, mit]) => (
            <div
              key={risk}
              className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-1"
            >
              <div className="font-semibold text-slate-900">{risk}</div>
              <div className="text-slate-600">{mit}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3-User Testing Script */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <CheckSquare className="h-5 w-5 text-teal-700" />
          Phase 5: Test Script for 3 Real Target Users
        </div>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700">
          <li>
            Ask the user to recall a real group expense from the last 3 months
            (without sharing real names, phone numbers, or UPI IDs).
          </li>
          <li>
            Have them type or paste those messy notes into the MVP on mobile and
            observe whether they reach a verified settlement plan in under 60
            seconds.
          </li>
          <li>
            Ask: &ldquo;Do you trust these numbers? Would you feel comfortable
            sharing this wrap-up with your group, and what would you change?&rdquo;
          </li>
          <li>
            Record only what they actually did and said in your Evidence Log
            (status: <em>Not collected yet</em> until tested).
          </li>
        </ol>
        <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
          <ShieldCheck className="h-4 w-4 text-teal-700" />
          Never invent user test results.
        </div>
      </section>
    </div>
  );
}
