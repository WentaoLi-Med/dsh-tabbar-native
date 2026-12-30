# dsh-tabbar-native

English | [简体中文](README.zh-CN.md)

Browser-style session tabs for the DeepSeek Harness (DSH) Web UI. One tab per session at the top of the app:
switch by click, reorder by drag, close a tab without archiving or stopping the session.

![Session tab bar with three tabs at the top of the DSH Web UI](https://cdn.jsdelivr.net/gh/WentaoLi-Med/dsh-tabbar-native@main/docs/screenshots/light.png)

The strip is inserted in-flow at the top of the conversation column, so it reserves its own space instead of
overlaying content. It is a view over DSH's native session store: the tab set follows the native session list,
the active tab follows the current session, switching keeps the native session retained instead of re-fetching
its transcript, and closing a tab never touches the session itself.

## Features

- Live status dot per tab: running, waiting for a question, waiting for approval, plan review, finished in background.
- `+` opens a draft tab immediately; it binds to the session when the first message is sent.
- Tabs persist across reloads (order, closed set, active tab and visibility); a draft tab is intentionally transient.
- Click switches, `×` or middle-click closes, drag reorders. The tab context menu offers close, close others, copy
  session ID, reveal in sidebar and archive. `Ctrl/Cmd+Shift+T` reopens the most recently closed tab.
- The right side of the strip has shortcut buttons for the Plugins, Task board, Automations and Memory panels and
  for toggling the sidebar; they act only when the matching panel or plugin is available.
- The strip hides while a right-hand panel is open. To turn it off (or back on), use the toggle at the bottom of
  the sidebar.

## Install

```sh
dsh plugin --profile web add dsh-tabbar-native
```

Or add this repository's index as a plugin index source and install it from **Plugins → Discover** (prefer the
jsDelivr mirror; if it is unavailable, use the GitHub raw URL):

```text
https://cdn.jsdelivr.net/gh/WentaoLi-Med/dsh-tabbar-native@main/index.json
```

Fallback: `https://raw.githubusercontent.com/WentaoLi-Med/dsh-tabbar-native/main/index.json`

## Uninstall

```sh
dsh plugin --profile web remove dsh-tabbar-native
```

Removing the package also removes its row from the profile's bundle list. Installing, disabling or removing the
tab bar does not change any session, transcript or sidebar state.

## Compatibility

- DSH `>=0.3.0-rc.5 <0.5.0-0`. Verified on 0.3.0-rc.5 on 2026-12-25 from a fresh profile installed from npm
  (mount, tabs, close/reopen, reload, hide toggle, dark theme, 390 px, uninstall). Re-checked on 0.4.0-rc.2 on
  2026-12-29 in an isolated profile (mount, version, tab open/switch, UI smoke, no console or page errors).
- Web UI only. The desktop app (`desktop` profile) is not supported: it is not tested and `platform` is declared `web`.

## Limitations

- The strip is inserted into the conversation column's DOM; a future layout change can require an update.
- Draft tabs are not persisted: reloading drops a draft that has no session yet.
- UI strings ship in Simplified Chinese and English only; there are no per-plugin settings.

## Feedback

Issues and ideas are welcome: <https://github.com/WentaoLi-Med/dsh-tabbar-native/issues/new/choose>

Bug reports, DSH compatibility problems and feature requests each have a template. Please include your DSH
version (`dsh --version`) and the steps that reproduce the problem — that is usually all it takes to fix it.
What the next version changes is driven by what real use turns up.

## Development

```sh
node --check client.js
node scripts/validate.mjs   # manifest / index.json / version consistency
npm pack --dry-run          # check the file list
```

The test matrix and release checklist live in [TESTING.md](TESTING.md); GitHub Actions runs the syntax and
manifest checks on every push and pull request.

## License

MIT — see [LICENSE](LICENSE).
