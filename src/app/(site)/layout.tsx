import { SiteFooter } from "@/components/site/footer";
import { VisitCounter } from "@/components/site/visit-counter";
import { getSite } from "@/features/content/queries";
import { JsonLd, siteGraph } from "@/features/seo/json-ld";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (
    <>
      <a href="#main" className="sr-only z-50 bg-primary p-3 text-primary-foreground focus:not-sr-only focus:absolute">
        Skip to content
      </a>
      {children}
      <SiteFooter site={site} />
      <VisitCounter />
      <JsonLd data={siteGraph(site)} />
    </>
  );
}
