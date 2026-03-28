"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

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

        const proxyUrl = `/api/pdf-proxy?url=${encodeURIComponent(pdfUrl)}`;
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

        const cssWidth = Math.max(wrap.clientWidth, 120);
        const base = page.getViewport({ scale: 1 });
        const scale = cssWidth / base.width;
        const viewport = page.getViewport({ scale });

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = "100%";
        canvas.style.height = "auto";

        const renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;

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
      className="relative flex h-full min-h-[180px] w-full flex-col items-center justify-center"
    >
      {loading ? (
        <div
          className="absolute inset-0 bg-gradient-to-b from-zinc-100 to-zinc-200/60 dark:from-zinc-800 dark:to-zinc-900"
          aria-hidden
        >
          <div className="absolute inset-0 animate-pulse bg-white/40 dark:bg-white/5" />
        </div>
      ) : null}
      <canvas
        ref={canvasRef}
        className="relative z-[1] max-h-full w-full object-contain"
        aria-label={`Cover preview for ${title}`}
      />
    </div>
  );
}
