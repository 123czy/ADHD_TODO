/**
 * @file backup.test.ts
 * @input Backup export/import helpers, local storage adapter
 * @output Unit tests for backup JSON payloads and restore behavior
 * @pos Utility / Web Storage
 * @invariant Backup restores only schema-valid payloads
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { FocusChain, PolicyNode, UserConfig } from "@acme/validators";

import {
  clearFocusChain,
  clearFocusStats,
  clearPolicyNodes,
  clearUserConfig,
  getFocusChain,
  getFocusStats,
  getPolicyNodes,
  getUserConfig,
  setFocusChain,
  setFocusStats,
  setPolicyNodes,
  setUserConfig,
} from "./local-storage";
import { exportBackup, importBackup } from "./backup";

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

const installStorage = (storage: Storage) => {
  (globalThis as WindowWithStorage).window = { localStorage: storage };
};

const removeStorage = () => {
  delete (globalThis as WindowWithStorage).window;
};

describe("backup export/import", () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    installStorage(storage);
    clearFocusChain();
    clearFocusStats();
    clearPolicyNodes();
    clearUserConfig();
  });

  afterEach(() => {
    removeStorage();
  });

  it("exports a JSON payload containing focus data", () => {
    const focusChain: FocusChain = setFocusChain({
      current_streak: 2,
      max_streak: 6,
      exceptions: ["sms"],
      status: "FOCUSING",
    });
    const policyNodes: PolicyNode[] = setPolicyNodes([
      {
        id: "policy-1",
        content_if: "When notifications arrive",
        content_then: "Close them",
        parent_id: null,
        created_at: "2024-01-01T00:00:00.000Z",
      },
    ]);
    const userConfig: UserConfig = setUserConfig({
      sacred_seat_text: "Desk",
      signal_text: "Bell",
      buffer_window_minutes: 20,
      focus_planned_minutes: 55,
    });
    const focusStats = setFocusStats({ destroyed_policy_trees: 3 });

    const raw = exportBackup();
    const parsed = JSON.parse(raw) as {
      version: number;
      exportedAt: string;
      data: {
        focusChain: FocusChain;
        focusStats: typeof focusStats;
        policyNodes: PolicyNode[];
        userConfig: UserConfig;
      };
    };

    expect(parsed.version).toBe(1);
    expect(parsed.exportedAt).toBeTypeOf("string");
    expect(parsed.data.focusChain).toEqual(focusChain);
    expect(parsed.data.focusStats).toEqual(focusStats);
    expect(parsed.data.policyNodes).toEqual(policyNodes);
    expect(parsed.data.userConfig).toEqual(userConfig);
  });

  it("imports a JSON payload and restores stored values", () => {
    const payload = JSON.stringify({
      version: 1,
      exportedAt: "2024-02-01T00:00:00.000Z",
      data: {
        focusChain: {
          current_streak: 1,
          max_streak: 4,
          exceptions: [],
          status: "BUFFERING",
        },
        focusStats: {
          destroyed_policy_trees: 8,
        },
        policyNodes: [
          {
            id: "policy-2",
            content_if: "If distracted",
            content_then: "Restart timer",
            parent_id: null,
            created_at: "2024-02-01T00:00:00.000Z",
          },
        ],
        userConfig: {
          sacred_seat_text: "Studio",
          signal_text: "Chime",
          buffer_window_minutes: 25,
          focus_planned_minutes: 70,
        },
      },
    });

    const result = importBackup(payload);
    expect(result.success).toBe(true);

    expect(getFocusChain()).toEqual({
      current_streak: 1,
      max_streak: 4,
      exceptions: [],
      status: "BUFFERING",
    });
    expect(getFocusStats()).toEqual({ destroyed_policy_trees: 8 });
    expect(getPolicyNodes()).toEqual([
      {
        id: "policy-2",
        content_if: "If distracted",
        content_then: "Restart timer",
        parent_id: null,
        created_at: "2024-02-01T00:00:00.000Z",
      },
    ]);
    expect(getUserConfig()).toEqual({
      sacred_seat_text: "Studio",
      signal_text: "Chime",
      buffer_window_minutes: 25,
      focus_planned_minutes: 70,
    });
  });

  it("rejects invalid payloads without overwriting data", () => {
    const focusChain: FocusChain = setFocusChain({
      current_streak: 5,
      max_streak: 9,
      exceptions: [],
      status: "FOCUSING",
    });

    const result = importBackup("not-json");
    expect(result.success).toBe(false);
    expect(getFocusChain()).toEqual(focusChain);
  });

  it("rejects schema-invalid payloads without overwriting data", () => {
    const focusChain: FocusChain = setFocusChain({
      current_streak: 2,
      max_streak: 4,
      exceptions: [],
      status: "FOCUSING",
    });

    const result = importBackup(
      JSON.stringify({
        version: 1,
        exportedAt: "2024-02-01T00:00:00.000Z",
        data: {
          focusChain,
          focusStats: { destroyed_policy_trees: 1 },
          policyNodes: ["invalid-node"],
          userConfig: {
            sacred_seat_text: "Seat",
            signal_text: "Bell",
            buffer_window_minutes: 15,
            focus_planned_minutes: 50,
          },
        },
      }),
    );

    expect(result.success).toBe(false);
    expect(getFocusChain()).toEqual(focusChain);
  });
});
