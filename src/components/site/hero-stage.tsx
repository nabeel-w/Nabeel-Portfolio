"use client";

import { type ReactNode, useEffect, useRef } from "react";

/** Loads the three.js scene once the page is idle. Without it, the hero is still a complete static layout. */
export function HeroStage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const hero = ref.current;
    const image = hero?.querySelector<HTMLImageElement>("img.hero-figure");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const ready = () => document.dispatchEvent(new Event("hero-ready"));
    if (!hero || !image || saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return void ready();

    const controller = new AbortController();
    const start = async () => {
      try {
        const { startHeroScene } = await import("./hero-scene");
        if (controller.signal.aborted) return;
        await startHeroScene({
          hero,
          image,
          depthUrl: "/art/hero-depth.webp",
          fontFamily: getComputedStyle(document.body).fontFamily,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) hero.dataset.scene = "ready";
      } catch (error) {
        console.warn("Hero scene unavailable, keeping the still image.", error);
      }
      // The splash screen waits for this, whether or not the scene worked
      ready();
    };
    const idle = "requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 2000 }) : setTimeout(start, 300);
    return () => {
      controller.abort();
      if ("cancelIdleCallback" in window) cancelIdleCallback(idle as number);
      else clearTimeout(idle);
      delete hero.dataset.scene;
    };
  }, []);

  return (
    <section ref={ref} className="relative isolate overflow-hidden" aria-labelledby="hero-title">
      {children}
    </section>
  );
}
