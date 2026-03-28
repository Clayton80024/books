/**
 * In-app reader (HTML + pdf.js) — avoids browser “save file” heuristics for tricky PDFs.
 */
export function pdfReadPageUrl(remotePdfUrl: string): string {
  return `/pdf-view?url=${encodeURIComponent(remotePdfUrl)}`;
}
