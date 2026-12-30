# Testing and release checklist

Every DSH release re-runs the same manual matrix on a clean profile before the supported range is widened.
The automated checks run on every push and pull request:

```sh
npm run check        # node --check client.js && node scripts/validate.mjs
npm pack --dry-run   # inspect the files that would be published
```

`validate.mjs` checks that `package.json`, `client.js` (`VERSION`), `index.json` (latest version, `engines.dsh`,
icon path) and the files shipped in the tarball agree with each other.

## Manual smoke (run per DSH version)

Use a throwaway `DSH_HOME` so the production profile is never touched:

```sh
export DSH_HOME=/tmp/dsh-tabbar-smoke
dsh --profile smoke --from-default-profile web --dump-config > /dev/null
dsh plugin --profile smoke add dsh-tabbar-native
dsh --profile smoke --no-open --host 127.0.0.1 --port 3099
```

Open the printed URL and check:

1. Choose a workspace, open two sessions. The strip appears at the top of the conversation column with one tab per
   opened session and a status dot on each tab.
2. Click a tab to switch; close a tab with `×` and with middle-click; drag to reorder; right-click a tab and check
   close, close others, copy session ID, reveal in sidebar and archive.
3. Close a tab, move focus anywhere (for example click in the sidebar) and press `Ctrl/Cmd+Shift+T`: the most
   recently closed tab returns.
4. Click `+`: a draft tab appears immediately. Send a first message to bind it to a real session. Reload: tab
   order, closed set, active tab and visibility are restored; an unbound draft is dropped.
5. Open a right-hand panel: the strip hides. Use the toggle at the bottom of the sidebar to hide/show it; the
   choice survives a reload.
6. Resize to 390 px wide and switch to dark theme: the strip stays usable (tab titles ellipsize) and readable.
7. Uninstall: `dsh plugin --profile smoke remove dsh-tabbar-native`. The strip is gone, the row is gone from
   `dsh --profile smoke --dump-config`, and sessions in the sidebar are unchanged.

Record each run here (version, date, result):

| DSH version | Date | Result |
|---|---|---|
| 0.2.3-alpha.2 | 2026-12-07 | pass (tabs, switch, close, reload, 390 px, dark, uninstall) |
| 0.2.3-alpha.4 | 2026-12-14 | pass |
| 0.3.0-rc.4 | 2026-12-23 | pass |
| 0.3.0-rc.5 | 2026-12-25 | fresh-profile install from npm; mount, tabs, close/reopen, reload, hide toggle, dark, 390 px, uninstall pass |
| 0.4.0-rc.2 | 2026-12-30 | fresh isolated profile, npm 0.1.15: mount, version 0.1.15, 3 tabs, close/reopen shortcut (focus body + sidebar), hide toggle, reload restore, 390 px; no console or page errors |

The 0.3.0-rc.5 run on 2026-12-25 was automated with a throwaway Chromium (Playwright) against a fresh profile
installed from npm.
