/**
 * @file README.md
 * @input Focus Protocol storage adapter scope
 * @output Documentation for LocalStorage adapter responsibilities
 * @pos Utility / Web Storage
 * @invariant All storage access is guarded for SSR safety
 */
# web/src/storage

Responsibility: LocalStorage adapter for Focus Protocol data (FocusChain,
FocusStats, PolicyNode, UserConfig) with versioning, migrations (including
legacy key migration), default fallbacks, and schema-validated backup
export/import helpers.

Boundaries:
- No direct access to window/localStorage during module evaluation.
- Use validators schemas/helpers to normalize persisted data.
- Keep storage keys and versions centralized in the adapter.
- Migrate legacy key prefixes to canonical keys when data is read.
- Validate backup payloads before restoring persisted data.
