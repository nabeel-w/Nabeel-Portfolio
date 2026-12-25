import { SiteShell } from "@/views/shell";
import { RootDocument, rootMetadata, rootViewport } from "../root-document";

export const metadata = rootMetadata("de");
export const viewport = rootViewport;

export default function GermanLayout({ children }: { children: React.ReactNode }) {
  return (
    <RootDocument locale="de">
      <SiteShell locale="de">{children}</SiteShell>
    </RootDocument>
  );
}
