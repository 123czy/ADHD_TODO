/**
 * @file local-storage.ts
 * @input LocalStorage access, validator helpers for Focus Protocol data, legacy key migration
 * @output Focus Protocol LocalStorage adapter functions
 * @pos Utility / Web Storage
 * @invariant Never touch window/localStorage during module evaluation
 */
import type {
  FocusChain,
  FocusStats,
  PolicyNode,
  UserConfig,
} from "@acme/validators";
import {
  createFocusChain,
  createFocusStats,
  createPolicyNode,
  createUserConfig,
} from "@acme/validators";

const STORAGE_VERSION = 1;

const STORAGE_KEYS = {
  focusChain: "focus-protocol:focus-chain",
  focusStats: "focus-protocol:focus-stats",
  policyNodes: "focus-protocol:policy-nodes",
  userConfig: "focus-protocol:user-config",
} as const;

const LEGACY_STORAGE_KEYS = {
  focusChain: "focus_protocol:focus_chain",
  focusStats: "focus_protocol:focus_stats",
  policyNodes: "focus_protocol:policy_nodes",
  userConfig: "focus_protocol:user_config",
} as const;

type StorageEnvelope<T> = {
  version: number;
  data: T;
};

type Decoder<T> = (input: unknown) => T;

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return (
    typeof value === "object" && value !== null && !Array.isArray(value)
  );
};

const getStorage = (): Storage | null => {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const safeParseJson = (raw: string): unknown | null => {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
};

const safeGetItem = (storage: Storage, key: string): string | null => {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};

const isEnvelope = (value: unknown): value is StorageEnvelope<unknown> => {
  if (!isRecord(value)) {
    return false;
  }
  return typeof value.version === "number" && "data" in value;
};

const decodeStoredValue = <T>(
  parsed: unknown,
  decode: Decoder<T>,
): { value: T; shouldPersist: boolean } => {
  if (isEnvelope(parsed)) {
    if (parsed.version > STORAGE_VERSION) {
      throw new Error("unsupported_version");
    }
    const value = decode(parsed.data);
    return { value, shouldPersist: parsed.version < STORAGE_VERSION };
  }
  const value = decode(parsed);
  return { value, shouldPersist: true };
};

const writeValue = <T>(key: string, value: T): void => {
  const storage = getStorage();
  if (!storage) {
    return;
  }
  try {
    const payload: StorageEnvelope<T> = {
      version: STORAGE_VERSION,
      data: value,
    };
    storage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore write failures (quota or privacy mode).
  }
};

const readValue = <T>(
  key: string,
  decode: Decoder<T>,
  defaultValue: () => T,
  legacyKey?: string,
): T => {
  const storage = getStorage();
  if (!storage) {
    return defaultValue();
  }
  const raw = safeGetItem(storage, key);
  const legacyRaw =
    raw === null && legacyKey ? safeGetItem(storage, legacyKey) : null;
  const selectedRaw = raw ?? legacyRaw;
  if (selectedRaw === null) {
    return defaultValue();
  }
  const parsed = safeParseJson(selectedRaw);
  if (parsed === null) {
    return defaultValue();
  }
  try {
    const { value, shouldPersist } = decodeStoredValue(parsed, decode);
    if (shouldPersist || legacyRaw !== null) {
      writeValue(key, value);
    }
    return value;
  } catch {
    return defaultValue();
  }
};

const removeValue = (key: string): void => {
  const storage = getStorage();
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(key);
  } catch {
    // Ignore remove failures.
  }
};

const normalizeFocusChain = (input: unknown): FocusChain => {
  if (!isRecord(input)) {
    throw new Error("focus_chain_invalid");
  }
  return createFocusChain(input as Partial<FocusChain>);
};

const normalizeFocusStats = (input: unknown): FocusStats => {
  if (!isRecord(input)) {
    throw new Error("focus_stats_invalid");
  }
  return createFocusStats(input as Partial<FocusStats>);
};

const normalizeUserConfig = (input: unknown): UserConfig => {
  if (!isRecord(input)) {
    throw new Error("user_config_invalid");
  }
  return createUserConfig(input as Partial<UserConfig>);
};

const normalizePolicyNodes = (input: unknown): PolicyNode[] => {
  if (!Array.isArray(input)) {
    throw new Error("policy_nodes_invalid");
  }
  return input.map((item) => {
    if (!isRecord(item)) {
      throw new Error("policy_node_invalid");
    }
    return createPolicyNode(item as Partial<PolicyNode>);
  });
};

export const getFocusChain = (): FocusChain => {
  return readValue(
    STORAGE_KEYS.focusChain,
    normalizeFocusChain,
    () => createFocusChain(),
    LEGACY_STORAGE_KEYS.focusChain,
  );
};

export const setFocusChain = (value: Partial<FocusChain>): FocusChain => {
  const normalized = createFocusChain(value);
  writeValue(STORAGE_KEYS.focusChain, normalized);
  return normalized;
};

export const clearFocusChain = (): void => {
  removeValue(STORAGE_KEYS.focusChain);
};

export const getFocusStats = (): FocusStats => {
  return readValue(
    STORAGE_KEYS.focusStats,
    normalizeFocusStats,
    () => createFocusStats(),
    LEGACY_STORAGE_KEYS.focusStats,
  );
};

export const setFocusStats = (value: Partial<FocusStats>): FocusStats => {
  const normalized = createFocusStats(value);
  writeValue(STORAGE_KEYS.focusStats, normalized);
  return normalized;
};

export const clearFocusStats = (): void => {
  removeValue(STORAGE_KEYS.focusStats);
};

export const getPolicyNodes = (): PolicyNode[] => {
  return readValue(
    STORAGE_KEYS.policyNodes,
    normalizePolicyNodes,
    () => [],
    LEGACY_STORAGE_KEYS.policyNodes,
  );
};

export const setPolicyNodes = (
  value: Array<Partial<PolicyNode>>,
): PolicyNode[] => {
  const normalized = normalizePolicyNodes(value);
  writeValue(STORAGE_KEYS.policyNodes, normalized);
  return normalized;
};

export const clearPolicyNodes = (): void => {
  removeValue(STORAGE_KEYS.policyNodes);
};

export const getUserConfig = (): UserConfig => {
  return readValue(
    STORAGE_KEYS.userConfig,
    normalizeUserConfig,
    () => createUserConfig(),
    LEGACY_STORAGE_KEYS.userConfig,
  );
};

export const setUserConfig = (value: Partial<UserConfig>): UserConfig => {
  const normalized = createUserConfig(value);
  writeValue(STORAGE_KEYS.userConfig, normalized);
  return normalized;
};

export const clearUserConfig = (): void => {
  removeValue(STORAGE_KEYS.userConfig);
};
