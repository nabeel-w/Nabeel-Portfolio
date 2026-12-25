import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nabeel Wasif",
    short_name: "Nabeel",
    start_url: "/",
    display: "minimal-ui",
    background_color: "#050a07",
    theme_color: "#050a07",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
