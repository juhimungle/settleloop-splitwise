import {
  ClassificationOutput,
  ClassificationSchema,
  THEME_TAXONOMY,
} from "./taxonomy";
import { maskPersonalData } from "./masker";

export type ClassifierProvider =
  | "groq_primary"
  | "groq_fast"
  | "gemini"
  | "rules_fallback";

export interface ClassifyResult {
  output: ClassificationOutput;
  provider: ClassifierProvider;
  maskedText: string;
  redactionsCount: number;
  redactedTypes: string[];
  errorNote?: string;
}

const TAXONOMY_PROMPT_LIST = THEME_TAXONOMY.map(
  (t) => `- ${t.id}: ${t.label} — ${t.description}`
).join("\n");

const SYSTEM_PROMPT = `You are a strict product-discovery classifier analyzing public Indian user feedback about Splitwise and shared group expenses.
Input text may be in English, Hindi, or Hinglish (Romanized Hindi). Personal data has already been masked with tags like [UPI_ID], [PHONE], [PERSON].

Return ONLY a single valid JSON object matching this exact schema (no markdown fences, no extra commentary):
{
  "group_type": "trip" | "flatmates" | "couples" | "colleagues" | "family" | "friends_general" | "unknown",
  "journey_stage": "adding_expense" | "checking_balance" | "waiting_to_settle" | "settling_up" | "post_settlement" | "off_topic",
  "settlement_method": "in_app" | "upi_direct" | "cash" | "bank_transfer" | "mixed" | "unsettled" | "unknown",
  "blocker": "short 3-10 word description of the root blocker or 'none'",
  "unmet_need": "concise 4-14 word user unmet need",
  "supporting_quote": "short verbatim excerpt from the masked input (max 180 chars)",
  "confidence": 0.0 to 1.0,
  "themes": ["T01_social_awkwardness", ... up to 3 theme IDs],
  "is_india_relevant": true or false
}

Allowed Theme IDs (pick 1 to 3 most directly supported; do NOT over-infer):
${TAXONOMY_PROMPT_LIST}

Rules:
- Never invent details not present in the text.
- If the review mentions Venmo/Zelle/USD/EUR/GBP without India context, set is_india_relevant=false.
- If off-topic/spam, use journey_stage="off_topic" and themes=["T13_off_topic"].`;

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("No JSON object found in model response");
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

async function callGroq(
  model: string,
  maskedText: string,
  apiKey: string
): Promise<ClassificationOutput> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      max_tokens: 450,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Classify this feedback:\n\n${maskedText}` },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Groq ${res.status}: ${errText.slice(0, 160)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Empty Groq response");
  }
  const parsed = extractJsonObject(content);
  return ClassificationSchema.parse(parsed);
}

async function callGemini(
  model: string,
  maskedText: string,
  apiKey: string
): Promise<ClassificationOutput> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [
        {
          role: "user",
          parts: [{ text: `Classify this feedback:\n\n${maskedText}` }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 450,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini ${res.status}: ${errText.slice(0, 160)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) {
    throw new Error("Empty Gemini response");
  }
  const parsed = extractJsonObject(content);
  return ClassificationSchema.parse(parsed);
}

/**
 * Deterministic bilingual (English + Hindi/Hinglish) rules-mode classifier.
 * Used automatically if no API key is set, rate limits (429) are hit, or model JSON fails validation.
 */
export function classifyWithRulesFallback(
  maskedText: string
): ClassificationOutput {
  const lower = maskedText.toLowerCase();

  let group_type: ClassificationOutput["group_type"] = "unknown";
  if (/\b(trip|goa|manali|vacation|travel|hotel|cab|flight|tour)\b/.test(lower)) {
    group_type = "trip";
  } else if (/\b(flatmate|roommate|rent|maid|cook|wifi|electricity|grocer|pg|hostel|flat)\b/.test(lower)) {
    group_type = "flatmates";
  } else if (/\b(colleague|office|lunch|team|coworker)\b/.test(lower)) {
    group_type = "colleagues";
  } else if (/\b(wife|husband|partner|boyfriend|girlfriend|couple)\b/.test(lower)) {
    group_type = "couples";
  } else if (/\b(family|mom|dad|sister|brother|ghar)\b/.test(lower)) {
    group_type = "family";
  } else if (/\b(friend|friends|dost|yaar|bhai|bro|gang|group)\b/.test(lower)) {
    group_type = "friends_general";
  }

  let settlement_method: ClassificationOutput["settlement_method"] = "unknown";
  if (/\b(upi|gpay|google pay|phonepe|paytm|bhim|outside)\b/.test(lower)) {
    settlement_method = "upi_direct";
  } else if (/\b(cash|nakad)\b/.test(lower)) {
    settlement_method = "cash";
  } else if (/\b(neft|imps|bank transfer)\b/.test(lower)) {
    settlement_method = "bank_transfer";
  } else if (/\b(unsettled|pending|nahi diya|nhi diya|abhi tak|weeks|months|late)\b/.test(lower)) {
    settlement_method = "unsettled";
  }

  const themes: string[] = [];
  if (/\b(awkward|hesitat|sharam|bolne|mangne|maangne|remind|chase|bura|weird|uncomfortable)\b/.test(lower)) {
    themes.push("T01_social_awkwardness");
  }
  if (/\b(simplify|confus|math|calculation|wrong balance|hisab|hisaab|trust|audit|total)\b/.test(lower)) {
    themes.push("T02_balance_trust_math");
  }
  if (/\b(receipt|itemized|unequal|percentage|split|bill|tax|tip|gst)\b/.test(lower)) {
    themes.push("T03_messy_itemized_splits");
  }
  if (/\b(upi|gpay|phonepe|paytm|outside|mark as paid|marked|sync|already paid)\b/.test(lower)) {
    themes.push("T04_cross_app_upi_sync");
  }
  if (/\b(limit|daily limit|paywall|pro|subscription|ads|charge|paid version|free)\b/.test(lower)) {
    themes.push("T05_free_tier_paywall");
  }
  if (/\b(forgot|bhool|backlog|later|end of trip|track|add karna)\b/.test(lower)) {
    themes.push("T06_forgotten_backlog");
  }
  if (/\b(partial|half|offset|multiple people|multi)\b/.test(lower)) {
    themes.push("T07_multi_payer_partial");
  }
  if (/\b(wait|everyone|all bills|month end|baad me)\b/.test(lower)) {
    themes.push("T08_group_coordination_inertia");
  }
  if (/\b(dispute|argue|fair|didn't eat|nahi khaya|share)\b/.test(lower)) {
    themes.push("T09_disputed_items");
  }
  if (/\b(salary|payday|month start|broke|paise nahi)\b/.test(lower)) {
    themes.push("T10_cashflow_timing");
  }
  if (/\b(bug|crash|slow|login|otp|error|glitch|sync)\b/.test(lower)) {
    themes.push("T11_bugs_sync_login");
  }
  if (
    themes.length === 0 &&
    /\b(best|great|awesome|easy|smooth|love|helpful|mast|badhiya)\b/.test(lower)
  ) {
    themes.push("T12_smooth_positive");
  }
  if (themes.length === 0) {
    themes.push("T08_group_coordination_inertia");
  }

  let journey_stage: ClassificationOutput["journey_stage"] = "waiting_to_settle";
  if (themes.includes("T03_messy_itemized_splits") || themes.includes("T06_forgotten_backlog")) {
    journey_stage = "adding_expense";
  } else if (themes.includes("T02_balance_trust_math")) {
    journey_stage = "checking_balance";
  } else if (themes.includes("T04_cross_app_upi_sync")) {
    journey_stage = "settling_up";
  } else if (themes.includes("T12_smooth_positive")) {
    journey_stage = "post_settlement";
  }

  const isForeign =
    /\b(venmo|zelle|cashapp|revolut|usd|\$\d+|gbp|eur)\b/.test(lower) &&
    !/\b(india|upi|inr|rs|₹|gpay|phonepe|paytm)\b/.test(lower);

  const topTheme = THEME_TAXONOMY.find((t) => t.id === themes[0]);

  return ClassificationSchema.parse({
    group_type,
    journey_stage,
    settlement_method,
    blocker: topTheme ? topTheme.label.slice(0, 120) : "Unclear settlement blocker",
    unmet_need: topTheme ? topTheme.rationale.slice(0, 160) : "Clearer settlement path",
    supporting_quote: maskedText.slice(0, 180) || "N/A",
    confidence: 0.62,
    themes: themes.slice(0, 3),
    is_india_relevant: !isForeign,
  });
}

export async function classifyFeedbackItem(
  rawText: string
): Promise<ClassifyResult> {
  const { maskedText, redactionsCount, redactedTypes } =
    maskPersonalData(rawText);

  const groqKey = process.env.GROQ_API_KEY?.trim();
  const groqPrimary =
    process.env.GROQ_MODEL_CLASSIFIER?.trim() || "openai/gpt-oss-120b";
  const groqFast =
    process.env.GROQ_MODEL_FAST?.trim() || "openai/gpt-oss-20b";
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

  const errors: string[] = [];

  if (groqKey) {
    try {
      const output = await callGroq(groqPrimary, maskedText, groqKey);
      return {
        output,
        provider: "groq_primary",
        maskedText,
        redactionsCount,
        redactedTypes,
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "Groq primary failed");
    }

    try {
      const output = await callGroq(groqFast, maskedText, groqKey);
      return {
        output,
        provider: "groq_fast",
        maskedText,
        redactionsCount,
        redactedTypes,
        errorNote: errors.join(" | "),
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "Groq fast failed");
    }
  }

  if (geminiKey) {
    try {
      const output = await callGemini(geminiModel, maskedText, geminiKey);
      return {
        output,
        provider: "gemini",
        maskedText,
        redactionsCount,
        redactedTypes,
        errorNote: errors.length ? errors.join(" | ") : undefined,
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "Gemini failed");
    }
  }

  const fallbackOutput = classifyWithRulesFallback(maskedText);
  return {
    output: fallbackOutput,
    provider: "rules_fallback",
    maskedText,
    redactionsCount,
    redactedTypes,
    errorNote: errors.length
      ? `Fallback used: ${errors.join(" | ")}`
      : "No LLM API key configured; deterministic rules mode used.",
  };
}
