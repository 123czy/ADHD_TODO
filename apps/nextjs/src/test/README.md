/**
 * @file README.md
 * @input Vitest + RTL setup requirements
 * @output Testing utilities scope and boundaries
 * @pos App / Testing
 * @invariant Helpers stay deterministic and side-effect free
 */
# Testing Utilities

Responsibilities:
- Provide shared setup and helper utilities for app tests.

Boundaries:
- No production code or runtime side effects.
- Keep helpers deterministic and SSR-safe.
- Tests rely on Vitest aliasing to keep a single React instance.
