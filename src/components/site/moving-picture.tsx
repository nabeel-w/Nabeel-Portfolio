"use client";

import { Pause, Play } from "lucide-react";
import { type CSSProperties, useState, useSyncExternalStore } from "react";
import { useUi } from "@/i18n/provider";

const query = "(prefers-reduced-motion: reduce)";
const subscribe = (changed: () => void) => {
  const media = matchMedia(query);
  media.addEventListener("change", changed);
  return () => media.removeEventListener("change", changed);
};

type Props = {
  src: string;
  still: string;
  alt: string;
  width: number;
  height: number;
  style?: CSSProperties;
  className?: string;
  loading?: "eager";
};

/** An animated WebP anyone can stop. It starts as a still for people who prefer reduced motion, who can still press play. */
export function MovingPicture({ src, still, alt, style, loading, ...rest }: Props) {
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
        <img src={choice === false ? still : src} alt={alt} loading={loading ?? "lazy"} {...rest} />
      </picture>
      <button
        type="button"
        onClick={() => setChoice(!playing)}
        className="group/play absolute right-0 bottom-0 z-10 grid size-11 cursor-pointer place-items-center text-paper"
      >
        <span className="grid size-7 place-items-center rounded-md bg-ink/75 group-hover/play:bg-ink">
          {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
        </span>
        <span className="sr-only">
          {playing ? picture.pause : picture.play}: {alt}
        </span>
      </button>
    </div>
  );
}
