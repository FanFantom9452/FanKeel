---
status: design-intent
task: task-20261127T011637
---

# Station v3 Implementation Plan — index

**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** 9e329ba63

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `Row` | A | B, C, D, F, G | `{ id: string, sid8: string, root: string, project: string, task: string, state: 'live'\|'stale'\|'down', stage: string\|null, route: string[], usd: number\|null, waitedMs: number\|null, endedAt: number\|null, updatedAt: number, flags: { stuck: boolean, clash: boolean, gate: boolean, ask: boolean }, lastAnswer: string\|null }` — `ask` is true when the task name is empty and the entry only asked; `usd` is null when no priced row exists |
| `GateSummary` | A, C | D, F, G | `{ id: string, sid8: string, root: string, task: string, stage: string, next: string\|null, header: string, question: string, options: { label: string, description: string, recommended: boolean }[], plain: { done: string, result: string, decide: string, risk: string }\|null, askedAt: number, basis: { label: string, path: string }[], lastAnswer: { text: string, at: number }\|null }` |
| `NowPayload` | A | D, F | `{ at: number, waiting: GateSummary[], running: Row[], recent: Row[], counts: { all: number, live: number, stale: number, down: number }, quota: { key: string, name: string, w5: { pct: number\|null, resetAt: number\|null, lastReadAt: number\|null }, w7: { pct: number\|null, resetAt: number\|null, runOutAt: number\|null } }[], spend: { today: number, week: number, total30: number, days: { day: string, usd: number, kinds: Record<Kind, number>, models: Record<string, number> }[] }, landedToday: { n: number, usdPer: number\|null }, stopped: { n: number, oldestId: string\|null, oldestMs: number\|null } }` — `waiting` longest-waiting first; `recent` 5 rows; `days` 30 entries oldest first; `Kind` is `'input'\|'output'\|'cacheRead'\|'cacheWrite5m'\|'cacheWrite1h'`; `days[].day` is local `YYYY-MM-DD`; `stopped.oldestMs` is how long the oldest stopped session has been idle, in ms; every relative time is measured from `nowMs`, never `Date.now()` |
| `nowOf` | A | D | `nowOf(model: object, nowMs: number) → NowPayload` in `lib/station-v3.js` |
| `SessionsPage` | A | D, F | `{ rows: Row[], next: string\|null, total: number, counts: { all: number, live: number, stale: number, down: number } }` |
| `sessionsOf` | A | D | `sessionsOf(model: object, q: { cursor?: string, limit?: number, q?: string, state?: 'all'\|'live'\|'stale'\|'down' }, nowMs: number) → SessionsPage` in `lib/station-v3.js`; `waitedMs` is measured from `nowMs`, which D passes floored to 15 s like the other builders; `limit` defaults 50, max 100; rows newest `updatedAt` first; `cursor` is the opaque `next` of the previous page |
| `SpendPayload` | B | D, H | `{ days: 7\|30\|90, by: By, account: string\|null, total: number, avgPerDay: number, rows: { key: string, label: string, usd: number, pct: number, main: number, agent: number, spark: number[], prices: { input: number, output: number, cacheRead: number, cacheWrite5m: number, cacheWrite1h: number }\|null }[], other: { n: number, usd: number }, selected: string\|null, detail: { label: string, daily: { day: string, usd: number }[], kinds: Record<Kind, number>, models: Record<string, number>, agents: Record<string, number>, heat: { stages: string[], days: string[], cells: number[][] } } }` — `By` is `'task'\|'kind'\|'model'\|'session'\|'stage'\|'agent'`; `rows` top 8 by `usd`; `spark` one number per day of the range; `prices` only when `by` is `model`, per million tokens from `lib/prices.js`; `detail` is the selected row's, or every row's when `selected` is null; heat stages top 7 plus 其他 |
| `spendOf` | B | D | `spendOf(model: object, q: { days?: number, by?: By, account?: string, row?: string }, nowMs: number) → SpendPayload` in `lib/station-v3-spend.js`; `days` defaults 30, `by` defaults `task` |
| `Card` | C | D, G | `{ row: Row, stages: { name: string, state: 'done'\|'now'\|'todo', ms: number\|null, usd: number\|null, outputs: string[], decision: string\|null }[], gate: GateSummary\|null, notes: string[], counts: { files: number, diffLines: number, chat: number, dispatch: number } }` |
| `cardOf` | C | D | `cardOf(root: string, id: string, opts: { model: object, memo: Map, nowMs?: number }) → Card\|null` in `lib/station-v3-card.js`; built from `focusOf` (lib/station.js:1436) plus the model's row for spend |
| `TabPayload` | C | D, G | `{ tab: 'files', items: { path: string, adds: number, dels: number }[] } \| { tab: 'diff', text: string, truncated: boolean } \| { tab: 'chat', items: { who: 'user'\|'assistant', at: number, text: string }[], truncated: boolean } \| { tab: 'dispatch', items: { agent: string, model: string\|null, at: number, usd: number\|null, desc: string }[] } \| { tab: 'spend', spend: SpendPayload }` — diff capped at 200 KB, chat at the last 300 messages, `truncated` says so |
| `tabOf` | C | D | `tabOf(root: string, id: string, tab: string, opts: { model: object, memo: Map, nowMs?: number }) → TabPayload\|null` in `lib/station-v3-card.js` |
| `gateOf` | C | D | `gateOf(root: string, id: string, opts: { memo: Map }) → GateSummary\|null` in `lib/station-v3-card.js` |
| v3 HTTP paths | D | E, F, G, H | `GET /station/v3/now.json → NowPayload`; `GET /station/v3/sessions?cursor=&limit=&q=&state= → SessionsPage`; `GET /station/v3/spend?days=&by=&account=&row= → SpendPayload`; `GET /station/v3/s/<id>/card → Card`; `GET /station/v3/s/<id>/tab/<tab> → TabPayload`; `GET /station/v3/s/<id>/gate → GateSummary`; all `application/json; charset=utf-8`, `ETag: W/"<sha1 hex of body>"`, `If-None-Match` equal → `304` empty body; unknown id → 404 `{ "error": "no such session" }`; `GET /station/v3/s/<id>/gate` returns `gateOf`: the last gate, still waiting or already answered (then `lastAnswer` is set and newer than `askedAt`); 200 `null` only when the session has no gate report; a bad `state`, `limit`, `days`, `by` or tab → 400, a method other than GET → 405, a builder that throws → 500, none with an ETag; the server calls every builder (`nowOf`, `sessionsOf`, `spendOf`, `cardOf`, `tabOf`) with `nowMs` = `Date.now()` floored to 15 s, so an unchanged model gives a byte-identical body; `GET /v3` → `assets/station-v3/index.html` with `<meta name="fk-nonce" content="">` filled with the server nonce; `GET /station-v3/<file>` for `index.html\|app.js\|app.css` |
| `POST /answer`, `POST /clear-stale` | (existing) | E1 | `/answer` form fields `nonce`, `root`, `id`, `answers` = JSON `{ "<question text>": "<label or typed text>" }`; 201 on success, 409 when no gate waits (scripts/station.js:705, :716, :1547); `/clear-stale` takes `nonce`, `root` and the ids as v2 sends them (:1503); pages never post directly, only through `api.ts` |
| `station-ui/src/v3/api.ts` | E1 | F, G, H | `getJson<T>(path: string): Promise<T>` (keeps the last ETag and body per path; on 304 returns the kept body); `usePoll<T>(path: string\|null, ms = 3000): { data: T\|null, error: string\|null, loading: boolean }`; `postForm(path: string, fields: Record<string, string>): Promise<{ ok: boolean, status: number, text: string }>` (adds `nonce` from `<meta name="fk-nonce">`); `postAnswer(gate: GateSummary, answers: Record<string, string>)` → `postForm('/answer', { id, root, answers })` with the same result; a failed `getJson` throws `ApiError extends Error { status: number }` |
| `station-ui/src/v3/types.ts` | E1 | F, G, H | the TypeScript of `Row`, `GateSummary`, `NowPayload`, `SessionsPage`, `SpendPayload`, `Card`, `TabPayload`, `Kind`, `By` exactly as in this table |
| `station-ui/src/v3/Shell.tsx` | E2 | F, G, H | `main.tsx` renders `<Shell>` around whichever registered page the route names; pages never render `Shell`. Shell takes the page from `useV3Route()`, polls `/station/v3/now.json` itself for the waiting count, owns the `GateDrawer`, and renders the top bar (project switch, 首頁｜任務｜回顧, 即時, bell, ⌘K, settings) and a `<main data-block="screen">` sized to the viewport with no page scroll; `useGateDrawer(): { open(): void }` lets a page open the drawer |
| `station-ui/src/v3/route.ts` | E1 | F, G, H | `useV3Route(): { page: 'home'\|'task'\|'list'\|'gate'\|'review'\|'spend', id: string\|null, query: URLSearchParams }` and `goV3(page, id?, query?)` over `location.hash` `#/`, `#/task/<id>`, `#/list`, `#/gate/<id>`, `#/review`, `#/review/spend` |
| `station-ui/src/v3/pages.ts` | E1 | F, G, H | `registerPage(page: string, component: (props: { id: string\|null, query: URLSearchParams }) => JSX.Element): void` — each page group registers its pages in its own file; `main.tsx` imports `./home`, `./task`, `./review` (one `index.ts` per page group directory) |
| `GateDrawer` | E2 | F | `<GateDrawer open: boolean onClose(): void gates: GateSummary[] />` in `station-ui/src/v3/GateDrawer.tsx`, rendered by Shell only; it lists the waiting gates and links each to `#/gate/<id>` |
| `GateAnswer` | G | F | `<GateAnswer gate: GateSummary compact?: boolean />` in `station-ui/src/v3/task/GateAnswer.tsx` — options, typed answer, send via `postAnswer`, receipt `已送出 · HH:MM`; `compact` clamps descriptions to 2 lines as on the home |
| `usePoll` | E1 | E2, F, G, H | `usePoll<T>(path, ms = 3000)` in `station-ui/src/v3/api.ts`, returning `{ data, error, loading }` where `data` is `T` or null and `error` a string or null; polls every `ms`, keeps the last data beside the error |
| `resetApi` | E1 | E2, F, G, H | `resetApi(): void` in `api.ts`, tests only: clears kept ETags and pollers |
| `hrefV3` | E1 | E2, F, G, H | `hrefV3(page, id?, query?): string` in `route.ts`: the href `goV3` navigates to |
| `pageOf` | E1 | E2 | `pageOf(page: string): PageView | null` in `pages.ts`: how `main.tsx` reads the registry |
| `clearPages` | E1 | E2 | `clearPages(): void` in `pages.ts`, tests only |
| page root blocks | F, G, H | M, L | each page's root element, the first child of `screen`, carries one of `data-block="screen-home"`, `"screen-list"`, `"task-page"`, `"gate-page"`, `"review-overview"`, `"review-spend"` |
| `// covers:` headers | E2, F, G, H | L | each v3 test file starts with one `// covers: <render page>#<block>` line per block it asserts, e.g. `// covers: v3-home#quota` |
| `fixtures.ts` | G, H | — | each page group keeps its own test data in its own directory (`task/fixtures.ts`, `review/fixtures.ts`); neither imports the other's |
| `scripts/station.js` | D | E1 | read only: `formOf` (:697-708) and `/answer` (:1547-1557) define what `postForm` must send |
| `designSkillText` | J0a | J0b, J | `designSkillText(root: string) → string` in `tests/design-skill-text.js`: SKILL.md with `skills/fankeel-design/mockup.md`'s body (frontmatter, `# ` title and the scope line after it removed) spliced in just before `### 4. The success criterion`, CRLF turned to LF, raw text, not flattened; SKILL.md alone when mockup.md does not exist |
| `tests/design-skill-text.js` | J0a | J0b | the file that exports `designSkillText` |
| `tests/skill-size.test.js` | J | L | J lowers only the `fankeel-design` cap; the `fankeel-verify` cap stays 20600 B (:24) |
| v3 render pages | M | — | `.fankeel/render.json` names `v3-home`, `v3-home-extreme`, `v3-list`, `v3-task`, `v3-gate`, `v3-review`, `v3-spend` at `http://127.0.0.1:28888/v3#…`, viewport `1440,900` |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A now | [2026-11-27-station-v3-a-now.md](2026-11-27-station-v3-a-now.md) | §1 | `lib/station-v3.js`, `tests/station-v3-now.test.js` | 450 | `nowOf`, `sessionsOf`, `Row`, `GateSummary` | none |
| B spend | [2026-11-27-station-v3-b-spend.md](2026-11-27-station-v3-b-spend.md) | §1 | `lib/station-v3-spend.js`, `tests/station-v3-spend.test.js` | 400 | `spendOf` | A |
| C card | [2026-11-27-station-v3-c-card.md](2026-11-27-station-v3-c-card.md) | §1 | `lib/station-v3-card.js`, `tests/station-v3-card.test.js` | 450 | `cardOf`, `tabOf`, `gateOf` | A, B |
| D routes | [2026-11-27-station-v3-d-routes.md](2026-11-27-station-v3-d-routes.md) | §2 | `scripts/station.js`, `tests/station-v3-routes.test.js` | 300 | v3 HTTP paths | A, B, C |
| E1 data | [2026-11-27-station-v3-e1-data.md](2026-11-27-station-v3-e1-data.md) | §3 | `station-ui/src/v3/types.ts`, `station-ui/src/v3/api.ts`, `station-ui/src/v3/route.ts`, `station-ui/src/v3/pages.ts`, `station-ui/src/v3/api.test.ts` | 470 | `api.ts`, `types.ts`, `route.ts`, `pages.ts` | none |
| E2 shell | [2026-11-27-station-v3-e2-shell.md](2026-11-27-station-v3-e2-shell.md) | §3 | `station-ui/vite.config.ts`, `station-ui/src/v3/main.tsx`, `station-ui/src/v3/Shell.tsx`, `station-ui/src/v3/GateDrawer.tsx`, `station-ui/src/v3/Palette.tsx`, `station-ui/src/v3/shell.test.tsx` | 590 | `Shell`, `useGateDrawer`, `GateDrawer` | E1 |
| F home | [2026-11-27-station-v3-f-home.md](2026-11-27-station-v3-f-home.md) | §4 | `station-ui/src/v3/home/` | 800 | none | E1, E2, G |
| G task | [2026-11-27-station-v3-g-task.md](2026-11-27-station-v3-g-task.md) | §5 | `station-ui/src/v3/task/` | 780 | `GateAnswer` | E1, E2 |
| H review | [2026-11-27-station-v3-h-review.md](2026-11-27-station-v3-h-review.md) | §6 | `station-ui/src/v3/review/` | 790 | none | E1, E2 |
| I pane | [2026-11-27-station-v3-i-pane.md](2026-11-27-station-v3-i-pane.md) | §7 | `hooks/pane-status.ts`, `hooks/pane.ts`, `hooks/pane-svg.ts`, `tests/pane-v3-overview.test.js` | 350 | none | none |
| M bundle | [2026-11-27-station-v3-m-bundle.md](2026-11-27-station-v3-m-bundle.md) | §3 | `assets/station-v3/`, `.fankeel/render.json`, `tests/station-v3-budget.test.js` | 200 | v3 render pages | D, F, G, H |
| J0a design-text-1 | [2026-11-27-station-v3-j0a-design-text.md](2026-11-27-station-v3-j0a-design-text.md) | §8 | `tests/design-skill-text.js`, `tests/agents.test.js`, `tests/design-direction.test.js`, `tests/design-guide.test.js`, `tests/design-nature-skills.test.js`, `tests/design-rules.test.js`, `tests/design-screen-jobs-docs.test.js`, `tests/design-traits-phone.test.js`, `tests/design-traits-saas.test.js` | 300 | `designSkillText(root)` | none |
| J0b design-text-2 | [2026-11-27-station-v3-j0b-design-text.md](2026-11-27-station-v3-j0b-design-text.md) | §8 | `tests/design-use-block.test.js`, `tests/design-user-map.test.js`, `tests/design-widths.test.js`, `tests/fanout-text.test.js`, `tests/render-design-review.test.js`, `tests/render-walk.test.js`, `tests/situation.test.js`, `tests/tune-overlay.test.js` | 300 | none | J0a |
| J staged | [2026-11-27-station-v3-j-staged.md](2026-11-27-station-v3-j-staged.md) | §8 | `skills/fankeel-design/SKILL.md`, `skills/fankeel-design/mockup.md`, `tests/skill-size.test.js`, `skills/registry.json`, `docs/90-agent/reference/profile-keys.md`, `tests/design-skill-inject.test.js`, `tests/profile-design-phone.test.js`, `tests/hook-reads-profile.test.js` | 400 | none | M, J0a, J0b |
| K guard | [2026-11-27-station-v3-k-guard.md](2026-11-27-station-v3-k-guard.md) | §9 | `hooks/guard.js`, `lib/situation.js`, `tests/guard-frontend.test.js` | 400 | none | M |
| L blocks | [2026-11-27-station-v3-l-blocks.md](2026-11-27-station-v3-l-blocks.md) | §10 | `scripts/blocks.js`, `skills/fankeel-verify/SKILL.md`, `tests/blocks.test.js` | 400 | none | M |

build order: A, E1, I, J0a; B 等 A; C 等 A, B; E2 等 E1; G 等 E1, E2; D 等 A, B, C; F 等 E1, E2, G; H 等 E1, E2; J0b 等 J0a; M 等 D, F, G, H; J 等 M, J0a, J0b; K, L 等 M

## Coverage

Each group plan carries its own `## Coverage` for its sections; this table maps every spec promise to the group that owns it.

| promise | task |
|---|---|
| New module `lib/station-v3.js` turns the server's shared model … into the small payloads below | A Task 1, A Task 2 |
| `nowOf(model, nowMs)` returns the home payload | A Task 2 |
| `sessionsOf(model, query)` pages every session 50 at a time | A Task 1 |
| `spendOf(model, query)` sums 7, 30 or 90 days of `days[]` rows | B Task 1, B Task 2 |
| `cardOf(root, id, opts)` builds one task card from `focusOf` | C Task 2 |
| `tabOf(root, id, tab, opts)` loads one tab on open | C Task 1 |
| `gateOf(root, id, opts)` returns the gate's question, its options … and the last answer | C Task 2 |
| `scripts/station.js` serves `/station/v3/now.json`, … Each one sends an `ETag` … 304 | D Task 1 |
| v2's `/station/spend?from=&to=&top=` … and `/station/station-data.js` stay unchanged | D Task 1 |
| `/v3` serves `assets/station-v3/index.html`, and `STATIC_V3` serves its assets | D Task 2 |
| A tailnet request without a paired device goes to `/m`, as `/v2` does | D Task 2 |
| Answers reuse `POST /answer` (:1547) unchanged | E1 Task 1 (`postAnswer` via `postForm`) |
| `station-ui/vite.config.ts` gains a second lib-mode build into `assets/station-v3/` … The bundle is committed | E2 Task 2, M Task 1 |
| `station-ui/src/v3/` has its own entry and its own fetch layer, `api.ts` | E1 Task 1, E2 Task 2 |
| The shell has three top tabs, 首頁｜任務｜回顧. The bell … ⌘K … | E2 Task 1, E2 Task 2 |
| The home matches `mockup.html?frame=home` | F Task 1, F Task 2 |
| The task list matches `mockup.html?frame=list` | F Task 3 |
| Neither page scrolls at 1440×900 | F Task 2, F Task 3, M Task 1 |
| The task page matches `mockup.html?frame=task` | G Task 2, G Task 3 |
| The gate page shows the question, options, plain lines, basis, typed answer, send, and the receipt | G Task 1 |
| 回顧總覽 matches `mockup-F5.html` | H Task 1, H Task 2 |
| 回顧・花費 matches `mockup-F4.html` | H Task 3 |
| The sub-tabs 週報, 文件健康 and 探索 link to today's pages | H Task 2 |
| The overview's first row is one of three | I Task 1, I Task 2 |
| The terminal wait is keyed on `gateAt` | I Task 1 |
| The rows below it show the task, the stage dots, … at 328×512 with no scroll | I Task 2 |
| `skills/fankeel-design/SKILL.md` step 3 … moves into `skills/fankeel-design/mockup.md` | J0a, J0b (tests read both files), J Task 1 (cite tests), J Task 2 (the move) |
| `skills/registry.json` is regenerated | J Task 3 |
| The 11-05 slimming eval runs before and after the change | J Task 3 |
| `hooks/guard.js` moves the Situation check from mockup dispatch (:391) to editing front-end files | K Task 1, K Task 2 — the dispatch check stays as well; see K's Coverage |
| A bug fix to an existing block passes when the task's design names the block and its Q | K Task 1 (`fix:` line) |
| `scripts/blocks.js` builds the table from three sources | L Task 1 |
| `blocks.js --affected <page>` lists the tests that guard a removed or renamed block | L Task 2 |
| `skills/fankeel-verify/SKILL.md` runs it on changed pages | L Task 2 |
| The `/v3` home makes no `station-data.js` request and its requests total ≤50 KB | M Task 1 |
| A poll with nothing changed gets 304 with an empty body | D Task 1 |
| A task card and the list's first page each load ≤100 KB | M Task 1 |
| Every v3 page at 1440×900 has no page scroll | M Task 1, M Task 2 |
| SKILL.md is under the new cap, a screenless design task does not read `mockup.md`, and the eval is not worse | J Task 2, J Task 3 |
| Editing `station-ui/src/v3/` with no confirmed Situation is refused | K Task 2 |
| Removing a `data-block` makes `blocks.js --affected` name the test that covers it | L Task 2 |
