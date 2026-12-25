import { z } from "zod";
import type { Locale } from "@/i18n/locale";
import { ui } from "@/i18n/ui";

export function contactSchema(locale: Locale) {
  const { needName, needEmail, needMessage, tooLong } = ui[locale].contact;
  return z.object({
    name: z.string().trim().min(1, needName).max(100, tooLong),
    email: z.email(needEmail).max(200, tooLong),
    message: z.string().trim().min(10, needMessage).max(4000, tooLong),
  });
}

export type ContactState = {
  ok: boolean;
  message: string;
  errors?: Partial<Record<"name" | "email" | "message", string>>;
  values?: Record<string, string>;
} | null;
