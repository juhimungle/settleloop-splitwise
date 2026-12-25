import { describe, expect, it } from "vitest";
import { computeSettlementPlan } from "../settlement-math";
import { extractExpensesFallback } from "../extractor";

describe("MVP Paise Settlement Math", () => {
  it("handles uneven splits in integer paise without rounding drift", () => {
    const plan = computeSettlementPlan([
      {
        id: "e1",
        title: "Cab",
        amountInr: 100,
        paidBy: "Me",
        splitAmong: ["Me", "Member A", "Member B"],
      },
    ]);

    const totalShare = plan.ledgers.reduce((sum, l) => sum + l.totalShareInr, 0);
    expect(Number(totalShare.toFixed(2))).toBe(100);
    expect(plan.transfers.length).toBe(2);
  });

  it("credits outside UPI payments accurately", () => {
    const plan = computeSettlementPlan(
      [
        {
          id: "e1",
          title: "Hotel",
          amountInr: 3000,
          paidBy: "Me",
          splitAmong: ["Me", "Member A", "Member B"],
        },
      ],
      [{ from: "Member A", to: "Me", amountInr: 1000, note: "GPay" }]
    );

    const memberA = plan.ledgers.find((l) => l.member === "Member A");
    expect(memberA?.netBalanceInr).toBe(0);
    expect(plan.transfers).toEqual([
      { from: "Member B", to: "Me", amountInr: 1000 },
    ]);
  });

  it("excludes items marked settledOutside", () => {
    const plan = computeSettlementPlan([
      {
        id: "e1",
        title: "Dinner",
        amountInr: 1200,
        paidBy: "Me",
        splitAmong: ["Me", "Member A"],
        settledOutside: true,
      },
    ]);
    expect(plan.transfers).toEqual([]);
    expect(plan.completionPct).toBe(100);
  });
});

describe("MVP Deterministic Fallback Extractor", () => {
  it("extracts Hinglish expenses and flags exclusion ambiguities", () => {
    const out = extractExpensesFallback(
      "Goa trip: Me paid 2000 hotel, Member A already sent 500 on GPay, Member B didn't eat."
    );
    expect(out.groupContext).toBe("trip");
    expect(out.expenses.length).toBeGreaterThanOrEqual(1);
    expect(out.externalCredits.length).toBe(1);
    expect(out.clarifyingQuestion).toBeTruthy();
  });
});
