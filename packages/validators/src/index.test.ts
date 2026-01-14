/**
 * @file index.test.ts
 * @input FocusChainSchema, FocusStatsSchema, PolicyNodeSchema, UserConfigSchema helpers
 * @output Unit tests for validators schemas
 * @pos Utility / Validation
 * @invariant Defaults and invalid inputs are covered
 */
import { describe, expect, it } from "vitest";

import {
  FocusChainSchema,
  FocusStatsSchema,
  PolicyNodeSchema,
  UserConfigSchema,
  createFocusChain,
  createFocusStats,
  createPolicyNode,
  createUserConfig,
} from "./index";

describe("FocusChainSchema", () => {
  it("applies defaults when fields are missing", () => {
    const parsed = FocusChainSchema.parse({});

    expect(parsed).toEqual({
      current_streak: 0,
      max_streak: 0,
      exceptions: [],
      status: "IDLE",
    });
  });

  it("rejects invalid status values", () => {
    const result = FocusChainSchema.safeParse({
      current_streak: 1,
      max_streak: 1,
      exceptions: [],
      status: "INVALID",
    });

    expect(result.success).toBe(false);
  });

  it("rejects negative streak values", () => {
    const result = FocusChainSchema.safeParse({
      current_streak: -1,
      max_streak: 0,
      exceptions: [],
      status: "IDLE",
    });

    expect(result.success).toBe(false);
  });

  it("createFocusChain fills missing fields", () => {
    const chain = createFocusChain({ current_streak: 2 });

    expect(chain).toEqual({
      current_streak: 2,
      max_streak: 0,
      exceptions: [],
      status: "IDLE",
    });
  });
});

describe("FocusStatsSchema", () => {
  it("applies defaults when fields are missing", () => {
    const parsed = FocusStatsSchema.parse({});

    expect(parsed).toEqual({
      destroyed_policy_trees: 0,
    });
  });

  it("rejects negative destroyed counts", () => {
    const result = FocusStatsSchema.safeParse({
      destroyed_policy_trees: -3,
    });

    expect(result.success).toBe(false);
  });

  it("createFocusStats fills missing fields", () => {
    const stats = createFocusStats({});

    expect(stats).toEqual({
      destroyed_policy_trees: 0,
    });
  });
});

describe("PolicyNodeSchema", () => {
  it("applies defaults for optional fields", () => {
    const parsed = PolicyNodeSchema.parse({ id: "node_1" });

    expect(parsed.content_if).toBe("");
    expect(parsed.content_then).toBe("");
    expect(parsed.parent_id).toBeNull();
    expect(Number.isNaN(Date.parse(parsed.created_at))).toBe(false);
  });

  it("rejects empty ids", () => {
    const result = PolicyNodeSchema.safeParse({ id: "" });

    expect(result.success).toBe(false);
  });

  it("rejects invalid parent ids", () => {
    const result = PolicyNodeSchema.safeParse({
      id: "node_2",
      parent_id: 123,
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid created_at values", () => {
    const result = PolicyNodeSchema.safeParse({
      id: "node_3",
      created_at: "not-a-date",
    });

    expect(result.success).toBe(false);
  });

  it("createPolicyNode generates identifiers", () => {
    const node = createPolicyNode({ content_if: "if" });

    expect(node.id.length).toBeGreaterThan(0);
    expect(Number.isNaN(Date.parse(node.created_at))).toBe(false);
  });
});

describe("UserConfigSchema", () => {
  it("applies defaults when empty", () => {
    const parsed = UserConfigSchema.parse({});

    expect(parsed).toEqual({
      sacred_seat_text: "",
      signal_text: "",
      buffer_window_minutes: 15,
      focus_planned_minutes: 50,
    });
  });

  it("rejects non-string config fields", () => {
    const result = UserConfigSchema.safeParse({
      sacred_seat_text: 123,
      signal_text: "",
      buffer_window_minutes: 15,
      focus_planned_minutes: 50,
    });

    expect(result.success).toBe(false);
  });

  it("createUserConfig fills missing fields", () => {
    const config = createUserConfig({ sacred_seat_text: "Seat" });

    expect(config).toEqual({
      sacred_seat_text: "Seat",
      signal_text: "",
      buffer_window_minutes: 15,
      focus_planned_minutes: 50,
    });
  });
});
