"use client";

import { createContext, type ReactNode, use } from "react";
import type { Locale } from "./locale";
import { ui } from "./ui";

const LocaleContext = createContext<Locale>("en");

export const LocaleProvider = ({ locale, children }: { locale: Locale; children: ReactNode }) => (
  <LocaleContext value={locale}>{children}</LocaleContext>
);
export const useLocale = () => use(LocaleContext);
export const useUi = () => ui[use(LocaleContext)];
