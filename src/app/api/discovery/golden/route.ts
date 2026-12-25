import { NextResponse } from "next/server";
import { z } from "zod";
import { readDiscoveryStore, writeDiscoveryStore } from "@/lib/discovery/store";
import { GoldenLabelSchema } from "@/lib/discovery/taxonomy";

const GoldenActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("sample"),
    size: z.number().int().min(5).max(25).optional(),
  }),
  z.object({
    action: z.literal("save_label"),
    label: GoldenLabelSchema,
  }),
  z.object({
    action: z.literal("reveal"),
    revealed: z.boolean(),
  }),
]);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = GoldenActionSchema.parse(body);
    const store = await readDiscoveryStore();

    if (parsed.action === "sample") {
      const targetSize = parsed.size ?? 20;
      const eligible = store.items.filter(
        (i) => i.inScopeIndia && i.status === "classified"
      );

      if (eligible.length === 0) {
        return NextResponse.json(
          {
            error:
              "No classified India-scope items available yet. Collect and classify items first.",
          },
          { status: 400 }
        );
      }

      // Stratified sample across sources
      const bySource = new Map<string, typeof eligible>();
      for (const item of eligible) {
        const list = bySource.get(item.source) || [];
        list.push(item);
        bySource.set(item.source, list);
      }

      const sampled: string[] = [];
      let round = 0;
      while (sampled.length < targetSize && sampled.length < eligible.length) {
        let addedInRound = false;
        for (const [, list] of bySource.entries()) {
          if (round < list.length && sampled.length < targetSize) {
            sampled.push(list[round].id);
            addedInRound = true;
          }
        }
        if (!addedInRound) break;
        round += 1;
      }

      store.goldenSampleIds = sampled;
      store.goldenLabels = [];
      store.goldenRevealed = false;
      await writeDiscoveryStore(store);

      return NextResponse.json({
        ok: true,
        sampledCount: sampled.length,
      });
    }

    if (parsed.action === "save_label") {
      const existingIdx = store.goldenLabels.findIndex(
        (l) => l.itemId === parsed.label.itemId
      );
      if (existingIdx >= 0) {
        store.goldenLabels[existingIdx] = parsed.label;
      } else {
        store.goldenLabels.push(parsed.label);
      }
      await writeDiscoveryStore(store);
      return NextResponse.json({ ok: true, count: store.goldenLabels.length });
    }

    store.goldenRevealed = parsed.revealed;
    await writeDiscoveryStore(store);
    return NextResponse.json({ ok: true, revealed: store.goldenRevealed });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Golden set action failed" },
      { status: 400 }
    );
  }
}
