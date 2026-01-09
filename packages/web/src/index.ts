/**
 * @file index.ts
 * @input class-variance-authority, tailwind-merge, storage adapters
 * @output cn utility and storage adapter exports
 * @pos Utility / Web
 * @invariant Exports remain SSR-safe at module load
 */
import type { CxOptions } from "class-variance-authority";
import { cx } from "class-variance-authority";
import { twMerge } from "tailwind-merge";

function cn(...inputs: CxOptions) {
  return twMerge(cx(inputs));
}

export { cn };
export * from "./storage/index";
