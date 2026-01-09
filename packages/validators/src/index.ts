/**
 * @file index.ts
 * @input zod schemas
 * @output Shared Zod schemas, defaults, and TypeScript types
 * @pos Utility / Validation
 * @invariant Defaults never violate schema constraints
 */
import { z } from "zod";

export const CreatePostSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
});

export type CreatePost = z.infer<typeof CreatePostSchema>;

export const FocusChainStatusSchema = z.enum([
  "IDLE",
  "BUFFERING",
  "FOCUSING",
]);
export type FocusChainStatus = z.infer<typeof FocusChainStatusSchema>;

export const FocusChainSchema = z.object({
  current_streak: z.number().int().nonnegative().default(0),
  max_streak: z.number().int().nonnegative().default(0),
  exceptions: z.array(z.string()).default([]),
  status: FocusChainStatusSchema.default("IDLE"),
});
export type FocusChain = z.infer<typeof FocusChainSchema>;

export const createFocusChain = (
  input: Partial<FocusChain> = {},
): FocusChain => {
  return FocusChainSchema.parse({
    current_streak: input.current_streak ?? 0,
    max_streak: input.max_streak ?? 0,
    exceptions: input.exceptions ?? [],
    status: input.status ?? "IDLE",
  });
};

const generatePolicyNodeId = (): string => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `policy_${Date.now()}`;
};

export const PolicyNodeSchema = z.object({
  id: z.string().min(1),
  content_if: z.string().default(""),
  content_then: z.string().default(""),
  parent_id: z.string().nullable().default(null),
  created_at: z.string().datetime().default(() => new Date().toISOString()),
});
export type PolicyNode = z.infer<typeof PolicyNodeSchema>;

export const createPolicyNode = (
  input: Partial<PolicyNode> = {},
): PolicyNode => {
  return PolicyNodeSchema.parse({
    id: input.id ?? generatePolicyNodeId(),
    content_if: input.content_if ?? "",
    content_then: input.content_then ?? "",
    parent_id: input.parent_id ?? null,
    created_at: input.created_at ?? new Date().toISOString(),
  });
};

export const UserConfigSchema = z.object({
  sacred_seat_text: z.string().default(""),
  signal_text: z.string().default(""),
});
export type UserConfig = z.infer<typeof UserConfigSchema>;

export const createUserConfig = (
  input: Partial<UserConfig> = {},
): UserConfig => {
  return UserConfigSchema.parse({
    sacred_seat_text: input.sacred_seat_text ?? "",
    signal_text: input.signal_text ?? "",
  });
};
