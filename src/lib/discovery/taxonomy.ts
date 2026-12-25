import { z } from "zod";

export const GROUP_TYPES = [
  "trip",
  "flatmates",
  "couples",
  "colleagues",
  "family",
  "friends_general",
  "unknown",
] as const;

export const JOURNEY_STAGES = [
  "adding_expense",
  "checking_balance",
  "waiting_to_settle",
  "settling_up",
  "post_settlement",
  "off_topic",
] as const;

export const SETTLEMENT_METHODS = [
  "in_app",
  "upi_direct",
  "cash",
  "bank_transfer",
  "mixed",
  "unsettled",
  "unknown",
] as const;

export const SOURCES = [
  "apple_app_store",
  "google_play_csv",
  "reddit_csv",
  "youtube_api",
  "social_csv",
  "other_csv",
] as const;

export type ThemeDefinition = {
  id: string;
  label: string;
  description: string;
  controllability: 0 | 1 | 2 | 3;
  linkToMetric: 1 | 2 | 3;
  forbiddenLever: boolean;
  rationale: string;
};

/**
 * Fixed taxonomy for shared-expense settlement discovery.
 * Controllability is 0 when addressing the theme would require a forbidden lever
 * (automated nudges, monetary incentives/gamification, pricing/paywall, or changing UPI/payment rails).
 */
export const THEME_TAXONOMY: readonly ThemeDefinition[] = [
  {
    id: "T01_social_awkwardness",
    label: "Social awkwardness around asking/reminding",
    description:
      "Users hesitate to chase friends, flatmates, or colleagues for money, or feel uncomfortable bringing up small/old balances.",
    controllability: 3,
    linkToMetric: 3,
    forbiddenLever: false,
    rationale:
      "Product can reduce social friction via context-rich summaries and closure workflows without sending automated nudges.",
  },
  {
    id: "T02_balance_trust_math",
    label: "Doubt or confusion over balance math & simplify-debts",
    description:
      "Users distrust simplified totals, currency/tax splits, or cannot trace how a net balance was calculated.",
    controllability: 3,
    linkToMetric: 3,
    forbiddenLever: false,
    rationale:
      "Transparent, auditable per-expense breakdowns directly unblock users who stall settlement to verify numbers.",
  },
  {
    id: "T03_messy_itemized_splits",
    label: "Friction splitting itemized bills, receipts, and unequal shares",
    description:
      "Logging uneven restaurant bills, shared groceries, or partial exclusions is tedious, delaying expense entry or accuracy.",
    controllability: 3,
    linkToMetric: 2,
    forbiddenLever: false,
    rationale:
      "AI-assisted receipt/text parsing can make uneven splits effortless, getting accurate balances into the 7-day window.",
  },
  {
    id: "T04_cross_app_upi_sync",
    label: "Paid via UPI/cash outside app, never marked settled",
    description:
      "Participants pay via GPay/PhonePe/Paytm/cash outside Splitwise, so balances stay open or get double-counted.",
    controllability: 2,
    linkToMetric: 3,
    forbiddenLever: false,
    rationale:
      "Cannot alter UPI rails, but product can make user-provided reconciliation and 'mark settled' effortless.",
  },
  {
    id: "T05_free_tier_paywall",
    label: "Free-tier daily expense limits / paywall friction",
    description:
      "Users complain about daily expense caps, ads, or Pro paywalls blocking trip or flatmate logging.",
    controllability: 0,
    linkToMetric: 2,
    forbiddenLever: true,
    rationale:
      "Pricing and paywall changes are out-of-scope product levers; tracked as evidence only.",
  },
  {
    id: "T06_forgotten_backlog",
    label: "Forgotten or delayed expense logging & mental backlog",
    description:
      "Bills pile up after a trip or month-end, or users lose track of who paid what before adding them.",
    controllability: 3,
    linkToMetric: 3,
    forbiddenLever: false,
    rationale:
      "Lowering capture friction right after spending keeps expenses inside the 7-day settlement window.",
  },
  {
    id: "T07_multi_payer_partial",
    label: "Partial payments & multi-payer confusion",
    description:
      "Group members pay in parts, offset against another bill, or get confused when multiple people paid different shares.",
    controllability: 3,
    linkToMetric: 3,
    forbiddenLever: false,
    rationale:
      "Clear partial-settlement tracking and offset explanations prevent stalled balances.",
  },
  {
    id: "T08_group_coordination_inertia",
    label: "Waiting for everyone to finish adding expenses",
    description:
      "Members wait until 'everyone adds their bills' (e.g. end of trip or month-end), pushing settlement past 7 days.",
    controllability: 2,
    linkToMetric: 3,
    forbiddenLever: false,
    rationale:
      "Helping groups close mini-batches or clearly see what is ready to settle reduces waiting.",
  },
  {
    id: "T09_disputed_items",
    label: "Disagreements on who participated or fairness of split",
    description:
      "Disputes over whether someone drank/ate/used an item, causing people to stall paying their share.",
    controllability: 2,
    linkToMetric: 2,
    forbiddenLever: false,
    rationale:
      "Clear item-level attribution and calm dispute notes help resolve disagreements faster.",
  },
  {
    id: "T10_cashflow_timing",
    label: "Waiting for salary / payday / liquidity",
    description:
      "Users intentionally delay settling large rent or trip balances until salary day or next month.",
    controllability: 1,
    linkToMetric: 2,
    forbiddenLever: false,
    rationale:
      "Personal liquidity is external, though breaking large balances into clear milestones may help.",
  },
  {
    id: "T11_bugs_sync_login",
    label: "App bugs, sync delays, login, or UI friction",
    description:
      "Crashes, slow loading, notification glitches, or sync errors between group members.",
    controllability: 2,
    linkToMetric: 1,
    forbiddenLever: false,
    rationale:
      "Reliability issues block checking balances, though link to 7-day settlement speed is indirect.",
  },
  {
    id: "T12_smooth_positive",
    label: "Positive experience / smooth settlement",
    description:
      "User reports that splitting and settling worked smoothly with no major blocker.",
    controllability: 1,
    linkToMetric: 1,
    forbiddenLever: false,
    rationale:
      "Tracked separately to counter negative complaint bias in public reviews.",
  },
  {
    id: "T13_off_topic",
    label: "Off-topic / spam / unrelated",
    description: "Not about shared expenses, group bills, or settlement behavior.",
    controllability: 0,
    linkToMetric: 1,
    forbiddenLever: false,
    rationale: "Excluded from analysed base after classification.",
  },
] as const;

export const THEME_IDS = THEME_TAXONOMY.map((t) => t.id) as [string, ...string[]];

export const ClassificationSchema = z.object({
  group_type: z.enum(GROUP_TYPES),
  journey_stage: z.enum(JOURNEY_STAGES),
  settlement_method: z.enum(SETTLEMENT_METHODS),
  blocker: z.string().min(1).max(160),
  unmet_need: z.string().min(1).max(200),
  supporting_quote: z.string().min(1).max(220),
  confidence: z.number().min(0).max(1),
  themes: z
    .array(z.enum(THEME_IDS))
    .min(1)
    .max(3),
  is_india_relevant: z.boolean(),
});

export type ClassificationOutput = z.infer<typeof ClassificationSchema>;

export const GoldenLabelSchema = z.object({
  itemId: z.string(),
  group_type: z.enum(GROUP_TYPES),
  journey_stage: z.enum(JOURNEY_STAGES),
  settlement_method: z.enum(SETTLEMENT_METHODS),
  themes: z.array(z.enum(THEME_IDS)).min(1).max(3),
  notes: z.string().max(400).optional(),
});

export type GoldenLabel = z.infer<typeof GoldenLabelSchema>;
