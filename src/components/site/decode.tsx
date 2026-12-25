"use client";

import { useEffect } from "react";

const LETTERS = "ABDEFGHKMNQRSWXYZ0123456789#/<>=+";
const STEP = 40;
const STEPS = 10;

const scramble = (text: string, solved: number) =>
  [...text].map((letter, i) => (i < solved || letter === " " ? letter : LETTERS[Math.floor(Math.random() * LETTERS.length)])).join("");

/**
 * Titles with the class `decode` spell themselves out when pointed at or reached with the keyboard.
 * The letters are drawn over the real text by CSS, so the page itself, and what a screen reader says, never changes.
 */
export function DecodeTitles() {
  useEffect(() => {
    const running = new Map<HTMLElement, ReturnType<typeof setInterval>>();
    const stop = (title: HTMLElement) => {
      clearInterval(running.get(title));
      running.delete(title);
      delete title.dataset.decode;
    };
    const start = (event: Event) => {
      const title = (event.target as Element | null)?.closest?.<HTMLElement>(".decode");
      if (!title || running.has(title) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (event.type === "focusin" ? !title.matches(":focus-visible") : (event as PointerEvent).pointerType !== "mouse") return;
      // Moving from one word to the next inside a title is not a new visit
      if (title.contains((event as PointerEvent).relatedTarget as Node | null)) return;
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
    document.addEventListener("pointerover", start);
    document.addEventListener("focusin", start);
    return () => {
      document.removeEventListener("pointerover", start);
      document.removeEventListener("focusin", start);
      for (const title of [...running.keys()]) stop(title);
    };
  }, []);
  return null;
}
