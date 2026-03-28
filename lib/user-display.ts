import type { AppSchema } from "@/instant.schema";
import type { InstaQLEntity } from "@instantdb/react";

export type UserLike = Pick<
  InstaQLEntity<AppSchema, "$users", {}>,
  "displayName" | "email" | "avatarEmoji"
>;

export function userDisplayName(user: UserLike | null | undefined): string {
  const n = user?.displayName?.trim();
  if (n) return n;
  const e = user?.email?.trim();
  if (e) return e.split("@")[0] ?? e;
  return "User";
}

export function userInitials(user: UserLike | null | undefined): string {
  const name = user?.displayName?.trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0]!.slice(0, 1) + parts[1]!.slice(0, 1)).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }
  const e = user?.email;
  if (e) return e.slice(0, 2).toUpperCase();
  return "?";
}
