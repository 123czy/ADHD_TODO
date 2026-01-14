/**
 * @file README.md
 * @input RSIP strategic map requirements, i18n dictionary, storage adapter, validators, logging facade, Framer Motion primitives
 * @output RSIP route responsibilities and boundaries
 * @pos App / Nextjs Route
 * @invariant UI-only; storage access occurs after hydration
 */
# RSIP Route

Responsibilities:
- Render the RSIP strategic map tree and allow adding root/child policy nodes.
- Surface locale switching via the shared i18n hook for EN/zh UI text.
- Persist PolicyNode data through the @acme/web storage adapter.
- Apply cascade deletion and enforce daily root-creation limits.
- Emit Focus Protocol logs for node add/delete/cascade, confirmations, and stats updates.
- Apply shared motion primitives to the map reveal, node staging, and destruction cascade.
- Present cross-module stats (max streak and destroyed policy trees) in the stats panel.
- Maintain mobile-safe layout by preventing horizontal overflow.

Boundaries:
- UI only; no direct network requests from this route.
- Storage reads happen in useEffect to remain SSR-safe.
- Daily limits are enforced using local-date comparisons for root directives.
- Motion uses shared defaults and honors reduced-motion settings.
