import crypto from "crypto";

export interface RawFeedbackInput {
  source:
    | "apple_app_store"
    | "google_play_csv"
    | "reddit_csv"
    | "youtube_api"
    | "social_csv"
    | "other_csv";
  externalId?: string;
  rawText: string;
  rating?: number | null;
  publishedAt?: string | null;
  publicUrl?: string | null;
  countryHint?: string | null;
}

export function normalizeTextForHash(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .trim();
}

export function computeContentHash(text: string): string {
  return crypto
    .createHash("sha256")
    .update(normalizeTextForHash(text))
    .digest("hex")
    .slice(0, 24);
}

const NON_INDIA_CURRENCY_OR_MARKET_REGEX =
  /\b(venmo|zelle|cashapp|cash app|revolut|monzo|wise|interac|e-transfer|etransfer|usd|\$\d+|\d+\s*usd|eur|€\d+|gbp|£\d+|cad|aud|sar|\d+\s*sr|aed|sgd)\b/i;

const INDIA_SIGNAL_REGEX =
  /\b(india|indian|upi|gpay|google pay|phonepe|paytm|bhim|inr|rs\.?|₹|rupee|rupees|paisa|paise|lakh|crore|flatmate|flatmates|pg|hostel|bhai|yaar|dost|bro|paisa|udhar|hisaab|hisab|karo|karna|nahi|nhi|hai|kya|bhej|bhejo|dega|dena|lena|goa|bangalore|bengaluru|mumbai|delhi|pune|hyderabad|chennai|kolkata|gurgaon|noida)\b/i;

export interface IndiaFilterResult {
  inScope: boolean;
  reason: string;
}

/**
 * Determines whether an item is India-relevant for this case study.
 * Explicit non-India markets/payment rails (Venmo, Zelle, USD, etc.) are excluded
 * unless strong Indian context is also present.
 */
export function checkIndiaRelevance(
  text: string,
  countryHint?: string | null
): IndiaFilterResult {
  if (countryHint) {
    const hint = countryHint.trim().toLowerCase();
    if (["us", "usa", "uk", "gb", "ca", "au", "eu", "de", "fr", "sa", "ae"].includes(hint)) {
      return { inScope: false, reason: `Non-India country hint: ${countryHint}` };
    }
    if (["in", "india"].includes(hint)) {
      if (NON_INDIA_CURRENCY_OR_MARKET_REGEX.test(text) && !INDIA_SIGNAL_REGEX.test(text)) {
        return { inScope: false, reason: "Foreign payment rail/currency in text" };
      }
      return { inScope: true, reason: "India storefront/hint" };
    }
  }

  const hasNonIndia = NON_INDIA_CURRENCY_OR_MARKET_REGEX.test(text);
  const hasIndia = INDIA_SIGNAL_REGEX.test(text);

  if (hasNonIndia && !hasIndia) {
    return { inScope: false, reason: "Foreign payment rail or currency" };
  }

  if (hasIndia) {
    return { inScope: true, reason: "India/Hinglish/UPI signal detected" };
  }

  // Neutral global English reviews without foreign currency are kept only if from India feed;
  // otherwise marked in-scope if no foreign signal is present, and the LLM double-checks.
  return { inScope: true, reason: "No foreign-market conflict" };
}
