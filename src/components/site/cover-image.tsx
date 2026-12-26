import Image from "next/image";
import type { Cover } from "@/features/content/queries";
import { cn } from "@/lib/utils";
import { MovingPicture } from "./moving-picture";

type Props = {
  cover: Cover;
  sizes: string;
  className?: string;
  /** For the picture at the top of a page: it loads straight away instead of when it scrolls near */
  first?: boolean;
};

export function CoverImage({ cover, sizes, className, first }: Props) {
  const { src, width, height, alt, still, blur } = cover;
  const style = cn("h-auto w-full", className);
  if (still)
    return (
      <MovingPicture
        src={src}
        still={still}
        alt={alt}
        width={width}
        height={height}
        className={style}
        loading={first ? "eager" : undefined}
      />
    );
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      quality={85}
      sizes={sizes}
      className={style}
      {...(first && { preload: true, fetchPriority: "high" })}
      {...(blur && { placeholder: "blur", blurDataURL: blur })}
    />
  );
}
