---
status: design-intent
task: task-20261119T031644
---

# station 版面重新設計 — Index

**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `spend[stage].subagents.types` | A | B | `{ [agentType: string]: { usd: number, n: number, models: { [model: string]: { input, output, cacheRead, cacheWrite } } } }`，`cacheWrite` 是 token 數（`cacheWrite5m + cacheWrite1h`）；`agentType` 經 `agentTypeKey`（`lib/usage.js`）正規化，沒有類型是 `'unknown'` |
| `spend[stage].subagents.dispatches` | A | B | `Array<{ type: string, model: string\|null, usd: number, ms: number\|null }>`，依 usd 由大到小，最多 `DISPATCH_CAP` = 40 筆 |
| `lib/review.js` `reviewData` | B | C | `reviewData(roots: string[], opts?: { now?: number }) → { tasks: ReviewTask[], versions: Array<{ version: string, date: number }>, metrics: Array<{ key: string, label: string, agg: 'median'\|'mean'\|'sum', unit: 'usd'\|'ms'\|'n' }>, missing: string[] }` |
| `METRICS` | B | H | 不匯出；只經 `reviewData().metrics` 取得，H 讀 key／label／agg／unit，不自己另定一份 |
| `station-ui/src/components/Review.tsx` | H | L | 只讀：回顧頁根 `data-block="review"`；六個子分頁 ready 選擇器 `rv-overview`、`rv-dashboard`、`rv-explore`、`rv-spend`、`rv-weekly`、`rv-health` |
| `ReviewTask` | B | C, H, I | `{ task: string, project: string, tier: string\|null, route: string[], version: string\|null, started: number, ended: number\|null, usd: number, priced: boolean, ms: number, gateWaitMs: number|null, backs: number, sessions: string[], stages: Array<{ stage: string, ms: number, usd: number, mainUsd: number, agentUsd: number, types: { [agentType: string]: number } }> }`；同一 task 多個 session 合成一筆；`priced: false` 表示沒量到花費（`usd` 為 0，不進中位數）；`metrics[].key` 一律是 `ReviewTask` 上同名的數字欄位，件數用 `tasks.length`；`missing` 是畫面直接顯示的中文標籤 |
| `GET /station/review.json` | C | H, I | 回 `reviewData(roots)` 的 JSON；不進 3 秒輪詢的 station-data |
| `GET /station/files/tree` | C | F1, G, J2 | `?project=<pkey>&mode=changes\|flat\|path\|tree&scope=worktree\|session:<id>\|commit:<sha>&path=<rel>` → `{ entries: Array<{ path: string, kind: 'file'\|'dir', status: 'M'\|'A'\|'D'\|'R'\|null, add: number\|null, del: number\|null, claimedBy: string\|null }> }` |
| `GET /station/files/read` | C | G, J2 | `?project&path` → `{ path, size: number, binary: boolean, tooBig: boolean, text: string\|null, claimedBy: string\|null }`；只許 git 追蹤的檔、不含 `..`、超過 `FILE_MAX` = 2 MB 時 `tooBig: true, text: null` |
| `GET /station/files/diff` | C | F1, G, J2 | `?project&path&scope` → `{ path, hunks: Array<{ oldStart: number, newStart: number, lines: string[] }> }`（`lines` 每行首字 `' '`、`'+'`、`'-'`） |
| `GET /station/files/download` | C | G, J2 | `?project&path` → 檔案原始位元組，`Content-Disposition: attachment` |
| `GET /station/files/search` | C | G | `?project&q&kind=name\|text` → `{ hits: Array<{ path: string, line: number\|null, text: string\|null }> }`，最多 200 筆 |
| `POST /station/files/write` | C | G | form body `{ project, path, text, force?: boolean, nonce }`（照其他 POST 走 `formOf()` 驗 nonce） → `{ ok: true, savedAt: number }` \| `{ ok: false, reason: 'claimed', by: string }` \| `{ ok: false, reason: 'refused' }`，`ok: false` 也回 HTTP 200（`postForm` 丟掉非 2xx 的 body）；路徑在 `lib/remote.js` 的 LOCAL，配對手機一律 403 |
| `station-ui/src/lib/files.ts` | C | F1, G, J2 | 匯出下面五個函式與 `downloadHref`；五個函式都不丟例外，回 `Promise<Got<T>>`（`Got<T>` 見 `station-ui/src/lib/fetch.ts`），`T` 是上面路由的 JSON |
| `fetchTree` | C | F1, G, J2 | `fetchTree(q: { project: string, mode: 'changes'|'flat'|'path'|'tree', scope?: string, path?: string }) → Promise<Got<TreeResult>>`；`tree` 模式一次回一層 |
| `fetchRead` | C | G, J2 | `fetchRead(q: { project: string, path: string }) → Promise<Got<ReadResult>>` |
| `fetchDiff` | C | F1, G, J2 | `fetchDiff(q: { project: string, path: string, scope?: string }) → Promise<Got<DiffResult>>` |
| `searchFiles` | C | G | `searchFiles(q: { project: string, q: string, kind: 'name'|'text' }) → Promise<Got<SearchResult>>` |
| `writeFile` | C | G | `writeFile(body: { project: string, path: string, text: string, force?: boolean, nonce: string }) → Promise<Got<WriteResult>>` |
| `downloadHref` | C | G, J2 | `downloadHref(project: string, path: string): string` |
| `PageKey` / `parseRoute` | D | E, F1, G, H, J1 | `type PageKey = 'now' \| 'work' \| 'files' \| 'review' \| 'prefs'`；`parseRoute(hash) → { page: PageKey, id?: string, tab?: string, query: URLSearchParams, legacy: LegacyKey|null, parts: string[] }`（`legacy`／`parts` 給還沒換掉的舊頁用；`#/spend` → review／spend，`#/weekly/<until>`、`#/docs?tab=weekly` → review／weekly，`#/docs?health=1` → review／health，`#/docs` → files 加 `mode=doc`）；舊 hash（`#/s/<id>`、`#/s/<id>/gate`、`#/sessions`、`#/projects`、`#/spend`、`#/docs`、`#/weekly`、`#/settings`）照 spec §1 轉到新頁；`hrefOf(page, id?, tab?) → string` |
| `station-ui/src/lib/pages.ts` | D | E, F1, G, H | `registerPage(key: PageKey, render: (p: PageProps) => ReactNode): void`、`pageOf(key: PageKey): ((p: PageProps) => ReactNode) | null`；E/F1/G 在自己的頁元件檔（`Now.tsx`、`Work.tsx`、`Files.tsx`）模組頂層呼叫 `registerPage`；D 的 `App.tsx` 以 `import.meta.glob(['./components/Now.tsx', './components/Work.tsx', './components/Files.tsx'], { eager: true })` 載入（檔還不在時 glob 回空），沒註冊的頁顯示「尚未完成」佔位；`review` 頁由 D 自己註冊成 `loadLazy('review')` 的外殼，H 不呼叫 `registerPage` |
| 延後載入的 bundle | D2 | G, H, J2, C, L | `assets/station-v2/` 由 `app.js`、`app.css`、`index.html` 加 `editor.js`、`review.js` 組成，五個都是 classic IIFE（不含 `import(`、`import.meta`）；延後 bundle 有 CSS 時另出 `editor.css`／`review.css`（純 CSS，不經 Tailwind 外掛，G、H 入口 import 的 CSS 不可用 `@apply`），`loadLazy` 同時插 `<link>`，所以最多七個檔；`editor.js` 的入口 `station-ui/src/lazy/editor.tsx`（G）、`review.js` 的入口 `station-ui/src/lazy/review.tsx`（H），入口檔還不在時 `vite.config.ts` 跳過該 bundle；兩個延後 bundle 不自帶 React：`app.js` 先設 `window.__fkShared = { React, ReactDOM, jsx }`，延後 bundle 把 `react`、`react-dom`、`react/jsx-runtime` 對到它 |
| `useLazy` | D2 | D | `useLazy(name: 'editor'|'review') → { mod: LazyModule|null, error: Error|null }`（`station-ui/src/lib/lazy.ts`），React hook 包 `loadLazy` |
| `loadLazy` | D2 | D, G, H, J2 | `loadLazy(name: 'editor'|'review'): Promise<LazyModule>`（`station-ui/src/lib/lazy.ts`）；插 `<script src="/station-v2/<name>.js">`，載完讀 `window.__fkLazy[name]`；vitest 下直接 `import('../lazy/<name>')`；`lazy.ts` 宣告 `window.__fkLazy`、`window.__fkShared` 的型別；`editor` 是 `{ FileViewer }`，`review` 是 `{ Review }`（`Review(p: PageProps)`）；入口檔最後一行 `(window.__fkLazy ??= {})[name] = {...}` |
| `/station-v2/editor.js`、`/station-v2/review.js` | C | D, L | `scripts/station.js` 的 `STATIC_V2` 加 `editor.js`、`review.js`、`editor.css`、`review.css`；policy 照舊是 device（配對手機可拿，未配對的 /m 不用它們） |
| 檔案頁 hash | D | G, J2, L | `#/files?project=<pkey>&path=<rel>&mode=content|diff|doc&scope=<scope>&line=<n>`（`scope` 同 files 路由；`doc` 是 .md 已算繪檢視）；`parseRoute` 回 `{ page: 'files', query }`；F1 抽屜「到檔案頁」帶 `scope=session:<id>&mode=diff` |
| `PageProps` | D | E, F1, G, H | 現有 `PageProps`（`route.ts`）不變，`route` 改成上面的形狀 |
| `Shell` 外框 | D | E, F1, G, H | 頂列四分頁＋⌘K＋鈴鐺＋齒輪；`App.tsx` 依 `page` 掛 `Now` / `Work` / `Files` / `Review` / `Settings`（偏好照舊頁）；頁元件由各組匯出 `export function <Name>(p: PageProps)` |
| `ui.*` profile 鍵 | F0 | G, J1 | `ui.panels: { [panelId: string]: 'left'\|'right'\|'bottom'\|'hidden' }`、`ui.files.mode: 'changes'\|'flat'\|'path'\|'tree'`、`ui.landing: PageKey`；都在機器層，`POST /profile` 寫 |
| `useLayoutSync` | F1 | G | `useLayoutSync(data: StationData|null): void`（`layout.ts`）；每個用面板的頁每次 render 呼叫，取 nonce 與機器層 `ui.panels` |
| `machineUi` | F1 | G, J1 | `machineUi(data: StationData|null) → { panels, filesMode, landing }`（`layout.ts`）；要寫回時頁自己 POST `/profile`（`key`、`value`、`nonce`） |
| `usePanel` | F1 | G | `usePanel(id: string, fallback: 'left'\|'right'\|'bottom') → { side, setSide(side), width, setWidth(px) }`（`station-ui/src/lib/layout.ts`；寬度存 localStorage `fk.panel.<id>.w`） |
| `PanelMenu` | F1 | G | `<PanelMenu id={string} />`（`station-ui/src/lib/layout.ts`）：移到左／右／下、隱藏、放回預設位置 |
| `WorkTab` 註冊 | F1 | F2 | `type WorkTab = { key: 'diff'\|'gate'\|'dispatch'\|'trail'\|'chat', icon: LucideIcon, label: string, render(s: Session, p: PageProps): ReactNode }`；`registerWorkTab(t: WorkTab)` 於 `station-ui/src/lib/worktabs.ts` |
| `FileViewer` | G | J2 | `<FileViewer project={string} path={string} mode={'content'|'diff'} scope?={string} readOnly?={boolean} nonce?={string} />`；`scope` 同 files 路由，預設 `worktree`；`readOnly` 時不出現「編輯」；`nonce` 存檔時傳給 `writeFile`；只經 `loadLazy('editor')` 取得 |
| `station-ui/src/lib/review.ts` | I | H | `fetchReview(): Promise<Got<ReviewData>>`、`inRange(tasks, range)`、`groupBy(tasks, metric, split)`、`aggregate(values, agg)`、型別 `ReviewData`、`ReviewTask`、`Range`；細節照 I 的計畫 |
| `station-ui/src/components/Explore.tsx`、`station-ui/src/components/Spend.tsx` | I | H | 只經 H 的 `lazy/review.tsx` import；`Spend.tsx` 不再匯出舊 `Spend` 頁，D 的 `App.tsx` 不 import 它 |
| 回顧子分頁 `Explore`、`SpendTab` | I | H | `export function Explore(p: { data: ReviewData, range })`、`export function SpendTab(p: { data: ReviewData, range, page: PageProps })`（`page` 給讀 station-data 的圖與帳號改名；H 傳 `page={p}`），`range = { from: number, to: number, versions?: [string, string] }` |
| `MobileSession` | J2 | J1 | `export function MobileSession(p: { id: string, data: StationData, back(): void })`，內含「改過 N 檔」→ `MobileFiles` |
| `station-ui/src/lib/route.ts` | D | E, F2, J2, L | 只讀：`PageKey`、`parseRoute`、`hrefOf`、`PageProps`（形狀見上） |
| `station-ui/src/lib/lazy.ts` | D2 | D, G, H, J2 | 只讀：`loadLazy`（形狀見上） |
| `station-ui/vite.config.ts` | D2 | L | 只讀：五個輸出檔名 `index.html`、`app.js`、`app.css`、`editor.js`、`review.js` |
| `station-ui/src/components/FileViewer.tsx` | G | J2 | 只讀：`FileViewer` props（形狀見上）；J2 經 `loadLazy('editor')` 取用，不靜態 import |
| `station-ui/src/components/Files.tsx` | G | L | 只讀：檔案頁 `data-block` 名稱與 ready 選擇器 |
| `station-ui/package.json` | G | L | 只讀：`npm run build`、新增的 CodeMirror 套件 |
| `station-ui/src/components/Work.tsx` | F1 | F2 | 只讀：含 `import '@/components/Session'`，中央分頁照註冊順序排，`diff` 在第一 |
| `docs/90-agent/reference/registry.md` | A | B | 只讀：`spend` 條目的 `subagents.types`、`subagents.dispatches` 說明 |
| `hooks/pane.ts` | K | L | 只讀：Pane 六個 tab 名稱（`hooks/pane-status.ts:112`）與 chip 拒絕原因 |
| `station-ui/src/lib/model.js` | D | E, F1, J1 | 只讀：`Session` 型別、`usd()` 等格式函式；D 只改 `PAGES` |
| `station-ui/src/components/Session.tsx` | F2 | F1 | 只讀：模組載入時註冊 `gate`／`dispatch`／`trail`／`chat` 四個 WorkTab；F1 以 `import '@/components/Session'` 載入 |
| `station-ui/src/components/MobileSession.tsx`、`station-ui/src/components/MobileFiles.tsx` | J2 | J1 | 只讀：`MobileSession` props 與 data-block 名（`m-session`、`m-session-head`、`m-chat`、`m-session-bar`、`m-gate-pin`、`m-files`、`m-file-view`、`m-file-blocked`），樣式在 J1 的 `Mobile.css` |
| `lib/profile.js` | F0 | K | 只讀：設定題清單與 `KEYS`；K 加的 `design.phone` 題不改 `KEYS` 以外的形狀 |
| `station-ui/src/components/Shell.tsx` | D | K, L | 只讀：頂列 `data-block` 名（`shell-header`、四個分頁、鈴鐺、齒輪）與頂列文案 |
| `station-ui/src/components/Now.tsx` | E | L | 只讀：`data-block="now-page"` 與各卡 data-block |
| `station-ui/src/components/SessionTabs.tsx`、`station-ui/src/components/GatePage.tsx`、`station-ui/src/components/Session.tsx` | F2 | L | 只讀：`gate-page`（GatePage）、`work-dispatch`、`work-trail`（Session.tsx 的 DispatchTab、TrailTab）data-block |
| `station-ui/src/components/Mobile.tsx` | J1 | L | 只讀：/m 的 data-block 與兩個分頁 |
| `lib/remote.js` | C | K | 只讀：LOCAL 集合加了 `/station/files/write`；K 的 users.md Shell 句引用它 |
| `changes` | F0 | G | `ui.files.mode` 的內建值 `'changes'`；G 經 `machineUi(data).filesMode` 讀，不認得的值也退回它 |
| `TreeEntry` | C | J2 | `export type TreeEntry = { path: string; kind: 'file' \| 'dir'; status: FileStatus; add: number \| null; del: number \| null; claimedBy: string \| null }`（`station-ui/src/lib/files.ts`） |
| `FileText` | C | J2 | `export type FileText = { path: string; size: number; binary: boolean; tooBig: boolean; text: string \| null; claimedBy: string \| null }`（`station-ui/src/lib/files.ts`） |
| `readOnly` | G | J2 | `FileViewer` 的 `readOnly?: boolean`，預設 `false`；`true` 時沒有「編輯」 |
| `nonce` | G | J2 | `FileViewer` 的 `nonce?: string`，預設 `''`，存檔時傳給 `writeFile`；J2 唯讀，不傳 |
| `station-ui/src/App.tsx` | D | L | 只讀：頁元件的 import 清單（L 的 `pagesReached` 從它走）與偏好頁掛 `PrefsNav` 的地方 |
| `PrefsNav` | D | L | `PrefsNav(p: { tab?: string; theme: 'dark' \| 'light'; onTheme(): void })`（`station-ui/src/components/Shell.tsx`）；外觀鈕 `data-action="theme"`，只在偏好頁 |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A data | [2026-11-19-station-redesign-a-data.md](../../99-archive/2026-11-19-station-redesign-a-data.md) | §6 | `lib/usage.js`, `hooks/leave.js`, `docs/90-agent/reference/registry.md`, `tests/spend-types.test.js` | 300 | `spend[stage].subagents.types`, `spend[stage].subagents.dispatches` | none |
| B review-data | [2026-11-19-station-redesign-b-review-data.md](../../99-archive/2026-11-19-station-redesign-b-review-data.md) | §5 (後兩點) | `lib/review.js`, `tests/review-data.test.js` | 450 | `lib/review.js` `reviewData`, `ReviewTask` | A |
| C server | [2026-11-19-station-redesign-c-server.md](../../99-archive/2026-11-19-station-redesign-c-server.md) | §4 (讀寫規則), §5 (路由), §8 (延後 bundle 放行) | `scripts/station.js`, `lib/remote.js`, `lib/files.js`, `station-ui/src/lib/files.ts`, `tests/station-files.test.js`, `tests/station-review-route.test.js`, `docs/90-agent/reference/station.md` | 700 | `GET /station/review.json`, `GET /station/files/*`, `POST /station/files/write`, `station-ui/src/lib/files.ts` | B |
| D shell | [2026-11-19-station-redesign-d-shell.md](../../99-archive/2026-11-19-station-redesign-d-shell.md) | §1 | `station-ui/src/components/Shell.tsx`, `station-ui/src/components/Shell.test.tsx`, `station-ui/src/lib/route.ts`, `station-ui/src/lib/route.test.ts`, `station-ui/src/App.tsx`, `station-ui/src/App.test.tsx`, `station-ui/src/lib/pages.ts`, `station-ui/src/lib/model.js`, `station-ui/src/components/List.test.tsx`, `station-ui/src/components/Sessions.test.tsx`, `station-ui/src/components/Weekly.test.tsx`, `station-ui/src/components/Projects.test.tsx`, `tests/station-v2-model.test.js` | 760 | `PageKey` / `parseRoute`, `PageProps`, `Shell` 外框, `pages.ts` | D2 |
| D2 lazy | [2026-11-19-station-redesign-d2-lazy.md](../../99-archive/2026-11-19-station-redesign-d2-lazy.md) | §8 (第一點：延後載入) | `station-ui/src/lib/lazy.ts`, `station-ui/src/lib/lazy.test.ts`, `station-ui/vite.config.ts` | 250 | 延後載入的 bundle, `loadLazy`, `useLazy` | none |
| E now | [2026-11-19-station-redesign-e-now.md](../../99-archive/2026-11-19-station-redesign-e-now.md) | §2 | `station-ui/src/components/Now.tsx`, `station-ui/src/components/Now.test.tsx`, `station-ui/src/components/Now.css` | 500 | none | D |
| F0 profile-ui | [2026-11-19-station-redesign-f0-profile-ui.md](../../99-archive/2026-11-19-station-redesign-f0-profile-ui.md) | §3 (面板位置寫回 profile 機器層) | `lib/profile.js`, `tests/profile-ui.test.js`, `docs/01-guide/profile.md` | 150 | `ui.*` profile 鍵 | none |
| F1 work-shell | [2026-11-19-station-redesign-f1-work-shell.md](../../99-archive/2026-11-19-station-redesign-f1-work-shell.md) | §3 (左欄、任務卡、抽屜、面板選單) | `station-ui/src/components/Work.tsx`, `station-ui/src/components/Work.css`, `station-ui/src/components/Work.test.tsx`, `station-ui/src/lib/layout.ts`, `station-ui/src/lib/layout.test.ts`, `station-ui/src/lib/worktabs.ts` | 750 | `usePanel`, `PanelMenu`, `WorkTab` 註冊 | C, D, F0 |
| F2 work-tabs | [2026-11-19-station-redesign-f2-work-tabs.md](../../99-archive/2026-11-19-station-redesign-f2-work-tabs.md) | §3 (中央分頁) | `station-ui/src/components/SessionTabs.tsx`, `station-ui/src/components/SessionTabs.test.tsx`, `station-ui/src/components/GatePage.tsx`, `station-ui/src/components/GatePage.test.tsx`, `station-ui/src/components/Session.tsx`, `station-ui/src/components/Session.test.tsx` | 600 | none | F1 |
| G files-ui | [2026-11-19-station-redesign-g-files-ui.md](../../99-archive/2026-11-19-station-redesign-g-files-ui.md) | §4 (桌面畫面), §8 (前兩點) | `station-ui/src/components/Files.tsx`, `station-ui/src/components/Files.css`, `station-ui/src/components/Files.test.tsx`, `station-ui/src/components/FileViewer.tsx`, `station-ui/src/components/FileViewer.test.tsx`, `station-ui/package.json`, `station-ui/package-lock.json`, `station-ui/src/lazy/editor.tsx`, `NOTICE.md` | 800 | `FileViewer` | C, D, F1 |
| I explore-spend | [2026-11-19-station-redesign-i-explore-spend.md](../../99-archive/2026-11-19-station-redesign-i-explore-spend.md) | §5 (探索、花費) | `station-ui/src/components/Explore.tsx`, `station-ui/src/components/Explore.test.tsx`, `station-ui/src/components/Spend.tsx`, `station-ui/src/components/Spend.test.tsx`, `station-ui/src/components/Spend.css`, `station-ui/src/lib/review.ts`, `station-ui/src/lib/review.test.ts` | 750 | 回顧子分頁 `Explore`、`SpendTab` | B, C, D |
| H review | [2026-11-19-station-redesign-h-review.md](../../99-archive/2026-11-19-station-redesign-h-review.md) | §5 (總覽、儀表板、共用篩選) | `station-ui/src/components/Review.tsx`, `station-ui/src/components/Review.css`, `station-ui/src/components/Review.test.tsx`, `station-ui/src/lazy/review.tsx` | 650 | none | D, I |
| J2 mobile-session | [2026-11-19-station-redesign-j2-mobile-session.md](../../99-archive/2026-11-19-station-redesign-j2-mobile-session.md) | §4 (手機), §7 (session 頁) | `station-ui/src/components/MobileSession.tsx`, `station-ui/src/components/MobileSession.test.tsx`, `station-ui/src/components/MobileFiles.tsx`, `station-ui/src/components/MobileFiles.test.tsx` | 600 | `MobileSession` | C, G |
| J1 mobile-now | [2026-11-19-station-redesign-j1-mobile-now.md](../../99-archive/2026-11-19-station-redesign-j1-mobile-now.md) | §7 | `station-ui/src/components/Mobile.tsx`, `station-ui/src/components/Mobile.css`, `station-ui/src/components/Mobile.test.tsx` | 600 | none | J2 |
| K ready | [2026-11-19-station-redesign-k-ready.md](2026-11-19-station-redesign-k-ready.md) | §9 (前三點) | `lib/handoff.js`, `lib/render.js`, `skills/fankeel-build/SKILL.md`, `hooks/pane.ts`, `station-ui/src/lib/profile-setup.ts`, `station-ui/src/lib/profile-setup.test.ts`, `docs/02-architecture/users.md`, `tests/group-report-name.test.js`, `tests/brief.test.js`, `tests/brief-group.test.js`, `agents/fankeel-brain.md`, `hooks/guard.js`, `station-ui/src/components/ProfileSetup.tsx`, `lib/gatereport.js`, `tests/gatereport.test.js` | 450 | none | none |
| L bundle | [2026-11-19-station-redesign-l-bundle.md](2026-11-19-station-redesign-l-bundle.md) | §8 (預算), §9 (第四點) | `assets/station-v2/`, `tests/station-bundle-size.test.js`, `tests/station-v2-bundle.test.js`, `.fankeel/render.json`, `tests/station-v2-render-json.test.js`, `tests/render-json-cells.test.js`, `tests/render-drill-cells.test.js`, `tests/render-json-repo.test.js` | 300 | none | D, D2, E, F0, F1, F2, G, H, I, J1, J2, K |

build order: A, D2, F0, K at once; D after D2; B after A; C after B; E after D; F1 after C, D and F0; F2, G after F1; I after C and D; H after I; J2 after G; J1 after J2; L last, after every other group.
