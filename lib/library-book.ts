/** Book row shown in the UI (from Airtable via /api/books). */
export type LibraryBook = {
  id: string;
  title: string;
  pdfUrl: string;
  coverImageUrl?: string | null;
  courseBadge?: string | null;
  badgeTone?: string | null;
};
