---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點（第三輪）：station 重排、Pane、搜尋範圍、情境先行 — plan 索引

**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

設計的 §0–§6 與「Review fixes carried into build」是 station、Pane、mockup agent 與情境先行的依據；九條 TODO 的內容在 `.fankeel/build/task-20261118T051205/survey.md` 的 `## Ready` 與 `## Needs a decision`，各條全文在 `docs/90-agent/todo/<id>.md`。搜尋範圍三條照 `docs/90-agent/judgements/2026-11-18-search-scope.md` 的 `pick:`。mockup 在 `.fankeel/build/2026-11-18-station-rework/`：`mockup.html`（現在＋關卡＋手機）、`mockup-session.html`、`mockup-sessions.html`、`mockup-projects.html`、`mockup-spend.html`、`mockup-docs.html`、`mockup-settings.html`、`mockup-pane.html`；審查紀錄 `.fankeel/build/task-20261118T051205/mockup-review.md`。

pane-21（Desktop 實機點過六個 tab、滑過看 hover）沒有 build 任務：verify 親手做，記進條目後關閉。

verify 另外親手做三件：prose-1 並排頁請使用者挑一邊，挑選結果寫進判決檔並跑 `task.js profile set prose.style`；cache-2 的 `conversation.js --rewrites` 在改後的 session 上讀；G Task 3 的遠端 chip 在 Desktop 按一次，看 `$.command.run` 是否接受 `remote-control`。cache-2 要求的 `lib/render.js` 主控規則沒寫：`lib/stages.js` 的 build 機器區塊已到 1355／1400 字上限，改由 `scripts/await.js` 的 `resume:` 行帶。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/situation.js` | I | A | `situationProblem(designText: string) → string \| null` — design.md 沒有 `## Situation` 標題，或該節沒有一行以 `confirmed:` 開頭時回拒絕訊息（教先問誰、在什麼情境打開），否則 `null` |
| `lib/quota.js` `forecast5h` | H1 | H2 | H2 直接呼叫 `quota.forecast5h(rows, quota.stepsOf(rows, 'five', nowMs))`，`quotaOf` 不另帶 `forecast5`； `forecast5h(rows, steps) → { last: number, out: number \| null }` — 5h 讀數照最近 1 小時的上升速度推到 100 的時刻（ms epoch）；速度不大於 0 或 100 在重置之後才到時 `out: null`；與既有 `forecast` 同檔同風格，`module.exports` 加這個名字 |
| station data `quota[].out5` | H2 | L, P, T | `serialize()` 輸出的每個帳號額度列多一個欄位 `out5: number \| null`（`forecast5h(...).out`） |
| station data `series` | H2 | K, L, M, O, P, T | `serialize()` 頂層 `series: { days: string[], landed: number[], usd: number[], sessions: number[] }`，最近 14 天（`YYYY-MM-DD`，舊到新），三個陣列與 `days` 等長 |
| station data `projects[].gates` | H2 | O, T | 每個專案列的 `gates: { session: string, stage: string, waitMs: number }[]`，等最久在前（取代只留第一個關卡的 `rowsOf`） |
| station data `sessions[].account` | H2 | L, M, N, P, T | 進行中與停止的 session 都取登記表 `accounts` 最新一筆的帳號（entry-8）；欄位名不變 |
| station endpoint `POST /station/stop` | N | L, T | body `{ session: string, nonce: string }` → `200 { ok: true }`；session 不在或已停 `409 { ok: false, reason: string }`；nonce 不符 `403` |
| `station-ui/src/components/Dash.tsx` | K | L, M, N, O, P, Q, R, T | `export function AskBanner(p: { items: { text: string; href?: string; action?: string }[]; empty?: string }): JSX.Element` — 有框、帶 icon 的「要你做的事」一列，`items` 空時印 `empty ?? '沒有要你處理的'`；`export function KpiTile(p: { label: string; value: string; sub?: string; tone?: 'ok' \| 'warn' \| 'bad'; emphasis?: boolean; spark?: number[] }): JSX.Element`；`export function ToolCard(p: { title: string; count?: number; more?: string; block: string; children: ReactNode; scroll?: boolean }): JSX.Element`（`block` 寫進 `data-block`，`scroll` 讓卡片內部捲動）；`export function Sparkline(p: { points: number[] }): JSX.Element` |
| `station-ui/src/lib/route.ts` `PageKey` | K | L, M, N, O, P, Q, R, T | `'now' \| 'session' \| 'gate' \| 'sessions' \| 'projects' \| 'spend' \| 'docs' \| 'settings'`；舊鍵 `home`、`live` → `now`，`list` → `sessions`，`project` → `projects`（`parts` 保留專案名），`weekly` → `docs`（`query.tab = 'weekly'`），由 `parseRoute` 轉 |
| `station-ui/src/components/Now.tsx` | L | K | `export default function Now(p: PageProps): JSX.Element` — K 的 `App.tsx` 把 `now` 指到它 |
| Pane 第一列 `pane-ask` | F | G | `hooks/pane-svg.ts` `export function askSvg(a: { gate: { label: string; secs: number } \| null; remote: 'on' \| 'off' \| 'unknown' \| 'opening' }, w: number): string` — 左邊是關卡或「沒有要你處理的」，右端是遠端 chip，chip 的 hit id 是 `hit-remote`；`footSvg` 只剩監控站與 EN |
| 週報 token | J | Q | `lib/weekly-render.js` `tokens()` 回傳的 CSS 變數名不變，值改取 `station-ui/src/index.css` 的 `:root` 與 `.dark` token；`assets/weekly/report.css` 只留 `--aud-*` 與版面 |
| `askSvg` | F | G | `hooks/pane-svg.ts` 新 export，同上一列，另有選用第三參數 `o` 與 `gate.whole`（見 F plan Task 1）；G 只透過 `paneParts` 間接用它 |
| `Act` `{ press: 'remote' }` | F | G | `hooks/pane-svg.ts:189` 的 `Act` 聯集多一個 `{ press: 'remote' }`；`hit-remote` 按下時 G 收到它 |
| `paneParts` `more.swept` `more.remoteOpening` | F | G | 實際簽名 `paneParts(input, rows, more)`：F 在 `more` 加 `swept?: boolean`（`true` 時圓盤不帶 `DN_CSS`）與 `remoteOpening?: boolean`（`true` 時 chip 畫 `opening`）；G 在 `hooks/pane.ts` 的 state 記住已播過、按下後開啟中，傳進來 |
| `lib/station.js` serialize 欄位位置 | H2 | L, O, P, T | 額度在 `STATION.quota.accounts[i].out5`；`series` 在頂層；`projects[i]` 是一個登記表根，O 依 `gates[].session` 對 `sessions[].id` 取 `pkey` 分組；`sessions[i].account` 是額度帳號鍵、`sessions[i].accountId` 是 uuid，兩者都取 `accounts` 最新一筆 |
| `account` | H2 | P | 同上一列 `sessions[i].account` |
| `station-ui/src/components/Projects.tsx` | O | H2 | H2 只讀它的 `rowsOf` 分組方式（pkey），不改 |
| `scripts/station.js` `/station/stop` | N | M, T | 同 `POST /station/stop` 列；body 用 URL-encoded 表單欄位 `session`、`nonce`，由 `formOf()` 讀；回應 JSON 單行 |
| `session` | N | M | `hrefOf('session', id)` 的頁鍵，形狀見 `hrefOf` 列 |
| `lib/live.js` | G | N | N 只讀；G 拿掉 `sightOf().login`，其他匯出不變 |
| `lib/render.js` | C | I | C 的 Task 2 一併在 `RETURN_RULES[2]`（`lib/render.js:610`）的套用處（`:988`）讓 `fankeel-mockup` 與 `fankeel-judge` 一樣免除「不派子代理」；I 只讀 |
| `hrefOf` | K | L, M, N, O, P, Q, R, T | `station-ui/src/lib/route.ts` `hrefOf(page: PageKey, ...parts: string[]): string`；`hrefOf('now')` → `#/`，`'sessions'` → `#/sessions`，`'session', id, tab?` → `#/s/<id>[/<tab>]`，`'spend'` → `#/spend`，`'projects', pkey?` → `#/projects[/<pkey>]`，`'docs'` → `#/docs`，`'settings'` → `#/settings` |
| `parseRoute` `Route` `PageProps` | K | L, M, N, O, P, Q, R, T | 簽名不變：`parseRoute(hash): Route`，`Route = { page, parts, query }` 保留 query（`spend`、`settings`、`docs` 都用）；舊 `#/weekly/<until>` 轉成 `page: 'docs'`、`query.tab = 'weekly'`、`query.until = <until>`；`PageProps` 欄位不變（含 `openGate`） |
| `station-ui/src/App.tsx` | K | L | K 的 Task 3 把 `now` 指到 L 的 `Now`、拿掉 `home`、`live`、`list`、`project`、`weekly` 的匯入 |
| `station-ui/src/components/Shell.tsx` | K | V | V 只讀：側欄五項與 LOGO |
| `AskBanner` `KpiTile` `ToolCard` `Sparkline` `SegTabs` | K | L, M, N, O, P, Q, R, T, V | 見 `Dash.tsx` 列；`ToolCard.more` 是「看全部›」的 **href**（字樣固定）；`AskBanner` 自己帶 `data-block="ask"`；`KpiTile` 是 `role="group"`，不收 children；另加 `export function SegTabs(p: { tabs: { key: string; label: string; count?: number }[]; active: string; onPick(key: string): void; block: string }): JSX.Element` — 只在 `max-width: 640px` 顯示的分頁列（`data-block` 為 `block`），手機用它切換卡片，不把卡片疊成長條；M、N、O、P、Q、R 的手機分頁都用它 |
| `station-ui/src/lib/model.js` | K | L, M, N, O, P, R, T | K 只改 `PAGES`（⌘K 頁表）的鍵與字樣成五項新頁＋設定；其他匯出不變，各組只讀 |
| `holdGate` `useHeld` `releaseGate` `heldKey` | L | K | L 的 `station-ui/src/components/GateDrawer.tsx` 匯出：`heldKey(s): string`（`id@gateAt`）、`holdGate(key: string): void`、`releaseGate(key: string): void`、`useHeld(): Set<string>`；K 的 `App.tsx` 抽屜送出時呼叫 `holdGate(heldKey(s))`、復原或被拒時 `releaseGate`，所以抽屜答過的卡也從「卡在你身上」離開 |
| `now-page` `now-kpi` `now-card-blocked` `clear-stale` `shell-brand` `hex6` | L, M, K | V | V 的 bundle 測試釘住的 `data-block`／`data-action` 字面：`now-page`、`now-kpi`、`now-card-blocked`（L）、`clear-stale`（M）、`shell-brand`、`hex6`（K）；改名要同時改 V 的測試 |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A guard | [2026-11-18-station-rework-a-guard.md](2026-11-18-station-rework-a-guard.md) | survey guard-19；judgement search-scope pick 1–2；§6 擋點 | `hooks/guard.js`, `tests/guard-await.test.js`, `tests/guard-search-scope.test.js`, `tests/guard-situation.test.js`, `lib/guard.js`, `tests/guard-recursive.test.js` | 300 | none | I |
| B stall | [2026-11-18-station-rework-b-stall.md](2026-11-18-station-rework-b-stall.md) | judgement search-scope pick 3 | `lib/stall.js`, `tests/stall-parent.test.js`, `tests/stall-snap.test.js` | 120 | none | none |
| C cache | [2026-11-18-station-rework-c-cache.md](2026-11-18-station-rework-c-cache.md) | survey cache-2 | `scripts/await.js`, `lib/render.js`, `tests/await-idle-return.test.js` | 250 | none | none |
| D suite | [2026-11-18-station-rework-d-suite.md](2026-11-18-station-rework-d-suite.md) | survey suite-10 | `scripts/suite.js`, `tests/land.test.js`, `tests/suite-neighbour-claims.test.js` | 200 | none | none |
| E compare | [2026-11-18-station-rework-e-compare.md](2026-11-18-station-rework-e-compare.md) | survey spend-8（判決 2026-11-18-before-after-cost-stat §8） | `lib/compare.js`, `lib/spend-verdict.js`, `tests/compare-groups.test.js` | 400 | none | none |
| F pane-svg | [2026-11-18-station-rework-f-pane-svg.md](2026-11-18-station-rework-f-pane-svg.md) | §4 foot 與遠端；survey pane-svg-1 | `hooks/pane-svg.ts`, `hooks/pane-lang.ts`, `tests/pane-svg-ask.test.js`, `hooks/pane-status.ts`, `tests/pane-status.test.js`, `tests/pane-todo-donut.test.js`, `tests/pane-svg.test.js`, `tests/pane-foot-labels.test.js`, `tests/pane.test.js`, `tests/overview-parity.test.js` | 450 | `askSvg`, `footSvg` | none |
| G pane | [2026-11-18-station-rework-g-pane.md](2026-11-18-station-rework-g-pane.md) | §4 press remote 與 `DN_CSS`；survey entry-7 | `hooks/pane.ts`, `lib/live.js`, `tests/pane-remote-press.test.js`, `tests/pane-donut-once.test.js`, `tests/live-login-gone.test.js`, `tests/limits-account.test.js`, `tests/live.test.js` | 350 | `paneParts` 旗標 | F |
| H1 quota | [2026-11-18-station-rework-h1-quota.md](2026-11-18-station-rework-h1-quota.md) | §0 5h 用完預估 | `lib/quota.js`, `tests/quota-forecast5h.test.js` | 150 | `forecast5h` | none |
| H2 station data | [2026-11-18-station-rework-h2-data.md](2026-11-18-station-rework-h2-data.md) | §0 走勢線；survey entry-8；mockup-projects 每專案多關卡 | `lib/station.js`, `tests/station-series.test.js`, `tests/station-account-latest.test.js`, `tests/station-project-gates.test.js` | 450 | `out5`, `series`, `projects[].gates`, `sessions[].account` | H1 |
| I design rules | [2026-11-18-station-rework-i-design-rules.md](2026-11-18-station-rework-i-design-rules.md) | §5、§6 | `lib/situation.js`, `tests/situation.test.js`, `agents/fankeel-mockup.md`, `agents/fankeel-render-reviewer.md`, `skills/fankeel-design/SKILL.md`, `lib/stages.js` | 350 | `situationProblem` | none |
| J weekly tokens | [2026-11-18-station-rework-j-weekly.md](2026-11-18-station-rework-j-weekly.md) | §3 | `lib/weekly-render.js`, `assets/weekly/report.css`, `tests/weekly-tokens.test.js`, `tests/weekly-render.test.js` | 200 | 週報 token | none |
| K shell | [2026-11-18-station-rework-k-shell.md](2026-11-18-station-rework-k-shell.md) | §1、§2；Review fixes 第一條 | `station-ui/src/App.tsx`, `station-ui/src/components/Shell.tsx`, `station-ui/src/components/Shell.test.tsx`, `station-ui/src/components/Dash.tsx`, `station-ui/src/components/Dash.test.tsx`, `station-ui/src/lib/route.ts`, `station-ui/src/lib/route.test.ts`, `station-ui/src/index.css`, `station-ui/src/App.test.tsx`, `station-ui/src/lib/model.js`, `tests/station-v2-model.test.js`, `station-ui/src/components/Home.tsx`, `station-ui/src/components/Home.test.tsx`, `station-ui/src/components/Live.tsx`, `station-ui/src/components/Live.test.tsx`, `station-ui/src/components/Live.css` | 600 | `Dash.tsx`, `PageKey` | none |
| L now | [2026-11-18-station-rework-l-now.md](2026-11-18-station-rework-l-now.md) | §0 首頁三題；F1；mockup.html | `station-ui/src/components/Now.tsx`, `station-ui/src/components/Now.test.tsx`, `station-ui/src/components/GatePage.tsx`, `station-ui/src/components/GatePage.test.tsx`, `station-ui/src/components/GateDrawer.tsx` | 800 | `Now.tsx` | K, H2 |
| M sessions | [2026-11-18-station-rework-m-sessions.md](2026-11-18-station-rework-m-sessions.md) | F3、F4；mockup-sessions.html | `station-ui/src/components/Sessions.tsx`, `station-ui/src/components/Sessions.test.tsx`, `station-ui/src/components/Sessions.css`, `station-ui/src/components/List.tsx`, `station-ui/src/components/List.test.tsx`, `station-ui/src/components/List.css`, `station-ui/src/lib/sessions.ts`, `station-ui/src/lib/sessions.test.ts` | 700 | none | K, H2 |
| N session | [2026-11-18-station-rework-n-session.md](2026-11-18-station-rework-n-session.md) | F2；mockup-session.html | `station-ui/src/components/Session.tsx`, `station-ui/src/components/Session.test.tsx`, `station-ui/src/components/Session.css`, `station-ui/src/components/SessionTabs.tsx`, `station-ui/src/components/SessionTabs.test.tsx`, `scripts/station.js`, `tests/station-stop.test.js` | 650 | `POST /station/stop` | K, H2 |
| O projects | [2026-11-18-station-rework-o-projects.md](2026-11-18-station-rework-o-projects.md) | F5；mockup-projects.html | `station-ui/src/components/Projects.tsx`, `station-ui/src/components/Projects.test.tsx`, `station-ui/src/components/Projects.css`, `station-ui/src/components/Project.tsx`, `station-ui/src/components/Project.test.tsx`, `station-ui/src/components/TodoPanel.tsx`, `station-ui/src/components/TodoPanel.test.tsx` | 600 | none | K, H2 |
| P spend | [2026-11-18-station-rework-p-spend.md](2026-11-18-station-rework-p-spend.md) | F6；mockup-spend.html | `station-ui/src/components/Spend.tsx`, `station-ui/src/components/Spend.test.tsx`, `station-ui/src/components/Spend.css`, `station-ui/src/lib/spend.ts`, `station-ui/src/lib/spend.test.ts` | 500 | none | K, H2 |
| Q docs | [2026-11-18-station-rework-q-docs.md](2026-11-18-station-rework-q-docs.md) | F7、F8；mockup-docs.html；Review fixes 第二條 | `station-ui/src/components/Docs.tsx`, `station-ui/src/components/Docs.test.tsx`, `station-ui/src/components/Docs.css`, `station-ui/src/components/Weekly.tsx`, `station-ui/src/components/Weekly.test.tsx`, `station-ui/src/components/Weekly.css` | 650 | none | K, J |
| R settings | [2026-11-18-station-rework-r-settings.md](2026-11-18-station-rework-r-settings.md) | F9；mockup-settings.html | `station-ui/src/components/Settings.tsx`, `station-ui/src/components/Settings.test.tsx`, `station-ui/src/components/Settings.css`, `station-ui/src/components/ProfileSetup.tsx`, `station-ui/src/components/ProfileSetup.test.tsx` | 500 | none | K |
| T mobile | [2026-11-18-station-rework-t-mobile.md](2026-11-18-station-rework-t-mobile.md) | §0 手機首屏；§1 手機分頁；各 mockup 的 `?frame=phone` | `station-ui/src/components/Mobile.tsx`, `station-ui/src/components/Mobile.test.tsx`, `station-ui/src/components/Mobile.css` | 800 | none | K, H2, N |
| U prose | [2026-11-18-station-rework-u-prose.md](2026-11-18-station-rework-u-prose.md) | survey prose-1 | `docs/90-agent/reference/plain-language.md`, `.fankeel/build/task-20261118T051205/prose-compare.html` | 150 | none | none |
| V station build | [2026-11-18-station-rework-v-build.md](2026-11-18-station-rework-v-build.md) | §2 舊網址轉新頁；建置產物 | `assets/station-v2/`, `tests/station-v2-bundle.test.js` | 50 | none | K, L, M, N, O, P, Q, R, T |

build order: B, C, D, E, F, H1, I, J, R, U 與 K 的 Task 1–2 同時開跑；A 等 I；G 等 F；H2 等 H1；L, M, N, O, P 等 K Task 1–2 與 H2；K 的 Task 3（`App.tsx` 接 `Now`、拿掉舊頁匯入、刪 Home／Live）等 L、M、O；L、M、O 移除舊匯出時不因 `App.tsx` 還在匯入而停，`App.tsx` 由 K Task 3 收；Q 等 K 與 J；T 等 K、H2、N；V 最後，等所有 station-ui 組。所有任務 Dispatch 照 class architectural 的 floor：`implementer, opus, high`。
