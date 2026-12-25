import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  checkIndiaRelevance,
  computeContentHash,
  RawFeedbackInput,
} from "@/lib/discovery/cleaner";
import {
  fetchAppleAppStoreReviews,
  fetchYouTubeComments,
  parseFeedbackCsv,
} from "@/lib/discovery/ingest";
import { maskPersonalData } from "@/lib/discovery/masker";
import { readDiscoveryStore, writeDiscoveryStore } from "@/lib/discovery/store";
import { StoredDiscoveryItem } from "@/lib/discovery/analytics";
import { SOURCES } from "@/lib/discovery/taxonomy";

const IngestBodySchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("apple"),
    appId: z.string().min(4).max(20).optional(),
    country: z.string().length(2).optional(),
    pages: z.number().int().min(1).max(5).optional(),
  }),
  z.object({
    mode: z.literal("youtube"),
    videoUrlOrId: z.string().min(5),
    maxResults: z.number().int().min(1).max(100).optional(),
  }),
  z.object({
    mode: z.literal("csv"),
    csvText: z.string().min(5),
    defaultSource: z.enum(SOURCES).optional(),
  }),
]);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = IngestBodySchema.parse(body);

    let incoming: RawFeedbackInput[] = [];

    if (parsed.mode === "apple") {
      incoming = await fetchAppleAppStoreReviews(
        parsed.appId || "458023433",
        parsed.country || "in",
        parsed.pages || 2
      );
    } else if (parsed.mode === "youtube") {
      incoming = await fetchYouTubeComments(
        parsed.videoUrlOrId,
        parsed.maxResults || 50
      );
    } else {
      incoming = parseFeedbackCsv(
        parsed.csvText,
        parsed.defaultSource || "reddit_csv"
      );
    }

    const store = await readDiscoveryStore();
    const existingHashes = new Set(store.items.map((i) => i.contentHash));

    let addedCount = 0;
    let duplicateCount = 0;
    let nonIndiaCount = 0;
    let totalRedactions = 0;

    const newItems: StoredDiscoveryItem[] = [];

    for (const raw of incoming) {
      const contentHash = computeContentHash(raw.rawText);
      if (existingHashes.has(contentHash)) {
        duplicateCount += 1;
        continue;
      }
      existingHashes.add(contentHash);

      // Mask PII BEFORE storage or any LLM call
      const masked = maskPersonalData(raw.rawText);
      totalRedactions += masked.redactionsCount;

      const indiaCheck = checkIndiaRelevance(masked.maskedText, raw.countryHint);
      if (!indiaCheck.inScope) {
        nonIndiaCount += 1;
      }

      newItems.push({
        id: crypto.randomUUID(),
        contentHash,
        source: raw.source,
        externalId: raw.externalId || null,
        maskedText: masked.maskedText,
        redactionsCount: masked.redactionsCount,
        redactedTypes: masked.redactedTypes,
        rating: raw.rating ?? null,
        publishedAt: raw.publishedAt ?? null,
        publicUrl: raw.publicUrl ?? null,
        countryHint: raw.countryHint ?? null,
        inScopeIndia: indiaCheck.inScope,
        scopeReason: indiaCheck.reason,
        status: indiaCheck.inScope ? "collected" : "excluded_non_india",
        createdAt: new Date().toISOString(),
      });
      addedCount += 1;
    }

    store.items = [...newItems, ...store.items];
    await writeDiscoveryStore(store);

    return NextResponse.json({
      ok: true,
      fetched: incoming.length,
      added: addedCount,
      duplicatesSkipped: duplicateCount,
      outOfScopeNonIndia: nonIndiaCount,
      piiRedactionsApplied: totalRedactions,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ingest failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
