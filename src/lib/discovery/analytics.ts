import {
  ClassificationOutput,
  GoldenLabel,
  SOURCES,
  THEME_TAXONOMY,
} from "./taxonomy";
import { ClassifierProvider } from "./classifier";

export interface StoredDiscoveryItem {
  id: string;
  contentHash: string;
  source: (typeof SOURCES)[number];
  externalId?: string | null;
  maskedText: string;
  redactionsCount: number;
  redactedTypes: string[];
  rating?: number | null;
  publishedAt?: string | null;
  publicUrl?: string | null;
  countryHint?: string | null;
  inScopeIndia: boolean;
  scopeReason: string;
  status: "collected" | "classified" | "excluded_off_topic" | "excluded_non_india";
  provider?: ClassifierProvider;
  classification?: ClassificationOutput;
  createdAt: string;
}

export interface FunnelMetrics {
  collected: number;
  outOfScopeNonIndia: number;
  inScope: number;
  notClassifiedYet: number;
  excludedOffTopic: number;
  analysedBase: number;
}

export interface ThemeOpportunityRow {
  themeId: string;
  label: string;
  count: number;
  baseN: number;
  prevalencePct: number;
  controllability: 0 | 1 | 2 | 3;
  linkToMetric: 1 | 2 | 3;
  forbiddenLever: boolean;
  opportunityScore: number;
  rationale: string;
  bySource: Record<string, { count: number; total: number }>;
  byRatingBand: {
    low_1_2: { count: number; total: number };
    mid_3: { count: number; total: number };
    high_4_5: { count: number; total: number };
    unrated: { count: number; total: number };
  };
}

export function computeFunnelMetrics(items: StoredDiscoveryItem[]): FunnelMetrics {
  const collected = items.length;
  const outOfScopeNonIndia = items.filter((i) => !i.inScopeIndia || i.status === "excluded_non_india").length;
  const inScopeItems = items.filter((i) => i.inScopeIndia && i.status !== "excluded_non_india");
  const inScope = inScopeItems.length;
  const notClassifiedYet = inScopeItems.filter((i) => i.status === "collected").length;
  const excludedOffTopic = inScopeItems.filter(
    (i) =>
      i.status === "excluded_off_topic" ||
      (i.classification && i.classification.themes.includes("T13_off_topic"))
  ).length;
  const analysedBase = inScopeItems.filter(
    (i) =>
      i.status === "classified" &&
      i.classification &&
      !i.classification.themes.includes("T13_off_topic")
  ).length;

  return {
    collected,
    outOfScopeNonIndia,
    inScope,
    notClassifiedYet,
    excludedOffTopic,
    analysedBase,
  };
}

function getRatingBand(
  rating?: number | null
): "low_1_2" | "mid_3" | "high_4_5" | "unrated" {
  if (rating === null || rating === undefined || Number.isNaN(rating)) {
    return "unrated";
  }
  if (rating <= 2) return "low_1_2";
  if (rating === 3) return "mid_3";
  return "high_4_5";
}

export function computeThemeOpportunities(
  items: StoredDiscoveryItem[]
): ThemeOpportunityRow[] {
  const analysed = items.filter(
    (i) =>
      i.inScopeIndia &&
      i.status === "classified" &&
      i.classification &&
      !i.classification.themes.includes("T13_off_topic")
  );
  const baseN = analysed.length;

  const sourceTotals: Record<string, number> = {};
  const bandTotals = {
    low_1_2: 0,
    mid_3: 0,
    high_4_5: 0,
    unrated: 0,
  };

  for (const item of analysed) {
    sourceTotals[item.source] = (sourceTotals[item.source] || 0) + 1;
    bandTotals[getRatingBand(item.rating)] += 1;
  }

  const rows: ThemeOpportunityRow[] = THEME_TAXONOMY.filter(
    (t) => t.id !== "T13_off_topic"
  ).map((theme) => {
    const matching = analysed.filter((i) =>
      i.classification?.themes.includes(theme.id)
    );
    const count = matching.length;
    const prevalencePct = baseN > 0 ? Number(((count / baseN) * 100).toFixed(1)) : 0;

    const bySource: Record<string, { count: number; total: number }> = {};
    for (const src of SOURCES) {
      const total = sourceTotals[src] || 0;
      const srcCount = matching.filter((i) => i.source === src).length;
      if (total > 0 || srcCount > 0) {
        bySource[src] = { count: srcCount, total };
      }
    }

    const byRatingBand = {
      low_1_2: {
        count: matching.filter((i) => getRatingBand(i.rating) === "low_1_2").length,
        total: bandTotals.low_1_2,
      },
      mid_3: {
        count: matching.filter((i) => getRatingBand(i.rating) === "mid_3").length,
        total: bandTotals.mid_3,
      },
      high_4_5: {
        count: matching.filter((i) => getRatingBand(i.rating) === "high_4_5").length,
        total: bandTotals.high_4_5,
      },
      unrated: {
        count: matching.filter((i) => getRatingBand(i.rating) === "unrated").length,
        total: bandTotals.unrated,
      },
    };

    const opportunityScore = theme.forbiddenLever
      ? 0
      : Number(
          ((prevalencePct / 10) * theme.controllability * theme.linkToMetric).toFixed(2)
        );

    return {
      themeId: theme.id,
      label: theme.label,
      count,
      baseN,
      prevalencePct,
      controllability: theme.controllability,
      linkToMetric: theme.linkToMetric,
      forbiddenLever: theme.forbiddenLever,
      opportunityScore,
      rationale: theme.rationale,
      bySource,
      byRatingBand,
    };
  });

  return rows.sort((a, b) => b.opportunityScore - a.opportunityScore || b.count - a.count);
}

export interface GoldenComparisonRow {
  itemId: string;
  maskedText: string;
  source: string;
  human: GoldenLabel;
  engine: ClassificationOutput;
  topThemeMatch: boolean;
  groupTypeMatch: boolean;
  journeyStageMatch: boolean;
  settlementMethodMatch: boolean;
  themeJaccard: number;
  failureType: string;
}

export interface GoldenAgreementSummary {
  totalPairs: number;
  topThemePct: number;
  groupTypePct: number;
  journeyStagePct: number;
  settlementMethodPct: number;
  meanThemeOverlapPct: number;
  rows: GoldenComparisonRow[];
}

export function computeGoldenAgreement(
  items: StoredDiscoveryItem[],
  humanLabels: GoldenLabel[]
): GoldenAgreementSummary {
  const itemMap = new Map(items.map((i) => [i.id, i]));
  const rows: GoldenComparisonRow[] = [];

  for (const human of humanLabels) {
    const item = itemMap.get(human.itemId);
    if (!item || !item.classification) continue;
    const engine = item.classification;

    const topThemeMatch = human.themes[0] === engine.themes[0];
    const groupTypeMatch = human.group_type === engine.group_type;
    const journeyStageMatch = human.journey_stage === engine.journey_stage;
    const settlementMethodMatch = human.settlement_method === engine.settlement_method;

    const hSet = new Set(human.themes);
    const eSet = new Set(engine.themes);
    const intersection = Array.from(hSet).filter((t) => eSet.has(t)).length;
    const union = new Set([...hSet, ...eSet]).size;
    const themeJaccard = union > 0 ? intersection / union : 0;

    let failureType = "None";
    if (!topThemeMatch) {
      if (engine.themes.length > human.themes.length) {
        failureType = "Over-inference / extra themes";
      } else if (item.maskedText.length < 40) {
        failureType = "Ambiguous / short text";
      } else {
        failureType = "Theme mismatch";
      }
    } else if (!groupTypeMatch || !journeyStageMatch || !settlementMethodMatch) {
      failureType = "Metadata field mismatch";
    }

    rows.push({
      itemId: human.itemId,
      maskedText: item.maskedText,
      source: item.source,
      human,
      engine,
      topThemeMatch,
      groupTypeMatch,
      journeyStageMatch,
      settlementMethodMatch,
      themeJaccard,
      failureType,
    });
  }

  const totalPairs = rows.length;
  const pct = (n: number) =>
    totalPairs > 0 ? Number(((n / totalPairs) * 100).toFixed(1)) : 0;

  return {
    totalPairs,
    topThemePct: pct(rows.filter((r) => r.topThemeMatch).length),
    groupTypePct: pct(rows.filter((r) => r.groupTypeMatch).length),
    journeyStagePct: pct(rows.filter((r) => r.journeyStageMatch).length),
    settlementMethodPct: pct(rows.filter((r) => r.settlementMethodMatch).length),
    meanThemeOverlapPct:
      totalPairs > 0
        ? Number(
            ((rows.reduce((acc, r) => acc + r.themeJaccard, 0) / totalPairs) * 100).toFixed(1)
          )
        : 0,
    rows,
  };
}
