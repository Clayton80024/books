"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { id } from "@instantdb/react";
import {
  ArrowLeft,
  BookOpen,
  Loader2,
  Menu,
  MessageCircle,
  Send,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { ChatOnlineBadge } from "@/components/chat-online-badge";
import { UserAvatar } from "@/components/user-avatar";
import { db } from "@/lib/instant";
import { useLobbyPresence } from "@/lib/use-lobby-presence";
import {
  isBookCommandInput,
  parseBookCommandQuery,
  parseBookShare,
  serializeBookShare,
} from "@/lib/chat-book-share";
import { dmKeyForUserPair } from "@/lib/dm-key";
import type { LibraryBook } from "@/lib/library-book";
import { userDisplayName } from "@/lib/user-display";
import { cn } from "@/lib/utils";
import type { AppSchema } from "@/instant.schema";
import type { InstaQLEntity } from "@instantdb/react";

type UserRow = InstaQLEntity<AppSchema, "$users", {}>;
type MessageRow = InstaQLEntity<
  AppSchema,
  "messages",
  { sender: {}; recipient: {} }
>;

function formatTime(ts: number) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ts));
}

export default function ChatPage() {
  const router = useRouter();
  const { isLoading, error } = db.useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Connecting…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <p className="text-center text-sm text-destructive">{error.message}</p>
      </div>
    );
  }

  return (
    <>
      <db.SignedIn>
        <ChatApp />
      </db.SignedIn>
      <db.SignedOut>
        <RedirectHome router={router} />
      </db.SignedOut>
    </>
  );
}

function RedirectHome({ router }: { router: ReturnType<typeof useRouter> }) {
  useEffect(() => {
    router.replace("/");
  }, [router]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <p className="text-sm text-muted-foreground">Redirecting…</p>
    </div>
  );
}

function ChatApp() {
  const user = db.useUser();
  const { onlineUserIds, presenceLoading, onlineTotalCount } =
    useLobbyPresence();

  const { data: userData, isLoading: usersLoading } = db.useQuery({
    $users: {
      $: { order: { email: "asc" } },
    },
  });

  const allUsers = useMemo(() => {
    const rows = userData?.$users ?? [];
    return rows.filter((u) => u.id !== user.id);
  }, [userData?.$users, user.id]);

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [libraryBooks, setLibraryBooks] = useState<LibraryBook[]>([]);
  const [libraryBooksLoading, setLibraryBooksLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/books");
        const json = (await res.json()) as {
          books?: LibraryBook[];
          error?: string;
        };
        if (!cancelled) {
          setLibraryBooks(json.books ?? []);
        }
      } catch {
        if (!cancelled) setLibraryBooks([]);
      } finally {
        if (!cancelled) setLibraryBooksLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allUsers;
    return allUsers.filter((u) => {
      const name = (u.displayName ?? "").toLowerCase();
      const mail = (u.email ?? "").toLowerCase();
      return name.includes(q) || mail.includes(q);
    });
  }, [allUsers, search]);

  const dmKey = selectedId
    ? dmKeyForUserPair(user.id, selectedId)
    : null;

  const { data: msgData, isLoading: msgLoading } = db.useQuery(
    dmKey
      ? {
          messages: {
            $: { where: { dmKey }, order: { createdAt: "asc" } },
            sender: {},
            recipient: {},
          },
        }
      : null,
  );

  const messages = msgData?.messages ?? [];
  const selectedUser = allUsers.find((u) => u.id === selectedId);

  const scrollRef = useRef<HTMLDivElement>(null);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!selectedId || !dmKey) return;
      const trimmed = text.trim();
      if (!trimmed) return;
      const mid = id();
      await db.transact(
        db.tx.messages[mid]
          .create({
            text: trimmed,
            createdAt: Date.now(),
            dmKey,
          })
          .link({ sender: user.id })
          .link({ recipient: selectedId }),
      );
    },
    [selectedId, dmKey, user.id],
  );

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col border-border/60 bg-muted/15">
      <div className="border-b border-border/50 p-3">
        <div className="relative">
          <Input
            type="search"
            placeholder="Search people…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 rounded-lg border-border/60 bg-background/80 pl-3 text-sm"
            aria-label="Search people"
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {usersLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-muted-foreground">
            No one else has signed in yet.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {filteredUsers.map((u) => {
              const online =
                !presenceLoading && onlineUserIds.has(u.id);
              const presenceUnknown = presenceLoading;
              const active = selectedId === u.id;
              return (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(u.id);
                      setMobileSheetOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                      active
                        ? "bg-background shadow-sm ring-1 ring-border/60"
                        : "hover:bg-muted/60",
                    )}
                  >
                    <span className="relative shrink-0">
                      <UserAvatar user={u} size="md" />
                      <span
                        className={cn(
                          "absolute bottom-0 right-0 size-2.5 rounded-full ring-2 ring-background",
                          presenceUnknown && "animate-pulse bg-muted-foreground/35",
                          !presenceUnknown &&
                            (online
                              ? "bg-emerald-500"
                              : "bg-muted-foreground/40"),
                        )}
                        aria-hidden
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {userDisplayName(u)}
                      </span>
                      <span className="text-[0.65rem] text-muted-foreground">
                        {presenceUnknown
                          ? "…"
                          : online
                            ? "Online"
                            : "Offline"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-background">
      <header className="safe-top safe-x z-10 flex shrink-0 items-center gap-2 border-b border-border/60 bg-background/90 px-3 py-2 backdrop-blur-xl sm:px-4 sm:py-2.5">
        <div className="flex items-center gap-2 md:hidden">
          <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="relative size-11 shrink-0 rounded-xl sm:size-9 sm:rounded-lg"
              aria-label={
                onlineTotalCount != null
                  ? `Open people (${onlineTotalCount} online)`
                  : "Open people"
              }
              title={
                onlineTotalCount != null
                  ? `${onlineTotalCount} online`
                  : undefined
              }
              onClick={() => setMobileSheetOpen(true)}
            >
              <Menu className="size-4" />
              <ChatOnlineBadge count={onlineTotalCount} />
            </Button>
            <SheetContent
              side="left"
              className="flex w-[min(100vw-1rem,20rem)] flex-col border-border/60 p-0 sm:w-[min(100vw-2rem,20rem)]"
            >
              <SheetHeader className="border-b border-border/50 px-4 py-4 text-left safe-top">
                <SheetTitle className="text-lg font-semibold">People</SheetTitle>
              </SheetHeader>
              <div className="min-h-0 flex-1 overflow-hidden">{sidebar}</div>
            </SheetContent>
          </Sheet>
        </div>

        <Link
          href="/dashboard"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "min-h-11 gap-2 rounded-xl px-3 text-muted-foreground sm:h-9 sm:min-h-0 sm:rounded-lg sm:px-2 hover:text-foreground",
          )}
        >
          <ArrowLeft className="size-4 shrink-0" />
          <span className="hidden sm:inline">Library</span>
        </Link>

        <div className="min-w-0 flex-1 md:hidden">
          {selectedUser ? (
            <div className="flex min-w-0 items-center gap-2">
              <UserAvatar user={selectedUser} size="sm" />
              <div className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {userDisplayName(selectedUser)}
                </span>
                <span className="block truncate text-[0.65rem] text-muted-foreground">
                  {selectedUser.email}
                </span>
              </div>
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">Messages</span>
          )}
        </div>

        <div
          className="hidden min-w-0 flex-1 items-center gap-2 md:flex"
          title={
            onlineTotalCount != null
              ? `${onlineTotalCount} online in chat`
              : undefined
          }
        >
          <span className="relative inline-flex shrink-0">
            <MessageCircle
              className="size-4 text-muted-foreground"
              aria-hidden
            />
            <ChatOnlineBadge count={onlineTotalCount} />
          </span>
          <span className="text-sm font-medium text-foreground">Messages</span>
        </div>

        <ThemeToggle className="max-sm:[&_button]:size-10" />
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[min(100%,20rem)] shrink-0 border-r border-border/60 md:flex md:flex-col">
          {sidebar}
        </aside>

        <main className="flex min-w-0 min-h-0 flex-1 flex-col">
          {!selectedId ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl border border-border/60 bg-muted/30 shadow-sm">
                <BookOpen className="size-7 text-muted-foreground" />
              </div>
              <div className="max-w-sm space-y-1">
                <p className="text-sm font-medium text-foreground">
                  Select a conversation
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Pick someone from the list to send a message. Online members
                  show a green dot.
                </p>
              </div>
            </div>
          ) : selectedUser && dmKey ? (
            <ChatDmPane
              dmKey={dmKey}
              selectedUser={selectedUser}
              selfId={user.id}
              onlineUserIds={onlineUserIds}
              presenceLoading={presenceLoading}
              messages={messages}
              msgLoading={msgLoading}
              scrollRef={scrollRef}
              onSend={sendMessage}
              libraryBooks={libraryBooks}
              libraryBooksLoading={libraryBooksLoading}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}

function ChatDmPane({
  dmKey,
  selectedUser,
  selfId,
  onlineUserIds,
  presenceLoading,
  messages,
  msgLoading,
  scrollRef,
  onSend,
  libraryBooks,
  libraryBooksLoading,
}: {
  dmKey: string;
  selectedUser: UserRow;
  selfId: string;
  onlineUserIds: Set<string>;
  presenceLoading: boolean;
  messages: MessageRow[];
  msgLoading: boolean;
  scrollRef: RefObject<HTMLDivElement | null>;
  onSend: (text: string) => void | Promise<void>;
  libraryBooks: LibraryBook[];
  libraryBooksLoading: boolean;
}) {
  const dmRoom = useMemo(() => db.room("dm", dmKey), [dmKey]);

  db.rooms.useSyncPresence(dmRoom, {}, [dmKey]);

  const { active, setActive, inputProps } = db.rooms.useTypingIndicator(
    dmRoom,
    "isTyping",
    { timeout: 3000, stopOnEnter: true },
  );

  const otherTyping = active.length > 0;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, dmKey, scrollRef]);

  const sendAndClearTyping = useCallback(
    async (text: string) => {
      setActive(false);
      await onSend(text);
    },
    [onSend, setActive],
  );

  return (
    <>
      <div className="hidden shrink-0 border-b border-border/50 px-4 py-3 md:block">
        <div className="flex items-center gap-3">
          <UserAvatar user={selectedUser} size="md" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {userDisplayName(selectedUser)}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {selectedUser.email}
            </p>
            <p className="text-xs text-muted-foreground">
              {presenceLoading ? (
                "…"
              ) : onlineUserIds.has(selectedUser.id) ? (
                <span className="text-emerald-600 dark:text-emerald-400">
                  Online
                </span>
              ) : (
                "Offline"
              )}
            </p>
          </div>
        </div>
      </div>

      {otherTyping ? (
        <div
          className="shrink-0 border-b border-border/40 bg-muted/20 px-4 py-2"
          role="status"
          aria-live="polite"
        >
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="flex gap-1" aria-hidden>
              <span className="inline-block size-1.5 animate-bounce rounded-full bg-muted-foreground/70 [animation-delay:-0.2s]" />
              <span className="inline-block size-1.5 animate-bounce rounded-full bg-muted-foreground/70 [animation-delay:-0.1s]" />
              <span className="inline-block size-1.5 animate-bounce rounded-full bg-muted-foreground/70" />
            </span>
            <span>
              <span className="font-medium text-foreground">
                {userDisplayName(selectedUser)}
              </span>{" "}
              is typing…
            </span>
          </p>
        </div>
      ) : null}

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-6"
      >
        {msgLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">
            No messages yet. Say hello below.
          </p>
        ) : (
          messages.map((m) => (
            <MessageBubble key={m.id} message={m} selfId={selfId} />
          ))
        )}
      </div>

      <MessageComposer
        onSend={sendAndClearTyping}
        disabled={false}
        typing={{ setActive, inputProps }}
        libraryBooks={libraryBooks}
        libraryBooksLoading={libraryBooksLoading}
      />
    </>
  );
}

function MessageBubble({
  message,
  selfId,
}: {
  message: MessageRow;
  selfId: string;
}) {
  const mine = message.sender?.id === selfId;
  const shared = parseBookShare(message.text);

  if (shared) {
    return (
      <div
        className={cn(
          "flex w-full",
          mine ? "justify-end" : "justify-start",
        )}
      >
        <div
          className={cn(
            "max-w-[min(100%,28rem)] overflow-hidden rounded-2xl text-sm shadow-sm ring-1 ring-border/50",
            mine
              ? "rounded-br-md bg-primary text-primary-foreground ring-primary-foreground/15"
              : "rounded-bl-md bg-card text-card-foreground",
          )}
        >
          <a
            href={shared.href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "flex items-start gap-3 px-3.5 py-3 transition-colors",
              mine
                ? "hover:bg-primary-foreground/10"
                : "hover:bg-muted/50",
            )}
          >
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl",
                mine ? "bg-primary-foreground/15" : "bg-muted",
              )}
            >
              <BookOpen className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium leading-snug">{shared.title}</span>
              <span
                className={cn(
                  "mt-1 inline-flex text-xs font-medium underline-offset-2",
                  mine
                    ? "text-primary-foreground/90 underline"
                    : "text-primary underline",
                )}
              >
                Open PDF
              </span>
            </span>
          </a>
          <p
            className={cn(
              "border-t border-border/40 px-3.5 py-1.5 text-[0.65rem] tabular-nums",
              mine
                ? "border-primary-foreground/15 text-primary-foreground/70"
                : "text-muted-foreground",
            )}
          >
            {formatTime(message.createdAt)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex w-full",
        mine ? "justify-end" : "justify-start",
      )}
    >
      <div
        className={cn(
          "max-w-[min(100%,28rem)] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm",
          mine
            ? "rounded-br-md bg-primary text-primary-foreground"
            : "rounded-bl-md border border-border/60 bg-card text-card-foreground",
        )}
      >
        <p className="whitespace-pre-wrap break-words">{message.text}</p>
        <p
          className={cn(
            "mt-1 text-[0.65rem] tabular-nums",
            mine ? "text-primary-foreground/70" : "text-muted-foreground",
          )}
        >
          {formatTime(message.createdAt)}
        </p>
      </div>
    </div>
  );
}

function MessageComposer({
  onSend,
  disabled,
  typing,
  libraryBooks,
  libraryBooksLoading,
}: {
  onSend: (text: string) => void | Promise<void>;
  disabled: boolean;
  typing?: {
    setActive: (active: boolean) => void;
    inputProps: {
      onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
      onBlur?: (e: FocusEvent<HTMLInputElement>) => void;
    };
  };
  libraryBooks: LibraryBook[];
  libraryBooksLoading: boolean;
}) {
  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);
  const [bookHighlightIdx, setBookHighlightIdx] = useState(0);

  const query = parseBookCommandQuery(value);
  const bookPickerOpen = query !== null;

  const filteredBooks = useMemo(() => {
    if (!bookPickerOpen) return [];
    const q = query.trim().toLowerCase();
    if (!q) return libraryBooks.slice(0, 50);
    return libraryBooks
      .filter((b) => {
        const t = b.title.toLowerCase();
        const c = (b.courseBadge ?? "").toLowerCase();
        return t.includes(q) || c.includes(q);
      })
      .slice(0, 50);
  }, [bookPickerOpen, query, libraryBooks]);

  useEffect(() => {
    setBookHighlightIdx(0);
  }, [query, filteredBooks.length, bookPickerOpen]);

  const pickBook = useCallback(
    async (book: LibraryBook) => {
      if (disabled || sending) return;
      setSending(true);
      try {
        await onSend(serializeBookShare(book));
        setValue("");
      } finally {
        setSending(false);
      }
    },
    [disabled, sending, onSend],
  );

  const submit = async () => {
    if (disabled || sending) return;
    if (isBookCommandInput(value)) return;
    const t = value.trim();
    if (!t) return;
    setSending(true);
    try {
      await onSend(t);
      setValue("");
    } finally {
      setSending(false);
    }
  };

  const sendBlocked =
    disabled ||
    sending ||
    !value.trim() ||
    isBookCommandInput(value);

  return (
    <div className="safe-bottom shrink-0 border-t border-border/60 bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:p-4 sm:pb-4">
      <div className="relative mx-auto max-w-4xl">
        {bookPickerOpen ? (
          <div
            className="absolute bottom-full left-0 right-0 z-50 mb-2 max-h-[min(40vh,16rem)] overflow-y-auto rounded-xl border border-border/60 bg-popover p-1 shadow-lg"
            role="listbox"
            aria-label="Books matching your search"
          >
            {libraryBooksLoading ? (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Loading books…
              </div>
            ) : filteredBooks.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-muted-foreground">
                No matching books. Try another search.
              </p>
            ) : (
              filteredBooks.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  role="option"
                  aria-selected={i === bookHighlightIdx}
                  className={cn(
                    "flex w-full flex-col gap-0.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                    i === bookHighlightIdx
                      ? "bg-muted"
                      : "hover:bg-muted/70",
                  )}
                  onMouseEnter={() => setBookHighlightIdx(i)}
                  onClick={() => void pickBook(b)}
                >
                  <span className="font-medium leading-snug text-foreground">
                    {b.title}
                  </span>
                  {b.courseBadge?.trim() ? (
                    <span className="text-xs text-muted-foreground">
                      {b.courseBadge.trim()}
                    </span>
                  ) : null}
                </button>
              ))
            )}
          </div>
        ) : null}

        <div className="flex gap-2">
          <Input
            value={value}
            onChange={(e) => {
              const v = e.target.value;
              setValue(v);
              const typingOn =
                v.trim().length > 0 && !isBookCommandInput(v);
              typing?.setActive(typingOn);
            }}
            onKeyDown={(e) => {
              typing?.inputProps.onKeyDown?.(e);
              if (e.key === "Escape" && bookPickerOpen) {
                e.preventDefault();
                typing?.setActive(false);
                setValue("");
                return;
              }
              if (bookPickerOpen && filteredBooks.length > 0) {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setBookHighlightIdx((idx) =>
                    Math.min(idx + 1, filteredBooks.length - 1),
                  );
                  return;
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setBookHighlightIdx((idx) => Math.max(idx - 1, 0));
                  return;
                }
              }
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (bookPickerOpen) {
                  if (filteredBooks.length > 0) {
                    void pickBook(filteredBooks[bookHighlightIdx]!);
                  }
                  return;
                }
                void submit();
              }
            }}
            onBlur={(e) => {
              typing?.inputProps.onBlur?.(e);
            }}
            placeholder="Write a message… (type /book to share a title)"
            disabled={disabled || sending}
            className="min-h-11 flex-1 rounded-xl border-border/60 bg-muted/30 text-base sm:min-h-10 sm:text-sm"
            aria-label="Message"
            autoComplete="off"
          />
          <Button
            type="button"
            size="icon"
            className="size-11 shrink-0 rounded-xl sm:size-10"
            disabled={sendBlocked}
            onClick={() => void submit()}
            aria-label="Send"
          >
            {sending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
