/**
 * @file vitest.config.ts
 * @input Vite/Vitest config, React plugin, dependency inlining rules
 * @output Vitest configuration for Next.js app
 * @pos App / Testing
 * @invariant Tests run in jsdom with a single React instance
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
          "@testing-library/user-event",
          /^react$/,
          /^react-dom$/,
          /^react-dom\/client$/,
          /^react-dom\/test-utils$/,
          /^react\/jsx-runtime$/,
          /^react\/jsx-dev-runtime$/,
        ],
      },
    },
    deps: {
      optimizer: {
        web: {
          include: [
            "react",
            "react-dom",
            "react-dom/client",
            "react-dom/test-utils",
            "react/jsx-runtime",
            "react/jsx-dev-runtime",
            "@testing-library/react",
            "@testing-library/user-event",
          ],
        },
      },
    },
  },
  resolve: {
    alias: [
      // Align test runtime to a single React instance to avoid hook call errors.
      {
        find: /^react$/,
        replacement: path.resolve(__dirname, "../../node_modules/react"),
      },
      {
        find: /^react-dom$/,
        replacement: path.resolve(__dirname, "../../node_modules/react-dom"),
      },
      {
        find: /^react\/jsx-runtime$/,
        replacement: path.resolve(
          __dirname,
          "../../node_modules/react/jsx-runtime",
        ),
      },
      {
        find: /^react-dom\/client$/,
        replacement: path.resolve(
          __dirname,
          "../../node_modules/react-dom/client",
        ),
      },
      {
        find: /^react-dom\/test-utils$/,
        replacement: path.resolve(
          __dirname,
          "../../node_modules/react-dom/test-utils",
        ),
      },
      {
        find: /^react\/jsx-dev-runtime$/,
        replacement: path.resolve(
          __dirname,
          "../../node_modules/react/jsx-dev-runtime",
        ),
      },
      {
        find: "~",
        replacement: path.resolve(__dirname, "./src"),
      },
    ],
    dedupe: ["react", "react-dom"],
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/test-utils",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@testing-library/react",
    ],
    force: true,
  },
});
