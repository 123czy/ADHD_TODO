/**
 * @file docs/master_contract.md
 * @input EVO headings/values + Next.js app/test paths
 * @output Phase 2 master contract template (change order)
 * @pos Docs / Contract Template
 * @invariant Headings match EVO; steps include required fields and test gates
 */
# MASTER CONTRACT (Controller-Worker) — FP-PHASE2-EXT

> This file is a contract for execution.
> Prerequisite: Phase 0 & 1 must be successfully completed.

## Meta

- TASK_ID: {{TASK_ID}}
- SPEC (EVO): {{SPEC_EVO}}
- CONTRACT_VERSION: {{CONTRACT_VERSION}}
- MODE: {{MODE}}
- RUN_ID: {{RUN_ID}}
- Source of Truth: .artifacts/agent_runs/{{RUN_ID}}/

## Global Non-Negotiables

- Controller: plan/dispatch/verify/rework only.
- Worker: execution only via gxd-subagent-shim.
- Tech Stack: next-pwa (or similar), simple-i18n (lightweight).

## Definition of Done (Global Gates)

G1) Build Gate:

- Command: pnpm build
- PASS: exit code == 0

G2) E2E Gate:

- Command: pnpm verify
- PASS: exit code == 0

## Steps (FIFO)

### S1 — i18n & Data Backup (TODO #2, #3, #4, #7, #10)

Owner: Worker
Category: code
Allowed Paths:

- packages/web/src/i18n/**
- packages/web/src/storage/**
- apps/nextjs/src/app/**
- apps/nextjs/src/test/**
- apps/nextjs/src/test-utils.tsx

Deliverables:

- Bilingual support (EN/CN) switcher.
- JSON Export (Download) & Import (Restore) with Validation.
- Settings/Backup UI.

Commands:

- pnpm -F web test
- pnpm -F nextjs test

Acceptance Criteria:

- AC1: Switching language updates UI text globally.
- AC2: Export produces valid JSON.
- AC3: Import validates Schema and restores state.
- AC4: Backup UI happy-path test passes (data-testid).

Evidence Map:

- AC1 -> .artifacts/agent_runs/{{RUN_ID}}/steps/S1/rounds/Rk/i18n_test.txt
- AC2 -> .artifacts/agent_runs/{{RUN_ID}}/steps/S1/rounds/Rk/export_test.txt
- AC3 -> .artifacts/agent_runs/{{RUN_ID}}/steps/S1/rounds/Rk/import_test.txt
- AC4 -> .artifacts/agent_runs/{{RUN_ID}}/steps/S1/rounds/Rk/backup_ui_test.txt

Retry Budget: 3

### S2 — PWA & Mobile Polish (TODO #1, #5, #8, #9)

Owner: Worker
Category: code
Allowed Paths:

- apps/nextjs/public/**
- apps/nextjs/next.config.js
- apps/nextjs/src/styles/**
- apps/nextjs/src/app/**
- apps/nextjs/src/test/**
- apps/nextjs/src/test-utils.tsx

Deliverables:

- Web Manifest & PWA Config.
- Mobile CSS fixes (overflow, touch targets).

Commands:

- pnpm build
- pnpm -F nextjs test

Acceptance Criteria:

- AC1: Build output includes Service Worker.
- AC2: Manifest is valid.
- AC3: Mobile regression tests pass.

Evidence Map:

- AC1 -> .artifacts/agent_runs/{{RUN_ID}}/steps/S2/rounds/Rk/pwa_sw.js
- AC2 -> .artifacts/agent_runs/{{RUN_ID}}/steps/S2/rounds/Rk/manifest.json
- AC3 -> .artifacts/agent_runs/{{RUN_ID}}/steps/S2/rounds/Rk/mobile_layout_test.txt

Retry Budget: 3

### S3 — Final Project Handover

Owner: Worker
Category: infra
Allowed Paths:

- .artifacts/agent_runs/{{RUN_ID}}/steps/S3/rounds/Rk/**

Deliverables:

- Verification logs and evidence artifacts.

Commands:

- pnpm verify

Acceptance Criteria:

- AC1: Full suite passes (Unit + Integration).
- AC2: No lint errors.
- AC3: Build artifact is production-ready.

Evidence Map:

- AC1 -> .artifacts/agent_runs/{{RUN_ID}}/steps/S3/rounds/Rk/handover_verify.txt
- AC2 -> .artifacts/agent_runs/{{RUN_ID}}/steps/S3/rounds/Rk/handover_lint.txt
- AC3 -> .artifacts/agent_runs/{{RUN_ID}}/steps/S3/rounds/Rk/handover_build.txt

Retry Budget: 3

## Rework Protocol

- Rework JSON must quote the failed AC verbatim and include evidence paths.
- Rework scope must stay within the failed step allowed paths.
- Each rework round must reduce remaining open issues.
