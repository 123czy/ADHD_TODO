/**
 * @file README.md
 * @input Focus Protocol overview content, i18n dictionary, motion primitives
 * @output Main route responsibilities and boundaries
 * @pos App / Nextjs Route
 * @invariant Locale switching persists across navigation
 */
# Main Route

Responsibilities:
- Present the Focus Protocol entry experience and brand narrative.
- Provide primary navigation to RSIP, CTDP, and Settings routes.
- Offer locale switching that persists across navigation via the shared i18n hook.
- Maintain the CTDP-inspired visual language and motion cadence.

Boundaries:
- UI only; no direct network requests from this route.
- Locale state is handled through the shared i18n provider.
- Animations honor reduced-motion preferences.
