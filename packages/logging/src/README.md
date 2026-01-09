/**
 * @file README.md
 * @input None
 * @output Documentation for logging source modules
 * @pos Utility / Logging Facade
 * @invariant Source modules only depend on shared logging libraries.
 */
# Logging Source Modules

## Responsibility

- Implement logging utilities and domain-specific facades.

## Boundaries

- Keep dependencies limited to logging libraries and shared types.
- Avoid direct imports from apps or features packages.
