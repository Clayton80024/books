"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { db } from "@/lib/instant";

const EXEMPT_PATHS = new Set(["/", "/profile/setup"]);

export function ProfileGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoading: authLoading, user } = db.useAuth();

  const { data, isLoading: profileLoading } = db.useQuery(
    user ? { $users: { $: { where: { id: user.id } } } } : null,
  );

  const displayName = data?.$users?.[0]?.displayName?.trim();

  useEffect(() => {
    if (authLoading || profileLoading || !user) return;
    if (EXEMPT_PATHS.has(pathname)) return;
    if (displayName) return;
    router.replace("/profile/setup");
  }, [
    authLoading,
    profileLoading,
    user,
    pathname,
    displayName,
    router,
  ]);

  return <>{children}</>;
}
