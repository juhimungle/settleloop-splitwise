"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FlaskConical,
  Loader2,
  Play,
  RefreshCw,
  Shield,
  Trash2,
} from "lucide-react";
import {
  GROUP_TYPES,
  JOURNEY_STAGES,
  SETTLEMENT_METHODS,
  SOURCES,
  type ClassificationOutput,
  type GoldenLabel,
  type ThemeDefinition,
} from "@/lib/discovery/taxonomy";
import type {
  FunnelMetrics,
  GoldenAgreementSummary,
  StoredDiscoveryItem,
  ThemeOpportunityRow,
} from "@/lib/discovery/analytics";

interface DiscoveryApiResponse {
  storageMode: "postgres" | "local_file";
  lastUpdatedAt: string | null;
  funnel: FunnelMetrics;
  opportunities: ThemeOpportunityRow[];
  taxonomy: ThemeDefinition[];
  items: StoredDiscoveryItem[];
  golden: {
    sampleIds: string[];
    items: Array<{
      id: string;
      source: string;
      rating?: number | null;
      maskedText: string;
      publishedAt?: string | null;
      classification?: ClassificationOutput;
    }>;
    labels: GoldenLabel[];
    revealed: boolean;
    agreement: GoldenAgreementSummary | null;
  };
  llmConfigured: boolean;
  youtubeConfigured: boolean;
}

type TabId = "overview" | "collect" | "sandbox" | "golden";

const SAMPLE_SANDBOX_TEXTS = [
  "Goa trip ke baad sabne GPay se bhej diya par Splitwise pe settle mark nahi kiya, balance abhi bhi pending dikh raha hai.",
  "Ask Rahul to pay 850 on rahul@oksbi or call 9876543210 — it feels so awkward to remind friends after 2 weeks.",
  "Simplify debts makes no sense! Why does it say I owe someone I never shared a bill with? Need clear breakdown.",
  "Daily limit of 3 expenses on free plan ruined our Manali trip tracking.",
];

export default function DiscoveryPage() {
  const [tab, setTab] = useState<TabId>("overview");
  const [data, setData] = useState<DiscoveryApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  // Collect states
  const [appleAppId, setAppleAppId] = useState("458023433");
  const [applePages, setApplePages] = useState(2);
  const [ytInput, setYtInput] = useState("");
  const [csvSource, setCsvSource] =
    useState<(typeof SOURCES)[number]>("reddit_csv");
  const [csvText, setCsvText] = useState("");

  // Sandbox states
  const [sandboxText, setSandboxText] = useState(SAMPLE_SANDBOX_TEXTS[0]);
  const [sandboxResult, setSandboxResult] = useState<{
    provider: string;
    maskedText: string;
    redactionsCount: number;
    redactedTypes: string[];
    output: ClassificationOutput;
    errorNote?: string;
  } | null>(null);

  // Golden set draft labels
  const [draftLabels, setDraftLabels] = useState<Record<string, GoldenLabel>>(
    {}
  );

  const loadState = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch("/api/discovery", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Discovery API returned HTTP ${res.status}`);
      }
      const json = (await res.json()) as DiscoveryApiResponse;
      setData(json);

      const map: Record<string, GoldenLabel> = {};
      for (const l of json.golden.labels) {
        map[l.itemId] = l;
      }
      setDraftLabels(map);
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setLoadError(
        isAbort
          ? "Loading the Discovery Engine timed out. The server may be waking up."
          : err instanceof Error
          ? err.message
          : "Failed to load discovery state."
      );
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  async function runAction(
    label: string,
    fn: () => Promise<Response>
  ): Promise<boolean> {
    setBusyMsg(label);
    setBannerMsg(null);
    try {
      const res = await fn();
      const json = await res.json();
      if (!res.ok) {
        setBannerMsg({
          type: "error",
          text: json.error || "Action failed.",
        });
        return false;
      }
      await loadState();
      return true;
    } catch (err) {
      setBannerMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Unexpected error",
      });
      return false;
    } finally {
      setBusyMsg(null);
    }
  }

  async function handleAppleFetch() {
    const ok = await runAction("Fetching Apple App Store (India) feed...", () =>
      fetch("/api/discovery/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "apple",
          appId: appleAppId,
          country: "in",
          pages: applePages,
        }),
      })
    );
    if (ok) {
      setBannerMsg({
        type: "ok",
        text: "Apple App Store public reviews fetched, deduplicated, and PII-masked.",
      });
    }
  }

  async function handleYouTubeFetch() {
    const ok = await runAction("Fetching YouTube public comments...", () =>
      fetch("/api/discovery/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "youtube",
          videoUrlOrId: ytInput,
          maxResults: 50,
        }),
      })
    );
    if (ok) {
      setBannerMsg({
        type: "ok",
        text: "YouTube comments fetched, deduplicated, and PII-masked.",
      });
    }
  }

  async function handleCsvUpload() {
    const ok = await runAction("Importing & masking CSV items...", () =>
      fetch("/api/discovery/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "csv",
          csvText,
          defaultSource: csvSource,
        }),
      })
    );
    if (ok) {
      setCsvText("");
      setBannerMsg({
        type: "ok",
        text: "CSV imported, deduplicated, filtered for India relevance, and PII-masked.",
      });
    }
  }

  async function handleBatchClassify(limit = 10) {
    const ok = await runAction(
      `Classifying up to ${limit} pending items...`,
      () =>
        fetch("/api/discovery/classify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "batch", limit }),
        })
    );
    if (ok) {
      setBannerMsg({
        type: "ok",
        text: "Classification batch complete. Funnel and opportunity scores updated.",
      });
    }
  }

  async function handleSandboxTest() {
    setBusyMsg("Running live classifier sandbox...");
    setBannerMsg(null);
    try {
      const res = await fetch("/api/discovery/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "sandbox", sandboxText }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBannerMsg({ type: "error", text: json.error || "Sandbox failed" });
        return;
      }
      setSandboxResult(json.result);
    } finally {
      setBusyMsg(null);
    }
  }

  async function handleGoldenSample() {
    await runAction("Sampling up to 20 stratified items...", () =>
      fetch("/api/discovery/golden", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sample", size: 20 }),
      })
    );
  }

  async function handleSaveGoldenLabel(itemId: string) {
    const label = draftLabels[itemId];
    if (!label) return;
    await runAction("Saving blind label...", () =>
      fetch("/api/discovery/golden", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_label", label }),
      })
    );
  }

  async function handleToggleReveal(revealed: boolean) {
    await runAction(
      revealed ? "Revealing AI labels & agreement..." : "Hiding AI labels...",
      () =>
        fetch("/api/discovery/golden", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "reveal", revealed }),
        })
    );
  }

  function updateDraft(
    itemId: string,
    patch: Partial<GoldenLabel>
  ) {
    setDraftLabels((prev) => {
      const current: GoldenLabel = prev[itemId] || {
        itemId,
        group_type: "unknown",
        journey_stage: "waiting_to_settle",
        settlement_method: "unknown",
        themes: ["T01_social_awkwardness"],
      };
      return {
        ...prev,
        [itemId]: { ...current, ...patch },
      };
    });
  }

  function exportJsonReport() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "discovery-evidence-export.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 flex flex-col items-center justify-center text-slate-600 gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
        <p className="text-sm font-medium">Loading Discovery Engine...</p>
      </div>
    );
  }

  if (loadError && !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-16">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 space-y-3">
          <h1 className="text-lg font-bold text-rose-950">
            Could not load Discovery Engine
          </h1>
          <p className="text-sm text-rose-900">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadState()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const funnel = data?.funnel;
  const isEmpty = !funnel || funnel.collected === 0;

  return (
    <div className="mx-auto max-w-[1112px] px-6 py-8 space-y-6 text-[#161A3A]">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl sm:text-[40px] font-bold text-[#161A3A]">
            AI Discovery Engine
          </h1>
          <p className="text-sm text-[#464B6B]">
            Public feedback analysis for shared expenses settled within 7 days ·
            Storage:{" "}
            <span className="font-medium text-slate-800">
              {data?.storageMode === "postgres"
                ? "Postgres"
                : "Local JSON (.data)"}
            </span>{" "}
            · LLM:{" "}
            <span className="font-medium text-slate-800">
              {data?.llmConfigured ? "API Configured" : "Rules-Mode Fallback"}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportJsonReport}
            disabled={!data}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            onClick={() => void loadState()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Permanent Bias Banner */}
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
        <div>
          <p className="font-semibold">
            Data Bias Notice (Public Feedback ≠ Full Population)
          </p>
          <p className="mt-0.5 text-amber-900">
            Public posts over-represent people with complaints, and expenses
            that settle quietly within 7 days leave no public trace. All theme
            counts are directional hypotheses to test in primary user
            interviews.
          </p>
        </div>
      </div>

      {/* Status / Busy */}
      {busyMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm text-teal-900">
          <Loader2 className="h-4 w-4 animate-spin" />
          {busyMsg}
        </div>
      )}
      {bannerMsg && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-sm ${
            bannerMsg.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          {bannerMsg.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {(
          [
            ["overview", "1. Funnel & Opportunities"],
            ["collect", "2. Collect & Classify"],
            ["sandbox", "3. Live Mentor Sandbox"],
            ["golden", "4. Blind Golden Set (~20)"],
          ] as Array<[TabId, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
              tab === id
                ? "bg-teal-700 text-white"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-6">
          {isEmpty ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Database className="mx-auto h-8 w-8 text-slate-400" />
              <h2 className="mt-3 text-lg font-semibold text-slate-900">
                Not collected yet
              </h2>
              <p className="mt-1 max-w-md mx-auto text-sm text-slate-600">
                Zero items in the discovery store. No synthetic reviews are
                pre-loaded. Go to <strong>Collect &amp; Classify</strong> to
                fetch Apple App Store public reviews, YouTube comments, or
                upload your CSV—or use the <strong>Live Mentor Sandbox</strong>{" "}
                to test classification immediately.
              </p>
              <div className="mt-4 flex justify-center gap-3">
                <button
                  onClick={() => setTab("collect")}
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Collect Real Data
                </button>
                <button
                  onClick={() => setTab("sandbox")}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Test Sandbox
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Code-computed Funnel */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                {[
                  ["Collected", funnel.collected],
                  ["Out-of-scope (Non-India)", funnel.outOfScopeNonIndia],
                  ["In-scope (India)", funnel.inScope],
                  ["Pending classification", funnel.notClassifiedYet],
                  ["Excluded (Off-topic)", funnel.excludedOffTopic],
                  ["Analysed Base (N)", funnel.analysedBase],
                ].map(([label, val]) => (
                  <div
                    key={String(label)}
                    className="rounded-xl border border-slate-200 bg-white p-3.5"
                  >
                    <div className="text-xs font-medium text-slate-500">
                      {label}
                    </div>
                    <div className="mt-1 text-2xl font-bold text-slate-900">
                      {val}
                    </div>
                  </div>
                ))}
              </div>

              {funnel.notClassifiedYet > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 p-4">
                  <div className="text-sm text-teal-950">
                    <strong>{funnel.notClassifiedYet}</strong> in-scope items
                    are waiting to be classified.
                  </div>
                  <button
                    onClick={() => void handleBatchClassify(10)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                  >
                    <Play className="h-4 w-4" />
                    Classify Next 10
                  </button>
                </div>
              )}

              {/* Opportunity Ranking Table */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-slate-900">
                      Opportunity Ranking (Base N = {funnel.analysedBase})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Score = (Prevalence % / 10) × Controllability (0–3) × Link
                      to 7-Day Metric (1–3). Forbidden levers score 0.
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Theme</th>
                        <th className="px-4 py-3">n of N</th>
                        <th className="px-4 py-3">1–2★ vs 4–5★</th>
                        <th className="px-4 py-3">Control</th>
                        <th className="px-4 py-3">Metric Link</th>
                        <th className="px-4 py-3">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data?.opportunities.map((row) => (
                        <tr key={row.themeId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">
                              {row.label}
                            </div>
                            <div className="text-xs text-slate-500">
                              {row.themeId}
                              {row.forbiddenLever && (
                                <span className="ml-2 inline-block rounded bg-rose-100 px-1.5 py-0.5 text-[11px] font-semibold text-rose-800">
                                  Forbidden Lever (Evidence Only)
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap font-medium">
                            {row.count} / {row.baseN} ({row.prevalencePct}%)
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600">
                            1–2★: {row.byRatingBand.low_1_2.count}/
                            {row.byRatingBand.low_1_2.total} · 4–5★:{" "}
                            {row.byRatingBand.high_4_5.count}/
                            {row.byRatingBand.high_4_5.total}
                          </td>
                          <td className="px-4 py-3">{row.controllability}/3</td>
                          <td className="px-4 py-3">{row.linkToMetric}/3</td>
                          <td className="px-4 py-3 font-bold text-teal-800">
                            {row.opportunityScore}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: COLLECT & CLASSIFY */}
      {tab === "collect" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Apple App Store */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="font-semibold text-slate-900">
              Apple App Store Public Feed (India)
            </h2>
            <p className="text-xs text-slate-600">
              Uses Apple&apos;s official public iTunes RSS JSON feed
              (`country=in`). Default ID `458023433` is Splitwise.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-medium text-slate-700">
                App ID
                <input
                  value={appleAppId}
                  onChange={(e) => setAppleAppId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-slate-700">
                Pages (1–5)
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={applePages}
                  onChange={(e) => setApplePages(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
            </div>
            <button
              onClick={() => void handleAppleFetch()}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Fetch Apple Reviews
            </button>
          </div>

          {/* YouTube Data API */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="font-semibold text-slate-900">
              YouTube Data API v3 (Public Comments)
            </h2>
            <p className="text-xs text-slate-600">
              Status:{" "}
              {data?.youtubeConfigured
                ? "YOUTUBE_API_KEY configured."
                : "YOUTUBE_API_KEY missing in .env (add key or use CSV)."}
            </p>
            <label className="block text-xs font-medium text-slate-700">
              Public YouTube Video URL or 11-char ID
              <input
                placeholder="https://www.youtube.com/watch?v=..."
                value={ytInput}
                onChange={(e) => setYtInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <button
              onClick={() => void handleYouTubeFetch()}
              disabled={!ytInput.trim()}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              Fetch YouTube Comments
            </button>
          </div>

          {/* CSV Upload */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-teal-700" />
                Manual CSV Upload (Reddit, Google Play, X, Blogs)
              </h2>
              <select
                value={csvSource}
                onChange={(e) =>
                  setCsvSource(e.target.value as (typeof SOURCES)[number])
                }
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium"
              >
                <option value="reddit_csv">Reddit CSV</option>
                <option value="google_play_csv">Google Play CSV</option>
                <option value="social_csv">X / Social CSV</option>
                <option value="other_csv">Other / Blog CSV</option>
              </select>
            </div>
            <p className="text-xs text-slate-600">
              Include a header row with a column named `text`, `review`,
              `comment`, `body`, or `summary` (optional: `rating`, `date`,
              `url`, `country`). PII is masked before storage.
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                file.text().then(setCsvText);
              }}
              className="block text-xs text-slate-600"
            />
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={`text,rating,country\n"Goa trip ke baad nobody marks UPI payments on Splitwise",3,IN`}
              className="w-full rounded-lg border border-slate-300 p-3 text-xs font-mono"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => void handleCsvUpload()}
                disabled={!csvText.trim()}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                Import &amp; Mask CSV
              </button>
              <button
                onClick={() =>
                  void runAction("Resetting store...", () =>
                    fetch("/api/discovery", { method: "DELETE" })
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Discovery Store
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LIVE MENTOR SANDBOX */}
      {tab === "sandbox" && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-start gap-3">
            <FlaskConical className="h-5 w-5 text-teal-700 mt-0.5" />
            <div>
              <h2 className="font-semibold text-slate-900">
                Mentor Live Classifier Sandbox (Does Not Alter Dataset)
              </h2>
              <p className="text-xs text-slate-600">
                Paste any English, Hindi, or Hinglish feedback—including fake
                UPI IDs, phone numbers, or names—to verify PII masking,
                India-relevance filtering, and Zod-validated structured output.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {SAMPLE_SANDBOX_TEXTS.map((sample, idx) => (
              <button
                key={idx}
                onClick={() => setSandboxText(sample)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 hover:bg-slate-100"
              >
                Sample {idx + 1}
              </button>
            ))}
          </div>

          <textarea
            rows={4}
            value={sandboxText}
            onChange={(e) => setSandboxText(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-3 text-sm"
          />

          <button
            onClick={() => void handleSandboxTest()}
            disabled={!sandboxText.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <Shield className="h-4 w-4" />
            Mask PII &amp; Classify
          </button>

          {sandboxResult && (
            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="text-xs font-semibold uppercase text-slate-500">
                  1. Pre-LLM PII Masking
                </div>
                <p className="text-sm text-slate-900">
                  {sandboxResult.maskedText}
                </p>
                <div className="text-xs text-slate-600">
                  Redactions: <strong>{sandboxResult.redactionsCount}</strong>{" "}
                  {sandboxResult.redactedTypes.length > 0 &&
                    `(${sandboxResult.redactedTypes.join(", ")})`}
                </div>
                <div className="text-xs text-slate-600">
                  Provider: <strong>{sandboxResult.provider}</strong>
                </div>
                {sandboxResult.errorNote && (
                  <div className="text-xs text-amber-800">
                    {sandboxResult.errorNote}
                  </div>
                )}
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs font-semibold uppercase text-slate-500 mb-2">
                  2. Structured Zod Output
                </div>
                <pre className="overflow-x-auto text-xs text-slate-800">
                  {JSON.stringify(sandboxResult.output, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BLIND GOLDEN SET */}
      {tab === "golden" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-900">
                Blind 20-Item Golden Set Validation
              </h2>
              <p className="text-xs text-slate-600">
                Label items blind before revealing AI outputs. Agreement and
                failure modes are computed in code.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => void handleGoldenSample()}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Sample 20 Stratified Items
              </button>
              {data?.golden.items.length ? (
                <button
                  onClick={() =>
                    void handleToggleReveal(!data.golden.revealed)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {data.golden.revealed
                    ? "Hide AI Labels"
                    : "Reveal AI Labels & Agreement"}
                </button>
              ) : null}
            </div>
          </div>

          {data?.golden.revealed && data.golden.agreement && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="font-semibold text-emerald-950 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Golden Set Agreement ({data.golden.agreement.totalPairs} paired
                items)
              </div>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-5 text-xs">
                <div>
                  Top Theme:{" "}
                  <strong>{data.golden.agreement.topThemePct}%</strong>
                </div>
                <div>
                  Group Type:{" "}
                  <strong>{data.golden.agreement.groupTypePct}%</strong>
                </div>
                <div>
                  Journey Stage:{" "}
                  <strong>{data.golden.agreement.journeyStagePct}%</strong>
                </div>
                <div>
                  Settlement:{" "}
                  <strong>{data.golden.agreement.settlementMethodPct}%</strong>
                </div>
                <div>
                  Full Theme Overlap:{" "}
                  <strong>{data.golden.agreement.meanThemeOverlapPct}%</strong>
                </div>
              </div>
            </div>
          )}

          {!data?.golden.items.length ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
              No golden set sampled yet. Classify some collected items first,
              then click <strong>Sample 20 Stratified Items</strong>.
            </div>
          ) : (
            <div className="space-y-3">
              {data.golden.items.map((item, idx) => {
                const draft = draftLabels[item.id] || {
                  itemId: item.id,
                  group_type: "unknown",
                  journey_stage: "waiting_to_settle",
                  settlement_method: "unknown",
                  themes: ["T01_social_awkwardness"],
                };
                const saved = data.golden.labels.some(
                  (l) => l.itemId === item.id
                );

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        #{idx + 1} · {item.source}{" "}
                        {item.rating ? `· ${item.rating}★` : ""}
                      </span>
                      <span
                        className={`font-semibold ${
                          saved ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {saved ? "Saved blind label" : "Not labelled yet"}
                      </span>
                    </div>
                    <p className="text-sm text-slate-900">{item.maskedText}</p>
                    <div className="grid gap-2 sm:grid-cols-4">
                      <select
                        value={draft.group_type}
                        onChange={(e) =>
                          updateDraft(item.id, {
                            group_type: e.target.value as GoldenLabel["group_type"],
                          })
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        {GROUP_TYPES.map((g) => (
                          <option key={g} value={g}>
                            Group: {g}
                          </option>
                        ))}
                      </select>
                      <select
                        value={draft.journey_stage}
                        onChange={(e) =>
                          updateDraft(item.id, {
                            journey_stage: e.target.value as GoldenLabel["journey_stage"],
                          })
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        {JOURNEY_STAGES.map((j) => (
                          <option key={j} value={j}>
                            Stage: {j}
                          </option>
                        ))}
                      </select>
                      <select
                        value={draft.settlement_method}
                        onChange={(e) =>
                          updateDraft(item.id, {
                            settlement_method: e.target
                              .value as GoldenLabel["settlement_method"],
                          })
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        {SETTLEMENT_METHODS.map((m) => (
                          <option key={m} value={m}>
                            Method: {m}
                          </option>
                        ))}
                      </select>
                      <select
                        value={draft.themes[0]}
                        onChange={(e) =>
                          updateDraft(item.id, { themes: [e.target.value] })
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        {data.taxonomy.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.id}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => void handleSaveGoldenLabel(item.id)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Save Blind Label
                      </button>
                      {data.golden.revealed && item.classification && (
                        <div className="text-xs text-slate-600">
                          <strong>AI:</strong>{" "}
                          {item.classification.themes.join(", ")} ·{" "}
                          {item.classification.group_type} ·{" "}
                          {item.classification.journey_stage}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
