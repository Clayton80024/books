import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/admin-db";

/**
 * One-time (or trusted) promotion: sets role=admin for a user by email.
 * Requires ADMIN_SETUP_SECRET + INSTANT_ADMIN_TOKEN on the server.
 *
 * POST { "email": "user@example.com", "secret": "<ADMIN_SETUP_SECRET>" }
 */
export async function POST(req: NextRequest) {
  let body: { email?: string; secret?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase();
  const secret = body.secret;
  const expected = process.env.ADMIN_SETUP_SECRET;

  if (!email || !secret || !expected || secret !== expected) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const adminDb = getAdminDb();
  if (!adminDb) {
    return NextResponse.json(
      { error: "server missing NEXT_PUBLIC_INSTANT_APP_ID or INSTANT_ADMIN_TOKEN" },
      { status: 500 },
    );
  }

  const { $users } = await adminDb.query({
    $users: {
      $: { where: { email } },
    },
  });

  const user = $users?.[0];
  if (!user) {
    return NextResponse.json(
      { error: "no user with that email — sign up first, then bootstrap" },
      { status: 404 },
    );
  }

  await adminDb.transact(adminDb.tx.$users[user.id].update({ role: "admin" }));

  return NextResponse.json({ ok: true, userId: user.id });
}
