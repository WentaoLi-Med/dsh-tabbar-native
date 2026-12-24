# dsh-tabbar-native

English | [简体中文](README.zh-CN.md)

Browser-style session tabs for the DeepSeek Harness (DSH) Web UI. One tab per session at the top of the app:
switch by click, reorder by drag, close a tab without archiving or stopping the session.

Unlike DOM-overlay tab plugins, this one keeps DSH's native session model: tabs are a view over the native
session list and status store, so switching costs no re-fetch and closing never touches the session itself.

## Features

- Live status dot per tab: running, waiting for a question, waiting for approval, plan review, finished in background.
- `+` creates a placeholder tab immediately; it binds to the session when the first message is sent.
- Tabs persist across reloads (order, closed set and active tab); a draft tab is intentionally transient.
- Single click switches, `×` closes, middle-click closes, drag reorders. Rename and archive stay in the sidebar; the tab context menu offers close, close others, reveal and archive.
- The strip disappears when a right-hand panel is open, and can be hidden from its own toolbar.

## Install

```sh
dsh plugin --profile web add dsh-tabbar-native
```

Or add this repository's index as a plugin index source and install it from **Plugins → Discover** (prefer the jsDelivr mirror; if it is unavailable, use the GitHub raw URL):

```text
https://cdn.jsdelivr.net/gh/WentaoLi-Med/dsh-tabbar-native@main/index.json
```

Fallback: `https://raw.githubusercontent.com/WentaoLi-Med/dsh-tabbar-native/main/index.json`

## Compatibility

- DSH `>=0.2.3-alpha.2 <0.4.0-0`. Verified on 0.2.3-alpha.2, 0.2.3-alpha.4, 0.3.0-rc.4 and 0.3.0-rc.5 (tabs, switching, closing,
  reload restore, draft binding, narrow 390 px, dark theme, uninstall).
- Web UI only. The desktop app (`desktop` profile) is not supported: it is not tested and the `platform` is declared as `web`.

## Limitations

- The strip is rendered by DOM injection into the main column; a future layout change can require an update.
- Draft tabs are not persisted: reloading drops a draft that has no session yet.
- UI strings ship in Simplified Chinese and English only; there are no per-plugin settings.

## Development

```sh
npm pack --dry-run   # check the file list
node --check client.js
```

The release checklist and test matrix live with the plugin's own test instance; every DSH release is expected to
re-run the same smoke checks before the supported range is widened.

## License

MIT — see [LICENSE](LICENSE).
