import { Suspense } from "react";
import { PdfViewClient } from "./pdf-view-client";

type Props = { searchParams: Promise<{ url?: string | string[] }> };

/** Never cache the reader shell with a stale ?url= (fixes wrong book after navigation in prod). */
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PdfViewPage({ searchParams }: Props) {
  const sp = await searchParams;
  const raw = sp.url;
  const urlKey = Array.isArray(raw) ? raw[0] ?? "" : raw ?? "";

  return (
    <Suspense
      key={urlKey}
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <p className="text-sm text-muted-foreground">Loading reader…</p>
        </div>
      }
    >
      <PdfViewClient key={urlKey || "pdf-view"} />
    </Suspense>
  );
}
