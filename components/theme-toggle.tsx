"use client";

import { useEffect, useState } from "react";
import { Laptop, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const options = [
  { value: "light" as const, icon: Sun, label: "Light" },
  { value: "dark" as const, icon: Moon, label: "Dark" },
  { value: "system" as const, icon: Laptop, label: "System" },
];

export function ThemeToggle({ className }: { className?: string }) {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={cn(
          "inline-flex h-9 rounded-lg border border-border/60 bg-muted/30 p-0.5",
          className,
        )}
        aria-hidden
      >
        <span className="size-8 rounded-md bg-muted/50" />
        <span className="size-8 rounded-md" />
        <span className="size-8 rounded-md" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border border-border/60 bg-muted/30 p-0.5 shadow-sm",
        className,
      )}
      role="group"
      aria-label="Theme"
    >
      {options.map(({ value, icon: Icon, label }) => {
        const active = theme === value;
        return (
          <Button
            key={value}
            type="button"
            variant="ghost"
            size="icon"
            className={cn(
              "size-8 rounded-md text-muted-foreground transition-colors",
              active &&
                "bg-background text-foreground shadow-sm ring-1 ring-border/60",
            )}
            onClick={() => setTheme(value)}
            aria-label={`${label} theme`}
            aria-pressed={active}
            title={label}
          >
            <Icon className="size-4" strokeWidth={1.75} />
          </Button>
        );
      })}
    </div>
  );
}
