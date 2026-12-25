import { RawFeedbackInput } from "./cleaner";

/**
 * Fetches public Apple App Store reviews via the official iTunes RSS JSON feed.
 * Default App ID 458023433 is Splitwise on the India ('in') App Store.
 */
export async function fetchAppleAppStoreReviews(
  appId = "458023433",
  country = "in",
  pages = 2
): Promise<RawFeedbackInput[]> {
  const results: RawFeedbackInput[] = [];

  for (let page = 1; page <= pages; page += 1) {
    const url = `https://itunes.apple.com/${encodeURIComponent(
      country
    )}/rss/customerreviews/page=${page}/id=${encodeURIComponent(
      appId
    )}/sortBy=mostRecent/json`;

    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      if (page === 1) {
        throw new Error(`Apple RSS feed returned HTTP ${res.status}`);
      }
      break;
    }

    const data = (await res.json()) as {
      feed?: {
        entry?: Array<{
          id?: { label?: string };
          title?: { label?: string };
          content?: { label?: string };
          "im:rating"?: { label?: string };
          updated?: { label?: string };
          link?: { attributes?: { href?: string } };
        }>;
      };
    };

    const entries = data.feed?.entry;
    if (!Array.isArray(entries) || entries.length === 0) break;

    for (const entry of entries) {
      const body = entry.content?.label?.trim();
      const title = entry.title?.label?.trim();
      if (!body) continue;

      const combined = title ? `${title}. ${body}` : body;
      const ratingNum = entry["im:rating"]?.label
        ? Number(entry["im:rating"].label)
        : null;

      results.push({
        source: "apple_app_store",
        externalId: entry.id?.label || undefined,
        rawText: combined,
        rating: Number.isFinite(ratingNum) ? ratingNum : null,
        publishedAt: entry.updated?.label || null,
        publicUrl: entry.link?.attributes?.href || null,
        countryHint: country,
      });
    }
  }

  return results;
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.replace("/", "").slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = parsed.searchParams.get("v");
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const shorts = parsed.pathname.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
    if (shorts?.[1]) return shorts[1];
  } catch {
    return null;
  }
  return null;
}

/**
 * Fetches public top-level comments via official YouTube Data API v3.
 */
export async function fetchYouTubeComments(
  videoUrlOrId: string,
  maxResults = 50
): Promise<RawFeedbackInput[]> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "YOUTUBE_API_KEY is not configured in .env. Add a YouTube Data API v3 key or upload a CSV instead."
    );
  }

  const videoId = extractYouTubeVideoId(videoUrlOrId);
  if (!videoId) {
    throw new Error("Invalid YouTube video URL or 11-character video ID.");
  }

  const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(
    videoId
  )}&maxResults=${Math.min(Math.max(maxResults, 1), 100)}&textFormat=plainText&key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`YouTube API ${res.status}: ${errText.slice(0, 160)}`);
  }

  const data = (await res.json()) as {
    items?: Array<{
      id?: string;
      snippet?: {
        topLevelComment?: {
          snippet?: {
            textDisplay?: string;
            publishedAt?: string;
          };
        };
      };
    }>;
  };

  const items = data.items || [];
  return items
    .map((item): RawFeedbackInput | null => {
      const text = item.snippet?.topLevelComment?.snippet?.textDisplay?.trim();
      if (!text) return null;
      return {
        source: "youtube_api",
        externalId: item.id,
        rawText: text,
        rating: null,
        publishedAt: item.snippet?.topLevelComment?.snippet?.publishedAt || null,
        publicUrl: `https://www.youtube.com/watch?v=${videoId}`,
        countryHint: null,
      };
    })
    .filter((x): x is RawFeedbackInput => x !== null);
}

/**
 * RFC-4180 style CSV parser supporting quoted newlines and commas.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const char = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field.trim());
      field = "";
    } else if (char === "\r" && next === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
      i += 1;
    } else if (char === "\n" || char === "\r") {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }

  return rows;
}

export function parseFeedbackCsv(
  csvText: string,
  defaultSource: RawFeedbackInput["source"] = "reddit_csv"
): RawFeedbackInput[] {
  const matrix = parseCsvRows(csvText);
  if (matrix.length < 2) return [];

  const headers = matrix[0].map((h) => h.toLowerCase().trim());
  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const textIdx = findCol(["text", "review", "comment", "body", "content", "feedback", "summary"]);
  if (textIdx === -1) {
    throw new Error(
      "CSV must include a column named 'text', 'review', 'comment', 'body', 'content', or 'summary'."
    );
  }

  const sourceIdx = findCol(["source", "platform"]);
  const ratingIdx = findCol(["rating", "stars", "score"]);
  const dateIdx = findCol(["date", "published", "created"]);
  const urlIdx = findCol(["url", "link"]);
  const countryIdx = findCol(["country", "region", "market"]);
  const idIdx = findCol(["id", "external_id"]);

  const items: RawFeedbackInput[] = [];

  for (let r = 1; r < matrix.length; r += 1) {
    const cols = matrix[r];
    const rawText = cols[textIdx]?.trim();
    if (!rawText) continue;

    let source: RawFeedbackInput["source"] = defaultSource;
    if (sourceIdx !== -1 && cols[sourceIdx]) {
      const s = cols[sourceIdx].toLowerCase();
      if (s.includes("play")) source = "google_play_csv";
      else if (s.includes("reddit")) source = "reddit_csv";
      else if (s.includes("apple") || s.includes("app store")) source = "apple_app_store";
      else if (s.includes("youtube")) source = "youtube_api";
      else if (s.includes("x") || s.includes("twitter") || s.includes("social")) source = "social_csv";
      else source = "other_csv";
    }

    const ratingRaw = ratingIdx !== -1 ? Number(cols[ratingIdx]) : NaN;

    items.push({
      source,
      externalId: idIdx !== -1 ? cols[idIdx] || undefined : undefined,
      rawText,
      rating: Number.isFinite(ratingRaw) && ratingRaw >= 1 && ratingRaw <= 5 ? ratingRaw : null,
      publishedAt: dateIdx !== -1 ? cols[dateIdx] || null : null,
      publicUrl: urlIdx !== -1 ? cols[urlIdx] || null : null,
      countryHint: countryIdx !== -1 ? cols[countryIdx] || null : null,
    });
  }

  return items;
}
