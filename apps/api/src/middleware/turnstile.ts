import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { HttpError } from "../lib/httpError";

const IP_SALT = process.env.IP_HASH_SALT || "contact-form";

/** A short one-way hash, so logs never hold a real IP address. */
export function hashIp(ip: string | undefined): string {
  return crypto.createHash("sha256").update(`${IP_SALT}:${ip ?? "unknown"}`).digest("hex").slice(0, 16);
}

const TURNSTILE_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Verifies a Cloudflare Turnstile token, only when TURNSTILE_SECRET_KEY is set. */
export function turnstile(secret: string | undefined = env.TURNSTILE_SECRET_KEY) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!secret) return next();
    const token = typeof req.body?.turnstileToken === "string" ? req.body.turnstileToken : "";
    if (!token) return next(new HttpError(403, "FORBIDDEN", "Verification failed. Reload the page and try again."));
    try {
      const body = new URLSearchParams({ secret, response: token });
      if (req.ip) body.set("remoteip", req.ip);
      const r = await fetch(TURNSTILE_URL, { method: "POST", body, signal: AbortSignal.timeout(5000) });
      const data = (await r.json()) as { success?: boolean };
      if (!data.success) return next(new HttpError(403, "FORBIDDEN", "Verification failed. Reload the page and try again."));
      next();
    } catch {
      next(new HttpError(503, "MODEL_UNAVAILABLE", "Verification is unavailable right now. Please try again shortly."));
    }
  };
}
