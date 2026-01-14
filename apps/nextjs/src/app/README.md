/**
 * @file README.md
 * @input Next.js route modules, shared providers
 * @output App directory responsibilities and boundaries
 * @pos App / Nextjs Route
 * @invariant Route modules remain client/server isolated
 */
# App Routes

Responsibilities:
- Provide Next.js route modules, layouts, and shared UI assets.
- Host main/CTDP/RSIP implementations and shared motion primitives.
- Expose settings route and app-wide i18n provider wiring.
- Own metadata routes such as the PWA manifest and icons.
- Serve minimal fallback routes like the not-found page.
- Route root traffic through the main landing page.

Boundaries:
- Route modules should orchestrate UI and call storage/logging via shared packages.
- Keep shared domain logic inside packages/ instead of route files.
