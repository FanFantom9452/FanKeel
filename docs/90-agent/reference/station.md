---
status: current
last_verified: 2026-11-18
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
the registry you are in is the static copy beside you,
`node scripts/station.js --open` opens the newest as a file, and
`node scripts/station.js serve --open` runs the served page by hand, with a
`clear` button on every stale row (`station-ui/src/components/List.tsx:241`, `data-action="clear-row"`). An argument the CLI does not know (`scripts/station.js:174`, `station: unknown argument`) exits 2 before anything is written. `/fankeel-station` is a skill for the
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
  carry a fingerprint matching what is on disk right now: `diskFingerprint` (`lib/serve.js:59`, `function diskFingerprint(pluginDir) {`) stamps the mtime and size of lib/station.js (`lib/serve.js:69`, `path.join(dir, 'lib', 'station.js')`), the two files the old shell left under `assets/station/` (`station.js` and `index.html`, which now read `missing`), and the three built files of v2 that `modulesOf` names — a fixed list that ignores its argument (`lib/station.js:1433`, `return PAGE.map((n) => '../station-v2/' + n);`), `index.html`, `app.js` and `app.css` — and `package.json`'s `version`, computed once when the station started serving. A
  station answering with the old fingerprint is stopped and a fresh one
  started, rather than handing back a page a newer checkout no longer matches.
- **busy** — the record's pid is running and the request timed out. A station
  inside a synchronous `gather()` cannot answer, though the OS still accepts
  its connections, so nothing is started, stopped or deleted, and the next
  `/fankeel` asks again.
- **dead** — anything else: no running pid, a refused connection, a status
  other than 200, a body that is not JSON, or another pid. One is started.

The station asks the same question itself on every page load from this
machine — `GET /` and `GET /f/<id>/<tab>`. When the fingerprint on disk is no
longer the one it started with, that load is answered with a short page
(`restartPage`, `scripts/station.js:296`, `function restartPage(pid) {`) that polls `station/health`; the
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
not given a second: `serve()` (`scripts/station.js:395`, `async function serve(opts) {`) reads the same three answers and joins a busy station as it joins one that answered (under *When
it is written, and where*). The one misreading is a recycled pid with some
other program hanging on the recorded port; it costs one prompt that starts
nothing, and the next asks again. No other prompt asks: an ordinary prompt,
and every prompt of a session with a task, never loads the serve library at all (`hooks/inject.js:198`, `const serveLib = require('../lib/serve.js');` runs only for the one that asks).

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
| the first run, when there is no `roots.json` at all | one walk of every drive, under a five-second budget, on the default form only — `serve`, `--forget` and `--json` return before the check, so a first `serve` or `--json` on a machine sees only what the leads and running sessions point at. What stops it repeating is the file itself: `main()` (`scripts/station.js:1645`, `function main() {`) runs the walk only when `roots.json` is absent, and every `write()` creates it. It runs from the CLI only (`scripts/station.js:259`, `function autoScan() {`) and never from `write()` — the hook calls `write()` only when no station serves (`hooks/inject.js:158`, `The page, written only where no station serves it`; `FANKEEL_SERVE=off` or a failed start), and a walk this long inside a hook would stall the prompt that triggered it |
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
`discover`'s — `autoScan` (`scripts/station.js:259`, `function autoScan() {`) does it before `write()` is
called at all — so that walk hands its own numbers in as `opts.scanStats` (`lib/station.js:882`, `const handed = opts.scanStats`).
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

The list reads three states off each row, and the words it draws are
`station-ui/src/components/List.tsx:19`, `const STATE_WORD = { live: '在跑', stale: '停了沒收', down: '已結束' } as const;`.

| state | meaning |
|---|---|
| `live` | `active: true` and a running process behind it |
| `stale` | `active: true` and no process — `/clear`, a closed terminal, a crash |
| `down` | `active: false` |

The three come from one line in `gather()`
(`lib/station.js:716`, `state: data.active !== true ? 'down' : running ? 'live' : 'stale',`).
A stale row counts as fresh for twelve hours after its last update
(`station-ui/src/components/List.tsx:15`, `export const FRESH_MS = 12 * 3600e3;`, the same
`lib/registry.js:24`, `const STALE_MS = 12 * 60 * 60 * 1000;` the server clears by).
A fresh stale row's button reads 仍然清掉 and posts `force=1`
(`station-ui/src/components/List.tsx:403`, `...(j.force ? { force: '1' } : {})`); the server's
refusal for a row it still counts as running or fresh comes back as the reason
`whyWord` writes under the row (`station-ui/src/components/List.tsx:111`, `export function whyWord(reason: string) {`).
Once a clear is sent and the data has not caught up, the list shows that stale
row as `down` (`station-ui/src/components/List.tsx:50`, `export const stateOf = (r: Row, cleared: Cleared): St =>`).
Every other value of `state` is drawn as `down` there
(`station-ui/src/components/List.tsx:40`, `const state: St = s.state === 'live' ? 'live' : s.state === 'stale' ? 'stale' : 'down';`).
The phone page folds the three into gate, run and idle
(`station-ui/src/components/Mobile.tsx:79`, `export const stateOf = (r: MRow) =>`), and 進行中 groups by wait, run and stop
(`station-ui/src/lib/live.ts:23`, `export function groupsOf(sessions: LiveSession[])`).

Liveness is asked per config directory. A config directory that cannot be read
counts its sessions as running rather than gone
(`lib/station.js:673`, `const running = ids ? (ids.has(sessionId) || live.keyAlive(theirs, data.pid, data.key)) : true;`)
and marks the row `unknown`
(`lib/station.js:717`, `unknown: data.active === true && !ids,`): the doubt goes to the
loud side, as it does everywhere in this plugin, and 進行中 draws no agents under such a row
(`station-ui/src/lib/live.ts:96`, `if (s.state !== 'live' || s.unknown) return null;`).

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
(`lib/station.js:1197`, `usd: s.cost && s.cost.priced.length ? s.cost.usd : 0,`,
`lib/station.js:1198`, `agentUsd: s.agentCost && s.agentCost.priced.length ? s.agentCost.usd : 0,`).
How a page shows them is its own choice, and the old page's single `cost(s)` total is gone:
全部 sessions adds the two (`costOf`, `station-ui/src/lib/sessions.ts:41`, `export const costOf = (s: Sess) => (s.usd || 0) + (s.agentUsd || 0);`),
the session hero adds them too (`station-ui/src/components/Session.tsx:66`, `const cost = (s.usd ?? 0) + (s.agentUsd ?? 0);`),
進行中 prints the sum with 主 and 派工 under it when there are agents
(`station-ui/src/components/Live.tsx:59`, `主 {usdText(k.main)} · 派工 {usdText(k.agents)}`), and the
清單 cost column prints `usd` alone (`station-ui/src/components/List.tsx:235`, `{money(r.usd)}`), which leaves the agents out.
The old page's `sessionHeadHtml` is now `Head` (`station-ui/src/components/Session.tsx:62`, `function Head({ s, gate }: { s: SessionRow; gate: boolean }) {`),
and its `rowHtml` is `Row` in `station-ui/src/components/Sessions.tsx:117`, `function Row({ s, picked, onTick, accounts }`.
An unpriced model is not a zero: the figure is drawn as a dash when there is
nothing to add (`Missing`, `station-ui/src/components/Sessions.tsx:134`, `{c ? <span className="block font-medium tabular-nums">{c}</span> : <Missing />}`).

Beside the cost cell of 全部 sessions, and nowhere else, the page adds that
session's account's share, `≈ 週 x% · 5H y%`: `Quota` (`station-ui/src/components/Sessions.tsx:38`, `const c = costOf(s), parts = c > 0 ? quotaParts(c, s.account, accounts) : [];`)
calls `quotaParts` (`station-ui/src/lib/sessions.ts:154`, `export function quotaParts(usd: number, account: string | null | undefined, accounts: Account[]): string[] {`),
which divides the amount by the account's `pp7` and `pp5`
(`station-ui/src/lib/sessions.ts:157`, `const week = pctOf(usd, a.pp7), five = pctOf(usd, a.pp5);`). Those two come from `data.quota.accounts`
(`station-ui/src/components/Sessions.tsx:339`, `const accounts = (data?.quota as { accounts?: Account[] } | undefined)?.accounts ?? [];`),
which the server fills with its share rule
(`lib/station.js:1140`, `a.pp7 = share.perPoint(a.span, bins);`), whose `MIN_POINTS` of 10
(`assets/station/quota-share.js:77`, `var MIN_POINTS = 10;`) leaves a part out when its line has not climbed that far inside one window.
The old page's `FK_QSHARE.quotaShare` is that file's `quotaShare`; the shell no longer loads it, only the server does
(`assets/station-v2/index.html:11`, `<script src="app.js"></script>`). Both parts are API-equivalent estimates, not a reading
of the quota line, and carry the title
`station-ui/src/lib/sessions.ts:35`, `export const QUOTA_TITLE = '估算：API 價格 ÷ 這個帳號每 1% 額度的美元';`;
a session with no account shows none. A sum over sessions has no
single account, so no other figure carries a share.

The old page's `kpiHtml` is now the `Spend` page (`station-ui/src/components/Spend.tsx:293`, `export function Spend({ data, load, now, route, reload }: PageProps) {`).
Its readouts are `Kpis` (`station-ui/src/components/Spend.tsx:38`, `function Kpis({ kpi, range, days, note }`): the range total, the 比前一段 delta with the
previous total beside it, the daily average and the costliest day, all from `kpiOf`
(`station-ui/src/lib/spend.ts:140`, `export function kpiOf(facts: Fact[], r: Range, acc: string): Kpi {`). The account split is the chart's legend and 分段, not a
cell of its own, and the old 總覽 and 明細 views are one page with an 區間 control. 額度 is a section of that page, not a tab:
`Quota` draws one row per account from `quotaRows` (`station-ui/src/lib/spend.ts:174`, `export function quotaRows(data: StationData | null, accounts: Account[]): QuotaRow[] {`)
with the 7d meter and `每 1% 7d 額度約` (`station-ui/src/components/Spend.tsx:271`, `每 1% 7d 額度約`); `#/spend/quota7` and
`#/spend/quota5h` scroll to it (`station-ui/src/lib/route.ts:21`, `const SPEND_TABS = new Set(['quota7', 'quota5h']);`), and the stepped 7d and 5h charts did not move
(`station-ui/src/components/Spend.tsx:262`, `的逐步圖沒有搬到新版`).

Every row also carries the registry it belongs to, as `root` on its session
object (`lib/station.js:1191`, `id: s.sessionId, root: s.root, project: s.project, task: s.task,`) — the raw path, not the
shortened label shown on the row — and 清單's registry filter compares that same field
(`station-ui/src/components/List.tsx:60`, `if ((f.reg && r.root !== f.reg) || (f.stage && r.stage !== f.stage)) return false;`) rather than a DOM
attribute, because every row is drawn from the polled `window.STATION` in the
browser instead of arriving as markup; see Filtering, and the two views
below.

A project whose profile sets `station.hide: 'true'` produces no row at
all — not a greyed-out one, an absent one. The check is one function,
`hiddenPkeys()` (`lib/station.js:916`, `function hiddenPkeys(model) {`),
and every session under a hidden project is dropped before anything else on
the page is built from it: `flatten()` is where that happens
(`lib/station.js:975`, `const key = pkeyOf(r, s);`, then `if (hidden.has(key)) continue;`), and
everything the page renders — the facets, the charts, three of the home
page's four groups — reads `flatten()`'s output rather than the model
itself, so no view filters a second time. Every aggregation that walks
`model.registries` instead carries its own check, and a new one has to:
the live/stale/down counts `write()` returns for the terminal summary
(`lib/station.js:1414`, `if (hidden.has(pkeyOf(r, s))) continue;`),
the sixth card's gate tally
(`lib/station.js:1013`, `if (hidden.has(pkeyOf(r, s))) continue;`),
the `docs` list `serialize()` hands the page for the 文件 card
(`lib/station.js:1169`, `docs: (r.docs || []).filter((d) => !hidden.has(d.pkey)),`),
the profile list `serialize()` hands the page
(`lib/station.js:1178`, `if (values && values['station.hide'] === true) continue;`) —
an inline copy of the predicate rather than a `hiddenPkeys()` call, because
that loop is keyed by the raw profiles directory rather than by pkey —
`write()`'s detail-file loop described below
(`lib/station.js:1491`, `if (hidden.has(pkeyOf(r, s))) continue;`), and `--json`'s own pass
outside this file
(`scripts/station.js:1667`, `r.sessions = r.sessions.filter((s) => !hidden.has(station.pkeyOf(r, s)));`).
There is no trace on
the page that a project was left out: no count, no note on the footer. `station.js`'s own text
summary — not the served page — does print how many projects it excluded
(`scripts/station.js:1775`, `hidden by station.hide`), but names none of
them; the terminal is the only place the fact surfaces at all.

The last thing a row holds is the completion record `scripts/record.js write`
files at land (`scripts/record.js:207`, `function write(opts) {`): six fields — 要求, 做了什麼, 為什麼這樣做, 驗過・沒驗過, 花費,
還剩什麼 — kept on the registry entry as `s.record`
(`lib/station.js:1218`, `record: s.record || null, card: s.card || null,`) and, for git, in the month's
file under `docs/90-agent/records`. The old page drew it in three blocks you could name in a mockup:
`record` was the card in the opened row, `record-page` the same record at full width on the session page, and
`list-ask` the one-line 要求 under a row in the list; their muted `record-none` and `record-page-none` lines are gone with them.
Two of the three have a successor. 清單 draws the 要求 under a row for any session
whose record has a non-empty 要求
(`station-ui/src/components/List.tsx:39`, `ask = s.record?.fields?.ask`, drawn at
`station-ui/src/components/List.tsx:226`, `<span className="shrink-0 text-foreground">要求</span>`), a live session
showing it right after `record.js write`, before Execute stands the task down. The session page's 任務卡 tab draws 要求 and 決定
from `taskRecord.card` (`station-ui/src/components/Session.tsx:384`, `<div><dt>要求</dt><dd dir="auto">`), which `taskRecordOf`
(`lib/gatepage.js:209`, `function taskRecordOf(root, started) {`) reads from `task-<stamp>/` under the records bucket; the six-field
`s.record` itself is drawn by no v2 page beyond that one line.

### The stage strip

The old page's stage strip, drawn in an opened 清單 row with a segment per stage sized by `w.to - w.from`, is gone
with the opened row: a 清單 row links to the session page and opens nothing
(`station-ui/src/components/List.tsx:214`, `const on = picked.includes(r.key), fr = 'fr-' + r.id, open = hrefOf('session', r.id);`).
The route is drawn as steps instead, in two places that share one rule: `places`
(`station-ui/src/lib/live.ts:52`, `export function places(route: string[] | undefined, stage: string | null | undefined, gate: boolean): Place[] | null {`)
marks each stop `done`, `cur`, `gate` or `todo`, and `Route` in 進行中
(`station-ui/src/components/Live.tsx:35`, `const p = places(s.route, s.stage, gate);`) draws it with `n/N` beside the list;
the session head's rail does the same with `stepsOf`
(`station-ui/src/components/Session.tsx:42`, `function stepsOf(route: string[], cur: number, gate: boolean) {`) and adds a 關卡 step after the current one while the session waits.
The strip draws position, not time: a ten-minute session and a ten-hour one look the same.
A session with no route yet draws 初始化中
(`station-ui/src/components/Live.tsx:36`, `初始化中，還沒有路線`) there and 還沒排路線 in 清單
(`station-ui/src/components/List.tsx:232`, `還沒排路線`), where the old strip said `沒有分階段紀錄`; that line is gone.

Time per stage is drawn where it is a row: 經過 gives each stage-start row its 耗時 up to the next stage or the last request
(`station-ui/src/lib/detail.ts:129`, `took: num(e.t) && num(end) ? took(end - e.t) : null, usd: stageUsd(e.stage)`),
and the session head's 時間 adds up the `stages` windows
(`station-ui/src/components/Session.tsx:65`, `const spent = stagesOf(s).reduce((n, g) => n + g.to - g.from, 0);`). The old third column `等你`, the share of a stage's minutes spent at a gate, has no v2 counterpart.

A stage's dollar figure needs `spend`, which the leave hook writes once, at
session end (`hooks/leave.js:64`, `const spend = {};`) — a live session does not have it yet, and no session that ended
before this shipped ever will. 花費 does not read `spend`: it sums the detail's `days` rows
by stage (`station-ui/src/lib/detail.ts:157`, `function stageCents(d: Detail): Map<string | null, CostStage> {`), main and agent each rounded once,
so a live session has figures too. A stage whose models the price table does not know has no dollar figure,
not a figure of zero: `costOf` returns `usd: 0` there, and `gather` reads `priced.length` before
believing it, so an unpriced stage's own `usd` is `null` rather than a silent
zero (`lib/station.js:762`, `usd: priced ? mine + agents : null,`) — the same
line that folds the session and its agents together rather than pricing the
parent alone, so the stage windows' total matches the session's own `usd` plus `agentUsd`.

### The session page

A session opens on a page of its own, `#/s/<id>`, drawn by `Session`
(`station-ui/src/components/Session.tsx:520`, `export function Session({ data, load, now, route, go, reload }: PageProps) {`)
in five tabs, 經過, 花費, 派工, 對話 and 任務卡
(`station-ui/src/components/Session.tsx:280`, `const TABS = [['timeline', '經過'], ['cost', '花費'], ['dispatch', '派工'], ['talk', '對話'], ['card', '任務卡']] as const;`).
`#/s/<id>/<tab>` opens one directly, with `timeline`, `cost`, `dispatch`, `talk` or `card`, and any other word
opens 經過 (`station-ui/src/components/Session.tsx:282`, `const tabOf = (p: string | undefined): TabKey =>`). The old page's 事件 and 計畫 tabs and its 概覽 are gone;
`#/s/<id>/events` and `#/s/<id>/plan` land on 經過. The one exception is `gate`, which `parseRoute`
sends to its own page (`station-ui/src/lib/route.ts:37`, `if (head === 's' && rest[0]) return rest.length === 2 && rest[1] === 'gate'`).
A held gate is answered on the session page itself, in the `gate-card` above the tabs
(`station-ui/src/components/Session.tsx:167`, `<section data-block="gate-card" data-phase="form"`): 送出 holds the answer for `HOLD_MS` and
復原 within it takes it back (`station-ui/src/lib/answer.js:6`, `export const HOLD_MS = 5000;`).
The head, `data-block="session-head"`, carries 時間, 花費 and 派工 beside the task, and the tabs sit in
`data-block="session-tabs"` (`station-ui/src/components/Session.tsx:503`, `<section data-block="session-tabs" className="sd-tabs" aria-label="session 的紀錄">`).
Each tab but 任務卡 shows a count: events, agents, turns or the session's dollars
(`station-ui/src/components/Session.tsx:462`, `function countOf(k: TabKey, d: Detail, talk: TalkPage | null): ReactNode {`).

經過 (`SessionTimeline`, `station-ui/src/components/SessionTabs.tsx:36`, `export function SessionTimeline({ detail, now }: { detail: Detail; now: number }) {`)
is one row per event, in time order, 100 to a page: 時間, stage, 事件, 耗時 and 花費
(`timelineRows`, `station-ui/src/lib/detail.ts:113`, `export function timelineRows(d: Detail, now: number): TimelineRow[] {`). The rows are stage starts,
each dispatch out and back, each gate with the answer chosen and how long it waited, prompts, commits, edits and test lines;
a stage's dollars are written once, on the first row of that stage. Past 300 events only the gates, stage moves, commits and
dispatches are kept and the tab says how many were dropped
(`station-ui/src/components/SessionTabs.tsx:87`, `超過 300 列，只留關卡、階段、commit 與派工`). Under the rows 經過 carries 攔截, the hook interceptions
the session met, from `s.intercepts` (`station-ui/src/components/Session.tsx:346`, `function InterceptsBlock({ m }`).

花費 (`SessionCost`, `station-ui/src/components/SessionTabs.tsx:92`, `export function SessionCost({ detail }: { detail: Detail }) {`) is the old
stage × model table cut down to what `costByStage` keeps
(`station-ui/src/lib/detail.ts:174`, `export function costByStage(d: Detail): Cost {`): a total, 主 session and 派工 beside it, the
count of compactions, and one row a stage in route order with 主 session, 派工 and 合計, summed from the detail's `days`
rows. The model, token and cache-column breakdown and the 主迴圈 row are not drawn. A model the price table does not know
is named under the table and its usage is left out of the sum; a priced-by-family model marks every figure 估.

派工 (`SessionDispatch`, `station-ui/src/components/SessionTabs.tsx:159`, `export function SessionDispatch({ detail, now }: { detail: Detail; now: number }) {`)
is one row per agent, running first and then the newest, with its role, model, stage, state, how long it ran and its dollars
(`agentViews`, `station-ui/src/lib/detail.ts:187`, `export function agentViews(d: Detail, now: number): AgentView[] {`). A row opens into what
the agent was sent and its steps, capped at forty with the rest counted
(`station-ui/src/components/SessionTabs.tsx:237`, `上限 40 步，另有 {a.more} 步沒列出`). The old page's per-dispatch bands, workflow phase rows, request
and peak-context columns and result-size column, and the filter by state, are not drawn.

對話 (`SessionTalk`, `station-ui/src/components/SessionTabs.tsx:317`, `export function SessionTalk({ detail, talk = null, onMore }`) is what was said, read from the transcript when the
tab is first opened through `GET /station/talk/<id>?from=`
(`station-ui/src/components/Session.tsx:318`, `void getJson<TalkPage>('/station/talk/' + encodeURIComponent(id) + '?from=' + from)`), not from the detail script.
It lists the turns in order and whole, 100 at a time (`PAGE` in `lib/conversation.js:235`, `const PAGE = 100;`), with `已顯示 N / M 輪` and a `再載入 100 輪`
button under them (`station-ui/src/components/SessionTabs.tsx:310`, `已顯示 ${shown} / ${talk.total} 輪`), which is gone once every turn is in. A turn is a
user bubble, a Claude block, 中斷 for an interruption, `compact` with the context it compacted (`412k`, `壓縮前 context`), 摘要 for
the summary after it, or a folded `act` row naming the tools and agents of that turn; each carries `HH:MM` in the reader's time zone, and
text is shown as typed with its line breaks kept. The counting line over the old turns, the kind tally of what the read
left out and the monospace fence are not drawn. Where the transcript is not on this machine the read answers 404 and the tab lists the
prompts, stage separators and gate answers from the detail instead (`talkOutline`,
`station-ui/src/lib/detail.ts:205`, `export function talkOutline(d: Detail): TalkItem[] {`); any other failure is told with a button to read again.

任務卡 (`CardTab`, `station-ui/src/components/Session.tsx:371`, `function CardTab({ s }: { s: SessionRow }) {`) draws the session's `taskRecord`, which `taskRecordOf`
reads from `task-<stamp>/` under the records bucket: 要求 and 決定, one row a stage with 耗時, the gate's answer, 花費 and a link to that
stage's report, then the commits. When card.md is not filed it falls back to the stages the registry timed.

The old page's 每輪成本 card, `turn-cost`, and its dispatch bar, `.sv-disp`, are not drawn by v2; what they read is
still in the detail. Every point of the context curve whose request carries tokens carries `points[].usd`, its request priced by `costOf` at
the model it is billed under, so the points add up to `ownUsd`, except for a request with no timestamp (`noTime`), which has no point; and
`compacts` holds one `{ n, t, pre, post, trigger }` per `compact_boundary` of the main session
(`compactsOf`, `lib/detail.js:254`, `function compactsOf(entries, seen) {`). Both arrived with detail cache VERSION 12
(`lib/detail.js:747`, `const VERSION = 12;`); a cache kept at 11 after its transcript is gone has no per-turn USD. v2 uses only the count of `compacts`, as 壓縮 context on 花費
(`station-ui/src/components/SessionTabs.tsx:108`, `<dt className="text-muted-foreground">壓縮 context</dt>`). The agent state in 派工 is read by the server, below.

The page's other source is the detail file. `useDetail` reads `GET /station/detail/<id>.js` once per `updated` value
(`station-ui/src/components/Session.tsx:289`, `function useDetail(id: string, has: boolean, updated: unknown) {`); a session with no transcript here
says so in every tab but 任務卡
(`station-ui/src/components/Session.tsx:481`, `這台機器上沒有這個 session 的 transcript`). 關卡 is the gate page, `#/s/<id>/gate`: a 回答 rail with the
question, the options, a free-text box and 用講的, 送出 held for five seconds, and beside it the board and the gate's report
(`station-ui/src/components/GatePage.tsx:255`, `export function GatePage({ data, load, now, route, reload }: PageProps) {`). The report is
the read of the newest handoff report of the session's current stage
(`lib/gatereport.js:457`, `function read(root, data) {`), delivered in the detail's `gate`.

### One session, opened

The side panel that opened beside a 清單 row, with its sections that start open or shut by the session's state, is gone: opening a row means
following its link to the page above. What the panel drew has these successors, and the rest has none.
The context chart and the five largest rises are not drawn, though the detail still carries `points` and `rises`.
階段順序 and its backtracks are the stage-start rows of 經過, and `backs` is still in the detail.
分工 and 任務, the plan tasks and the concurrency judgement, are not drawn by v2; `tasksOf`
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
file to its dispatch row (`lib/usage.js:648`, `const meta = readJson(path.join(parent, 'agent-' + id + '.meta.json')) || {};`).
Through `parentAgentId`, the same file also names the stage agent that
dispatched it. No hook writes any of
it. It has finished when its last assistant line carries no
`tool_use`, every `tool_use` it made has its `tool_result`, and that line
closes a message. Not finished, it is `running` while its session is live and
the process now running the session was already running when the agent last
wrote, and `lost` otherwise — the session ended, or came back under the same id
in a new process. A workflow's agents are read the same way. A `running` row names the tool it is
on and what at, and how long it has been on it; a `lost` row names where it stopped. 派工 labels the three 在跑, 完成 and 中斷
(`station-ui/src/components/SessionTabs.tsx:155`, `const STATE_LABEL: Record<AgentState, string> = { running: '在跑', done: '完成', lost: '中斷' };`), and counts the running ones in its head.
The agent's steps are the ones `stepsOf` keeps
(`lib/replay.js:216`, `function stepsOf(file, cap) {`), with any not yet answered kept out of the forty the cap counts.

The `data-block` names the pages draw sit literally in their component files, so `tune.js`'s live mode can point at them:
`station-ui/src/components/Session.tsx:70`, `<section data-block="session-head" className="sd-head" aria-labelledby="sd-title">` is one.

### Where per-stage spend comes from

`usage` is a whole-session total with no stage in it. `summariseTree` (`lib/usage.js:387`, `function summariseTree(transcriptPath, opts) {`) reads the
transcript whole, once, at the end, deliberately; the one exception is a session
with no transcript on disk (CLI 2.1.319), where the Stop hook adds each turn's
usage as it goes (`hooks/stop.js:78`, `const got = hasTranscript ? null : hookusage.fromPayload(payload);`, `lib/hookusage.js:33`, `function fromPayload(payload) {`) and the row prices that. The stages are still derived rather than recorded, since hook
usage carries no stage either: `clock` already holds when each stage was
entered, `registry.windowsFrom` (`lib/registry.js:710`, `function windowsFrom(clock) {`) turns that into windows, and the leave hook passes them (`hooks/leave.js:123`, `const windows = registry.windowsFrom(mine.clock);`) into the same single pass that was
already happening — the parent's pass and each agent's alike, since
`summariseTree` (`lib/usage.js:387`, `function summariseTree(transcriptPath, opts) {`) hands the windows to both halves. Which window a request lands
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
`.fankeel/` (`lib/station.js:1404`, `return fs.readFileSync(path.join(V2, 'index.html'), 'utf8');`); it names two files beside it, `app.css` and `app.js`
(`assets/station-v2/index.html:7`, `<link rel="stylesheet" href="app.css">`), which are what `npm --prefix station-ui run build` left under `assets/station-v2/`,
copied the same way (`lib/station.js:1402`, `const PAGE = ['index.html', 'app.js', 'app.css'];`). The vanilla modules the old shell loaded are gone from
`assets/station/`, and `station.css`, still there, is loaded by nothing; what the server still reads from that directory is
`quota-share.js`, for the figures above, `flows.json`, copied beside the page
(`lib/station.js:1435`, `const EMITTED = [...PAGE, 'station/station-data.js', 'station/flows.json', 'station/detail'];`), and the QR decoder
(`scripts/station.js:86`, `const SERVED = ['vendor/jsqr.js', 'flows.json'];`). `station-data.js`
is the only generated one, and holds `window.STATION` — the scan, and nothing
else. The shell is copied rather than pointed at, because the plugin directory
carries its version in its path and the copy under `<root>/.fankeel/` would
otherwise point outside the repository it sits in. When served, `/` and `/v2` answer the same shell with the two
references pointed at `/station-v2/`
(`scripts/station.js:100`, `return v2File('index.html').replace(/(src|href)="app\./g, '$1="/station-v2/app.');`).

Before `station-data.js` arrives there is nothing to draw: the shell is an empty `<div id="root">`
(`assets/station-v2/index.html:10`, `<div id="root"></div>`) and the app polls `/station/station-data.js` every three seconds
(`station-ui/src/lib/poll.js:11`, `export const POLL_MS = 3000;`), each page drawing its own loading state until the first answer.
The old `station.css` placeholders and the `計算中…` spinner are gone with the old shell.

`write()` compares the copied files before writing them, so a prompt that
changed nothing rewrites `station-data.js` alone
(`lib/station.js:1481`, `if (!same(at, text)) fs.writeFileSync(at, text);`). It is written at several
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
(`lib/station.js:1452`, `const DETAIL_BUDGET_MS = 1500;`) — the `/fankeel` prompt
writes the page only when no station serves, otherwise the server reads per
request, and a changed session costs about half a second — and a session reached after that reuses its cache as it
stands. `node scripts/station.js` reads every changed session however long it
takes, and `serve` answers the same file at `GET /station/detail/<id>.js`.
`GET /station/shot/<id>.png` answers the screenshot beside that session's
design mockup (`scripts/station.js:901`, `const shotOf = /^\/station\/shot\/([0-9A-Za-z-]+)\.png$/.exec(url.pathname);`) — the path the gate report put on the gate's
`parts.mockup.shot`, refused unless it is a `.png` under that root's
`.fankeel/build/`. The old 關卡 tab drew it as a thumbnail, which a `file://` image
cannot be on a served page; the v2 gate page draws none, so nothing in `station-ui/src` asks for it now.

The focus page is gone. `GET /f/<id>/plan` and `GET /f/<id>/gate` — the URL the await script prints on its `page:`
line (`scripts/await.js:234`, `return probe(record).then((up) => (up ? '\npage: ' + record.url + 'f/' + o.session + '/' + tab : ''));`) — are redirects to `#/s/<id>/<tab>` on the v2 page
(`scripts/station.js:863`, `if (req.method === 'GET' && focusPage) return redirect('/#/s/' + focusPage[1] + '/' + focusPage[2]);`), so `gate` lands on the gate page above and
`plan` on 經過. `GET /station/focus/<id>.js` still answers one session's data, built by `focusOf`
(`lib/station.js:1349`, `function focusOf(root, id, opts) {`) from the session's registry entry, its handoff directory,
its claimed plans and their ledgers — no `gather()`, and no transcript read
except the one `shellsNow` does for an active session's shells — and held in
memory while the mtimes of those files are unchanged; the shells are read
again on every request, and are empty for an inactive session. The gate page's own read, `/station/detail/<id>.js`,
falls back to that same focus data for a session at its first gate that has no transcript yet
(`scripts/station.js:891`, `A session at its first gate may have no transcript yet`).
The old `FK_FOCUS` and `FK_GATE.frame` layouts, `gate-frame.js` and `focusBoot` went with the old page.

Both the page and the cache sit where git does not look — the registry copy's
`station/` is ignored and the cache is under the config directory — so the
prompt fragments a replay quotes stay on this machine. So does the full text of
the 對話 tab, which is in neither: `GET /station/talk/<id>` (under Search and the
served files) reads the transcript when asked, and no written copy
holds it.

The Chartroom `.board` task board below is unchanged, but the v2 docs reader draws every code fence, a mermaid one included,
as plain code (`station-ui/src/components/Docs.tsx:64`, `blk('pre', a, e + 1, '<code>' +`); the old `lib/chartroom/` page and its
diagram drawing are not part of it.

`GET /station/board/<sessionId>/<name>.svg` draws a task's Chartroom board —
`<name>.board` directly in that session's build directory,
`.fankeel/build/task-<started>/` (`handoff.dirFor`) — to SVG with the render
code vendored in `lib/chartroom/` (`lib/board.js:65`, `function sceneOf(m, doc, viewId) {`). Nothing in v2 draws it any more: the old session card's
`AI 畫的圖` block is gone, and the gate page draws the board through the `.json` form below. Each session in `station-data.js` still lists its boards as
`boards: [{ name, updated }]` (`lib/station.js:1223`, `boards: Array.isArray(s.boards) ? s.boards : [],`). Like the screenshot it skips the nonce: it is a
GET that writes nothing. `<name>` must match `^[0-9A-Za-z._-]+$` (`lib/board.js:19`, `const NAME = /^[0-9A-Za-z._-]+$/;`) and resolve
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
and `fitBounds` grows the bounds after it (`lib/board.js:67`, `return fitBounds(placeLabels(flip.flipScene(sc, flip.axisOf(doc.recs[viewId]))));`).
A view reads in one of four directions. Chartroom lays it out `LR` or `TB` and
refuses any other `dir`, so `RL` and `BT` are `dir` plus `"flip": true` — or
`"dir":"RL"`/`"BT"` written by hand, which `normalize` (`lib/diagram/flip.js:35`, `function normalize(doc) {`) turns into that form before the check — laid out as `LR` or `TB` and mirrored
on one axis by `flipScene` (`lib/diagram/flip.js:74`, `function flipScene(sc, axis) {`); `toLayout` mirrors the coordinates stored in the
board first, since the editor writes the drawing's own. `checkBoard` takes
`flip` on a view as a known key.

`GET /station/board/<sessionId>/<name>.json` is what the gate page draws
inline (`station-ui/src/components/GatePage.tsx:422`, `<Board src={'/station/board/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(board) + '.json'`): `{ svg, check, changes, editable, root, dir, categories }` — the SVG (on a GET, `null`
when the check has an error; an `edit` answer always carries the freshly rendered
SVG of the edited board, even when its check still fails, since an edit is
refused only for problems it adds), `checkBoard`'s result, the board's `<name>.changes.jsonl`,
whether the session waits at a gate (`gateAt`, or a pending question), and the
board's root view id, which new nodes and edges go in, its direction (`LR`, `RL`,
`TB` or `BT`, `board.viewDir`), which the toolbar's 排版方向 select shows and sets
as one `set` op on that view, and the board look's
`CATEGORIES` (`lib/board-look.js:14`, `const CATEGORIES = Object.freeze({`) as `[{ id, name }]`, the add-node tool's choice of category.
`check` also lists six geometry codes (`node-overlap`, `outside-frame`, `edge-through-node`, `label-overlap`,
`text-overflow`, `outside-bounds`) at `level: 'warn'`, and `ok` stays true with them (`lib/board.js:179`, `leave it true.`).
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

A held gate is answered from four places, and they share one rule: the answer is held for
five seconds with a 復原 before it posts, then `POST /answer`
(`station-ui/src/lib/answer.js:6`, `export const HOLD_MS = 5000;`). The 等你 cards on the home page, the sidebar, the page's `openGate`
and ⌘K all open the same drawer
(`station-ui/src/App.tsx:3`, `// 等你的卡片、側邊列、頁裡的 openGate 與 ⌘K 都開同一個閘門抽屜`), and `App` sends from it with `submit`
(`station-ui/src/App.tsx:132`, `const submit = (answers: Record<string, string>, short: string) => {`), which keeps the card off the list while the hold runs.

The old bell panel, with its `gfree` free-text box, its mic button and `fkListen`, its `fk:shut`, `station.fkBox` and
`.fkg`, `.fkx` and `.fkr` grips and its sizes in `station.css`, is gone, and `GateDrawer` has none of them.
`GateDrawer` (`station-ui/src/components/GateDrawer.tsx:35`, `export function GateDrawer({ gate, open, onOpenChange, onSubmit }: Props) {`)
is a right-hand sheet on a desktop and a bottom drawer under 768px
(`station-ui/src/components/GateDrawer.tsx:15`, `const NARROW = '(max-width: 767px)';`). It lists every option with its
description and a number key; the first option is already picked, `1`–`9` pick and Ctrl or ⌘ with Enter sends
(`station-ui/src/components/GateDrawer.tsx:62`, `if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {`). The send button's text is the answer it will send or the reason it cannot:
a multi-select question is not answered there but on the full report page
(`station-ui/src/components/GateDrawer.tsx:52`, `? '這題可複選，請到完整報告頁回答'`), and 看完整報告 links to `/f/<id>/gate`
(`station-ui/src/components/GateDrawer.tsx:90`, `href={'/f/' + encodeURIComponent(gate.id) + '/gate'`). 稍後再答 closes it unanswered.
The toast after a send, `HeldToast`, says what was sent and to whom and carries 復原
(`station-ui/src/components/GateDrawer.tsx:188`, `export function HeldToast({ short, task, seconds, onUndo, onDismiss }: Held) {`).

The gate page keeps the free-text answer and the mic. Its rail's `useMic`
(`station-ui/src/components/GatePage.tsx:222`, `function useMic(free: string, setFree: Dispatch<SetStateAction<string>>) {`) fills the answer box with what it hears
and sends nothing until 送出 is pressed; `answersOf` sends the picked option, or the typed words, or both
(`station-ui/src/components/GatePage.tsx:38`, `export function answersOf(qs: Question[], picks: Picks, free: string): Record<string, string> | null {`), and
a board mark rides along as a `標記：` line (`station-ui/src/components/GatePage.tsx:27`, `export function markLine(text: string, marks: BoardChange[]): string {`).
`held`, in the old page's sense, is now whether the session has a question to answer: with none, the rail says the gate is answered in Claude
Desktop or that the session is not at a gate, and only the second case makes the board read-only
(`station-ui/src/components/GatePage.tsx:496`, `function NoAnswer({ waiting, id }: { waiting: boolean; id: string }) {`). The page is a left column, `gp-work`, of head, board and report, with the
answer rail beside it (`station-ui/src/components/GatePage.tsx:418`, `<div className="gp-grid">`), and the old `.gt-frame`, `.gt-grid` and `gt-one` classes are gone.

On `/m` the four tabs are 首頁, 等你, 遠端 and 完成
(`station-ui/src/components/Mobile.tsx:82`, `{ key: 'home', label: '首頁', href: '#/', Icon: House }, { key: 'ask', label: '等你', href: '#/ask', Icon: CirclePause },`), at `#/`, `#/ask`, `#/rc` and `#/done`
(`station-ui/src/components/Mobile.tsx:80`, `export const tabOf = (hash: string): Tab =>`), in a bottom bar with the 等你 count on its tab
(`station-ui/src/components/Mobile.tsx:567`, `<nav data-block="m-tabbar" className="m-tabs" aria-label="分頁">`). 首頁 holds, in order, the held gates, the pairing card when the phone is not paired, the
總覽 of the selected session, a composer, and the list of open sessions; `App` answers `/m` with `Mobile` and no `Shell`
(`station-ui/src/App.tsx:194`, `if (location.pathname === '/m') return <Mobile`).
A held gate is a card with the question, its options and what is left of the time the phone may answer
(`station-ui/src/components/Mobile.tsx:99`, `function GateCard({ g, now, sent, onOpen, onUndo }`); its button `open-gate`
(`data-action="open-gate"`, `station-ui/src/components/Mobile.tsx:135`, `data-action="open-gate"`) opens the answer sheet `m-gate-sheet`
(`station-ui/src/components/Mobile.tsx:162`, `<DrawerContent data-block="m-gate-sheet" className="m-sheet max-h-[92dvh]">`), which lists every option with its description, a box to write the answer yourself
under each question, a close button and 送出. The old `m-ask-sheet` and `m-undo` toast are gone: 送出 posts through the same five-second hold,
and the card turns into a 已送出 card carrying the countdown and 復原
(`station-ui/src/components/Mobile.tsx:106`, `const said = held ? secs + ' 秒內可以復原'`). A gate the hook has handed back to the terminal
is told as 交回終端 and its button is disabled
(`station-ui/src/components/Mobile.tsx:133`, `hook 已把這題交回終端，要在電腦上答。`). `answersOf` joins a multi-select answer with `, `
(`station-ui/src/components/Mobile.tsx:68`, `export function answersOf(qs: MQuestion[], picks: Record<number, string[]>, own: Record<number, string>) {`).
Gates are read from `GET /station/mobile.json` every five seconds
(`station-ui/src/components/Mobile.tsx:452`, `const list = usePoll<MobileModel>('/station/mobile.json', 5000);`), the selected session from `GET /station/phone.json` every two.

The 總覽 is the session's overview, `Overview`
(`station-ui/src/components/Mobile.tsx:347`, `function Overview({ list, row, gate, phone, extra, all, now, sent }`), its cells in the order
`lib/overview-fields.json` lists them, the same list the Pane uses
(`station-ui/src/components/Mobile.tsx:274`, `export const FIELDS: readonly string[] = overviewFields.fields;`): the gate, files two running sessions claim,
the away note, the task and its next step, the context, 5h and 7d meters, the background counts and notes, the spend, and the version.
The old per-session screen with its six pane tabs and its read-only unregistered-session screen, the machine and account filter chips,
the machine sheet and the 新增電腦 button, and the swipe between panes are not in v2's `/m`; a phone pairs through 配對這支手機
(`station-ui/src/components/Mobile.tsx:406`, `function Pair({ auto, onSpent, onPaired }`), which posts `/station/remote/pair`, and it
sends the next line to a session with the composer through `POST /phone/say`
(`station-ui/src/components/Mobile.tsx:497`, `const got = await postForm('/phone/say',`), after 接上這個 session posts `/phone/attach`
(`station-ui/src/components/Mobile.tsx:504`, `const got = await postForm('/phone/attach',`). Unpairing stays on the desktop's 手機遠端 card, since `/station/remote/revoke` is this machine's only.
The 遠端 tab lists the sessions with Remote Control on, attached and ended
(`station-ui/src/components/Mobile.tsx:242`, `function RcList({ poll }: { poll: Poll<MobileModel> }) {`), and 完成 lists what finished in the last 48 hours
(`station-ui/src/components/Mobile.tsx:262`, `48 小時內完成的`).

### Filtering, and the two views

Everything on the page is built in the browser from `window.STATION`, which is
what lets one filter narrow the charts and the table together: server-side
markup cannot redraw a chart when a facet is clicked.

`station.hide` is not one of the filters below, and does not sit beside
them on this page. Every filter from here down narrows what the browser
draws from data that already arrived: clearing a facet or the search box
brings a row straight back, because it was in `window.STATION` all along.
`station.hide` instead runs once, before that, in `flatten()`
(`lib/station.js:971`, `function flatten(model) {`), which `serialize()`
calls to build `sessions` before any of it reaches the browser (see What
each row holds, above). There is no view state that could bring a hidden
project's rows back, because the browser never received them; the only way
is to change the profile and reload.

The facets are on 清單, above its table — state and stage with a count on each
button, registry with one button per root — and
the search box in the top bar matches task, project, session id, registry
label, model, state, next, the files touched and its notes — AND-ed.

The same box also opens a grouped-results popover about 200 ms after typing
stops: `qGroups` buckets what
matches into Sessions, 專案 and 文件, up to five rows each with a 看全部 link
when there are more, and `qDraw` draws it with each
match highlighted. `/` focuses the box from anywhere on the page, the arrow keys
move the selection, Enter opens what is picked and Esc closes the popover.
文件 in this popover matches only the paths and buckets the page's own data
carries. The page bodies are searched on 文件 itself — see
[Search and the served files](#search-and-the-served-files).

On 清單, selecting a registry recomputes the page below the facets: `goneNote`'s card
replaces the list when the registry is gone, and `registryNote`'s card sits
above the list otherwise; it does not merely hide rows.

A gone registry keeps its facet button, labelled `— gone`, rather than
dropping off the row, so selecting one never returns a blank pane with nothing
on the page saying why:
`goneNote` prints a
card reading `gone — no sessions/ here any more` in its place, alongside the
`--forget` that would drop it for good.

A registry that is not gone gets its own card once it is the one selected on
清單, and every project page carries the same card for its own registry no
matter what is selected there: `registryNote` prints its
own unreadable-session count, its `map.md` date — or `不存在` when there is
none — and its build directories with each one's file count, or says there
are none. The old page carried all three on a per-registry meta line; the
redesign dropped that line, and this card is where its contents live now. The
footer's own unreadable count stays the total across every registry and is
hidden only on 清單 once a registry there is selected: one that is not gone
carries the same count on its own card, and a gone
one has no session files left to count
(`lib/station.js:850`, `gone: true, unreadable: 0`); everywhere
else — a project page included, whose own card shows only its registry's
count — the footer keeps the total, so a corrupt entry is never a click away
from being found.

`navLabels` moved into the old page's station.js as `labels`, unchanged: each
root gets the shortest tail of its path segments no other root shares, and the
full root stays in `title=`. Two roots that split into the same segments run
out of length before they separate, and share a label — a mixed separator
style does that.

A bare trailing separator, and a difference in case, are no longer that case.
`labels` folds those into one card before it computes a tail, because they
are one directory spelled two ways. A nested root separates on its own and
always did.

`#/` and `#/live` both draw **進行中** now: the old page's `VIEWS.now`
hands both routes to `FK_LIVE`, described
below. There is no `OLD.*` fallback, no old 現在 dashboard and no TODO panel
on it any more; the spend cards (`dashByProj`, `dashTokens7`, `dashModels`)
sit under the chart on 花費 (`daysPage`).

The header shows the page title in `#side` (`pageTitle`, an `h1.ptitle`) in
place of the old crumbs, and serve's state as an icon (`serveIconHtml`) whose
tooltip says 連線中 or 已停.

Since the 2026-10-01 layout (`docs/99-archive/2026-10-01-station-layout-design.md`)
each page opens with the film's header lockup: a title, a rule, then one mono
line of where things stand. One session opens with
`data-block="session-head"` and its tabs are `data-block="session-tabs"`.

進行中 (`#/` and `#/live`) is `FK_LIVE.page`,
all inside `data-block="live-page"`: a `data-block="live-head"` carrying the
進行中 | 全部 switch with a count on each, then three cards plus a fourth, 未登記, each its own
`data-block` — `live-wait`, 等你回答, every session with `gateAt` set that is
not `down`; `live-run`, 正在跑, the `live` ones; `live-stop`, 可能停了, the
`stale` ones.
The fourth, `live-unreg`, 未登記, lists each running session no registry
lists, plus an ended registered session whose process still has Remote Control
open; it is not drawn when that list is empty, its rows are not links, each
shows the Desktop/CLI entrypoint chip, the name or the last folder of cwd, the
cwd, idle or busy, and an age, newest first by `unreg(S)`. A row whose session
has Remote Control attached (`bridge`) carries the mark `data-block="live-rc"`.
Once rows carry an account, every row in the four cards shows it, `data-block="live-account-badge"`: the name `station.accounts` gives the uuid's first eight characters, else those eight in mono, a long name cut in the middle, and `帳號不明` in the stale colour for one whose account could not be read. With two accounts or more open, `live-head` also holds `data-block="live-account-filter"`, a 帳號 seg — 全部, then each account with its count, a named account with nothing open disabled — that narrows the four cards; 未登記 keeps its header with a 0 and one line when the pick empties it, and a picked account whose sessions have all gone says so with 看全部帳號 (`filterHtml`).
A session sits in one card only, the first that takes it. A row in the first
three cards is one link
to the session — the glyph, the project over the task, the route as n/len,
cost (main + agents) and the last move as an age — with a peek on hover or
focus; two or more unnamed sessions in one card fold into one row. An empty
card says so in its head.

The left nav (`navHtml`, `data-block="nav"`) no longer groups its links into
three loose headings; `NAV_TREE` defines six ordered
entries instead, one level with no folds. 現在 is a single link, `#/`.
Sessions links to `#/sessions` and carries four kids: 進行中 `#/live`, 最近 `#/sessions`, 全部清單
`#/list` and 比較 `#/cmp`. 花費 links to `#/days` and carries two kids: 近 30 天
`#/days` and 依專案 `#/projects`. 文件 is a single link, `#/docs`. 週報 is a single link, `#/weekly`. 設定 is pinned under them and has one
kid, 精靈 `#/settings`. Every entry is a plain link, and `navHtml` draws them
through `navLinksHtml`. A page's kids are its filters: they
appear as a subtabs strip under the page itself
(`subtabsHtml`) — the
same list drives both the nav and the strip, so they can never list
different pages. Only 現在 carries a badge: `navCounts` returns just
`{ waiting }`, the number of live sessions waiting on you.

Four keys in `localStorage` carry the reader's own state across visits, all
read with `stored`'s try/catch so a `file:` page or private mode with no
`localStorage` just has no preference. `station.theme`
holds the three-state 跟隨系統/淺色/深色 button in the masthead's
`div.appear` (`id="appear"`, drawn by `drawTheme`); a click cycles it and
writes the new value, and the
stored value is read and set as `data-theme` on `<html>` before the page's
first paint, so a reader on 深色 never sees a flash of light first.
`station.dash` is no longer written: the home page lost its edit mode, and a
value an older station stored is never read. The other two, `station.lang` and
`station.fkBox`, are described further down: the page's language, and the size the
header bell's panel is stored at. The promo film's look is the only look:
the old page's index.html opens `<html data-style="keel">` and nothing takes
it off, every keel rule sits under `:root[data-style=keel]` at the end of
`assets/station/station.css` over the base rules above it, the masthead
carries the film's glyph, and a live row fills that glyph stage by stage.
Its current segment breathes only while that stage is worked on: `keelProgress`
adds `live` when the session runs, no question is out (`gateAt`) and the row's
`busy` is true — an `inflight` mark on the current stage under 20 minutes old,
which `gather()` in `lib/station.js` computes. Otherwise the segment stands still.

花費, `#/days`, is one frame over four tabs (`daysPage`): 總覽, 7d 額度 (`#/days/quota7`), 5h 額度
(`#/days/quota5h`) and 明細 (`#/days/detail`). The frame's top row is the
tabs, with 近 30 天｜依專案 at its right end (above them on a phone); its
second row is the range title and the range seg the four tabs share. Every
draw renders all four panels and hides the three not chosen, and a hash
change from one 花費 hash to another keeps the scroll, so moving between tabs
does not move the page; a day in the hash, `#/d/<day>`, opens 明細. 總覽 is
the range's spend as one figure with no `(x%)`, its sub-line each account's
part and the sessions no account was found for (未知), the daily spend
stacked by account (`ovBarsSvg`), and 最貴的 5 個 task: the task segments
that spent most in the range, each row a link to 7d 額度 that picks its
account and selects it (`?acc=<account>&task=<segment>`). 7d 額度 and 5h 額度
draw one account at a time — one 帳號 seg serves both — as a step line over
0–100%, faded where no reading fell for 30 minutes, above one bar per task
segment on the same time axis, coloured by stage, hatched while a question
waited, overlapping bars stacked in lanes (`quotaSvg`). Clicking a bar
lights its span of the line and says how far the line rose there and how
much of that rise its spend earns, each piece of the span split by what the
tasks running in it spent (`FK_QSHARE.shareOf`,
`assets/station/quota-share.js`); a second click, or the blank, clears it.
The data is `STATION.quota.accounts` — per account its key, the 7d reset's
weekday and HH:MM, its 7d steps, its 5h windows, its forecast and the span
the price of a point comes from (`quotaOf`, `lib/quota.js`), and `pp7` and `pp5`, its dollars per 1% of the week and of its newest 5h
window that climbed 10 points, from its own sessions' `bins` (`accountQuota`,
`lib/station.js`; `perPoint` and `span5`, `assets/station/quota-share.js`) — the
7d tab's 每 1% 額度 reads `pp7` rather than working it out again — and on each
session its `account`, task `segments` and five-minute spend `bins`. Every
row `hooks/pane.ts` appends to `.fankeel/build/limits/<session>.jsonl`
carries `account` when one reads: `CLAUDE_CODE_ACCOUNT_UUID` when set
(`accountsFor`, `hooks/pane.ts`), else the
`oauthAccount.accountUuid` of the session's `.claude.json` sign-in. A row also
carries `login`, that sign-in, only when it differs from `account`. A reading
with no account is grouped by its 7d reset, and where the two disagree the
reset wins.

Under 總覽's chart and 最貴的 5 個 task sits `token-vs-usd`, 按 token 數 vs 按 USD (`tvuHtml`): the same usage as two 100% bars a row, tokens above and USD below, for the main session, its agents (a workflow's agents counted with them) and the total, each kind in its `--t-*` colour and joined to itself across the two bars. It is read from the sessions' `days` rows inside the range — the rows 總覽's total reads, and only the picked account's when one is picked — so its total is the header's figure (`tokenUsd`, whose `total` adds the USD of a kept row with no split by kind, said under the bars), not `/station/spend`'s report, which picks sessions by their first line. The key gives each kind's unit price as a multiple of cache read, from the newest Opus row of the data file's `prices`, and its token share → USD share; the headline names the kind that cost the most, the two cache writes as one. Each day column of 總覽's chart takes focus and, on hover or focus, a tooltip of every account's figure and share that day and the total, or 這天沒有花費; ← and → walk the days and Esc closes it. On a served page each account but 未知 has a rename button: Enter or leaving the field saves, Esc cancels, an empty name goes back to the default, and the status line under the split offers 復原. The names are one profile key, `station.accounts` (`'<weekday> HH:MM=<name>;…'`, the account's `resetKey`), posted to `POST /profile` with `scope=machine`. The spend page shows a small `重置 · uuid` line under each account name. `data-action="rename-account"` saves the name under the reset key, plus the uuid8 key of each uuid that belongs to that account alone; a uuid two accounts share gets no key. The 花費 name lookup reads the reset key only (`customName`, `saveName`, `ownUid8s`). The page reads them from `STATION.profiles.machine`, and they replace the account's label in the split, the tooltip and both 帳號 segs.

The 30-day histogram that used to open the page is 明細 now,
`#/days/detail` — one bar per local day, today at the
right — whose height switches between tokens, dollars and time and whose
segments switch between model, project, stage, main session against agent,
the plugin `version` that ran the session, the agent type — the main session
and each agent type beside it — the five cost components the cost tab
already splits — input, output, cache read and the two cache-write rates, 1h
and 5m, kept apart — and the task each request ran under (依 task). Four of
those eight are disabled under time and say why:
a span records only a stage and who was running, so it carries no model, no
agent type, no task and no tokens to split into components. `version` is not one of them — it belongs
to the session rather than to the row, so it applies to a span as much as to a
day. 依 model splits by version — `modelKey`, `Opus 5.5` beside `Opus 5` —
each family one hue from `--m-<family>`, the newest version that colour and
each older one lighter; `family()` still colours everything else. Six
cards sit under it. The first two are a lead: 全機花費 and session count. Each has a 前一段 comparison.
Those two follow the range but not the search box; tokens, active time
and waiting ratio follow both (`homeRows`).
On a written copy, or while the range spend loads or has failed, the two
become one `—` cell and only five cards show.
Tokens, active time and waiting ratio follow, also compared with the
previous range. The sixth does not compare windows at all: it
names the option-one gate wording most often swapped for another answer,
`最常被換掉`, with how many times out of how many it was asked beneath it
(`lib/station.js:1005`, `function gateSummary(model, hidden) {`).
An option offered as `verify (Recommended)` or `land（建議）` is counted as
the bare `verify` or `land`: `bareLabel` strips that suffix from option one
and from the answer before either is compared, so one option is one entry
however it was dressed. Unlike the other
five, which all follow the range, it does not move with the range or the search box: it is
counted once, across every shown session's gate answers
(`lib/station.js:1188`, `gates: gateSummary(model, hidden),`), not from the
filtered set that tokens, active time and waiting ratio sum. It walks the model rather than
`flatten()`'s output, so it takes the hidden set as an argument and skips
those sessions itself
(`lib/station.js:954`, `if (hidden.has(pkeyOf(r, s))) continue;`).
While a session's transcript is still there, its source is `lib/detail.js`'s
own replay; once the transcript is gone, `gateSummary()` falls back to the
entry's own `gates` (see [registry.md](registry.md)), so this denominator no
longer shrinks quietly as transcripts age. A day in the hash, `#/d/<day>`,
only marks that day on the chart now — there is no day panel any more. A
project, `#/p/<pkey>` with the key URI-encoded, is `FK_PROJECT`: a head (back to 專案, the name, the
running session), six KPI tiles for the last 30 days, a four-week trend of
cost and landings, one card a stage with its median 做事 and 等你, the TODO
tabs and the recent landings. Without that module the old page plots its
sessions as points over the same 30 days, lists them, and carries the
per-route stage ledger. A delta whose previous window holds nothing prints
`前期無資料` rather than a percentage against zero, because this repository's
usage records begin on 2026-09-04 and its burn records on 08-28; the waiting
ratio moves in percentage points, and a rise in it is the bad direction.
每一段各自可 hover，出現跟著滑鼠的資訊卡（`segTip`：日期、那一段的 key 與數值、占當天比例、當天各段與合計），同 key 的段一起亮、其他淡出，那天有一條參考線；圖例 hover 高亮整條序列，點一下固定、再點取消。

The stage ledger is grouped by route, because a seven-stage session and a
three-stage one averaged together describe neither: `spike`, `bounded` and
`architectural` each get a table under the class's name, a hand-written route
gets one under its own stages, and no average crosses two tables. Each stage
row is a per-session average over the sessions that reached that stage. A
session that stepped back — the backward step the detail panel's 階段順序
counts — is counted in its group but kept out of its averages, on a `有倒退`
row of its own, and every group's heading says how many such sessions it has
and how many backward steps between them.

**全部**, `#/sessions`, is `FK_SESSIONS`: a now-strip linking to 進行中, four period
tiles (今天 / 近 7 天 / 近 30 天 / 全部) that are also the date filter, then one
card with filters in its head and ten rows a page, sorted on last move, cost
or elapsed, with the pager and the compare tray in its foot. `recentRows` — a
session with spend inside the window, or one still `live` — draws the old
最近 sessions list, under `data-block="sessions-head"`, only when that module is
missing.

**專案**, `#/projects`, is `FK_PROJECTS`:
one head with 總覽 | 分析 and a 7 / 30 / 90 day period control (30 by
default) that drives every figure on both tabs. 總覽 is one row a project,
grouped 需要注意 and 其他; 分析 is five angles, at
`#/projects/analysis/<angle>`.

**文件**, `#/docs`, is `FK_DOCS`. A head card holds the 找文件 box (see [Search and the served files](#search-and-the-served-files)). Under it, `docs-health` is a matrix with one row per project — its name opens the project dialog, with the number of markdown files and the newest one's date beside it — and six columns: drift (a page older than the code it cites), landed (a plan whose work has landed), index (an index row that is dead or missing), diagram (a diagram that leaves out part of its directory), broken (every `scripts/docs-check.js` finding) and unfiled (pages no declared bucket holds; grey, and `—` where the project declares no tree). A zero is a tick; a number is a button, `data-cell="<pkey> <kind>"`, that fills the `docs-findings` card beside the matrix with what that kind means and how to fix it, one row per item (at most 50: path, line, tag, note), and the command that lists them all. The figures come once per visit from `GET /station/docs-health`, which `scripts/docs-health.js` answers by running `scripts/docs-audit.js`'s `sweep` and `scripts/docs-check.js`'s `scan` over every project `lib/docsearch.js`'s `searchDirs` names, keeping the answer ten minutes; 重新檢查 asks again with `?fresh=1`. A row of the findings card opens the `docs-reader` dialog: one page from `GET /station/doc?pkey=<pkey>&path=<rel>`, rendered from its markdown with the frontmatter's `status` and `last_verified` as chips and the cited line marked, ← and → walking the cell's items. The `docs-project` dialog draws what `parseMapCard` (`lib/station.js`) read off the project's `.fankeel/map.md` — the split by status, `planned, not built` and the filing table — from `projects[].docs`. Both dialogs hang off `document.body`, outside `#page`, so the 3 s redraw leaves them open. The matrix draws no relation graph. The file `/fankeel` writes has no server to ask, so there the page says to open it from `serve`.

**週報**, `#/weekly`, is `FK_WEEKLY` (design `docs/99-archive/2026-10-27-weekly-skill-design.md`, 監控站整合). The station writes no report — it has no model — so the page holds two blocks. `weekly-copy` shows the `/fankeel-weekly` command with a button that copies it (selecting it instead where the browser gives no clipboard) and says where the next range starts: the day after the newest archived report's end date, or last Friday when there is none. `weekly-list` is the archive, read once a visit from `GET /station/weekly` (below): one row per report, newest end date first, with its range and day count, done and ongoing counts and the projects it covers; a row opens `station/weekly/<until>.html` in the same tab, which the server answers with the bar that leads back here. A written station cannot read the archive, so unserved the list says it needs serve.

A ```mermaid fence in a doc, or in a gate report's rest, is drawn as a diagram by `FK_DIAGRAM` rather than shown as code: it can be dragged and zoomed, a 圖/原始碼 toggle flips it to its source, and a diagram that does not parse falls back to that source with the error line. On the gate page a click on a node marks it, and the marked nodes are written as a `標記：` line into the 或寫自己的答案 box (`markLine` in `station-ui/src/components/GatePage.tsx:27`, `export function markLine(text: string, marks: BoardChange[]): string {`), which the existing answer post sends.

A fence inside a generated region of a doc — 以 flow 開頭的註解（後接名稱）開啟、以 /flow 註解關閉, its source written by `node scripts/flows.js gen <page>` from `lib/flows.js` — is drawn the same way; `scripts/docs-audit.js` names a region whose source no longer matches what `lib/flows.js` draws, and leaves a `flow:hand` region, a diagram somebody drew, alone.

`GET /station/doc` answers `text/markdown`, and `404` for a `pkey` no project has or a `path` that is not posix, holds `..`, does not end `.md`, is not tracked in that project (`lib/tracked.js` `trackedFiles`) or is over 512 KB.

**清單** is the sortable table and a detail pane. Clicking a row fills the pane
rather than expanding the row, so two sessions can be compared without
scrolling. Sorting is by task, stage, context, cost, state, started or last
action, clicking twice to reverse — `started` keeps a column and header of its
own so it stays reachable as a sort key, the same reason the page this
replaces sorted by it. `gather` still returns sessions ordered by
`updated` descending, so the page's first sort is the one it arrived in.

**比較**, `#/cmp`, is now the 全部 list with its compare tray open:
ticking two or three rows there opens a compare dialog of the fields
`lib/compare.js` returns, so the page is never empty. Tick two sessions on 清單 or a project page — only a
session with a detail can be ticked, and a third tick drops the first — and
比較 in the left bar opens them one above the other: two context lines on one y
axis and one x
length, x being the time since each one's first request, each still a single
line; under them their peak context, request count, dispatch dollars and
backward steps side by side, each from the same field that session's own panel
prints it from; and both stage sequences. It is the before-and-after view for a
change to a skill.

Three things differ between the served page and the file. A stale row's clear
control is the first: `window.STATION.serve` is true only when a server
produced the data, and then the pane shows a form posting to `/clear` with
that run's nonce. A file on disk has neither, so it prints the `task.js
clear` command to copy.

The second is that the served page keeps itself current. Every three seconds
it loads `station/station-data.js` again — the list, rebuilt by the server on
every request — and, while the session whose detail is on screen (the session
page, or the row selected on 清單) is `live`, that session's
`station/detail/<id>.js` in the same tick, not after the list has landed. A
session that is no longer live has its detail re-read no more, because nothing
under it can move; a hidden tab re-reads nothing, unless a tune request is open, and re-reads at
once when it is shown again (`visibilitychange`). Each re-read is a script tag, as on the first load, with a `?t=` the
server ignores added so nothing in between answers from a cache. A redraw on
the same view replaces only the top-level blocks whose markup changed since
the last draw (`changedParts`), so an unchanged section keeps its DOM, its
scroll and its focus; a view that changed shape is drawn whole. A redraw
keeps which sections were open, the agents, prompts and phases opened on
派工 and its state filter, the replay's hidden kinds, where the page and the
list were scrolled, and which control had focus; a reader
typing into a field on the page holds it back until the next re-read. Figures
that move between re-reads — how long a stage has run — tick once a second,
and the footer says when the last re-read landed, on every view. The file
`/fankeel` writes does none of this: `window.STATION.serve` is false in it, it
has no server to ask, and it shows the moment it was written.

The third is that the served page watches for its own server dying, which is all the health poll is for: the re-read above keeps the data current, and this asks nothing but whether the process is still there. Every
five seconds it fetches `station/health`; when nothing has answered for
fifteen, a full-width bar appears under the masthead and the page below it
drops to `opacity: .72` with `saturate(.3)` — dimmed and desaturated, but
every row still readable and every link still clickable, because nothing is
removed and the data is already in the browser.

The bar carries four things, in this order: a heading, `serve 沒有回應`,
with a grey `down` dot rather than the green one a live session
breathes; the sentence saying every number and state below is frozen, at
what moment, and that it retries every five seconds; the command that
brings the server back, `node scripts/station.js serve --open`, as text to select
rather than a control, because nothing on this page can start a process;
and a 重試 button that polls again now. It disappears by itself the moment
a fetch succeeds. Two other places say the same thing, so that a reader who
never looks at the top of the page cannot miss it: the masthead grows a
`serve 已停` pill, and 花費's hero eyebrow prints `凍結於 hh:mm`.
The frozen moment all of them name is the page's own `generatedAt`, not the
server's start time — what a reader needs is when the data was written, not
when the process began — and it is read once, so the bar's absolute time
and the eyebrow's cannot disagree.

這條橫幅的四段是站上每一句錯誤文案的規則：先說出了什麼事，再說為什麼、
從什麼時候開始，接著給下一步，下一步若是指令就寫成可以選取的文字，
若是動作就做成一顆按鈕，最後這句話要在重試成功的那一刻自己消失。只說
「讀不到」或把 HTTP 狀態碼與英文原文直接印出來，都算沒寫完。適用範圍是
`float.js`、`session-talk.js`、`session-body.js`、`talk-acts.js`、
`detail-html.js`、`gate-tab.js`、`spend-range.js`、`settings-page.js`、
`list-page.js`、`remote-card.js`，以及 `mobile.js` 的 `refused()`。

What to say is a pure function above the `module.exports` guard, so it is
unit tested (`serveLost`).
The eyebrow is 花費's own: `days-page.js` prints `凍結於 {t}` from the view's
`frozenAt`, its `q.frozenAt` string, and nothing when that is null. The
fetch that feeds them, the bar they fill and the pill are the document half
below the guard. The eyebrow is rendered rather than patched, so it takes a
redraw — but only as the state flips, never on a poll that finds nothing
changed, because a redraw every five seconds would throw away a scroll
position and an opened row on a page whose numbers cannot move any more.

One stylesheet line is load-bearing for all of it
(`assets/station/station.css:87`, `[hidden]{display:none!important}`): the
bar and the pill are hidden with `el.hidden`, and every element here also
carries a class that sets `display`, which beats the browser's own
`[hidden]` rule. Without that line the bar would appear and never leave.

**The poll never arms on a file opened from disk.** `--open` writes a file
and opens it, and there is no server behind a `file:` URL, so a page that
polled there would show a death banner for a state that is simply normal —
the guard checks `w.location.protocol !== 'file:'` before scheduling
anything. Neither does the re-read, which also needs `window.STATION.serve`: data a server did not write is data no server will write again.

## When it is written, and where

`lib/station.js`'s `write` runs at four moments: the `/fankeel` prompt
(`hooks/inject.js`, which writes only when no station serves; when one serves,
it names the served url and no counts), every `task.js` verb that moves an entry — `start`,
`stage`, `task`, `route`, `guard`, `adopt`, `down` and `clear`, not `note` or
`next` — every session end (`hooks/leave.js`), and `node scripts/station.js`.
Each writes `~/.claude/fankeel/index.html`, the copy that is always newest,
and, when the caller is inside a registry, the same page at
`<registry>/.fankeel/index.html`, kept out of git — the mechanism is in
[registry.md](registry.md). That copy is refreshed by the sessions in its
registry; the footer on both says when it was generated.

A session under a hidden project produces no `station/detail/<id>.js`
either, on every one of those four writes. `write()` walks
`model.registries` directly for this loop rather than through `flatten()`,
so it carries its own check (`lib/station.js:1476`, `hidden.has(pkeyOf(r, s))`):
hiding a project after its sessions already had a detail file does not
delete that file, it just stops being rewritten — nothing in `write()`
removes a file it once wrote.

`node scripts/station.js --json` is the same model as one JSON document on
stdout, and it writes nothing — no page, no `roots.json`, no first-run walk.
It carries no session's detail either: it reads no transcript.
`registries[].sessions[]` is the rows, each carrying its `state`, so a session
that wants the stale ones filters on that rather than parsing the counts line.
It takes `--root` and `--scan` as the default form does, and refuses `serve`
and `--forget` with exit 2.

`serve` runs a loopback server that stays up until it is stopped —
`--idle <minutes>` brings back an idle exit — and renders afresh on
every request, takes a POST from the clear button on a `stale` row, answers
`409` for a `live` one and for a row touched in the last twelve hours unless
`force` is ticked — the age-and-liveness rule is
[collisions.md](collisions.md)'s — and `403` without the per-run nonce, on every POST but the
`/chartroom/` route's below and a paired phone's, which carries its device
cookie through the tailnet instead. It binds the fixed
port `28888` by default (inside 15001–32767, a range no platform hands out as
an ephemeral port), falling back to an ephemeral one only when `28888` is
already taken — and then keeps trying `28888` every thirty seconds; the first
time it binds, a second listener on the same handler takes it, `serve.json`
names `28888` from then on, and the ephemeral listener stays open so a tab on
the old url keeps working. `--port <n>` asks for a chosen port instead, and
a chosen port that is taken is an error rather than a fallback. It does not exit
on its own — `--idle <minutes>` is what asks for an idle exit at all, and
there is none unless it is given. `--detach` runs the server as a background
process and returns once it has started, so closing the terminal does not
take the station with it. The static copies carry the `task.js clear`
command on each `stale` row instead of the button.

Superseded for task diagrams by [the 10-20 board decision](../../03-decisions/2026-10-20-task-boards-as-svg.md):
a task's architecture, flow or dependency diagram is a `.board` in its build
directory, drawn by `GET /station/board/<sessionId>/<name>.svg` above. The
`/chartroom/<name>/` route below stays for the per-project
`.fankeel/architecture.board`.

Under `/chartroom/<name>/` the served station answers a registry root's
architecture board itself: `lib/board.js` `boardPage(file, name)` draws
`<root>/.fankeel/architecture.board` with the render code vendored under
`lib/chartroom/` — no Chartroom install and no profile key. `GET /` is a page
holding `<img src="board.svg">`, `GET /board.svg` is the drawing
(`image/svg+xml`, `content-security-policy: default-src 'none'`, so no script
in a label runs), a board that does not parse is `422` with Chartroom's
message, any other path `404`, and any write `405` — the page is read-only;
Chartroom's editor is not vendored. `<name>` is the root's folder name: none
registered is `404`, two is `409` naming both, a root with no board is `404`
naming where one belongs, and `/chartroom/<name>` without the trailing slash
is a `303` to it. The route answers before the nonce check, and only on
loopback: through the tailnet every `/chartroom/` path is `403`, as sent or
once its `..` is resolved. The project card's `架構白板：開啟` links there in a
new tab when the registry has a board and the page is served.

Rendering afresh does not mean reading everything afresh. A running `serve`
holds every session's detail in memory and answers from it while nothing under
it moved — an ended session held since after it ended without so much as a
stat, any other once `keyOf()` in `lib/detail.js`, the size and mtime of the
transcript and of every agent and run file, says what it said when the detail
was read — so a re-read of an unchanged session reads neither the transcript
nor the cache file, and computes nothing. A request spends at most a second
and a half on transcripts (`DETAIL_BUDGET_MS` in `lib/station.js`) and
answers past it from what is cached; the detail route serves an ended session
from the shared model and gathers only a live one, or one missing there,
for that request (see the detail route below). A `write()` —
`hooks/leave.js` at session end, `task.js` on every verb, and the `/fankeel`
prompt only when no station serves — spends the same budget and takes about
that long: 1954–2664ms measured on 2026-10-05, medians of 3.0–3.3s and a max
of 4107ms later (`docs/90-agent/reports/2026-10-05-inject-cold-start.md`).
That is why the `/fankeel` hook stopped writing while a station serves.

A second `serve` against the same config directory joins the first rather
than starting one: `<configDir>/fankeel/serve.json` holds the pid, port, url
and start time of the server already running, and a call that finds this
file reads it before binding anything of its own. The record is taken at its
word only after `health()` in `lib/serve.js`: `GET <url>station/health` on the
recorded port, half a second at most. An answer naming the record's pid is
joined, and so is a timeout while that pid is running — **busy**, a station
inside a synchronous `gather()` — whose record is left as it is. A refused
connection, any other status, a body that is not JSON, a pid that differs or
a pid that is not running all count as **dead** — a recycled pid or a port
some other program now holds fails the check where the old
`live.running(pid)` check passed it — and a dead record is deleted before this
call binds anything, so nothing later reads it as a station.

The doubt goes to the dead side here — except a timeout from a running pid, which is busy — the opposite of the
doubt-goes-to-the-loud-side rule an unreadable config directory gets, and the
difference is what the doubt is about. There it is another session's claim on
a file, and guessing wrong takes work away from someone. Here it is a port
this process is free to bind, and guessing wrong leaves the user with no
station at all.

A join hands its own leads over rather than dropping them. `serve.json` is
one record per config directory, so two workspaces sharing one `~/.claude`
share one station — the page is every registry on the machine whichever
directory started it — and what a second `serve` from the other workspace
would otherwise lose is its own `cwd`, `--root` and `--scan`. It writes them
into `roots.json` through `rememberRoots` before it returns, and `discover`
reads that file on every render, so the running server sees the second
registry on the next load. A fresh start does the same with its own leads.
`--detach` runs the same `health()` check before it spawns: a live or busy station is joined and
its url printed, and a dead record is deleted first so the poll that waits
for the child cannot read the old url as the new one.

`/clear-stale` clears every stale row in one registry at once, calling
`clearEntry` once per row so the checks are the same list rather than a
second copy of them. A clean run redirects to `/?cleared=N`, and the reloaded
page still carries that count; a
refusal answers `409` with which rows it refused and why, since a redirect
has nowhere to say it. It takes the same `force` tick and the same nonce as
the single-row button. `clearStaleControl`
renders the form when the page is served, and prints the copyable command when
it is not — a static file cannot post. The
redesigned 可能停了 card carries one per stale row: `modOpts`
passes `clear: clearControl`, and the live page's `row` draws it in a `lv-row-clear` beside the row's
`<a>`, not inside it; without `opts.clear` the row is the bare link.

`POST /todo` is the third write the served page can make, and one of two
outside the registry (`POST /profile`, below, is the other): one entry under `## Needs a decision` in the session's
project's `TODO.md`, or the registry root's when the project has none. It takes
`root`, `id`, `text` and `link` with the run's nonce, builds the line with the
page's own `todoEntry`, and checks it with `scripts/todo-check.js`'s own
`check()` before writing: the line goes into a copy of the file written beside
it — so the link resolves from the same directory against the same
`docs.json` — and a problem the copy has that the file did not is answered
`400` with that problem's kind and detail, the file untouched. So the cap, a
link that must resolve, and a link that must not point at a plan, decision,
report or archive are todo-check's rules and nobody else's. A clean line
answers `201` with the line written; a wrong nonce is `403`, a session not on
the page `404`, and, in TODO.md mode only (`addTodo`), a `TODO.md` with no `## Needs a decision` heading `409`; folder mode (below) answers `400` or `201`.

Where the project keeps entry files — its `.fankeel/docs.json` declares a
bucket with role `todo` and the folder exists — the same form writes one
instead: `lib/todo.js` makes a `decision` entry from the text (a leading
`〔word〕` becomes its label) and the link, and writes only that entry file; no `TODO.md` is generated in this mode. The
same before-and-after `check()` decides, and an entry that adds a problem has
its file removed again. A clean one answers `201` with the new
entry's id. The project page's TODO panel reads each project's `todos` row
off the data file: open entries in the index's order, and done ones newest
first where the project keeps entry files. Two sub-routes open the project
page on the panel: `#/p/<pkey>/todo` scrolls the panel into view, and
`#/p/<pkey>/todo/<id>` the open entry `<id>` in it — each open row carries
`id="todo-<id>"` — or the panel when that entry is not open. Each state group's heading in the panel carries `id="todo-state:<state>"`, so `#/p/<pkey>/todo/state%3A<state>` scrolls to that group. The scroll
happens once, after the first draw that has the panel, and not again on the
3-second redraw. The Pane's TODO buttons open these, building the pkey from
the engine's root; a pkey that differs from a session's only in the
direction of its slashes or the case of its letters is read as that
session's (`knownPkey`).
On the redesigned project page the TODO
panel is its tabs, below the stage cards; on the old page, still drawn when
that module is missing, it sits right under the project's head, above the chart. Shut, the
done list is one summary strip — how many, a bar for each of the newest three
days and the rest as 更早, a count per disposition — over the newest three;
展開全部（N） in the strip shows the rest below a cut, the strip stays on top
with 收起, and the choice holds across the 3-second redraw until the page
reloads. An open entry whose description carries the three markers 現在：, 缺什麼： and 不補會怎樣： (`gapOf`, `lib/todo.js`; the station row's `gap` field, `lib/station.js`) draws them as three `todo-gap` lines under its title; one without them draws the description as one line, as before.

Both routes call the same `clearEntry`, which writes `active: false` and
nothing else, so a session cleared by mistake can be adopted back with its
notes and its `next` intact.

## Search and the served files

Full-text search is 文件's 找文件 box (`#/docs`, in the head card above `docs-health`). Typing asks `GET /station/search?q=<text>` (`scripts/station.js`, `url.pathname === '/station/search'`) and paints the hits straight into the `#dq-pop` popover under the box, not into `#page`, so the box keeps its caret through the 3 s redraw; a hit opens its page in the reader. `lib/docsearch.js` answers it: `searchDirs(model)` takes every registry root that is not `gone` and every project under it that a session names, minus the projects `station.hide` removes (`hiddenPkeys`); `search(dirs, q)` reads each project's `.fankeel/docs.json` — or the preset `docs.detect` recognises when there is none — and opens only the markdown pages whose role is `reference` or `decision`. `plan`, `report`, `archive` and `fixture` pages are not searched: they record a moment, and a hit in one reads as current when it is not. A `reference` page in a bucket whose `audience` is `human` is labelled `guide`. The match is a case-insensitive substring of the page body with its frontmatter removed; pages sort by how often it occurs, and the answer carries the total `n` and the first 20, each with 60 characters either side of the first hit. The file `/fankeel` writes has no server to ask, so there the box is a note saying to open the page from `serve`.

`GET /station/talk/<id>?from=<n>` is the 對話 tab's one request
(`scripts/station.js`, the `/station/talk/` branch, matched by pattern because
the session id is in the path). It finds the session's transcript under the
config dir its registry entry recorded, this server's own when the entry has
none, and answers JSON: `{ total, from, counts: { compact, user, claude },
skipped, turns, spend }`, where `spend` is the read's spend marks object
(`lib/conversation.js` `spendOf`).
`total` is every turn of the conversation; `counts` and `skipped` (`meta`, `tool`, `notification`, `agent`, `local`, `synthetic`,
`sidechain`, `unparsed`) are the whole conversation's; `turns` is 100 of them
from index `from` (`pageOf` in `lib/conversation.js`; a `from` that is not a
whole number above 0 is 0). A turn is `{ kind, at, text }`, `kind` one of
`user`, `claude`, `interrupt`, `summary`, `compact` or `act`; a `compact` turn also
carries `trigger` and `preTokens`. An `act` turn (`turnsOf(entries, { acts: true })`,
`lib/talkacts.js`) is one run of tool calls between Claude's words, with no `text`:
`tools` — `{ id, name, brief, at }` each, `brief` the phone's one-line label
(`lib/phone.js` `stepOf`) — and `agents`, one per Agent call,
`{ id, description, agentType, model, background, state, agentId }`, `state`
`running`, `finished` or `failed`. A dispatch is tied to its transcript by the tool
result's `toolUseResult.agentId`, or by `toolUseId` in
`subagents/agent-<agentId>.meta.json` while it has no result; a linked dispatch that
`runningAgents` (`lib/usage.js`) no longer lists is `finished`.
`GET /station/talk/<id>/agents` answers `{ agents: [{ id, agentId, state }] }` for
the whole conversation — the tab asks it every 3 s while a row is `running`
(`watch`). `GET /station/talk/<id>/agent/<agentId>`
answers one sub-agent's own transcript (`agentView`): `{ id, agentType, description,
model, state, turns, report }`, its tool calls with their `brief`, each result cut at
2000 characters (`cut: true`), and `report`, the last thing it said, once finished;
no such file under the session's `subagents/` is a 404. The answer also carries `spend` (`spendOf` in `lib/conversation.js`): `{ head, total, sessionUsd, marks }`, one mark per compaction and per request that wrote the cache again after an hour away, each `{ kind, trigger, at, n, context, writeUsd, usd }`, a `compact` mark adding `pre` and `post` (`compactMetadata.preTokens` and `postTokens`, null when absent, `lib/conversation.js:193-195`) — `usd` is every request from it to the next mark, so `head` plus every `usd` is `total`, which is `sessionUsd`, the main transcript's own total; the tab prints both. A session with no transcript here is a 404. One whose
transcript is there and cannot be read is a 500, which the tab draws as
`讀不到對話` with a retry rather than as a transcript this machine no longer has.
The conversation last read is held in memory and parsed again only when
`keyOf` (`lib/detail.js`) says the transcript moved. None of it is written to
`station-data.js`, a detail script or any copy of the page: the full text stays
on this machine.

`GET /station/spend?from=<YYYY-MM-DD>&to=<YYYY-MM-DD>[&top=<n>]` is the 花費 page's range report (`scripts/station.js`, the `/station/spend` branch; `report` in `lib/spendrange.js`). It reads every transcript under this server's config dir — not only the registry's sessions — and picks the sessions by `lib/compare.js`'s rule, a session in the range its first line falls in with its agents, so `usd` is what `scripts/usage-compare.js` prints for the same range. It answers JSON: `range`, `prev` (the same number of days before it, with `sessions` and `usd`), `sessions`, `usd`, `kinds` and `tokens` (`main` and `agent`, each the five kinds with the two cache writes apart), `types` (the main session and each agent type, `fankeel:` and `fankeel-` dropped, largest first, with `count`, `usd`, `share`, `cost`), `byModel` (per model id, `lib/spendrange.js`'s `modelsInto`: `cost` and `tokens` by kind, `usd`, `share`), `top` (the `n` costliest sessions, 10 by default and at most 50, each with `id`, `project`, `first`, `usd`, `share`, `mainUsd`, `agentUsd`, `agents`, `turns`, `avgCtx`, `peak`) and `verified`. A range that does not parse is a 400. Each session's row is held in memory while `keyOf` (`lib/detail.js`) says its files have not moved, so only the first request reads every transcript. The data file also carries `prices`, `lib/prices.js`'s `perMillion`, which the component notes read their unit prices from. The page's own modules `spend-talk.js`, `spend-kinds.js`, `spend-range.js` and `spend-panel.js`, with the 手機遠端 card's `remote-card.js`, are served and written under `station/` beside `station.js`. The redesigned pages' modules (`tip`, the five pages, `session-dispatch`, `session-talk` and `gate-frame`, each a script and a stylesheet, and `talk-acts`, a script whose rules are in `session-talk.css`) are served and written the same way. So are 文件's and 設定's: `docs-page`, `settings-page`, `settings-steps` and `settings-detail`, each a script and a stylesheet. 清單's shared state — the selected row, the sort, the 比較 ticks and which `station/detail/<id>.js` scripts were asked for — is `FK_LIST` (`list-state.js`), a script with no stylesheet, loaded last before `station.js`.

`GET /station/weekly` is the 週報 page's list (`scripts/station.js`, the `/station/weekly` branch; `list` in `lib/weekly-store.js`): `{ reports }`, one row per `<until>.json` archived under `<configDir>/fankeel/weekly/` — `until`, `since`, `done`, `ongoing`, `projects`, `html` — newest end date first, and `[]` when nothing is archived. `GET /station/weekly/<YYYY-MM-DD>.html` answers that archived report with a `weekly-nav` bar (`navBar`, `injectNav`) put right after `<body>`: 「← 回週報列表」 to `/#/weekly`, and 「上一份／下一份」 to the neighbouring end dates, a disabled label where there is none. The bar exists only in the answer — the archived file, the one that is mailed, never carries it — and a report with a questions block (`data-block="questions"`) also gets the reply editor (`injectEditor`, `lib/weekly-reply.js`). The answer goes out under `cspFor(html)` (`lib/weekly-reply.js`), not the SVG routes' policy: the page's inline scripts run, allowed by hash, with `connect-src 'self'`, so `assets/weekly/report.js` (inlined by the render) and `assets/weekly/reply.js` (injected with the editor) run in it (`scripts/station.js`, the `/station/weekly/<until>.html` branch). `POST /station/weekly/<YYYY-MM-DD>/reply` takes the form fields `id` and `reply`, under the same nonce, or paired phone through the tailnet, as every other POST, and saves that reader's reply with `setReply` (`lib/weekly-reply.js`) into `<until>.json` and redraws the report's questions block; it answers `{ ok, id, repliedAt }`, or the error and code `setReply` returns (`scripts/station.js`, the `wkReply` branch). Any other name under `/station/weekly/` is a 404. The station writes no report; `/fankeel-weekly` does (`scripts/weekly.js render`).

The station has no 導覽 page. `#/tour`, the films it played (`reel`, `promo30` to `promo30v5`), their score and the recorder that wrote them to MP4 were removed on 2026-11-02, to be rebuilt later as TODO `tour-2`. The decisions behind the films stay in [promo30](../../03-decisions/2026-09-29-promo30.md); the first two designs are in `docs/99-archive/`.

`serve` answers two files from `assets/station/` by name — `SERVED` in
`scripts/station.js`: `vendor/jsqr.js`, the QR decoder the phone's scanner loads, and
`flows.json`, served as `application/json; charset=utf-8` (`TYPES` in
`scripts/station.js`). `scripts/flows.js` generates `flows.json`, and `EMITTED` in `lib/station.js` also
writes it under `station/`; until it exists, it holds the empty shape
`{"version":1,"route":"","stages":{}}`.
The old page's scripts and stylesheets went when station v2 took `/`. Any other name under the
station path is a 404, so nothing else in the plugin directory is reachable by url.

`GET /v2` is station v2's page (`docs/99-archive/2026-11-12-station-v2-design.md` §4):
`assets/station-v2/index.html`, which `npm --prefix station-ui run build` writes, with its two
relative references, `app.css` and `app.js`, pointed at `/station-v2/`. `/station-v2/index.html`,
`/station-v2/app.js` and `/station-v2/app.css` (`STATIC_V2` in `scripts/station.js`) are the three
files by name; any other name under `/station-v2/` is a 404, and a missing build is a 404 that says
to run the build. Through the tailnet `/v2` follows `/`'s rule: it is on `OPEN_GET`, and every
request but a paired phone's `?full=1` is sent to `/m`; the three files need a paired device.
v2's strings are zh-TW only for now: the top bar shows a fixed 繁中 label and `ui.lang` is not
read on `/v2` (the station-v2 plan defers the switch). `/` answers what `/v2` answers, `/m` is the
same page with `app.css` and `app.js` inlined, and `/f/<id>/<tab>` is a 303 to `/#/s/<id>/<tab>`,
the v2 session page on that tab.

The phone station has twelve routes of its own: five for the page, below, four for one session, in the next paragraph, and three for the other computers and the unregistered sessions, in the paragraph after that. `/m` is its page: station v2 with
`app.css` and `app.js` inlined, so a phone that has not paired can still load it,
and `App` draws `Mobile` on that path; `/m/manifest.webmanifest` (`manifest()`, served as
`application/manifest+json`) and `/m/icon.svg` (`icon()`) make it installable;
`/sw.js` is `SW` in `scripts/station.js`, served from the root with
`service-worker-allowed: /` so it can cache `/m`, its manifest and its icon; and
`/station/mobile.json` is the page's data, `mobileModel(model, now, host,
hidden, look, me, others, more)`: the held gates oldest first, the live tasks, and the stages finished
and tasks ended in the last 48 hours — a few kilobytes, read every 5 s while
the page is visible outside a conversation, never `station-data.js`; a
conversation (`#/s/<id>`) reads `/station/phone.json` every 2 s instead.
`mobile.json` also carries `device`, this phone as `remote.deviceFor` knows it (`name`, `paired`; null from this machine), and each row a `holdUntil`, when the Stop hook's `phone.hold` wait gives up, or null. It also carries `others`, a list of `{ name, url }` for the other online computers on the same tailnet whose station answered 200 or 401 to `GET /station/mobile.json` (found by `peers` and `probeStations` in `lib/tailscale.js`, cached 60 s in `scripts/station.js`, `[]` when remote is off); the /m 測站 sheet lists every one of them as a row of `machines` (below). Each row of `gates`, `tasks`, `stopped`, `done` carries `machine`, the name of the computer it is on, and the answer also carries `unregistered` (`unregisteredOf` as `lib/mobile.js` `unregOf` draws it: `id`, `cwd`, `entrypoint`, `name`, `status`, `bridge`, `started`, `machine`), `rc` (`live`: registry sessions still running with `bridge` and unregistered ones with it, from `rcLive`; `ended`: the ones `lib/rcseen.js` saw in the last 48 hours that no longer run, kept in rc-seen.json in the config dir, at most 40), and `machines` (this computer first, `me: true`, then each computer `lib/peers.js` `poller` knows, with `state` `on`, `off`, `wait` or `unpaired`, `seen`, `paired`, `refused` and `n`, its row count). The shell's `theme-color` is the page ground per theme (`#10151d` dark, `#f2f4f3` light) and the manifest's is `#10151d`. Every row of `gates`, `tasks`, `stopped`, `done`, `unregistered` and `rc` carries `accountId`, the uuid of the account it runs under or null, and the answer carries `accounts`, the names `station.accounts` gives by uuid prefix (`lib/profile.js` `accountLabels`) — this computer's names first, a paired computer's filling the rest. `rc-seen.json` keeps `accountId`, and `GET /station/unreg.json` looks for the transcript in every config dir the station reads, and `GET /station/phone.json` reads a registered session's transcript from its recorded config dir.
`host` is the first label of the tailnet name while the tailnet is on, `os.hostname()` otherwise. Through the
tailnet `/` answers 303 to `/m`, and `/m`, its manifest, its icon, `/sw.js`,
`station.css`, `mobile.css` and `mobile.js` need no paired phone, while
`/station/mobile.json` answers 401 without one (`remote.policy` in
`lib/remote.js`); from this machine `/` is still the desktop page.

`GET /station/phone.json?id=<session>` is one session's conversation screen:
`state` (`gate`, `holding`, `running`, `background`, `idle`), `attached`,
`waiting`, the last 50 `chat` lines, the held `gate`, the `diagrams` of the gate's report (`{ line, code }` for each mermaid fence, `[]` with no gate; `diagramsOf` in lib/mobile.js), the `background` items, `holdUntil`, `context` (`tokens` from lib/context.js's `inspect` of the transcript, `at` the profile's `compact.at`, `window` null: only the pane hears the engine's window) and `limits` (the newest `five`, `fiveResets`, `seven`, `sevenResets` in .fankeel/build/limits/<id>.jsonl, the resets in epoch ms), from `lib/mobile.js`'s `phoneModel` over `lib/phone.js`'s files, 404
for a session not on this station.

The held `gate` also carries `page`: the gate page route below for the design report's mockup — `lib/gatereport.js` takes `parts.mockup.path` from the report's `spec:` — when that path is an `.html` page under `.fankeel/build/`, and null otherwise (`mockupHref` in `lib/gatepage.js`, called from `phoneModel` in `lib/mobile.js`). The /m 關卡 pane links it when the links it already draws do not include it. Every url in a gate question, in an option's description and in a chat line that points at 127.0.0.1 or localhost with `.fankeel/build/` in its path is rewritten to the same route (`rewriteLinks`), so a page `scripts/tune.js` printed for this machine opens on a phone too; any other url is left as written.

`GET /station/page/<session>/<path>` serves the gate's mockup page and the files it loads, so a paired phone on the tailnet can open what `scripts/tune.js` serves on 127.0.0.1 only (`lib/gatepage.js`, docs/90-agent/todo/phone-html-2.md). `<session>` is a session id (`[0-9A-Za-z-]+`) and `<path>` the file's path from that session's project root, each segment percent-encoded (`pagePath`), so a relative link in the page resolves to the file it names on disk. The root is the one of the registry that holds the session, never taken from the request. Under `.fankeel/build/` the route serves html, css and the image and font types in `TYPES`; elsewhere in the project a `.css`, and none in a hidden directory or node_modules, a judgement's `.html` in a `judgements` directory, and a task record's `.md` directly in `task-<stamp>/` under the records bucket, as `text/plain`; a path with a backslash or a NUL, or one that leaves the root through `..` or a symlink, is out (`pageFile`). Anything refused is 404 `no such page for that session`. The answer carries `content-security-policy: script-src 'none'` (`CSP`), `x-content-type-options: nosniff` and `cache-control: no-store`: the page is view only, so it has no tune overlay and a mockup's own script never runs with a paired phone's cookie. `remote.policy` has no row for the route, so through the tailnet it is `device` — 401 without a paired phone's cookie — and from this machine it is answered as it is.

The phone acts on a session with `POST
/phone/attach`, `POST /phone/detach` and `POST /phone/say` (`root`, `id`, and
`text` for say): all three answer 404 for a root or id not on this station;
attach refuses a session that is not live (409); say refuses empty text or
text over `SAY_MAX` (4000) characters (400), an unattached session or a
second waiting message (409), and answers 201.
`POST /phone/upload?root=&id=&ext=` takes a photo as the raw request body
(`content-type: image/*`, at most 10 MB): it is saved under the session's phone
directory as `uploads/<ms>-<random>.<ext>` and answered 201 with that file's
absolute path. The composer takes up to four photos a message (`multiple`), each drawn on a canvas at a 1568 px long edge and sent as JPEG quality 0.85 (`shrink`), one request per photo with its progress as a ring on its thumbnail; the message goes out with one `[圖片] <path>` line per photo after the text, so the session can read them. A gate question's own photo button still puts its one path into that question's box. The 10 MB cap is per request. `ext` is png, jpeg (or jpg), webp or gif and the body's
first bytes must match it; 401 unpaired, 403 loopback without the nonce, 404 not
on this station, 413 too large (answered with `connection: close`), 415 not an
image, another type, or bytes that do not match the type.
`GET /phone/img?root=&id=&name=` answers a saved photo back to the page that sent it: `name` must be the saved file's own shape (`<ms>-<6 hex>.<png|jpeg|gif|webp>`), the directory is the session's `uploads/`, and anything else — another session, a path, an unknown name — is 404 `no such photo on this station`; a paired phone's cookie is needed through the tailnet (`remote.policy` default), none on this machine. The conversation draws each `[圖片] <path>` line of a phone message as a thumbnail from this route instead of the path.
`mobile.json`'s task rows carry the same `state`, `attached`, `background` and
`last`, `look` being `lib/phone.js`'s `snapshot`.

The other computers (docs/03-decisions/2026-10-29-mobile-sources.md). `POST /station/peers/pair` (form `dnsName`, `code`; nonce from this machine, a paired phone through the tailnet) redeems the code on that computer's 手機遠端 card at its own `POST /station/remote/pair`, with its Origin, as a device named `電腦 <this machine>`, and keeps the token in `<configDir>/fankeel/peers.json`: 201 `{ name }`, 404 for a name the tailnet does not list as a station, 409 with remote off, 403 or 502 when that computer refuses or cannot be reached. `lib/peers.js` `poller` then reads each paired computer's `GET /station/mobile.json?own=1` with that token at most every 5 s, never awaited by a request; `own=1` answers that machine's rows alone and starts no reading of its own, so two stations never nest. A computer that answers 401 is `off` and `refused`; one that does not answer 200 is `off` with the rows and `seen` of its last answer, written to `peers.json` at most once a minute; its gates are left out of `gates`, its rows carry `was: true` and `seen`, and its RC rows move to `rc.ended`. `GET /station/unreg.json?id=<session>` is an unregistered session's read-only screen: its transcript is found by session id in the config dir's `projects/` index (`lib/detail.js` `transcriptOf`), turned into chat lines by `lib/mobile.js` `unregModel`, with `state` `running`, `idle` or `ended` and `context`; 404 for a session neither running here nor in `rc-seen.json`. `GET` or `POST /station/peer/<name>/<path>` passes a paired phone's request on to computer `<name>` with this station's token for it (`lib/peers.js` `forward`), only for `GET /station/phone.json`, `GET /station/unreg.json`, `GET /phone/img` (`lib/peers.js:168` `FORWARD`), `POST /answer`, `/phone/attach`, `/phone/detach`, `/phone/say` and `/phone/upload`: 401 through the tailnet without a paired phone's cookie, 403 from this machine (which has no paired phone), 404 for any other path or an unpaired name, 413 over 11 MB, 502 when that computer refuses the token or does not answer.

`/station/station-data.js`, `/station/search` and an ended session's
`/station/detail/<id>.js` share one `gather()` for up to two seconds (`memoMs`
in `serve()`), dropped sooner when any registry's `.fankeel/sessions/`
directory moves — every entry write renames a file into it. An active
session's detail is gathered per request, since its transcript and agents move
without the registry moving. Across gathers the server holds each inactive
session's row while its entry file and transcript stat the same (`rowMemo`),
each build directory's file count for a minute (`buildMemo`), and
`lib/detail.js` holds the `projects/` index for a minute or until `projects/`
moves. Any POST drops the shared model, so the page a write redirects to is
gathered after the write. `node bench/station-gather.js` times warm gathers.

The 文件 and 設定 pages read three more paths: `GET /station/docs-health`
(the health matrix, kept ten minutes; `?fresh=1` reads again),
`GET /station/doc?pkey=&path=` (one tracked `.md` page's text, `404`
otherwise) and `GET /station/suggest?project=<dir>` (the quick setup's
recommendations, `404` for a directory the page does not list).

詳細設定's 文字風格 step, with custom picked, opens an editor for the
project's `.fankeel/prose.md`: `GET /station/prose?project=<dir>` answers the
file's text, `lib/prose.js`'s `SUGGESTED` and `MAX`, and its `RULES` — one
chip each, a click adding the rule's text and a second click taking it out.
The count turns amber past `SUGGESTED` and refuses to save past `MAX`.
存 prose.md posts `nonce`, `project` and `text` to `POST /prose`
(`writeCustom`: trimmed, LF, `400` over `MAX`, `404` for a directory the page
does not list). It writes only the file; `prose.style custom` is still the
wizard's 寫入, through `POST /profile`.

The page speaks 繁中 only. Station v2's strings are zh-TW and its top bar shows a fixed 繁中
label; it does not read `ui.lang`. The machine profile's `ui.lang` is still the key the Pane
reads when `pane.lang` is unset (`hooks/pane-lang.ts`).

## Answering a gate from the page

With `gate.station` set to a number of seconds, `hooks/gate.js` holds every
question it lets through for that long before the terminal shows it: it
writes the questions to `<stage>-pending.json` beside the task's
`<stage>-answer.md` (`pendingPath` in `lib/handoff.js`), reads the answer
file every 200 ms, and removes the pending file however the wait ends. The
held gate is shown in the floating icon's panel, on every page, above the
notes (`floatHtml`, `gateCountdownHtml`),
with a countdown from the hook's own `at` to `until` that moves every
second between re-reads. One single-choice question is its options as
buttons, which the keys 1–4 also press; anything else — two questions or
more, or a multi-select one — is the full form, where every question also
has a 其他 box: typed text is the answer on a single-choice question and one
more pick on a multi-select one (`pgAnswers`), and 送出答案 stays disabled
until every question has an answer. A button or 送出答案 posts to
`POST /answer`, which checks
the nonce, that the session has a gate held (`readPending`, 409 otherwise)
and that every answer names a question asked, and that every question asked
has one (400 otherwise — a partial answer is refused rather than sent on),
then writes
`{ "answers": { … } }` — the shape `hooks/resume.js` writes after a gate —
to the answer file. Under each gate, 「交給終端／手機」 posts
`handoff=terminal` instead: `POST /answer` writes `{ "handoff": "terminal" }`
to the answer file (400 for any other value, 409 with no gate held), and the
hook stops waiting at once (`handedOffSince` in `lib/handoff.js`), so the
question reaches the terminal — and Remote Control on a phone — without
waiting out the countdown. Given answers, the hook sends the question out already answered
(`permissionDecision: allow` with `updatedInput.answers`, the shape the
2026-09-24 probe confirmed in an interactive terminal: the card never showed
and the model took the hook's answer as the user's; `claude -p` offers no
`AskUserQuestion` at all, so it cannot measure this). No answer in time, and the question reaches the terminal as
before. An answer file older than the wait is an earlier gate's and is not
read. A file on disk cannot post, so it says to answer in the terminal.

A press says it is on its way (`answerPost`): while `POST /answer` is out the gate's buttons are disabled and its line reads 送出中…. A reply ok keeps them disabled; a refusal, a network error, or 10 seconds with no reply (`SEND_MS`, the fetch aborted through an `AbortController`) gives them back. A refusal shows one fixed sentence per status (`refusedText`: 409 not waiting for an answer, 404 session not found, 400 answer unreadable, 403 page not recognised, any other `serve answered with error <status>`), each naming a real next step (reload the page, or reopen from the printed URL), with no press-again wording; only a network error (…可以再按一次) and the timeout (還沒確認送到：可以再按一次) say it may be pressed again. The state lives in `view.pg['<id>:send']`, keyed to the gate's `pending.until`, so the poll's redraw draws it as it was and a new gate starts clean.

The bell sits in the masthead, last after 外觀, as a 36px chip like the serve chip; its panel hangs down from it, right edges aligned, and its height is limited to the space under the header. The panel can be resized and not dragged: the grip in its bottom-left corner (`nesw-resize` cursor), with a mouse or a finger (pointer events, `touch-action:none`; `fkBoxParse`, `fkBoxClamp` and the listeners after `drawFloat`). Because the panel is right-anchored to the bell, dragging the grip left widens it and dragging down lengthens it, matching the cursor. Below 760px wide the brand shrinks to its glyph (`width:auto`) so the bell stays on screen. Its size is `{w, h}` in `localStorage` under `station.fkBox`, restored on reload, and its height is capped to what fits under the header (the window less 82px) and its width to the window less 64px — never smaller than 260 by 160 — while resizing, when the window shrinks, and when a saved size no longer fits. A saved `{x, y, w, h}` from before the move reads as its `w` and `h`. `floatHtml` writes the size into the panel's own `style`, so the 3-second repaint mid-resize draws it where it is; polling and 送出答案 are untouched.

## Reaching the station from a phone

Off by default. `station.remote`, read from the machine profile only
(`<configDir>/fankeel/profile.json`), is `false`, and then the station answers
only a request whose Host is `127.0.0.1`, `localhost` or `[::1]` and that
carries none of `X-Forwarded-For`, `X-Forwarded-Host`, `Forwarded` and
`Tailscale-User-Login`; anything else is 421 (`hostKind` in `lib/remote.js`) —
the tailnet name, and a DNS-rebinding page's Host as well. The server listens
on `127.0.0.1` in every state.

Turned on — the 手機遠端 card's switch on `#/settings` posts `station.remote`
to `POST /profile` with `scope=machine` — the station asks Tailscale at listen
and on every write of `station.remote` from the page (`refreshRemote` in
`scripts/station.js`): `tailscale status --json` for this machine's MagicDNS
name, then `tailscale serve --bg <port>` only when `tailscale serve status
--json` shows no proxy to that port yet (`enable` in `lib/tailscale.js`). It
never runs `tailscale funnel`. With Funnel on for the machine, with Tailscale
missing or not running, with no MagicDNS name, or with another proxy already on
`/`, remote stays off, the reason goes to stderr as `station: remote stays off
— <why>` and onto the card, and loopback keeps serving. `serve.json`'s `url`
stays the loopback address — `hooks/pane.ts` accepts nothing else — and the
tailnet address sits beside it as `remote.url`. The proxy is made for the port
bound first; the fixed-port retry leaves it there, and that listener stays
open. Writing `station.remote` off refuses the tailnet Host from the next
request. A proxy this station made comes down with it: writing
`station.remote` off, `close()`, Ctrl+C on `serve`, and the `--idle` exit each
run `tailscale serve --https=443 --set-path=/ off` (`disable` in `lib/tailscale.js`,
`teardownRemote` in `scripts/station.js`). A proxy that was already there when
the station asked (`already` from `ensureServe`) is left on.
When `station.remote` stays on but a later ask fails (Tailscale stopped, Funnel on), the proxy this station made comes down at once instead of waiting for `close()` (station-remote-3). A failed teardown
is one stderr line, `station: tailscale serve left on — <why>`, and shutdown
goes on. A hard kill runs none of this; `tailscale serve --https=443 --set-path=/ off` by
hand removes the proxy then.
The off is the narrow one, `--set-path=/`: the station only ever owns the `/` mount (`ensureServe` refuses to replace a `/` that is taken), and the whole-port `--https=443 off` would take any other handler on 443 with it (station-remote-3).

Through the tailnet, `policy` in `lib/remote.js` decides what a request may
reach. Open: `GET /`, `/m`, `/m/manifest.webmanifest`, `/m/icon.svg`, `/sw.js`,
`/station/station.css`, `/station/mobile.js`, `/station/mobile.css`, and
`POST /station/remote/pair`. This machine's only (403): the card's own routes
`/station/remote`, `/station/remote/qr.svg`, `/station/remote/code` and
`/station/remote/revoke`, `/station/health`, and `/chartroom/`. Everything else —
reads included, since `/station/talk/<id>` serves whole transcripts and
`/station/phone.json` a session's conversation — needs a paired device's
cookie and answers 401 without one. Every POST from the tailnet also needs
`Origin: https://<name>` (403 `wrong origin`), and takes the device cookie in
place of the nonce: `/answer`, `/clear`, `/clear-stale`, `/todo`, `/profile`,
`/phone/attach`, `/phone/detach` and `/phone/say` from a paired phone carry no
nonce, and from loopback they need it as before.

Pairing. `GET /station/remote` is the card's state: `on` (the profile's
`station.remote`), `active` (Tailscale agreed), `url`, `dnsName`, `warning`,
the live `code` with its `until`, `pairUrl` (`<url>m#/pair/<code>`), `devices`
(`id`, `name`, `paired`, `seen`). `GET /station/remote/qr.svg` is `pairUrl` as a QR
(`lib/qr.js`), 409 while remote is off. A code is 8 characters from
`23456789ABCDEFGHJKMNPQRSTUVWXYZ`, one-time, live for 10 minutes; `POST
/station/remote/code` (nonce) mints a new one, 201 `{"code","until"}`, and five
wrong tries drop it. `POST /station/remote/pair` from the tailnet trades a live
`code`, with the phone's `name`, for a device token: 201
`{"device":{"id","name"}}` and `Set-Cookie: fk_device=<token>; Path=/;
Max-Age=31536000; HttpOnly; Secure; SameSite=Strict`; a code that is wrong,
spent or late is 403 with the reason, and from loopback the route is 403.
Only each token's SHA-256 is kept, in `<configDir>/fankeel/remote.json`, which
lives in the config directory and never in a repository. `POST
/station/remote/revoke` (nonce, `id`) drops one device — 200 `revoked`, 404
for an id not paired — and its cookie answers 401 from the next request.

A phone answers a gate only while the gate hook holds it for the station, so
`gate.station` has to be above 0 (the section above).

A session that stopped while its gate still holds is listed under its own heading, 停了但還在等你答, after the idle ones: `mobileModel` returns it in `stopped` (`lib/mobile.js`), not in `tasks`, so it is never counted as running, and its row opens the same answerable gate screen as a live one (station-47).

## When a tuned block is done

Each live session's row carries its project's tune queue (`tuneOf` in
`lib/station.js`, read with `lib/tune.js`'s `queueState` from
`.fankeel/build/tune/queue.jsonl`): how many requests are in progress, how many
are done, and the url `tune.js serve` recorded. The three-second re-read
compares each request's status with the last read: one that moved from in
progress to done or rejected is a note in the floating icon's panel —
已修改完成 or 沒有修改, with its `data-block` (`noteHtml`, `floatNotes`) —
and, with the tab in the background and notifications allowed from the
panel's 背景時通知我 button, a browser notification. A block `tune.js wait`
handed out and not yet settled is a 編輯中 note in the same panel, with an
× like any other: the × hides the row on this browser (`station.fkGone` in
`localStorage`) and does not touch the queue. A request `wait` took more than
24 hours ago and nobody settled reads as `expired` (`statusOf`, `lib/tune.js`)
and gets no 編輯中 row; `tune.js drop <id>` settles a `queued` or `taken`
request by hand, as `dropped`. Opening the panel counts as reading it: a note
read stays in the list, greyed, and the bell counts only the unread notes and
the editing rows. The panel's foot counts the done requests and links the tune
page. The masthead
chip and the toasts are gone. A hidden tab keeps re-reading
only while a request is in progress. The changed page itself reloads through
tune's own overlay; the station opens no connection of its own for this.

## Setting a profile from the page

No session view carries a **profile** card, and neither does 首頁: a profile is set at one page, `#/settings`, which is `FK_SETTINGS`. `parseHash` sends every `#/settings/…` hash there, and `FK_SETTINGS` hands `#/settings/detail[/<step>]` to `FK_SETDETAIL`. The quick setup sits under a 全域 | 個別 switch (`data-sq-scope="global|project"`, `aria-pressed`; `setScope`, and `view()` returns `{scope,pq,open}`). 個別, the default, works on one project at a time: a project button (`data-sq-trig`) opens a type-to-filter picker (`data-sq-pq` box, rows `data-sq-dir`; `FK_SETTINGS.matchDirs(dirs,q)` decides the match and typing hides non-matching rows in place). 全域 shows only the three machine keys' questions (`MACHINE`: `station.remote`, `phone.hold`, `ui.lang`), editable, and posts `scope=machine` for changed rows only; `phone.hold` accepts 1..1800.

**快速設定** is ten questions in five blocks: 改動怎麼收 (`main`, how a change reaches main, which sets `worktree`, `land.integration` and `land.push`; then `push`, asked only when `main` is direct or merge), 同時跑多少 (`sessions`, which sets `guard`, and `worktree` for many sessions; `inflight`, `dispatch.inflight`), 主對話與報告 (`ctx`, `stage.agents`; `lang`, `model.lang`), 驗證與成本 (`gates`, `class.default`; `floor`, `dispatch.floor` and `judge.model`; `screen`, `design.mockup`, asked only when the project has a front end) and 離開電腦時 (`where`, `gate.station` and `gate.away`). Every question is answered before anyone touches it and tagged 依你的紀錄 or 作者推薦: `GET /station/suggest?project=<dir>` (`lib/settingsuggest.js` `suggestFor`) reads the project's git history through `profile.suggest`, how its registry's sessions overlapped, and whether it has a front end (`.fankeel/render.json`, or tracked html, css, vue, svelte, jsx or tsx files); until it answers, or with no server, every answer is the author's. 全部套用推薦 takes every recommendation back. 常離開 adds a machine card — `station.remote`, tagged 待定 — that writes the machine file only after its own 確認. The last screen lists old → new for every key that changes, split into 專案 and 這台機器, and offers `commit.format` as an unticked box: the format `profile suggest` read off the git log, with `merge` added so `land.js merge` is not refused. A key whose value would not change is not written.

**詳細設定** is one question a screen in ten chapters — 快速設定, 整合收尾, 平行與隔離, 驗證與流程, 成本與模型, Context 與自主, 離開電腦時 (the machine's), 報告與文字, 安全, 其他 — with a rail of chapters and their steps, each marked done or current; 到這裡就好 stops and 繼續 goes on, and `#/settings/detail/<step>` opens that step. Its steps are 快速設定's ten questions followed by the 23 of `FK_SETSTEPS`. The `prompt.*` step is tagged 進階・不建議. The agents step is a table, one row per plugin agent, with a model select and an effort select, each opening on `預設 · <the agent file's own value>`; it writes `agent.<name>.model` and `agent.<name>.effort`, and reads its rows from the page model's `profileSpec` (`lib/station.js` `serialize`: the profile keys, every agent with its frontmatter `model` and `effort`, the efforts, and what each layer holds now). The remote step carries the 手機遠端 card (`FK_REMOTE.html(serve)`), which draws nothing on a page with no server.

Both pages write with `fetch` to `POST /profile` (`scripts/station.js`), sending `scope` (`project` or `machine`), `project`, the nonce and a repeated `key`/`value` pair per row changed. A wrong nonce is `403`. Every pair is checked — an unknown key, or a value `profile.parseValue` refuses (a `stage.agents` stage list is one it accepts) — before any of them is written; `agent.<name>.model` and `agent.<name>.effort` are known keys (`lib/agentfile.js` `agentKey`), and after one is written `agentfile.syncAgent` rewrites that agent's file under the scope's agents directory (`<config dir>/agents` for the machine, `<project>/.claude/agents` for a project), as `task.js profile set` does. A bad `scope`, no pair or an unequal count fail the same way, `400`; an empty value is not refused but clears that key from the scope's file (`profile.unset`); an unknown project `404`, a refused write `409`. A form post that lands redirects `303`: to `/` + `back` when `back` matches `^#/[a-z]*$`, and to bare `/` otherwise.

Hiding a project (`station.hide: 'true'`) costs two things, both accepted rather than treated as defects. First: the project drops out of the settings page's project picker, the same way its sessions disappear from 清單 — `serialize()`'s `profiles.projects` drops it exactly where `flatten()` drops its sessions (see What each row holds) — so there is no control left on the served page to reach it again. This is not because the `POST` above would refuse it: `known` there builds its own fresh, unfiltered model rather than reading the page's filtered one (`scripts/station.js`, `const known = model.registries.some(`), so a hidden project's directory is still in it, and a request naming one that somehow still reached the server would succeed, not `404`. The picker simply never offers it, so unhiding is `node <plugin>/scripts/task.js profile set station.hide false --project <path>`, run by hand.

Second: a project's colour, `--p-0` through `--p-5`
(`assets/station/station.css:15`, `--p-0:#015f98`), is its position in the
page's own project list, not anything tied to the project itself.
Hiding one shifts every project after it into the next colour. Accepted as
the cost of a colour meaning "position" rather than "identity" — a
hash-based scheme would stop that shift but would move every existing
project's colour today, a larger change than this one.

**`down` and `adopt` cannot be buttons, and this is structural.** Both verbs
need a *calling* session id — which task is standing down, which session is
taking the entry over — and a browser page is not a session. `clear` is the
only registry write the page can reach.
