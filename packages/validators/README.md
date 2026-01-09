/**
 * @file README.md
 * @input validators package scope
 * @output Documentation for shared validation schemas
 * @pos Utility / Validation
 * @invariant Schemas are pure and side-effect free
 */
# validators

Responsibility: shared Zod schemas and helpers for runtime validation and type
inference.

Boundaries:
- No app-specific business logic or I/O.
- Export only stable schema contracts from `src/index.ts`.
