"use client";

import type { UserLike } from "@/lib/user-display";
import { userInitials } from "@/lib/user-display";
import { cn } from "@/lib/utils";

type Props = {
  user: UserLike | null | undefined;
  className?: string;
  size?: "sm" | "md" | "lg";
};

const sizeClass = {
  sm: "size-8 text-base",
  md: "size-10 text-xl",
  lg: "size-14 text-3xl",
};

export function UserAvatar({ user, className, size = "md" }: Props) {
  const emoji = user?.avatarEmoji?.trim();
  const showEmoji = emoji && [...emoji].length <= 8;

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full bg-muted font-semibold text-foreground ring-1 ring-border/40",
        sizeClass[size],
        className,
      )}
      aria-hidden
    >
      {showEmoji ? (
        <span className="leading-none select-none">{emoji}</span>
      ) : (
        <span className="text-[0.65rem] tabular-nums tracking-tight">
          {userInitials(user)}
        </span>
      )}
    </span>
  );
}
