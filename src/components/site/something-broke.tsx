"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useLocale, useUi } from "@/i18n/provider";
import { SiteHeader } from "./header";

export function SomethingBroke({ error, retry }: { error: unknown; retry: () => void }) {
  const { broken } = useUi();
  const locale = useLocale();
  useEffect(() => console.error(error), [error]);
  return (
    <>
      <SiteHeader locale={locale} />
      <main id="main" className="wrap py-24">
        <h1 className="text-title">{broken.title}</h1>
        <p className="mt-5 max-w-[34rem] text-lg text-muted-foreground">{broken.text}</p>
        <Button onClick={() => retry()} className="mt-9 h-13 px-7 pt-1 font-display text-lg">
          {broken.retry}
        </Button>
      </main>
    </>
  );
}
