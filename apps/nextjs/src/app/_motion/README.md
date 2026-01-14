/**
 * @file README.md
 * @input Framer Motion defaults, Nextjs client routes
 * @output Motion primitives scope and boundaries
 * @pos App / Nextjs Motion
 * @invariant Shared motion honors reduced-motion preferences
 */
# Motion Primitives

Responsibilities:
- Provide shared Framer Motion defaults, easings, and variants for ritual pages.
- Export MotionRoot, AnimatePresence, useReducedMotion, and motion element helpers to standardize animations.

Boundaries:
- Client-only exports for Nextjs routes; no data or storage access.
- Motion tokens should stay consistent across CTDP and RSIP experiences.
