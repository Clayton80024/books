"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { db } from "@/lib/instant";

export default function Home() {
  const { isLoading, error } = db.useAuth();

  if (isLoading) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center bg-background">
        <div className="safe-top safe-x absolute right-0 top-0 z-10 p-4 sm:right-2 sm:top-2 sm:p-6">
          <ThemeToggle className="max-sm:[&_button]:size-10" />
        </div>
        <p className="text-sm text-muted-foreground">Connecting…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-6">
        <div className="safe-top safe-x absolute right-0 top-0 z-10 p-4 sm:right-2 sm:top-2 sm:p-6">
          <ThemeToggle className="max-sm:[&_button]:size-10" />
        </div>
        <p className="max-w-md text-center text-sm text-destructive">
          {error.message}
        </p>
      </div>
    );
  }

  return (
    <>
      <db.SignedIn>
        <RedirectToDashboard />
      </db.SignedIn>
      <db.SignedOut>
        <Login />
      </db.SignedOut>
    </>
  );
}

function RedirectToDashboard() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);
  return (
      <div className="relative flex min-h-screen flex-col items-center justify-center bg-background">
        <div className="safe-top safe-x absolute right-0 top-0 z-10 p-4 sm:right-2 sm:top-2 sm:p-6">
          <ThemeToggle className="max-sm:[&_button]:size-10" />
        </div>
        <p className="text-sm text-muted-foreground">Redirecting…</p>
      </div>
  );
}

function Login() {
  const [sentEmail, setSentEmail] = useState("");

  return (
    <div className="safe-x relative flex min-h-screen flex-col items-center justify-center bg-background px-5 py-12 sm:px-6 sm:py-16">
      <div className="safe-top absolute right-0 top-0 z-10 p-4 sm:right-2 sm:top-2 sm:p-6">
        <ThemeToggle className="max-sm:[&_button]:size-10" />
      </div>
      <div className="w-full max-w-md space-y-3 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground">
          Books
        </p>
        <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
          Log in to see the books
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Sign in to browse the catalog, open PDFs, and chat with others. We
          use email and a one-time code—no password to remember. New emails
          create an account automatically.
        </p>
      </div>
      <div className="mt-10 w-full max-w-md">
        {!sentEmail ? (
          <EmailStep onSendEmail={setSentEmail} />
        ) : (
          <CodeStep sentEmail={sentEmail} onBack={() => setSentEmail("")} />
        )}
      </div>
    </div>
  );
}

function EmailStep({
  onSendEmail,
}: {
  onSendEmail: (email: string) => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const email = String(fd.get("email") ?? "").trim();
    if (!email) return;
    setSubmitting(true);
    try {
      await db.auth.sendMagicCode({ email });
      onSendEmail(email);
    } catch (err: unknown) {
      const message =
        err &&
        typeof err === "object" &&
        "body" in err &&
        err.body &&
        typeof err.body === "object" &&
        "message" in err.body &&
        typeof (err.body as { message?: string }).message === "string"
          ? (err.body as { message: string }).message
          : "Could not send code";
      window.alert(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-border/80 bg-card p-6 shadow-sm sm:p-8"
    >
      <div className="space-y-2">
        <label
          htmlFor="email"
          className="block text-sm font-medium text-foreground"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          autoFocus
          disabled={submitting}
          placeholder="you@example.com"
          className="min-h-12 w-full rounded-xl border border-input bg-background px-4 py-3 text-base text-foreground outline-none ring-ring/40 placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30 sm:min-h-0 sm:text-sm"
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="min-h-12 w-full rounded-xl bg-primary px-4 py-3 text-base font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60 sm:min-h-0 sm:text-sm"
      >
        {submitting ? "Sending…" : "Send code"}
      </button>
    </form>
  );
}

function CodeStep({
  sentEmail,
  onBack,
}: {
  sentEmail: string;
  onBack: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const code = String(fd.get("code") ?? "").trim();
    if (!code) return;
    setSubmitting(true);
    db.auth
      .signInWithMagicCode({ email: sentEmail, code })
      .catch((err: { body?: { message?: string } }) => {
        window.alert(err.body?.message ?? "Invalid code");
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-border/80 bg-card p-6 shadow-sm sm:p-8"
    >
      <div className="space-y-2">
        <label
          htmlFor="code"
          className="block text-sm font-medium text-foreground"
        >
          Verification code
        </label>
        <p className="text-xs text-muted-foreground">
          We sent a code to{" "}
          <span className="font-medium text-foreground">{sentEmail}</span>
        </p>
        <input
          id="code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          autoFocus
          disabled={submitting}
          placeholder="Enter code from email"
          className="min-h-12 w-full rounded-xl border border-input bg-background px-4 py-3 font-mono text-base text-foreground outline-none ring-ring/40 placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30 sm:min-h-0 sm:text-sm"
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          className="order-2 min-h-12 rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium text-foreground transition hover:bg-muted disabled:opacity-60 sm:order-1 sm:min-h-0"
        >
          Use different email
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="order-1 min-h-12 rounded-xl bg-primary px-4 py-3 text-base font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60 sm:order-2 sm:min-h-0 sm:min-w-[140px] sm:text-sm"
        >
          {submitting ? "Verifying…" : "Verify"}
        </button>
      </div>
    </form>
  );
}
