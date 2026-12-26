import { BrandIcon, brandOf } from "@/components/brand/brand-icon";
import { cn } from "@/lib/utils";

export function ProfileLink({ label, url, className }: { label: string; url: string; className?: string }) {
  const brand = brandOf(url);
  return (
    <span className="inline-flex items-center gap-2">
      {brand && <BrandIcon brand={brand} className="size-[1.125rem] shrink-0" />}
      <a className={cn("text-link", className)} href={url} rel="me noopener">
        {label}
      </a>
    </span>
  );
}
