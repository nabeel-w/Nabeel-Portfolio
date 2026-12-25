import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Tell me your name").max(100, "Keep this under 100 characters"),
  email: z.email("That doesn't look like an email address").max(200),
  message: z.string().trim().min(10, "Write a little more, so I know what it's about").max(4000, "Keep this under 4,000 characters"),
});

export type ContactState = {
  ok: boolean;
  message: string;
  errors?: Partial<Record<"name" | "email" | "message", string>>;
  values?: Record<string, string>;
} | null;
