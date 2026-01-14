/**
 * @file README.md
 * @input validators source definitions
 * @output Documentation for schema implementation boundaries
 * @pos Utility / Validation
 * @invariant Schemas stay deterministic and dependency-light
 */
# validators/src

Responsibility: implement shared Zod schemas and small construction helpers
(FocusChain, FocusStats, PolicyNode, UserConfig with timing preferences).

Boundaries:
- No network, filesystem, or environment access.
- Avoid app-specific types; keep exports generic and reusable.
