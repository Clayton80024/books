import { cn } from "@/lib/utils";

export function ChatOnlineBadge({
  count,
  className,
}: {
  count: number | null;
  className?: string;
}) {
  if (count === null) return null;
  const label = count > 99 ? "99+" : String(count);
  return (
    <span
      className={cn(
        "pointer-events-none absolute -right-1.5 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-semibold leading-none text-white shadow-sm ring-2 ring-background dark:bg-emerald-500",
        className,
      )}
      aria-hidden
    >
      {label}
    </span>
  );
}
