import type { LibraryBook } from "@/lib/library-book";

type AirtableRecord = {
  id: string;
  fields: Record<string, unknown>;
};

type AirtableListResponse = {
  records: AirtableRecord[];
  offset?: string;
};

type AirtableAttachment = {
  url?: string;
  thumbnails?: { large?: { url?: string }; small?: { url?: string } };
};

function getStr(fields: Record<string, unknown>, key: string): string | undefined {
  const v = fields[key];
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number") return String(v);
  return undefined;
}

function getOptionalStr(
  fields: Record<string, unknown>,
  key: string,
): string | undefined {
  const v = fields[key];
  if (v == null || v === "") return undefined;
  if (typeof v === "string") return v.trim() || undefined;
  if (typeof v === "number") return String(v);
  return undefined;
}

/** PDF column: plain URL string, or an attachments field (uses first file). */
function getPdfUrlFromField(
  fields: Record<string, unknown>,
  key: string,
): { pdfUrl?: string; thumbUrl?: string } {
  const v = fields[key];
  if (v == null) return {};
  if (typeof v === "string") {
    const s = v.trim();
    if (s.startsWith("http://") || s.startsWith("https://")) {
      return { pdfUrl: s };
    }
    return {};
  }
  if (Array.isArray(v) && v.length > 0) {
    const first = v[0] as AirtableAttachment;
    if (first && typeof first === "object" && typeof first.url === "string") {
      const pdfUrl = first.url.startsWith("http") ? first.url : undefined;
      const thumbUrl =
        first.thumbnails?.large?.url ?? first.thumbnails?.small?.url;
      return { pdfUrl, thumbUrl };
    }
  }
  return {};
}

export function getAirtableConfig():
  | { ok: true; apiKey: string; baseId: string; table: string; fields: FieldNames }
  | { ok: false; message: string } {
  const apiKey = process.env.AIRTABLE_API_KEY?.trim();
  const baseId = process.env.AIRTABLE_BASE_ID?.trim();
  const table =
    process.env.AIRTABLE_BOOKS_TABLE?.trim() ||
    process.env.AIRTABLE_TABLE_NAME?.trim();
  if (!apiKey || !baseId || !table) {
    return {
      ok: false,
      message:
        "Missing AIRTABLE_API_KEY, AIRTABLE_BASE_ID, or AIRTABLE_BOOKS_TABLE (or AIRTABLE_TABLE_NAME).",
    };
  }

  const pdfField =
    process.env.AIRTABLE_FIELD_PDF?.trim() ||
    process.env.AIRTABLE_FIELD_PDF_URL?.trim() ||
    "PDF URL";

  const fields: FieldNames = {
    title: process.env.AIRTABLE_FIELD_TITLE?.trim() || "Name",
    pdf: pdfField,
    coverImageUrl:
      process.env.AIRTABLE_FIELD_COVER_URL?.trim() || "Cover Image URL",
    courseBadge:
      process.env.AIRTABLE_FIELD_COURSE_BADGE?.trim() || "Course",
    badgeTone: process.env.AIRTABLE_FIELD_BADGE_TONE?.trim() || "Badge Tone",
  };
  return { ok: true, apiKey, baseId, table, fields };
}

type FieldNames = {
  title: string;
  pdf: string;
  coverImageUrl: string;
  courseBadge: string;
  badgeTone: string;
};

/**
 * Loads all rows from the configured table and maps them to LibraryBook.
 * Uses optional AIRTABLE_FILTER_FORMULA (Airtable formula language).
 */
export async function fetchLibraryBooksFromAirtable(): Promise<LibraryBook[]> {
  const cfg = getAirtableConfig();
  if (!cfg.ok) throw new Error(cfg.message);

  const { apiKey, baseId, table, fields } = cfg;
  const filterFormula = process.env.AIRTABLE_FILTER_FORMULA?.trim();

  const all: AirtableRecord[] = [];
  let offset: string | undefined;

  do {
    const url = new URL(
      `https://api.airtable.com/v0/${encodeURIComponent(baseId)}/${encodeURIComponent(table)}`,
    );
    url.searchParams.set("pageSize", "100");
    url.searchParams.set("sort[0][field]", fields.title);
    url.searchParams.set("sort[0][direction]", "asc");
    if (offset) url.searchParams.set("offset", offset);
    if (filterFormula) url.searchParams.set("filterByFormula", filterFormula);

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(
        `Airtable ${res.status}: ${errText.slice(0, 200)}`,
      );
    }

    const json = (await res.json()) as AirtableListResponse;
    all.push(...json.records);
    offset = json.offset;
  } while (offset);

  const books: LibraryBook[] = [];
  for (const rec of all) {
    const f = rec.fields;
    const title = getStr(f, fields.title);
    const { pdfUrl, thumbUrl } = getPdfUrlFromField(f, fields.pdf);
    if (!title || !pdfUrl) continue;

    let coverImageUrl = getOptionalStr(f, fields.coverImageUrl);
    if (!coverImageUrl && thumbUrl) coverImageUrl = thumbUrl;

    books.push({
      id: rec.id,
      title,
      pdfUrl,
      coverImageUrl: coverImageUrl ?? undefined,
      courseBadge: getOptionalStr(f, fields.courseBadge),
      badgeTone: getOptionalStr(f, fields.badgeTone),
    });
  }

  return books;
}
