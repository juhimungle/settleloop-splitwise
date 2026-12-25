import React from "react";
import { AlertTriangle, CheckSquare, ShieldCheck, Target } from "lucide-react";

export default function MetricsPage() {
  return (
    <div className="mx-auto max-w-[1112px] px-6 py-8 space-y-8 text-[#161A3A]">
      <div>
        <h1 className="font-display text-3xl sm:text-[40px] font-bold text-[#161A3A]">
          Success Metrics &amp; Risks
        </h1>
        <p className="mt-2 text-base text-[#464B6B]">
          How we measure 7-day settlement, verify AI extraction accuracy against
          hand-checked ground truth, and mitigate group-level risks.
        </p>
      </div>

      {/* North Star & Metrics */}
      <section className="rounded-[24px] bg-white p-6 sm:p-8 space-y-4 shadow-sm">
        <div className="flex items-center gap-2 font-display text-xl font-bold text-[#161A3A]">
          <Target className="h-5 w-5 text-[#3438B8]" />
          Success Metrics Framework
        </div>
        <div className="rounded-[16px] bg-[#E3F4F1] p-4 text-sm text-[#0C6B61] space-y-1">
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
            <thead className="bg-[#F5F6FD] text-xs uppercase text-[#464B6B]">
              <tr>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Metric &amp; Definition</th>
                <th className="px-4 py-3">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFE1FB]">
              <tr>
                <td className="px-4 py-3 font-semibold text-[#3438B8]">Outcome</td>
                <td className="px-4 py-3">
                  <strong>% of wrap-ups fully paid within 7 days</strong> (all
                  shares marked paid)
                </td>
                <td className="px-4 py-3 text-[#464B6B]">
                  Directly tracks whether a group wrap-up closes every
                  participant&apos;s share within the 7-day target.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#3438B8]">Leading</td>
                <td className="px-4 py-3">
                  Wrap-up completion rate (% of messy inputs reaching a verified
                  transfer plan in &lt;60s) &amp; &ldquo;Mark as paid outside&rdquo; rate
                </td>
                <td className="px-4 py-3 text-[#464B6B]">
                  Measures whether outside UPI/cash reconciliation removes
                  stalled balances early.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#A84B0C]">AI Accuracy</td>
                <td className="px-4 py-3">
                  Exact-match accuracy on <strong>payer</strong>,{" "}
                  <strong>amount</strong>, and <strong>participants</strong>{" "}
                  compared against answers checked by hand (a valid JSON format
                  alone does not count as correct), plus 0 arithmetic errors
                </td>
                <td className="px-4 py-3 text-[#464B6B]">
                  Ensures users can trust the numbers; schema-valid but wrong
                  payer/split data would break settlement trust.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0C6B61]">Guardrail</td>
                <td className="px-4 py-3">
                  Unmasked PII rate = 0 · Automated nudge count = 0 · Manual
                  edit / dispute rate after sharing summary
                </td>
                <td className="px-4 py-3 text-[#464B6B]">
                  Detects if the tool creates privacy leaks, social friction, or
                  new arguments for the group.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Risks & Mitigations */}
      <section className="rounded-[24px] bg-white p-6 sm:p-8 space-y-4 shadow-sm">
        <div className="flex items-center gap-2 font-display text-xl font-bold text-[#161A3A]">
          <AlertTriangle className="h-5 w-5 text-[#F08A3C]" />
          Key Risks &amp; Mitigations
        </div>
        <div className="grid gap-4 sm:grid-cols-2 text-xs sm:text-sm">
          {[
            [
              "The organiser uses it, but people who owe still don't act",
              "Without automated reminders or incentives, give the organiser a neutral, audit-ready wrap-up card (showing exact item math and outside payments already credited) that lowers social awkwardness when shared once in the group's existing chat, plus a 1-tap 'Mark as paid outside' view so payers see zero ambiguity.",
            ],
            [
              "AI misreads Hinglish splits or partial exclusions",
              "Measure payer, amount, and participant accuracy against hand-checked answers; show an editable Step 2 review + clarifying question + deterministic paise math in code.",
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
              className="rounded-[16px] bg-[#F5F6FD] p-5 space-y-1.5"
            >
              <div className="font-semibold text-[#161A3A]">{risk}</div>
              <div className="text-[#464B6B] leading-relaxed">{mit}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Usability Script */}
      <section className="rounded-[24px] bg-white p-6 sm:p-8 space-y-3 shadow-sm">
        <div className="flex items-center gap-2 font-display text-xl font-bold text-[#161A3A]">
          <CheckSquare className="h-5 w-5 text-[#138A7E]" />
          Usability Test Script (3 Target Users)
        </div>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-[#464B6B]">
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
        <div className="flex items-center gap-2 text-xs text-[#464B6B] pt-1">
          <ShieldCheck className="h-4 w-4 text-[#138A7E]" />
          Usability test observations: <strong>Not collected yet.</strong>
        </div>
      </section>
    </div>
  );
}
