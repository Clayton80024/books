/**
 * Open PDFs through our proxy so the app controls headers (inline view vs forced download).
 */
export function pdfViewerUrl(remotePdfUrl: string): string {
  return `/api/pdf-proxy?url=${encodeURIComponent(remotePdfUrl)}`;
}
