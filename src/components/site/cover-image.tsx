import Image from "next/image";
import type { Cover } from "@/features/content/queries";
import { cn } from "@/lib/utils";
import { MovingPicture } from "./moving-picture";

export function CoverImage({ cover, sizes, className }: { cover: Cover; sizes: string; className?: string }) {
  const { src, width, height, alt, still, blur } = cover;
  const style = cn("h-auto w-full", className);
  if (still) return <MovingPicture src={src} still={still} alt={alt} width={width} height={height} className={style} />;
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      quality={85}
      sizes={sizes}
      className={style}
      {...(blur && { placeholder: "blur", blurDataURL: blur })}
    />
  );
}
