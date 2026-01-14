/**
 * @file README.md
 * @input web source modules
 * @output Documentation for @acme/web source boundaries
 * @pos Utility / Web
 * @invariant Source modules remain SSR-safe and tree-shakeable
 */
# web/src

Responsibility: source modules for shared web UI primitives, i18n helpers, and
browser utilities.

Boundaries:
- No app-specific business logic or routing.
- Guard access to browser-only globals from module scope.
- Keep public exports centralized in src/index.ts.
