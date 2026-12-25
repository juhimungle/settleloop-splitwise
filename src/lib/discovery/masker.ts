/**
 * Deterministic PII masker.
 * Must run BEFORE any storage or LLM API call.
 * Strips UPI IDs, Indian/international phone numbers, emails, bank/account/card numbers,
 * social handles, and common "name + money verb" patterns.
 */

export interface MaskResult {
  maskedText: string;
  redactionsCount: number;
  redactedTypes: string[];
}

const UPI_REGEX =
  /\b[a-zA-Z0-9._-]{2,}@(okicici|okhdfcbank|okaxis|oksbi|ybl|ibl|axl|paytm|ptyes|ptaxis|pthdfc|ptsbi|upi|apl|fbl|kotak|indus|federal|barodampay|sbi|icici|hdfcbank|airtel|jio|waicici|wahdfcbank|wasbi|waaxis)\b/gi;

const EMAIL_REGEX = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;

// Indian mobile (+91 / 0 / bare 10-digit starting 6-9) and formatted phone numbers
const PHONE_REGEX =
  /(?:\+91[\s.-]?)?(?:0[\s.-]?)?[6-9]\d{2}[\s.-]?\d{3}[\s.-]?\d{4}\b|\+\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g;

// 9 to 18 consecutive digits (bank account numbers, card numbers, transaction ref IDs)
const LONG_NUMBER_REGEX = /\b\d{9,18}\b/g;

// Indian IFSC code (e.g. HDFC0001234, SBIN0004321)
const IFSC_REGEX = /\b[A-Z]{4}0[A-Z0-9]{6}\b/g;

// Social handles like @username (after UPI/emails are already masked)
const HANDLE_REGEX = /(^|\s)@[a-zA-Z0-9_]{2,30}\b/g;

// Common patterns where a person's capitalized first name is attached to a debt/payment verb
const NAME_MONEY_CONTEXT_REGEX =
  /\b([Ff]rom|[Tt]o|[Ww]ith|[Bb]y|[Aa]sk|[Aa]sked|[Rr]emind|[Rr]eminded|[Pp]aid|[Oo]wes|[Oo]we)\s+([A-Z][a-z]{2,15}(?:\s+[A-Z][a-z]{1,15})?)\b/g;

const NON_NAME_WORDS = new Set([
  "Splitwise",
  "Google",
  "PhonePe",
  "Paytm",
  "India",
  "Indian",
  "Rupees",
  "Cash",
  "Bank",
  "Friday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Saturday",
  "Sunday",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
  "Pro",
  "App",
  "Android",
  "Apple",
  "Play",
  "Store",
  "Reddit",
  "YouTube",
  "Someone",
  "Everyone",
  "Anyone",
  "Friends",
  "Flatmates",
  "Colleagues",
]);

export function maskPersonalData(input: string): MaskResult {
  if (!input) {
    return { maskedText: "", redactionsCount: 0, redactedTypes: [] };
  }

  let text = input;
  let count = 0;
  const types = new Set<string>();

  const replaceWithTag = (
    regex: RegExp,
    tag: string,
    typeLabel: string
  ) => {
    text = text.replace(regex, () => {
      count += 1;
      types.add(typeLabel);
      return tag;
    });
  };

  replaceWithTag(UPI_REGEX, "[UPI_ID]", "upi_id");
  replaceWithTag(EMAIL_REGEX, "[EMAIL]", "email");
  replaceWithTag(IFSC_REGEX, "[IFSC]", "ifsc");
  replaceWithTag(PHONE_REGEX, "[PHONE]", "phone");
  replaceWithTag(LONG_NUMBER_REGEX, "[ACCOUNT_OR_REF]", "long_number");

  text = text.replace(HANDLE_REGEX, (match, prefix: string) => {
    count += 1;
    types.add("handle");
    return `${prefix}[HANDLE]`;
  });

  text = text.replace(
    NAME_MONEY_CONTEXT_REGEX,
    (match, verb: string, candidate: string) => {
      const firstWord = candidate.split(/\s+/)[0];
      if (NON_NAME_WORDS.has(firstWord)) {
        return match;
      }
      count += 1;
      types.add("person_name");
      return `${verb} [PERSON]`;
    }
  );

  return {
    maskedText: text,
    redactionsCount: count,
    redactedTypes: Array.from(types),
  };
}
