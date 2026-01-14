/**
 * @file next.config.js
 * @input Environment config, PWA headers, app-local React resolution, Next.js build options
 * @output Next.js configuration with PWA-ready defaults and stable React wiring
 * @pos App / Nextjs Config
 * @invariant Build config stays deterministic across environments
 */

// Importing env files here to validate on build
import path from "node:path";
import { fileURLToPath } from "node:url";

import "./src/env.js";

const configDir = path.dirname(fileURLToPath(import.meta.url));
const appNodeModules = path.join(configDir, "node_modules");
const reactDir = path.join(appNodeModules, "react");
const reactDomDir = path.join(appNodeModules, "react-dom");

const pwaConfig = {
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
};

/** @type {import("next").NextConfig} */
const config = {
  reactStrictMode: true,

  /** Enables hot reloading for local packages without a build step */
  transpilePackages: [
    "@acme/api",
    "@acme/web",
    "@acme/validators",
  ],

  /** We already do linting and typechecking as separate tasks in CI */
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  webpack: (webpackConfig) => {
    // Ensure a single React instance for Next.js prerendering.
    webpackConfig.resolve = webpackConfig.resolve ?? {};
    webpackConfig.resolve.alias = {
      ...(webpackConfig.resolve.alias ?? {}),
      "react$": path.join(reactDir, "index.js"),
      "react/jsx-runtime$": path.join(reactDir, "jsx-runtime.js"),
      "react/jsx-dev-runtime$": path.join(reactDir, "jsx-dev-runtime.js"),
      "react-dom$": path.join(reactDomDir, "index.js"),
      "react-dom/client$": path.join(reactDomDir, "client.js"),
      "react-dom/server$": path.join(reactDomDir, "server.js"),
      "react-dom/server.edge$": path.join(reactDomDir, "server.edge.js"),
      "react-dom/server.browser$": path.join(
        reactDomDir,
        "server.browser.js",
      ),
    };
    return webpackConfig;
  },
};

const withPwaHeaders = (nextConfig) => {
  return {
    ...nextConfig,
    headers: async () => {
      const existing =
        typeof nextConfig.headers === "function"
          ? await nextConfig.headers()
          : [];
      if (pwaConfig.disable) {
        return existing;
      }
      return [
        ...existing,
        {
          source: "/sw.js",
          headers: [
            {
              key: "Cache-Control",
              value: "public, max-age=0, must-revalidate",
            },
            { key: "Service-Worker-Allowed", value: "/" },
          ],
        },
        {
          source: "/manifest.webmanifest",
          headers: [
            {
              key: "Content-Type",
              value: "application/manifest+json",
            },
          ],
        },
      ];
    },
  };
};

export default withPwaHeaders(config);
