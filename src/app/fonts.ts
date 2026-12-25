import localFont from "next/font/local";

const elite = localFont({
  src: "./fonts/special-elite-latin.woff2",
  variable: "--font-elite",
  weight: "400",
  fallback: ["Courier New", "monospace"],
});

const courier = localFont({
  src: [
    { path: "./fonts/courier-prime-latin-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/courier-prime-latin-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/courier-prime-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-courier",
  fallback: ["Courier New", "monospace"],
});

/** Goes on the html element, in the layouts and on the last-resort error page. */
export const fontVariables = `${elite.variable} ${courier.variable}`;
