---
status: current
last_verified: 2026-11-20
source_of_truth: lib/station.js, scripts/station.js, hooks/leave.js, lib/usage.js, lib/registry.js, lib/prices.js, lib/clear.js, lib/profile.js, lib/serve.js, hooks/inject.js, lib/detail.js, lib/replay.js, station-ui/src/App.tsx, station-ui/src/components, station-ui/src/lib, lib/docsearch.js, lib/desktop.js, lib/mobile.js, lib/hookusage.js, lib/gatepage.js
---

# The station

Every fankeel session on this machine, on one page. This is the reference for
what is on it and where it comes from; the decisions are in
[decisions/2026-09-04-session-station-design.md](../../03-decisions/2026-09-04-session-station-design.md)
and, for how it is found and when it is written,
`docs/99-archive/2026-09-05-station-at-hand-design.md`;
for the curve, the controls and why a deadline replaced a depth,
`docs/99-archive/2026-09-06-station-reads-back-design.md`.

To open it: `/fankeel` does. The prompt asks whether a
station is serving, starts one when none is, writes the page only when none
serves, and names the served page on the
block's `station:` line — the next section has how. `.fankeel/index.html` in
the registry you are in is the static copy beside you (three files: `index.html`, `app.js` and `app.css`; 檔案 and 回顧 need the live station),
`node scripts/station.js --open` opens the newest as a file, and
`node scripts/station.js serve --open` runs the served page by hand, with a
清掉 N 個 button on 現在's 停了沒收 row (`station-ui/src/components/Now.tsx:275`, `<button type="button" className="now-also-b" data-action="clear-stale"`), which never forces. An argument the CLI does not know (`scripts/station.js:177`, `station: unknown argument`) exits 2 before anything is written. `/fankeel-station` is a skill for the
same `serve --open`, for reopening the station by hand once `/fankeel` has
started it — it runs that one command and reads back the URL it printed,
nothing more; the routes, states and fields below stay owned by this page
rather than copied into the skill.

## The `station:` line

The `/fankeel` prompt asks `ensureServe` and, while a station serves, writes
no page: the station renders every request from its own `gather()`, so the
page under `<configDir>/fankeel/` is only the `file://` fallback, written when
nothing serves it. The asking is `ensureServe` (`lib/serve.js:169`, `function ensureServe(opts) {`):
`<configDir>/fankeel/serve.json`, then a `GET` of that record's
`station/health`, which has to answer inside a second. `health()` (`lib/serve.js:102`, `function health(record, timeoutMs) {`) sorts what comes back three ways.

- **answered** — the response names the record's pid. Its body then has to
  carry a fingerprint matching what is on disk right now: `diskFingerprint` (`lib/serve.js:59`, `function diskFingerprint(pluginDir) {`) stamps the mtime and size of lib/station.js (`lib/serve.js:69`, `path.join(dir, 'lib', 'station.js')`), the two files the old shell left under `assets/station/` (`station.js` and `index.html`, which now read `missing`), and the three built files of v2 that `modulesOf` names — a fixed list that ignores its argument (`lib/station.js:1544`, `return PAGE.map((n) => '../station-v2/' + n);`), `index.html`, `app.js` and `app.css` — and `package.json`'s `version`, computed once when the station started serving. A
  station answering with the old fingerprint is stopped and a fresh one
  started, rather than handing back a page a newer checkout no longer matches.
- **busy** — the record's pid is running and the request timed out. A station
  inside a synchronous `gather()` cannot answer, though the OS still accepts
  its connections, so nothing is started, stopped or deleted, and the next
  `/fankeel` asks again.
- **dead** — anything else: no running pid, a refused connection, a status
  other than 200, a body that is not JSON, or another pid. One is started.

The station asks the same question itself on every page load from this
machine — `GET /`, `GET /v3` and `GET /f/<id>/<tab>`. When the fingerprint on disk is no
longer the one it started with, that load is answered with a short page
(`restartPage`, `scripts/station.js:331`, `function restartPage(pid) {`) that polls `station/health`; the
station closes its listeners and `serve.json`, and once the port is free it
starts `scripts/station.js serve --port <the same port>` detached and exits.
The page reloads when another pid answers. Only the CLI's `serve` does this:
`serve()` called in-process, as the tests do, passes no `onStale` and keeps
serving.

The line ends one of six ways, and the first three can be followed by a remote tail:

| the line ends | when |
|---|---|
| `station: <url> (serve was running).` | answered; nothing was started and no browser opened |
| `station: <url> (serve started).` | none answered, so the hook started `station.js serve` detached (no `--open`: no browser opens), and its `serve.json` appeared in time |
| `station: <url> (serve is busy loading; the page fills in when it finishes).` | busy; `<url>` is the record's |
| `station: serve is starting; the page fills in when it binds.` | it was started, and had not written its record when the hook had to answer |
| `<n> stale, <n> live — <file>. Edit the profile with station.js serve --open.` | `FANKEEL_SERVE=off` is set, or the start itself failed: the hook wrote the page, and the counts are that write's |
| `(<error>).` | on those same two paths, the page write threw — a full disk, or a file sitting where `<configDir>/fankeel` belongs. The line then opens `station: the page was not written` instead of the counts and carries the error's first line (at most 65 characters). No station serves on these paths, so there is no url, and the `; <url> still shows the last one written.` ending is not reached from the hook |
| `… phone: https://<dns>/m — Tailscale MagicDNS <dns>.` | appended after any of the first three endings when `station.remote` is on and Tailscale answered: `<dns>` is this machine's MagicDNS name, read from `remote.url` in `serve.json` |
| `… remote off: <reason>.` | appended after any of the first three endings when `station.remote` is on and Tailscale did not answer: the first line of `remote.warning` in `serve.json`, at most 100 characters |

The probe and the wait for the record aim at four seconds of the hook
starting (`SERVE_BUDGET_MS`, `hooks/inject.js:51`, `const SERVE_BUDGET_MS = 4000;`), one short of the five
`.claude-plugin/plugin.json:31`, `"timeout": 5,` gives this hook. The page
write is no longer inside that budget while a station serves: writes measured
a median of 3.0–3.3s and a max of 4.1s, and with the write the warm run's
wall-clock max was 5460ms, over the 5 s timeout
(`docs/90-agent/reports/2026-10-05-inject-cold-start.md`). A busy station is
not given a second: `serve()` (`scripts/station.js:439`, `async function serve(opts) {`) reads the same three answers and joins a busy station as it joins one that answered (under *When
it is written, and where*). The one misreading is a recycled pid with some
other program hanging on the recorded port; it costs one prompt that starts
nothing, and the next asks again. No other prompt asks: an ordinary prompt,
and every prompt of a session with a task, never loads the serve library at all (`hooks/inject.js:203`, `const serveLib = require('../lib/serve.js');` runs only for the one that asks).

The station it starts is a process of its own — detached, with no console and
no window — so it outlives the hook and the Claude Code session that ran it,
and runs until stopped, like any `serve`, unless given `--idle`.
`tests/serve.test.js` starts one from a process that exits at once, under a
second process that exits too, and finds it answering afterwards; it also
blocks a station's own event loop in a process of its own and finds it read
as busy. `FANKEEL_SERVE=off` in the environment turns the probe and the start
off, and the hook writes the page and names the file; `tests/inject.test.js`
runs the hook with it, since a test must not open a browser.

## Where the registries come from

A registry is per workspace and every reader walks up to exactly one, so the
station has to be told, or find out. Eight sources, unioned — and a ninth row
below them that is not a source at all, because it is the one way a root leaves
the set:

| source | what it finds |
|---|---|
| `<config dir>/fankeel/roots.json` (read under every config dir the station reads) | every registry any write of the page has seen with a `sessions/` directory, kept until somebody forgets it on purpose. Rewritten by every write, which is what remembers a registry after its last lead is cleared |
| `<config dir>/modes/<id>/fankeel.lead`, its `root=` line | every registry a session is running a task in right now — the lead is cleared with the badge at `down`, `clear`, `adopt` and the prompt after a stand-down, and pruned after thirty days |
| `<config dir>/sessions/<pid>.json`, its `cwd`, walked up, for every config dir the station reads (below) | every registry a running session is in, whether or not it has started a task |
| the directory the command runs in, walked up — at `SessionEnd`, the ending session's own launch directory | the registry in front of you, including the one whose session is leaving the running set at that moment |
| the registry the caller is writing into — a `task.js` verb's own | the one registry a verb can be sure of, whether or not anything else still points at it: `hideBadge` clears the lead before the page is written |
| the first run, when there is no `roots.json` at all | one walk of every drive, under a five-second budget, on the default form only — `serve`, `--forget` and `--json` return before the check, so a first `serve` or `--json` on a machine sees only what the leads and running sessions point at. What stops it repeating is the file itself: `main()` (`scripts/station.js:1979`, `function main() {`) runs the walk only when `roots.json` is absent, and every `write()` creates it. It runs from the CLI only (`scripts/station.js:294`, `function autoScan() {`) and never from `write()` — the hook calls `write()` only when no station serves (`hooks/inject.js:163`, `The page, written only where no station serves it`; `FANKEEL_SERVE=off` or a failed start), and a walk this long inside a hook would stall the prompt that triggered it |
| `--scan <dir>` | a one-off walk of `<dir>`, eight levels deep, skipping `node_modules`, `.git` and dot-directories, under a sixty-second budget — a directory somebody named gets longer than one nobody asked about. What it finds is remembered, so it is run once per drive |
| `--root <dir>` | anything else |
| `--forget <dir>` | a remembered root a person tells the page to stop tracking |

**Every config dir, every account.** One Claude account signs in per config dir, so the station reads more than its own: `gather` takes `configDirsOf(configDir, station.configDirs)` (`lib/station.js:530`, `function configDirsOf(configDir, extra) {`) — its own dir first, then each dir the machine profile's `station.configDirs` names, once each by resolved path — and reads the leads, the running sessions and `roots.json` above from every one of them; the model carries the list as `configDirs`. Each running session gets `account`, the uuid of the Claude account it runs under. A Desktop tab's liveness file names its host id (`hostSessionId`, `local_<id>`), and Claude Desktop files `claude-code-sessions/<accountUuid>/<orgUuid>/local_<id>.json` under `%LOCALAPPDATA%/Claude-Data/claude_*/` or `%LOCALAPPDATA%/Packages/Claude_*/LocalCache/Roaming/Claude/`, so the folder that file sits in is its account (`lib/desktop.js:53`, `function index(roots) {`, by readdir alone, 116 files on 2026-11-06). Any other session is on the account `oauthAccount.accountUuid` in its config dir's `.claude.json` names (`lib/live.js:214`, `function accountOf(configDir, home) {`; the default `~/.claude` falls back to `~/.claude.json`, no other dir does), read once per dir per gather. A registered session keeps the `account` its own hook recorded; one with none recorded gets its config dir's current account while it runs, and is left unlabelled once stopped, since that dir may have signed in to another account since. The data file carries the uuid as `accountId` on every session and unregistered row — `account` there stays the 花費 page's 7d-reset key. Unverified: whether a second account's Desktop tabs write their liveness file into `~/.claude/sessions/`; on 2026-11-06 only one account had running sessions on the machine measured.

A root whose `.fankeel/sessions/` no longer exists is listed as gone rather
than dropped, and it is never dropped by age: a directory gone for a day and
one gone for a year are marked the same way. It leaves the file on its own
only when the directory itself is gone from disk — a scratch tree from a test
run, not a registry anyone is still looking for — and short of that,
forgetting a registry is something a person does with `--forget`.

**Depth does not bound a walk; a deadline does.** Measured 2026-09-06 on one
machine: a depth-8 walk of a whole drive took 10.7 seconds over 24,151
directories, and a home directory did not finish inside 20 seconds at all. So
`scanRoots` (`lib/station.js:125`, `function scanRoots(dir, depth, opts) {`) takes a deadline and stops when it is spent, and the depth is the
backstop rather than the control. It counts both kinds of cut, and the page's
footer carries them — `depth stopped the scan in N places`, and `the scan ran
out of time` — because a walk that could not reach everything otherwise looks
exactly like one that found everything.

Those two counts reach the footer by two routes. A `--scan` walk is
`discover`'s own, and `discover` (`lib/station.js:153`, `function discover(opts) {`) forwards `opts.deadline` into it, so the
counts come back in the model it builds. The first-run walk is not
`discover`'s — `autoScan` (`scripts/station.js:294`, `function autoScan() {`) does it before `write()` is
called at all — so that walk hands its own numbers in as `opts.scanStats` (`lib/station.js:899`, `const handed = opts.scanStats`).
Both can happen on one call, and then `gather` **adds** them rather than
choosing: cuts summed, timed-out true if either ran short. They are two walks,
not two opinions of one, so neither is authoritative over the other — letting
the handed block win outright threw the `--scan` walk's own counts away, and
the footer then described a walk that was not the one that ran out of time.
Without both routes, the two footer lines are reachable only from a model built
by hand.

The `scannedAt` key sitting beside the roots in that file is the record of the
first-run walk, not the guard against a second: it says when the machine was
swept, how long the walk took (`ms`) and what stopped the sweep. `rememberRoots` (`lib/station.js:86`, `function rememberRoots(configDir, registries, now) {`) owns the root records in `roots.json` and carries every other key across untouched, which is what keeps
that record alive past the next `/fankeel` prompt.

## States

工作's Sessions column reads three states off each row, and the words it draws for them are in
`station-ui/src/lib/sessions.ts:15`, `export const NEED_WORD: Record<Need, string> = { run: '在跑', wait: '等你回答', stop: '停了沒收', land: '走到 land', done: '已結束，沒走完' };`.

| state | meaning |
|---|---|
| `live` | `active: true` and a running process behind it |
| `stale` | `active: true` and no process — `/clear`, a closed terminal, a crash |
| `down` | `active: false` |

The three come from one line in `gather()`
(`lib/station.js:730`, `state: data.active !== true ? 'down' : running ? 'live' : 'stale',`).
A stale row counts as fresh for twelve hours after its last update, the
`lib/registry.js:24`, `const STALE_MS = 12 * 60 * 60 * 1000;` the server clears by, and 工作 keeps the same number
(`station-ui/src/components/Work.tsx:91`, `const FRESH_MS = 12 * 3600e3;`). 現在's 清掉 N 個 posts `/clear` without `force`, so a fresh row is refused there
(`station-ui/src/components/Now.tsx:232`, `const r = rowOutcome(await postForm('/clear', { root: s.root, id: s.id, nonce }), clearWord);`),
and the refusal sends the user to 工作: a stale session's task card carries 仍然清掉, which posts `force=1`
(`station-ui/src/components/Work.tsx:137`, `function ForceClear({ s, p }: { s: Sess; p: PageProps }) {`). The server's
refusal for a row it still counts as running or fresh comes back as the reason `whyWord` writes
(`station-ui/src/lib/outcome.ts:5`, `export function whyWord(reason: string) {`).
The phone page folds the three into gate, run, idle and stuck, stuck being an away session stopped at a command or reported stuck
(`station-ui/src/components/Mobile.tsx:96`, `export const stateOf = (r: MRow): St =>`).

Liveness is asked per config directory. A config directory that cannot be read
counts its sessions as running rather than gone
(`lib/station.js:687`, `const running = ids ? (ids.has(sessionId) || live.keyAlive(theirs, data.pid, data.key)) : true;`)
and marks the row `unknown`
(`lib/station.js:731`, `unknown: data.active === true && !ids,`): the doubt goes to the
loud side, as it does everywhere in this plugin.

A process is also found by the entry's `pid` (the registry page has it): a
CLI that writes only `sessions/<pid>.<hash>.key` and no `<pid>.json` counts as
running while that pid is alive and the key file is there
(`lib/live.js:246`, `function keyAlive(configDir, pid, key) {`).
The entry's `key` is the file name its hook saw beside that pid, and `keyAlive` then
accepts only that exact file
(`lib/live.js:250`, `return key ? names.includes(key) :`), so a later Claude Code process that reused the pid (its
own `.key` carries another hash) does not keep the row running. An entry with no `key` (its hook found no `.key`
beside the pid, as when the hook ran before the CLI wrote one, and `touch` then
drops any earlier `key`) falls back to accepting any `<pid>.*.key`, so that row
has no pid-reuse guard until its next hook run records one. What remains: a
crash that left the old `.key` behind, and a reuse of the pid by another Claude Code
process while that file is still there. No process start time is compared (Node cannot
read one), the same ceiling named at `lib/live.js:35`, `Pid reuse is the ceiling.` for the `<pid>.json` check.

A row's account is the entry's recorded `account`, running or not: the row
names the account the session was started on, so a config dir that signs in to
another account later does not relabel it. An entry with none gets its config
directory's sign-in while it runs, and no label once it has stopped.

## What each row holds

From the entry: `task`, `project`, `stage` on its `route`, `started`,
`updated`, `claims`, `seen` — the git-scanned paths, weak evidence — `notes`,
`next`, `guard`, the `version` of the plugin that
started it — `null` on a record written before that field existed, which is most
of them — and the stage sums of `burn`,
`clock` and `waited`. From `hooks/leave.js:64`, `const spend = {};` on:
`ended`, `model`, `usage`,
`spend`, `gates` — see [registry.md](registry.md). From `lib/prices.js:43`, `const verified = '2026-11-04';`: the dollar figure, and the
date the table was read.

The serialised session carries two dollar figures, `usd` for its own requests and
`agentUsd` for its agents' (`agentCost` is `usage.subagents`, priced the same way as its own `usage`), each `0`
when none of its models is in the price table
(`lib/station.js:1297`, `usd: s.cost && s.cost.priced.length ? s.cost.usd : 0,`,
`lib/station.js:1298`, `agentUsd: s.agentCost && s.agentCost.priced.length ? s.agentCost.usd : 0,`).
How a page shows them is its own choice, and the old page's single `cost(s)` total is gone:
工作's task card adds the two as 這個任務花了 (`costOf`, `station-ui/src/lib/sessions.ts:21`, `export const costOf = (s: Sess) => (s.usd || 0) + (s.agentUsd || 0);`,
drawn at `station-ui/src/components/Work.tsx:341`, `<div data-fact="usd"><dt>這個任務花了</dt>`),
and the phone page's 回顧 list prints the `usd` that `mobile.json` hands it (`station-ui/src/components/Mobile.tsx:350`, `{' · ' + hhmm(d.at) + ' · ' + (usd(d.usd) ?? '—')}`):
a stage row's window, and for an ended task the two already added by the server (`lib/mobile.js:221`, `usd: own === null && theirs === null ? null : (own || 0) + (theirs || 0),`).
The old page's `sessionHeadHtml` became `Head` (`station-ui/src/components/Session.tsx:144`, `function Head({ s, steps, stoppedAt, nonce, onStopped }`),
which adds the two as well (`station-ui/src/components/Session.tsx:190`, `const cost = (s.usd ?? 0) + (s.agentUsd ?? 0);`), on the old session page, of which 工作 draws only tab bodies (see The session page, below).
An unpriced model is not a zero: the task card draws a dash when there is nothing to add
(`station-ui/src/components/Work.tsx:341`, `{usd(costOf(s)) ?? '—'}`).

The old page's `kpiHtml` is now 回顧 › 花費, `SpendTab` (`station-ui/src/components/Spend.tsx:309`, `export function SpendTab({ data: review, range, page }`), in the review bundle.
It has three views, 組成, 每天 and 用量與額度, and `?view=` opens one (`station-ui/src/components/Spend.tsx:233`, `const VIEWS: [View, string][] = [['comp', '組成'], ['day', '每天'], ['use', '用量與額度']];`).
每天 opens with `Kpis` (`station-ui/src/components/Spend.tsx:40`, `function Kpis({ kpi, range, days, note }`): the range total, the 比前一段 delta with the
previous total beside it, the daily average and the costliest day, all from `kpiOf`
(`station-ui/src/lib/spend.ts:148`, `export function kpiOf(facts: Fact[], r: Range, acc: string): Kpi {`). The account split is the chart's legend and 分段, not a
cell of its own, and the period is 回顧's control, shared by its tabs. 額度 is a section of 用量與額度, not a tab:
`Quota` draws one row per account from `quotaRows` (`station-ui/src/lib/spend.ts:170`, `export function quotaRows(data: StationData | null, accounts: Account[], now = NaN): QuotaRow[] {`)
with the 7d meter and `每 1% 7d 額度約` (`station-ui/src/components/Spend.tsx:221`, `每 1% 7d 額度約`). `#/spend/quota7` and `#/spend/quota5h` still parse to this tab with the word kept in `parts`
(`station-ui/src/lib/route.ts:63`, `return to('review', null, tab === 'spend' && SPEND_TABS.has(more[0]) ? [more[0]] : [], undefined, tab);`),
and `viewOf` opens them on 用量與額度 (`station-ui/src/components/Spend.tsx:235`, `export function viewOf(route: { query: URLSearchParams; parts: string[] }): View {`); the stepped 7d and 5h charts have no v2 counterpart.

Every row also carries the registry it belongs to, as `root` on its session
object (`lib/station.js:1291`, `id: s.sessionId, root: s.root, project: s.project, task: s.task,`) — the raw path, not the
shortened label shown on the row — and the clear button sends that same field as `root`
(`station-ui/src/components/Work.tsx:145`, `postForm('/clear', { root, id: s.id, nonce: nonceOf(p), force: '1' })`) rather than a DOM
attribute, because every row is drawn from the polled `window.STATION` in the
browser instead of arriving as markup; see Filtering, and the two views
below.

A project whose profile sets `station.hide: 'true'` produces no row at
all — not a greyed-out one, an absent one. The check is one function,
`hiddenPkeys()` (`lib/station.js:933`, `function hiddenPkeys(model) {`),
and every session under a hidden project is dropped before anything else on
the page is built from it: `flatten()` is where that happens
(`lib/station.js:992`, `const key = pkeyOf(r, s);`, then `if (hidden.has(key)) continue;`), and
everything the page renders — the facets, the charts, three of the home
page's four groups — reads `flatten()`'s output rather than the model
itself, so no view filters a second time. Every aggregation that walks
`model.registries` instead carries its own check, and a new one has to:
the live/stale/down counts `write()` returns for the terminal summary
(`lib/station.js:1525`, `if (hidden.has(pkeyOf(r, s))) continue;`),
the sixth card's gate tally
(`lib/station.js:1030`, `if (hidden.has(pkeyOf(r, s))) continue;`),
the `docs` list `serialize()` hands the page for the 文件 card
(`lib/station.js:1267`, `docs: (r.docs || []).filter((d) => !hidden.has(d.pkey)),`),
the profile list `serialize()` hands the page
(`lib/station.js:1278`, `if (values && values['station.hide'] === true) continue;`) —
an inline copy of the predicate rather than a `hiddenPkeys()` call, because
that loop is keyed by the raw profiles directory rather than by pkey —
`write()`'s detail-file loop described below
(`lib/station.js:1601`, `if (hidden.has(pkeyOf(r, s))) continue;`), and `--json`'s own pass
outside this file
(`scripts/station.js:2001`, `r.sessions = r.sessions.filter((s) => !hidden.has(station.pkeyOf(r, s)));`).
There is no trace on
the page that a project was left out: no count, no note on the footer. `station.js`'s own text
summary — not the served page — does print how many projects it excluded
(`scripts/station.js:2136`, `hidden by station.hide`), but names none of
them; the terminal is the only place the fact surfaces at all.

The last thing a row holds is the completion record `scripts/record.js write`
files at land (`scripts/record.js:237`, `function write(opts) {`): six fields — 要求, 做了什麼, 為什麼這樣做, 驗過・沒驗過, 花費,
還剩什麼 — kept on the registry entry as `s.record`
(`lib/station.js:1318`, `record: s.record || null, card: s.card || null,`) and, for git, in the month's
file under `docs/90-agent/records`. The old page drew it in three blocks you could name in a mockup:
`record` was the card in the opened row, `record-page` the same record at full width on the session page, and
`list-ask` the one-line 要求 under a row in the list; their muted `record-none` and `record-page-none` lines are gone with them.
The six-field `s.record` itself is drawn by no v2 page.

### The stage strip

The old page's stage strip, drawn in an opened 清單 row with a segment per stage sized by `w.to - w.from`, is gone
with the opened row.
The route is drawn as dots instead: `places`
(`station-ui/src/lib/live.ts:22`, `export function places(route: string[] | undefined, stage: string | null | undefined, gate: boolean): Place[] | null {`)
marks each stop `done`, `cur`, `gate` or `todo`, and `Dots` on 現在
(`station-ui/src/components/Now.tsx:144`, `const p = places(route, stage, gate);`) draws them with the stage name beside them and `第 n 站，共 N 站` as their label.
The phone draws its own dots from `dotsOf` (`station-ui/src/components/Mobile.tsx:115`, `export const dotsOf = (route: string[], stage: string): Array<'done' | 'cur' | 'next'> => {`).
The dots draw position, not time: a ten-minute session and a ten-hour one look the same.
A session with no route yet draws 初始化中 on 現在
(`station-ui/src/components/Now.tsx:145`, `if (!p) return <span className="now-stage">初始化中</span>;`), where the old strip said `沒有分階段紀錄`; that line is gone.

Time per stage is drawn where it is a row: 經過 gives each stage-start row its 耗時 up to the next stage or the last request
(`station-ui/src/lib/detail.ts:129`, `took: num(e.t) && num(end) ? took(end - e.t) : null, usd: stageUsd(e.stage)`),
and each step on the old session page's rail adds up its `stages` windows into its own 耗時
(`station-ui/src/components/Session.tsx:52`, `const took = mine.length ? mine.reduce((n, g) => n + g.to - g.from, 0) : null;`). The old third column `等你`, the share of a stage's minutes spent at a gate, has no v2 counterpart.

A stage's dollar figure needs `spend`, which the leave hook writes once, at
session end (`hooks/leave.js:64`, `const spend = {};`) — a live session does not have it yet, and no session that ended
before this shipped ever will. 花費 does not read `spend`: it sums the detail's `days` rows
by stage (`station-ui/src/lib/detail.ts:157`, `function stageCents(d: Detail): Map<string | null, CostStage> {`), main and agent each rounded once,
so a live session has figures too. A stage whose models the price table does not know has no dollar figure,
not a figure of zero: `costOf` returns `usd: 0` there, and `gather` reads `priced.length` before
believing it, so an unpriced stage's own `usd` is `null` rather than a silent
zero (`lib/station.js:776`, `usd: priced ? mine + agents : null,`) — the same
line that folds the session and its agents together rather than pricing the
parent alone, so the stage windows' total matches the session's own `usd` plus `agentUsd`.

### The session page

A session opens in 工作, `#/work/<id>/<tab>`, and the old `#/s/<id>/<tab>` parses to the same place, `talk` read as `chat` and `timeline` as `trail`
(`station-ui/src/lib/route.ts:67`, `return rest[0] ? work(rest[0], TO_NEW[rest[1]] ?? rest[1], rest.slice(2)) : to('now', 'now');`).
The centre tabs are 任務卡, 工作's own card, then the registered ones: diff, only while a file is open, Gate, 派工, 經過 and 對話
(`station-ui/src/lib/worktabs.ts:8`, `export type WorkTabKey = 'diff' | 'gate' | 'dispatch' | 'trail' | 'chat';`). No tab is 任務卡
(`station-ui/src/components/Work.tsx:362`, `const asked = p.route.tab ?? 'card';`), and a word no tab registered falls back to it (`station-ui/src/components/Work.tsx:364`, `const tab = asked === 'card' || workTab(asked) ? asked : 'card';`).
`#/s/<id>/gate` opens the Gate tab, `GateTab`, which draws the gate page's screen
(`station-ui/src/components/GatePage.tsx:503`, `export function GateTab({ s, p, head = false }`). A held gate is answered there, in the `gate-card`
(`station-ui/src/components/GatePage.tsx:703`, `<section data-block="gate-card"`): 送出 holds the answer for `HOLD_MS` and
復原 within it takes it back (`station-ui/src/lib/answer.js:6`, `export const HOLD_MS = 5000;`).
The old five-tab `Session` page (`station-ui/src/components/Session.tsx:454`, `export function Session({ data, load, now, route, go, reload }: PageProps) {`)
is only a source of tab bodies now: 工作 draws three of them
(`station-ui/src/components/Session.tsx:547`, `registerWorkTab({ key: 'dispatch', icon: Bot, label: '派工'`, and the two lines under it),
so what follows of 經過, 派工 and 對話 holds there.

經過 (`SessionTimeline`, `station-ui/src/components/SessionTabs.tsx:37`, `export function SessionTimeline({ detail, now }: { detail: Detail; now: number }) {`)
is one row per event, in time order, 100 to a page: 時間, stage, 事件, 耗時 and 花費
(`timelineRows`, `station-ui/src/lib/detail.ts:113`, `export function timelineRows(d: Detail, now: number): TimelineRow[] {`). The rows are stage starts,
each dispatch out and back, each gate with the answer chosen and how long it waited, prompts, commits, edits and test lines;
a stage's dollars are written once, on the first row of that stage. Past 300 events only the gates, stage moves, commits and
dispatches are kept and the tab says how many were dropped
(`station-ui/src/components/SessionTabs.tsx:88`, `超過 300 列，只留關卡、階段、commit 與派工`). Under the rows 經過 carries 攔截, the hook interceptions
the session met, from `s.intercepts` (`station-ui/src/components/Session.tsx:326`, `function InterceptsBlock({ m }`).

花費 (`SessionCost`, `station-ui/src/components/SessionTabs.tsx:93`, `export function SessionCost({ detail }: { detail: Detail }) {`) is the old
stage × model table cut down to what `costByStage` keeps
(`station-ui/src/lib/detail.ts:174`, `export function costByStage(d: Detail): Cost {`): a total, 主 session and 派工 beside it, the
count of compactions, and one row a stage in route order with 主 session, 派工 and 合計, summed from the detail's `days`
rows. The model, token and cache-column breakdown and the 主迴圈 row have no v2 counterpart. A model the price table does not know
is named under the table and its usage is left out of the sum; a priced-by-family model marks every figure 估.

派工 (`SessionDispatch`, `station-ui/src/components/SessionTabs.tsx:170`, `export function SessionDispatch({ detail, now }: { detail: Detail; now: number }) {`)
is one row per agent, running first and then the newest, with its role, model, stage, state, how long it ran and its dollars
(`agentViews`, `station-ui/src/lib/detail.ts:187`, `export function agentViews(d: Detail, now: number): AgentView[] {`). A row opens into what
the agent was sent and its steps, capped at forty with the rest counted
(`station-ui/src/components/SessionTabs.tsx:253`, `上限 40 步，另有 {a.more} 步沒列出`). The old page's per-dispatch bands, workflow phase rows, request
and peak-context columns and result-size column, and the filter by state, have no v2 counterpart.

對話 (`SessionTalk`, `station-ui/src/components/SessionTabs.tsx:349`, `export function SessionTalk({ detail, talk = null, onMore }`) is what was said, read from the transcript when the
tab is first opened through `GET /station/talk/<id>?from=`
(`station-ui/src/components/Session.tsx:298`, `void getJson<TalkPage>('/station/talk/' + encodeURIComponent(id) + '?from=' + from)`), not from the detail script.
It lists the turns in order and whole, 100 at a time (`PAGE` in `lib/conversation.js:235`, `const PAGE = 100;`), with `已顯示 N / M 輪` and a `再載入 100 輪`
button under them (`station-ui/src/components/SessionTabs.tsx:326`, `已顯示 ${shown} / ${talk.total} 輪`), which is gone once every turn is in. A turn is a
user bubble, a Claude block, 中斷 for an interruption, `compact` with the context it compacted (`412k`, `壓縮前 context`), 摘要 for
the summary after it, or a folded `act` row naming the tools and agents of that turn; each carries `HH:MM` in the reader's time zone, and
text is shown as typed with its line breaks kept. The counting line over the old turns, the kind tally of what the read
left out and the monospace fence have no v2 counterpart. Where the transcript is not on this machine the read answers 404 and the tab lists the
prompts, stage separators and gate answers from the detail instead (`talkOutline`,
`station-ui/src/lib/detail.ts:205`, `export function talkOutline(d: Detail): TalkItem[] {`); any other failure is told with a button to read again.

任務卡 (`CardTab`, `station-ui/src/components/Session.tsx:351`, `function CardTab({ s }: { s: SessionRow }) {`) draws the session's `taskRecord`, which `taskRecordOf`
reads from `task-<stamp>/` under the records bucket: 要求 and 決定, one row a stage with 耗時, the gate's answer, 花費 and a link to that
stage's report, then the commits. When card.md is not filed it falls back to the stages the registry timed.

The old page's 每輪成本 card, `turn-cost`, and its dispatch bar, `.sv-disp`, have no v2 counterpart; what they read is
still in the detail. Every point of the context curve whose request carries tokens carries `points[].usd`, its request priced by `costOf` at
the model it is billed under, so the points add up to `ownUsd`, except for a request with no timestamp (`noTime`), which has no point; and
`compacts` holds one `{ n, t, pre, post, trigger }` per `compact_boundary` of the main session
(`compactsOf`, `lib/detail.js:254`, `function compactsOf(entries, seen) {`). Both arrived with detail cache VERSION 12, and the cache is at 13 now
(`lib/detail.js:747`, `const VERSION = 13;`); a cache kept at 11 after its transcript is gone has no per-turn USD. v2 uses only the count of `compacts`, as 壓縮 context on 花費
(`station-ui/src/components/SessionTabs.tsx:109`, `<dt className="text-muted-foreground">壓縮 context</dt>`). The agent state in 派工 is read by the server, below.

The page's other source is the detail file. `useDetail` reads `GET /station/detail/<id>.js` once per `updated` value
(`station-ui/src/components/Session.tsx:269`, `function useDetail(id: string, has: boolean, updated: unknown) {`); a session with no transcript here
says so in every tab but 任務卡
(`station-ui/src/components/Session.tsx:407`, `這台機器上沒有這個 session 的 transcript`). 關卡 is 工作's Gate tab, `#/work/<id>/gate`, where the old `#/s/<id>/gate` lands: a 回答 rail with the
question, the options, a free-text box and 用講的, 送出 held for five seconds, and beside it the board and the gate's report
(`station-ui/src/components/GatePage.tsx:503`, `export function GateTab({ s, p, head = false }`). The report is
the read of the newest handoff report of the session's current stage
(`lib/gatereport.js:464`, `function read(root, data) {`), delivered in the detail's `gate`.

### One session, opened

The side panel that opened beside a 清單 row, with its sections that start open or shut by the session's state, is gone: opening a row means
following its link to the page above. What the panel drew has these successors, and the rest has none.
The context chart and the five largest rises have no v2 counterpart, though the detail still carries `points` and `rises`.
階段順序 and its backtracks are the stage-start rows of 經過, and `backs` is still in the detail.
分工 and 任務, the plan tasks and the concurrency judgement, have no v2 counterpart; `tasksOf`
(`lib/detail.js:458`, `function tasksOf(root, data, rows) {`) still fills the detail's `tasks`.
派工 is the 派工 tab above. 過程還原, the events by stage with the kind filter, is 經過.
The 記成 TODO link beside a rise or a backtrack is gone with them; `POST /todo` is still answered by the server.

Everything in the detail is read out of the session's transcript by `detailOf` (`lib/detail.js:1025`, `function detailOf(configDir, sessionId, data, opts) {`) and cached; a session with no transcript under
this machine's config directory and no detail cached here has none. Where one was cached here
once, `lib/detail.js:1003` keeps it (`lib/detail.js:1003`, `if (!transcript) return kept ? { detail: kept, fresh: false } : null;`) and the pages draw that instead — a
transcript Claude Code has since deleted leaves the cache as all there is.

An agent's state is `running`, `done` or `lost`, read by `statesOf(d, live,
since)` (`lib/detail.js:1051`, `function statesOf(d, live, since) {`) from three things: the agent's own transcript —
`stepsOf`'s `open` and `lastAt`, or, when there are no steps, whether its
dispatch came back — whether the session is live, and `since`, the session's
current process's start (`startedAt` in Claude Code's
`sessions/<pid>.json`). It reads no `.meta.json`; that file links an agent's
file to its dispatch row (`lib/usage.js:697`, `const meta = readJson(path.join(parent, 'agent-' + id + '.meta.json')) || {};`).
Through `parentAgentId`, the same file also names the stage agent that
dispatched it. No hook writes any of
it. It has finished when its last assistant line carries no
`tool_use`, every `tool_use` it made has its `tool_result`, and that line
closes a message. Not finished, it is `running` while its session is live and
the process now running the session was already running when the agent last
wrote, and `lost` otherwise — the session ended, or came back under the same id
in a new process. A workflow's agents are read the same way. A `running` row names the tool it is
on and what at, and how long it has been on it; a `lost` row names where it stopped. 派工 labels the three 在跑, 完成 and 中斷
(`station-ui/src/components/SessionTabs.tsx:156`, `const STATE_LABEL: Record<AgentState, string> = { running: '在跑', done: '完成', lost: '中斷' };`), and counts the running ones in its head.
The agent's steps are the ones `stepsOf` keeps
(`lib/replay.js:218`, `function stepsOf(file, cap) {`), with any not yet answered kept out of the forty the cap counts.

The `data-block` names the pages draw sit literally in their component files, so `tune.js`'s live mode can point at them:
`station-ui/src/components/Session.tsx:150`, `<section data-block="session-head" className="sd-head" aria-labelledby="sd-title">` is one.

### Where per-stage spend comes from

`usage` is a whole-session total with no stage in it. `summariseTree` (`lib/usage.js:436`, `function summariseTree(transcriptPath, opts) {`) reads the
transcript whole, once, at the end, deliberately; the one exception is a session
with no transcript on disk (CLI 2.1.319), where the Stop hook adds each turn's
usage as it goes (`hooks/stop.js:82`, `const got = hasTranscript ? null : hookusage.fromPayload(payload);`, `lib/hookusage.js:33`, `function fromPayload(payload) {`) and the row prices that. The stages are still derived rather than recorded, since hook
usage carries no stage either: `clock` already holds when each stage was
entered, `registry.windowsFrom` (`lib/registry.js:719`, `function windowsFrom(clock) {`) turns that into windows, and the leave hook passes them (`hooks/leave.js:129`, `const windows = registry.windowsFrom(mine.clock);`) into the same single pass that was
already happening — the parent's pass and each agent's alike, since
`summariseTree` (`lib/usage.js:436`, `function summariseTree(transcriptPath, opts) {`) hands the windows to both halves. Which window a request lands
in is the same tie-break [registry.md](registry.md) states for `spend`, so a
request whose lines straddle a boundary is decided by one rule and not two.

Each window runs to the **next stage's start**, not to its own last touch. The
first starts at `-Infinity`, because the prompt that created the entry is older
than the entry. So the two windows abut and nothing timestamped can fall
between them: a session that sat at a gate for an hour between `survey`'s last
sighting and `build`'s first has that hour, and whatever was spent in it,
attributed to `survey` — the stage that opened the gate — rather than dropped.

`spend` sits beside `burn`, `clock` and `waited` as a field of its own. What is
deleted from `usage` when it is written, and why every existing reader still
sees the shape it always had, is in [registry.md](registry.md).

The page is an `index.html` and a directory. `index.html` is a shell with no session data in it,
copied byte for byte from the `index.html` under `assets/station-v2/`, at the top of
`.fankeel/` (`lib/station.js:1515`, `return fs.readFileSync(path.join(V2, 'index.html'), 'utf8');`); it names two files beside it, `app.css` and `app.js`
(`assets/station-v2/index.html:7`, `<link rel="stylesheet" href="app.css">`), which are what `npm --prefix station-ui run build` left under `assets/station-v2/`,
copied the same way, and with them the editor and review bundles `app.js` lazy-loads beside itself (`station-ui/src/lib/lazy.ts:25`) (`lib/station.js:1513`, `const PAGE = ['index.html', 'app.js', 'app.css', 'editor.js', 'review.js', 'review.css'];`). The vanilla modules the old shell loaded are gone from
`assets/station/`, and `station.css`, still there, is loaded by nothing; what the server still reads from that directory is
`quota-share.js`, for the figures above, `flows.json`, copied beside the page
(`lib/station.js:1546`, `const EMITTED = [...PAGE, 'station/station-data.js', 'station/flows.json', 'station/detail'];`), and the QR decoder
(`scripts/station.js:87`, `const SERVED = ['vendor/jsqr.js', 'flows.json'];`). `station-data.js`
is the only generated one, and holds `window.STATION` — the scan, and nothing
else. The shell is copied rather than pointed at, because the plugin directory
carries its version in its path and the copy under `<root>/.fankeel/` would
otherwise point outside the repository it sits in. When served, `/` and `/v2` answer the same shell with the two
references pointed at `/station-v2/`
(`scripts/station.js:104`, `return v2File('index.html').replace(/(src|href)="app\./g, '$1="/station-v2/app.');`).

Before `station-data.js` arrives there is nothing to draw: the shell is an empty `<div id="root">`
(`assets/station-v2/index.html:10`, `<div id="root"></div>`) and the app polls `/station/station-data.js` every three seconds
(`station-ui/src/lib/poll.js:11`, `export const POLL_MS = 3000;`), each page drawing its own loading state until the first answer.
The old `station.css` placeholders and the `計算中…` spinner are gone with the old shell.

`write()` compares the copied files before writing them, so a prompt that
changed nothing rewrites `station-data.js` alone
(`lib/station.js:1591`, `if (!same(at, text)) fs.writeFileSync(at, text);`). It is written at several
moments, not only on a prompt — *When it is written, and where*, below —
which is why that comparison is there.

The directory is `station/detail/`: one file per session whose transcript is
under this machine's config directory, `station/detail/<id>.js`, holding that
session's detail. `station-data.js` carries whether there is one,
the session's peak context, its count of backward steps, and its `days`,
`spans` and `pkey` — what the home and project pages sum, so neither page
loads a detail file. `detailOf` (`lib/detail.js:1025`, `function detailOf(configDir, sessionId, data, opts) {`) reads the detail and caches it at
`<configDir>/fankeel/station/cache/<session>.json`
(`lib/detail.js:750`, `return path.join(String(configDir == null ? '' : configDir), 'fankeel', 'station', 'cache', sessionId + '.json');`), keyed on the size and mtime
of the transcript, its agents' files and its workflow run files: a session is
read again only when one of them changed, and one that has ended is read once.
A write spends at most a second and a half reading
(`lib/station.js:1563`, `const DETAIL_BUDGET_MS = 1500;`) — the `/fankeel` prompt
writes the page only when no station serves, otherwise the server reads per
request, and a changed session costs about half a second — and a session reached after that reuses its cache as it
stands. `node scripts/station.js` reads every changed session however long it
takes, and `serve` answers the same file at `GET /station/detail/<id>.js`.
`GET /station/shot/<id>.png` answers the screenshot beside that session's
design mockup (`scripts/station.js:1136`, `const shotOf = /^\/station\/shot\/([0-9A-Za-z-]+)\.png$/.exec(url.pathname);`) — the path the gate report put on the gate's
`parts.mockup.shot`, refused unless it is a `.png` under that root's
`.fankeel/build/`. The old 關卡 tab drew it as a thumbnail, which a `file://` image
cannot be on a served page; the v2 gate page draws none, so nothing in `station-ui/src` asks for it now.

The focus page is gone. `GET /f/<id>/plan` and `GET /f/<id>/gate` — the URL the await script prints on its `gate page:`
line, with a `phone:` line under it when a remote is set, both built by `gateLinks` in `lib/render.js`
(`scripts/await.js:421`, `const links = (up ? gateLinks(record, o.session) : []).filter((l) => /^(gate page|phone): /.test(l));`),
or, with no station answering, one `station 沒開，啟動：` line naming `station.js serve` instead — are redirects to `#/s/<id>/<tab>` on the v2 page
(`scripts/station.js:1098`, `if (req.method === 'GET' && focusPage) return redirect('/#/s/' + focusPage[1] + '/' + focusPage[2]);`), so `gate` lands on the gate page above and
`plan` on 經過. `GET /station/focus/<id>.js` still answers one session's data, built by `focusOf`
(`lib/station.js:1455`, `function focusOf(root, id, opts) {`) from the session's registry entry, its handoff directory,
its claimed plans and their ledgers — no `gather()`, and no transcript read
except the one `shellsNow` does for an active session's shells — and held in
memory while the mtimes of those files are unchanged; the shells are read
again on every request, and are empty for an inactive session. The gate detail carries `history` (`gateHistory` rows, newest first, re-read on every request), and each root's row in the status JSON a `mainRed` field (`mainRedOf`, `{ red, tests, at }` or null). The gate page's own read, `/station/detail/<id>.js`,
falls back to that same focus data for a session at its first gate that has no transcript yet
(`scripts/station.js:1126`, `A session at its first gate may have no transcript yet`).
The old `FK_FOCUS` and `FK_GATE.frame` layouts, `gate-frame.js` and `focusBoot` went with the old page.

Both the page and the cache sit where git does not look — the registry copy's
`station/` is ignored and the cache is under the config directory — so the
prompt fragments a replay quotes stay on this machine. So does the full text of
the 對話 tab, which is in neither: `GET /station/talk/<id>` (under Search and the
served files) reads the transcript when asked, and no written copy
holds it.

The Chartroom `.board` task board below is unchanged, but the v2 docs reader draws every code fence, a mermaid one included,
as plain code (`station-ui/src/components/Docs.tsx:65`, `blk('pre', a, e + 1, '<code>' +`); the old `lib/chartroom/` page and its
diagram drawing are not part of it.

`GET /station/board/<sessionId>/<name>.svg` draws a task's Chartroom board —
`<name>.board` directly in that session's build directory,
`.fankeel/build/task-<started>/` (`handoff.dirFor`) — to SVG with the render
code vendored in `lib/chartroom/` (`lib/board.js:66`, `function sceneOf(m, doc, viewId) {`). Nothing in v2 draws it any more: the old session card's
`AI 畫的圖` block is gone, and the gate page draws the board through the `.json` form below. Each session in `station-data.js` still lists its boards as
`boards: [{ name, updated }]` (`lib/station.js:1323`, `boards: Array.isArray(s.boards) ? s.boards : [],`). Like the screenshot it skips the nonce: it is a
GET that writes nothing. `<name>` must match `^[0-9A-Za-z._-]+$` (`lib/board.js:20`, `const NAME = /^[0-9A-Za-z._-]+$/;`) and resolve
inside that directory, or the answer is 404; an unknown session, a name that
fails `board.NAME`, or a file that cannot be read is also 404
(`no such board for that session`). A board that does not parse is
422 (`text/plain; charset=utf-8`) with `checkBoard`'s problems as `checkText`
writes them (`error parse (line N): …`), and any other
failure to draw (the vendored ESM failing to load, say) answers 500
`cannot draw that board: …`. The SVG goes out with
`Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'`, so one
opened in its own tab runs no script.
Labels are wrapped and measured by `lib/diagram/` (`wrap.js`, `measure.js`) before the vendored `scene`,
and `fitBounds` grows the bounds after it (`lib/board.js:68`, `return fitBounds(placeLabels(flip.flipScene(sc, flip.axisOf(doc.recs[viewId]))));`).
A view reads in one of four directions. Chartroom lays it out `LR` or `TB` and
refuses any other `dir`, so `RL` and `BT` are `dir` plus `"flip": true` — or
`"dir":"RL"`/`"BT"` written by hand, which `normalize` (`lib/diagram/flip.js:35`, `function normalize(doc) {`) turns into that form before the check — laid out as `LR` or `TB` and mirrored
on one axis by `flipScene` (`lib/diagram/flip.js:74`, `function flipScene(sc, axis) {`); `toLayout` mirrors the coordinates stored in the
board first, since the editor writes the drawing's own. `checkBoard` takes
`flip` on a view as a known key.

`GET /station/board/<sessionId>/<name>.json` is what the gate page draws
inline (`station-ui/src/components/GatePage.tsx:693`, `<Board src={'/station/board/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(board) + '.json'`): `{ svg, check, changes, editable, root, dir, categories }` — the SVG (on a GET, `null`
when the check has an error; an `edit` answer always carries the freshly rendered
SVG of the edited board, even when its check still fails, since an edit is
refused only for problems it adds), `checkBoard`'s result, the board's `<name>.changes.jsonl`,
whether the session waits at a gate (`gateAt`, or a pending question), and the
board's root view id, which new nodes and edges go in, its direction (`LR`, `RL`,
`TB` or `BT`, `board.viewDir`), which the toolbar's 排版方向 select shows and sets
as one `set` op on that view, and the board look's
`CATEGORIES` (`lib/board-look.js:14`, `const CATEGORIES = Object.freeze({`) as `[{ id, name }]`, the add-node tool's choice of category.
`check` also lists six geometry codes (`node-overlap`, `outside-frame`, `edge-through-node`, `label-overlap`,
`text-overflow`, `outside-bounds`) at `level: 'warn'`, and `ok` stays true with them (`lib/board.js:262`, `leave it true.`).
`POST /station/board/<sessionId>/<name>` carries the nonce and `op`: `edit`
(`batch`, a Chartroom op batch, and `text`, the line shown for it), `mark`
(`target`, `note`) or `drop` (`at`, the change's index; an edit is undone with
its inverse). It answers the same JSON; `409` when the session is not at a
gate, `422 { errors }` when the batch would add a reference problem, and then
the file is not written (`lib/board-edit.js:87`, `const change = append(file, { at: Date.now(), kind: 'edit',`,
[the 10-27 decision](../../03-decisions/2026-10-27-gate-board-inline.md)).
A `.svg` that does not parse, or an `edit` or `drop` on a board that does not parse, is
`422` (`text/plain`) with `checkText`'s lines, and the file is not written.

`days` and `spans` are a second derivation, and they do not replace `spend`.
`extract()` computes them in the same transcript read that fills the detail,
so a live session has them. A request's stage there is the last step of
`seq` at or before its timestamp — `task.js stage` commands first, `moves` or
`clock` only when the transcript holds none — and a request older than the
first step has stage `null` rather than falling into a first window that
starts at `-Infinity`; the rule is `stageWhen` (`lib/detail.js:533`, `function stageWhen(seq, t) {`), which
`station-ui/src/lib/detail.ts:101`, `export function stageAt(seq: SeqStep[] | undefined, t: number | null): string | null {` repeats for the rows it draws. Each row is one local calendar day, one stage, one model
and one of `main`, `agent` or `workflow`, so a session that crosses midnight is
spent on both days, and the rows' dollars sum to the detail's `usd`. `spans`
holds the time the same way — `main`, `wait`, `agent` and `workflow` — with
`main` and `wait` clipped to the session's first and last request, and `agent`
and `workflow` running from an agent file's own first request to its last.

### The bell panel, the gate page and `/m` on a held gate

A held gate is answered from four places — 現在's gate card, the drawer, 工作's Gate tab and the phone's session page — and they share one rule: the answer is held for
five seconds with a 復原 before it posts, then `POST /answer`
(`station-ui/src/lib/answer.js:6`, `export const HOLD_MS = 5000;`). 現在's card answers one single-choice question in place, with its option chips and 送出回答,
and sends anything else to the Gate tab (`station-ui/src/components/Now.tsx:156`, `const expand = hrefOf('work', g.id, 'gate');`). The page's `openGate`, the header's bell
and ⌘K all open the same drawer
(`station-ui/src/App.tsx:4`, `頁裡的 openGate、鈴鐺與 ⌘K 都開同一個閘門抽屜`), and `App` sends from it with `submit`
(`station-ui/src/App.tsx:144`, `const submit = (answers: Record<string, string>, short: string) => {`), which keeps the card off the list while the hold runs.

The old bell panel, with its `gfree` free-text box, its mic button and `fkListen`, its `fk:shut`, `station.fkBox` and
`.fkg`, `.fkx` and `.fkr` grips and its sizes in `station.css`, is gone, and `GateDrawer` has none of them.
`GateDrawer` (`station-ui/src/components/GateDrawer.tsx:62`, `export function GateDrawer({ gate, open, onOpenChange, onSubmit }: Props) {`)
is a right-hand sheet on a desktop and a bottom drawer under 768px
(`station-ui/src/components/GateDrawer.tsx:15`, `const NARROW = '(max-width: 767px)';`). It lists every option with its
description and a number key; the first option is already picked, `1`–`9` pick and Ctrl or ⌘ with Enter sends
(`station-ui/src/components/GateDrawer.tsx:89`, `if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {`). The send button's text is the answer it will send or the reason it cannot:
a multi-select question is not answered there but on the full report page
(`station-ui/src/components/GateDrawer.tsx:79`, `? '這題可複選，請到完整報告頁回答'`), and 看完整報告 links to `/f/<id>/gate`
(`station-ui/src/components/GateDrawer.tsx:117`, `href={'/f/' + encodeURIComponent(gate.id) + '/gate'`). 稍後再答 closes it unanswered.
The toast after a send, `HeldToast`, says what was sent and to whom and carries 復原
(`station-ui/src/components/GateDrawer.tsx:215`, `export function HeldToast({ short, task, seconds, onUndo, onDismiss }: Held) {`).

The Gate tab, the old gate page's screen, keeps the free-text answer and the mic. Its rail's `useMic`
(`station-ui/src/components/GatePage.tsx:468`, `function useMic(free: string, setFree: Dispatch<SetStateAction<string>>) {`) fills the answer box with what it hears
and sends nothing until 送出 is pressed; `answersOf` sends the picked option, or the typed words, or both
(`station-ui/src/components/GatePage.tsx:41`, `export function answersOf(qs: Question[], picks: Picks, free: string): Record<string, string> | null {`), and
a board mark rides along as a `標記：` line (`station-ui/src/components/GatePage.tsx:30`, `export function markLine(text: string, marks: BoardChange[]): string {`).
`held`, in the old page's sense, is now whether the session has a question to answer: with none, the rail says the gate is answered in Claude
Desktop or that the session is not at a gate, and only the second case makes the board read-only
(`station-ui/src/components/GatePage.tsx:742`, `function NoAnswer({ waiting, id }: { waiting: boolean; id: string }) {`). The page is a left column, `gp-work`, of head, board and report, with the
answer rail beside it (`station-ui/src/components/GatePage.tsx:688`, `<div className="gp-grid">`), and the old `.gt-frame`, `.gt-grid` and `gt-one` classes are gone.

On `/m` there are four tabs in a bottom bar, 等你, Sessions, TODO and 回顧, at `#/`, `#/sessions`, `#/todo` and `#/review`, with the 等你 count on 等你
(`station-ui/src/components/Mobile.tsx:109`, `{ key: 'inbox', label: '等你', href: '#/', Icon: Inbox }, { key: 'sessions', label: 'Sessions', href: '#/sessions', Icon: SquareTerminal },`;
`station-ui/src/components/Mobile.tsx:679`, `<nav data-block="m-tabbar" className="m-tabs" aria-label="主要分頁">`). Leaving 等你 for another tab leaves one history entry and the other tabs swap in place, so back lands on 等你 first
(`station-ui/src/components/Mobile.tsx:630`, `const navTab = (to: (typeof TABS)[number]) => {`), and every layer deeper pushes one, so back closes them one at a time (`station-ui/src/components/Mobile.tsx:61`, `export function useNav() {`).
`#/s/<id>`, with or without `/gate` and `?m=<computer>`, is a session's page; `#/set/<page>`, `#/about`, `#/files` and `#/remote` are ☰'s pages; `#/done`, the old 完成, is 回顧;
and every other hash, `#/pair/<code>` and the old `#/ask` and `#/rc` included, is 等你 (`station-ui/src/components/Mobile.tsx:101`, `export const tabOf = (hash: string): Tab =>`).
The top bar holds ☰, the tab's name and whether the computer answers (`station-ui/src/components/Mobile.tsx:652`, `{top && <header data-block="m-topbar" className="m-top">`).
`App` answers `/m` with `Mobile` and no `Shell` (`station-ui/src/App.tsx:201`, `if (location.pathname === '/m') return <Mobile`), and `Mobile` takes App's `data` and `load` without reading them
(`station-ui/src/components/Mobile.tsx:598`, `export function Mobile({ now, reload }`): its lists are read from `GET /station/mobile.json` every five seconds,
and not while a session's page is open (`station-ui/src/components/Mobile.tsx:603`, `const list = usePoll<MobileModel>(tab === 'session' ? null : '/station/mobile.json', 5000);`).

Every tab follows one 範圍, a machine and a project, 全部機器 · 全部專案 until one is picked (`station-ui/src/components/MobileInbox.tsx:24`, `export const inScope = (r: { machine?: string; project?: string }, s: Scope) =>`).
The 範圍 chip above each list opens `m-scope-sheet`: a search box, 全部, the pinned projects, the five latest and the machines with their state and when last seen, the pins kept in the browser's `fankeel.m.pins`
(`station-ui/src/components/Mobile.tsx:439`, `function ScopeSheet({ machines, projects, scope, onPick, onClose, dock }`).
等你 is `MobileInbox` (`station-ui/src/components/MobileInbox.tsx:42`, `export function MobileInbox({ rows, scope, host, open, toastIn = null }`): one row a held gate, with the task, project, machine, stage and first question, linking to the session's page.
A row whose ask is one single-select question with options is answered on the row by `MobileAsk compact` (`station-ui/src/components/MobileInbox.tsx:30`, `const simpleOf = (r: MRow) =>`),
and a swipe left past 35% of the row, at least 64px and twice as far across as down, sends its `(Recommended)` option, only ever a real one
(`station-ui/src/components/MobileInbox.tsx:84`, `if (-dx < Math.max(64, e.currentTarget.clientWidth * 0.35) || Math.abs(dx) < 2 * Math.abs(t.clientY - s.y)) return;`;
`station-ui/src/components/MobileInbox.tsx:32`, `const recOf = (q: PQuestion) => q.options.find((o) => RECOMMENDED.test(o.label))?.label;`).
Either is held for `HOLD_MS` with 復原 and then posted to `/answer`, through `/station/peer/<name>` for another computer's
(`station-ui/src/components/MobileInbox.tsx:65`, `const got = await postForm(base + '/answer', { root: r.root, id: r.id, answers: JSON.stringify(answers) });`); several questions or a multi-select one is a 回答 N 題 or 選答案 link to the session's page instead
(`station-ui/src/components/MobileInbox.tsx:110`, `{qs.length > 1 ? '回答 ' + qs.length + ' 題' : '選答案'}`), and an offline computer's gates sit under their own heading with when it was last seen and no buttons
(`station-ui/src/components/MobileInbox.tsx:107`, `{r.was ? <p className="sd-p text-muted-foreground"><Clock aria-hidden="true" />`). The inbox stays mounted, hidden, on every tab, so a held answer keeps counting, and off 等你 its toast draws at the top
(`station-ui/src/components/Mobile.tsx:670`, `<div hidden={top !== 'inbox' || !m}><MobileInbox`). Under it a link counts the other sessions running and stopped and opens Sessions
(`station-ui/src/components/Mobile.tsx:671`, `其他 session：{nRun} 個在跑、{rest.length - nRun} 個停著`), and above it the pairing card shows only while the phone is unpaired or has just paired
(`station-ui/src/components/Mobile.tsx:664`, `{(unpaired || pairOk) && <Pair auto={pairCode} onSpent={() => setPairCode(null)} onPaired={paired} />}`).

Sessions groups the open sessions in scope under 等你, 在跑 and 停著, each row with its project, machine, live dot, the route's dots and its away line, the whole row a link to the session's page
(`station-ui/src/components/Mobile.tsx:148`, `const GROUPS: { h: string; st: St[] }[] = [{ h: '等你', st: ['gate'] }, { h: '在跑', st: ['run', 'stuck'] }, { h: '停著', st: ['idle'] }];`;
`station-ui/src/components/Mobile.tsx:286`, `function SessionsScreen({ poll, rows, host, now, open }`).
TODO is `MobileTodos` over `GET /station/todos.json` (see [Reaching the station from a phone](#reaching-the-station-from-a-phone), below): the scope's project dir, or with 全部專案 every project the `mobile.json` rows name,
merged, another computer's through `/station/peer/<name>` (`station-ui/src/components/Mobile.tsx:320`, `function TodoScreen({ scope, host }: { scope: Scope; host: string }) {`;
`station-ui/src/components/MobileTodos.tsx:63`, `export async function loadTodos(base: string, root: string | null, task?: string, machine?: string): Promise<Loaded> {`), grouped Ready, 待決定, Blocked and Watch, read only,
with a link to the desktop's whole table (`station-ui/src/components/Mobile.tsx:328`, `到桌機看 TODO 全表`).
回顧 lists what finished in the last 48 hours (`station-ui/src/components/Mobile.tsx:344`, `48 小時內完成的`) and links to the desktop's 回顧 (`station-ui/src/components/Mobile.tsx:676`, `到桌機 回顧 看總覽、花費、週報`).

☰ opens `m-drawer` from the left, on a tap only: 範圍, 檔案, then 設定's 配對, 機器, 從手機答, 語音 JUSSAY and 深淺色, then 關於
(`station-ui/src/components/Mobile.tsx:362`, `function MenuSheet({ scope, machines, onScope, to, onClose, dock }`); each page is `PageBody` under a back header
(`station-ui/src/components/Mobile.tsx:536`, `function PageBody({ k, poll, rows, host, onPaired, open }`).
配對 scans the desktop's QR or takes the 8-character code and posts `/station/remote/pair`
(`station-ui/src/components/Mobile.tsx:380`, `const r = await postForm('/station/remote/pair', { code, name: deviceName(navigator.userAgent) });`); `#/remote` is the same page, and a code in a `#/pair/<code>` hash is sent once,
only when `mobile.json` answers 401 (`station-ui/src/components/Mobile.tsx:608`, `網址帶的配對碼只在 mobile.json 回 401 時送一次`). Unpairing stays on the desktop's 手機遠端 card, since `/station/remote/revoke` is this machine's only.
鎖定畫面通知 (Web Push) asks `GET /station/push/key` whether this computer pushes at all, `{ on, key }` with the VAPID public key only while `notify.push` is `on`
(`scripts/station.js:1377`, `if (req.method === 'GET' && url.pathname === '/station/push/key') {`), and keeps or drops one phone's PushSubscription with `POST /station/push/subscribe` and `POST /station/push/unsubscribe`;
a subscribe while `notify.push` is `off` answers 409 with `OFF_TEXT`
(`scripts/station.js:1273`, `if (req.method === 'POST' && (url.pathname === '/station/push/subscribe' || url.pathname === '/station/push/unsubscribe')) {`). Through the tailnet all three need a paired device.
機器 lists `mobile.json`'s `machines` with their state (`station-ui/src/components/Mobile.tsx:549`, `<ul className="m-rows" data-block="m-machines">`).
從手機答 lists this computer's open projects by project dir and sets each one's `gate.station` to 關, 1, 2 or 5 分 with a `POST /profile` of `scope=project`
(`station-ui/src/components/Mobile.tsx:561`, `const r = await postForm('/profile', { scope: 'project', project: root, key: 'gate.station', value });`); another computer's projects are left out, since `/profile` is not in `FORWARD`.
檔案 lists the open sessions and sends each to its page's Diff tab (`station-ui/src/components/Mobile.tsx:580`, `到 session 的 Diff 看改過的檔`).

A session's page is `MobileSession` (`station-ui/src/components/MobileSession.tsx:404`, `export function MobileSession(p: Props) {`): a back button, the task, project, machine, route position and state, and •••,
over five tabs, 對話, 進度, Diff, 派工 and TODO (`station-ui/src/components/MobileSession.tsx:306`, `export const TABS = ['對話', '進度', 'Diff', '派工', 'TODO'];`), changed by a tap, the arrow keys,
or a sideways swipe on the content of at least 60px that starts more than 24px from either edge (`station-ui/src/components/MobileSession.tsx:322`, `export function paneSwipe(x0: number, dx: number, dy: number, width: number): -1 | 0 | 1 {`).
對話 is read by `usePhone` from `GET /station/phone.json` every two seconds (`station-ui/src/components/MobileSession.tsx:68`, `function usePhone(id: string, base: string) {`).
進度 is the question now waiting and the route's stops; Diff is `MobileFiles` embedded, the session's changed files
(`station-ui/src/components/MobileSession.tsx:618`, `root ? <MobileFiles embedded changed={changed} project={root} task={task} onBack={() => setPane(0)} />`;
`station-ui/src/components/MobileFiles.tsx:163`, `export function MobileFiles({ changed, project, task, onBack, embedded = false }`),
each opening read-only and full-screen with 內容, 改動 and a download; a binary file or one over 2 MB only downloads.
派工 is the Agent and Task calls in the last 50 chat lines and what still runs in the background (`station-ui/src/components/MobileSession.tsx:316`, `export function dispatchesOf(chat: Line[], bg: Bg[]): Disp[] {`),
and TODO is `MobileTodos` kept to this session's entries (`station-ui/src/components/MobileSession.tsx:621`, `root ? <MobileTodos base={base} root={root} task={id} empty="這個任務沒有 TODO" />`).
A held gate shows as a bar above the reply box that says 回答這題, or 回答 N 題, with the seconds left
(`station-ui/src/components/MobileSession.tsx:113`, `function GatePeek({ gate, held, now, there, error, off, onOpen, onUndo }`); the sheet `GateSheet`
(`station-ui/src/components/MobileSession.tsx:138`, `function GateSheet({ id, task, gate, local, off, onSend, onClose }`) rises once per gate and draws `MobileAsk`, with 看完整報告 only for this computer's session
(`station-ui/src/components/MobileSession.tsx:143`, `{local && <a className="sd-link inline-flex min-h-11 items-center" href={'/f/' + encodeURIComponent(id) + '/gate'}>看完整報告</a>}`), and 稍後再答 folds it.
A pick is held for 5 seconds (`HOLD_MS`) and then posted to `/answer`; meanwhile the bar says 已送出 with the countdown and 復原答案
(`station-ui/src/components/MobileSession.tsx:120`, `已送出「{held.short}」`), and a gate the hook has handed back to the terminal says so
(`station-ui/src/components/MobileSession.tsx:126`, `hook 已把這題交回終端，要在電腦上答。`). While another computer's session cannot be read, its gate shows no answer button
(`station-ui/src/components/MobileSession.tsx:450`, `const off = Boolean(machine) && phone.status === 'fail';`).
Above the reply box 問判官, 下一站 and 全部 skill send fankeel's commands through `/phone/say`, 全部 skill as a sheet of 暫停, 下一站, 問判官, 看 diff and 從 TODO 開任務
(`station-ui/src/components/MobileSession.tsx:309`, `export const SKILLS: Skill[] = [`). Under them `Composer`, from `MobileMedia.tsx`, sends text, photos and dictation through `POST /phone/say`, with no attaching first
(`station-ui/src/components/MobileSession.tsx:484`, `const r = await postForm(base + '/phone/say', { root, id, text });`); while a single question is held, its text is that question's answer instead
(`station-ui/src/components/MobileSession.tsx:672`, `onSend={v?.gate && v.gate.questions.length === 1`).
••• holds 交還電腦, which posts `/phone/detach` (`station-ui/src/components/MobileSession.tsx:522`, `const r = await postForm(base + '/phone/detach', { root, id });`),
停止這個 session, which posts `/station/stop` on a second press within four seconds (`station-ui/src/components/MobileSession.tsx:24`, `const ARM_MS = 4000;`;
`station-ui/src/components/MobileSession.tsx:530`, `const r = await postForm(base + '/station/stop', { session: id });`), and 複製 session id.
A session on another computer, `?m=<name>`, is read and acted on through `/station/peer/<name>/`, its changed files, TODO and stop included
(`station-ui/src/components/MobileSession.tsx:409`, `const base = machine ? '/station/peer/' + encodeURIComponent(machine) : '';`).
The old per-session screen with its six pane tabs and its 總覽 of `lib/overview-fields.json` cells, the read-only unregistered-session screen, the 現在 and 完成 tabs, the quota sheet,
the 遠端與配對 sheet with its RC list, the account filter chips and the 新增電腦 button are not in v2's `/m`.

### Filtering, and the two views

Everything on the page is built in the browser from the one file the server rewrites on
every request. `App` reads `/station/station-data.js` every three seconds
(`station-ui/src/lib/poll.js:11`, `export const POLL_MS = 3000;`) and turns it into the `window.STATION`
object (`station-ui/src/lib/poll.js:19`, `const data = parseStation(result.text);`); each page then filters that object where it
stands, which is what lets one facet narrow a chart and a table together. A read that fails keeps the
last data and puts one line above it saying why and when it was last read
(`station-ui/src/components/BlockState.tsx:39`, `最後讀到 {readAtLabel(load.readAt)}，下面是那時的資料`).

`station.hide` is not one of the filters below, and does not sit beside them on this page. Every filter
from here down narrows what the browser draws from data that already arrived: clearing a facet or the
search box brings a row straight back, because it was in `window.STATION` all along. `station.hide`
instead runs once, before that, in `flatten()`
(`lib/station.js:987`, `function flatten(model) {`), which `serialize()` calls to build `sessions` before any of it
reaches the browser (see What each row holds, above). There is no view state that could bring a hidden
project's rows back, because the browser never received them; the only way is to change the profile and
reload.

The page has one route table, `parseRoute`, and `hrefOf` is its inverse
(`station-ui/src/lib/route.ts:35`, `export function parseRoute(hash: string): Route {`). The shell has four pages, 現在, 工作, 檔案 and 回顧, plus 偏好
(`station-ui/src/lib/route.ts:7`, `export type PageKey = 'now' | 'work' | 'files' | 'review' | 'prefs';`), and every other hash goes to 現在.
The old eight pages' hashes still parse, each to its new place: `#/s/<id>` and `#/s/<id>/gate` to 工作 on that session, `#/sessions` and `#/list` to 工作,
`#/projects/<pkey>` and `#/p/<pkey>` to 工作's TODO column (`?left=todo&project=<pkey>`), `#/docs` to 檔案 with `mode=doc`, `#/weekly` to 回顧 › 週報,
`#/spend` to 回顧 › 花費 and `#/settings` to 偏好. `hrefOf` writes the new form for a new key and the old form for an old one, which `parseRoute` then turns
(`station-ui/src/lib/route.ts:111`, `export function hrefOf(page: PageKey | LegacyKey, ...args: (string | undefined)[]): string {`).
A page with no component registered draws only a 新版尚未完成 strip
(`station-ui/src/App.tsx:31`, `function Fallback({ note, detail, ...p }: PageProps & { note?: string; detail?: string }) {`); `legacy` is parsed on the route but no component reads it. 現在, 工作 and 檔案 register theirs
(`station-ui/src/components/Work.tsx:424`, `registerPage('work', (p) => <Work {...p} />);`, and the same line at the foot of `Now.tsx` and `Files.tsx`) and 回顧 is registered by `App`
(`station-ui/src/App.tsx:51`, `registerPage('review', ReviewPage);`), so the session page described below reaches the screen only as 工作's 經過, 派工 and 對話 tabs, and 文件 only as 回顧's 文件健康 tab and at `#/docs/prose`
(`station-ui/src/components/Review.tsx:541`, `if (tab === 'health') return <div data-block="rv-health"><Docs`). 偏好 is `Settings`, and `#/prefs/about` is 關於, the old footer
(`station-ui/src/App.tsx:212`, `{route.tab === 'about' ? <About load={load} host={host} footer={footerOf(data)} /> : <Settings {...props} />}`).
There is no `#/cmp`, no `#/days`, no `#/tour` and no `#/d/<day>`: a day in the hash no longer marks anything.
There is no left nav. The top bar, `Shell`, holds the project switch, the four tabs, the live dot, the bell with the 等你 count, ⌘K and the 偏好 gear
(`station-ui/src/components/Shell.tsx:19`, `export const TABS: Tab[] = [`). Under 640px only the tabs and the gear stay, and the 等你 count moves onto 現在's tab
(`station-ui/src/components/Shell.tsx:147`, `{key === 'now' && n > 0 && <span data-count="now-gates"`).

Since the 2026-10-01 layout (`docs/99-archive/2026-10-01-station-layout-design.md`) each page opens with
a header block, and the v2 pages keep that where they have one: 現在 is `data-block="now-page"`
(`station-ui/src/components/Now.tsx:428`, `<div data-block="now-page"`) and 工作 is `data-block="work"`
(`station-ui/src/components/Work.tsx:395`, `<div className="wk" data-block="work">`).

**現在**, `#/`, is `Now`: the old home page and 進行中 are one page. Its main column opens with 等你決定, the held gates, longest wait first
(`station-ui/src/components/Now.tsx:52`, `export function gatesOf(sessions: NowSession[], now: number, held: ReadonlySet<string>): GateCard[] {`);
a gate whose answer is still held is left off. Under them one line names each file two or more running sessions claim and one folds the 停了沒收 sessions,
then 在跑 has a row for every live or waiting session, with today's spend split across them in a bar
(`station-ui/src/components/Now.tsx:78`, `export function runsOf(sessions: NowSession[], now: number): Run[] {`). The side column is each account's 5h and 7d rings and 今日落地
(`station-ui/src/components/Now.tsx:379`, `<aside className="now-side" data-block="now-quota" aria-labelledby="now-h-quota">`).
The 停了沒收 line's 清掉 N 個 holds for five seconds with 復原 on a toast, then posts `/clear` one session at a time and never forces
(`station-ui/src/components/Now.tsx:232`, `const r = rowOutcome(await postForm('/clear', { root: s.root, id: s.id, nonce }), clearWord);`); the first refusal is written in the toast.
The old 進行中 cards 正在跑, 可能停了 and 未登記, its 帳號 seg and its hundred-row paging went with that page.

**Sessions**, the old `#/sessions` page, and its 停了沒收 card are gone; `#/sessions` opens 工作, and clearing from the shell is two buttons there.
The Sessions column's head carries 清掉 N 個 while any registry holds a session stale for twelve hours or more
(`station-ui/src/components/Work.tsx:96`, `export function staleByRoot(all: Sess[], now: number): Map<string, Sess[]> {`), and posts `/clear-stale` once per registry;
a stale session's task card carries 仍然清掉, which posts `/clear` with `force`. Both hold the post for five seconds with 復原 on a toast, then reload the data;
a page not served by a station, where `data.serve` is not true, has both disabled. The old 清單's search box, filters, 比較, sort columns and `list-registry` card have no v2 counterpart.

The old page's own re-read loop, its `station/health` poll with the `serve 沒有回應` bar and the `serve 已停` pill, and
its `[hidden]{display:none!important}` stylesheet line went with the old page. What stands is the three-second read above, whose failure the
`load` state shows on every page, and `serve`'s `/` answering the same page as `/v2`. Nothing on the page polls a
detail: a session page asks for `/station/detail/<id>.js` once
(`station-ui/src/lib/detail.ts:44`, `export const detailUrl = (id: string) => '/station/detail/' + encodeURIComponent(id) + '.js';`).

The theme is one two-state toggle at the head of 偏好, stored in `localStorage` under `fk-v2-theme` and applied as a `dark` class
(`station-ui/src/App.tsx:84`, `localStorage.getItem('fk-v2-theme') === 'light' ? 'light' : 'dark'`); the phone page's toggle flips the class alone and stores nothing.
`station.theme`, `station.dash`,
`station.lang` and `station.fkBox`, the keel `data-style`, and the three-state 跟隨系統/淺色/深色 button belonged to the old page and
nothing reads them; 偏好 › 關於 says the language is 繁中
(`station-ui/src/components/Shell.tsx:95`, `<span>介面語言 繁中</span>`).

花費 is a tab of 回顧, `#/review/spend`, and the old `#/spend` lands there; it is `SpendTab`
(`station-ui/src/components/Spend.tsx:309`, `export function SpendTab({ data: review, range, page }`), loaded with the review bundle. The old four tabs
(總覽, 7d 額度, 5h 額度, 明細) are three views now, 組成, 每天 and 用量與額度, picked in `spend-head` beside a 帳號 select and a 7d chip that opens 用量與額度
(`station-ui/src/components/Spend.tsx:233`, `const VIEWS: [View, string][] = [['comp', '組成'], ['day', '每天'], ['use', '用量與額度']];`).
The period is not the tab's own: 回顧's 7d, 30d, 90d or 自訂 drives the tabs that share it; 週報 and 文件健康 are `shared: false` (`station-ui/src/components/Review.tsx:24-30`) and keep their own range
(`station-ui/src/components/Review.tsx:21`, `export const PERIODS: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90 };`).

組成 is `drill-all`, the period's money by task, then by stage, then by agent, with 依什麼分 offering session, model and agent 類型 as well,
ten rows and the rest summed (`station-ui/src/components/Spend.tsx:259`, `function Drill({ tasks, rows }: { tasks: ReviewTask[]; rows: Fact[] }) {`),
and beside it 哪種做法比較貴, the landed tasks grouped by the route they took
(`station-ui/src/components/Spend.tsx:296`, `function RoutesCard({ rows }: { rows: RouteCost[] }) {`).

每天 opens with `spend-kpi`, the period's total, its change against the window before, the daily average and the costliest day (`kpiOf`,
`station-ui/src/lib/spend.ts:148`, `export function kpiOf(facts: Fact[], r: Range, acc: string): Kpi {`), with no comparison where the data does not reach
back that far; and under it a note, read once per period from `GET /station/spend`, giving the machine-wide transcripts' figure for the
same days, "usage-compare" rule, never added to the total
(`station-ui/src/components/Spend.tsx:329`, `&to=${b}&top=10`).
Every number comes from one list of facts, built from each session's `days` rows and `spans`
(`station-ui/src/lib/spend.ts:87`, `export function factsOf(data: StationData | null): { facts: Fact[]; spans: Span[] } {`), so the KPI, the legend and the
day table carry the same `data-sum`.

`spend-chart` is one stacked bar a day, today at the right. Its height is 花費, token or 時間, and its segments are 依帳號, 依 model,
主 session 對 agent, 依成分, 依 stage or 依 agent 類型; under 時間 only 帳號, stage and 主 session 對 agent remain, because a span records no model,
no kind and no type (`station-ui/src/lib/spend.ts:30`, `export const TIME_DIMS: Dim[] = ['acc', 'stage', 'who'];`). The legend adds up
to the total, and 帳號 segments carry the rename button. The names are one profile key, `station.accounts`
(`'<weekday> HH:MM=<name>;…'`, the account's reset key, plus the first eight characters of each uuid that is that account's alone),
posted to `POST /profile` with `scope=machine`
(`station-ui/src/components/Spend.tsx:335`, `scope: 'machine', key: 'station.accounts', value });`). The
page puts the new name on first and puts the old one back when the post fails; Enter saves, Esc cancels, an empty name returns to the default,
and 復原 undoes a rename. A day column takes focus and ← and → walk the days.

用量與額度 is `spend-where`, two blocks: `spend-kinds`, the five kinds of usage by Opus price, tokens and dollars
(`station-ui/src/components/Spend.tsx:171`, `<section data-block="spend-kinds"`), and `spend-quota`, each account's latest 7d reading, when it runs out
at the last 24 hours' pace, and the last 5h window (`station-ui/src/components/Spend.tsx:211`, `<section data-block="spend-quota"`).
The old `spend-top` and `spend-types` blocks are gone; the costliest tasks are 組成's top rows.

The old page's `token-vs-usd` block, 按 token 數 vs 按 USD, with its `tokenUsd` figures read from the sessions' `days` rows, is not drawn:
its comparison is the first line of `spend-kinds`, which says what share of tokens and what share of money the biggest kind is
(`station-ui/src/components/Spend.tsx:174`, `cache read 佔 token 的`). So are the step-line 7d and 5h charts and `FK_QSHARE`'s per-bar
share of a rise, with no line saying so: `#/spend/quota7` and `#/spend/quota5h` open 用量與額度 (see What each row holds, above). The numbers behind the quota summary are
still `STATION.quota.accounts`, with `pp7` and `pp5`, the dollars per 1% of the week and of the newest 5h window
(`station-ui/src/lib/spend.ts:170`, `export function quotaRows(data: StationData | null, accounts: Account[], now = NaN): QuotaRow[] {`).
The old arithmetic, `FK_QSHARE`, still sits in `assets/station/quota-share.js:1`, `額度分配 (FK_QSHARE)`, but the page does not load it and `serve` does not answer it
(`scripts/station.js:87`, `const SERVED = ['vendor/jsqr.js', 'flows.json'];`).

The sixth card of the old 明細 view, 最常被換掉, which named the option-one gate wording most often swapped for another answer, is not drawn.
`station-data.js` still carries what feeds it, `gates`
(`lib/station.js:1287`, `gates: gateSummary(model, hidden),`), from `gateSummary`
(`lib/station.js:1021`, `function gateSummary(model, hidden) {`), which no v2 page reads. An option offered as
`verify (Recommended)` or `land（建議）` is still counted as the bare `verify` or `land` (`bareLabel`), and `gateSummary` walks the model
rather than `flatten()`'s output, so it skips hidden sessions itself
(`lib/station.js:1030`, `if (hidden.has(pkeyOf(r, s))) continue;`); once a transcript is gone it falls back to the entry's own `gates`
(see [registry.md](registry.md)).

**專案**, the old `#/projects` page, is gone; `#/projects/<pkey>` and `#/p/<pkey>` open 工作's TODO column for that project
(`station-ui/src/lib/route.ts:47`, `const todo = () => {`), whose entries open in `TodoPanel`. An open entry whose description
carries 現在：, 缺什麼： and 不補會怎樣： shows them as three `todo-gap` lines
(`station-ui/src/components/TodoPanel.tsx:130`, `<dl data-block="todo-gap" className="pp-gap">`; the markers come from `lib/todo.js:450`, `function gapOf(description) {`).

**文件** was the `#/docs` page, `Docs`
(`station-ui/src/components/Docs.tsx:190`, `export function Docs({ data, route, go }: PageProps) {`). `#/docs` opens 檔案 with `mode=doc` (`station-ui/src/lib/route.ts:82`, `case 'docs': {`); `#/docs/prose` parses to 檔案 too, and `App` draws `Docs` there instead, on its 寫作風格 card
(`station-ui/src/App.tsx:207`, `const prose = route.page === 'files' && route.tab === 'prose';`). Otherwise the component is drawn as 回顧's 文件健康 tab,
which hands it `health=1` and so draws the full matrix below (`station-ui/src/components/Review.tsx:541`, `if (tab === 'health') return <div data-block="rv-health"><Docs`). The 找文件 box in `docs-head` asks `/station/search`
(see [Search and the served files](#search-and-the-served-files)). Beside it are three tabs: 搜尋結果, 要處理的文件 and 寫作風格
(`#/docs/prose`, `Prose`). 要處理的文件, `docs-health`, is a matrix with one row per project and seven columns
(`station-ui/src/components/Docs.tsx:125`, `{ k: 'drift', src: 'docs-audit', ctx: false, s: '要重讀',`): drift, landed, index, diagram, flows
(a generated flow diagram that no longer matches what `flows` draws, `lib/flows.js:160`, `function flow(name) {`), broken (every finding of `scripts/docs-check.js:4`, `// What the documents claim, checked against what is there.`) and unfiled, grey, which is not a defect. A number is a button
that fills `docs-findings` with what the kind means, how to fix it, the first fifty items and the command that lists them all
(`station-ui/src/components/Docs.tsx:330`, `<section data-block="docs-findings"`). The figures come once a visit from `GET /station/docs-health`, kept ten minutes by the server; 重新檢查
asks again with `?fresh=1`. A finding opens the `docs-reader` pane on the right, one page from `GET /station/doc?pkey=<pkey>&path=<rel>`
(`station-ui/src/components/Docs.tsx:105`, `const got = await getText('/station/doc?pkey=' + encodeURIComponent(pkey) + '&path=' + encodeURIComponent(path));`), with the cited
line marked. The old page opened the reader as a dialog; the `docs-project` dialog still draws what `parseMapCard` read off the project's `.fankeel/map.md`
(`station-ui/src/components/Docs.tsx:504`, `<DialogContent data-block="docs-project">`). A ```mermaid fence in a doc is shown as code: `md` draws every fence as a
`<pre>`, and the old `FK_DIAGRAM` that dragged and zoomed one is gone
(`station-ui/src/components/Docs.tsx:65`, `blk('pre', a, e + 1,`). The gate page marks board nodes instead, and writes the marks as a `標記：` line into the
free-text answer (`markLine` in `station-ui/src/components/GatePage.tsx:30`, `export function markLine(text: string, marks: BoardChange[]): string {`), which the existing answer post sends.
A fence inside a region of a doc that `node scripts/flows.js gen <page>` writes (`scripts/flows.js:14`, `const USAGE = 'usage: node scripts/flows.js gen [--root <dir>] <page>... | check [--root <dir>] <page>...';`) is audited, not drawn: the sweep in `scripts/docs-audit.js:4`, `// The sweep, as opposed to the check.` names a region whose source no
longer matches what the flows module draws, and leaves a `flow:hand` region alone.

`GET /station/doc` answers `text/markdown`, and `404` for a `pkey` no project has or a `path` that is not posix, holds `..`, does not end `.md`, is not tracked in that
project (`lib/tracked.js:375`, `function trackedFiles(root, opts) {`) or is over 512 KB.

**週報**, `#/docs?tab=weekly` (`#/weekly` redirects there), is `WeeklyPane`
(`station-ui/src/components/Weekly.tsx:433`, `export function WeeklyPane({ w, nonce, sub }: { w: WeeklyState; nonce: string; sub?: string }) {`). The station writes no report, so the page is a head, `weekly-copy`
with the `/fankeel-weekly` command and a button that copies it, `weekly-list`, the archive read once a visit from `GET /station/weekly`
(`station-ui/src/components/Weekly.tsx:21`, `export const LIST_URL = '/station/weekly';`), and `weekly-doc`, which shows the report picked at `#/weekly/<until>` in an iframe
of `/station/weekly/<until>.html` (`station-ui/src/components/Weekly.tsx:22`, `export const htmlUrl = (until: string) => '/station/weekly/' + encodeURIComponent(until) + '.html';`).
Where a report has a questions block, `weekly-questions` saves each reply with `POST /station/weekly/<until>/reply`
(`station-ui/src/components/Weekly.tsx:245`, `export const replyUrl = (until: string) => '/station/weekly/' + encodeURIComponent(until) + '/reply';`).

## When it is written, and where

`write` (`lib/station.js:1565`, `function write(opts) {`) runs at four moments: the `/fankeel` prompt
(`hooks/inject.js:174`, `return station.write({ configDir: dir, cwd: launch, root, plugin: PLUGIN_ROOT });`), which writes only when no
station serves; when one serves, it names the served url and no counts), every `task.js` verb that moves an entry
(`scripts/task.js:175`, `station.write({ configDir: dir, root, plugin: PLUGIN });`; `start`, `stage`, `task`, `route`, `guard`, `adopt`, `down`
and `clear`, not `note` or `next`), every session end
(`hooks/leave.js:171`, `station.write({ configDir: live.liveConfigDir(), cwd: registry.launchRoot(payload)`),
and `node scripts/station.js`. Each writes `~/.claude/fankeel/index.html`, the copy that is always newest, and, when the caller is
inside a registry, the same page at `<registry>/.fankeel/index.html`, kept out of git — the mechanism is in [registry.md](registry.md). That copy is
refreshed by the sessions in its registry. What a write puts in a directory is the v2 page: `index.html`, `app.js`, `app.css`, `station/flows.json`
and `station/station-data.js` (`lib/station.js:1588`, `['station/flows.json', flowsText()],`), each rewritten only when its text changed. Only those three page files are copied, so the static copy has no editor or review bundle and 檔案 and 回顧 need the live station.

A session under a hidden project produces no `station/detail/<id>.js` either, on every one of those four writes. `write()` walks
`model.registries` directly for this loop rather than through `flatten()`, so it carries its own check
(`lib/station.js:1601`, `if (hidden.has(pkeyOf(r, s))) continue;`): hiding a project after its sessions already had a
detail file does not delete that file, it just stops being rewritten — nothing in `write()` removes a file it once wrote.

`node scripts/station.js --json` is the same model as one JSON document on stdout, and it writes nothing — no page, no `roots.json`, no first-run
walk (`scripts/station.js:204`, `json: Boolean(values.json),`). It carries no session's detail either: it reads no transcript.
`registries[].sessions[]` is the rows, each carrying its `state`, so a session that wants the stale ones filters on that rather than parsing the counts
line. It takes `--root` and `--scan` as the default form does, and refuses `serve` and `--forget` with exit 2. A flag the CLI does not know exits 2
before anything is written (`scripts/station.js:192`, `process.stderr.write('station: unknown argument ' + extra[0] + '\n');`).

`node scripts/station.js main-red [--root <dir>]...` prints how many tests are red on main, one line per root (the registry the command runs in when no `--root` is given), and starts and writes nothing. The count is `mainRed` in `lib/mainred.js`: the newest base run any task recorded under `<root>/.fankeel/build/*/suite.json`, passing over a `mine@` base and a base run of only the files red on a branch, since neither speaks for main. The line reads `main-red: <n> at <sha8> (<task>, <at>)`, with ` — main has moved since` when that sha is no longer HEAD, or `main-red: no base run recorded under <dir>`. The page does not draw the count.

`serve` runs a loopback server that stays up until it is stopped and renders afresh on every request
(`scripts/station.js:11`, `// renders on every request and takes a POST from the page's clear buttons.`). `--idle <minutes>` brings back an idle exit, and there is none
unless it is given. It binds the fixed port `28888` by default (inside 15001–32767, a range no platform hands out as an ephemeral port)
(`scripts/station.js:200`, `port: values.port !== undefined ? (Number(values.port) || 0) : 28888,`), falling back to an ephemeral one only when `28888`
is already taken — and then keeps trying `28888` every thirty seconds; the first time it binds, a second listener on the same handler takes it, `serve.json`
names `28888` from then on, and the ephemeral listener stays open so a tab on the old url keeps working. `--port <n>` asks for a chosen port instead, and a chosen
port that is taken is an error rather than a fallback. `--detach` runs the server as a background process and returns once `serve.json` has appeared, so
closing the terminal does not take the station with it. A POST needs the per-run nonce, so a page on some other origin cannot post: `403` without it,
on every POST but a paired phone's, which carries its device cookie through the tailnet instead, and the `/chartroom/` route's, which is read-only. `POST /clear` answers `409` for a
`live` row and for a row touched in the last twelve hours unless `force` is set — the age-and-liveness rule is [collisions.md](collisions.md)'s
(`lib/clear.js:17`, `function clearEntry(root, targetId, opts) {`).

Superseded for task diagrams by [the 10-20 board decision](../../03-decisions/2026-10-20-task-boards-as-svg.md):
a task's architecture, flow or dependency diagram is a `.board` in its build
directory, drawn by `GET /station/board/<sessionId>/<name>.svg` above. The
`/chartroom/<name>/` route below stays for the per-project
`.fankeel/architecture.board`.

Under `/chartroom/<name>/` the served station answers a registry root's architecture board itself: `boardPage(file, name)`
(`lib/board.js:332`, `function boardPage(file, name) {`) draws `<root>/.fankeel/architecture.board` with the render code vendored under
`lib/chartroom` — no Chartroom install and no profile key. `GET /` is a page holding `<img src="board.svg">`, `GET /board.svg` is the drawing
(`image/svg+xml`, `content-security-policy: default-src 'none'`, so no script in a label runs), a board that does not parse is `422` with Chartroom's
message, any other path `404`, and any write `405` — the page is read-only; Chartroom's editor is not vendored. `<name>` is the root's folder name: none
registered is `404`, two is `409` naming both, a root with no board is `404` naming where one belongs, and `/chartroom/<name>` without the trailing
slash is a `303` to it. The route answers before the nonce check, and only on loopback: through the tailnet every `/chartroom/` path is `403`, as sent or
once its `..` is resolved (`scripts/station.js:165`, `const CHARTROOM = /^\/chartroom\/([^/?#]+)(.*)$/;`).

Rendering afresh does not mean reading everything afresh. A running `serve` holds every session's detail in memory and answers from it while nothing under it
moved — an ended session held since after it ended without so much as a stat, any other once `keyOf()`
(`lib/detail.js:869`, `function keyOf(transcript) {`), the size and mtime of the transcript and of every agent and run file, says what it said when the detail was read —
so a re-read of an unchanged session reads neither the transcript nor the cache file. A request spends at most a second and a half on transcripts
(`lib/station.js:1563`, `const DETAIL_BUDGET_MS = 1500;`) and answers past it from what is cached; the detail route serves an ended session from the shared
model and gathers only a live one, or one missing there, for that request. A `write()` spends the same budget and takes about that long: 1954–2664ms measured
on 2026-10-05, medians of 3.0–3.3s and a max of 4107ms later (`docs/90-agent/reports/2026-10-05-inject-cold-start.md`). That is why the `/fankeel` hook stopped
writing while a station serves.

A second `serve` against the same config directory joins the first rather than starting one: `<configDir>/fankeel/serve.json` holds the pid, port, url and
start time of the server already running, and a call that finds this file reads it before binding anything of its own. The record is taken at its word only after
`health()` (`lib/serve.js:102`, `function health(record, timeoutMs) {`): `GET <url>station/health` on the recorded port, half a second at most. An answer naming the
record's pid is joined, and so is a timeout while that pid is running — **busy**, a station inside a synchronous `gather()` — whose record is left as it is. A
refused connection, any other status, a body that is not JSON, a pid that differs or a pid that is not running all count as **dead** — and a dead record is deleted
before this call binds anything, so nothing later reads it as a station. No page polls `/station/health`: it exists for this check. The doubt goes to the dead side
here — except a timeout from a running pid, which is busy — the opposite of the doubt-goes-to-the-loud-side rule an unreadable config directory gets, and the
difference is what the doubt is about. There it is another session's claim on a file, and guessing wrong takes work away from someone. Here it is a port this
process is free to bind, and guessing wrong leaves the user with no station at all.

A join hands its own leads over rather than dropping them. `serve.json` is one record per config directory, so two workspaces sharing one `~/.claude` share one
station — the page is every registry on the machine whichever directory started it — and what a second `serve` from the other workspace would otherwise lose is its own
`cwd`, `--root` and `--scan`. It writes them into `roots.json` through `rememberRoots`
(`scripts/station.js:452`, `station.rememberRoots(configDir, model.registries, Date.now());`) before it returns, and `discover` reads that file on every render, so the running
server sees the second registry on the next load. `--detach` runs the same `health()` check before it spawns: a live or busy station is joined and its url printed, and a dead
record is deleted first so the poll that waits for the child cannot read the old url as the new one.

`/clear-stale` clears every stale row in one registry at once, calling `clearEntry` once per row so the checks are the same list rather than a second copy of them
(`scripts/station.js:1624`, `const out = clearEntry(reg.root, s.sessionId, { force });`). The v2 pages post with `Accept: application/json`
(`scripts/station.js:642`, `const wantsJson = /application\/json/.test(String(req.headers.accept || ''));`) and get `{ cleared, refused }`, `409` when any row was refused, with which rows and why;
a plain form post redirects to `/?cleared=N` and a refusal is a `409` with the rows listed, since a redirect has nowhere to say it. It takes the same `force` and the
same nonce as the single-row route. 工作's 清掉 N 個 posts it once per registry (`station-ui/src/components/Work.tsx:122`, `postForm('/clear-stale', { root, nonce: nonceOf(p) })`); 現在 posts `/clear` per row.

`POST /todo` is the third write the served page can make, and one of two outside the registry (`POST /profile`, below, is the other): one entry in the session's project's
`TODO.md`, or the registry root's when the project has none
(`scripts/station.js:1637`, `if (req.method === 'POST' && url.pathname === '/todo') {`). It takes `root`, `id`, `text`, `link` and `body` with the run's nonce; in `TODO.md` mode it
builds the line with `todoEntry` and checks it with todo-check's own `check()` (`scripts/todo-check.js:390`, `function check(target, now) {`) before writing, into a copy of the file beside it so the link resolves from the
same directory against the same `docs.json`, and a problem the copy has that the file did not is answered `400` with that problem's kind and detail, the file untouched. A clean
line answers `201`; a wrong nonce is `403`, a session not on the page `404`, and a `TODO.md` with no `## Needs a decision` heading `409`. Where the project keeps entry files — its
`.fankeel/docs.json` declares a bucket with role `todo` and the folder exists — the same form writes one entry file instead (`addTodoFile`), with no `TODO.md` generated in this mode, and the
same before-and-after check decides. The v2 pages do not post `/todo`: nothing under `station-ui/src` sends it, and `TodoPanel` only reads an entry. 工作's TODO column reads each project's `todos` rows off the data file, the first list per project key (`station-ui/src/components/Work.tsx:83`, `function todosOf(data: StationData | null): TodoList[] {`).

Both clear routes call the same `clearEntry`, which writes `active: false` and nothing else, so a session cleared by mistake can be adopted back with its notes and its `next` intact.

`POST /station/stop` ends a running session: 停止 session on the session page and 停止 on the phone post it with `session` and the nonce
(`scripts/station.js:1567`, `if (req.method === 'POST' && url.pathname === '/station/stop') {`). It refuses with `409` and a `reason` when no registry row on the page has that id,
when the row is not `live`, when no process is running at its pid (the config dir's running-session record, else the entry's own `pid`), when that pid is the station itself, and when
`killTree` (`taskkill /T /F` on Windows, `SIGTERM` elsewhere) could not end it. Otherwise it writes `active: false` and `stopped` into the entry and reports `200` `{ ok: true }`, or `500` when the
process ended but the entry could not be marked stopped.

## Search and the served files

Full-text search is 文件's 找文件 box (`#/docs`) and ⌘K's 文件 group. Both ask `GET /station/search?q=<text>`
(`scripts/station.js:823`, `if (req.method === 'GET' && url.pathname === '/station/search') {`) after about 200 ms of no typing
(`station-ui/src/lib/palette.js:57`, `export function docQuery(onHits, fetchImpl, wait = 200) {`). The 文件 page paints the hits into its 搜尋結果 tab; the palette shows the first five
(`station-ui/src/lib/palette.js:78`, `* @param {DocHit[]|null|undefined} [docs] 文件搜尋的結果（docQuery 交出來的），畫前 5 筆`), and a pick opens `#/docs?path=` on that page.
The page is `Docs`, one component (`station-ui/src/components/Docs.tsx:190`, `export function Docs({ data, route, go }: PageProps) {`); the palette is `Palette`
(`station-ui/src/components/Palette.tsx:9`, `export function Palette({ open, onOpenChange, groups, onPick, onQuery }: Props) {`), opened by Ctrl or ⌘ with K
(`station-ui/src/App.tsx:135`, `if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {`). The old grouped popover under the top bar, with its Sessions, 專案 and 文件 buckets and
its `/` shortcut, is gone; on 文件 the `/` key still jumps to the box. The search itself is the docsearch module:
`searchDirs(model)` (`lib/docsearch.js:22`, `function searchDirs(model) {`) takes every registry root that is not `gone` and every project under it that a session names, minus the projects
`station.hide` removes (`hiddenPkeys`); `search(dirs, q)` reads each project's `.fankeel/docs.json` — or the preset `docs.detect` recognises when there is none — and opens
only the markdown pages whose role is `reference` or `decision`. `plan`, `report`, `archive` and `fixture` pages are not searched: they record a moment, and a hit in one
reads as current when it is not. A `reference` page in a bucket whose `audience` is `human` is labelled `guide`. The match is a case-insensitive substring of the page body with its
frontmatter removed; pages sort by how often it occurs, and the answer carries the total `n` and the first 20, each with 60 characters either side of the first hit. A page
not served by a station has no server to ask, and the search says so.

`GET /station/talk/<id>?from=<n>` is the 對話 tab's one request (`scripts/station.js:1036`, `if (req.method === 'GET' && talk) {`). It finds the session's transcript under the config dir its
registry entry recorded, this server's own when the entry has none, and answers JSON: `{ total, from, counts: { compact, user, claude }, skipped, turns, spend }`, where `spend` is the
read's spend marks object (`lib/conversation.js:172`, `function spendOf(entries, seen) {`). `total` is every turn of the conversation; `counts` and `skipped` (`meta`, `tool`,
`notification`, `agent`, `local`, `synthetic`, `sidechain`, `unparsed`) are the whole conversation's; `turns` is 100 of them from index `from` (`lib/conversation.js:236`, `function pageOf(read, from, size) {`; a `from` that is not a whole number above 0 is 0). A turn is `{ kind, at, text }`, `kind` one of `user`, `claude`, `interrupt`, `summary`, `compact` or `act`; a
`compact` turn also carries `trigger` and `preTokens`. An `act` turn (`lib/conversation.js:34`, `function turnsOf(entries, opts) {` with `{ acts: true }`) is one run of tool calls between
Claude's words, with no `text`: `tools` — `{ id, name, brief, at }` each, `brief` the phone's one-line label (`lib/phone.js:223`, `function stepOf(tool, input, cwd) {`) — and `agents`, one per Agent call,
`{ id, description, agentType, model, background, state, agentId }`, `state` `running`, `finished` or `failed`. A dispatch is tied to its transcript by the tool result's
`toolUseResult.agentId`, or by `toolUseId` in `subagents/agent-<agentId>.meta.json` while it has no result; a linked dispatch that
`runningAgents` (`lib/usage.js:279`, `function runningAgents(sessionDir, now, opts) {`) no longer lists is `finished`. `GET /station/talk/<id>/agents` answers
`{ agents: [{ id, agentId, state }] }` for the whole conversation, and `GET /station/talk/<id>/agent/<agentId>` one sub-agent's own transcript
(`{ id, agentType, description, model, state, turns, report }`, each result cut at 2000 characters; no such file under the session's `subagents/` is a 404). The answer also
carries `spend`: `{ head, total, sessionUsd, marks }`, one mark per compaction and per request that wrote the cache again after an hour away, each
`{ kind, trigger, at, n, context, writeUsd, usd }`, a `compact` mark adding `pre` and `post` (`compactMetadata.preTokens` and `postTokens`, null when absent,
`lib/conversation.js:68`, `const m = e.compactMetadata || {};`) — `usd` is every request from it to the next mark, so `head` plus every `usd` is `total`, which is `sessionUsd`, the main
transcript's own total. A session with no transcript here is a 404. One whose transcript is there and cannot be read is a 500, which the tab draws as a failure with a retry rather than as
a transcript this machine no longer has. The conversation last read is held in memory and parsed again only when `keyOf` says the transcript moved. None of it is written to
`station-data.js`, a detail script or any copy of the page: the full text stays on this machine.

`GET /station/spend?from=<YYYY-MM-DD>&to=<YYYY-MM-DD>[&top=<n>]` is the 花費 page's range report
(`scripts/station.js:918`, `if (req.method === 'GET' && url.pathname === '/station/spend') {`; `report` in `lib/spendrange.js:31`, `function modelsInto(into, models) {`'s module). It reads every
transcript under this server's config dir — not only the registry's sessions — and picks the sessions by the rule in lib/compare.js
(`lib/compare.js:29`, `function parseRange(text) {`), a session in the range its first line falls in with its agents, so `usd` is what scripts/usage-compare.js prints for the same range.
It answers JSON: `range`, `prev` (the same number of days before it, with `sessions` and `usd`), `sessions`, `usd`, `kinds` and `tokens` (`main` and `agent`, each the five kinds
with the two cache writes apart), `types`, `byModel`, `top` (the `n` costliest sessions, 10 by default and at most 50) and `verified`. A range that does not parse is a 400. Each session's row is held
in memory while `keyOf` says its files have not moved, so only the first request reads every transcript. 花費 asks it once per range and shows its machine-wide total as a note, not as part
of the figure above it. The data file also carries `prices`, `perMillion` in `lib/prices.js:45`, `const perMillion = {`, which `spend-kinds` reads the newest Opus unit prices from
(`station-ui/src/lib/spend.ts:166`, `export function opusRate(prices: unknown): Five | null {`).

`GET /station/weekly` is the 週報 page's list (`scripts/station.js:1003`, `if (req.method === 'GET' && url.pathname === '/station/weekly') {`; `list` in
`lib/weekly-store.js:38`, `function list(configDir) {`): `{ reports }`, one row per `<until>.json` archived under `<configDir>/fankeel/weekly/` — `until`, `since`, `done`, `ongoing`, `projects`, `html` — newest end date first,
and `[]` when nothing is archived. `GET /station/weekly/<YYYY-MM-DD>.html` answers that archived report with a `weekly-nav` bar put right after `<body>`: 「← 回週報列表」 to `/#/weekly`, and 「上一份／下一份」 to the neighbouring end dates.
The bar exists only in the answer — the archived file, the one that is mailed, never carries it — and a report with a questions block (`data-block="questions"`) also gets the reply editor
(`injectEditor`, `lib/weekly-reply.js:59`, `function injectEditor(html, o) {`). The answer goes out under `cspFor(html)` (`lib/weekly-reply.js:68`, `function cspFor(html) {`), not the SVG routes' policy: the page's inline scripts
run, allowed by hash, with `connect-src 'self'`, so the report script (inlined by the render) and the reply script (injected with the editor) run in it.
`POST /station/weekly/<YYYY-MM-DD>/reply` takes the form fields `id` and `reply`, under the same nonce, or paired phone through the tailnet, as every other POST, and saves that reader's reply with `setReply`
(`lib/weekly-reply.js:33`, `function setReply(configDir, until, id, text, now) {`) into `<until>.json`; it answers `{ ok, id, repliedAt }`, or the error and code `setReply` returns. Any other name under
`/station/weekly/` is a 404. The station writes no report; `/fankeel-weekly` does (`weekly.js render`).

The station has no 導覽 page. `#/tour`, the films it played (`reel`, `promo30` to `promo30v5`), their score and the recorder that wrote them to MP4 were removed on 2026-11-02, to be rebuilt later as
TODO `tour-2`. The decisions behind the films stay in [promo30](../../03-decisions/2026-09-29-promo30.md); the first two designs are in `docs/99-archive/`.

`serve` answers two files from `assets/station/` by name — `SERVED` (`scripts/station.js:87`, `const SERVED = ['vendor/jsqr.js', 'flows.json'];`): `vendor/jsqr.js`, the QR decoder the phone's
scanner loads, and `flows.json`, served as `application/json; charset=utf-8` (`scripts/station.js:89`, `const TYPES = { '.js': 'text/javascript; charset=utf-8',`). The flows script generates `flows.json`, and
`write` also puts it under `station/`; until it exists, it holds the empty shape `{"version":1,"route":"","stages":{}}`. The old page's scripts and stylesheets went when station v2 took `/`, and
`assets/station/` still holds `station.css`, `quota-share.js` and `vendor/pele.js` that nothing serves. Any other name under the station path is a 404, so nothing else in the plugin directory is reachable by url.

`GET /v2` is station v2's page (`docs/99-archive/2026-11-12-station-v2-design.md` §4): `assets/station-v2/index.html:11`, `<script src="app.js"></script>`, which `npm --prefix station-ui run build` writes, with its two relative references,
`app.css` and `app.js`, pointed at `/station-v2/`. `/station-v2/index.html`, `/station-v2/app.js` and `/station-v2/app.css` (`STATIC_V2`,
`scripts/station.js:97`, `const STATIC_V2 = /^\/station-v2\/(index\.html|app\.js|app\.css|editor\.js|review\.js|editor\.css|review\.css)$/;`) are the seven files by name (the three main-bundle files plus the editor and review lazy bundles); any other name under `/station-v2/` is a 404, and a missing build is a 404 that says to run
the build. Through the tailnet `/v2` follows `/`'s rule: it is on `OPEN_GET` (`lib/remote.js:29`, `const OPEN_GET = new Set(`), and every request but a paired phone's `?full=1` is sent to `/m`; the seven files need a
paired device. v2's strings are zh-TW only for now, and `ui.lang` is not read on `/v2`. `/` answers what `/v2` answers, `/m` is the same page with `app.css` and
`app.js` inlined, and `/f/<id>/<tab>` is a 303 to `/#/s/<id>/<tab>` (`scripts/station.js:1098`, `if (req.method === 'GET' && focusPage) return redirect('/#/s/' + focusPage[1] + '/' + focusPage[2]);`), which opens 工作 on that session.

`/station/station-data.js`, `/station/search` and an ended session's `/station/detail/<id>.js` share one `gather()` for up to two seconds (`memoMs` in `serve()`,
`scripts/station.js:581`, `const memoMs = Number.isFinite(opts.memoMs) ? opts.memoMs : 2000;`), dropped sooner when any registry's `.fankeel/sessions/` directory moves — every entry write renames a file into it. An active
session's detail is gathered per request, since its transcript and agents move without the registry moving. Across gathers the server holds each inactive session's row while its entry file and transcript stat the same
(`rowMemo`), each build directory's file count for a minute (`buildMemo`), and the detail module holds the `projects/` index for a minute or until `projects/` moves. Any POST drops the shared model, so the page a write
redirects to is gathered after the write. `node bench/station-gather.js` times warm gathers.

回顧's 文件健康 tab and 偏好's settings read three more paths: `GET /station/docs-health` (the health matrix, kept ten minutes; `?fresh=1` reads again), `GET /station/doc?pkey=&path=` (one tracked `.md` page's text, `404` otherwise) and
`GET /station/suggest?project=<dir>` (the quick setup's recommendations, `404` for a directory the page does not list; `lib/settingsuggest.js:81`, `function suggestFor(projectDir, registryRoot, configDir, now) {`).

The 檔案 and 回顧 pages load their own bundles, `/station-v2/editor.js` and `/station-v2/review.js`, and their styles `/station-v2/editor.css` and `/station-v2/review.css` when the build splits them out, from the same closed list as `app.js` (`STATIC_V2`), and read their own paths, one request at a time and never through `station-data.js`. `GET /station/review.json` is `reviewData` (`lib/review.js`) over every registry root that is not gone.
`/station/files/*` take `project=<pkey>` — the same key `/station/doc` takes, never a directory — and the rules in `lib/files.js`: a path must be posix, hold no `..`, `.` or empty segment, and be on the project's tracked list
(`lib/tracked.js`, untracked files that are not ignored included); `FILE_MAX` (2 MB) caps what is read, downloaded or saved, the saved text counted in UTF-8 bytes. `tree?mode=changes|flat|path|tree&scope=worktree|session:<id>|commit:<sha>&path=` answers
`{ entries }` (`tree` is one folder's children, `path` the folders above a file and its siblings, `session:<id>` the worktree changes under that session's claims); `read`, `diff`, `download` and `search?q=&kind=name|text`
(at most 200 hits) answer one file or one query. Every route answers `404` for a project not on the page; `read`, `diff` and `download` answer `404` for a path the rules refuse and `tree` `400`; `tree` and `diff` answer `400` for a scope they do not know, `tree` also for a mode; a commit git cannot show is `400` from `tree` and `404` from `diff`, never an empty answer. `POST /station/files/write` posts `nonce`, `project`, `path`, `text` and `force=1`
to overwrite a file a session not `down` claims; its body is read whole up to `3 × FILE_MAX + 64 KB` (urlencoding writes a byte as up to three characters) — every other POST keeps the 64 KB cap — and a body past that is refused, never saved in part. It answers `200` with `{ ok: true, savedAt }`, `{ ok: false, reason: 'claimed', by }` or `{ ok: false, reason: 'refused' }` (a path the rules refuse, a text over `FILE_MAX`, a body over its cap, and a save the disk refused, which is logged to stderr, included), `404` for a project not on the page and `403` without the nonce, and it is in `lib/remote.js`'s `LOCAL`, so a paired phone gets `403`.

寫作風格, the `Prose` editor on 文件's 寫作風格 card, which `#/docs/prose` draws (see 文件, above), edits the project's `.fankeel/prose.md`: `GET /station/prose?project=<dir>` answers the file's text, `SUGGESTED` and `MAX`, and its `RULES` — one chip each, a click adding the rule's text and a second click
taking it out (`station-ui/src/components/Prose.tsx:47`, `void getJson<ProseDoc>('/station/prose?project=' + encodeURIComponent(project))`). The count turns amber past `SUGGESTED`
(`lib/prose.js:28`, `const SUGGESTED = 550;`) and refuses to save past `MAX`. 存 prose.md posts `nonce`, `project` and `text` to `POST /prose`
(`station-ui/src/components/Prose.tsx:72`, `const got = await postForm('/prose', { nonce: nonce ?? '', project, text });`): trimmed, LF, `400` over `MAX`, `404` for a directory the page does not list. It writes only the file;
`prose.style custom` is still a `POST /profile`, which the page sends you to 設定 for.

The page speaks 繁中 only. Station v2's strings are zh-TW, 偏好 › 關於 says so, and it does not read `ui.lang`. The machine profile's `ui.lang` is still the key the Pane reads when `pane.lang` is unset
(`hooks/pane-lang.ts:3`, `(else KEYS['ui.lang'],`).

## Station v3 beside v2

`/v3` is the third page set, served next to `/v2`. It is `index.html` of `assets/station-v3/` with the relative references pointed at `/station-v3/` and this run's nonce filled in; `/station-v3/` answers the three built files by name. Through the tailnet `/v3` follows `/v2`'s rule: a paired phone asking `?full=1` gets the page, anything else goes to `/m`. A new loopback load of `/v3` while a restart is pending or a plugin file has changed is answered with `restartPage` (`scripts/station.js:757`); a `/v3` tab already open only polls JSON, which never checks, so it is not reloaded (a TODO tracks this).

The pages poll small JSON answers rather than `station-data.js`. All are GET only, each 200 carries a weak ETag of its body and a request whose `If-None-Match` names it gets `304`, and an error answer carries no ETag. The clock is floored to a 15 s tick, so polls inside one tick with nothing moved build the same body.

- `/station/v3/now.json` — the 現在 page's one answer.
- `/station/v3/sessions` — the session list; `state` is `all`, `live`, `stale` or `down`, `limit` is 1 to 100, `cursor` and `q` page and filter it.
- `/station/v3/spend` — the spend page; `days` is 7, 30 or 90, `by` is `task`, `kind`, `model`, `session`, `stage` or `agent`, with `account` and `row` narrowing it.
- `/station/v3/s/<id>/card`, `/station/v3/s/<id>/gate` and `/station/v3/s/<id>/tab/<tab>` — one session opened; `tab` is `files`, `diff`, `chat`, `dispatch` or `spend`. An id no session has answers `404`; `/gate` answers `200` and `null` only when the session has no gate report and no gate out; a live session with a gate report (`gateAt`) but no question answers a gate whose `question` is `''` and `options` is `[]`.
- `/station/v3/tasks` — one row per task; `limit` is a whole number from 1 to 100 (default 100) and `cursor` pages it, anything else answers `400` (`scripts/station.js:980`, `'limit is a whole number from 1 to 100'`). Its body does not depend on the clock (`scripts/station.js:935`, `branches take no`).
- `/station/v3/threads` — every task's R, commit or evidence rows, newest task first; `kind` is `req` (default), `commit` or `evidence`, `limit` is 1 to 100 (default 100), `cursor` and `project` page and filter it. A `kind` outside the three answers `400` (`scripts/station.js:986`, `'kind is req, commit or evidence'`) and a bad `limit` answers `400` as `/tasks` does. It builds at most 10 threads per request (`THREAD_BUILDS`, `lib/station-v3-tasks.js:31`, `const THREAD_BUILDS = 10;`), so a page can come back short, or empty with `next` set; a client follows `next` until it is null (`lib/station-v3-tasks.js:316`, `until it is null, not until a page`).
- `/station/v3/s/<id>/thread` — one task's thread: its stages' plain lines, the gate still out and its spend by stage (`scripts/station.js:1001`, `the gate still out and its spend by stage`). An id with no thread answers `404` (`scripts/station.js:1004`, `v3(404, { error: 'no such session' })`); it has no `400` of its own.
- `/station/v3/s/<id>/report?stage=` — one stage's report, read off the session's own route and never a client path (`lib/station-v3-tasks.js:269`, `for a stage on this session's own route, never a path the`). A `stage` not on that session's route (or missing) answers `400` (`lib/station-v3-tasks.js:276`, `'stage is one of ' + route.join(', ')`); a stage on the route with no report file answers `404` (`lib/station-v3-tasks.js:284`, `'no report for ' + stage`); a file past `FILE_MAX` answers `200` with `{ text: null, tooBig: true }` (`lib/station-v3-tasks.js:285`, `{ text: null, tooBig: true }`), otherwise `200` with `{ text, tooBig: false }`. An id no session has answers `404` (`scripts/station.js:1009`).

## Answering a gate from the page

With `gate.station` set to a number of seconds, the gate hook holds every question it lets through for that long before the terminal shows it
(`hooks/gate.js:50`, `// lets through first waits that long for the station's answer`): it writes the questions to `<stage>-pending.json` beside the task's
`<stage>-answer.md` (`pendingPath`, `lib/handoff.js:225`, `function pendingPath(root, data, stage) {`), reads the answer file every 200 ms, and removes the pending file however the
wait ends. The station lists a held gate only while the file's `until` has not passed (`lib/handoff.js:232`, `function readPending(root, data, now) {`). Which places draw it, the five-second hold
with a 復原, and the single- and multi-select rules are in [the bell panel, the gate page and `/m` on a held gate](#the-bell-panel-the-gate-page-and-m-on-a-held-gate), above; the picks become the
posted answers in `answersOf` (`station-ui/src/components/GatePage.tsx:41`, `export function answersOf(qs: Question[], picks: Picks, free: string)`), which returns `null` while a question is
unanswered, and `GateDrawer` sends one single-choice question's pick the same way (`station-ui/src/components/GateDrawer.tsx:62`, `export function GateDrawer({ gate, open, onOpenChange, onSubmit }: Props) {`).

After the hold, `sendHeld` posts `/answer` with the nonce, the registry root, the session id and the answers as JSON
(`station-ui/src/lib/answer.js:83`, `r = await fetchImpl('/answer', { method: 'POST', body: answerBody({ nonce, root: gate.root, id: gate.id, answers }) });`). `POST /answer`
(`scripts/station.js:1656`, `if (req.method === 'POST' && url.pathname === '/answer') {`) checks the nonce, that the session has a gate held (`readPending`, 409 otherwise) and that every answer names a question
asked, and that every question asked has one (400 otherwise — a partial answer is refused rather than sent on), then writes `{ "answers": { … } }` — the shape the resume hook writes after a gate
(`hooks/resume.js:70`, `const answers = response && response.answers;`) — to the answer file, and answers `201`. The same route takes `handoff=terminal` instead
(「交給終端」): it writes `{ "handoff": "terminal" }` to the answer file (400 for any other value, 409 with no gate held), and the hook stops waiting at once (`handedOffSince`,
`lib/handoff.js:295`, `function handedOffSince(file, since) {`), so the question reaches the terminal — and Remote Control on a phone — without waiting out the countdown. No v2 page sends
`handoff` today. Given answers, the hook sends the question out already answered (`permissionDecision: allow` with `updatedInput.answers`, the shape the 2026-09-24 probe confirmed in an interactive
terminal: the card never showed and the model took the hook's answer as the user's; `claude -p` offers no `AskUserQuestion` at all, so it cannot measure this). No answer in time, and the question
reaches the terminal as before. An answer file older than the wait is an earlier gate's and is not read (`lib/handoff.js:243`, `function answersSince(file, since) {`). A file on disk cannot post, so the
page offline cannot answer.

A refused post says why and what to do next, one pair of sentences per status, and `refusalOf` is where they live
(`station-ui/src/lib/answer.js:58`, `export function refusalOf(status, text) {`): 409 the gate is no longer waiting, 401 the phone's pairing lapsed, 421 or `wrong origin` or a 403 the page was not opened from
the station's url, 404 the session is not on this station, 400 an answer is incomplete, status 0 the post never arrived. The toast carries them, and the card goes back on the list
(`station-ui/src/App.tsx:183`, `toast.error(p.why ?? '沒有送出', { description: p.next });`). The old page's `answerPost`, its `SEND_MS` timeout and its `refusedText` went with it.

## Reaching the station from a phone

Off by default. `station.remote`, read from the machine profile only (`<configDir>/fankeel/profile.json`), is `false`, and then the station answers only a request whose Host is `127.0.0.1`, `localhost` or
`[::1]` and that carries none of `X-Forwarded-For`, `X-Forwarded-Host`, `Forwarded` and `Tailscale-User-Login`; anything else is 421 (`hostKind`, `lib/remote.js:47`, `function hostKind(headers, dnsName) {`) — the
tailnet name, and a DNS-rebinding page's Host as well. The server listens on `127.0.0.1` in every state.

Turned on — the 手機遠端 card's switch on 偏好, `#/prefs` (where the old `#/settings` lands), posts `station.remote` to `POST /profile` with `scope=machine`
(`station-ui/src/lib/settings.ts:22`, `return postForm('/profile', { nonce, scope: 'machine', key: k, value: v }, fetchImpl);`) — the station asks Tailscale at listen and on every write of `station.remote` from the page
(`refreshRemote`, `scripts/station.js:1848`, `const refreshRemote = () => {`): `tailscale status --json` for this machine's MagicDNS name, then `tailscale serve --bg <port>` only when `tailscale serve status --json` shows no proxy to that port yet
(`enable`, `lib/tailscale.js:101`, `function enable(port, run) {`). It never runs `tailscale funnel`. With Funnel on for the machine, with Tailscale missing or not running, with no MagicDNS name, or with another proxy
already on `/`, remote stays off, the reason goes to stderr as `station: remote stays off — <why>` and onto the card, and loopback keeps serving. `serve.json`'s `url` stays the loopback address — the Pane (`hooks/pane.ts:50`, `// The station's url from serve.json (stationOf), or null when none is up.`)
accepts nothing else — and the tailnet address sits beside it as `remote.url`. The proxy is made for the port bound first; the fixed-port retry leaves it there, and that listener stays open. Writing `station.remote`
off refuses the tailnet Host from the next request. A proxy this station made comes down with it: writing `station.remote` off, `close()`, Ctrl+C on `serve`, and the `--idle` exit each run
`tailscale serve --https=443 --set-path=/ off` (`disable`, `lib/tailscale.js:117`, `function disable(run) {`; `teardownRemote`, `scripts/station.js:1839`, `const teardownRemote = () => {`). A proxy that was already there when the station asked
(`already` from `ensureServe`, `lib/tailscale.js:83`, `function ensureServe(port, run) {`) is left on. When `station.remote` stays on but a later ask fails (Tailscale stopped, Funnel on), the proxy this station made
comes down at once instead of waiting for `close()` (station-remote-3). A failed teardown is one stderr line, `station: tailscale serve left on — <why>`, and shutdown goes on. A hard kill runs none of this;
`tailscale serve --https=443 --set-path=/ off` by hand removes the proxy then. The off is the narrow one, `--set-path=/`: the station only ever owns the `/` mount, and the whole-port `--https=443 off` would take any other
handler on 443 with it.

Through the tailnet, `policy` decides what a request may reach (`lib/remote.js:65`, `function policy(method, pathname) {`). Open: `GET /`, `/v2`, `/m`, `/m/manifest.webmanifest`, `/m/icon.svg`, `/sw.js`,
`/station/vendor/jsqr.js`, and `POST /station/remote/pair` (`lib/remote.js:29`, `const OPEN_GET = new Set(`). This machine's only (403): the card's own routes `/station/remote`, `/station/remote/qr.svg`,
`/station/remote/code` and `/station/remote/revoke`, `/station/health`, `/station/files/write`, and `/chartroom/` (`lib/remote.js:32`, `const LOCAL = new Set(['/station/remote', '/station/remote/qr.svg',`). Everything else — reads included,
since `/station/talk/<id>` serves whole transcripts and `/station/phone.json` a session's conversation — needs a paired device's cookie and answers 401 without one. Every POST from the tailnet also needs
`Origin: https://<name>` (403 `wrong origin`, `lib/remote.js:60`, `function sameOrigin(headers, dnsName) {`), and takes the device cookie in place of the nonce: `/answer`, `/clear`, `/clear-stale`, `/todo`, `/profile`,
`/phone/detach` and `/phone/say` from a paired phone carry no nonce, and from loopback they need it as before.
`/m` sends no nonce at all, since it never reads `station-data.js`, which carries it: the device cookie is its only key. Its `/answer` goes out with an empty `nonce`
(`station-ui/src/components/MobileSession.tsx:495`, `answerBody sends undefined as nonce=''`; `station-ui/src/lib/answer.js:28`, `form.set('nonce', nonce || '');`), and its `/phone/say`, `/phone/detach`, `/station/stop` and `/profile` with none,
so `/m` opened from this machine, which has no device cookie, gets 403 `wrong nonce` for every post (`scripts/station.js:737`, `if (device || form.get('nonce') === nonce) return form;`).
A paired phone's `POST /profile` may write only the keys in `remote.PHONE_KEYS`, `phone.hold` and `gate.station`, the second so ☰ › 設定 › 從手機答 can turn answering from the phone on; any other key is 403
(`lib/remote.js:38`, `const PHONE_KEYS = new Set(['phone.hold', 'gate.station']);`; `scripts/station.js:1734`, `if (off !== undefined) return fail(403, 'a paired phone may set only '`).

Pairing. `GET /station/remote` is the card's state: `on` (the profile's `station.remote`), `active` (Tailscale agreed), `url`, `dnsName`, `warning`, the live `code` with its `until`, `pairUrl`
(`<url>m#/pair/<code>`), `devices` (`id`, `name`, `paired`, `seen`) — `Settings` reads it
(`station-ui/src/components/Settings.tsx:287`, `const got = await getJson<Remote>('/station/remote');`). `GET /station/remote/qr.svg` is `pairUrl` as a QR (`lib/qr.js:40`, `function remainder(data, div) {` is the encoder), 409 while remote is off. A code is 8 characters from
`23456789ABCDEFGHJKMNPQRSTUVWXYZ`, one-time, live for 10 minutes; `POST /station/remote/code` (nonce) mints a new one, 201 `{"code","until"}`, and five wrong tries drop it. `POST /station/remote/pair` from the tailnet
trades a live `code`, with the phone's `name`, for a device token: 201 `{"device":{"id","name"}}` and `Set-Cookie: fk_device=<token>; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Strict`; a code that is wrong, spent or
late is 403 with the reason, and from loopback the route is 403. Only each token's SHA-256 is kept, in `<configDir>/fankeel/remote.json`, which lives in the config directory and never in a repository. `POST
/station/remote/revoke` (nonce, `id`) drops one device — 200 `revoked`, 404 for an id not paired — and its cookie answers 401 from the next request. The card's 取消配對 posts it with an undo
(`station-ui/src/components/Settings.tsx:312`, `void postForm('/station/remote/revoke', { nonce: nonceRef.current, id });`).

The phone page has its own routes. `/m` is its page: station v2 with `app.css` and `app.js` inlined, so a phone that has not paired can still load it, and `App` draws `Mobile` on that path
(`station-ui/src/App.tsx:201`, `if (location.pathname === '/m') return <Mobile`); `/m/manifest.webmanifest` (`manifest()`, served as `application/manifest+json`) and `/m/icon.svg` (`icon()`) make it installable;
`/sw.js` is `SW` (`scripts/station.js:135`, `const SW =`), served from the root with `service-worker-allowed: /` so it can cache `/m`, its manifest and its icon; and `/station/mobile.json` is the page's data,
`mobileModel` (`lib/mobile.js:191`, `function mobileModel(model, now, host, hidden, look, me, others, more) {`): the held gates oldest first, the live tasks, and the stages finished and tasks ended in the last 48 hours — a few
kilobytes, read every 5 s (`station-ui/src/components/Mobile.tsx:603`, `const list = usePoll<MobileModel>(tab === 'session' ? null : '/station/mobile.json', 5000);`), never `station-data.js`. `host` is the first label of the tailnet name while the tailnet is
on, `os.hostname()` otherwise. Through the tailnet `/` answers 303 to `/m`, and `/m`, its manifest, its icon and `/sw.js` need no paired phone, while `/station/mobile.json` answers 401 without one; from this machine `/` is
still the desktop page. `mobile.json` also carries `device`, this phone as `remote.deviceFor` knows it (`name`, `paired`; null from this machine), and each row a `holdUntil`, when the Stop hook's `phone.hold` wait gives up,
or null. It carries `others`, a list of `{ name, url }` for the other online computers on the same tailnet whose station answered 200 or 401 to `GET /station/mobile.json` (found by `peers` and `probeStations`, `lib/tailscale.js:144`, `async function probeStations(list, get) {`, cached 60 s, `[]` when remote is off), and every row of `gates`, `tasks`, `stopped`, `done` carries `machine`, the name of the computer it is on, and `accountId`. The answer also carries `unregistered`
(`unregOf`, `lib/mobile.js:117`, `function unregOf(model, hidden, host) {`: `id`, `cwd`, `entrypoint`, `name`, `status`, `bridge`, `started`, `machine`), `rc` (`live`: registry sessions still running with `bridge` and
unregistered ones with it; `ended`: the ones the rc-seen module saw in the last 48 hours that no longer run, kept in rc-seen.json in the config dir, at most 40, `lib/rcseen.js:26`, `function note(configDir, live, now) {`), `machines`
(this computer first, `me: true`, then each computer the peers poller knows, with `state` `on`, `off`, `wait` or `unpaired`, `seen`, `paired`, `refused` and `n`) and `accounts`, the names `station.accounts` gives by uuid prefix
(`accountLabels`, `lib/profile.js:517`, `function accountLabels(raw) {`) — this computer's names first, a paired computer's filling the rest. The shell's `theme-color` is the page ground per theme (`#10151d` dark, `#f2f4f3` light).

`GET /station/phone.json?id=<session>` is one session's conversation screen: `state` (`gate`, `holding`, `running`, `background`, `idle`), `attached`, `waiting`, the last 50 `chat` lines, the held `gate`, the `diagrams` of the
gate's report (`{ line, code }` for each mermaid fence, `[]` with no gate; `diagramsOf`, `lib/mobile.js:286`, `function diagramsOf(text) {`), the `background` items, `holdUntil`, `context` (`tokens` from `inspect` of the transcript,
`lib/context.js:127`, `function inspect(transcriptPath) {`, `at` the profile's `compact.at`, `window` null: only the pane hears the engine's window) and `limits` (the newest `five`, `fiveResets`, `seven`, `sevenResets` in
`.fankeel/build/limits/<id>.jsonl`, the resets in epoch ms), from `phoneModel` (`lib/mobile.js:327`, `function phoneModel(model, id, now, hidden, look) {`) over the phone module's files, 404 for a session not on this station. `phone.json` also carries `jussay`: `true` when this computer has JUSSAY (`JUSSAY_HOME` naming a path that exists, or a `jussay` executable in a PATH directory), `false` when it has none, `null` when the check itself threw (`installed`, `lib/jussay.js:33`, `function installed(now = Date.now(), look = detect) {`; an answer is remembered 60 s, a `null` is not); the phone greys its mic on `false` and on `null`.
Every `tasks[]` and `stopped[]` row of `mobile.json` carries `ask: { questions, plain }`, or null: non-null exactly when the row's gate is true (`askOf`, `lib/mobile.js:93`, `function askOf(root, s, now) {`), so the inbox answers on the row without `phone.json`. `mobile.json` carries the same `jussay`, for the 語音 JUSSAY row under ☰. The held `gate` of `phone.json` carries `report`, the gate report's whole text, or null (`lib/mobile.js:339`, `gate.report = rep ? rep.text : null;`).
The held `gate` also carries `page`: the gate page route below for the design report's mockup, when that path is an `.html` page under `.fankeel/build/`, and null otherwise (`lib/gatepage.js:114`, `function mockupHref(id, spec) {`).
Every url in a gate question, in an option's description and in a chat line that points at 127.0.0.1 or localhost with `.fankeel/build/` in its path is rewritten to the same route (`rewriteLinks`), so a page `tune.js`
printed for this machine opens on a phone too; any other url is left as written.

`GET /station/todos.json?root=<project dir>[&task=<session id>]` is one project's open TODO entries, for the TODO tab and a session's TODO tab: `{ todos: [{ id, title, state, task }] }`, `state` one of `ready`, `decision`,
`blocked` and `watch` and sorted in that order, done entries left out, read with `lib/todo.js` from the project's TODO folder or, without one, its `TODO.md`, where a bullet's heading is its state and its id is `TODO.md:<line>`
(`todosOf`, `lib/phonetodos.js:51`, `function todosOf(dir, regRoot, task) {`). `task` is the session an entry belongs to, the one whose registry entry lists it under `todo`, else the one whose `task-<stamp>` build directory
its text names, or null (`lib/phonetodos.js:36`, `function taskOf(id, text, sessions) {`); with `&task=` only that session's entries come back, read from the dir that session works in. `root` must be a registry's root
or a project dir one walked, else 404 `no such project on this station`, and a read that throws is 500 (`scripts/station.js:1350`, `if (req.method === 'GET' && url.pathname === '/station/todos.json') {`).
Through the tailnet it needs a paired phone's cookie (`remote.policy` default), and it is in `FORWARD`, so another computer's is read through `/station/peer/<name>/`.

`GET /station/page/<session>/<path>` serves the gate's mockup page and the files it loads, so a paired phone on the tailnet can open what `tune.js` serves on 127.0.0.1 only (`scripts/tune.js:170`, `function serve(dir, port, live, upstream) {`)
(`lib/gatepage.js:46`, `function pageFile(root, rel) {`, docs/90-agent/todo/phone-html-2.md). `<session>` is a session id (`[0-9A-Za-z-]+`) and `<path>` the file's path from that session's project root, each segment
percent-encoded (`pagePath`, `lib/gatepage.js:74`, `function pagePath(id, rel) {`). The root is the one of the registry that holds the session, never taken from the request. Under `.fankeel/build/` the route serves html, css and
the image and font types in `TYPES`; elsewhere in the project a `.css`, and none in a hidden directory or node_modules, a judgement's `.html` in a `judgements` directory, and a task record's `.md` directly in `task-<stamp>/`
under the records bucket, as `text/plain`; a path with a backslash or a NUL, or one that leaves the root through `..` or a symlink, is out. Anything refused is 404 `no such page for that session`. The answer carries
`content-security-policy: script-src 'none'` (`lib/gatepage.js:15`, `const CSP = "script-src 'none'";`), `x-content-type-options: nosniff` and `cache-control: no-store`: the page is view only, so it has no tune overlay and a
mockup's own script never runs with a paired phone's cookie. `remote.policy` has no row for the route, so through the tailnet it is `device` — 401 without a paired phone's cookie — and from this machine it is answered as it is.

The phone acts on a session with `POST /phone/detach` and `POST /phone/say` (`root`, `id`, and `text` for say): both answer 404 for a root or id not on this station;
say refuses empty text or text over `SAY_MAX` (4000) characters (400), and a second waiting message (409). An unattached session is attached first, as the paired device's name (`this machine` from this machine): say answers 201 `attached; waiting for the turn to end` when it attached and 201 `waiting for the turn to end` when the session was already attached, and the one 409 for an unattached session is `no live session to send the reply to`, when its row is not `live`
(`scripts/station.js:1546`, `if (!phone.isAttached(reg.root, id) && row.state !== 'live') return fail(409, 'no live session to send the reply to');`; route at `scripts/station.js:1534`, `if (req.method === 'POST' && PHONE_ACT) {`). `POST /phone/upload?root=&id=&ext=` takes a photo as the raw request body (`content-type: image/*`, at most 10 MB): it is saved under the session's phone directory
as `uploads/<ms>-<random>.<ext>` and answered 201 with that file's absolute path. The composer takes up to four photos a message
(`station-ui/src/lib/scan.ts:5`, `export const PH_MAX = 4;`), each drawn on a canvas at a 1568 px long edge (`station-ui/src/lib/scan.ts:6`, `export const PH_EDGE = 1568;`) and sent as JPEG quality 0.85
(`station-ui/src/lib/scan.ts:7`, `export const PH_Q = 0.85;`), one request per photo; the message goes out with one `[圖片] <path>` line per photo after the text, so the session can read them. The 10 MB cap is per request. `ext` is
png, jpeg (or jpg), webp or gif and the body's first bytes must match it; 401 unpaired, 403 loopback without the nonce, 404 not on this station, 413 too large (answered with `connection: close`), 415 not an image, another type, or
bytes that do not match the type (`scripts/station.js:1514`, `if (n > 10 * 1024 * 1024) over = true;`). `GET /phone/img?root=&id=&name=` answers a saved photo back to the page that sent it: `name` must be the saved file's own shape
(`<ms>-<6 hex>.<png|jpeg|gif|webp>`), the directory is the session's `uploads/`, and anything else — another session, a path, an unknown name — is 404 `no such photo on this station`; a paired phone's cookie is needed through the
tailnet (`remote.policy` default), none on this machine. `mobile.json`'s task rows carry the same `state`, `attached`, `background` and `last`, `look` being the phone module's `snapshot`
(`lib/phone.js:185`, `function snapshot(root, sid, now, n) {`).

The other computers (docs/03-decisions/2026-10-29-mobile-sources.md). `POST /station/peers/pair` (form `dnsName`, `code`; nonce from this machine, a paired phone through the tailnet) redeems the code on that computer's
手機遠端 card at its own `POST /station/remote/pair`, with its Origin, as a device named `電腦 <this machine>`, and keeps the token in `<configDir>/fankeel/peers.json`: 201 `{ name }`, 404 for a name the tailnet does not list as a
station, 409 with remote off, 403 or 502 when that computer refuses or cannot be reached (`station-ui/src/components/Settings.tsx:227`, `const got = await postForm('/station/peers/pair', { nonce, dnsName: p.dnsName, code });`). The
`poller` (`lib/peers.js:85`, `function poller(configDir, send) {`) then reads each paired computer's `GET /station/mobile.json?own=1` with that token at most every 5 s, never awaited by a request; `own=1` answers that machine's rows
alone and starts no reading of its own, so two stations never nest. A computer that answers 401 is `off` and `refused`; one that does not answer 200 is `off` with the rows and `seen` of its last answer, written to `peers.json` at
most once a minute; its gates are left out of `gates`, its rows carry `was: true` and `seen`, and its RC rows move to `rc.ended`. `GET /station/unreg.json?id=<session>` is an unregistered session's read-only screen: its transcript is
found by session id in the config dir's `projects/` index (`transcriptOf`, `lib/detail.js:842`, `function transcriptOf(configDir, sessionId) {`), turned into chat lines by `unregModel`
(`lib/mobile.js:269`, `function unregModel(u, entries, now, host, live) {`), with `state` `running`, `idle` or `ended` and `context`; 404 for a session neither running here nor in `rc-seen.json`. `GET` or `POST
/station/peer/<name>/<path>` passes a paired phone's request on to computer `<name>` with this station's token for it (`forward`, `lib/peers.js:176`, `async function forward(configDir, name, method, pathAndQuery, headers, body, send) {`), only for
the paths in `FORWARD` (`lib/peers.js:170`, `const FORWARD = {`): `GET /station/phone.json`, `GET /station/unreg.json`, `GET /phone/img`, `GET /station/files/tree`, `/station/files/read`, `/station/files/diff`,
`/station/files/download`, `GET /station/todos.json`, `POST /answer`, `/phone/detach`, `/phone/say`, `/phone/upload` and `/station/stop`: 401
through the tailnet without a paired phone's cookie, 403 from this machine (which has no paired phone), 404 for any other path or an unpaired name, 413 over 11 MB, 502 when that computer refuses the token or does not answer. The phone's session page uses the peer route for a session on
another computer (see [the bell panel, the gate page and `/m` on a held gate](#the-bell-panel-the-gate-page-and-m-on-a-held-gate), above). v2's `/m` draws
no unregistered screen, so nothing in `station-ui/src` calls `/station/unreg.json` yet; it stays answered.

A phone answers a gate only while the gate hook holds it for the station, so `gate.station` has to be on, not `off` (the section above); the phone's ☰ › 設定 › 從手機答 sets it per project.

A session that stopped while its gate still holds is listed first among the open sessions, with no heading of its own: `mobileModel` returns it in `stopped`, not in `tasks`,
so it is never counted as running, and its row opens the same session page, with the gate pinned and answerable, as a live one (station-47).

## When a tuned block is done

Each live session's row still carries its project's tune queue (`tuneOf`, `lib/station.js:347`, `function tuneOf(dir, now) {`, read with `queueState` from `.fankeel/build/tune/queue.jsonl`,
`lib/tune.js:116`, `function queueState(text) {`): how many requests are in progress, how many are done, and the url `tune.js serve` recorded, and `station-data.js` carries it as `tune`
(`lib/station.js:1327`, `tune: s.tune || null,`). Nothing in v2 reads it. The old page's bell panel, which compared each request's status on the three-second re-read and raised an 已修改完成 or 沒有修改 note
(`noteHtml`, `floatNotes`), a 編輯中 note for a block `tune.js wait` had handed out, and a browser notification behind 背景時通知我, went with the old page, as did the masthead chip and the toasts. What stays is on the queue's
side: a request `wait` took more than 24 hours ago and nobody settled reads as `expired` (`statusOf`, `lib/tune.js:138`, `function statusOf(row, now) {`), and `tune.js drop <id>` settles a `queued` or `taken` request by hand,
as `dropped`. The changed page itself reloads through tune's own overlay; the station opens no connection of its own for this.

## Setting a profile from the page

A profile is set at one page, 偏好, `#/prefs`, which is `Settings`
(`station-ui/src/components/Settings.tsx:402`, `export function Settings({ data, now, route, reload }: PageProps) {`) with `settings-pair`, `settings-devices`, `settings-phone-more`, `settings-lang` and a project section. `parseRoute` sends every `#/settings/…` hash to it, and `#/prefs/<tab>` too unless the tab is `about`,
and the old `FK_SETTINGS`, `FK_SETDETAIL` and `FK_SETSTEPS` with their 詳細設定 chapters, rail and agents table are gone; `ProfileSetup`'s own comment says a per-question detailed page has no page in v2. The machine side is three
keys, saved one at a time as they change with `scope=machine`: `station.remote` (the 手機遠端 card above), `phone.hold`, accepted from 1 to 1800
(`station-ui/src/lib/settings.ts:17`, `export const holdOk = (v: string): boolean => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 1800;`), and `ui.lang`
(`station-ui/src/lib/settings.ts:19`, `export type MachineKey = 'phone.hold' | 'ui.lang' | 'station.remote';`).

The project side is `ProfileSetup` (`station-ui/src/components/ProfileSetup.tsx:69`, `export function ProfileSetup({ data, nonce, reload }: { data: StationData | null; nonce?: string; reload(): void }) {`), one project at a time: a
project picker, the eleven questions of 快速設定 in five blocks (`station-ui/src/lib/profile-setup.ts:24`, `export const QUESTIONS: Question[] = [`): 改動怎麼收 (`main`, how a change reaches main, which sets `worktree`,
`land.integration` and `land.push`; then `push`, asked only when `main` is direct or merge), 同時跑多少 (`sessions`, which sets `guard`, and `worktree` for many sessions; `inflight`, `dispatch.inflight`), 主對話與報告 (`ctx`,
`stage.agents`; `lang`, `model.lang`), 驗證與成本 (`gates`, `class.default`; `floor`, `dispatch.floor` and `judge.model`; `screen`, `design.mockup`, asked only when the project has a front end; `phone`, `design.phone`, also asked only then) and 離開電腦時 (`where`,
`gate.station` and `gate.away`). Every question is answered before anyone touches it and tagged 依你的紀錄 or 作者推薦: `GET /station/suggest?project=<dir>`
(`station-ui/src/components/ProfileSetup.tsx:90`, `void getJson<Suggest>('/station/suggest?project=' + encodeURIComponent(dir)).then((r) => {`) reads the project's git history through `profile.suggest`, how its registry's sessions
overlapped, and whether it has a front end (`.fankeel/render.json`, or tracked html, css, vue, svelte, jsx or tsx files); until it answers, or with no server, every answer is the author's. 全部套用推薦 takes every recommendation
back (`station-ui/src/components/ProfileSetup.tsx:179`, `data-action="apply-recs"`). The last screen lists old → new for every key that changes and offers `commit.format` as an unticked box: the format `profile suggest` read off
the git log, with `merge` added so `land.js merge` is not refused. A key whose value would not change is not written (`changes`, `station-ui/src/lib/profile-setup.ts:126`, `export function changes(p: Profiles, dir: string, ans:`).
寫入 N 項改動 posts once, with `scope=project`, to `POST /profile` (`station-ui/src/lib/profile-setup.ts:161`, `const res = await fetchImpl('/profile', { method: 'POST', body, headers: { Accept: 'application/json' } });`), and the page
reloads. The file it names is the project's `.fankeel/profile.json` (`station-ui/src/lib/profile-setup.ts:145`, `return dir.replace(/[\\/]+$/, '') + sep + '.fankeel' + sep + 'profile.json';`).

Both pages write with `fetch` to `POST /profile` (`scripts/station.js:1705`, `if (req.method === 'POST' && url.pathname === '/profile') {`), sending `scope` (`project` or `machine`), `project`, the nonce and a repeated `key`/`value` pair per row
changed. A wrong nonce is `403`. Every pair is checked — an unknown key, or a value `profile.parseValue` refuses (a `stage.agents` stage list is one it accepts) — before any of them is written; `agent.<name>.model` and
`agent.<name>.effort` are known keys (`agentKey`, `lib/agentfile.js:20`, `function agentKey(key) {`), and after one is written `syncAgent` (`lib/agentfile.js:64`, `function syncAgent({ pluginRoot, profileFile, agentsDir, name, version }) {`)
rewrites that agent's file under the scope's agents directory (`<config dir>/agents` for the machine, `<project>/.claude/agents` for a project), as `task.js profile set` does. A bad `scope`, no pair or an unequal count fail the same
way, `400`; an empty value is not refused but clears that key from the scope's file (`profile.unset`); an unknown project `404`, a refused write `409`. A form post that lands redirects `303`: to `/` + `back` when `back` matches
`^#/[a-z]*$`, and to bare `/` otherwise. A `station.remote` write asks Tailscale again at once (`scripts/station.js:1452`, `if (scope === 'machine' && keys.includes('station.remote')) refreshRemote();`).

Hiding a project (`station.hide: 'true'`) costs two things, both accepted rather than treated as defects. First: the project drops out of `ProfileSetup`'s project picker, the same way its sessions disappear from 清單 —
`serialize()`'s `profiles.projects` drops it exactly where `flatten()` drops its sessions (see What each row holds)
(`lib/station.js:1278`, `if (values && values['station.hide'] === true) continue;`) — so there is no control left on the served page to reach it again. This is not because the `POST` above would refuse it: `known` there is built
from the model the server gathers for the request rather than from the page's filtered one (`scripts/station.js:1716`, `const known = model.registries.some((r) => Object.keys(r.profiles || {}).some((p) => path.resolve(p) === want));`), so a hidden
project's directory is still in it, and a request naming one that somehow still reached the server would succeed, not `404`. The picker simply never offers it, so unhiding is
`node <plugin>/scripts/task.js profile set station.hide false --project <path>`, run by hand.

Second: the colour the page gives a series is its position in a list, not anything tied to the thing itself. On 花費 an account's colour is its place among the accounts
(`station-ui/src/lib/spend.ts:112`, `key: a.key, name: a.name, slot: a.unknown ? 0 : (i % 6) + 1`), so a hidden session's account shifting out of the list shifts every account after it into the next colour. The old page did the same
with a project's `--p-0` through `--p-5` (`assets/station/station.css:15`, `--p-0:#015f98;`), a file nothing serves any more. Accepted as the cost of a colour meaning "position" rather than "identity" — a hash-based scheme would
stop that shift but would move every existing colour today, a larger change than this one.

**`down` and `adopt` cannot be buttons, and this is structural.** Both verbs need a *calling* session id — which task is standing down, which session is taking the entry over — and a browser page is not a session. `clear` is the
only registry write the page can reach.
