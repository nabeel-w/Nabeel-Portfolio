"use client";

import { type ReactNode, useEffect, useRef } from "react";

/** Ignores the small wobbles of a finger or a trackpad. */
const WOBBLE = 6;

/** Brings the header back when someone scrolls up. Without JavaScript it is simply the top of the page. */
export function HeaderBar({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = ref.current;
    const place = bar?.parentElement;
    if (!bar || !place) return;
    let last = window.scrollY;
    const onScroll = () => {
      // Rubber-banding at either end of the page is not scrolling
      const y = Math.min(Math.max(window.scrollY, 0), document.documentElement.scrollHeight - window.innerHeight);
      const now = bar.dataset.bar;
      if (y <= 0) delete bar.dataset.bar;
      else if (!now) {
        if (y > place.offsetTop + place.offsetHeight) bar.dataset.bar = "away";
      } else if (Math.abs(y - last) < WOBBLE) return;
      else if (y < last) bar.dataset.bar = "shown";
      else if (now === "shown") bar.dataset.bar = "leaving";
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div ref={ref} className="header-bar">
      {children}
    </div>
  );
}
