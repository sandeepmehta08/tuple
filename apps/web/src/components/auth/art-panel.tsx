"use client";

import { useSyncExternalStore } from "react";
import { Wordmark } from "@/components/ui/wordmark";
import { PixelField } from "./pixel-field";

/*
 * The auth art panel (kit login.md 6, brief 1 and 4): the woven PixelField on
 * a pale #fdf5f0 backing that shows through where the weave parts, a 3-stop
 * scrim over the bottom half and the brand block. The canvas only mounts at
 * 900px and up (the panel is hidden below that), so phones never run the loop.
 * Both overlays are pointer-events: none, or the cursor effect dies.
 */

const QUERY = "(min-width: 900px)";

function subscribe(cb: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

export function AuthArtPanel() {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );

  return (
    <div className="auth__art relative overflow-hidden rounded-l-[8px] bg-[#fdf5f0]" aria-hidden="true">
      {wide ? <PixelField className="absolute inset-0 touch-pan-y" /> : null}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2"
        style={{ background: "linear-gradient(to top, rgba(0,0,0,0.72), rgba(0,0,0,0.25) 45%, transparent)" }}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-10">
        <Wordmark size={18} inverse />
        <p className="mt-3 font-display text-[36px] font-semibold leading-[1.02] tracking-[-0.015em] text-white">
          Your data,
          <br />
          in plain English
        </p>
        <p className="mt-3 max-w-[330px] text-[15px] leading-[1.55] text-white/85">
          Connect a SQL database, Google Sheets or PDFs, ask a question, and get a chart built from the rows your query returned.
        </p>
      </div>
    </div>
  );
}
