import { NextResponse } from "next/server";
import {
  computeFunnelMetrics,
  computeGoldenAgreement,
  computeThemeOpportunities,
} from "@/lib/discovery/analytics";
import {
  getStorageMode,
  readDiscoveryStore,
  resetDiscoveryStore,
} from "@/lib/discovery/store";
import { THEME_TAXONOMY } from "@/lib/discovery/taxonomy";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const store = await readDiscoveryStore();
    const funnel = computeFunnelMetrics(store.items);
    const opportunities = computeThemeOpportunities(store.items);
    const goldenAgreement = store.goldenRevealed
      ? computeGoldenAgreement(store.items, store.goldenLabels)
      : null;

    const goldenItems = store.goldenSampleIds
      .map((id) => store.items.find((item) => item.id === id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .map((item) => ({
        id: item.id,
        source: item.source,
        rating: item.rating,
        maskedText: item.maskedText,
        publishedAt: item.publishedAt,
        classification: store.goldenRevealed ? item.classification : undefined,
      }));

    return NextResponse.json({
      storageMode: getStorageMode(),
      lastUpdatedAt: store.lastUpdatedAt,
      funnel,
      opportunities,
      taxonomy: THEME_TAXONOMY,
      items: store.items,
      golden: {
        sampleIds: store.goldenSampleIds,
        items: goldenItems,
        labels: store.goldenLabels,
        revealed: store.goldenRevealed,
        agreement: goldenAgreement,
      },
      llmConfigured: Boolean(
        process.env.GROQ_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim()
      ),
      youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load discovery state" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await resetDiscoveryStore();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to reset store" },
      { status: 500 }
    );
  }
}
