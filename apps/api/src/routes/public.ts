/** POST /public/contact: the contact form, no account needed. */
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { ContactBodySchema } from "@tuple/contracts";
import { env } from "../config/env";
import { asyncHandler } from "../lib/asyncHandler";
import { validate } from "../middleware/validate";
import { turnstile } from "../middleware/turnstile";
import { createContactMessage } from "../controllers/contact";

export interface PublicRouterOptions {
  turnstileSecret?: string;
}

export function createPublicRouter(options: PublicRouterOptions = {}): Router {
  const router = Router();
  const limiter = rateLimit({
    windowMs: 60 * 60_000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: (req) => req.ip ?? "unknown",
    validate: { trustProxy: false, xForwardedForHeader: false },
    message: { error: "Too many messages. Please try again in an hour.", code: "RATE_LIMITED" },
  });
  router.post(
    "/contact",
    limiter,
    validate(ContactBodySchema),
    turnstile(options.turnstileSecret ?? env.TURNSTILE_SECRET_KEY),
    asyncHandler(createContactMessage)
  );
  return router;
}

export default createPublicRouter();
