/**
 * @file index.ts
 * @input Focus Protocol LocalStorage adapter, backup helpers, i18n exports
 * @output Web storage/backup/i18n exports
 * @pos Utility / Web Storage
 * @invariant Storage access remains SSR-safe; client hooks stay opt-in
 */
export * from "./local-storage";
export * from "./backup";
export * from "../i18n";
