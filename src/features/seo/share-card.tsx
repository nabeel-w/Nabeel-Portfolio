import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Read once, outside the request, so the cards can be prerendered
const font = await readFile(join(process.cwd(), "assets/og/special-elite.ttf"));
const hero = `data:image/png;base64,${await readFile(join(process.cwd(), "assets/og/hero.png"), "base64")}`;

export const titleSize = (title: string) => (title.length > 48 ? 60 : title.length > 30 ? 72 : 88);

/** The 1200x630 picture shown when a page is shared. */
export function shareCard({ title, note }: { title: string; note: string }) {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#050a07", color: "#eef2ea", fontFamily: "Special Elite" }}>
      <div
        style={{
          width: 800,
          height: "100%",
          padding: "64px 0 56px 72px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 34 }}>
          <svg width="68" height="68" viewBox="0 0 64 64" style={{ marginRight: 20 }}>
            <path
              fill="#4dff88"
              d="M13 25a19 19 0 1 0 38 0a19 19 0 1 0-38 0M6 42a7 7 0 1 0 14 0a7 7 0 1 0-14 0M1 31a8 8 0 1 0 16 0a8 8 0 1 0-16 0M4 19a9 9 0 1 0 18 0a9 9 0 1 0-18 0M15 11a9 9 0 1 0 18 0a9 9 0 1 0-18 0M28.500 10a9.500 9.500 0 1 0 19 0a9.500 9.500 0 1 0-19 0M41 18a9 9 0 1 0 18 0a9 9 0 1 0-18 0M47 31a8 8 0 1 0 16 0a8 8 0 1 0-16 0M44 42a7 7 0 1 0 14 0a7 7 0 1 0-14 0"
            />
            <path fill="#050a07" d="M18 34h28v10c0 9-6 15-14 15s-14-6-14-15z" />
            <path fill="none" stroke="#4dff88" strokeWidth="5" strokeLinecap="round" d="M20.500 46c1 16 22 16 23 0" />
            <rect x="11" y="30" width="42" height="11" rx="1.5" fill="#eef2ea" stroke="#050a07" strokeWidth="2.5" />
          </svg>
          Nabeel Wasif
        </div>
        <div style={{ display: "flex", fontSize: titleSize(title), lineHeight: 1.1 }}>{title}</div>
        <div style={{ display: "flex", fontSize: 32, color: "#4dff88" }}>{note}</div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={hero} width={316} height={640} style={{ position: "absolute", right: 62, top: 26 }} />
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [{ name: "Special Elite", data: font, weight: 400 }],
      // The default is "immutable" for a year, which would pin an old title after an edit
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
    },
  );
}
