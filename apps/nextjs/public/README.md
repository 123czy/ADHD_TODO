/**
 * @file README.md
 * @input Public static assets (icons, manifest, service worker)
 * @output Documentation for Next.js public asset boundaries
 * @pos App / Public Assets
 * @invariant Assets remain static and cache-safe
 */
# Public Assets

Responsibilities:
- Host static assets served directly by Next.js (icons, service worker, PWA assets).
- Provide PWA-related files referenced by the manifest and service worker.

Boundaries:
- No executable business logic or runtime code beyond static assets.
- Keep filenames stable for long-lived caching and manifest references.
