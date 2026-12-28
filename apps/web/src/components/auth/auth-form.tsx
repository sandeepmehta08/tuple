"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { AlertTriangle, Eye, EyeOff, Loader2 } from "lucide-react";
import { setToken } from "@/lib/auth-token";
import { cn } from "@/lib/cn";
import { APP_HOME, SITE } from "@/lib/site";
import { Wordmark } from "@/components/ui/wordmark";
import { GoogleButton } from "./google-button";

/*
 * The auth column (kit login.md 3.3 and 6; brief 5 and 10). One component,
 * two modes from ?mode=signup, a COPY table for the words. Order: Google's
 * button (only when the server has it set up), OR, the email form, the ink primary (a grey surface
 * until the form is valid), then the terms note, the mode switch and the demo.
 * Orange marks the main button and the mode switch; the focus ring is blue.
 */

type Mode = "login" | "signup";

const COPY: Record<Mode, { heading: string; cta: string; prompt: string; action: string; to: Mode }> = {
  login: { heading: "Log in to Tuple", cta: "Log in", prompt: "Don't have an account?", action: "Create one", to: "signup" },
  signup: { heading: "Create your account", cta: "Create account", prompt: "Already have an account?", action: "Log in", to: "login" },
};

const MIN_PASSWORD = 10;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** `next` must be a same-site path: starts with "/" and not "//". */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return APP_HOME;
  return raw;
}

interface ApiError {
  error?: string;
  code?: string;
  retryAfterS?: number;
}

function messageFor(status: number, body: ApiError | null, mode: Mode | "demo"): string {
  if (status === 409) return body?.error ?? "An account with this email already exists";
  if (status === 429) {
    const wait = body?.retryAfterS ? ` Try again in about ${Math.max(1, Math.ceil(body.retryAfterS / 60))} min.` : "";
    return (body?.error ?? "Too many attempts. Please wait a few minutes and try again.") + (body?.error ? "" : wait);
  }
  if (body?.error) return body.error;
  if (status === 401) return "That email and password don't match.";
  if (mode === "demo") return "The demo could not start. Please try again.";
  return "Something went wrong. Please try again.";
}

const inputCls =
  "h-11 w-full rounded-full border border-[#aeb7be] bg-white px-4 text-[16px] text-[#12161a] placeholder:text-[#6b757d] outline-none transition-[border-color,box-shadow] duration-[120ms] hover:border-[#aeb7be] focus:border-[#9ba6ae] focus:shadow-[0_0_0_3px_rgba(31,111,235,0.35)] sm:text-[15px] aria-[invalid=true]:border-[#b81514]";

export function AuthForm() {
  const params = useSearchParams();
  const router = useRouter();
  const mode: Mode = params.get("mode") === "signup" ? "signup" : "login";
  const next = safeNext(params.get("next"));
  const copy = COPY[mode];
  const uid = useId();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState<null | "form" | "demo">(null);
  const [error, setError] = useState<string | null>(null);
  const [lastMode, setLastMode] = useState(mode);

  const [googleClientId, setGoogleClientId] = useState<string | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    fetch(`${SITE.apiUrl}/meta`, { signal: ac.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((m: { googleClientId?: string } | null) => setGoogleClientId(m?.googleClientId ?? null))
      .catch(() => {}); // email login still works
    return () => ac.abort();
  }, []);

  // Clear the error when the mode changes (brief 10).
  if (lastMode !== mode) {
    setLastMode(mode);
    setError(null);
  }

  const emailOk = EMAIL_RE.test(email.trim());
  const pwOk = mode === "signup" ? password.length >= MIN_PASSWORD : password.length > 0;
  const nameOk = mode === "login" || name.trim().length > 0;
  const valid = emailOk && pwOk && nameOk;

  const switchHref = (() => {
    const q = new URLSearchParams();
    if (copy.to === "signup") q.set("mode", "signup");
    const n = params.get("next");
    if (n) q.set("next", n);
    const s = q.toString();
    return `/login${s ? `?${s}` : ""}`;
  })();

  async function call(path: "/auth/login" | "/auth/signup" | "/auth/google" | "/auth/demo", body: object | undefined, kind: "form" | "demo") {
    setBusy(kind);
    setError(null);
    try {
      const res = await fetch(`${SITE.apiUrl}${path}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body ?? {}),
      });
      const data = (await res.json().catch(() => null)) as (ApiError & { token?: string }) | null;
      if (!res.ok) {
        setError(messageFor(res.status, data, kind === "demo" ? "demo" : mode));
        setBusy(null);
        return;
      }
      setToken(data?.token ?? null);
      router.replace(next);
    } catch {
      setError("We could not reach Tuple. Check your connection and try again.");
      setBusy(null);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!valid || busy) return;
    if (mode === "signup") {
      void call("/auth/signup", { name: name.trim(), email: email.trim(), password }, "form");
    } else {
      void call("/auth/login", { email: email.trim(), password }, "form");
    }
  }

  return (
    <div className="auth__col">
      <div className="mb-5 flex justify-center min-[900px]:hidden">
        <Wordmark size={26} />
      </div>
      <h1 className="auth__title">{copy.heading}</h1>

      {googleClientId ? (
        <>
          <GoogleButton
            clientId={googleClientId}
            mode={mode}
            onCredential={(credential) => void call("/auth/google", { credential }, "form")}
            onError={() => setError("Google sign-in could not load. Use your email instead.")}
          />
          <div className="divider-or my-4 text-[14px] text-[#56606a] before:bg-[#e9edf0] after:bg-[#e9edf0]">OR</div>
        </>
      ) : null}

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-2" aria-label={copy.heading}>
        {mode === "signup" ? (
          <>
            <label htmlFor={`${uid}-name`} className="sr-only">
              Name
            </label>
            <input
              id={`${uid}-name`}
              className={inputCls}
              autoComplete="name"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
            />
          </>
        ) : null}
        <label htmlFor={`${uid}-email`} className="sr-only">
          Email
        </label>
        <input
          id={`${uid}-email`}
          type="email"
          inputMode="email"
          autoComplete="email"
          className={inputCls}
          placeholder="e.g., name@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={email.length > 3 && !emailOk && email.includes("@") && email.split("@")[1]!.includes(".") ? true : undefined}
        />
        <label htmlFor={`${uid}-pw`} className="sr-only">
          Password
        </label>
        <div className="relative">
          <input
            id={`${uid}-pw`}
            type={showPw ? "text" : "password"}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            className={cn(inputCls, "pr-12")}
            placeholder={mode === "signup" ? `Password, ${MIN_PASSWORD}+ characters` : "Password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby={mode === "signup" ? `${uid}-pw-hint` : undefined}
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            aria-label={showPw ? "Hide password" : "Show password"}
            aria-pressed={showPw}
            className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-[#56606a] transition-colors duration-[120ms] hover:bg-[#e9edf0] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus"
          >
            {showPw ? <EyeOff className="size-[18px]" strokeWidth={1.5} /> : <Eye className="size-[18px]" strokeWidth={1.5} />}
          </button>
        </div>
        {mode === "signup" ? (
          <p id={`${uid}-pw-hint`} className={cn("px-4 text-[13px]", password && !pwOk ? "text-[#56606a]" : "text-[#6b757d]")}>
            At least {MIN_PASSWORD} characters.
          </p>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="mt-1 flex items-start gap-2 rounded-xl border border-[rgb(184_21_20/0.3)] bg-[#fde7e2] px-3 py-2.5 text-[13px] leading-[1.45] text-[#b81514]"
          >
            <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={!valid || busy !== null}
          aria-busy={busy === "form"}
          className={cn(
            "btn btn--auth btn--block mt-2",
            valid || busy === "form"
              ? "btn--auth-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12161a]/50 disabled:opacity-100"
              : "cursor-not-allowed bg-[#e9edf0] text-[#6b757d] disabled:opacity-100",
          )}
        >
          <span>
            {busy === "form" ? <Loader2 className="size-4 animate-spin" aria-label="Working" /> : copy.cta}
          </span>
        </button>
      </form>

      <p className="auth__switch mt-5 text-[14px] text-[#12161a]">
        {copy.prompt}{" "}
        <Link href={switchHref} replace scroll={false} className="font-medium text-indigo-600 hover:underline">
          {copy.action}
        </Link>
      </p>

      <button
        type="button"
        onClick={() => void call("/auth/demo", undefined, "demo")}
        disabled={busy !== null}
        aria-busy={busy === "demo"}
        className="btn btn--auth btn--block mt-5 bg-transparent shadow-[inset_0_0_0_1px_#aeb7be] hover:bg-[#e9edf0]"
      >
        <span>
          {busy === "demo" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {busy === "demo" ? "Opening the demo" : "Try the demo"}
        </span>
      </button>
      <p className="mt-2 text-center text-[13px] text-[#6b757d]">A sandbox with sample data. No sign-up needed.</p>
    </div>
  );
}
