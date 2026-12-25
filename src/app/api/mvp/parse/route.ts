import { NextResponse } from "next/server";
import { z } from "zod";
import { extractGroupExpenses } from "@/lib/mvp/extractor";
import { computeSettlementPlan } from "@/lib/mvp/settlement-math";

const ParseBodySchema = z.object({
  rawNotes: z.string().min(3).max(3000),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { rawNotes } = ParseBodySchema.parse(body);

    const parsed = await extractGroupExpenses(rawNotes);
    const settlement = computeSettlementPlan(
      parsed.extracted.expenses,
      parsed.extracted.externalCredits
    );

    return NextResponse.json({
      ok: true,
      ...parsed,
      settlement,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse expenses" },
      { status: 400 }
    );
  }
}
