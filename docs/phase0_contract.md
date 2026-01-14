# MASTER CONTRACT (Controller-Worker) — FP-PHASE0-MVP

> This file is a **contract for execution**. Once execution begins, treat it as immutable.
> **Goal**: Complete MVP End-to-End loop (Infra + Core Logic + Basic UI).

## Meta

- TASK_ID: FP-PHASE0-MVP
- SPEC (EVO): N/A (Derived from TODO.md Phase 0)
- CONTRACT_VERSION: v1
- MODE: full
- RUN_ID: <RUN_ID>
- Source of Truth: `.artifacts/agent_runs/<RUN_ID>/`

## Global Non-Negotiables

- Controller: plan/dispatch/verify/rework only.
- Worker: execution only via gxd-subagent-shim.
- **Tech Stack**: Next.js (App Router), TypeScript (Strict), Tailwind CSS, Zod, Vitest.
- **Forbidden**: Installing extra UI libraries not specified (e.g. no heavy component libs, use raw Tailwind).

## Evidence Convention

- Any PASS must include: command executed, exit code, and path to generated artifact.

## Definition of Done (Global Gates)

G1) Build Gate:

- Command: `pnpm build`
- PASS: exit code == 0

G2) E2E Gate:

- Command: `pnpm verify` (Runs lint + typecheck + test)
- PASS: exit code == 0

## Steps (FIFO)

### S1 — Repo Plumbing & Validators (TODO #1, #2, #7)

Owner: Worker
Category: infra
Allowed Paths:

- package.json
- packages/validators/\*\*
- tools/acceptance/\*\*

Deliverables:

- Scripts: `accept`, `test`, `verify`.
- Zod Schemas: `FocusChain`, `PolicyNode`, `UserConfig`.

Commands:

- `pnpm install`
- `pnpm -F validators test`

Acceptance Criteria:

- AC1: `pnpm verify` script exists and executes chain.
- AC2: Validators package exports types and schemas.
- AC3: Validator unit tests pass.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S1/rounds/Rk/verify_log.txt`
- AC2 -> `.artifacts/agent_runs/<RUN_ID>/steps/S1/rounds/Rk/schema_source.ts`

### S2 — Local Storage & Logger (TODO #3, #4, #8, #12)

Owner: Worker
Category: code
Allowed Paths:

- packages/web/src/storage/\*\*
- packages/web/src/logger/\*\*

Deliverables:

- LocalStorage Adapter (Read/Write/Version Migrate).
- Logger Facade.

Commands:

- `pnpm -F web test`

Acceptance Criteria:

- AC1: Storage adapter persists data and handles missing keys.
- AC2: Logger functions correctly (console output).
- AC3: Storage unit tests pass.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S2/rounds/Rk/storage_adapter.ts`
- AC2 -> `.artifacts/agent_runs/<RUN_ID>/steps/S2/rounds/Rk/test_storage.txt`

### S3 — Feature: CTDP Tactical Terminal (TODO #5, #10)

Owner: Worker
Category: ui
Allowed Paths:

- apps/nextjs/src/app/ctdp/\*\*
- apps/nextjs/src/components/ctdp/\*\*

Deliverables:

- Basic UI: Setup -> Buffer (15m) -> Focus -> Judgment.
- Logic: Streak persistence, "Hall of Shame" (Exceptions) display.

Commands:

- `pnpm -F nextjs test`

Acceptance Criteria:

- AC1: User can complete a full flow (Start -> Fail/Success).
- AC2: "Fail" resets streak to 0. "Amend" adds exception text.
- AC3: UI Tests (Vitest/RTL) pass for Happy Path.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S3/rounds/Rk/ctdp_component.tsx`
- AC2 -> `.artifacts/agent_runs/<RUN_ID>/steps/S3/rounds/Rk/ctdp_test_log.txt`

### S4 — Feature: RSIP Strategic Map (TODO #6, #11)

Owner: Worker
Category: ui
Allowed Paths:

- apps/nextjs/src/app/rsip/\*\*
- apps/nextjs/src/components/rsip/\*\*

Deliverables:

- Tree visualization.
- Add Node / Delete Node (Cascading).
- Daily creation limit logic.

Commands:

- `pnpm -F nextjs test`

Acceptance Criteria:

- AC1: Deleting a parent node removes all children from storage.
- AC2: "Add" button disabled if node created today.
- AC3: UI Tests pass for cascading deletion logic.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S4/rounds/Rk/rsip_logic.tsx`
- AC2 -> `.artifacts/agent_runs/<RUN_ID>/steps/S4/rounds/Rk/rsip_test_log.txt`

### S5 — Final MVP Integration

Owner: Worker
Category: infra
Commands:

- `pnpm verify`

Acceptance Criteria:

- AC1: Full project builds.
- AC2: All tests (Validators, Storage, UI) pass.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S5/rounds/Rk/final_build.txt`
