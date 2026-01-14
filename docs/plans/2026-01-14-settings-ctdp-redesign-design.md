/**
 * @file 2026-01-14-settings-ctdp-redesign-design.md
 * @input Overview.md context, CTDP visual language, settings requirements
 * @output Design spec for CTDP-aligned Settings page
 * @pos Docs / Plans
 * @invariant UI behavior unchanged; only presentation shifts
 */
# Settings CTDP Redesign

## Goal
Align the Settings page with the CTDP tactical terminal aesthetic without
changing behavior, data flow, or test selectors.

## Visual Direction
A dark tactical console with amber glow accents, dot-grid texture, and
uppercased ritual typography. The layout reads like a system banner followed
by two command modules. The page should feel like a control room: precise,
utilitarian, and intimidating in its discipline.

## Layout
- Top banner: compact badge + title + subtitle in a single glassy header card.
- Two-column grid: language module on the left, backup module on the right.
- Each module uses the same slate-950/70 glass surface, thin white/amber
  borders, and soft shadow to match CTDP.

## Components
- Typography: Cormorant Garamond for titles, IBM Plex Mono for body/meta.
- Inputs: dark console fields with amber focus rings.
- Buttons: bold pill/rounded rectangles using amber for export, emerald for
  successful import, rose for error states.
- Status pill: treated as a signal light that changes tone with status.

## Motion
Use existing motion variants for staggered reveal. Keep hover lifts subtle
and consistent with CTDP timing. Respect reduced motion preferences.

## Behavior & Data
No logic changes. Locale selection, backup export/import, and validation
remain as-is. All existing data-testid hooks remain untouched.

## Testing
Existing Settings tests should remain valid. Visual changes only.
