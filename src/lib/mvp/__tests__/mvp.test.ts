import { describe, expect, it } from "vitest";
import { computeSettlementPlan } from "../settlement-math";
import { extractExpensesFallback } from "../extractor";
import { maskPersonalData } from "@/lib/discovery/masker";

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

  it("Goa example equal three-way split: Member B owes Rs 1,000 (Rs 700 to Me, Rs 300 to Member A)", () => {
    const plan = computeSettlementPlan(
      [
        {
          id: "e1",
          title: "Hotel",
          amountInr: 4200,
          paidBy: "Me",
          splitAmong: ["Me", "Member A", "Member B"],
        },
        {
          id: "e2",
          title: "Cab",
          amountInr: 1800,
          paidBy: "Member A",
          splitAmong: ["Me", "Member A", "Member B"],
        },
        {
          id: "e3",
          title: "Dinner",
          amountInr: 1500,
          paidBy: "Member B",
          splitAmong: ["Me", "Member A", "Member B"],
        },
      ],
      [{ from: "Member A", to: "Me", amountInr: 1000, note: "GPay" }]
    );

    expect(plan.totalSpendInr).toBe(7500);
    expect(plan.transfers).toEqual([
      { from: "Member B", to: "Me", amountInr: 700 },
      { from: "Member B", to: "Member A", amountInr: 300 },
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

describe("MVP Pre-LLM PII Masking & Fallback Extractor", () => {
  it("hides a realistic Indian name and phone number before storage or LLM call", () => {
    const raw =
      "Goa trip: paid 2400 with Vikram Sharma, call 9820411223 or send to vikram.s@okaxis";
    const masked = maskPersonalData(raw);

    expect(masked.maskedText).not.toContain("Vikram");
    expect(masked.maskedText).not.toContain("9820411223");
    expect(masked.maskedText).not.toContain("vikram.s@okaxis");
    expect(masked.maskedText).toContain("[PERSON]");
    expect(masked.maskedText).toContain("[PHONE]");
    expect(masked.maskedText).toContain("[UPI_ID]");
  });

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
