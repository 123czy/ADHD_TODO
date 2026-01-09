# Repository Guidelines

## Project Structure & Module Organization

- `apps/` holds runnable apps: `nextjs` (web), `expo` (mobile), and `server` (NestJS + tRPC). Each app’s source lives in `apps/<app>/src`.
- `packages/` contains shared libraries such as `api`, `trpc`, `validators`, `web`, `native`, `features`, and `logging`.
- `tooling/` provides shared configs for ESLint, Prettier, Tailwind, and TypeScript.
- `storybooks/native-storybook` hosts the React Native Storybook setup.
- Static assets live in `apps/nextjs/public` and `apps/expo/assets`.

## Build, Test, and Development Commands

- Requirements: Node >= 20.10 and pnpm 8.15.0.
- `pnpm i` installs workspace dependencies.
- `pnpm dev` runs Turbo dev tasks in parallel for apps/packages.
- `pnpm build` builds all packages/apps via Turbo.
- `pnpm lint`, `pnpm format`, `pnpm typecheck` run repo-wide quality checks.
- App-specific dev:
  - `pnpm -F nextjs dev`
  - `pnpm -F expo dev`
  - `pnpm -F server dev`
- Tests: `pnpm -F server test` runs Node’s test runner with `c8` coverage for the server app.

## Coding Style & Naming Conventions

- TypeScript-first: `.ts` for server/shared code and `.tsx` for React/React Native.
- Formatting is enforced by Prettier (`tooling/prettier`) and linting by ESLint (`tooling/eslint`). Use `pnpm format` and `pnpm lint`.
- Prettier defaults apply (2-space indentation, semicolons) with import sorting and Tailwind class ordering.
- Naming follows workspace conventions: packages are `@acme/<name>`, folders are lower-case, React components are `PascalCase`, hooks are `useX`.

## Testing Guidelines

- Current automated tests live under `apps/server/test` and target API routes/plugins.
- Keep test files in `.ts` and colocate them with the relevant server test folders.
- When modifying shared packages, update or add server tests that cover the behavior change.

## Commit & Pull Request Guidelines

- Commit messages follow Conventional Commits with optional scope and emoji (e.g., `feat(features): :recycle: ...`).
- PRs should include a clear summary, linked issue(s), affected apps/packages, and testing notes (commands run).
- Include screenshots or recordings for UI changes (Next.js, Expo, or Storybook).

## Configuration & Environment

- App scripts load environment variables from the repo root `.env` (see `.env.example`).
- Keep secrets out of the repo; use local overrides for developer-specific values.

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
