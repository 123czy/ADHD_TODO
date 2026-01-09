/**
 * @file storage.ts
 * @input localStorage (when available), validators schemas/defaults
 * @output Focus Protocol storage adapter for FocusChain/PolicyNode/UserConfig
 * @pos Utility / Web Storage
 * @invariant Returned values always satisfy validator schemas
 */
import {
  FocusChain,
  FocusChainSchema,
  PolicyNode,
  PolicyNodeSchema,
  UserConfig,
  UserConfigSchema,
  createFocusChain,
  createUserConfig,
} from "@acme/validators";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type StorageEnvelope<T> = {
  version: number;
  value: T;
};

const STORAGE_VERSION = 1;

const STORAGE_KEYS = {
  focusChain: "focus-protocol:focus-chain",
  policyNodes: "focus-protocol:policy-nodes",
  userConfig: "focus-protocol:user-config",
} as const;

const createMemoryStorage = (): StorageLike => {
  const store = new Map<string, string>();

  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
};

const memoryStorage = createMemoryStorage();

const resolveStorage = (): StorageLike => {
  if (typeof window === "undefined") {
    return memoryStorage;
  }

  try {
    if (!("localStorage" in window)) {
      return memoryStorage;
    }

    return window.localStorage;
  } catch {
    return memoryStorage;
  }
};

const safeGetItem = (key: string): string | null => {
  const storage = resolveStorage();

  try {
    return storage.getItem(key);
  } catch {
    if (storage !== memoryStorage) {
      try {
        return memoryStorage.getItem(key);
      } catch {
        return null;
      }
    }

    return null;
  }
};

const safeSetItem = (key: string, value: string): void => {
  const storage = resolveStorage();

  try {
    storage.setItem(key, value);
  } catch {
    if (storage !== memoryStorage) {
      try {
        memoryStorage.setItem(key, value);
      } catch {
        return;
      }
    }
  }
};

const parseJson = (value: string | null): unknown => {
  if (!value) {
    return undefined;
  }

  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
};

const isEnvelope = (value: unknown): value is StorageEnvelope<unknown> => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (!("version" in value) || !("value" in value)) {
    return false;
  }

  const maybeVersion = (value as { version?: unknown }).version;
  return typeof maybeVersion === "number" && Number.isFinite(maybeVersion);
};

const policyNodesSchema = PolicyNodeSchema.array();
const policyNodesDefault = (): PolicyNode[] =>
  policyNodesSchema.default([]).parse(undefined);

const normalizeFocusChain = (value: unknown): FocusChain => {
  const parsed = FocusChainSchema.safeParse(value);
  return parsed.success ? parsed.data : createFocusChain();
};

const normalizePolicyNodes = (value: unknown): PolicyNode[] => {
  const parsed = policyNodesSchema.safeParse(value);
  return parsed.success ? parsed.data : policyNodesDefault();
};

const normalizeUserConfig = (value: unknown): UserConfig => {
  const parsed = UserConfigSchema.safeParse(value);
  return parsed.success ? parsed.data : createUserConfig();
};

const readStoredValue = <T>(
  key: string,
  normalize: (value: unknown) => T,
): T => {
  const raw = parseJson(safeGetItem(key));

  if (raw === undefined) {
    return normalize(undefined);
  }

  if (isEnvelope(raw)) {
    if (raw.version > STORAGE_VERSION) {
      return normalize(undefined);
    }

    return normalize(raw.value);
  }

  return normalize(raw);
};

const writeStoredValue = <T>(key: string, value: T): void => {
  const payload: StorageEnvelope<T> = {
    version: STORAGE_VERSION,
    value,
  };

  safeSetItem(key, JSON.stringify(payload));
};

export const getFocusChain = (): FocusChain =>
  readStoredValue(STORAGE_KEYS.focusChain, normalizeFocusChain);

export const setFocusChain = (value: FocusChain): void => {
  writeStoredValue(STORAGE_KEYS.focusChain, normalizeFocusChain(value));
};

export const getPolicyNodes = (): PolicyNode[] =>
  readStoredValue(STORAGE_KEYS.policyNodes, normalizePolicyNodes);

export const setPolicyNodes = (value: PolicyNode[]): void => {
  writeStoredValue(STORAGE_KEYS.policyNodes, normalizePolicyNodes(value));
};

export const getUserConfig = (): UserConfig =>
  readStoredValue(STORAGE_KEYS.userConfig, normalizeUserConfig);

export const setUserConfig = (value: UserConfig): void => {
  writeStoredValue(STORAGE_KEYS.userConfig, normalizeUserConfig(value));
};

export const focusStorage = {
  getFocusChain,
  setFocusChain,
  getPolicyNodes,
  setPolicyNodes,
  getUserConfig,
  setUserConfig,
} as const;

export type FocusStorageAdapter = typeof focusStorage;
