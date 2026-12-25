"use client";

import { useEffect, useRef, useState } from "react";

/** Each line is a real step: the lettering, the character's picture, then the 3D scene. */
const LINES = ["Threading the typewriter", "Combing the curls", "Making it rain", "Ready"];
const BEAT = 380;
const LONGEST = 3000;

/**
 * Runs while the page is still being read, so the first thing anyone sees is either the splash or the page, never both.
 * Skipped after the first time in a tab, for links to a section, and for people who prefer reduced motion or save data.
 */
const decide = `try{var s=document.getElementById("splash");if(!sessionStorage.getItem("splash")&&!location.hash&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!(navigator.connection&&navigator.connection.saveData)&&!/bot|crawl|spider/i.test(navigator.userAgent)){sessionStorage.setItem("splash","1");s.hidden=false}}catch(e){}`;

export function Splash() {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const splash = ref.current;
    if (!splash || splash.hidden) return;
    const controller = new AbortController();
    const { signal } = controller;
    let loaded = 0;
    let beat = 0;
    let hide: ReturnType<typeof setTimeout> | undefined;

    const finish = () => {
      controller.abort();
      splash.dataset.leaving = "";
      document.dispatchEvent(new Event("splash-done"));
      hide = setTimeout(() => (splash.hidden = true), 700);
    };
    const step = () => void loaded++;
    document.fonts.ready.then(step, step);
    const figure = document.querySelector<HTMLImageElement>("img.hero-figure");
    if (figure) figure.decode().then(step, step);
    else step();
    document.addEventListener("hero-ready", step, { signal, once: true });

    // One line at a time, so a fast connection still gets a moment of running instead of a flicker
    const ticker = setInterval(() => {
      if (beat === LINES.length - 1) finish();
      else if (beat < loaded) setShown(++beat);
    }, BEAT);
    const limit = setTimeout(finish, LONGEST);
    signal.addEventListener("abort", () => {
      clearInterval(ticker);
      clearTimeout(limit);
    });
    for (const event of ["keydown", "pointerdown", "wheel", "touchmove"])
      document.addEventListener(event, finish, { signal, passive: true });
    return () => {
      controller.abort();
      clearTimeout(hide);
    };
  }, []);

  return (
    <>
      <div ref={ref} id="splash" hidden suppressHydrationWarning aria-hidden="true" className="splash room">
        <div className="splash-runner" />
        <div className="splash-floor" />
        <p className="mt-10 font-display text-2xl">Loading stage 1</p>
        <div className="splash-bar" style={{ "--done": shown / (LINES.length - 1) } as React.CSSProperties} />
        <p className="mt-4 text-muted-foreground">{LINES[shown]}</p>
        <p className="absolute bottom-8 text-base text-muted-foreground">Press anything to skip</p>
      </div>
      <script dangerouslySetInnerHTML={{ __html: decide }} />
    </>
  );
}
