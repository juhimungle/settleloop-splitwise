import { z } from "zod";
import { maskPersonalData } from "@/lib/discovery/masker";

export const ExtractedExpenseSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(80),
  amountInr: z.number().nonnegative(),
  paidBy: z.string().min(1).max(40),
  splitAmong: z.array(z.string().min(1).max(40)).min(1),
  settledOutside: z.boolean().default(false),
});

export const ExtractedCreditSchema = z.object({
  from: z.string().min(1).max(40),
  to: z.string().min(1).max(40),
  amountInr: z.number().nonnegative(),
  note: z.string().max(100).optional(),
});

export const ExtractionOutputSchema = z.object({
  groupContext: z.enum([
    "trip",
    "flatmates",
    "colleagues",
    "couples",
    "family",
    "friends_general",
  ]),
  members: z.array(z.string().min(1).max(40)).min(1),
  expenses: z.array(ExtractedExpenseSchema).min(1),
  externalCredits: z.array(ExtractedCreditSchema).default([]),
  clarifyingQuestion: z.string().max(240).nullable(),
  ambiguities: z.array(z.string().max(160)).default([]),
  neutralClosureNote: z.string().min(1).max(320),
});

export type ExtractionOutput = z.infer<typeof ExtractionOutputSchema>;

export interface MvpParseResult {
  provider: "groq" | "gemini" | "rules_fallback";
  maskedInput: string;
  redactionsCount: number;
  extracted: ExtractionOutput;
  fallbackNote?: string;
}

const MVP_SYSTEM_PROMPT = `You are SettleLoop's structured expense-wrap-up parser.
The user pastes messy group expense notes (in English, Hindi, or Hinglish) so they can verify splits, record outside UPI/cash payments, and close expenses within 7 days.

HARD RULES:
- Never use real person names, phone numbers, or UPI IDs. If any appear, normalize participants to anonymous labels like "Me", "Member A", "Member B", "Member C".
- Do NOT calculate net balances or final transfers yourself—just extract the raw line items and already-paid credits accurately. Code will do all arithmetic.
- If the input is messy or ambiguous (e.g., unclear who joined dinner, or missing who paid), add a brief item to "ambiguities" and set "clarifyingQuestion" to ONE helpful question.
- "neutralClosureNote" must be a calm, non-pushy summary note the user can optionally copy—never an automated reminder or guilt-tripping nudge.

Return ONLY valid JSON matching:
{
  "groupContext": "trip" | "flatmates" | "colleagues" | "couples" | "family" | "friends_general",
  "members": ["Me", "Member A", ...],
  "expenses": [
    { "id": "e1", "title": "Hotel", "amountInr": 4200, "paidBy": "Me", "splitAmong": ["Me", "Member A"], "settledOutside": false }
  ],
  "externalCredits": [
    { "from": "Member A", "to": "Me", "amountInr": 1000, "note": "Paid via UPI outside" }
  ],
  "clarifyingQuestion": "string or null",
  "ambiguities": ["..."],
  "neutralClosureNote": "..."
}`;

function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("No JSON found");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

/**
 * Deterministic non-AI fallback parser for English/Hinglish expense text.
 */
export function extractExpensesFallback(maskedText: string): ExtractionOutput {
  const lower = maskedText.toLowerCase();
  let groupContext: ExtractionOutput["groupContext"] = "friends_general";
  if (/\b(trip|goa|manali|hotel|cab|flight)\b/.test(lower)) groupContext = "trip";
  else if (/\b(flat|rent|maid|wifi|grocer|electricity)\b/.test(lower)) groupContext = "flatmates";
  else if (/\b(office|lunch|team|colleague)\b/.test(lower)) groupContext = "colleagues";

  const memberMatches = maskedText.match(/\b(?:Me|Member\s+[A-Z])\b/g);
  const members = Array.from(
    new Set(memberMatches && memberMatches.length >= 2 ? memberMatches : ["Me", "Member A", "Member B"])
  );

  const clauses = maskedText
    .split(/[,;\n.]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const expenses: ExtractionOutput["expenses"] = [];
  const externalCredits: ExtractionOutput["externalCredits"] = [];
  const ambiguities: string[] = [];

  let idx = 1;
  for (const clause of clauses) {
    const numMatch = clause.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)/i);
    if (!numMatch) continue;
    const amount = Number(numMatch[1]);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const cLower = clause.toLowerCase();
    const isOutside =
      /\b(gpay|upi|phonepe|paytm|already\s+sent|already\s+paid|bhej\s+diya|settled)\b/.test(
        cLower
      );

    const mentionedMembers = clause.match(/\b(?:Me|Member\s+[A-Z])\b/g) || [];
    const actor = mentionedMembers[0] || members[0];

    if (isOutside && actor !== "Me") {
      externalCredits.push({
        from: actor,
        to: "Me",
        amountInr: amount,
        note: "Recorded as paid outside app",
      });
      continue;
    }

    const title =
      clause
        .replace(/(?:₹|rs\.?|inr)?\s*\d+(?:\.\d{1,2})?/gi, "")
        .replace(/\b(?:paid|by|for|me|member\s+[a-z])\b/gi, "")
        .trim()
        .slice(0, 45) || `Shared expense ${idx}`;

    expenses.push({
      id: `e${idx}`,
      title,
      amountInr: amount,
      paidBy: actor,
      splitAmong: members,
      settledOutside: false,
    });
    idx += 1;
  }

  if (expenses.length === 0) {
    expenses.push({
      id: "e1",
      title: "Shared group expense",
      amountInr: 1000,
      paidBy: members[0],
      splitAmong: members,
      settledOutside: false,
    });
    ambiguities.push("Could not detect explicit item amounts; defaulted to ₹1,000 placeholder.");
  }

  if (/\b(didn't|did not|nahi|only|except)\b/i.test(lower)) {
    ambiguities.push("Detected partial exclusion; confirm who participated in each item.");
  }

  return ExtractionOutputSchema.parse({
    groupContext,
    members,
    expenses,
    externalCredits,
    clarifyingQuestion:
      ambiguities.length > 0
        ? "Should all members split every bill equally, or did someone skip an item?"
        : null,
    ambiguities,
    neutralClosureNote: `Wrap-up summary for our ${groupContext}: ${expenses.length} expense(s) logged with ${externalCredits.length} outside payment(s) credited. Sharing for transparency so everyone can verify.`,
  });
}

export async function extractGroupExpenses(
  rawInput: string
): Promise<MvpParseResult> {
  const masked = maskPersonalData(rawInput);
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const groqModel = process.env.GROQ_MODEL_FAST?.trim() || "openai/gpt-oss-20b";
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

  if (groqKey) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: groqModel,
          temperature: 0.1,
          max_tokens: 700,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: MVP_SYSTEM_PROMPT },
            { role: "user", content: masked.maskedText },
          ],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          const parsed = ExtractionOutputSchema.parse(extractJson(content));
          return {
            provider: "groq",
            maskedInput: masked.maskedText,
            redactionsCount: masked.redactionsCount,
            extracted: parsed,
          };
        }
      }
    } catch {
      // Fall through to Gemini / deterministic fallback
    }
  }

  if (geminiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        geminiModel
      )}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: MVP_SYSTEM_PROMPT }] },
          contents: [{ role: "user", parts: [{ text: masked.maskedText }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 700,
            responseMimeType: "application/json",
          },
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (content) {
          const parsed = ExtractionOutputSchema.parse(extractJson(content));
          return {
            provider: "gemini",
            maskedInput: masked.maskedText,
            redactionsCount: masked.redactionsCount,
            extracted: parsed,
          };
        }
      }
    } catch {
      // Fall through to deterministic fallback
    }
  }

  return {
    provider: "rules_fallback",
    maskedInput: masked.maskedText,
    redactionsCount: masked.redactionsCount,
    extracted: extractExpensesFallback(masked.maskedText),
    fallbackNote: "Deterministic non-AI parser active (no live LLM key or rate-limited).",
  };
}
