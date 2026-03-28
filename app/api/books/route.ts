import { NextResponse } from "next/server";
import {
  fetchLibraryBooksFromAirtable,
  getAirtableConfig,
} from "@/lib/airtable-books";

/**
 * Public catalog: books are stored in Airtable; this route proxies with the API key server-side.
 */
export async function GET() {
  const cfg = getAirtableConfig();
  if (!cfg.ok) {
    return NextResponse.json(
      { error: cfg.message, books: [] },
      { status: 503 },
    );
  }

  try {
    const books = await fetchLibraryBooksFromAirtable();
    return NextResponse.json({ books });
  } catch (e: unknown) {
    const message =
      e instanceof Error ? e.message : "Failed to load books from Airtable";
    return NextResponse.json({ error: message, books: [] }, { status: 502 });
  }
}
