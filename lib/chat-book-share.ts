import type { LibraryBook } from "@/lib/library-book";
import { pdfReadPageUrl } from "@/lib/pdf-open-url";

const PREFIX = "[[book-share]]";

/**
 * Compact, parseable payload stored in message.text for shared library books.
 */
export function serializeBookShare(book: LibraryBook): string {
  const u = pdfReadPageUrl(book.pdfUrl);
  const payload = JSON.stringify({ t: book.title, u });
  return `${PREFIX}${payload}`;
}

export function parseBookShare(text: string): { title: string; href: string } | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith(PREFIX)) return null;
  try {
    const raw = trimmed.slice(PREFIX.length);
    const j = JSON.parse(raw) as { t?: unknown; u?: unknown };
    if (typeof j.t !== "string" || typeof j.u !== "string") return null;
    const title = j.t.trim();
    if (!title) return null;
    if (!j.u.startsWith("/pdf-view?url=")) return null;
    const qs = j.u.startsWith("/pdf-view?")
      ? j.u.slice("/pdf-view?".length)
      : "";
    const url = new URLSearchParams(qs).get("url");
    if (!url) return null;
    const decoded = decodeURIComponent(url);
    if (!/^https?:\/\//i.test(decoded)) return null;
    return { title, href: j.u };
  } catch {
    return null;
  }
}

export function isBookCommandInput(value: string): boolean {
  return /^\/book(?:\s|$)/i.test(value.trimStart());
}

/** Returns filter query after `/book`, or "" for "all"; null if not in /book command. */
export function parseBookCommandQuery(value: string): string | null {
  const t = value.trimStart();
  if (!/^\/book(?:\s|$)/i.test(t)) return null;
  return t.slice(5).trimStart();
}
