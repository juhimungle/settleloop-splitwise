import fs from "fs/promises";
import path from "path";
import postgres from "postgres";

export interface ResearchNoteEntry {
  id: string;
  respondentType: "quick_settler" | "slow_settler" | "mixed";
  groupContext: "trip" | "flatmates" | "colleagues" | "couples" | "family" | "friends_general";
  channel: "interview" | "survey";
  maskedSummary: string;
  settlementBehavior: string;
  keyQuote: string;
  createdAt: string;
}

export interface ResearchStoreData {
  notes: ResearchNoteEntry[];
  approvedProblemId: string | null;
  customProblemStatement: string | null;
  lastUpdatedAt: string | null;
}

const EMPTY_RESEARCH: ResearchStoreData = {
  notes: [],
  approvedProblemId: null,
  customProblemStatement: null,
  lastUpdatedAt: null,
};

const DATA_DIR = path.join(process.cwd(), ".data");
const RESEARCH_PATH = path.join(DATA_DIR, "research-store.json");

let pgClient: ReturnType<typeof postgres> | null = null;
function getPgClient() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (!pgClient) pgClient = postgres(url, { max: 3, idle_timeout: 20 });
  return pgClient;
}

export async function readResearchStore(): Promise<ResearchStoreData> {
  const sql = getPgClient();
  if (sql) {
    await sql`
      CREATE TABLE IF NOT EXISTS discovery_state (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    const rows = await sql<{ payload: ResearchStoreData }[]>`
      SELECT payload FROM discovery_state WHERE id = 'research' LIMIT 1
    `;
    if (rows.length > 0 && rows[0].payload) return rows[0].payload;
    return { ...EMPTY_RESEARCH };
  }

  try {
    const raw = await fs.readFile(RESEARCH_PATH, "utf-8");
    return JSON.parse(raw) as ResearchStoreData;
  } catch {
    return { ...EMPTY_RESEARCH };
  }
}

export async function writeResearchStore(data: ResearchStoreData): Promise<void> {
  const nextData: ResearchStoreData = {
    ...data,
    lastUpdatedAt: new Date().toISOString(),
  };

  const sql = getPgClient();
  if (sql) {
    await sql`
      CREATE TABLE IF NOT EXISTS discovery_state (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      INSERT INTO discovery_state (id, payload, updated_at)
      VALUES ('research', ${sql.json(nextData as unknown as postgres.JSONValue)}, NOW())
      ON CONFLICT (id) DO UPDATE
      SET payload = EXCLUDED.payload, updated_at = NOW()
    `;
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(RESEARCH_PATH, JSON.stringify(nextData, null, 2), "utf-8");
}
