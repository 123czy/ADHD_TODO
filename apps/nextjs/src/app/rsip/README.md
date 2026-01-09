/**
 * @file README.md
 * @input RSIP strategic map requirements, storage adapter, validators, logging facade
 * @output RSIP route responsibilities and boundaries
 * @pos App / Nextjs Route
 * @invariant UI-only; storage access occurs after hydration
 */
# RSIP Route

Responsibilities:
- Render the RSIP strategic map tree and allow adding root/child policy nodes.
- Persist PolicyNode data through the @acme/web storage adapter.
- Apply cascade deletion and enforce daily root-creation limits.
- Emit Focus Protocol logs for node add/delete/cascade and daily limit events.

Boundaries:
- UI only; no direct network requests from this route.
- Storage reads happen in useEffect to remain SSR-safe.
- Daily limits are enforced using local-date comparisons for root directives.
