import type { Metadata } from "next";
import { Missing } from "@/views/missing";
import { RootDocument, rootMetadata } from "./root-document";

export const metadata: Metadata = { ...rootMetadata("en"), title: "Not found | Nabeel Wasif", robots: { index: false } };

/** For addresses that match no page at all. It belongs to neither language, so it brings the whole document. */
export default function GlobalNotFound() {
  return (
    <RootDocument locale="en">
      <Missing locale="en" />
    </RootDocument>
  );
}
