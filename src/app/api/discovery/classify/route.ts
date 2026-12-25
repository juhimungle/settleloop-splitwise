import { NextResponse } from "next/server";
import { z } from "zod";
import { classifyFeedbackItem } from "@/lib/discovery/classifier";
import { readDiscoveryStore, writeDiscoveryStore } from "@/lib/discovery/store";

const ClassifyRequestSchema = z.object({
  mode: z.enum(["batch", "sandbox"]),
  limit: z.number().int().min(1).max(30).optional(),
  sandboxText: z.string().min(3).max(2000).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ClassifyRequestSchema.parse(body);

    if (parsed.mode === "sandbox") {
      if (!parsed.sandboxText) {
        return NextResponse.json(
          { error: "sandboxText is required for sandbox mode" },
          { status: 400 }
        );
      }
      const result = await classifyFeedbackItem(parsed.sandboxText);
      return NextResponse.json({ ok: true, result });
    }

    const store = await readDiscoveryStore();
    const limit = parsed.limit ?? 10;

    const pendingIndices: number[] = [];
    for (let i = 0; i < store.items.length; i += 1) {
      const item = store.items[i];
      if (item.inScopeIndia && item.status === "collected") {
        pendingIndices.push(i);
        if (pendingIndices.length >= limit) break;
      }
    }

    let classifiedCount = 0;
    let offTopicCount = 0;
    let nonIndiaByLlmCount = 0;
    const providersUsed: Record<string, number> = {};

    for (const idx of pendingIndices) {
      const item = store.items[idx];
      const res = await classifyFeedbackItem(item.maskedText);

      providersUsed[res.provider] = (providersUsed[res.provider] || 0) + 1;

      if (!res.output.is_india_relevant) {
        item.inScopeIndia = false;
        item.scopeReason = "Excluded as non-India during classification";
        item.status = "excluded_non_india";
        item.provider = res.provider;
        item.classification = res.output;
        nonIndiaByLlmCount += 1;
      } else if (res.output.themes.includes("T13_off_topic")) {
        item.status = "excluded_off_topic";
        item.provider = res.provider;
        item.classification = res.output;
        offTopicCount += 1;
      } else {
        item.status = "classified";
        item.provider = res.provider;
        item.classification = res.output;
        classifiedCount += 1;
      }
    }

    await writeDiscoveryStore(store);

    return NextResponse.json({
      ok: true,
      processed: pendingIndices.length,
      classified: classifiedCount,
      excludedOffTopic: offTopicCount,
      excludedNonIndia: nonIndiaByLlmCount,
      providersUsed,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Classification failed" },
      { status: 400 }
    );
  }
}
