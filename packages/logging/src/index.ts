/**
 * @file index.ts
 * @input LoggerFactory, Focus Protocol facade
 * @output Logging package public exports
 * @pos Utility / Logging Facade
 * @invariant Exported APIs remain stable for consumers.
 */
import type { Logger } from "pino";

import LoggerFactory from "./LoggerFactory";

export type { Logger };
export { LoggerFactory };
export * from "./focusProtocol";
