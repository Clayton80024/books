"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Menu,
  MessageCircle,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { BookCoverFromPdf } from "@/components/book-cover-pdf";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { LibraryBook } from "@/lib/library-book";
import { pdfReadPageUrl } from "@/lib/pdf-open-url";
import { cn } from "@/lib/utils";

const PAGE_SIZE_OPTIONS = [9, 12, 18, 24] as const;

function coverIsCustomImage(url: string | undefined | null): boolean {
  if (!url?.trim()) return false;
  if (url.startsWith("data:image/svg")) return false;
  return url.startsWith("http://") || url.startsWith("https://");
}

function BookCoverFallback({ title }: { title: string }) {
  const initial = title.trim().slice(0, 2).toUpperCase() || "?";
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-muted/80 to-muted/40 p-5 text-center">
      <span className="mb-2 text-3xl font-semibold tabular-nums tracking-tight text-muted-foreground">
        {initial}
      </span>
      <span className="line-clamp-3 text-xs font-medium leading-snug text-muted-foreground">
        {title}
      </span>
    </div>
  );
}

const BADGE_STYLES = {
  blue: "bg-sky-50 text-sky-950 ring-1 ring-sky-200/90 dark:bg-sky-950/40 dark:text-sky-100 dark:ring-sky-800/50",
  teal: "bg-teal-50 text-teal-950 ring-1 ring-teal-200/90 dark:bg-teal-950/40 dark:text-teal-100 dark:ring-teal-800/50",
} as const;

type BadgeTone = keyof typeof BADGE_STYLES;

function resolveBadgeTone(tone: string | undefined, id: string): BadgeTone {
  if (tone === "teal") return "teal";
  if (tone === "blue") return "blue";
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h + id.charCodeAt(i)) % 2;
  return h === 0 ? "blue" : "teal";
}

/** Full-width list card — mobile reference layout (cover → title → meta → Read). */
function BookCardMobile({ book }: { book: LibraryBook }) {
  const [customImageFailed, setCustomImageFailed] = useState(false);
  const hasCustomCover = coverIsCustomImage(book.coverImageUrl);
  const showCustomImage = hasCustomCover && !customImageFailed;
  const course = book.courseBadge?.trim();

  useEffect(() => {
    setCustomImageFailed(false);
  }, [book.coverImageUrl, book.id]);

  return (
    <article className="border-b border-border/60 bg-background pb-10 last:border-b-0 last:pb-0">
      <div className="relative aspect-[10/16] w-full overflow-hidden rounded-xl bg-muted/30 ring-1 ring-border/40">
        {showCustomImage ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={book.coverImageUrl!}
            alt=""
            className="h-full w-full object-cover"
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
      <div className="mt-4 space-y-3 px-0.5">
        <h3 className="text-lg font-bold leading-snug tracking-tight text-foreground">
          {book.title}
        </h3>
        <p className="text-sm text-muted-foreground">
          {course ?? "Digital edition"}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="text-foreground/80">Format:</span> PDF
          {course ? (
            <>
              {" "}
              · <span className="text-foreground/80">Course:</span> {course}
            </>
          ) : null}
        </p>
        <a
          href={pdfReadPageUrl(book.pdfUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            buttonVariants({ variant: "default", size: "default" }),
            "h-12 w-full rounded-xl border-0 bg-foreground text-base font-medium text-background shadow-none hover:bg-foreground/90 dark:bg-foreground dark:text-background",
          )}
        >
          Read
        </a>
      </div>
    </article>
  );
}

function BookCardGrid({ book }: { book: LibraryBook }) {
  const [customImageFailed, setCustomImageFailed] = useState(false);
  const hasCustomCover = coverIsCustomImage(book.coverImageUrl);
  const showCustomImage = hasCustomCover && !customImageFailed;

  useEffect(() => {
    setCustomImageFailed(false);
  }, [book.coverImageUrl, book.id]);

  const badgeTone = resolveBadgeTone(book.badgeTone ?? undefined, book.id);
  const courseBadge = book.courseBadge?.trim();

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border border-border/60 bg-card",
        "shadow-[0_1px_0_rgba(0,0,0,0.04),0_2px_8px_rgba(0,0,0,0.04)]",
        "transition-[box-shadow,transform,border-color] duration-200",
        "hover:-translate-y-0.5 hover:border-border hover:shadow-[0_4px_24px_rgba(0,0,0,0.08)]",
        "dark:shadow-none dark:hover:shadow-[0_4px_24px_rgba(0,0,0,0.35)]",
      )}
    >
      <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden bg-muted/40">
        {showCustomImage ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={book.coverImageUrl!}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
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

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-4 pt-3.5">
        <h3 className="line-clamp-3 text-[0.9375rem] font-medium leading-snug tracking-tight text-foreground">
          {book.title}
        </h3>
        {courseBadge ? (
          <div className="space-y-1">
            <p className="text-[0.625rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Course
            </p>
            <p
              className={cn(
                "line-clamp-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium leading-relaxed",
                BADGE_STYLES[badgeTone],
              )}
            >
              {courseBadge}
            </p>
          </div>
        ) : null}
        <div className="mt-auto pt-1">
          <a
            href={pdfReadPageUrl(book.pdfUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "default", size: "sm" }),
              "h-11 w-full gap-2 rounded-xl text-sm font-medium shadow-none sm:h-9 sm:text-xs",
            )}
          >
            <ExternalLink className="size-3.5 shrink-0 opacity-90" aria-hidden />
            View PDF
          </a>
        </div>
      </div>
    </article>
  );
}

function normalize(s: string) {
  return s.trim().toLowerCase();
}

function getVisiblePages(
  current: number,
  total: number,
): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = new Set<number>();
  pages.add(1);
  pages.add(total);
  for (let p = current - 1; p <= current + 1; p++) {
    if (p >= 1 && p <= total) pages.add(p);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const out: Array<number | "ellipsis"> = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i]! - sorted[i - 1]! > 1) out.push("ellipsis");
    out.push(sorted[i]!);
  }
  return out;
}

type Props = {
  books: LibraryBook[];
  loading: boolean;
  error: string | null;
  emptyAdminHint: string;
  emptyMemberHint: string;
  isAdmin: boolean;
  /** Extra actions at the bottom of the mobile menu (sign out, theme, profile, etc.). */
  mobileMenuFooter?: (close: () => void) => ReactNode;
};

function PaginationNav({
  pageSafe,
  totalPages,
  total,
  showFrom,
  showTo,
  setPage,
}: {
  pageSafe: number;
  totalPages: number;
  total: number;
  showFrom: number;
  showTo: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav
      className="flex flex-col items-stretch gap-4 border-t border-border/50 pt-6 sm:flex-row sm:items-center sm:justify-between"
      aria-label="Pagination"
    >
      <p className="text-center text-xs text-muted-foreground sm:text-left">
        Showing{" "}
        <span className="font-medium text-foreground">
          {showFrom}–{showTo}
        </span>{" "}
        of <span className="font-medium text-foreground">{total}</span>
      </p>
      <div className="flex max-w-full items-center justify-center gap-1 overflow-x-auto pb-1 sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 min-w-11 shrink-0 rounded-xl px-2.5 sm:h-9 sm:min-h-9 sm:min-w-9"
          disabled={pageSafe <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          aria-label="Previous page"
        >
          <ChevronLeft className="size-4" />
        </Button>

        <div className="flex flex-wrap items-center justify-center gap-0.5 px-1">
          {getVisiblePages(pageSafe, totalPages).map((item, i) =>
            item === "ellipsis" ? (
              <span
                key={`e-${i}`}
                className="px-1.5 text-muted-foreground"
                aria-hidden
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => setPage(item)}
                className={cn(
                  "min-h-11 min-w-11 rounded-xl px-2 text-sm font-medium tabular-nums transition-colors sm:min-h-9 sm:min-w-9 sm:py-1.5 sm:text-xs",
                  item === pageSafe
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
                aria-label={`Page ${item}`}
                aria-current={item === pageSafe ? "page" : undefined}
              >
                {item}
              </button>
            ),
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 min-w-11 shrink-0 rounded-xl px-2.5 sm:h-9 sm:min-h-9 sm:min-w-9"
          disabled={pageSafe >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          aria-label="Next page"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}

export function LibraryCatalog({
  books,
  loading,
  error,
  emptyAdminHint,
  emptyMemberHint,
  isAdmin,
  mobileMenuFooter,
}: Props) {
  const [search, setSearch] = useState("");
  const [course, setCourse] = useState<string>("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] =
    useState<(typeof PAGE_SIZE_OPTIONS)[number]>(12);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchInputMobileRef = useRef<HTMLInputElement>(null);

  const courseOptions = useMemo(() => {
    const set = new Set<string>();
    for (const b of books) {
      const c = b.courseBadge?.trim();
      if (c) set.add(c);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [books]);

  const mobileTabLabels = useMemo(() => {
    const c0 = courseOptions[0];
    const c1 = courseOptions[1];
    return {
      all: "All",
      c0: c0 ?? "All",
      c1: c1 ?? c0 ?? "All",
    };
  }, [courseOptions]);

  const filtered = useMemo(() => {
    const q = normalize(search);
    return books.filter((b) => {
      if (course) {
        const c = b.courseBadge?.trim();
        if (c !== course) return false;
      }
      if (!q) return true;
      const title = normalize(b.title);
      const cb = normalize(b.courseBadge ?? "");
      return title.includes(q) || cb.includes(q);
    });
  }, [books, search, course]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    setPage(1);
  }, [search, course, pageSize, books.length]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const pageSafe = Math.min(page, totalPages);
  const startIdx = (pageSafe - 1) * pageSize;
  const pageBooks = filtered.slice(startIdx, startIdx + pageSize);
  const showFrom = total === 0 ? 0 : startIdx + 1;
  const showTo = Math.min(startIdx + pageBooks.length, total);

  if (loading) {
    return (
      <div className="flex min-h-[12rem] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/80 bg-muted/20 px-6 py-16">
        <span
          className="size-6 animate-spin rounded-full border-2 border-muted-foreground/25 border-t-foreground/70"
          aria-hidden
        />
        <p className="text-sm text-muted-foreground">Loading catalog…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center">
        <p className="text-sm font-medium text-destructive">
          Could not load catalog
        </p>
        <p className="mt-1.5 text-xs text-destructive/80">{error}</p>
      </div>
    );
  }

  if (!books.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border/70 bg-muted/15 px-6 py-16 text-center">
        <p className="text-sm font-medium text-foreground">No books yet</p>
        <p className="mt-2 max-w-md mx-auto text-xs leading-relaxed text-muted-foreground">
          {isAdmin ? emptyAdminHint : emptyMemberHint}
        </p>
      </div>
    );
  }

  const emptyMatches = (
    <div className="rounded-2xl border border-dashed border-border/70 bg-muted/10 px-6 py-14 text-center md:rounded-2xl">
      <p className="text-sm font-medium text-foreground">No matches</p>
      <p className="mt-2 text-xs text-muted-foreground">
        Try a different search or clear filters.
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4 rounded-lg"
        onClick={() => {
          setSearch("");
          setCourse("");
        }}
      >
        Clear filters
      </Button>
    </div>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* ——— Mobile: BOOK app layout ——— */}
      <div className="md:hidden">
        <div className="max-md:-mx-4 border-b border-border/60 bg-background px-4 pb-3 pt-1">
          <div className="flex items-center justify-between gap-3 py-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 shrink-0 rounded-xl"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="size-5" strokeWidth={2} />
            </Button>
            <span className="text-sm font-semibold uppercase tracking-[0.35em] text-foreground">
              Books
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 shrink-0 rounded-xl"
              aria-label="Search books"
              onClick={() => searchInputMobileRef.current?.focus()}
            >
              <Search className="size-5" strokeWidth={2} />
            </Button>
          </div>

          <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1 pt-2 [-ms-overflow-style:none] [scrollbar-width:none]">
            {(["all", "c0", "c1"] as const).map((key) => {
              const label =
                key === "all"
                  ? mobileTabLabels.all
                  : key === "c0"
                    ? mobileTabLabels.c0
                    : mobileTabLabels.c1;
              const active =
                key === "all"
                  ? course === ""
                  : key === "c0"
                    ? course === courseOptions[0] &&
                      (courseOptions.length < 2 ||
                        course !== courseOptions[1])
                    : Boolean(
                        courseOptions[1] && course === courseOptions[1],
                      );
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (key === "all") setCourse("");
                    else if (key === "c0" && courseOptions[0])
                      setCourse(courseOptions[0]);
                    else if (key === "c1") {
                      const t = courseOptions[1] ?? courseOptions[0];
                      if (t) setCourse(t);
                    }
                  }}
                  className={cn(
                    "shrink-0 rounded-full px-5 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-foreground text-background"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted",
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="pt-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 z-[1] size-4 -translate-y-1/2 text-muted-foreground/70"
                aria-hidden
              />
              <Input
                ref={searchInputMobileRef}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search for books…"
                className={cn(
                  "h-12 w-full rounded-2xl border-border/60 bg-muted/30 pl-10 pr-10 text-base",
                  "placeholder:text-muted-foreground/70",
                  "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
                )}
                autoComplete="off"
                aria-label="Search books"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted-foreground hover:bg-muted"
                  aria-label="Clear search"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="left" className="flex w-[min(100vw-1rem,20rem)] flex-col p-0">
            <SheetHeader className="border-b border-border/50 px-4 py-4 text-left">
              <SheetTitle className="text-lg">Library menu</SheetTitle>
            </SheetHeader>
            <div className="flex flex-col gap-4 p-4">
              <Link
                href="/chat"
                className={cn(
                  buttonVariants({ variant: "outline", size: "default" }),
                  "h-12 justify-start gap-2 rounded-xl",
                )}
                onClick={() => setMobileMenuOpen(false)}
              >
                <MessageCircle className="size-4" />
                Chat
              </Link>
              <div className="space-y-2">
                <label
                  className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
                  htmlFor="mobile-course"
                >
                  Course
                </label>
                <select
                  id="mobile-course"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className="h-12 w-full rounded-xl border border-border/60 bg-background px-3 text-sm"
                >
                  <option value="">All courses</option>
                  {courseOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label
                  className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
                  htmlFor="mobile-page-size"
                >
                  Books per page
                </label>
                <select
                  id="mobile-page-size"
                  value={pageSize}
                  onChange={(e) =>
                    setPageSize(
                      Number(e.target.value) as (typeof PAGE_SIZE_OPTIONS)[number],
                    )
                  }
                  className="h-12 w-full rounded-xl border border-border/60 bg-background px-3 text-sm"
                >
                  {PAGE_SIZE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n} per page
                    </option>
                  ))}
                </select>
              </div>
              {mobileMenuFooter ? (
                <div className="mt-2 border-t border-border/50 pt-4">
                  {mobileMenuFooter(() => setMobileMenuOpen(false))}
                </div>
              ) : null}
            </div>
          </SheetContent>
        </Sheet>

        {total === 0 ? (
          emptyMatches
        ) : (
          <>
            <p className="px-1 pt-6 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{total}</span>
              {total === 1 ? " book" : " books"}
            </p>
            <ul className="mt-4 list-none space-y-0 px-0">
              {pageBooks.map((book) => (
                <li key={book.id}>
                  <BookCardMobile book={book} />
                </li>
              ))}
            </ul>
            <PaginationNav
              pageSafe={pageSafe}
              totalPages={totalPages}
              total={total}
              showFrom={showFrom}
              showTo={showTo}
              setPage={setPage}
            />
          </>
        )}
      </div>

      {/* ——— Desktop / tablet ——— */}
      <div className="hidden md:block">
        <div className="rounded-2xl border border-border/60 bg-muted/25 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] dark:bg-muted/15 dark:shadow-none sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70"
                aria-hidden
              />
              <Input
                ref={searchInputRef}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title or course…"
                className={cn(
                  "h-11 w-full rounded-xl border-border/60 bg-background/80 pl-10 pr-9 text-base sm:h-10 sm:text-sm",
                  "placeholder:text-muted-foreground/70",
                  "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
                )}
                autoComplete="off"
                aria-label="Search books"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:min-w-[200px] sm:flex-initial lg:min-w-[240px]">
                <SlidersHorizontal
                  className="size-4 shrink-0 text-muted-foreground/80"
                  aria-hidden
                />
                <label className="sr-only" htmlFor="course-filter">
                  Filter by course
                </label>
                <select
                  id="course-filter"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className={cn(
                    "h-11 w-full min-w-0 flex-1 cursor-pointer rounded-xl border border-border/60 bg-background/80 px-3 text-base sm:h-10 sm:text-sm",
                    "text-foreground outline-none",
                    "focus:border-ring focus:ring-2 focus:ring-ring/25",
                  )}
                >
                  <option value="">All courses</option>
                  {courseOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="sr-only" htmlFor="page-size">
                  Books per page
                </label>
                <select
                  id="page-size"
                  value={pageSize}
                  onChange={(e) =>
                    setPageSize(
                      Number(e.target.value) as (typeof PAGE_SIZE_OPTIONS)[number],
                    )
                  }
                  className={cn(
                    "h-11 min-w-[7.5rem] cursor-pointer rounded-xl border border-border/60 bg-background/80 px-3 text-base text-muted-foreground sm:h-10 sm:text-sm",
                    "outline-none focus:border-ring focus:ring-2 focus:ring-ring/25",
                  )}
                >
                  {PAGE_SIZE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n} / page
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/40 pt-3 text-xs text-muted-foreground">
            <span>
              <span className="font-medium text-foreground">{total}</span>
              {total === 1 ? " book" : " books"}
              {search || course ? " (filtered)" : ""}
            </span>
            {totalPages > 1 ? (
              <span className="tabular-nums">
                Page {pageSafe} of {totalPages}
              </span>
            ) : null}
          </div>
        </div>

        {total === 0 ? (
          emptyMatches
        ) : (
          <>
            <ul
              className={cn(
                "grid gap-4 sm:gap-6 md:gap-7",
                "[grid-template-columns:repeat(auto-fill,minmax(min(100%,17.5rem),1fr))]",
              )}
            >
              {pageBooks.map((book) => (
                <li key={book.id} className="min-w-0 list-none">
                  <BookCardGrid book={book} />
                </li>
              ))}
            </ul>

            <PaginationNav
              pageSafe={pageSafe}
              totalPages={totalPages}
              total={total}
              showFrom={showFrom}
              showTo={showTo}
              setPage={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
