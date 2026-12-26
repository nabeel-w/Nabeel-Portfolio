"use client";

import { ImageIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type Brand, BrandIcon } from "@/components/brand/brand-icon";
import { type Locale, localPath } from "@/i18n/locale";
import { cn } from "@/lib/utils";

export type Shared = {
  title: string;
  /** The words on the picture, when they differ */
  headline?: string;
  /** The title in search results, when it differs */
  searchTitle?: string;
  text: string;
  /** The green line at the bottom of the picture */
  note: string;
  /** The English address */
  path: string;
};
type Read = (field: (name: string) => string, locale: Locale) => Shared;

const apps = ["picture", "whatsapp", "imessage", "linkedin", "x", "google"] as const;
type App = (typeof apps)[number];
const names: Record<App, string> = {
  picture: "Picture",
  whatsapp: "WhatsApp",
  imessage: "iMessage",
  linkedin: "LinkedIn",
  x: "X",
  google: "Google",
};

const cut = (text: string, length: number) => (text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text);

/** What a link to this page looks like in other apps, following the form around it as it is typed. */
export function SharePreview({ read, german }: { read: Read; german: string }) {
  const section = useRef<HTMLElement>(null);
  const reader = useRef(read);
  const [app, setApp] = useState<App>("picture");
  const [dark, setDark] = useState(true);
  const [locale, setLocale] = useState<Locale>("en");
  const [shared, setShared] = useState<(Shared & { host: string; path: string; hasGerman: boolean }) | null>(null);

  useEffect(() => {
    const form = section.current?.closest("form");
    if (!form) return;
    let timer = 0;
    const update = (wait: number) => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const data = new FormData(form);
        const field = (name: string) => String(data.get(name) ?? "").trim();
        const next = reader.current(field, locale);
        setShared({ ...next, path: localPath(locale, next.path), host: location.host, hasGerman: Boolean(field(german)) });
      }, wait);
    };
    const typed = () => update(500);
    update(0);
    form.addEventListener("input", typed);
    return () => {
      clearTimeout(timer);
      form.removeEventListener("input", typed);
    };
  }, [locale, german]);

  const toggle = "flex min-h-11 items-center gap-2 rounded-md border border-transparent px-3 hover:bg-accent";
  return (
    <section ref={section} aria-labelledby="share-preview" className="grid gap-4 border-t pt-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="share-preview" className="text-xl">
          When someone shares it
        </h2>
        <div className="flex gap-1">
          {(shared?.hasGerman || locale === "de") && (
            <button type="button" className={toggle} onClick={() => setLocale(locale === "en" ? "de" : "en")}>
              {locale === "en" ? "Show German" : "Show English"}
            </button>
          )}
          {app !== "picture" && app !== "google" && (
            <button type="button" className={toggle} onClick={() => setDark(!dark)}>
              {dark ? "Light mode" : "Dark mode"}
            </button>
          )}
        </div>
      </div>
      <div role="group" aria-label="Show it in" className="-mx-1 flex flex-wrap gap-1">
        {apps.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={app === name}
            onClick={() => setApp(name)}
            className={cn(toggle, app === name && "border-border bg-accent font-bold")}
          >
            {name === "picture" ? (
              <ImageIcon aria-hidden="true" className="size-[1.125rem]" />
            ) : (
              <BrandIcon brand={name satisfies Brand} className="size-[1.125rem]" />
            )}
            {names[name]}
          </button>
        ))}
      </div>
      {shared &&
        (shared.title ? <Frame app={app} dark={dark} {...shared} /> : <p className="text-muted-foreground">Write a title first.</p>)}
      <p className="text-[0.9375rem] text-muted-foreground">
        {shared?.title && !shared.text ? "There is no summary yet, so most apps show the title alone. " : ""}
        Close to how each app does it today. Apps keep an old preview for a while after you change something.
      </p>
    </section>
  );
}

/** These are other companies' screens, so they use those companies' colours instead of the site's. */
function Frame({
  app,
  dark,
  title,
  headline = title,
  searchTitle,
  text,
  note,
  host,
  path,
}: Shared & { app: App; dark: boolean; host: string }) {
  const picture = (
    // The browser keeps showing the last picture until the next one is ready
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/admin/card?${new URLSearchParams({ title: headline, note })}`}
      alt={`Share picture: ${headline}`}
      width={1200}
      height={630}
      className="block h-auto w-full bg-[#050a07]"
    />
  );
  const screen = (background: string, children: ReactNode) => (
    <div className="rounded-md border p-4 font-[system-ui,sans-serif] sm:p-6" style={{ background, color: dark ? "#f1f1f1" : "#111" }}>
      {children}
    </div>
  );

  switch (app) {
    case "picture":
      return <div className="max-w-[36rem] overflow-hidden rounded-md border">{picture}</div>;
    case "whatsapp":
      return screen(
        dark ? "#0b141a" : "#efeae2",
        <div className="ml-auto max-w-[21rem] rounded-lg rounded-tr-none p-1" style={{ background: dark ? "#005c4b" : "#d9fdd3" }}>
          <div className="overflow-hidden rounded-md" style={{ background: dark ? "#025144" : "#d1f4cc" }}>
            {picture}
            <div className="px-2.5 py-2 text-[0.8125rem] leading-snug">
              <p className="line-clamp-2 font-semibold">{title}</p>
              {text && <p className="mt-0.5 line-clamp-2 opacity-75">{text}</p>}
              <p className="mt-0.5 opacity-75">{host}</p>
            </div>
          </div>
          <p className="px-2 pt-1.5 pb-1 text-sm break-all" style={{ color: dark ? "#53bdeb" : "#027eb5" }}>
            {`https://${host}${path}`}
          </p>
        </div>,
      );
    case "imessage":
      return screen(
        dark ? "#000" : "#fff",
        <div className="ml-auto max-w-[19rem] overflow-hidden rounded-[1.25rem]" style={{ background: dark ? "#26252a" : "#e9e9eb" }}>
          {picture}
          <div className="px-3.5 py-2 text-[0.8125rem] leading-snug">
            <p className="line-clamp-2 font-semibold">{title}</p>
            <p className="opacity-70">{host}</p>
          </div>
        </div>,
      );
    case "linkedin":
      return screen(
        dark ? "#000" : "#f4f2ee",
        <div
          className="mx-auto max-w-[32rem] overflow-hidden rounded-lg border"
          style={{ background: dark ? "#1b1f23" : "#fff", borderColor: dark ? "#38434f" : "#dfdeda" }}
        >
          {picture}
          <div className="px-3 py-2.5">
            <p className="line-clamp-2 text-sm font-semibold">{title}</p>
            <p className="mt-0.5 text-xs opacity-70">{host}</p>
          </div>
        </div>,
      );
    case "x":
      return screen(
        dark ? "#000" : "#fff",
        <div className="mx-auto max-w-[32rem]">
          <div className="relative overflow-hidden rounded-2xl border" style={{ borderColor: dark ? "#2f3336" : "#cfd9de" }}>
            {picture}
            <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded bg-black/75 px-1.5 text-[0.8125rem] text-white">
              {title}
            </span>
          </div>
          <p className="mt-1 text-[0.8125rem]" style={{ color: dark ? "#8b9096" : "#536471" }}>
            From {host}
          </p>
        </div>,
      );
    case "google":
      return (
        <div className="rounded-md border bg-white p-4 font-[arial,sans-serif] text-[#4d5156] sm:p-6">
          <p className="text-sm break-all">{[host, ...path.split("/").filter(Boolean)].join(" › ")}</p>
          <p className="mt-1 text-xl leading-snug text-[#1a0dab]">{cut(searchTitle ?? `${title} | Nabeel Wasif`, 60)}</p>
          {text && <p className="mt-1 text-sm leading-relaxed">{cut(text, 158)}</p>}
        </div>
      );
  }
}
