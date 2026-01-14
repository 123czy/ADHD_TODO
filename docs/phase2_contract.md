# MASTER CONTRACT (Controller-Worker) — FP-PHASE2-EXT

> This file is a **contract for execution**.
> **Prerequisite**: Phase 0 & 1 must be successfully completed.

## Meta

- TASK_ID: FP-PHASE2-EXT
- SPEC (EVO): N/A (Derived from TODO.md Phase 2)
- CONTRACT_VERSION: v1
- MODE: full
- RUN_ID: <RUN_ID>
- Source of Truth: `.artifacts/agent_runs/<RUN_ID>/`

## Global Non-Negotiables

- Controller: plan/dispatch/verify/rework only.
- Worker: execution only via gxd-subagent-shim.
- **Tech Stack**: next-pwa (or similar), simple-i18n (lightweight).

## Definition of Done (Global Gates)

G1) Build Gate:

- Command: `pnpm build`
- PASS: exit code == 0

G2) E2E Gate:

- Command: `pnpm verify`
- PASS: exit code == 0

## Steps (FIFO)

### S1 — i18n & Data Backup (TODO #2, #3, #4, #7, #10)

Owner: Worker
Category: code
Allowed Paths:

- packages/web/src/i18n/\*\*
- apps/nextjs/src/components/settings/\*\*
- packages/web/src/storage/\*\*

Deliverables:

- Bilingual support (EN/CN) switcher.
- JSON Export (Download) & Import (Restore) with Validation.
- Settings Page.

Commands:

- `pnpm -F web test`

Acceptance Criteria:

- AC1: Switching language updates UI text globally.
- AC2: Export produces valid JSON.
- AC3: Import validates Schema and restores state.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S1/rounds/Rk/i18n_config.ts`
- AC2 -> `.artifacts/agent_runs/<RUN_ID>/steps/S1/rounds/Rk/backup_test.txt`

### S2 — PWA & Mobile Polish (TODO #1, #5, #8, #9)

Owner: Worker
Category: code
Allowed Paths:

- apps/nextjs/public/\*\*
- apps/nextjs/next.config.js
- apps/nextjs/src/styles/\*\*

Deliverables:

- Web Manifest & PWA Config.
- Mobile CSS fixes (overflow, touch targets).

Commands:

- `pnpm build`

Acceptance Criteria:

- AC1: Build output includes Service Worker.
- AC2: Manifest is valid.
- AC3: Mobile regression tests (if any) or visual check confirms layout.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S2/rounds/Rk/pwa_sw.js`
- AC2 -> `.artifacts/agent_runs/<RUN_ID>/steps/S2/rounds/Rk/manifest.json`

### S3 — Final Project Handover

Owner: Worker
Category: infra
Commands:

- `pnpm verify`

Acceptance Criteria:

- AC1: Full suite passes (Unit + Integration).
- AC2: No lint errors.
- AC3: Build artifact is production-ready.

Evidence Map:

- AC1 -> `.artifacts/agent_runs/<RUN_ID>/steps/S3/rounds/Rk/handover_verify.txt`
