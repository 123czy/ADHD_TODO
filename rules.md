The VibeCoding Standard (CRITICAL)
_Instruction for Codex:_ ALL generated code must strictly follow these rules.

1.  **Fractal Header:** Every file MUST start with this 3-line comment block:
    ```typescript
    /**
     * @file [filename]
     * @input [Dependencies/Data needed]
     * @output [What this exports/Returns]
     * @pos [Architectural Position: e.g., Core Domain / Utility / API Facade]
     * @invariant [CRITICAL RULE: e.g., "Total cannot be negative"]
     */
    ```
2.  **Folder Manifest:** Every folder needs a `README.md` describing its responsibility and boundaries.
3.  **Update Rule:** If logic changes, the Header and README MUST be updated.

# SOP: AC → Tests → Code → Gate (Monorepo Standard)

## 0. Goal

Make every change verifiable by automation:

- Static gate: `pnpm accept`
- Runtime gate: `pnpm test`
- Final gate: `pnpm verify`

## Backend Rules (apps/server)

- Phase 1: introduce Global Guard enforcement + `@Public()` for anonymous routes.
- Phase 2: remove controller/service authHeader; identity only via `req.user = { address }`.
- All request inputs must be validated via ZodValidationPipe (body/query/param target).

## Frontend Rules (apps/nextjs)

- New/changed pages must include at least one UI “happy path” test (Vitest + RTL).
- UI tests must use stable selectors (`data-testid` preferred).
- Pages must not call `fetch` directly (only via apiClient/hooks layer).
- 401 behavior must be unified (no scattered `status===401` in pages).

## 1. Project Initialization SOP (once per repo)

1. Add root scripts: accept/test/verify
2. Backend: enable global guard + Public decorator (Phase 1)
3. Frontend: Vitest + RTL setup + renderWithProviders helper
4. Add acceptance scripts under tools/acceptance
5. Add AGENTS.md and enforce in PRs/CI

## 2. Feature Development SOP (every task)

### Step 1: Write Acceptance Criteria (AC)

Format:

- Given ...
- When ...
- Then ... (must be assertable by tests)

### Step 2: Write Tests FIRST (should fail)

Backend:

- AST gate must pass (or fail with clear reason)
- Add minimal integration test when behavior matters (401/400/200)

Frontend:

- Add at least one UI happy path test (Vitest + RTL)
- Use data-testid for key interactions and success state
