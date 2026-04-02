"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ArrowLeft,
  Loader2,
  Maximize2,
  Minimize2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  exitFullscreen,
  getFullscreenElement,
  requestFullscreen,
} from "@/lib/fullscreen";
import { pdfViewerUrl } from "@/lib/pdf-viewer-url";
import { cn } from "@/lib/utils";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";

/** Precompute layout heights (cheap) so virtualized slots reserve space before canvas render. */
async function computePageHeights(
  pdf: PDFDocumentProxy,
  maxW: number,
): Promise<number[]> {
  const n = pdf.numPages;
  const tasks = Array.from({ length: n }, (_, i) =>
    pdf.getPage(i + 1).then((page) => {
      const base = page.getViewport({ scale: 1 });
      const scale = maxW / base.width;
      return page.getViewport({ scale }).height;
    }),
  );
  return Promise.all(tasks);
}

function PdfPageCanvas({
  pdf,
  pageNum,
  maxWidth,
}: {
  pdf: PDFDocumentProxy;
  pageNum: number;
  maxWidth: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas || maxWidth < 40) return;

    const cancelRender = () => {
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
    };

    (async () => {
      cancelRender();

      const page = await pdf.getPage(pageNum);
      if (cancelled) return;

      const base = page.getViewport({ scale: 1 });
      const scale = maxWidth / base.width;
      const viewport = page.getViewport({ scale });
      const ctx = canvas.getContext("2d");
      if (!ctx || cancelled) return;

      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);

      const task = page.render({ canvasContext: ctx, viewport });
      renderTaskRef.current = task;
      try {
        await task.promise;
      } catch {
        /* RenderTask.cancel() rejects the promise */
      }
      if (renderTaskRef.current === task) {
        renderTaskRef.current = null;
      }
    })();

    return () => {
      cancelled = true;
      cancelRender();
    };
  }, [pdf, pageNum, maxWidth]);

  return (
    <canvas
      ref={canvasRef}
      className="mx-auto block h-auto max-w-full rounded-sm shadow-sm ring-1 ring-border/40"
    />
  );
}

/** Renders a page only when near the viewport; placeholder keeps scroll height stable. */
function VirtualPdfPageSlot({
  pdf,
  pageNum,
  maxWidth,
  placeholderHeight,
}: {
  pdf: PDFDocumentProxy;
  pageNum: number;
  maxWidth: number;
  placeholderHeight: number;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldRender(true);
        }
      },
      { root: null, rootMargin: "480px 0px", threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={rootRef} className="min-w-0">
      {shouldRender ? (
        <PdfPageCanvas
          pdf={pdf}
          pageNum={pageNum}
          maxWidth={maxWidth}
        />
      ) : (
        <div
          className="mx-auto flex max-w-full items-center justify-center rounded-sm bg-muted/15 ring-1 ring-border/25"
          style={{
            minHeight: Math.max(placeholderHeight, 120),
          }}
          aria-hidden
        />
      )}
    </div>
  );
}

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2.5;
const ZOOM_STEP = 0.1;

function clampZoom(z: number) {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 10) / 10));
}

function PdfScrollBody({
  proxyUrl,
  wide,
  zoom,
}: {
  proxyUrl: string;
  wide?: boolean;
  zoom: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pdfRef = useRef<PDFDocumentProxy | null>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [maxW, setMaxW] = useState(720);
  const [pageHeights, setPageHeights] = useState<number[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    setErr(null);
    setPdf(null);
    setPageHeights(null);

    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
        // Load bytes with fetch (no-store) then pass data — avoids pdf.js / browser URL cache
        // serving the wrong document when switching books in production.
        const res = await fetch(proxyUrl, {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!res.ok) throw new Error("proxy fetch failed");
        const buf = await res.arrayBuffer();
        if (cancelled) return;
        const task = pdfjs.getDocument({ data: new Uint8Array(buf) });
        const doc = await task.promise;
        if (cancelled) {
          await doc.destroy();
          return;
        }
        if (pdfRef.current) {
          void pdfRef.current.destroy();
        }
        pdfRef.current = doc;
        setPdf(doc);
      } catch {
        if (!cancelled) setErr("Could not load this PDF. Try again later.");
      }
    })();

    return () => {
      cancelled = true;
      if (pdfRef.current) {
        void pdfRef.current.destroy();
        pdfRef.current = null;
      }
    };
  }, [proxyUrl]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () =>
      setMaxW(Math.max(280, Math.min(el.clientWidth - 24, 960)));
    const ro = new ResizeObserver(update);
    ro.observe(el);
    update();
    return () => ro.disconnect();
  }, [wide]);

  useEffect(() => {
    if (!pdf || maxW < 40) return;
    let cancelled = false;
    void computePageHeights(pdf, maxW).then((heights) => {
      if (!cancelled) setPageHeights(heights);
    });
    return () => {
      cancelled = true;
    };
  }, [pdf, maxW]);

  if (err) {
    return (
      <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive">
        {err}
      </p>
    );
  }

  if (!pdf) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Opening book…</p>
      </div>
    );
  }

  if (!pageHeights || pageHeights.length !== pdf.numPages) {
    return (
      <div
        ref={wrapRef}
        className={cn(
          "mx-auto flex w-full flex-col items-center justify-center gap-3 px-3 py-16 sm:px-4",
          wide ? "max-w-[min(100%,80rem)]" : "max-w-4xl",
        )}
      >
        <Loader2 className="size-7 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Preparing pages…</p>
      </div>
    );
  }

  const n = pdf.numPages;
  return (
    <div
      ref={wrapRef}
      className={cn(
        "mx-auto w-full px-3 py-4 sm:px-4",
        wide ? "max-w-[min(100%,80rem)]" : "max-w-4xl",
      )}
    >
      {/* Display zoom only: fixed render width = maxW; no per-zoom pdf re-render. */}
      <div
        className="space-y-6 origin-top"
        style={{ zoom } as CSSProperties}
      >
        {Array.from({ length: n }, (_, i) => (
          <VirtualPdfPageSlot
            key={`${proxyUrl}-${i + 1}`}
            pdf={pdf}
            pageNum={i + 1}
            maxWidth={maxW}
            placeholderHeight={pageHeights[i] ?? 400}
          />
        ))}
      </div>
    </div>
  );
}

export function PdfViewClient() {
  const searchParams = useSearchParams();
  const raw = searchParams.get("url");
  const queryFingerprint = searchParams.toString();

  const { remoteUrl, parseError } = useMemo(() => {
    if (!raw?.trim()) {
      return { remoteUrl: null as string | null, parseError: "Missing PDF link." };
    }
    try {
      const u = new URL(raw);
      if (u.protocol !== "https:") {
        return {
          remoteUrl: null as string | null,
          parseError: "Only HTTPS links are supported.",
        };
      }
      return { remoteUrl: u.toString(), parseError: null as string | null };
    } catch {
      return { remoteUrl: null as string | null, parseError: "Invalid link." };
    }
  }, [raw, queryFingerprint]);

  const proxyUrl = remoteUrl ? pdfViewerUrl(remoteUrl) : "";

  const shellRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (remoteUrl) setZoom(1);
  }, [remoteUrl]);

  const syncFullscreen = useCallback(() => {
    const el = shellRef.current;
    setIsFullscreen(!!el && getFullscreenElement() === el);
  }, []);

  useEffect(() => {
    syncFullscreen();
    const onChange = () => syncFullscreen();
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    document.addEventListener("mozfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
      document.removeEventListener("mozfullscreenchange", onChange);
    };
  }, [syncFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    const el = shellRef.current;
    if (!el) return;
    try {
      if (getFullscreenElement() === el) {
        await exitFullscreen();
      } else {
        await requestFullscreen(el);
      }
    } catch {
      /* ignore — e.g. user denied permission */
    }
  }, []);

  return (
    <div
      ref={shellRef}
      className={cn(
        "flex min-h-screen flex-col bg-background",
        isFullscreen && "h-full min-h-0",
      )}
    >
      <header className="safe-top safe-x sticky top-0 z-10 shrink-0 border-b border-border/60 bg-background/95 px-3 py-2.5 backdrop-blur-xl sm:px-4 sm:py-3">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex min-w-0 shrink-0 items-center gap-1">
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "min-h-11 gap-2 rounded-xl px-3 text-muted-foreground sm:h-9 sm:min-h-0 sm:rounded-lg sm:px-2 hover:text-foreground",
              )}
            >
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">Library</span>
            </Link>
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "min-h-11 gap-2 rounded-xl px-3 text-xs font-medium sm:h-9 sm:min-h-0 sm:rounded-lg sm:px-2.5",
              )}
              title="Close book and return to the library"
              aria-label="Close book"
            >
              <X className="size-4" />
              <span className="hidden sm:inline">Close</span>
            </Link>
          </div>

          <p className="order-last hidden w-full min-w-0 text-xs text-muted-foreground sm:order-none sm:mb-0 sm:block sm:max-w-[14rem] sm:flex-1 md:max-w-none lg:flex-1">
            In-app reader — no automatic download to your files.
          </p>

          <div
            className="ml-auto flex flex-wrap items-center justify-end gap-1.5 sm:ml-0 sm:gap-2"
            role="group"
            aria-label="Reading size"
          >
            <div className="flex items-center gap-0.5 rounded-xl border border-border/60 bg-muted/30 p-0.5 sm:rounded-lg">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-10 rounded-md sm:size-8"
                onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
                disabled={zoom <= ZOOM_MIN}
                aria-label="Smaller — see more of the page"
                title="Smaller"
              >
                <ZoomOut className="size-4" />
              </Button>
              <span className="min-w-[2.75rem] text-center text-xs font-medium tabular-nums text-foreground">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-10 rounded-md sm:size-8"
                onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
                disabled={zoom >= ZOOM_MAX}
                aria-label="Larger — bring the page closer"
                title="Larger"
              >
                <ZoomIn className="size-4" />
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11 shrink-0 rounded-xl sm:size-9 sm:rounded-lg"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title={isFullscreen ? "Exit fullscreen" : "Maximize reader"}
            >
              {isFullscreen ? (
                <Minimize2 className="size-4" />
              ) : (
                <Maximize2 className="size-4" />
              )}
            </Button>
          </div>
        </div>
      </header>
      <main
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-y-auto pb-8 pt-2",
          isFullscreen && "min-h-0",
        )}
      >
        {parseError ? (
          <p className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-destructive">
            {parseError}
          </p>
        ) : remoteUrl ? (
          <PdfScrollBody
            key={proxyUrl}
            proxyUrl={proxyUrl}
            wide={isFullscreen}
            zoom={zoom}
          />
        ) : null}
      </main>
    </div>
  );
}
