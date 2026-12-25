/**
 * dsh-session-tabbar — browser-style session tabs for the DSH Web UI.
 *
 * One client half, no build step. It inserts one in-flow row at the top of the
 * conversation column (the same anchor the shipped conversation uses) and owns
 * nothing else: sidebars, composer, panels and session lifetime stay native.
 *
 * Design notes:
 * - In-flow insertion reserves space by itself; no overlay, no padding math.
 * - Status is read from `ctx.uiSession.sessionStatus` with the same visibility
 *   rule the sidebar uses (approval / plan-review / question).
 * - Closing a tab never archives, deletes or stops a session.
 */
window.__ModuleLoader__.load({
  id: 'dsh-tabbar-native',
  factory: (require) => {
    const React = require('react')

    const STORAGE_KEY = 'dsh-session-tabbar.v1'
    const DRAFT_ID = '@draft'
    // 剪枝前把上一份状态存这里：一次错误剪枝（会话列表短暂为空/不完整）不会永久丢失标签。
    const BACKUP_KEY = 'dsh-session-tabbar.v1.backup'
    const GLOBAL = '__dshSessionTabbar'
    const SOURCE = 'sessionTabbar'
    const VERSION = '0.1.14'
    const bridge = { menus: null, actions: null }

    const WORDS = {
      zh: {
        tabs: '会话标签',
        newSession: '新会话',
        close: '关闭标签',
        closeAll: '关闭全部标签',
        native: '隐藏标签栏',
        show: '显示标签栏',
        plugins: '插件',
        schedules: '日程',
        tasks: '任务板',
        memory: '记忆',
        sidebar: '侧栏',
        hint: '拖动排序 · 点击切换 · 中键关闭 · 右键菜单 · Ctrl/Cmd+Shift+T 恢复关闭的标签',
        menuClose: '关闭标签',
        menuCloseOthers: '关闭其他标签',
        menuCopyId: '复制会话 ID',
        menuArchive: '归档会话',
        archived: '已归档',
        archiveFailed: '归档失败（会话可能仍在运行）',
        menuReveal: '在左栏定位',
        copiedId: '已复制会话 ID',
        copyFailed: '复制失败',
        running: '运行中',
        question: '等待你回答',
        approval: '等待你授权',
        plan: '等待你确认计划',
        done: '已完成未读',
        idle: '空闲',
        loading: '连接中',
        archived: '已归档，先到左栏恢复',
      },
      en: {
        tabs: 'Session tabs',
        newSession: 'New session',
        close: 'Close tab',
        closeAll: 'Close all tabs',
        native: 'Hide tab bar',
        show: 'Show tab bar',
        plugins: 'Plugins',
        schedules: 'Schedules',
        tasks: 'Task board',
        memory: 'Memory',
        sidebar: 'Sidebar',
        hint: 'Drag to reorder · click to switch · middle-click to close · right-click for actions · Ctrl/Cmd+Shift+T reopens',
        menuClose: 'Close tab',
        menuCloseOthers: 'Close other tabs',
        menuCopyId: 'Copy session ID',
        menuArchive: 'Archive session',
        archived: 'Archived',
        archiveFailed: 'Archive failed (the session may still be running)',
        menuReveal: 'Reveal in sidebar',
        copiedId: 'Session ID copied',
        copyFailed: 'Copy failed',
        running: 'Running',
        question: 'Waiting for your answer',
        approval: 'Waiting for your approval',
        plan: 'Waiting for plan review',
        done: 'Finished, unread',
        idle: 'Idle',
        loading: 'Connecting',
        archived: 'Archived — restore it in the sidebar first',
      },
    }

    const CSS = `
[data-dsh-tabbar-column]{min-height:0}
.dtb-host{box-sizing:border-box;position:absolute;top:0;left:0;right:0;z-index:2;min-width:0;max-width:100%;
  display:flex;align-items:center;gap:6px;
  padding:0 10px;height:40px;color:var(--dsw-alias-label-primary);
  background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,var(--dsw-alias-bg-base));
  border-bottom:.5px solid var(--dsw-alias-border-l3);font-size:13px;line-height:20px;-webkit-app-region:no-drag}
.dtb-host[hidden]{display:none!important}
.dtb-list{display:flex;align-items:center;gap:4px;min-width:0;flex:1 1 auto;overflow-x:auto;scrollbar-width:none}
.dtb-list::-webkit-scrollbar{display:none}
.dtb-tab{position:relative;display:flex;align-items:center;gap:6px;max-width:210px;min-width:78px;
  padding:0 6px 0 9px;height:28px;border-radius:8px;cursor:default;flex:0 0 auto;color:var(--dsw-alias-label-secondary)}
.dtb-tab:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent)}
.dtb-tab:active{background:color-mix(in srgb,var(--dsw-alias-label-primary) 14%,transparent)}
.dtb-tab[data-active=true]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);
  box-shadow:0 0 0 .5px var(--dsw-alias-border-l2) inset}
.dtb-dot{width:12px;flex:0 0 auto;text-align:center;font-size:12px;color:var(--dsw-alias-state-idle-primary,var(--dsw-alias-label-tertiary))}
.dtb-dot[data-status=idle]{opacity:.55}
.dtb-dot[data-status=running]{color:var(--dsw-alias-state-business-primary);animation:dtb-pulse 1.6s ease-in-out infinite}
.dtb-dot[data-status=question]{color:var(--dsw-alias-state-warn-primary,var(--dsw-alias-label-secondary))}
.dtb-dot[data-status=approval]{color:var(--dsw-alias-state-error-primary,var(--dsw-alias-state-warn-primary));font-weight:700}
.dtb-dot[data-status=plan]{color:var(--dsw-alias-state-warn-primary,var(--dsw-alias-label-secondary))}
.dtb-dot[data-status=done]{color:var(--dsw-alias-state-success-primary)}
.dtb-dot[data-status=loading]{color:var(--dsw-alias-label-tertiary)}
@keyframes dtb-pulse{0%,100%{opacity:1}50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.dtb-dot[data-status=running]{animation:none}}
.dtb-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px}
.dtb-close{display:flex;align-items:center;justify-content:center;width:18px;height:18px;border:0;border-radius:5px;
  background:transparent;color:inherit;opacity:.55;cursor:pointer;padding:0;font-size:12px;line-height:1}
.dtb-close:hover{opacity:1;background:color-mix(in srgb,var(--dsw-alias-label-primary) 12%,transparent)}
.dtb-icon{display:flex;align-items:center;justify-content:center;width:26px;height:26px;border:0;border-radius:7px;
  background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;padding:0;flex:0 0 auto}
.dtb-icon:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 10%,transparent);color:var(--dsw-alias-label-primary)}
.dtb-icon[data-on=true]{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.dtb-icon svg{width:15px;height:15px}
.dtb-sep{width:1px;height:18px;background:var(--dsw-alias-border-l3);margin:0 4px;flex:0 0 auto}
.dtb-tools{display:flex;align-items:center;gap:2px;flex:0 0 auto}
`

    function readState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return { version: 1, enabled: true, ids: [], active: null, closed: [] }
        const parsed = JSON.parse(raw)
        return {
          version: 1,
          enabled: parsed.enabled !== false,
          ids: Array.isArray(parsed.ids) ? [...new Set(parsed.ids.filter((id) => typeof id === 'string' && id))] : [],
          active: typeof parsed.active === 'string' ? parsed.active : null,
          closed: Array.isArray(parsed.closed) ? parsed.closed.filter((id) => typeof id === 'string') : [],
        }
      } catch (_) {
        return { version: 1, enabled: true, ids: [], active: null, closed: [] }
      }
    }

    // 主键被写成空列表时，尝试用备份把标签找回来（只补 ids，其它字段以主键为准）。
    function heal(state) {
      if (state.ids.length > 0) return state
      try {
        const raw = localStorage.getItem(BACKUP_KEY)
        if (!raw) return state
        const saved = JSON.parse(raw)
        const ids = Array.isArray(saved && saved.ids)
          ? saved.ids.filter((id) => typeof id === 'string' && id)
          : []
        if (ids.length === 0) return state
        return {
          ...state,
          ids: [...new Set(ids)],
          active: state.active !== null ? state.active : (typeof (saved && saved.active) === 'string' ? saved.active : null),
        }
      } catch (_) {
        return state
      }
    }

    function writeState(state) {
      try {
        // 标签变少（尤其是被剪成空）之前，先把旧值留一份。
        const previous = localStorage.getItem(STORAGE_KEY)
        if (previous !== null && state.ids.length === 0) localStorage.setItem(BACKUP_KEY, previous)
        else if (previous !== null) {
          try {
            const old = JSON.parse(previous)
            if (Array.isArray(old && old.ids) && old.ids.length > state.ids.length) {
              localStorage.setItem(BACKUP_KEY, previous)
            }
          } catch (_) {}
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          version: 1,
          enabled: state.enabled,
          ids: state.ids,
          active: state.active,
          closed: state.closed.slice(-20),
        }))
      } catch (_) {}
    }

    function apply(ctx) {
      try { window[GLOBAL]?.dispose?.() } catch (_) {}
      if (window[GLOBAL]) return
      try {
        ctx.effect(() => install(ctx), 'dsh-tabbar-native: top strip')
      } catch (error) {
        try { window[GLOBAL]?.dispose?.() } catch (_) {}
        ctx.logger?.warn?.('Session tab bar could not attach; native UI remains available: ' + String(error))
      }
      // Registered at apply level: ctx.inject inside an effect callback loops.
      ctx.inject(['contextMenus'], (scope) => {
        const menus = scope.contextMenus
        bridge.menus = menus
        const off = menus.register({
          id: 'dsh-tabbar-native:tab',
          target: 'sessionTab',
          order: 10,
          resolve: (value) => (bridge.actions ? bridge.actions(value.sessionId) : []),
        })
        return () => {
          bridge.menus = null
          bridge.actions = null
          off()
        }
      })
    }

    function install(ctx) {
      let alive = true
      let padTarget = null
      const missingStreak = {}
      const state = heal(readState())
      // 草稿标签：+ 建出来、还没有 sessionId 的那一个，落成真会话后自动换绑
      state.draft = null
      const cells = new Map()
      let host = null
      let list = null
      let tools = null
      let style = null
      let keyListener = null
      let observer = null
      let observedPanel = null
      let safety = null
      let timer = null
      let lastSignature = ''
      let lastActive = null
      let mainSlot = null
      let syncing = false
      let syncQueued = false
      let reentries = 0
      const refs = new Map()
      const retaining = new Set()
      // Closing the ACTIVE tab cannot rely on the store: until the app finishes
      // switching away, currentId() still reports the closed session, and the
      // auto-add below puts the tab straight back ("close does nothing").
      const suppressed = new Map()
      let msSync = 0, msPaint = 0, msObs = 0
      let slotDispose = null

      const localeId = () => {
        try {
          // getLocale() returns a LocaleSnapshot: { active, locales, revision } — NOT a flat id.
          const snap = ctx.locale.getLocale()
          const id = (snap && snap.active) || document.documentElement.lang || 'en'
          return String(id).toLowerCase()
        } catch (_) { return 'en' }
      }
      const locale = () => (localeId().startsWith('zh') ? WORDS.zh : WORDS.en)
      const t = (key) => locale()[key] || key

      const sessions = () => ctx.sessions.list.getSnapshot()
      const statuses = () => ctx.uiSession.sessionStatus.getSnapshot()
      const panelInfo = () => ctx.layout.panelInfo.getSnapshot()
      const archivedIds = () => {
        try { return ctx.workspaces.list.getSnapshot().archivedSessionIds || [] } catch (_) { return [] }
      }

      function currentId(snapshot) {
        const byId = snapshot.byId || {}
        for (const id of Object.keys(byId)) {
          if ((byId[id].retainedBy?.mainView ?? 0) > 0) return id
        }
        return undefined
      }

      function pendingKind(id) {
        try {
          const pending = statuses().get(id)?.pendingInteraction
          if (!pending) return undefined
          const kind = pending.kind
          if (kind === 'approval' || kind === 'plan-review' || kind === 'question') return kind
          return undefined
        } catch (_) { return undefined }
      }

      function statusOf(id) {
        try {
          const live = statuses().get(id)
          if (live?.pendingInteraction) {
            const kind = pendingKind(id)
            if (kind === 'approval') return 'approval'
            if (kind === 'plan-review') return 'plan'
            if (kind === 'question') return 'question'
            return 'question'
          }
          if (live?.running || sessions().byId[id]?.running) return 'running'
          if (live?.completionUnread) return 'done'
          return sessions().byId[id] ? 'idle' : 'loading'
        } catch (error) { console.warn('[tabbar] status error ' + id + ' ' + String(error)); return 'idle' }
      }

      function titleOf(id) {
        const row = sessions().byId[id]
        if (!row) return id
        if (row.blank) return t('newSession')
        return row.displayTitle || row.title || id
      }

      // Keeping a tab warm is the point of a tab bar: without a retained reference
      // the app drops the session when you switch away, so switching back re-fetches
      // the transcript. Cost: every retained session stays live.
      function retain(id) {
        // `ctx.sessions.retain` notifies subscribers synchronously, re-entering sync()
        // before refs.set(): claim the id first or the recursion overflows the stack.
        if (refs.has(id) || retaining.has(id)) return
        retaining.add(id)
        try {
          const ref = ctx.sessions.retain(id, { source: SOURCE })
          if (ref) refs.set(id, ref)
          ref?.ready?.catch?.(() => {})
        } catch (_) {}
        finally { retaining.delete(id) }
      }

      function release(id) {
        const ref = refs.get(id)
        refs.delete(id)
        retaining.delete(id)
        try { ref?.release?.() } catch (_) {}
      }

      function releaseAll() {
        for (const id of [...refs.keys()]) release(id)
      }

      let lastPersisted = ''
      function isSuppressed(id) {
        const until = suppressed.get(id)
        if (until === undefined) return false
        if (Date.now() > until) { suppressed.delete(id); return false }
        return true
      }

      function persist(force) {
        // The session store publishes many snapshots during one switch; writing the
        // same bytes to localStorage each time is pure main-thread cost.
        const shot = JSON.stringify([state.enabled, state.ids, state.active, state.closed])
        if (!force && shot === lastPersisted) return
        lastPersisted = shot
        writeState(state)
      }

      let pendingActive = null
      function navigate(id) {
        // 不要因为会话还没进 byId 就放弃：切到未加载的会话正是标签栏存在的意义。
        if (!id) return false
        if (state.draft) { state.draft = null; lastSignature = '' }
        if (id === state.active) return true
        // Optimistic highlight: the store only reports the new mainView after the
        // switch completes (~0.4-1s), so waiting for it looks like a dead click.
        pendingActive = { id, until: Date.now() + 2000 }
        state.active = id
        lastSignature = ''
        paint()
        try { ctx.uiWorkspace.openSession(id); return true } catch (error) {
          console.warn('[tabbar] navigate failed', id, 'service=' + (ctx.uiWorkspace ? 'yes' : 'no'), String(error))
          pendingActive = null
          return false
        }
      }

      function sync() {
        if (!alive) return
        // Reentrancy guard: subscriptions fire synchronously from inside the store
        // mutations made below (navigate). Without it, a burst of tabs recurses and
        // overflows the stack; a queued rerun keeps the last state.
        if (syncing) { reentries += 1; syncQueued = true; return }
        syncing = true
        const syncT0 = performance.now()
        try {
          const snapshot = sessions()
          const id = currentId(snapshot)
          if (snapshot.phase === 'ready') {
            const archived = new Set(archivedIds())
            // 只剪「明确归档」的标签：alpha 的 byId 只含已加载会话，用它判存在会把未打开的标签误删。
            const kept = state.ids.filter((sid) => !archived.has(sid))
            if (kept.length !== state.ids.length) { state.ids = kept; persist() }
          }
          if (id && state.enabled && !state.ids.includes(id) && !isSuppressed(id)) {
            state.ids.push(id)
            if (state.draft) state.draft = null
            persist()
          }
          // 草稿换绑：草稿区可能复用工作区里已有的空白会话（它一开始就是真 id，不会走上面的
          // push 分支），所以用「该会话开始跑」或「不再是空白会话」作为用户已经发出的信号。
          if (state.draft && id) {
            const row = sessions().byId[id]
            const live = statuses().get(id)
            if (row && (!row.blank || live?.running)) {
              if (!state.ids.includes(id)) state.ids.push(id)
              state.active = id
              state.draft = null
              persist()
            }
          }
          if (state.draft && Date.now() - state.draft.at > 120000) state.draft = null
          if (id && pendingActive) {
            if (id === pendingActive.id) pendingActive = null
            else if (Date.now() > pendingActive.until) pendingActive = null
          }
          if (pendingActive) { if (state.active !== pendingActive.id) { state.active = pendingActive.id; persist() } }
          else if (id && id !== state.active) { state.active = id; persist() }
          if (state.enabled) {
            for (const sid of state.ids) retain(sid)
            for (const sid of [...refs.keys()]) if (!state.ids.includes(sid)) release(sid)
          }
        } finally {
          syncing = false
          msSync += performance.now() - syncT0
        }
        schedule()
        if (syncQueued) { syncQueued = false; sync() }
      }

      function schedule() {
        if (!alive || timer !== null) return
        timer = setTimeout(() => { timer = null; paint() }, 16)
      }

      function icon(path, label, handler, extra) {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'dtb-icon'
        button.title = label
        button.setAttribute('aria-label', label)
        if (extra) for (const key of Object.keys(extra)) button.dataset[key] = String(extra[key])
        button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`
        button.addEventListener('click', (event) => { event.preventDefault(); handler() })
        return button
      }

      function build() {
        host = document.createElement('div')
        host.className = 'dtb-host'
        host.setAttribute('role', 'tablist')
        host.setAttribute('data-dsh-tabbar', '')

        list = document.createElement('div')
        list.className = 'dtb-list'

        const add = icon('<path d="M12 5v14M5 12h14"/>', t('newSession'), () => {
          // clearPreviousDraft：startSession 只有带上 draft 选项才会真的初始化草稿区，
          // 否则它只是把主区切到工作区根、不产生任何可挂标签的会话。
          try { ctx.uiWorkspace.startSession(undefined, { clearPreviousDraft: true }) } catch (_) {}
          state.draft = { at: Date.now() }
          lastSignature = ''
          paint()
        }, { action: 'new' })

        tools = document.createElement('div')
        tools.className = 'dtb-tools'
        const panels = [
          ['plugins', '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'],
          ['task-board', '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16M16 4v16"/>'],
          ['schedules', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/>'],
          ['mnemon', '<path d="M12 3a4 4 0 0 1 4 4v1a4 4 0 0 1 0 8v1a4 4 0 0 1-8 0v-1a4 4 0 0 1 0-8V7a4 4 0 0 1 4-4Z"/><path d="M12 7v10"/>'],
        ]
        for (const [key, path] of panels) {
          const button = icon(path, t(key === 'task-board' ? 'tasks' : key === 'plugins' ? 'plugins' : key === 'schedules' ? 'schedules' : 'memory'), () => {
            try { ctx.layout.selectPanel(panelInfo().activePanelId === key ? null : key) } catch (_) {}
          }, { panel: key })
          tools.append(button)
        }
        tools.append(Object.assign(document.createElement('span'), { className: 'dtb-sep' }))
        tools.append(icon('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>', t('sidebar'), () => {
          try { ctx.layout.toggleSidebar() } catch (_) {}
        }, { action: 'sidebar' }))

        host.append(list, add, tools)

        keyListener = (event) => {
          if (event.isComposing || event.keyCode === 229) return
          if ((event.metaKey || event.ctrlKey) && event.shiftKey && String(event.key).toLowerCase() === 't') {
            event.preventDefault()
            while (state.closed.length) {
              const id = state.closed.pop()
              if (!sessions().byId[id]) continue
              if (!state.ids.includes(id)) state.ids.push(id)
              persist()
              navigate(id)
              sync()
              break
            }
          }
        }
        // Listen on the window: the strip itself is not focusable, so a listener on
        // the host only worked after a button inside it had taken focus.
        window.addEventListener('keydown', keyListener)
        host.addEventListener('auxclick', (event) => {
          if (event.button !== 1) return
          const cell = event.target.closest('[data-tab-id]')
          if (cell) { event.preventDefault(); closeTab(cell.getAttribute('data-tab-id')) }
        })
        let dragging = null
        host.addEventListener('dragstart', (event) => {
          const cell = event.target.closest('[data-tab-id]')
          if (!cell) return
          dragging = cell.getAttribute('data-tab-id')
          event.dataTransfer?.setData('text/plain', dragging)
          event.dataTransfer.effectAllowed = 'move'
        })
        host.addEventListener('dragover', (event) => {
          if (dragging && event.target.closest('[data-tab-id]')) event.preventDefault()
        })
        host.addEventListener('drop', (event) => {
          const cell = event.target.closest('[data-tab-id]')
          if (!dragging || !cell) return
          event.preventDefault()
          const target = cell.getAttribute('data-tab-id')
          if (target === dragging) { dragging = null; return }
          const from = state.ids.indexOf(dragging)
          const to = state.ids.indexOf(target)
          if (from < 0 || to < 0) { dragging = null; return }
          state.ids.splice(from, 1)
          state.ids.splice(to, 0, dragging)
          persist()
          dragging = null
          schedule()
        })
        host.addEventListener('dragend', () => { dragging = null })
      }

      function closeTab(id) {
        if (id === DRAFT_ID) {
          state.draft = null
          lastSignature = ''
          paint()
          return
        }
        const index = state.ids.indexOf(id)
        if (index < 0) return
        suppressed.set(id, Date.now() + 4000)
        state.ids.splice(index, 1)
        state.closed.push(id)
        state.closed = state.closed.slice(-20)
        persist(true)
        release(id)
        if (state.active === id) {
          const next = state.ids[Math.min(index, state.ids.length - 1)]
          if (next) navigate(next)
          else { state.active = null; try { ctx.uiWorkspace.startSession() } catch (_) {} }
        }
        persist()
        schedule()
      }

      function closeOthers(keep) {
        for (const id of [...state.ids]) if (id !== keep) release(id)
        state.ids = state.ids.filter((id) => id === keep)
        persist()
        navigate(keep)
        schedule()
      }

      function revealInSidebar(id) {
        navigate(id)
        try {
          if (document.querySelector('[data-sidebar-collapsed]')) ctx.layout.toggleSidebar()
        } catch (_) {}
      }

      async function archiveSession(id) {
        try {
          await ctx.uiWorkspace.archiveSession(id, {})
          bridge.menus?.notify?.(t('archived'), true)
          closeTab(id)
        } catch (error) {
          bridge.menus?.notify?.(t('archiveFailed'), false)
        }
      }

      function tabActions(id) {
        const open = state.ids.includes(id)
        return [
          { id: 'close', label: t('menuClose'), disabled: !open, run: () => closeTab(id) },
          { id: 'closeOthers', label: t('menuCloseOthers'), disabled: state.ids.length < 2, run: () => closeOthers(id) },
          {
            id: 'copyId',
            label: t('menuCopyId'),
            separatorBefore: true,
            run: async () => {
              try {
                await navigator.clipboard.writeText(id)
                bridge.menus?.notify?.(t('copiedId'), true)
              } catch (_) {
                bridge.menus?.notify?.(t('copyFailed'), false)
              }
            },
          },
          { id: 'reveal', label: t('menuReveal'), run: () => revealInSidebar(id) },
          { id: 'archive', label: t('menuArchive'), separatorBefore: true, run: () => archiveSession(id) },
        ]
      }

      bridge.actions = tabActions

      function cellFor(id) {
        let cell = cells.get(id)
        if (cell) return cell
        cell = document.createElement('div')
        cell.className = 'dtb-tab'
        cell.draggable = true
        cell.setAttribute('role', 'tab')
        cell.setAttribute('data-tab-id', id)
        const dot = document.createElement('span')
        dot.className = 'dtb-dot'
        dot.setAttribute('aria-hidden', 'true')
        const title = document.createElement('span')
        title.className = 'dtb-title'
        const close = document.createElement('button')
        close.type = 'button'
        close.className = 'dtb-close'
        close.textContent = '×'
        cell.append(dot, title, close)
        cell.addEventListener('click', (event) => {
          if (event.target.closest('.dtb-close')) return
          if (id === DRAFT_ID) {
            try { ctx.uiWorkspace.startSession(undefined, { clearPreviousDraft: true }) } catch (_) {}
            return
          }
          navigate(id)
        })
        cell.addEventListener('contextmenu', (event) => {
          if (id === DRAFT_ID) return
          if (!bridge.menus) return
          event.preventDefault()
          try {
            bridge.menus.open(
              { kind: 'sessionTab', value: { sessionId: id, title: titleOf(id) } },
              { x: event.clientX, y: event.clientY },
            )
          } catch (_) {}
        })
        close.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); closeTab(id) })
        cells.set(id, { cell, dot, title, close })
        return cells.get(id)
      }

      const GLYPH = { running: '●', question: '?', approval: '!', plan: '?', done: '✓', idle: '·', loading: '…' }

      function paint() {
        if (!alive || !host) return
        const paintT0 = performance.now()
        try { paintBody(paintT0) } finally { msPaint += performance.now() - paintT0 }
      }

      function paintBody(paintT0) {
        mount()
        const enabled = state.enabled
        const visible = enabled && panelInfo().activePanelId === null
        if (host.hidden !== !visible) { host.hidden = !visible; padColumn(padTarget, visible) }
        if (!visible) { syncTools(-1); return }
        const rows = state.ids.map((id) => ({ id, title: titleOf(id), status: statusOf(id) }))
        if (state.draft) rows.push({ id: DRAFT_ID, title: t('newSession'), status: 'idle' })
        const activeId = state.draft ? DRAFT_ID : state.active
        const signature = JSON.stringify([enabled, rows, activeId])
        if (signature !== lastSignature) {
          lastSignature = signature
          const keep = new Set(rows.map((row) => row.id))
          for (const [id, cell] of cells) if (!keep.has(id)) { cell.cell.remove(); cells.delete(id) }
          let cursor = list.firstChild
          for (const row of rows) {
            const cell = cellFor(row.id)
            if (cell.cell.dataset.active !== String(row.id === activeId)) {
              cell.cell.dataset.active = String(row.id === activeId)
              cell.cell.setAttribute('aria-selected', String(row.id === activeId))
            }
            const label = `${row.title} — ${t(row.status)}`
            if (cell.cell.getAttribute('aria-label') !== label) {
              cell.cell.setAttribute('aria-label', label)
              cell.cell.title = label
            }
            if (cell.dot.dataset.status !== row.status) cell.dot.dataset.status = row.status
            const glyph = GLYPH[row.status] || '·'
            if (cell.dot.textContent !== glyph) cell.dot.textContent = glyph
            if (cell.title.textContent !== row.title) cell.title.textContent = row.title
            const closeLabel = `${t('close')}: ${row.title}`
            if (cell.close.getAttribute('aria-label') !== closeLabel) {
              cell.close.setAttribute('aria-label', closeLabel)
              cell.close.title = closeLabel
            }
            if (cell.cell !== cursor) list.insertBefore(cell.cell, cursor)
            cursor = cell.cell.nextSibling
          }
          if (activeId && lastActive !== activeId) {
            lastActive = activeId
            const cell = cells.get(activeId)
            cell?.cell.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
          }
          syncTools(panelInfo().activePanelId)
        } else {
          syncTools(panelInfo().activePanelId)
        }
      }

      function syncTools(activePanel) {
        if (!tools) return
        for (const button of tools.querySelectorAll('[data-panel]')) {
          const on = button.dataset.panel === activePanel
          if (button.dataset.on !== String(on)) button.dataset.on = String(on)
        }
      }

      // The strip floats over a 40px top padding owned by this plugin. An earlier
      // version instead forced styles onto the app's main child, which made every
      // session switch re-layout the whole transcript (~+200ms first paint).
      function padColumn(column, on) {
        if (!column) return
        // 幂等：基准值存在节点自身 dataset 上，重复调用/列重建都不会把 40px 叠加上去。
        if (!column.dataset.tabbarBasePad) {
          column.dataset.tabbarBasePad = String(parseFloat(getComputedStyle(column).paddingTop) || 0)
          column.dataset.tabbarBasePos = getComputedStyle(column).position
        }
        const base = parseFloat(column.dataset.tabbarBasePad) || 0
        if (on) {
          const want = base + 40 + 'px'
          if (column.style.paddingTop !== want) column.style.paddingTop = want
          if (column.dataset.tabbarBasePos === 'static') column.style.position = 'relative'
          column.setAttribute('data-dsh-tabbar-column', '')
        } else if (column.hasAttribute('data-dsh-tabbar-column')) {
          column.style.paddingTop = base ? base + 'px' : ''
          if (column.dataset.tabbarBasePos === 'static') column.style.position = ''
          column.removeAttribute('data-dsh-tabbar-column')
        }
      }

      function mount() {
        const slot = document.querySelector('#root [data-slot="main"]') || document.querySelector('[data-slot="main"]')
        if (!slot || !slot.parentElement) return
        let column = slot.parentElement
        while (column.hasAttribute('data-slot') && column.parentElement) column = column.parentElement
        if (!host) build()
        if (host.parentElement !== column) column.insertBefore(host, column.firstChild)
        if (padTarget !== column) { if (padTarget) padColumn(padTarget, false); padTarget = column }
        if (observedPanel !== column) {
          try { observer?.disconnect() } catch (_) {}
          observedPanel = column
          try { observer?.observe(column, { childList: true }) } catch (_) {}
        }
        padColumn(column, !host.hidden)
        mainSlot = slot
      }

      function dispose() {
        if (!alive) return
        alive = false
        if (timer !== null) clearTimeout(timer)
        if (safety !== null) clearInterval(safety)
        if (keyListener) window.removeEventListener('keydown', keyListener)
        observer?.disconnect()
        style?.remove()
        host?.remove()
        padColumn(padTarget, false)
        padTarget = null
        mainSlot?.removeAttribute?.('data-dsh-tabbar-column')
        document.querySelectorAll('[data-dsh-tabbar-column]').forEach((node) => node.removeAttribute('data-dsh-tabbar-column'))
        document.querySelectorAll('[data-dsh-tabbar-main]').forEach((node) => node.removeAttribute('data-dsh-tabbar-main'))
        cells.clear()
        releaseAll()
        slotDispose?.()
        if (window[GLOBAL] === global) delete window[GLOBAL]
      }

      style = document.createElement('style')
      style.setAttribute('data-plugin', 'dsh-tabbar-native')
      style.textContent = CSS
      document.head.append(style)

      // Observe ONLY the panel that hosts the strip. A body-wide `subtree` observer
      // made every app DOM mutation pay record bookkeeping, which measurably slowed
      // each session switch (~+300ms to first paint). Store subscriptions already
      // drive normal repaints; this observer just notices the strip being detached.
      observer = new MutationObserver(() => {
        if (!alive) return
        try {
          if (!host || !host.isConnected) { try { mount() } catch (_) {} }
          schedule()
        } catch (_) {}
      })
      observedPanel = null // force the next mount() to attach this observer
      safety = setInterval(() => {
        if (!alive) return
        try {
          if (!host || !host.isConnected) { mount(); paint() }
          else if (panelInfo().activePanelId === null && host.hidden && state.enabled) { lastSignature = ''; paint() }
        } catch (_) {}
      }, 1000)

      let offLocale = null
      try { offLocale = ctx.locale.subscribe?.(() => { try { schedule() } catch (_) {} }) } catch (_) {}
      const disposers = [
        offLocale,
        ctx.sessions.list.subscribe(sync),
        ctx.uiSession.sessionStatus.subscribe(sync),
        ctx.workspaces.list.subscribe(sync),
        ctx.layout.panelInfo.subscribe(schedule),
      ]

      slotDispose = ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
        name: 'sidebar.footer.action',
        id: 'session-tabbar:toggle',
        order: 81,
      }, function Toggle() {
        const [, bump] = React.useState(0)
        React.useEffect(() => {
          const off = ctx.layout.panelInfo.subscribe(() => bump((n) => n + 1))
          return () => off()
        }, [])
        const enabled = state.enabled
        const label = enabled ? t('native') : t('show')
        return React.createElement('button', {
          type: 'button',
          'aria-label': label,
          'aria-pressed': enabled,
          title: label,
          className: 'dtb-icon',
          style: { margin: '0 2px' },
          onClick: () => {
            state.enabled = !state.enabled
            persist()
            lastSignature = ''
            schedule()
            bump((n) => n + 1)
          },
        }, React.createElement('svg', {
          viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7,
          strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
        },
          React.createElement('rect', { x: 3, y: 4, width: 18, height: 16, rx: 2 }),
          React.createElement('path', { d: 'M3 9h18M9 9v11' })))
      }))

      const global = {
        version: VERSION,
        snapshot: () => ({
          locale: localeId(),
          stats: { reentries, msSync: Math.round(msSync), msPaint: Math.round(msPaint), msObs: Math.round(msObs) },
          enabled: state.enabled,
          ids: state.ids.slice(),
          active: state.active,
          panel: panelInfo().activePanelId,
          rows: state.ids.map((id) => ({ id, title: titleOf(id), status: statusOf(id), pending: pendingKind(id) ?? null })),
          dom: { host: !!host, hidden: host ? host.hidden : null, cells: cells.size },
          retained: refs.size,
        }),
        dispose,
      }
      window[GLOBAL] = global

      sync()
      paint()

      return () => {
        for (const off of disposers) { try { off?.() } catch (_) {} }
        dispose()
      }
    }

    return { apply, inject: ['slots', 'sessions', 'uiSession', 'uiSession.sessionStatus', 'uiWorkspace', 'layout', 'workspaces', 'locale'] }
  },
})
