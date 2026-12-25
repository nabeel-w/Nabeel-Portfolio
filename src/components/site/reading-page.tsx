import type { ReactNode } from "react";
import { SiteHeader } from "./header";

/** The white room: header, a title block and calm long-form content. */
export function ReadingPage({ title, lead, meta, children }: { title: string; lead: string; meta?: ReactNode; children: ReactNode }) {
  return (
    <div className="room">
      <SiteHeader />
      <main id="main" className="wrap pt-12 pb-28 sm:pt-20">
        <h1 className="max-w-[22ch] text-title">{title}</h1>
        <p className="mt-5 max-w-[42rem] text-xl text-muted-foreground">{lead}</p>
        {meta}
        <div className="mt-14">{children}</div>
      </main>
    </div>
  );
}
