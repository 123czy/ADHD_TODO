/**
 * @file README.md
 * @input CTDP ritual flow requirements, storage adapter, validators, logging facade
 * @output CTDP route responsibilities and boundaries
 * @pos App / Nextjs Route
 * @invariant UI-only; storage access occurs after hydration
 */
# CTDP Route

Responsibilities:
- Provide the ritual -> buffer -> focus -> court flow UI for CTDP.
- Persist FocusChain and UserConfig data through the @acme/web storage adapter.
- Emit Focus Protocol logs for ritual, buffer, focus, court verdicts, and shame entries.

Boundaries:
- UI only; no direct network requests from this route.
- Storage reads happen in `useEffect` to remain SSR-safe.
- FocusChain exceptions store amendments and shame entries with prefixes and render as red warnings in the shame pillar.
