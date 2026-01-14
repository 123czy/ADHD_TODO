/**
 * @file storage.test.ts
 * @input Focus Protocol storage adapter
 * @output Unit tests for persistence, fallback, and migration
 * @pos Utility / Web Storage
 * @invariant Storage tests never rely on real browser APIs
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  getFocusChain,
  getFocusStats,
  getPolicyNodes,
  getUserConfig,
  setFocusChain,
  setFocusStats,
} from "./local-storage";

type WindowWithStorage = typeof globalThis & {
  window?: { localStorage: Storage };
};

class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

const STORAGE_KEYS = {
  focusChain: "focus-protocol:focus-chain",
  focusStats: "focus-protocol:focus-stats",
  policyNodes: "focus-protocol:policy-nodes",
  userConfig: "focus-protocol:user-config",
} as const;

const LEGACY_KEYS = {
  focusChain: "focus_protocol:focus_chain",
  focusStats: "focus_protocol:focus_stats",
  policyNodes: "focus_protocol:policy_nodes",
  userConfig: "focus_protocol:user_config",
} as const;

const installStorage = (storage: Storage) => {
  (globalThis as WindowWithStorage).window = { localStorage: storage };
};

const removeStorage = () => {
  delete (globalThis as WindowWithStorage).window;
};

describe("local storage adapter", () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    installStorage(storage);
  });

  afterEach(() => {
    removeStorage();
  });

  it("persists focus chain data and reads it back", () => {
    const saved = setFocusChain({
      current_streak: 3,
      max_streak: 5,
      exceptions: ["a"],
      status: "FOCUSING",
    });

    const raw = storage.getItem(STORAGE_KEYS.focusChain);
    expect(raw).not.toBeNull();

    const parsed = JSON.parse(raw ?? "") as {
      version: number;
      data: typeof saved;
    };
    expect(parsed.version).toBe(1);
    expect(parsed.data).toEqual(saved);
    expect(getFocusChain()).toEqual(saved);
  });

  it("persists focus stats data and reads it back", () => {
    const saved = setFocusStats({
      destroyed_policy_trees: 4,
    });

    const raw = storage.getItem(STORAGE_KEYS.focusStats);
    expect(raw).not.toBeNull();

    const parsed = JSON.parse(raw ?? "") as {
      version: number;
      data: typeof saved;
    };
    expect(parsed.version).toBe(1);
    expect(parsed.data).toEqual(saved);
    expect(getFocusStats()).toEqual(saved);
  });

  it("falls back to defaults when stored JSON is invalid", () => {
    storage.setItem(STORAGE_KEYS.policyNodes, "not-json");

    expect(getPolicyNodes()).toEqual([]);
  });

  it("migrates legacy keys to current storage", () => {
    storage.setItem(
      LEGACY_KEYS.userConfig,
      JSON.stringify({ sacred_seat_text: "Seat" }),
    );
    storage.setItem(
      LEGACY_KEYS.focusStats,
      JSON.stringify({ destroyed_policy_trees: 2 }),
    );

    const config = getUserConfig();
    expect(config).toEqual({
      sacred_seat_text: "Seat",
      signal_text: "",
      buffer_window_minutes: 15,
      focus_planned_minutes: 50,
    });
    const stats = getFocusStats();
    expect(stats).toEqual({ destroyed_policy_trees: 2 });

    const raw = storage.getItem(STORAGE_KEYS.userConfig);
    expect(raw).not.toBeNull();

    const parsed = JSON.parse(raw ?? "") as { version: number };
    expect(parsed.version).toBe(1);
    const statsRaw = storage.getItem(STORAGE_KEYS.focusStats);
    expect(statsRaw).not.toBeNull();
  });

  it("rewrites older envelope versions", () => {
    storage.setItem(
      STORAGE_KEYS.focusChain,
      JSON.stringify({
        version: 0,
        data: {
          current_streak: 1,
          max_streak: 2,
          exceptions: [],
          status: "IDLE",
        },
      }),
    );

    const chain = getFocusChain();
    expect(chain.current_streak).toBe(1);

    const raw = storage.getItem(STORAGE_KEYS.focusChain);
    const parsed = JSON.parse(raw ?? "") as { version: number };
    expect(parsed.version).toBe(1);
  });
});
