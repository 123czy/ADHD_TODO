/**
 * @file README.md
 * @input CTDP ritual flow requirements, i18n dictionary, storage adapter, validators, logging facade, Framer Motion primitives
 * @output CTDP route responsibilities and boundaries
 * @pos App / Nextjs Route
 * @invariant UI-only; storage access occurs after hydration
 */
# CTDP Route

Responsibilities:
- Provide the ritual -> buffer -> focus -> court flow UI for CTDP.
- Surface locale switching via the shared i18n hook for EN/zh UI text.
- Persist FocusChain and UserConfig data through the @acme/web storage adapter.
- Allow buffer/focus timing calibration persisted in UserConfig.
- Emit Focus Protocol logs for ritual, buffer, focus, court verdicts, and shame entries.
- Trigger browser notifications on buffer timeout and focus success.
- Show a live focus countdown and notify when the planned focus window completes.
- Broadcast buffer timeout and focus completion alerts across tabs with audio cues.
- Apply shared motion primitives to stage ritual transitions and shatter feedback.
- Surface cross-module stats (max streak and destroyed policy trees) in the stats panel.
- Maintain mobile-safe layout by preventing horizontal overflow.

Boundaries:
- UI only; no direct network requests from this route.
- Storage reads happen in `useEffect` to remain SSR-safe.
- FocusChain exceptions store amendments and shame entries with prefixes and render as red warnings in the shame pillar.
- Motion uses shared defaults and honors reduced-motion settings.
