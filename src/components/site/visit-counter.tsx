"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { CV_PATH } from "@/lib/cv";

const send = (body: object) => navigator.sendBeacon?.("/api/event", new Blob([JSON.stringify(body)], { type: "application/json" }));

/** Counts views, links followed and posts read to the end. No cookies, nothing stored in the browser. See /privacy. */
export function VisitCounter() {
  const path = usePathname();
  const last = useRef<string>(null);

  useEffect(() => {
    if (last.current === path) return;
    // Moving around inside the site is not a new arrival
    send({ type: "PAGEVIEW", path, referrer: last.current === null ? document.referrer : undefined });
    last.current = path;
  }, [path]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || !link.protocol.startsWith("http")) return;
      if (link.origin === location.origin) {
        if (link.pathname.startsWith(CV_PATH)) send({ type: "CV_DOWNLOAD", path, label: "Your CV" });
        return;
      }
      send({
        type: link.hostname === "github.com" ? "REPO_CLICK" : "OUTBOUND_CLICK",
        path,
        label: (link.hostname + link.pathname).replace(/^www\.|\/$/g, "").slice(0, 200),
      });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [path]);

  useEffect(() => {
    const end = /^(\/de)?\/blog\//.test(path) && document.querySelector("article + *");
    if (!end) return;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      send({ type: "POST_READ", path, value: 100 });
      seen.disconnect();
    });
    seen.observe(end);
    return () => seen.disconnect();
  }, [path]);

  return null;
}
