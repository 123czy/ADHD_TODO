/**
 * @file README.md
 * @input Repository automation needs and gate scripts
 * @output Documentation for tools directory responsibilities and entry points
 * @pos Tooling / Documentation
 * @invariant Tooling scripts stay isolated from app runtime code
 */
# tools

This folder hosts repository automation scripts and entry points, including
acceptance gate scripts under tools/acceptance that surface warnings without
blocking gates. It should not contain application runtime code or shared
libraries; those belong in apps/ or packages/.
