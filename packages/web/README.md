/**
 * @file README.md
 * @input web package scope
 * @output Documentation for shared web UI and storage utilities
 * @pos UI / Web
 * @invariant Exports avoid app-specific business logic
 */
# web

Responsibility: shared web UI primitives plus browser-safe utilities (including
Focus Protocol local storage adapters).

Boundaries:
- No app routing or page-level state.
- Browser-only APIs must be guarded for SSR safety.
