"use client";

import { useEffect, useState } from "react";
import { id, type InstaQLEntity } from "@instantdb/react";
import { useRouter } from "next/navigation";
import { BookCoverFromPdf } from "@/components/book-cover-pdf";
import { db } from "@/lib/instant";
import type { AppSchema } from "@/instant.schema";

/** True when user supplied a real remote image URL (not legacy SVG placeholder). */
function coverIsCustomImage(url: string | undefined | null): boolean {
  if (!url?.trim()) return false;
  if (url.startsWith("data:image/svg")) return false;
  return url.startsWith("http://") || url.startsWith("https://");
}

function BookCoverFallback({ title }: { title: string }) {
  const initial = title.trim().slice(0, 2).toUpperCase() || "?";
  return (
    <div className="flex h-full min-h-[200px] w-full flex-col items-center justify-center bg-gradient-to-b from-zinc-100/90 to-zinc-200/40 p-6 text-center dark:from-zinc-800/80 dark:to-zinc-900/60">
      <span className="mb-2 text-3xl font-bold tabular-nums text-zinc-500 dark:text-zinc-400">
        {initial}
      </span>
      <span className="line-clamp-3 text-xs font-medium leading-snug text-zinc-600 dark:text-zinc-500">
        {title}
      </span>
    </div>
  );
}

const BADGE_STYLES = {
  blue: "bg-sky-100/90 text-sky-950 ring-1 ring-sky-200/80 dark:bg-sky-950/50 dark:text-sky-100 dark:ring-sky-800/60",
  teal: "bg-teal-100/90 text-teal-950 ring-1 ring-teal-200/80 dark:bg-teal-950/50 dark:text-teal-100 dark:ring-teal-800/60",
} as const;

type BadgeTone = keyof typeof BADGE_STYLES;

function resolveBadgeTone(
  tone: string | undefined,
  id: string,
): BadgeTone {
  if (tone === "teal") return "teal";
  if (tone === "blue") return "blue";
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h + id.charCodeAt(i)) % 2;
  return h === 0 ? "blue" : "teal";
}

export default function DashboardPage() {
  const router = useRouter();
  const { isLoading, error } = db.useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <p className="text-sm text-zinc-500">Connecting…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-6 dark:bg-zinc-950">
        <p className="max-w-md text-center text-sm text-red-600 dark:text-red-400">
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950">
      <p className="text-sm text-zinc-500">Redirecting…</p>
    </div>
  );
}

function Dashboard() {
  const user = db.useUser();
  const { data, isLoading } = db.useQuery({
    books: {
      $: { order: { title: "asc" } },
      owner: {},
    },
  });

  const books = data?.books ?? [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-100/80 via-zinc-50 to-zinc-100/60 dark:from-zinc-950 dark:via-zinc-950 dark:to-zinc-900">
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-zinc-400">
              chat-app
            </p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {user.email ?? "Signed in"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => db.auth.signOut()}
            className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-8 space-y-2 sm:mb-10">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
            Books
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Covers use the first page of each PDF (like a store listing). You
            can optionally override with a cover image URL.
          </p>
        </div>

        <AddBookForm userId={user.id} />

        <section className="mt-10 sm:mt-14">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
              Library
            </h2>
            {!isLoading && books.length > 0 ? (
              <span className="text-xs tabular-nums text-zinc-400 dark:text-zinc-500">
                {books.length} {books.length === 1 ? "book" : "books"}
              </span>
            ) : null}
          </div>
          {isLoading ? (
            <div className="flex items-center gap-3 rounded-2xl border border-zinc-200/80 bg-white/60 px-5 py-8 dark:border-zinc-800 dark:bg-zinc-900/40">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-600 dark:border-zinc-600 dark:border-t-zinc-300" />
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Loading books…
              </p>
            </div>
          ) : !books.length ? (
            <div className="rounded-2xl border border-dashed border-zinc-300/90 bg-white/60 px-6 py-14 text-center dark:border-zinc-700 dark:bg-zinc-900/40">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                No books yet
              </p>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-500">
                Add a PDF above to see it here.
              </p>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {books.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  currentUserId={user.id}
                />
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

type BookWithOwner = InstaQLEntity<
  AppSchema,
  "books",
  { owner: {} }
>;

function BookCard({
  book,
  currentUserId,
}: {
  book: BookWithOwner;
  currentUserId: string;
}) {
  const [customImageFailed, setCustomImageFailed] = useState(false);
  const ownerId = book.owner?.id;
  const canDelete = ownerId === currentUserId;
  const hasCustomCover = coverIsCustomImage(book.coverImageUrl);
  const showCustomImage = hasCustomCover && !customImageFailed;

  useEffect(() => {
    setCustomImageFailed(false);
  }, [book.coverImageUrl, book.id]);

  const handleDelete = () => {
    if (!canDelete) return;
    if (!window.confirm(`Remove “${book.title}” from your library?`)) return;
    db.transact(db.tx.books[book.id].delete());
  };

  const badgeTone = resolveBadgeTone(book.badgeTone ?? undefined, book.id);
  const courseBadge = book.courseBadge?.trim();

  return (
    <li className="group/card flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)] ring-1 ring-zinc-950/[0.04] transition duration-300 will-change-transform hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[0_20px_40px_-16px_rgba(0,0,0,0.12)] dark:border-zinc-700/90 dark:bg-zinc-900 dark:shadow-[0_2px_12px_-2px_rgba(0,0,0,0.35)] dark:ring-white/[0.06] dark:hover:border-zinc-600 dark:hover:shadow-[0_24px_48px_-12px_rgba(0,0,0,0.55)]">
      <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden bg-gradient-to-b from-zinc-50 to-zinc-100/90 ring-1 ring-inset ring-zinc-200/70 dark:from-zinc-800/50 dark:to-zinc-900 dark:ring-zinc-700/50">
        {showCustomImage ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={book.coverImageUrl!}
            alt=""
            className="max-h-full max-w-full object-contain transition duration-500 group-hover/card:scale-[1.02]"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setCustomImageFailed(true)}
          />
        ) : (
          <BookCoverFromPdf
            pdfUrl={book.pdfUrl}
            title={book.title}
            fallback={<BookCoverFallback title={book.title} />}
          />
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-[1.05rem] font-bold leading-snug tracking-tight text-zinc-900 sm:text-lg dark:text-zinc-50">
          {book.title}
        </h3>
        <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
          Course
        </p>

        {courseBadge ? (
          <span
            className={`mt-3 inline-flex max-w-full rounded-full px-3 py-1.5 text-left text-[11px] font-medium leading-snug sm:text-xs ${BADGE_STYLES[badgeTone]}`}
          >
            {courseBadge}
          </span>
        ) : null}

        <div className="mt-5 flex flex-col gap-2.5 border-t border-zinc-100 pt-4 dark:border-zinc-800 sm:mt-auto sm:flex-row sm:items-stretch sm:gap-2">
          <a
            href={book.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white shadow-sm transition active:scale-[0.98] hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
          >
            <svg
              className="h-4 w-4 shrink-0 opacity-90"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
              />
            </svg>
            Open PDF
          </a>
          {canDelete ? (
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 active:scale-[0.98] dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 sm:min-w-[5.5rem]"
            >
              <svg
                className="h-4 w-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
              Delete
            </button>
          ) : null}
        </div>
        {book.owner?.email ? (
          <p className="mt-3 truncate text-[11px] text-zinc-400 dark:text-zinc-500">
            Added by {book.owner.email}
          </p>
        ) : null}
      </div>
    </li>
  );
}

const DEFAULT_TITLE = "Grammar 102";
const DEFAULT_PDF =
  "https://f005.backblazeb2.com/file/doqflow/books/Grammar-102.pdf";

function AddBookForm({ userId }: { userId: string }) {
  const [title, setTitle] = useState(DEFAULT_TITLE);
  const [pdfUrl, setPdfUrl] = useState(DEFAULT_PDF);
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [courseBadge, setCourseBadge] = useState("");
  const [badgeTone, setBadgeTone] = useState<BadgeTone>("blue");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    const p = pdfUrl.trim();
    const coverTrim = coverImageUrl.trim();
    const badge = courseBadge.trim();
    if (!t || !p) return;
    setSubmitting(true);
    try {
      const bookId = id();
      await db.transact(
        db.tx.books[bookId]
          .create({
            title: t,
            pdfUrl: p,
            ...(coverTrim ? { coverImageUrl: coverTrim } : {}),
            ...(badge
              ? { courseBadge: badge, badgeTone }
              : {}),
          })
          .link({ owner: userId }),
      );
    } catch (err: unknown) {
      const message =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message: string }).message === "string"
          ? (err as { message: string }).message
          : "Could not add book";
      window.alert(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-zinc-200/90 bg-white/95 p-5 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.06)] ring-1 ring-zinc-950/[0.03] sm:p-6 dark:border-zinc-800 dark:bg-zinc-900/95 dark:shadow-[0_2px_16px_-4px_rgba(0,0,0,0.35)] dark:ring-white/[0.04]"
    >
      <h2 className="mb-4 text-sm font-medium uppercase tracking-widest text-zinc-400">
        Add book
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Title / class
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-zinc-900 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-400/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
            placeholder="Grammar 102"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            PDF URL (Backblaze friendly URL)
          </span>
          <input
            value={pdfUrl}
            onChange={(e) => setPdfUrl(e.target.value)}
            required
            type="url"
            className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-400/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
            placeholder="https://f005.backblazeb2.com/file/…"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Course badge (optional)
          </span>
          <input
            value={courseBadge}
            onChange={(e) => setCourseBadge(e.target.value)}
            type="text"
            className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-400/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
            placeholder='e.g. BUS 455 International Market and Trade'
          />
          <span className="mt-1 block text-xs text-zinc-500">
            Shown in the colored pill under “Course”, like the catalog reference.
          </span>
        </label>
        <fieldset className="block sm:col-span-2">
          <legend className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Badge color
          </legend>
          <div className="flex flex-wrap gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
              <input
                type="radio"
                name="badgeTone"
                checked={badgeTone === "blue"}
                onChange={() => setBadgeTone("blue")}
                className="border-zinc-300 text-zinc-900"
              />
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-900">
                Sky blue
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
              <input
                type="radio"
                name="badgeTone"
                checked={badgeTone === "teal"}
                onChange={() => setBadgeTone("teal")}
                className="border-zinc-300 text-zinc-900"
              />
              <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs text-teal-900">
                Teal
              </span>
            </label>
          </div>
        </fieldset>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Cover image URL (optional)
          </span>
          <input
            value={coverImageUrl}
            onChange={(e) => setCoverImageUrl(e.target.value)}
            type="text"
            className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-400/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
            placeholder="Optional — leave empty to use first PDF page as cover"
          />
          <span className="mt-1 block text-xs text-zinc-500">
            By default the cover is the first page of your PDF (rendered in the
            browser). Paste a JPG/PNG URL only if you want a custom image
            instead.
          </span>
        </label>
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="mt-6 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
      >
        {submitting ? "Saving…" : "Add to library"}
      </button>
    </form>
  );
}
