import fs from "fs/promises";
import path from "path";
import postgres from "postgres";
import { StoredDiscoveryItem } from "./analytics";
import { GoldenLabel } from "./taxonomy";

export interface DiscoveryStoreData {
  items: StoredDiscoveryItem[];
  goldenSampleIds: string[];
  goldenLabels: GoldenLabel[];
  goldenRevealed: boolean;
  lastUpdatedAt: string | null;
}

const EMPTY_STORE: DiscoveryStoreData = {
  items: [],
  goldenSampleIds: [],
  goldenLabels: [],
  goldenRevealed: false,
  lastUpdatedAt: null,
};

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "discovery-store.json");

let pgClient: ReturnType<typeof postgres> | null = null;

function getPgClient() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (!pgClient) {
    pgClient = postgres(url, { max: 3, idle_timeout: 20 });
  }
  return pgClient;
}

async function ensurePgTable(sql: ReturnType<typeof postgres>) {
  await sql`
    CREATE TABLE IF NOT EXISTS discovery_state (
      id TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}

export function getStorageMode(): "postgres" | "local_file" {
  return process.env.DATABASE_URL?.trim() ? "postgres" : "local_file";
}

export async function readDiscoveryStore(): Promise<DiscoveryStoreData> {
  const sql = getPgClient();
  if (sql) {
    await ensurePgTable(sql);
    const rows = await sql<{ payload: DiscoveryStoreData }[]>`
      SELECT payload FROM discovery_state WHERE id = 'default' LIMIT 1
    `;
    if (rows.length > 0 && rows[0].payload) {
      return rows[0].payload;
    }
    return { ...EMPTY_STORE };
  }

  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    return JSON.parse(raw) as DiscoveryStoreData;
  } catch {
    return { ...EMPTY_STORE };
  }
}

export async function writeDiscoveryStore(
  data: DiscoveryStoreData
): Promise<void> {
  const nextData: DiscoveryStoreData = {
    ...data,
    lastUpdatedAt: new Date().toISOString(),
  };

  const sql = getPgClient();
  if (sql) {
    await ensurePgTable(sql);
    await sql`
      INSERT INTO discovery_state (id, payload, updated_at)
      VALUES ('default', ${sql.json(nextData as unknown as postgres.JSONValue)}, NOW())
      ON CONFLICT (id) DO UPDATE
      SET payload = EXCLUDED.payload, updated_at = NOW()
    `;
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(nextData, null, 2), "utf-8");
}

export async function resetDiscoveryStore(): Promise<void> {
  await writeDiscoveryStore({ ...EMPTY_STORE });
}
