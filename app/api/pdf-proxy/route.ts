import { NextRequest, NextResponse } from "next/server";

/**
 * Same-origin fetch for PDF bytes so pdf.js can load files from B2 without browser CORS issues.
 * Restrict hosts to reduce SSRF risk.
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
  if (!host.endsWith("backblazeb2.com")) {
    return NextResponse.json({ error: "host not allowed" }, { status: 403 });
  }

  const upstream = await fetch(target.toString(), {
    redirect: "follow",
    headers: { Accept: "application/pdf,*/*" },
  });

  if (!upstream.ok) {
    return NextResponse.json({ error: "upstream failed" }, { status: 502 });
  }

  const ct = upstream.headers.get("content-type") || "application/pdf";
  const buf = await upstream.arrayBuffer();

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": ct.toLowerCase().includes("pdf")
        ? "application/pdf"
        : ct,
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
