"use client";

import { type CSSProperties, useState, useSyncExternalStore } from "react";
import { useUi } from "@/i18n/provider";

const query = "(prefers-reduced-motion: reduce)";
const subscribe = (changed: () => void) => {
  const media = matchMedia(query);
  media.addEventListener("change", changed);
  return () => media.removeEventListener("change", changed);
};

type Props = { src: string; still: string; alt: string; width: number; height: number; style?: CSSProperties; className?: string };

/** An animated WebP anyone can stop. It starts as a still for people who prefer reduced motion, who can still press play. */
export function MovingPicture({ src, still, alt, style, ...rest }: Props) {
  const calm = useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => false,
  );
  const { picture } = useUi();
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !calm;
  return (
    <div className="relative w-full" style={style}>
      <picture>
        {/* Before anyone chooses, and before JavaScript arrives, the browser follows the system setting */}
        {choice === null && <source media={query} srcSet={still} />}
        {/* A plain img: next/image would drop the animation */}
        <img src={choice === false ? still : src} alt={alt} loading="lazy" {...rest} />
      </picture>
      <button
        type="button"
        onClick={() => setChoice(!playing)}
        className="absolute right-2 bottom-2 min-h-11 cursor-pointer rounded-md bg-ink px-4 text-base text-paper underline-offset-4 hover:underline"
      >
        {playing ? picture.pause : picture.play}
        <span className="sr-only">: {alt}</span>
      </button>
    </div>
  );
}
