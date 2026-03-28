"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { pdfViewerUrl } from "@/lib/pdf-viewer-url";

type Props = {
  pdfUrl: string;
  title: string;
  fallback: ReactNode;
};

/**
 * Renders the first page of a PDF to a canvas (Amazon-style cover preview).
 * Loads PDF via same-origin /api/pdf-proxy to avoid CORS.
 */
export function BookCoverFromPdf({ pdfUrl, title, fallback }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function renderPdf() {
      setLoading(true);
      setFailed(false);

      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

        const proxyUrl = pdfViewerUrl(pdfUrl);
        const task = pdfjs.getDocument({ url: proxyUrl });
        const pdf = await task.promise;
        if (cancelled) {
          await pdf.destroy();
          return;
        }
        pdfDocRef.current = pdf;

        const page = await pdf.getPage(1);
        await new Promise<void>((r) => requestAnimationFrame(() => r()));

        const wrap = wrapRef.current;
        const canvas = canvasRef.current;
        if (!wrap || !canvas || cancelled) {
          await pdf.destroy();
          return;
        }

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          await pdf.destroy();
          setFailed(true);
          setLoading(false);
          return;
        }

        const cw = Math.max(wrap.clientWidth, 120);
        let ch = wrap.clientHeight;
        if (ch < 8) {
          ch = Math.round((cw * 4) / 3);
        }
        ch = Math.max(ch, 160);
        const base = page.getViewport({ scale: 1 });
        const coverScale = Math.max(cw / base.width, ch / base.height);
        const viewport = page.getViewport({ scale: coverScale });

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        canvas.style.objectFit = "cover";
        canvas.style.objectPosition = "center";

        const renderTask = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = renderTask;
        try {
          await renderTask.promise;
        } catch {
          /* cancelled */
        }
        if (renderTaskRef.current === renderTask) {
          renderTaskRef.current = null;
        }

        if (!cancelled) setLoading(false);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLoading(false);
        }
      }
    }

    void renderPdf();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
      const d = pdfDocRef.current;
      pdfDocRef.current = null;
      if (d) void d.destroy();
    };
  }, [pdfUrl]);

  if (failed) {
    return <>{fallback}</>;
  }

  return (
    <div
      ref={wrapRef}
      className="relative h-full min-h-0 w-full overflow-hidden bg-muted/40"
    >
      {loading ? (
        <div
          className="absolute inset-0 z-[2] bg-muted/60"
          aria-hidden
        >
          <div className="absolute inset-0 animate-pulse bg-background/50" />
        </div>
      ) : null}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-[1] h-full w-full object-cover"
        aria-label={`Cover preview for ${title}`}
      />
    </div>
  );
}
