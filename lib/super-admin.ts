/**
 * Emails that always have admin powers (user roles in Instant; catalog is Airtable).
 * Keep `instant.perms.ts` in sync (CEL uses the same addresses).
 */
export const SUPER_ADMIN_EMAILS = ["tregtify@gmail.com"] as const;

export function isSuperAdminEmail(
  email: string | null | undefined,
): boolean {
  if (!email || typeof email !== "string") return false;
  const e = email.trim().toLowerCase();
  return (SUPER_ADMIN_EMAILS as readonly string[]).includes(e);
}
