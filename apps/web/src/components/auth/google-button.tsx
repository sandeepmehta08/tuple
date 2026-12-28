"use client";

import { useEffect, useRef } from "react";

/*
 * Google's own sign-in button. Google opens the account picker and hands back
 * a signed token, which the API checks. The script loads only on this page,
 * and only when the server has a Google client ID.
 */

interface GoogleIdentity {
  initialize(options: { client_id: string; callback: (r: { credential?: string }) => void }): void;
  renderButton(el: HTMLElement, options: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleIdentity } };
  }
}

const SCRIPT = "https://accounts.google.com/gsi/client";

let loading: Promise<void> | null = null;

function loadGoogle(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      s.remove();
      reject(new Error("Google sign-in did not load"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export function GoogleButton({
  clientId,
  mode,
  onCredential,
  onError,
}: {
  clientId: string;
  mode: "login" | "signup";
  onCredential: (credential: string) => void;
  onError: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onCredential, onError });

  useEffect(() => {
    handlers.current = { onCredential, onError };
  });

  useEffect(() => {
    let active = true;
    loadGoogle()
      .then(() => {
        const id = window.google?.accounts?.id;
        const el = box.current;
        if (!active || !id || !el) return;
        id.initialize({
          client_id: clientId,
          callback: (r) => {
            if (active && r.credential) handlers.current.onCredential(r.credential);
          },
        });
        el.replaceChildren();
        id.renderButton(el, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: mode === "signup" ? "signup_with" : "continue_with",
          logo_alignment: "center",
          width: Math.min(400, Math.max(200, el.clientWidth)),
        });
      })
      .catch(() => {
        if (active) handlers.current.onError();
      });
    return () => {
      active = false;
    };
  }, [clientId, mode]);

  return <div ref={box} className="flex min-h-11 w-full justify-center" data-testid="google-button" />;
}
