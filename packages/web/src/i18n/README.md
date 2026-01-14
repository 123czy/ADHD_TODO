/**
 * @file README.md
 * @input EN/zh locale dictionaries (settings/main/rsip/ctdp), i18n provider/hook responsibilities
 * @output Documentation for shared i18n boundaries and persistence
 * @pos Utility / I18n
 * @invariant Locale keys stay aligned across dictionaries
 */
# web/src/i18n

Responsibility: shared locale state, EN/zh dictionaries (settings/main/rsip/ctdp),
and translation hook for web clients with localStorage persistence.

Boundaries:
- No server-only APIs; guard browser globals.
- Keep dictionaries in sync across supported locales.
- Expose a single provider + hook API for consumers.
