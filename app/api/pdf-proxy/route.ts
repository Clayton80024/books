import { NextRequest, NextResponse } from "next/server";

/**
 * Same-origin fetch for PDF bytes so pdf.js can load files without browser CORS issues.
 * Hosts must match an allowlist to reduce SSRF risk.
 *
 * Optional env (comma-separated):
 * - PDF_PROXY_ALLOWED_HOST_SUFFIXES — extra suffixes, e.g. `cloudfront.net,mycdn.com`
 */
function isAllowedPdfHost(hostname: string): boolean {
  const h = hostname.toLowerCase();

  const builtInSuffixes = [
    "backblazeb2.com",
    "airtableusercontent.com",
    "dl.airtable.com",
  ];
  for (const suffix of builtInSuffixes) {
    if (h === suffix || h.endsWith(`.${suffix}`)) return true;
  }

  const extra =
    process.env.PDF_PROXY_ALLOWED_HOST_SUFFIXES?.split(",") ?? [];
  for (const raw of extra) {
    const suffix = raw.trim().toLowerCase();
    if (!suffix) continue;
    if (h === suffix || h.endsWith(`.${suffix}`)) return true;
  }

  return false;
}

function looksLikePdf(buf: ArrayBuffer): boolean {
  if (buf.byteLength < 4) return false;
  const u = new Uint8Array(buf.slice(0, 4));
  return u[0] === 0x25 && u[1] === 0x50 && u[2] === 0x44 && u[3] === 0x46; // %PDF
}

/** Safe ASCII filename for Content-Disposition */
function inlineFilenameFromUrl(u: URL): string {
  const seg = u.pathname.split("/").filter(Boolean).pop() ?? "book.pdf";
  const safe = seg.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 80);
  return safe.toLowerCase().endsWith(".pdf") ? safe : `${safe || "book"}.pdf`;
}

/**
 * Same-origin fetch for PDF bytes so pdf.js can load files from B2/Airtable CDNs without CORS issues.
 */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url");
  if (!raw) {
    return NextResponse.json({ error: "missing url" }, { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return NextResponse.json({ error: "invalid url" }, { status: 400 });
  }

  if (target.protocol !== "https:") {
    return NextResponse.json({ error: "https only" }, { status: 400 });
  }

  const host = target.hostname.toLowerCase();
  if (!isAllowedPdfHost(host)) {
    return NextResponse.json({ error: "host not allowed" }, { status: 403 });
  }

  const upstream = await fetch(target.toString(), {
    redirect: "follow",
    cache: "no-store",
    headers: { Accept: "application/pdf,*/*" },
  });

  if (!upstream.ok) {
    return NextResponse.json({ error: "upstream failed" }, { status: 502 });
  }

  const buf = await upstream.arrayBuffer();

  if (!looksLikePdf(buf)) {
    return NextResponse.json(
      { error: "response was not a PDF" },
      { status: 502 },
    );
  }

  // Force PDF MIME so Chrome/Safari don’t treat octet-stream as “download only”.
  const filename = inlineFilenameFromUrl(target);
  const headers: Record<string, string> = {
    "Content-Type": "application/pdf",
    "Content-Disposition": `inline; filename="${filename}"`,
    // Avoid CDN/browser serving the wrong PDF for a different ?url= on /api/pdf-proxy.
    "Cache-Control": "private, no-store, must-revalidate",
  };

  return new NextResponse(buf, {
    status: 200,
    headers,
  });
}
