# AI Evidence Log: Splitwise 7-Day Shared Expense Settlement Case Study

> **Note:** Independent student concept (*SettleLoop*). Not affiliated with, endorsed by, or branded as Splitwise. Never collect or store UPI IDs, bank details, payment screenshots, phone numbers, or real group members' names.

---

## 1. About This Log & AI Stack

| Part | AI Used | Human Role |
| :--- | :--- | :--- |
| Discovery Engine (`/discovery`) | Groq `openai/gpt-oss-120b` (primary), `openai/gpt-oss-20b` (fast), Gemini `gemini-2.5-flash` (backup), + deterministic English/Hinglish rules fallback | Problem framing, 13-theme taxonomy & controllability rules, 20-item blind Golden Set labelling, reviewing opportunity scores |
| Building Engine & MVP | AI coding assistant | Requirements, hard-rule guardrails, architecture review, testing |
| MVP Structuring (`/`) | Prompted LLM (`gpt-oss-20b` / `gemini-2.5-flash`) with Zod schema + deterministic rules fallback; **all money arithmetic in integer-paise TypeScript code** | Defining hard rules, clarifying-question UX, testing with 3 real users |

**Links:**
* Discovery Engine: `[Add your Vercel URL]/discovery`
* Deployed AI-Native MVP: `[Add your Vercel URL]/`
* Deck: `NL_Splitwise.pdf`

---

## 2. Sources and Volume Analysed

*Status: **Not collected yet** — run `/discovery` to fetch Apple App Store (India) reviews, YouTube Data API comments, and upload your Reddit / Google Play CSVs, then paste the exact code-computed funnel below.*

| Stage | Items | What Happened |
| :--- | :--- | :--- |
| Collected | `Not collected yet` | Total fetched/uploaded (deduplicated) |
| Out of scope (Non-India) | `Not collected yet` | Excluded via India-relevance filter |
| In scope (India) | `Not collected yet` | India, customer voice |
| Excluded after classification (`T13_off_topic`) | `Not collected yet` | Off-topic/spam |
| **Analysed Base (N)** | `Not collected yet` | Denominator for every `n of N` percentage |

**Bias Handling:**
* Public posts over-represent complaints; quietly settled 7-day expenses leave no public trace.
* Every theme is broken down by rating band (`1–2★` vs `4–5★`) and treated as a directional hypothesis for primary interviews.
* Forbidden levers (automated nudges, monetary incentives/gamification, pricing/paywalls, UPI rail changes) are locked to `controllability = 0`.

---

## 3. Golden Set: 20 Items Labelled Blind by Hand

*Status: **Not collected yet** — use the **Blind Golden Set (~20)** tab on `/discovery` to sample 20 stratified items, label them blind, and click Reveal to paste your exact agreement numbers below.*

| Field | Agreement (of 20) |
| :--- | :--- |
| Top theme | `Not collected yet` |
| Group type | `Not collected yet` |
| Journey stage | `Not collected yet` |
| Settlement method | `Not collected yet` |
| Full theme overlap (mean Jaccard) | `Not collected yet` |

**Where the engine failed (to be filled from your Golden Set reveal table):**
* Over-inference / extra themes: `Not collected yet`
* Ambiguous / short text: `Not collected yet`
* Metadata mismatch: `Not collected yet`

---

## 4. Where I Rejected or Corrected AI Output (2–3 Real Examples)

*Fill in 2–3 specific places where you overruled AI output during discovery, research, or MVP building:*

| # | What the AI Produced | What I Changed | Why |
| :--- | :--- | :--- | :--- |
| 1 | `Example placeholder — replace with your real correction from /discovery or /research` | | |
| 2 | `Example placeholder — replace with your real correction` | | |
| 3 | `Example placeholder — replace with your real correction` | | |

---

## 5. Engineering & Guardrail Verification (Verified in Code)

* **Unit Tests (`npm test`):** `12 of 12 passed` (`discovery.test.ts` 8 tests + `mvp.test.ts` 4 tests) covering PII masking, India-relevance filtering, Hinglish rules fallback, forbidden-lever `0` scoring, integer-paise uneven split math, and outside-UPI credit reconciliation.
* **Production Build (`npm run build`):** Passed cleanly across all 11 static & dynamic routes.
* **3-User MVP Testing (Phase 5):** `Not collected yet` — run the script on `/metrics` with 3 target users and record only what they actually did and said.
