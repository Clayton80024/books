"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ChatOnlineBadge } from "@/components/chat-online-badge";
import { LibraryCatalog } from "@/components/library-catalog";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/user-avatar";
import { db } from "@/lib/instant";
import { useLobbyPresence } from "@/lib/use-lobby-presence";
import type { LibraryBook } from "@/lib/library-book";
import { isSuperAdminEmail } from "@/lib/super-admin";
import { userDisplayName } from "@/lib/user-display";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const router = useRouter();
  const { isLoading, error } = db.useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Connecting…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6">
        <p className="max-w-md text-center text-sm text-destructive">
          {error.message}
        </p>
      </div>
    );
  }

  return (
    <>
      <db.SignedIn>
        <Dashboard />
      </db.SignedIn>
      <db.SignedOut>
        <RedirectToHome />
      </db.SignedOut>
    </>
  );
}

function RedirectToHome() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/");
  }, [router]);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background">
      <p className="text-sm text-muted-foreground">Redirecting…</p>
    </div>
  );
}

function Dashboard() {
  const user = db.useUser();
  const { data, isLoading: userLoading } = db.useQuery({
    $users: {
      $: { where: { id: user.id } },
    },
  });

  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [booksLoading, setBooksLoading] = useState(true);
  const [booksError, setBooksError] = useState<string | null>(null);
  const [signOutOpen, setSignOutOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/books");
        const json = (await res.json()) as {
          books?: LibraryBook[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(json.error || "Could not load books");
        }
        if (!cancelled) {
          setBooks(json.books ?? []);
          setBooksError(null);
        }
      } catch (e: unknown) {
        if (!cancelled) {
          setBooksError(
            e instanceof Error ? e.message : "Could not load books",
          );
          setBooks([]);
        }
      } finally {
        if (!cancelled) setBooksLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const myRole = data?.$users?.[0]?.role;
  const isAdmin =
    myRole === "admin" || isSuperAdminEmail(user.email ?? undefined);

  const { onlineTotalCount } = useLobbyPresence();

  const catalogLoading = userLoading || booksLoading;
  const showMobileLibraryChrome =
    !catalogLoading && !booksError && books.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <header
        className={cn(
          "safe-top sticky top-0 z-20 border-b border-border/60 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/75",
          showMobileLibraryChrome && "hidden md:block",
        )}
      >
        <div className="safe-x mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-3.5 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar
              user={data?.$users?.[0]}
              size="sm"
              className="size-11 shrink-0 sm:size-10"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Library
              </p>
              <p className="truncate text-base font-medium leading-tight text-foreground/90 sm:text-sm">
                {userDisplayName(data?.$users?.[0])}
              </p>
              <p className="truncate text-[0.65rem] text-muted-foreground">
                {user.email}
              </p>
              <Link
                href="/profile/setup"
                className="mt-1 inline-flex min-h-11 items-center text-[0.65rem] text-primary underline-offset-2 sm:mt-0.5 sm:min-h-0 hover:underline"
              >
                Edit profile
              </Link>
            </div>
          </div>
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-3">
            <ThemeToggle className="max-sm:[&_button]:size-10" />
            <Link
              href="/chat"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "relative min-h-11 flex-1 gap-2 rounded-xl border-border/80 px-4 text-xs font-medium sm:h-9 sm:min-h-0 sm:flex-initial",
              )}
              title={
                onlineTotalCount != null
                  ? `${onlineTotalCount} online in chat`
                  : undefined
              }
              aria-label={
                onlineTotalCount != null
                  ? `Chat (${onlineTotalCount} online)`
                  : "Chat"
              }
            >
              <span className="relative inline-flex shrink-0">
                <MessageCircle className="size-4 sm:size-3.5" aria-hidden />
                <ChatOnlineBadge count={onlineTotalCount} />
              </span>
              Chat
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 flex-1 rounded-xl border-border/80 px-4 text-xs font-medium sm:h-9 sm:min-h-0 sm:flex-initial"
              onClick={() => setSignOutOpen(true)}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <Dialog open={signOutOpen} onOpenChange={setSignOutOpen}>
        <DialogContent showCloseButton={false} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Sign out?</DialogTitle>
            <DialogDescription>
              You will need to sign in again to use the library and chat.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setSignOutOpen(false)}
            >
              No
            </Button>
            <Button
              type="button"
              className="w-full sm:w-auto"
              onClick={() => {
                setSignOutOpen(false);
                void db.auth.signOut();
              }}
            >
              Yes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <main className="safe-x mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div
          className={cn(
            "mb-6 max-w-2xl space-y-2 sm:mb-10",
            showMobileLibraryChrome && "hidden md:block",
          )}
        >
          <h1 className="text-[1.65rem] font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
            Books
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Browse the catalog from Airtable. Search and filter by course, or
            change how many items appear per page.
          </p>
        </div>

        <section aria-label="Book catalog">
          <LibraryCatalog
            books={books}
            loading={catalogLoading}
            error={booksError}
            emptyAdminHint="Add rows in Airtable with Name and a PDF in the Download field."
            emptyMemberHint="Check back later — new titles may appear soon."
            isAdmin={isAdmin}
            mobileMenuFooter={(close) => (
              <div className="flex flex-col gap-3">
                <Link
                  href="/profile/setup"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "default" }),
                    "h-12 justify-center rounded-xl",
                  )}
                  onClick={() => close()}
                >
                  Edit profile
                </Link>
                <div className="flex h-12 items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/20 px-3">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Theme
                  </span>
                  <ThemeToggle className="[&_button]:size-9" />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 rounded-xl border-border/80"
                  onClick={() => {
                    close();
                    setSignOutOpen(true);
                  }}
                >
                  Sign out
                </Button>
              </div>
            )}
          />
        </section>
      </main>
    </div>
  );
}
