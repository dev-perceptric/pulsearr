"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { friendlyError } from "@/lib/friendlyError";
import { fmtNum } from "@/lib/format";
import { isSignup } from "@/lib/signin";
import { track } from "@/lib/track";
import { GoogleButton } from "./GoogleButton";
import { GoogleIcon, LogIn, Mail } from "./Icons";
import { Lockup } from "./Logo";
import { Scene } from "./Otto";
import { Button, ErrorNote, Field, Input } from "./ui";

// The sign-in screen (docs/m0-plan.md section 3.1): a 6-digit code by email (no passwords), plus Google. One screen
// for everyone: a first sign-in makes the account. Otto waves beside it.

const RESEND_AFTER = 30;

// A stuck request never leaves the button busy for good.
function withTimeout<T>(p: PromiseLike<T>, ms = 20_000): Promise<T> {
  return Promise.race([Promise.resolve(p), new Promise<T>((_, reject) => setTimeout(() => reject(new Error("That took too long. Check your connection and try again.")), ms))]);
}

/** Where the email link and Google bring people back: this screen, keeping ?next=, which then opens the app. */
function returnUrl() {
  const next = new URLSearchParams(window.location.search).get("next");
  return `${window.location.origin}/signin${next ? `?next=${encodeURIComponent(next)}` : ""}`;
}

/** The form on the left and Otto beside it. On a phone he stands over the form. */
export function AuthFrame({ children }: { children?: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-panel lg:grid-cols-2">
      <div className="flex flex-col px-5 pt-5 pb-10 md:px-10 md:pt-8">
        <Lockup size={32} />
        <div className="mx-auto w-full max-w-[360px] py-6 lg:my-auto">
          {children ? (
            <>
              <div className="mb-2 flex justify-center lg:hidden">
                <Scene kind="hello" size={200} />
              </div>
              {children}
            </>
          ) : null}
        </div>
      </div>
      <div className="hidden items-center justify-center border-l border-line bg-paper lg:flex">{children ? <Scene kind="hello" size={460} /> : null}</div>
    </main>
  );
}

function Terms() {
  return (
    <p className="mt-8 text-small text-muted">
      By continuing you agree to the{" "}
      <a className="underline underline-offset-2 transition-colors duration-[var(--dur-hover)] hover:text-ink" href="https://pulsearr.com/terms" target="_blank" rel="noopener noreferrer">
        Terms
      </a>{" "}
      and{" "}
      <a className="underline underline-offset-2 transition-colors duration-[var(--dur-hover)] hover:text-ink" href="https://pulsearr.com/privacy" target="_blank" rel="noopener noreferrer">
        Privacy Policy
      </a>
      .
    </p>
  );
}

const textLink = "rounded-xs text-body font-medium text-brand transition-colors duration-[var(--dur-hover)] hover:text-brand-hover disabled:pointer-events-none disabled:font-normal disabled:text-muted";

export function AuthScreen({ sb, googleClientId, googleEnabled = false, initialError = "" }: { sb: SupabaseClient; googleClientId: string | null; googleEnabled?: boolean; initialError?: string }) {
  // A sign-up form on the website sends the email along (/signup?email=...).
  const [email, setEmail] = useState(() => (typeof window === "undefined" ? "" : (new URLSearchParams(window.location.search).get("email") ?? "").trim().slice(0, 254)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [sentTo, setSentTo] = useState("");
  const [wait, setWait] = useState(0);
  const [code, setCode] = useState("");
  const [signup] = useState(() => typeof window !== "undefined" && isSignup(window.location.pathname));

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function sendCode(to: string) {
    setBusy(true);
    setError("");
    try {
      const { error } = await withTimeout(sb.auth.signInWithOtp({ email: to, options: { emailRedirectTo: returnUrl() } }));
      if (error) throw error;
      setSentTo(to);
      setCode("");
      setWait(RESEND_AFTER);
      void track("signin_code_sent");
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  // The code from the email, for when the link opens in another browser or a mail scanner used it up.
  async function verify(raw: string) {
    const token = raw.replace(/\D/g, "");
    if (token.length < 6 || busy) return;
    setBusy(true);
    setError("");
    try {
      const { error } = await withTimeout(sb.auth.verifyOtp({ email: sentTo, token, type: "email" }));
      if (error) throw error;
      void track("signin_code_used");
      // The page moves on when the session starts; the button stays busy until then.
    } catch (err) {
      setError(friendlyError(err));
      setBusy(false);
    }
  }

  async function googleRedirect() {
    setBusy(true);
    setError("");
    void track("signin_started", { method: "google" });
    try {
      const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: returnUrl() } });
      if (error) throw error;
    } catch (err) {
      setError(friendlyError(err));
      setBusy(false);
    }
  }

  const other = (() => {
    if (typeof window === "undefined") return signup ? "/signin" : "/signup";
    const q = new URLSearchParams(window.location.search);
    q.delete("email");
    const s = q.toString();
    return `${signup ? "/signin" : "/signup"}${s ? `?${s}` : ""}`;
  })();

  if (sentTo) {
    return (
      <AuthFrame>
        <div className="space-y-6">
          <div>
            <h1 className="text-title">Check your email</h1>
            <p className="mt-2 text-body text-muted">
              We sent a code to <span className="font-medium wrap-anywhere text-ink">{sentTo}</span>.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verify(code);
            }}
            className="space-y-4"
          >
            <Field label="Code">
              <input
                autoFocus
                value={code}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setCode(v);
                  if (v.length === 6) void verify(v);
                }}
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label="Code"
                className="h-14 w-full rounded-md border border-line bg-panel px-3 text-center text-title tracking-[0.3em] text-ink tabular-nums outline-none transition-[border-color,box-shadow] duration-[var(--dur-hover)] focus:border-brand focus:shadow-focus"
              />
            </Field>
            <Button type="submit" className="w-full" disabled={code.length < 6} busy={busy}>
              <LogIn size={16} />
              Sign in
            </Button>
          </form>
          <ErrorNote message={error} />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <button
              type="button"
              className="rounded-xs text-body text-muted transition-colors duration-[var(--dur-hover)] hover:text-ink"
              onClick={() => {
                setSentTo("");
                setError("");
                setBusy(false);
              }}
            >
              Use a different email
            </button>
            <button type="button" className={textLink} disabled={busy || wait > 0} onClick={() => void sendCode(sentTo)}>
              {wait > 0 ? `Send again in ${fmtNum(wait)}s` : "Send again"}
            </button>
          </div>
        </div>
        <Terms />
      </AuthFrame>
    );
  }

  return (
    <AuthFrame>
      <div className="space-y-6">
        <h1 className="text-title">{signup ? "Create your account" : "Sign in to PulseARR"}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const to = email.trim();
            if (!to) return;
            void track("signin_started", { method: "email" });
            void sendCode(to);
          }}
          className="space-y-4"
        >
          <Field label="Work email">
            <Input type="email" autoComplete="email" autoFocus required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Work email" />
          </Field>
          <Button type="submit" className="w-full" busy={busy}>
            <Mail size={16} />
            Continue with email
          </Button>
        </form>
        {googleEnabled && (
          <div className="flex items-center gap-3 text-small text-muted" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>
        )}
        {!googleEnabled ? null : googleClientId ? (
          <GoogleButton sb={sb} clientId={googleClientId} onStart={() => void track("signin_started", { method: "google" })} onError={(m) => setError(friendlyError(m))} />
        ) : (
          <Button type="button" variant="secondary" className="w-full" disabled={busy} onClick={() => void googleRedirect()}>
            <GoogleIcon size={16} />
            Continue with Google
          </Button>
        )}
        <ErrorNote message={error} />
        <p className="text-body text-muted">
          {signup ? "Have an account? " : "New to PulseARR? "}
          <a href={other} className={textLink}>
            {signup ? "Sign in" : "Create an account"}
          </a>
        </p>
      </div>
      <Terms />
    </AuthFrame>
  );
}
