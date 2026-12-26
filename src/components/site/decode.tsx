"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const LETTERS = "ABDEFGHKMNQRSWXYZ0123456789#/<>=+";
const STEP = 40;
const STEPS = 10;

const scramble = (text: string, solved: number) =>
  [...text].map((letter, i) => (i < solved || letter === " " ? letter : LETTERS[Math.floor(Math.random() * LETTERS.length)])).join("");

/**
 * Titles with the class `decode` spell themselves out once, when they first come into view.
 * The letters are drawn over the real text by CSS, so the page itself, and what a screen reader says, never changes.
 */
export function DecodeTitles() {
  const path = usePathname();

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const running = new Map<HTMLElement, ReturnType<typeof setInterval>>();
    const stop = (title: HTMLElement) => {
      clearInterval(running.get(title));
      running.delete(title);
      delete title.dataset.decode;
    };
    const start = (title: HTMLElement) => {
      const text = title.textContent ?? "";
      let step = 0;
      const next = () => {
        if (step === STEPS) return stop(title);
        title.dataset.decode = scramble(text, Math.floor((step / STEPS) * text.length));
        step += 1;
      };
      running.set(title, setInterval(next, STEP));
      next();
    };
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          seen.unobserve(target);
          start(target as HTMLElement);
        }
      },
      { threshold: 1 },
    );
    for (const title of document.querySelectorAll(".decode")) seen.observe(title);
    return () => {
      seen.disconnect();
      for (const title of [...running.keys()]) stop(title);
    };
  }, [path]);
  return null;
}
