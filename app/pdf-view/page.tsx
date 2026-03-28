import { Suspense } from "react";
import { PdfViewClient } from "./pdf-view-client";

export default function PdfViewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <p className="text-sm text-muted-foreground">Loading reader…</p>
        </div>
      }
    >
      <PdfViewClient />
    </Suspense>
  );
}
