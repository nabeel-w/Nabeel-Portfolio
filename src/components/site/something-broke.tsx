"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "./header";

export function SomethingBroke({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap py-24">
        <h1 className="text-title">Something broke</h1>
        <p className="mt-5 max-w-[34rem] text-lg text-muted-foreground">That one is on me, not on you. Trying again often helps.</p>
        <Button onClick={() => retry()} className="mt-9 h-13 px-7 pt-1 font-display text-lg">
          Try again
        </Button>
      </main>
    </>
  );
}
