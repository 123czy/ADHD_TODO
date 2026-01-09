/**
 * @file vitest.config.ts
 * @input Vite/Vitest config, React plugin
 * @output Vitest configuration for Next.js app
 * @pos App / Testing
 * @invariant Tests run in jsdom with RTL setup
 */
import path from "path";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    clearMocks: true,
    server: {
      deps: {
        inline: [
          "@acme/web",
          "@acme/validators",
          "@acme/logging",
          "@testing-library/react",
        ],
      },
    },
  },
  resolve: {
    alias: [
      {
        find: /^react$/,
        replacement: path.resolve(__dirname, "./node_modules/react"),
      },
      {
        find: /^react-dom$/,
        replacement: path.resolve(__dirname, "./node_modules/react-dom"),
      },
      {
        find: /^react\/jsx-runtime$/,
        replacement: path.resolve(
          __dirname,
          "./node_modules/react/jsx-runtime",
        ),
      },
      {
        find: /^react-dom\/client$/,
        replacement: path.resolve(__dirname, "./node_modules/react-dom/client"),
      },
      {
        find: "~",
        replacement: path.resolve(__dirname, "./src"),
      },
    ],
    dedupe: ["react", "react-dom"],
  },
  optimizeDeps: {
    include: ["react", "react-dom", "@testing-library/react"],
    force: true,
  },
});
