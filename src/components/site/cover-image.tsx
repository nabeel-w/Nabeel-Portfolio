import Image from "next/image";
import type { Cover } from "@/features/content/queries";
import { cn } from "@/lib/utils";

export function CoverImage({ cover, sizes, className }: { cover: Cover; sizes: string; className?: string }) {
  const { src, width, height, alt, still } = cover;
  const style = cn("h-auto w-full", className);
  if (!still) return <Image src={src} alt={alt} width={width} height={height} quality={85} sizes={sizes} className={style} />;
  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
      {/* A plain img: next/image would drop the animation */}
      <img src={src} alt={alt} width={width} height={height} loading="lazy" className={style} />
    </picture>
  );
}
