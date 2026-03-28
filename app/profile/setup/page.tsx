"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/user-avatar";
import {
  AVATAR_EMOJIS,
  DEFAULT_AVATAR_EMOJI,
  isAllowedAvatarEmoji,
} from "@/lib/avatar-picker";
import { db } from "@/lib/instant";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const NAME_MAX = 40;

export default function ProfileSetupPage() {
  return (
    <>
      <db.SignedIn>
        <ProfileSetupForm />
      </db.SignedIn>
      <db.SignedOut>
        <RedirectToHome />
      </db.SignedOut>
    </>
  );
}

function ProfileSetupForm() {
  const router = useRouter();
  const { isLoading: authLoading, error } = db.useAuth();
  const user = db.useUser();

  const { data, isLoading: profileLoading } = db.useQuery(
    user ? { $users: { $: { where: { id: user.id } } } } : null,
  );

  const row = data?.$users?.[0];

  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState<string>(DEFAULT_AVATAR_EMOJI);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (row?.displayName?.trim()) setName(row.displayName.trim());
    if (row?.avatarEmoji?.trim() && isAllowedAvatarEmoji(row.avatarEmoji)) {
      setEmoji(row.avatarEmoji.trim());
    }
  }, [row?.displayName, row?.avatarEmoji]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > NAME_MAX) return;
    if (!isAllowedAvatarEmoji(emoji)) return;
    if (!user) return;
    setSaving(true);
    try {
      await db.transact(
        db.tx.$users[user.id].update({
          displayName: trimmed,
          avatarEmoji: emoji.trim(),
        }),
      );
      router.replace("/dashboard");
    } catch (err: unknown) {
      const message =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message: string }).message === "string"
          ? (err as { message: string }).message
          : "Could not save profile";
      window.alert(message);
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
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
    <div className="relative min-h-screen bg-background px-4 py-10 sm:px-6">
      <div className="absolute right-4 top-4 sm:right-6">
        <ThemeToggle />
      </div>
      <div className="mx-auto max-w-lg pt-8">
        <div className="mb-8 text-center">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Profile
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
            Create your profile
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Add a name and pick an icon — like WhatsApp, others will see this in
            chat and the member list.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm sm:p-8"
        >
          <div className="mb-6 flex flex-col items-center gap-3">
            <UserAvatar
              user={{
                displayName: name || undefined,
                email: user.email ?? undefined,
                avatarEmoji: emoji,
              }}
              size="lg"
              className="ring-2 ring-border/80"
            />
            <p className="text-xs text-muted-foreground">Preview</p>
          </div>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-foreground">
              Your name
            </span>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, NAME_MAX))}
              placeholder="e.g. Alex Morgan"
              required
              autoComplete="name"
              className="h-11 rounded-xl border-border/60 text-base"
              maxLength={NAME_MAX}
            />
            <span className="mt-1.5 block text-xs text-muted-foreground">
              {name.trim().length}/{NAME_MAX} characters
            </span>
          </label>

          <div className="mt-6">
            <span className="mb-3 block text-sm font-medium text-foreground">
              Choose an icon
            </span>
            <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-8 sm:gap-2">
              {AVATAR_EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEmoji(e)}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-xl text-xl transition-[box-shadow,transform] sm:text-2xl",
                    emoji === e
                      ? "bg-muted ring-2 ring-primary ring-offset-2 ring-offset-background"
                      : "bg-muted/40 hover:bg-muted hover:scale-[1.02]",
                  )}
                  aria-label={`Select ${e}`}
                  aria-pressed={emoji === e}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Button
              type="submit"
              size="lg"
              className="flex w-full items-center justify-center gap-2 rounded-xl sm:w-auto"
              disabled={
                saving || !name.trim() || !isAllowedAvatarEmoji(emoji)
              }
            >
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Continue"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RedirectToHome() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/");
  }, [router]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <p className="text-sm text-muted-foreground">Redirecting…</p>
    </div>
  );
}
