---
status: design-intent
last_verified: 2026-11-11
---

# TODO 全表盤點（11-11 第五輪）Implementation Plan

**Goal:** 把盤點後本輪要做的五條 TODO 做完或推進到可結案：英文封存設定頁的溢出補上真實畫面與 390 寬的測試、量出 build 階段到底平行到什麼程度、用 knip 6.45.1 重量、把 iPhone 驗證降為 Watch、做出 `sessions.js --waits` 等待報表，最後由使用者發起判官盤點近 200 個 session 的攔截。
**Architecture:** 五個任務互不共用檔，可以同時派出。封存頁的 CSS 修正其實已在 65abd4c86 落地（survey 只看了 settings-page.css 的 git log，所以誤判它還沒做），這輪補的是上一輪 verify 說沒驗到的兩件事：390 寬與真實畫面。`--waits` 加在 `scripts/sessions.js` 裡，讀檔用 `lib/usage.js` 的 `entriesOf`，不另寫 parser。判官分析只能由使用者打 `/fankeel-ask` 發起，所以是 `user` 任務，排在最後。
**Tech Stack:** Node >=22.13，`node:test`，無任何 dependency；瀏覽器測試用本機 Chrome。
**Spec:** [../../../.fankeel/build/task-20261111T101035/survey.md](../../../.fankeel/build/task-20261111T101035/survey.md)

## Global Constraints

Generated 2026-11-11 from `node F:/ymlab/fankeel-dist/scripts/map.js` (HEAD 388d6b276), `CONTRIBUTING.md`, `package.json` and the tests named beside each line.

- There is no `CLAUDE.md` and no `AGENTS.md` in this repository; `CONTRIBUTING.md` holds the conventions.
- `package.json`: `"engines": {"node": ">=22.13"}`, version `0.208.1`, no `dependencies` and no `devDependencies`. Add none.
- `npm test` is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `npm run test:fast` adds `--test-skip-pattern=@slow`. An implementer runs only its own test file with `node --test <file>`; the whole suite runs at verify.
- Browser tests carry `@slow` in the name and `{ skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }`; on this machine they only run with `FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe'` (the full path, not the word Chrome).
- `CONTRIBUTING.md`: every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` sees it. `scripts/version.js` moves the version at land, never in a task. This task's land bumps once, minor (`--waits` is a feature), and that bump also covers the patch eea5f728a (onboarding fix, already on main) still owes; land runs the full suite once for both.
- `lib/plantasks.js`: `READ_CAP = 1500`, `FILE_CAP = 3`. No file this plan modifies is over 1500 lines (`scripts/sessions.js` 229, `assets/station/settings-detail.css` under 300).
- Indentation: `scripts/sessions.js` and `tests/sessions.test.js` use two spaces, and the new `tests/sessions-waits.test.js` keeps two; `tests/station-settings-detail-fit.test.js` uses four.
- Closing an entry (`node scripts/todo.js done <id> --sha <sha>`) happens at land, never in a task: a task edits an entry's frontmatter or body only where its steps say so.
- Files under `.fankeel/build/task-20261111T101035/scratch/` are untracked working files (`.fankeel/.gitignore` ignores `build/`); a task writes its shots and measurements there and commits none of them.

## Risks

- The `--waits` hand-computed figures assume `percentile` (`scripts/sessions.js:179-184`) picks index `floor(p/100*n)` — Task 4 — with one call per kind, median and p90 are that call, so the test does not depend on the rounding.
- `npx -y knip@6.45.1` was refused by the auto-mode permission classifier during survey — Task 3 — the implementer runs it once; refused again, it returns `BLOCKED` with the two commands so the controller runs them with the user.
- Implementers dispatched by a stage agent might not appear in the session's `subagents/` directory — Task 2 — its first step counts `fankeel:fankeel-implementer` metas (902 on 2026-11-11) before trusting any row.
- The 390 viewport may overflow through the `max-width:900px` media rule at `assets/station/settings-detail.css:267`, not the line-93 rule 65abd4c86 changed — Task 1 — the test runs at 390 before any CSS is touched, and a failure is measured before it is fixed.
- Judging ~200 sessions is expensive and the user is watching quota (quota-4) — Task 5 — the user chose it at the survey gate; the brief caps the answer to a list and a classification, not rule edits.

## Task 1: English archive settings page proven at 390 and in a real shot (station-94)

**Files:**
- Modify: `.fankeel/render.json` — three entries for `#/settings/detail/archive` at 1280, 900 and 390, so the render reviewer can shoot the real page
- Modify: `assets/station/settings-detail.css` — only if the 390 test fails; the rule the measurement names
- Read: `tests/station-probe.js` — `probe({ viewport, css, body, measure })` and what `got.layout.overflow` holds
- Read: `tests/station-module.js` — `page()` builds the fixture page
- Read: `scripts/render.js` — `--layout --viewport W,H --out <dir>` writes `<stem>.layout.json` (step 5 writes them under the untracked scratch directory)
- Read: `scripts/station.js` — `serve --detach` starts the station on 127.0.0.1:28888
- Test: `tests/station-settings-detail-fit.test.js`

**Interfaces:**
- Consumes: none
- Produces: render.json page names `settings-archive`, `settings-archive-900`, `settings-archive-390`

**Dispatch:** implementer, sonnet — the change is one array element and three JSON rows; a failing 390 has a measuring step written out.

1. In `tests/station-settings-detail-fit.test.js`, replace the viewport loop's array (line 24):

```js
for (const vp of ['1600,1000', '1280,800', '900,800', '390,800']) {
```

2. Run it and read the result:

```
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node --test tests/station-settings-detail-fit.test.js
```

   All five tests pass: go to step 4. The 390 case fails with `v9-page x`: go to step 3.
3. Find the culprit at 390. Temporarily pass, in `tests/station-settings-detail-fit.test.js`, a `measure` to the probe call in the loop and print `got.out`:

```js
        const got = probe({ viewport: vp, css: CSS, body: html(), measure: 'function(){var r=document.querySelector("[data-block=v9-page]").getBoundingClientRect(),o=[];document.querySelectorAll("*").forEach(function(e){var b=e.getBoundingClientRect();if(b.width&&b.right>r.right+1)o.push(e.className+" "+Math.round(b.right-r.right))});return o}' });
        console.log(vp, JSON.stringify(got.out));
```

   If it names `v9-tip`, the tip pokes 8px past its `?` and is 320px wide at 390 (`min(330px,82vw)`). In `assets/station/settings-detail.css` replace the rule at line 267 (inside `@media (max-width:900px)`) with one that sits flush with the `?` and is narrower than the column:

```css
  .v9-help .v9-tip{left:auto;right:0;width:min(330px,calc(100vw - 96px))}
```

   If it names another element, give that element in `assets/station/settings-detail.css` a `max-width` bounded by the viewport when it is an absolute box, or `min-width:0;overflow-wrap:anywhere` when it is a nowrap text box. Remove the `measure` and the `console.log`, run step 2 again and watch all five pass. Put the `got.out` line and the rule you used in the commit message.
4. In `.fankeel/render.json`, right after line 7 (the one holding `"name": "settings"`), add:

```json
    { "name": "settings-archive", "url": "http://127.0.0.1:28888/#/settings/detail/archive", "src": ["assets/station/settings-detail.css", "assets/station/settings-detail.js", "assets/station/settings-page.css"] },
    { "name": "settings-archive-900", "url": "http://127.0.0.1:28888/#/settings/detail/archive", "src": ["assets/station/settings-detail.css", "assets/station/settings-detail.js", "assets/station/settings-page.css"], "viewport": "900,800" },
    { "name": "settings-archive-390", "url": "http://127.0.0.1:28888/#/settings/detail/archive", "src": ["assets/station/settings-detail.css", "assets/station/settings-detail.js", "assets/station/settings-page.css"], "viewport": "390,800" },
```

5. Shoot the real page once, in English (the machine profile's `ui.lang` is `en`), and read `overflow` in each layout file:

```
node scripts/station.js serve --detach
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js "http://127.0.0.1:28888/#/settings/detail/archive" --layout --viewport 390,800 --out .fankeel/build/task-20261111T101035/scratch/render-390
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js "http://127.0.0.1:28888/#/settings/detail/archive" --layout --viewport 1280,800 --out .fankeel/build/task-20261111T101035/scratch/render-1280
```

   Neither `.layout.json` lists `v9-page x`. If one does, the fixture is not the real page: return `DONE_WITH_CONCERNS` with the overflow line, and do not change the CSS a second time. A hang with no output is a stale station server: say so rather than retrying.
6. Run `node --test tests/station-settings-detail-fit.test.js` once more with the browser variable, then commit `test(station): English archive settings page checked at 390 and shot for real`.

## Task 2: Measure how parallel recent build stages ran (speed-6)

**Files:**
- Modify: `docs/90-agent/reports/2026-11-11-build-parallelism.md` — new report answering 「是否平行到最快」 with numbers; the new TODO entries `todo.js new` creates in step 6 are committed with it (their file names are printed then)
- Modify: `.fankeel/build/task-20261111T101035/scratch/build-parallel.js` — the measuring script, and `build-parallel.json` beside it, both untracked; the script's text is pasted into the report's appendix
- Read: `C:/Users/user/.claude/projects/F--ymlab-fankeel/` — the main transcripts (`<session>.jsonl`) and `*/subagents/*.meta.json` and `*.jsonl`; nothing else under the home directory
- Read: `.fankeel/build/*/progress.md` — each built plan's `## groups` block
- Read: `docs/90-agent/judgements/2026-10-18-plan-parallelism.md` — the earlier brief whose verdict was never found; its options A to D are the report's frame
- Read: `docs/90-agent/todo/speed-6.md` — the done condition
- Read: `lib/plantasks.js` — how `groups` splits a plan
- Read: `skills/fankeel-build/SKILL.md` — how a group is dispatched

**Interfaces:**
- Consumes: none
- Produces: the report path, cited when speed-6 is closed at land

**Dispatch:** implementer, opus — the numbers are mechanical, but deciding which serialisation was unnecessary and why has to be argued from them, not transcribed.

1. Count what the script will read, before trusting any row:

```
grep -l '"agentType":"fankeel:fankeel-implementer"' C:/Users/user/.claude/projects/F--ymlab-fankeel/*/subagents/*.meta.json | wc -l
```

   A count under 100 means implementers are filed somewhere else: return `BLOCKED` with the count.
2. Write `.fankeel/build/task-20261111T101035/scratch/build-parallel.js`:

```js
'use strict';
// usage: node build-parallel.js <projects dir> [since YYYY-MM-DD]
// One row per session that dispatched implementers: how many, the most at once,
// the sum of their spans, the wall clock from the first start to the last end
// with gaps removed, and sum/wall (1.0 means fully serial).
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const since = Date.parse(process.argv[3] || '2026-11-01');
const rows = [];
for (const s of fs.readdirSync(dir, { withFileTypes: true })) {
  if (!s.isDirectory()) continue;
  const sub = path.join(dir, s.name, 'subagents');
  if (!fs.existsSync(sub)) continue;
  const spans = [];
  let reviewers = 0;
  for (const f of fs.readdirSync(sub)) {
    if (!f.endsWith('.meta.json')) continue;
    let m;
    try { m = JSON.parse(fs.readFileSync(path.join(sub, f), 'utf8')); } catch (e) { continue; }
    if (m.agentType === 'fankeel:fankeel-reviewer') reviewers++;
    if (m.agentType !== 'fankeel:fankeel-implementer') continue;
    let text;
    try { text = fs.readFileSync(path.join(sub, f.replace('.meta.json', '.jsonl')), 'utf8'); } catch (e) { continue; }
    let a = Infinity; let b = -Infinity;
    for (const line of text.split('\n')) {
      if (!line) continue;
      let t;
      try { t = Date.parse(JSON.parse(line).timestamp); } catch (e) { continue; }
      if (Number.isFinite(t)) { a = Math.min(a, t); b = Math.max(b, t); }
    }
    if (Number.isFinite(a)) spans.push({ d: m.description, a, b });
  }
  if (!spans.length || spans.reduce((x, y) => Math.max(x, y.b), 0) < since) continue;
  spans.sort((x, y) => x.a - y.a);
  const sum = spans.reduce((n, x) => n + (x.b - x.a), 0);
  let wall = 0; let start = spans[0].a; let end = spans[0].b;
  for (const x of spans.slice(1)) {
    if (x.a > end) { wall += end - start; start = x.a; end = x.b; } else end = Math.max(end, x.b);
  }
  wall += end - start;
  const ev = spans.flatMap((x) => [[x.a, 1], [x.b, -1]]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  let c = 0; let peak = 0;
  for (const [, d] of ev) { c += d; peak = Math.max(peak, c); }
  rows.push({ session: s.name, day: new Date(spans[0].a).toISOString().slice(0, 10), implementers: spans.length, reviewers, peak,
    sumMin: +(sum / 6e4).toFixed(1), wallMin: +(wall / 6e4).toFixed(1), ratio: wall ? +(sum / wall).toFixed(2) : null });
}
rows.sort((x, y) => x.day.localeCompare(y.day));
process.stdout.write(JSON.stringify(rows, null, 1) + '\n');
```

3. Run it, and check one row by hand: pick the row with the most implementers, open two of its `.meta.json` files and the first and last line of each `.jsonl`, and confirm the span arithmetic.

```
node .fankeel/build/task-20261111T101035/scratch/build-parallel.js C:/Users/user/.claude/projects/F--ymlab-fankeel 2026-11-01 > .fankeel/build/task-20261111T101035/scratch/build-parallel.json
```

4. For each row, find the plan it built: `grep -o 'ledger.js --plan [^ ]*' C:/Users/user/.claude/projects/F--ymlab-fankeel/<session>.jsonl | sort -u`, then the matching `.fankeel/build/<plan stem>/progress.md` (its `## groups` block says how many groups and how wide). The widest group is what the plan allowed at once; `peak` is what ran at once.
5. Write `docs/90-agent/reports/2026-11-11-build-parallelism.md` in 繁體中文, conclusion first, in this shape (the table one row per measured session, the appendix the script verbatim):

```md
---
status: current
last_verified: 2026-11-11
---

# build 階段是否平行到最快：2026-11-01 起的實測

一句話：<是／否，以及主因屬於 2026-10-18 簡報的 A、B、C、D 哪一種，附一個數字>。

## 怎麼量的

<script 讀什麼、span 的定義、sum/wall 的意思（1.0 是完全序列），以及第 3 步手算核對的那一列>

## 結果

| 日期 | session 前 8 碼 | plan | 最寬組 | 同時最多 | implementer | 加總分鐘 | 牆鐘分鐘 | 加總／牆鐘 |
|---|---|---|---|---|---|---|---|---|

## 哪裡序列化了，為什麼

<每一種序列化一段：發生在哪幾列、是 plan 分組造成（Files 重疊、Consumes 鏈）、派工造成（一次只派一個、等 reviewer），還是必要的（真的有相依）；必要的寫理由>

## 處置

<每一個不必要的序列化：已在本報告提出的修正方向，並開一條 TODO（給出 todo.js new 的指令與 id），或寫明為什麼不修>

## 附錄：量測腳本

<build-parallel.js 全文，放在 js 程式碼區塊>
```

6. For each unnecessary serialisation the report names, open an entry: `node scripts/todo.js new --label speed --title "<what to change>" --description "<one line>" --state ready --body "<source: this report's path and row; what to change; done condition>"`, and put the printed id in the report's 處置 section.
7. Run `node scripts/docs-check.js` and `node scripts/todo-check.js`; both report nothing new on the files you wrote. Commit the report and any new entries: `docs: build parallelism measured since 2026-11-01`.

## Task 3: Re-measure knip on its newest version, and move the iPhone check to Watch

**Files:**
- Modify: `docs/90-agent/todo/build-17.md` — one more measurement sentence and a new description
- Modify: `docs/90-agent/todo/phone-qr-2.md` — `state: watch` with its event, and one body line saying why

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — two commands and two frontmatter edits.

1. Find the newest version, call it `<V>` (6.45.1 at survey), and measure with it:

```
npm view knip version
npx -y knip@<V> --trace-export clearBadge --no-progress
npx -y knip@<V> --include exports --no-progress
```

   If either `npx` call is refused by the permission system, stop and return `BLOCKED: npx refused — run these two commands with the user` with both commands.
2. If the trace still prints `(no imports found)` or the exports list still names clearBadge, append to the body paragraph of `docs/90-agent/todo/build-17.md` that begins `來源：3dc97182`, after its last sentence:

```md
2026-11-11 第五輪盤點用 npx -y knip@<V> 重量：--trace-export clearBadge 仍是 (no imports found)，--include exports 輸出 Unused exports (<N>)，clearBadge 仍在誤報清單裡，CJS namespace 取用仍追不到，因此仍關著。
```

   with `<V>` the version and `<N>` the count it printed, and in its frontmatter replace `6.45.0 仍認不得` in `description` with `<V> 仍認不得`; its `stamp:` already reads `2026-11-11` and stays. If instead the trace finds an import, change nothing and return `DONE_WITH_CONCERNS` with both outputs: opening the exports check is its own task.
3. In `docs/90-agent/todo/phone-qr-2.md`, replace the frontmatter line `state: ready` with:

```md
state: watch
timing: if: 使用者手邊有 iPhone，可以掃電腦上的配對 QR
stamp: 2026-11-11
```

   and append one paragraph at the end of `docs/90-agent/todo/phone-qr-2.md`:

```md
2026-11-11：task-20261111T101035 的 survey gate 上，使用者決定把這條降為 Watch，事件是手邊有 iPhone 可以掃的時候；phone-qr-1 照舊等這條做完才關。
```

4. Run `node scripts/todo-check.js`; it reports `All links resolve` and the watch count one higher than before (26 to 27). Commit `docs: knip re-measured, iPhone pairing check moved to Watch`.

## Task 4: `sessions.js --waits` prints how long each kind of call waited (sessions-4)

**Files:**
- Modify: `scripts/sessions.js` — `--waits`, `kindOf`, `waitsOf`, `summariseWaits`, `waitsReport`, header comment
- Read: `lib/usage.js` — `entriesOf(file)` at line 400, the one transcript parser
- Read: `lib/detail.js` — `gateWaitsOf` at lines 689-705, the pairing this copies without touching it
- Read: `tests/tmp.js` — the temp-directory helper the new test requires
- Read: `tests/sessions.test.js` — the existing tests step 5 runs alongside, unchanged
- Read: `docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md` — the eleven classification rules at lines 277-291, and the done condition at line 336
- Read: `C:/Users/user/.claude/projects/F--ymlab-fankeel/` — only through `scripts/sessions.js --waits` in step 6
- Test: `tests/sessions-waits.test.js`

**Interfaces:**
- Consumes: `entriesOf(file) → object[] | null` from `lib/usage.js`; `percentile(arr, p)` already in `scripts/sessions.js`
- Produces: `kindOf(name, command) → string`; `waitsOf(entries) → {kind, bg, ms, at}[]`; `summariseWaits(waits) → {kind, count, hours, rawHours, median, p90, capped}[]` sorted by `hours` descending; `waitsReport(mainWaits, subWaits, {main, sub}) → string`; CLI `node scripts/sessions.js --project <slug> --waits [--since YYYY-MM-DD]`

**Dispatch:** implementer, sonnet — the plan carries the code and the hand-computed expectations; transcription plus tests.

1. Write the failing test `tests/sessions-waits.test.js`:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { kindOf, waitsOf, summariseWaits, waitsReport } = require('../scripts/sessions.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'sessions.js');
const T = (hms) => '2026-11-01T' + hms + '.000Z';
const use = (id, name, input, at) => ({ type: 'assistant', timestamp: T(at), message: { content: [{ type: 'tool_use', id, name, input }] } });
const result = (id, at) => ({ type: 'user', timestamp: T(at), message: { content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }] } });
const notify = (id, at) => ({ type: 'user', timestamp: T(at), message: { content: '<task-notification>\n<task-id>b1</task-id>\n<tool-use-id>' + id + '</tool-use-id>\n<status>completed</status>\n</task-notification>' } });

// Three foreground calls, one background, one ask — the figures below are worked by hand:
// suite 2 min; git 1 s; node --test 20 min, capped to 15; await in the background 30 min,
// from its launch to its notification, uncapped; the ask 40 min, 15 capped.
const MAIN = [
  use('u1', 'Bash', { command: 'node scripts/suite.js --fast' }, '10:00:00'), result('u1', '10:02:00'),
  use('u2', 'Bash', { command: 'git status' }, '10:03:00'), result('u2', '10:03:01'),
  use('u3', 'Bash', { command: 'node --test tests/x.test.js' }, '10:04:00'), result('u3', '10:24:00'),
  use('u4', 'Bash', { command: 'node scripts/await.js 123', run_in_background: true }, '10:30:00'), result('u4', '10:30:01'), notify('u4', '11:00:00'),
  use('u5', 'AskUserQuestion', { questions: [] }, '11:01:00'), result('u5', '11:41:00'),
];

test('kindOf takes the first rule that matches, then script:<name>, then other', () => {
  assert.equal(kindOf('Bash', 'node scripts/suite.js --fast && git status'), 'suite');
  assert.equal(kindOf('Bash', 'git -C F:/x push origin main'), 'git-push');
  assert.equal(kindOf('Bash', 'node F:/ymlab/fankeel-dist/scripts/ledger.js lint'), 'script:ledger');
  assert.equal(kindOf('Bash', 'ls'), 'other');
  assert.equal(kindOf('PowerShell', 'Start-Sleep 5'), 'sleep');
  assert.equal(kindOf('AskUserQuestion', undefined), 'ask-user');
  assert.equal(kindOf('Read', undefined), 'Read');
});

test('waitsOf pairs each call with its result, and a background call with its notification', () => {
  assert.deepEqual(waitsOf(MAIN).map((x) => [x.kind, x.bg, x.ms]), [
    ['suite', false, 120000],
    ['git-other', false, 1000],
    ['node-test', false, 1200000],
    ['await', true, 1800000],
    ['ask-user', false, 2400000],
  ]);
});

test('summariseWaits caps a foreground call at 15 minutes and leaves a background one whole', () => {
  const rows = summariseWaits(waitsOf(MAIN).filter((x) => x.kind !== 'ask-user'));
  assert.deepEqual(rows.map((r) => [r.kind, r.count, +r.hours.toFixed(4), r.median, r.p90, r.capped]), [
    ['await (bg)', 1, 0.5, 1800, 1800, 0],
    ['node-test', 1, 0.25, 900, 900, 1],
    ['suite', 1, 0.0333, 120, 120, 0],
    ['git-other', 1, 0.0003, 1, 1, 0],
  ]);
});

test('waitsReport says so when no call was answered', () => {
  assert.equal(waitsReport([], [], { main: 2, sub: 0 }), 'covers nothing — no tool call was answered in 2 transcripts');
});

test('--waits prints the span covered, then a table each for the main session and the subagents', () => {
  const cfg = tmp('fankeel-sessions-waits-');
  const dir = path.join(cfg, 'projects', 'p');
  fs.mkdirSync(path.join(dir, 's1', 'subagents'), { recursive: true });
  fs.writeFileSync(path.join(dir, 's1.jsonl'), MAIN.map((l) => JSON.stringify(l)).join('\n') + '\n');
  const sub = [use('g1', 'Bash', { command: 'git log -1' }, '10:10:00'), result('g1', '10:10:02')];
  fs.writeFileSync(path.join(dir, 's1', 'subagents', 'agent-a1.jsonl'), sub.map((l) => JSON.stringify(l)).join('\n') + '\n');
  const out = execFileSync(process.execPath, [SCRIPT, '--config-dir', cfg, '--project', 'p', '--waits'], { encoding: 'utf8' });
  assert.equal(out, [
    'covers 2026-11-01 .. 2026-11-01 — 1 transcripts, 1 subagent transcripts',
    '',
    'main session',
    'kind | hours | count | median s | p90 s | capped',
    'await (bg) | 0.50 | 1 | 1800 | 1800 | 0',
    'node-test | 0.25 | 1 | 900 | 900 | 1',
    'suite | 0.03 | 1 | 120 | 120 | 0',
    'git-other | 0.00 | 1 | 1 | 1 | 0',
    'waiting on a person: 0.25 h capped, 0.67 h uncapped, 1 asks, median 900 s, p90 900 s',
    '',
    'subagents',
    'kind | hours | count | median s | p90 s | capped',
    'git-other | 0.00 | 1 | 2 | 2 | 0',
  ].join('\n') + '\n');
});
```

2. Run `git add tests/sessions-waits.test.js` then `node --test tests/sessions-waits.test.js` and watch it fail on `kindOf is not a function`.
3. In `scripts/sessions.js`, after the header comment's last line (line 7, the one ending `量出 bigPerSession 不降反升。`), add:

```js
// --waits（2026-11-11，TODO sessions-4）：每個工具呼叫從送出到回來等了多久，依
// docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md 的十一條規則分類，
// 前景封頂 15 分、背景用 task-notification 補回、等人另列。
```

   In `scripts/sessions.js`, after `const { parseArgs: parseArgv } = require('node:util');` add:

```js
const { entriesOf } = require('../lib/usage.js');
```

   In `scripts/sessions.js`, after the line `const HOOK_ERROR = /\bhook\b.*\b(timed out|failed|error)\b/i;` add:

```js
// --waits: a foreground call counts at most 15 minutes; a background one is not capped.
const WAIT_CAP = 15 * 60 * 1000;
// docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md:277-291, first match wins.
const WAIT_KINDS = [
  ['suite', /\bsuite\.js\b/],
  ['await', /\bawait\.js\b/],
  ['node-test', /\bnode\b[^|;&\n]*\s--test\b/],
  ['claude-cli', /(^|[\s;&|(`'"])claude(\.exe)?\s+\S/],
  ['render', /render\.js|playwright|chrome/i],
  ['sleep', /(^|[\s;&|(])(sleep|until|while)\b|(^|[\s;&|(])timeout\s+\d|Start-Sleep/],
  ['git-push', /(^|[\s;&|(])git\s+(-C\s+\S+\s+)?push\b/],
  ['git-other', /(^|[\s;&|(])git\s/],
  ['install', /\bnpm\s+(install|ci|i)\b|\bpnpm\b|\byarn\b/],
  ['tsc-lint', /\btsc\b|\beslint\b|\bnpm\s+run\s+(build|lint|typecheck)\b/],
];
const WAIT_SCRIPT = /\bnode\s+(?:-\S+\s+)*["']?[^\s"']*scripts[\/\\]([\w.-]+)\.js/;

function kindOf(name, command) {
  if (name === 'AskUserQuestion') return 'ask-user';
  if (name !== 'Bash' && name !== 'PowerShell') return String(name);
  const cmd = String(command || '');
  for (const [kind, re] of WAIT_KINDS) if (re.test(cmd)) return kind;
  const m = cmd.match(WAIT_SCRIPT);
  return m ? 'script:' + m[1] : 'other';
}

// Each tool_use paired by id with what ended it: its tool_result, or for a
// run_in_background call the task-notification naming it (the result is only
// its launch). Same pairing as gateWaitsOf (lib/detail.js:689-705), kept apart
// because that one feeds spansOf.
function waitsOf(entries) {
  const uses = new Map();
  const out = [];
  const end = (id, at) => {
    const u = uses.get(id);
    uses.delete(id);
    if (Number.isFinite(u.at) && Number.isFinite(at)) out.push({ kind: kindOf(u.name, u.command), bg: u.bg, ms: at - u.at, at: u.at });
  };
  for (const e of entries) {
    if (!e || !e.message) continue;
    const at = Date.parse(e.timestamp);
    const content = e.message.content;
    if (e.type === 'assistant' && Array.isArray(content)) {
      for (const b of content) {
        if (b && b.type === 'tool_use' && b.id) uses.set(b.id, { name: b.name, command: b.input && b.input.command, bg: Boolean(b.input && b.input.run_in_background === true), at });
      }
      continue;
    }
    if (e.type !== 'user') continue;
    const note = typeof content === 'string' ? content
      : Array.isArray(content) ? content.filter((b) => b && b.type === 'text').map((b) => b.text).join('') : '';
    if (note.indexOf('<task-notification>') !== -1) {
      const m = note.match(/<tool-use-id>([^<]*)<\/tool-use-id>/);
      if (m && uses.has(m[1]) && uses.get(m[1]).bg) end(m[1], at);
      continue;
    }
    if (!Array.isArray(content)) continue;
    for (const b of content) {
      if (!b || b.type !== 'tool_result' || !uses.has(b.tool_use_id) || uses.get(b.tool_use_id).bg) continue;
      end(b.tool_use_id, at);
    }
  }
  return out;
}

function summariseWaits(waits) {
  const groups = new Map();
  for (const w of waits) {
    const key = w.bg ? w.kind + ' (bg)' : w.kind;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  const total = (xs) => xs.reduce((a, b) => a + b, 0);
  const rows = [];
  for (const [kind, ws] of groups) {
    const kept = ws.map((w) => (w.bg ? w.ms : Math.min(w.ms, WAIT_CAP)));
    rows.push({
      kind, count: ws.length,
      hours: total(kept) / 36e5, rawHours: total(ws.map((w) => w.ms)) / 36e5,
      median: percentile(kept, 50) / 1000, p90: percentile(kept, 90) / 1000,
      capped: ws.filter((w) => !w.bg && w.ms > WAIT_CAP).length,
    });
  }
  return rows.sort((a, b) => b.hours - a.hours);
}

function waitsReport(mainWaits, subWaits, counts) {
  const all = mainWaits.concat(subWaits);
  if (!all.length) return 'covers nothing — no tool call was answered in ' + counts.main + ' transcripts';
  const day = (t) => new Date(t).toISOString().slice(0, 10);
  const from = all.reduce((m, w) => Math.min(m, w.at), Infinity);
  const to = all.reduce((m, w) => Math.max(m, w.at), -Infinity);
  const lines = ['covers ' + day(from) + ' .. ' + day(to) + ' — ' + counts.main + ' transcripts, ' + counts.sub + ' subagent transcripts'];
  for (const [title, ws] of [['main session', mainWaits], ['subagents', subWaits]]) {
    lines.push('', title, 'kind | hours | count | median s | p90 s | capped');
    for (const r of summariseWaits(ws.filter((w) => w.kind !== 'ask-user'))) {
      lines.push([r.kind, r.hours.toFixed(2), r.count, Math.round(r.median), Math.round(r.p90), r.capped].join(' | '));
    }
    const people = summariseWaits(ws.filter((w) => w.kind === 'ask-user'))[0];
    if (people) {
      lines.push('waiting on a person: ' + people.hours.toFixed(2) + ' h capped, ' + people.rawHours.toFixed(2) + ' h uncapped, '
        + people.count + ' asks, median ' + Math.round(people.median) + ' s, p90 ' + Math.round(people.p90) + ' s');
    }
  }
  return lines.join('\n');
}
```

4. In `scripts/sessions.js`'s `parseArgs`, add `waits: { type: 'boolean' }` to `options` beside `breakdowns`, and `waits: Boolean(values.waits)` to the returned object. Then in `scripts/sessions.js`'s `main`, right after the `files` constant (before `const results = [];`), add:

```js
  if (opts.waits) {
    const subFiles = fs.readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .flatMap((d) => {
        const sub = path.join(dir, d.name, 'subagents');
        return fs.existsSync(sub) ? fs.readdirSync(sub).filter((n) => n.endsWith('.jsonl')).map((n) => path.join(sub, n)) : [];
      })
      .filter((f) => opts.since == null || fs.statSync(f).mtimeMs >= opts.since);
    const read = (list) => list.flatMap((f) => waitsOf(entriesOf(f) || []));
    return waitsReport(read(files), read(subFiles), { main: files.length, sub: subFiles.length });
  }
```

   In `scripts/sessions.js`, change the last line to:

```js
module.exports = { parseArgs, dirFor, percentile, processFile, main, kindOf, waitsOf, summariseWaits, waitsReport };
```

5. Run `node --test tests/sessions-waits.test.js tests/sessions.test.js` and watch both pass.
6. Run it once on this machine's transcripts and keep the first lines for the land record: `node scripts/sessions.js --project F--ymlab-fankeel --waits | head -20`. The judgement's first round covered 31 days from 2026-10-10 and found suite about 52.4 h with background; the local transcripts keep about 31 days, so expect the same order of magnitude (tens of hours of suite), not the same figure. Say the suite figure you saw in your return.
7. Commit `feat(sessions): --waits reports how long each kind of call waited`.

## Task 5: The judge lists every hook refusal across ~200 sessions (away-9)

**Files:**
- Modify: `docs/90-agent/judgements/2026-11-11-away-stops-200.md` — written by `judge.js record --slug away-stops-200`; the date part is the day the judge answers
- Modify: `docs/90-agent/todo/away-9.md` — one body line naming the judgement and what is still open

**Interfaces:**
- Consumes: `scripts/sessions.js --breakdowns` (existing) counts `refused` per transcript, a starting list for the judge
- Produces: the judgement path, which the rule change in a later task argues from

**Dispatch:** user — `/fankeel-ask` runs only when the user types it (`skills/fankeel-ask/SKILL.md`, "Nothing advertises this"), so the controller asks the user to type it after every dispatched task.

1. The user types, in the session holding this task:

```text
/fankeel-ask 走過近 200 個 session（C:/Users/user/.claude/projects/F--ymlab-fankeel 的主 transcript 與 subagents），列出每個被 hook 或 mod 攔下的指令（deny、block、refuse、硬停的 ask），每筆標：哪個 hook、哪條規則、真陽性還是誤攔、發生時人在不在（task.js away 之後算不在）。起點用 node scripts/sessions.js --project F--ymlab-fankeel --breakdowns 的 refused 清單。答案要：一張攔截清單、依 hook 與規則的分類計數、誤攔佔比，以及每條常誤攔的規則該少攔還是改成收工後的腳本佇列；不要改程式。
```

2. When the judge answers, the session files it with `judge.js record ... --slug away-stops-200` (the skill's step 3), which writes the judgement file.
3. In `docs/90-agent/todo/away-9.md`, append one paragraph at the end:

```md
2026-11-11：判官判決已歸檔在 docs/90-agent/judgements/<judge.js record 印出的檔名>，含攔截清單與分類。未完成：依判決修改攔截規則或改成收工後的腳本佇列，以及一次整晚離開的實測。
```

4. Run `node scripts/todo-check.js`; it reports `All links resolve`. Commit `docs: away-9 judgement on hook refusals across ~200 sessions`.

## Coverage

| promise | task |
|---|---|
| station-94 英文設定封存頁橫向溢出 — do now（用 render.js --layout 找撐寬的區塊並補回歸測試） | Task 1 |
| speed-6 build 階段以最快速度平行處理 — do now（量近期 task 的組數與牆鐘，寫報告） | Task 2 |
| build-17 knip unused exports 未開 — do now（plan 階段用 6.45.1 重跑 --trace-export clearBadge，仍 no imports found 就重蓋日期） | Task 3 |
| 在真的 iPhone 上驗證配對 QR → 降為 Watch（使用者在 survey gate 的回答） | Task 3 |
| sessions-4 sessions --waits 等待報表 → 排入本輪 plan（使用者在 survey gate 的回答） | Task 4 |
| away-9 離開後自動工作流不被誤攔截 → 排入本輪 plan，本輪做判官分析（使用者在 survey gate 的回答） | Task 5 |
| land-16 實走一次 worktree land — waiting on 本任務若開 worktree 時的 land | struck — 本任務在主 checkout 上跑，沒有開 worktree，條目照舊等下一個開 worktree 的任務 |
