import { describe, expect, it } from "vitest";
import { maskPersonalData } from "../masker";
import { checkIndiaRelevance, computeContentHash } from "../cleaner";
import { classifyWithRulesFallback } from "../classifier";
import {
  computeFunnelMetrics,
  computeGoldenAgreement,
  computeThemeOpportunities,
  StoredDiscoveryItem,
} from "../analytics";

describe("PII Masker", () => {
  it("masks UPI IDs, phones, emails, IFSC, long numbers, and person names", () => {
    const raw =
      "Ask Rahul to send 500 to priya@oksbi or 9876543210. Email me at test@example.com, IFSC HDFC0001234, ref 123456789012.";
    const res = maskPersonalData(raw);

    expect(res.maskedText).not.toContain("priya@oksbi");
    expect(res.maskedText).not.toContain("9876543210");
    expect(res.maskedText).not.toContain("test@example.com");
    expect(res.maskedText).not.toContain("HDFC0001234");
    expect(res.maskedText).not.toContain("123456789012");
    expect(res.maskedText).not.toContain("Rahul");
    expect(res.maskedText).toContain("[UPI_ID]");
    expect(res.maskedText).toContain("[PHONE]");
    expect(res.maskedText).toContain("[EMAIL]");
    expect(res.maskedText).toContain("[IFSC]");
    expect(res.maskedText).toContain("[ACCOUNT_OR_REF]");
    expect(res.maskedText).toContain("[PERSON]");
    expect(res.redactionsCount).toBeGreaterThanOrEqual(6);
  });

  it("does not mask product names like Splitwise or Google", () => {
    const res = maskPersonalData("I paid with Google Pay and logged it on Splitwise.");
    expect(res.maskedText).toContain("Google");
    expect(res.maskedText).toContain("Splitwise");
  });
});

describe("Cleaner & India Relevance", () => {
  it("deduplicates normalized text", () => {
    const h1 = computeContentHash("Hello, Goa trip bill!!!");
    const h2 = computeContentHash("  hello goa trip bill ");
    expect(h1).toBe(h2);
  });

  it("excludes non-India payment rails when no India signal is present", () => {
    const res = checkIndiaRelevance("Friends never pay me back on Venmo ($45).");
    expect(res.inScope).toBe(false);
  });

  it("keeps Hinglish and UPI feedback in scope", () => {
    const res = checkIndiaRelevance("Goa trip ke baad GPay se bhej diya par mark nahi kiya.");
    expect(res.inScope).toBe(true);
  });
});

describe("Rules Fallback Classifier (Hindi/Hinglish)", () => {
  it("classifies Hinglish UPI sync complaint into valid Zod schema", () => {
    const out = classifyWithRulesFallback(
      "Goa trip ke baad sabne GPay se bhej diya par Splitwise pe mark nahi kiya."
    );
    expect(out.group_type).toBe("trip");
    expect(out.settlement_method).toBe("upi_direct");
    expect(out.themes).toContain("T04_cross_app_upi_sync");
    expect(out.is_india_relevant).toBe(true);
  });
});

describe("Code-Computed Analytics & Golden Agreement", () => {
  const sampleItems: StoredDiscoveryItem[] = [
    {
      id: "1",
      contentHash: "h1",
      source: "reddit_csv",
      maskedText: "Awkward to remind flatmates",
      redactionsCount: 0,
      redactedTypes: [],
      rating: 2,
      inScopeIndia: true,
      scopeReason: "India",
      status: "classified",
      classification: {
        group_type: "flatmates",
        journey_stage: "waiting_to_settle",
        settlement_method: "unsettled",
        blocker: "Social awkwardness",
        unmet_need: "Calm closure",
        supporting_quote: "Awkward to remind flatmates",
        confidence: 0.9,
        themes: ["T01_social_awkwardness"],
        is_india_relevant: true,
      },
      createdAt: "2026-12-25T00:00:00Z",
    },
    {
      id: "2",
      contentHash: "h2",
      source: "apple_app_store",
      maskedText: "Daily limit paywall is annoying",
      redactionsCount: 0,
      redactedTypes: [],
      rating: 1,
      inScopeIndia: true,
      scopeReason: "India",
      status: "classified",
      classification: {
        group_type: "trip",
        journey_stage: "adding_expense",
        settlement_method: "unknown",
        blocker: "Daily limit",
        unmet_need: "Add bills",
        supporting_quote: "Daily limit paywall is annoying",
        confidence: 0.85,
        themes: ["T05_free_tier_paywall"],
        is_india_relevant: true,
      },
      createdAt: "2026-12-25T00:00:00Z",
    },
    {
      id: "3",
      contentHash: "h3",
      source: "apple_app_store",
      maskedText: "Venmo USD issue",
      redactionsCount: 0,
      redactedTypes: [],
      rating: 1,
      inScopeIndia: false,
      scopeReason: "Foreign",
      status: "excluded_non_india",
      createdAt: "2026-12-25T00:00:00Z",
    },
  ];

  it("computes exact funnel and scores forbidden levers as 0", () => {
    const funnel = computeFunnelMetrics(sampleItems);
    expect(funnel.collected).toBe(3);
    expect(funnel.outOfScopeNonIndia).toBe(1);
    expect(funnel.inScope).toBe(2);
    expect(funnel.analysedBase).toBe(2);

    const opps = computeThemeOpportunities(sampleItems);
    const paywall = opps.find((o) => o.themeId === "T05_free_tier_paywall");
    const awkward = opps.find((o) => o.themeId === "T01_social_awkwardness");
    expect(paywall?.opportunityScore).toBe(0);
    expect(awkward?.opportunityScore).toBeGreaterThan(0);
  });

  it("computes golden set agreement accurately", () => {
    const agreement = computeGoldenAgreement(sampleItems, [
      {
        itemId: "1",
        group_type: "flatmates",
        journey_stage: "waiting_to_settle",
        settlement_method: "unsettled",
        themes: ["T01_social_awkwardness"],
      },
    ]);
    expect(agreement.totalPairs).toBe(1);
    expect(agreement.topThemePct).toBe(100);
    expect(agreement.meanThemeOverlapPct).toBe(100);
  });
});
