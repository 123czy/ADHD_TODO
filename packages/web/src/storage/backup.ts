/**
 * @file backup.ts
 * @input Local storage adapter values, Focus Protocol schemas
 * @output Backup export/import helpers with schema validation
 * @pos Utility / Web Storage
 * @invariant Backup import writes only schema-valid payloads
 */
import { z } from "zod";

import {
  FocusChainSchema,
  FocusStatsSchema,
  PolicyNodeSchema,
  UserConfigSchema,
} from "@acme/validators";

import {
  getFocusChain,
  getFocusStats,
  getPolicyNodes,
  getUserConfig,
  setFocusChain,
  setFocusStats,
  setPolicyNodes,
  setUserConfig,
} from "./local-storage";

const BACKUP_VERSION = 1;

const BackupPayloadSchema = z.object({
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.string().datetime(),
  data: z.object({
    focusChain: FocusChainSchema,
    focusStats: FocusStatsSchema,
    policyNodes: PolicyNodeSchema.array(),
    userConfig: UserConfigSchema,
  }),
});

type BackupPayload = z.infer<typeof BackupPayloadSchema>;

type BackupImportResult =
  | { success: true; payload: BackupPayload }
  | { success: false; error: "invalid_json" | "invalid_payload" };

const createBackupPayload = (): BackupPayload => {
  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      focusChain: getFocusChain(),
      focusStats: getFocusStats(),
      policyNodes: getPolicyNodes(),
      userConfig: getUserConfig(),
    },
  };
};

const exportBackup = (): string => {
  return JSON.stringify(createBackupPayload());
};

const importBackup = (input: string | unknown): BackupImportResult => {
  let parsedInput: unknown = input;
  if (typeof input === "string") {
    try {
      parsedInput = JSON.parse(input) as unknown;
    } catch {
      return { success: false, error: "invalid_json" };
    }
  }

  const parsed = BackupPayloadSchema.safeParse(parsedInput);
  if (!parsed.success) {
    return { success: false, error: "invalid_payload" };
  }

  setFocusChain(parsed.data.data.focusChain);
  setFocusStats(parsed.data.data.focusStats);
  setPolicyNodes(parsed.data.data.policyNodes);
  setUserConfig(parsed.data.data.userConfig);

  return { success: true, payload: parsed.data };
};

export { exportBackup, importBackup };
export type { BackupImportResult, BackupPayload };
