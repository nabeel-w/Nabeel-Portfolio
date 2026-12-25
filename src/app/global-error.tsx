"use client";

import { SomethingBroke } from "@/components/site/something-broke";
import { fontVariables } from "./fonts";
import "./globals.css";

/** The last resort, when even the layout failed. It replaces the whole document, so it brings its own. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className={`${fontVariables} dark`}>
      <body>
        <title>Something broke | Nabeel Wasif</title>
        <SomethingBroke {...props} />
      </body>
    </html>
  );
}
