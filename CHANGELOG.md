# Changelog

## 0.1.15 — 2026-12-30

- Compatibility: DSH 0.4.0-rc.2 support; `engines.dsh` is now `>=0.3.0-rc.5 <0.5.0-0` (older DSH
  versions are no longer in range).
- Compatibility: keep the `uiSession.sessionStatus` inject key so the same build runs on DSH 0.3.0-rc.5
  (dotted associated keys) and 0.4.0-rc.2 (which still normalizes dotted keys to `:`).
- Docs: add a Feedback section to both READMEs, GitHub issue templates for bugs, DSH compatibility and
  feature requests, and `screenshots.json` for storefront screenshots.

## 0.1.14 — 2026-12-26

- Fix: `Ctrl/Cmd+Shift+T` (reopen the most recently closed tab) now works with focus anywhere in the page; it used
  to respond only when focus was inside the tab strip. If the most recent closed tab can no longer be resolved,
  the shortcut skips to the next one.
- Fix: the version exposed as `window.__dshSessionTabbar.version` reports the actual package version (was 0.1.11).
- Docs: add light/dark screenshots, uninstall steps, an accurate feature list (sidebar-footer toggle, strip
  shortcut buttons, copy session ID, reopen shortcut), a public test matrix (`TESTING.md`) and this changelog.
- CI: add `scripts/validate.mjs` (`npm run check`) and a GitHub Actions workflow that runs it with
  `node --check` and `npm pack --dry-run` on every push and pull request.

## 0.1.13 — 2026-12-23

- Compatibility: DSH 0.3.0-rc.4 and 0.3.0-rc.5 support; `engines.dsh` widened to `>=0.2.3-alpha.2 <0.4.0-0`.
  Re-verified tabs, switching, closing, reload restore, draft binding, narrow 390 px, dark theme and uninstall.
- Docs: prefer the jsDelivr mirror for the plugin index source.

## 0.1.12 — 2026-12-08

- First public release: browser-style session tabs in the DSH Web UI top strip, built on the native session
  store (live status per tab, click to switch, drag to reorder, close without archiving or stopping a session,
  reload restore, draft tab for `+`).
- Plugin index (`index.json`, format 1) and English / Simplified Chinese README.

## 0.0.0-stage — 2026-12-08

- npm name placeholder; never intended for install.
