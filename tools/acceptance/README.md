/**
 * @file README.md
 * @input pnpm scripts and gate requirements
 * @output Documentation for acceptance gate scripts and behavior
 * @pos Tooling / Acceptance
 * @invariant Acceptance scripts run checks sequentially
 */
# tools/acceptance

Entry scripts for repo-wide gates. Scripts run lint, typecheck, and tests in a
predictable, serial order without changing turbo or pnpm configuration. Lint,
typecheck, and test failures emit warnings but do not fail the gate.

Entry points:
- `accept.sh`: runs `pnpm lint` then `pnpm typecheck`, warning when failures
  occur without failing the gate.
- `test.sh`: runs `pnpm -F server test`, warning when failures occur without
  failing the gate.
- `verify.sh`: runs `accept.sh` then `test.sh`.
