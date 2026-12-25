import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { maskPersonalData } from "@/lib/discovery/masker";
import { readResearchStore, writeResearchStore } from "@/lib/research/store";

export const dynamic = "force-dynamic";

const AddNoteSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_note"),
    respondentType: z.enum(["quick_settler", "slow_settler", "mixed"]),
    groupContext: z.enum([
      "trip",
      "flatmates",
      "colleagues",
      "couples",
      "family",
      "friends_general",
    ]),
    channel: z.enum(["interview", "survey"]),
    rawSummary: z.string().min(5).max(1500),
    settlementBehavior: z.string().min(2).max(400),
    keyQuote: z.string().min(2).max(300),
  }),
  z.object({
    action: z.literal("approve_problem"),
    problemId: z.string().min(1),
    customStatement: z.string().max(600).optional(),
  }),
  z.object({
    action: z.literal("delete_note"),
    noteId: z.string().min(1),
  }),
]);

export async function GET() {
  try {
    const store = await readResearchStore();
    return NextResponse.json(store);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load research" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = AddNoteSchema.parse(body);
    const store = await readResearchStore();

    if (parsed.action === "add_note") {
      const maskedSummary = maskPersonalData(parsed.rawSummary).maskedText;
      const maskedQuote = maskPersonalData(parsed.keyQuote).maskedText;
      const maskedBehavior = maskPersonalData(parsed.settlementBehavior).maskedText;

      store.notes.unshift({
        id: crypto.randomUUID(),
        respondentType: parsed.respondentType,
        groupContext: parsed.groupContext,
        channel: parsed.channel,
        maskedSummary,
        settlementBehavior: maskedBehavior,
        keyQuote: maskedQuote,
        createdAt: new Date().toISOString(),
      });
      await writeResearchStore(store);
      return NextResponse.json({ ok: true, count: store.notes.length });
    }

    if (parsed.action === "delete_note") {
      store.notes = store.notes.filter((n) => n.id !== parsed.noteId);
      await writeResearchStore(store);
      return NextResponse.json({ ok: true });
    }

    store.approvedProblemId = parsed.problemId;
    store.customProblemStatement = parsed.customStatement?.trim() || null;
    await writeResearchStore(store);
    return NextResponse.json({ ok: true, approvedProblemId: store.approvedProblemId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Research action failed" },
      { status: 400 }
    );
  }
}
