# MASTER CONTRACT (Controller-Worker) — FP-PHASE1-VISUAL

> This file is a **contract for execution**.
> **Prerequisite**: Phase 0 (MVP) must be successfully completed.

## Meta

- TASK_ID: FP-PHASE1-VISUAL
- SPEC (EVO): N/A (Derived from TODO.md Phase 1)
- CONTRACT_VERSION: v1
- MODE: full
- RUN_ID: <RUN_ID>
- Source of Truth: `.artifacts/agent_runs/<RUN_ID>/`

## Global Non-Negotiables

- Controller: plan/dispatch/verify/rework only.
- Worker: execution only via gxd-subagent-shim.
- **Tech Stack**: Framer Motion.
- **Preservation**: DO NOT break Phase 0 logic or tests.

## Definition of Done (Global Gates)

G1) Build Gate:

- Command: `pnpm build`
- PASS: exit code == 0

G2) E2E Gate:

- Command: `pnpm verify`
- PASS: exit code == 0 (Phase 0 tests + Phase 1 tests)

## Steps (FIFO)

### S1 — Visuals Core & CTDP Shatter (TODO #1, #2, #7, #11)

Owner: Worker
Category: ui
Allowed Paths:

- apps/nextjs/src/components/ui/motion/\*\*
- apps/nextjs/src/components/ctdp/\*\*
- package.json

Deliverables:

- Framer Motion setup.
- CTDP "Shatter" animation on failure.
- Reduced motion support.

Commands:

- `pnpm -F nextjs test`

Acceptance Criteria:

- AC1: "Shatter" effect triggers on streak reset.
- AC2: Animation respects `prefers-reduced-motion`.
- AC3: Existing CTDP logic tests still pass.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S1/rounds/Rk/shatter_component.tsx`
- AC2 -> `.artifacts/agent_runs/<RUN_ID>/steps/S1/rounds/Rk/test_a11y.txt`

### S2 — RSIP Destruction & Confirmation (TODO #3, #4, #8, #9)

Owner: Worker
Category: ui
Allowed Paths:

- apps/nextjs/src/components/rsip/\*\*
- apps/nextjs/src/components/ui/dialog/\*\*

Deliverables:

- Cascading highlight effect.
- "Destruction" animation.
- Confirmation Modal ("Destroy X days of effort?").

Commands:

- `pnpm -F nextjs test`

Acceptance Criteria:

- AC1: Deletion now requires explicit confirmation via Modal.
- AC2: Visual cascade effect plays before data removal.
- AC3: Tests cover Modal Open/Cancel/Confirm flow.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S2/rounds/Rk/confirm_modal.tsx`
- AC2 -> `.artifacts/agent_runs/<RUN_ID>/steps/S2/rounds/Rk/rsip_visual_test.txt`

### S3 — Statistics Panel (TODO #5, #10)

Owner: Worker
Category: ui
Allowed Paths:

- apps/nextjs/src/components/stats/\*\*
- packages/web/src/storage/\*\*

Deliverables:

- Stats persistence (Max Streak, Total Destroyed).
- Stats Panel UI.

Commands:

- `pnpm verify`

Acceptance Criteria:

- AC1: Stats update correctly when CTDP fails or RSIP deletes.
- AC2: Panel displays correct historical data.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S3/rounds/Rk/stats_logic.tsx`
- AC2 -> `.artifacts/agent_runs/<RUN_ID>/steps/S3/rounds/Rk/stats_ui.tsx`

### S4 — Final Visual Verification

Owner: Worker
Category: infra
Commands:

- `pnpm verify`

Acceptance Criteria:

- AC1: Log coverage check passes (if implemented).
- AC2: All tests green.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S4/rounds/Rk/final_verify.txt`
