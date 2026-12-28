import { z } from "zod";
import { EmailSchema } from "./auth";
import { LIMITS } from "./common";

const TurnstileTokenSchema = z.string().max(4096).optional();

export const ContactBodySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(LIMITS.maxNameLength),
  email: EmailSchema,
  topic: z.string().trim().min(1, "Topic is required").max(80),
  message: z
    .string()
    .trim()
    .min(1, "Message is required")
    .max(LIMITS.maxContactMessage, `Messages are limited to ${LIMITS.maxContactMessage} characters`),
  turnstileToken: TurnstileTokenSchema,
});
export type ContactBody = z.infer<typeof ContactBodySchema>;
