/**
 * @file manifest.ts
 * @input PWA metadata settings and icon assets
 * @output Web app manifest payload for Next.js metadata route
 * @pos App / Nextjs Route
 * @invariant Manifest values stay aligned with brand metadata
 */
import type { MetadataRoute } from "next";

const APP_NAME = "Create T3 Turbo";
const APP_SHORT_NAME = "T3 Turbo";
const APP_DESCRIPTION =
  "Simple monorepo with shared backend for web & mobile apps.";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_SHORT_NAME,
    description: APP_DESCRIPTION,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0b0d12",
    theme_color: "#0b0d12",
    icons: [
      {
        src: "/t3-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/t3-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
