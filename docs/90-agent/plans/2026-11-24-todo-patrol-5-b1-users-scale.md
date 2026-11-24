---
status: design-intent
task: task-20261124T130719
---

# B1 users-scale Implementation Plan

**Goal:** Station 的使用者頁寫出入口、三件事、不顯示什麼、成功條件與 `## Scale`，design 在派 mockup 前必須寫出量過的 `volume:`，超過門檻還要有 `## Loading`。
**Architecture:** 第 0 步只改文件：`docs/02-architecture/users.md` 加五節，數字是 2026-11-24 對 28888 上的 station 實量的；任務一的入口檢查放進 `lib/situation.js` 的 `entryProblem`（`hooks/guard.js:491` 已在派 mockup 前呼叫它），規則本身寫進 `skills/fankeel-design/direction.md` 的新一節，拒絕訊息也帶著同一句規則。不碰任何 SKILL.md 與 `lib/stages.js`。
**Tech Stack:** Node >=22.13（`package.json` engines），`node:test`，無任何 dependency。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

## Global Constraints

- `package.json` `engines.node` 是 `>=22.13`；root `package.json` 沒有 `dependencies`，本組不加任何套件。
- 測試是 `node --test`，一個檔一個 `tests/<name>.test.js`；suite 指令是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`（`package.json:11`）。實作者只跑自己的測試檔。
- `CONTRIBUTING.md:20`：`lib/*.js` 是純函式、直接測，不碰 `scripts/` 與 `hooks/`；`lib/situation.js` 開頭寫明「Pure: the caller reads the file」。
- `CONTRIBUTING.md:24`：每個 export 都要有 importer；新測試檔要先 `git add`，`tests/source.test.js` 才看得到。
- 縮排四個空白、`'use strict';` 開頭，照 `lib/situation.js` 與 `tests/situation.test.js` 現有寫法。
- `tests/users-doc.test.js:11-21`：users.md 的 `## Frame`、`## Roles`、roles 表頭整列、`roles ↔ render.json: match` 都要原樣保留；`## Roles` 表的欄位不改（`lib/designtraits.js` 與 render reviewer 讀它，判決 Summary 三之第 0 步）。
- `tests/design-direction.test.js:17-37`：direction.md 的 `- header:` 行只能是那四個；Gate A 與 Gate B 兩節裡 `| \`label\` | desc |` 形狀的列合計 9 列。新內容放在自己的 `##` 節，不加 `- header:` 行，不在那兩節加列。
- `tests/skill-size.test.js:23-25` 的上限不調；本組不改任何 `SKILL.md`。
- `docs/90-agent/todo/*.md` 只經 `scripts/todo.js` 改（index 第 15 行）；本組不關 TODO，design-19 由 B2 關。
- 共用介面（index `## 共用介面`）：users.md 的 `## Scale` 是 `| screen | rows now | rows in a year | first-screen payload |` 表格，每個畫面一列；C 組讀它。

## Risks

- `entryProblem` 加上 `volume:` 檢查後，三個既有測試的 fixture 沒有 `volume:` 行、原本斷言放行的案例會變成拒絕：`tests/situation.test.js:144,146,149-151`、`tests/guard-entry-lines.test.js:61,72,74,79,87`、`tests/guard-situation.test.js:58` — Task 3 — 三檔已在 B1 的 owns；Task 3 在每個 fixture 加一行 `volume:`，Task 2 commit 之後緊接著跑，兩個 task 都 commit 前 suite 會短暫紅這幾案。
- Scale 的數字是 2026-11-24 在 bb829ffeb 對執行中的 station 量的，build 時 station 可能已重啟、數字會變 — Task 1 — Step 1 先照 `measured:` 列出的指令重量一次，差距超過一成就換成新數字，表格形狀不變。
- 判決指出 `hooks/gate.js:228` 的註解（多題呼叫不被離開模式代答）和 `direction.md:66`（離開時每題取第一個選項）可能不一致，design-19 要求任務一一併核對 — Task 2 — 核對屬 §2 以外，本組不改 `hooks/gate.js`；Step 6 只讀兩處，不一致就在回報寫一行，由 plan session 開 TODO。

## Task 1: users.md 的入口、三件事、不顯示、成功條件與 `## Scale`

**Files:**
- Modify: `docs/02-architecture/users.md` — Frame 加導覽用詞一條；`## Roles` 之後加 `## Entry`、`## Jobs`、`## Not shown`、`## Success`；檔尾加 `## Scale`；`last_verified` 改 2026-11-24
- Test: `tests/users-doc-scale.test.js`
- Read: `tests/users-doc.test.js` — 不能破壞的 Frame、Roles 斷言
- Read: `docs/03-decisions/2026-11-18-station-rework.md` — 五項側欄導覽的原文（第 8、14 行）
- Read: `station-ui/src/components/Shell.tsx` — `TABS`（第 19-23 行）是現在的四個分頁

**Interfaces:**
- Consumes: none
- Produces: `docs/02-architecture/users.md` 的 `## Scale` 節 — `| screen | rows now | rows in a year | first-screen payload |` 表格，第一欄依序等於 `## Screens` 每條 bullet 括號前的名字（index `## 共用介面`，C 組讀它）

**Dispatch:** implementer, sonnet — 文件與數字都在計畫裡，照抄加一支測試。

1. 重量一次數字（station 在 28888 跑著時；沒跑就沿用下面表格的數字，回報寫「沒重量」）：

```sh
cd F:/ymlab/fankeel
curl -s -o /dev/null -w "station-data %{size_download}\n" http://127.0.0.1:28888/station/station-data.js
curl -s -o /dev/null -w "mobile %{size_download}\n" http://127.0.0.1:28888/station/mobile.json
curl -s -o /dev/null -w "todos %{size_download}\n" "http://127.0.0.1:28888/station/todos.json?root=F:/ymlab/fankeel"
curl -s -o /dev/null -w "phone %{size_download}\n" "http://127.0.0.1:28888/station/phone.json?id=c0702a43-56de-423a-a80e-d643fc089bec"
curl -s http://127.0.0.1:28888/station/station-data.js | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s.slice(s.indexOf('{')).replace(/;\s*$/,''));const t=j.sessions.map(x=>Date.parse(x.started)).filter(Boolean);console.log('sessions',j.sessions.length,'projects',j.projects.length,'profileKeys',Object.keys(j.profileKeys).length,'last30',t.filter(x=>x>Date.now()-30*864e5).length)})"
git ls-files | wc -l
ls -d docs/90-agent/records/task-* | wc -l
ls docs/90-agent/todo | wc -l
grep -L "^state: done" docs/90-agent/todo/*.md | wc -l
```

2. Write the failing test. In `tests/users-doc-scale.test.js`, the whole file:

```js
'use strict';
// design §2 (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md) and the
// 2026-11-24 workflow-users-first judgement, step 0: users.md says where the
// user comes in, the three jobs in order, what is not shown, how success is
// measured, and one `## Scale` row for every screen it lists — the numbers the
// design's `volume:` line takes (lib/situation.js entryProblem).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'docs', '02-architecture', 'users.md');
const text = () => fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
const section = (name) => {
    const parts = text().split('\n## ' + name + '\n');
    assert.equal(parts.length, 2, 'exactly one ## ' + name + ' section');
    return parts[1].split('\n## ')[0];
};
const SCALE_HEADER = '| screen | rows now | rows in a year | first-screen payload |';

test('users.md says where the user comes in, the three jobs in order, what is not shown, and how success is measured', () => {
    const entry = section('Entry');
    assert.match(entry, /#\/s\/<id>\/gate/);
    assert.match(entry, /`\/m`/);
    const jobs = section('Jobs').split('\n').filter((l) => /^\d+\. /.test(l));
    assert.equal(jobs.length, 3, 'three jobs, numbered in order');
    const hidden = section('Not shown').split('\n').filter((l) => l.startsWith('- '));
    assert.ok(hidden.length >= 2, 'at least two things not shown');
    const success = section('Success');
    assert.match(success, /\d+ s\b/, 'a time in seconds');
    assert.match(success, /\d+ (click|tap)/, 'a count of clicks or taps');
});

test('## Scale has the shared table header and one row per ## Screens entry, each with numbers and bytes', () => {
    const screens = section('Screens').split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).split(' (')[0].trim());
    assert.ok(screens.length > 0, 'no ## Screens entries');
    const scale = section('Scale');
    assert.ok(scale.includes(SCALE_HEADER), 'no Scale table header');
    const rows = scale.slice(scale.indexOf(SCALE_HEADER)).split('\n').slice(2)
        .filter((l) => l.startsWith('| '))
        .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    assert.deepEqual(rows.map((r) => r[0]), screens);
    for (const r of rows) {
        assert.equal(r.length, 4, r[0] + ' has four cells');
        assert.match(r[1], /\d/, r[0] + ': rows now');
        assert.match(r[2], /\d/, r[0] + ': rows in a year');
        assert.match(r[3], /\d+(,\d{3})* B\b/, r[0] + ': first-screen payload in bytes');
    }
    assert.match(scale, /^measured: /m, 'Scale says how the numbers were measured');
});

test('the navigation is named one way: the four top tabs, with the 11-18 side nav marked as replaced', () => {
    const t = text();
    assert.match(t, /the four tabs 現在, 工作, 檔案 and 回顧/);
    assert.match(t, /現在 · Sessions · 專案 · 花費 · 文件\)[^\n]*replaced/);
});
```

3. Run it and watch it fail:

```sh
cd F:/ymlab/fankeel && git add tests/users-doc-scale.test.js && node --test tests/users-doc-scale.test.js
```

Expected: three failures — `exactly one ## Entry section`, `exactly one ## Screens section` passes but `## Scale` is missing, and the nav regex finds no `replaced`.

4. Write the frontmatter and the Frame line. In `docs/02-architecture/users.md`, change the frontmatter line `last_verified: 2026-11-18` to:

```md
last_verified: 2026-11-24
```

In `docs/02-architecture/users.md`, directly after the `- Shell: …` bullet (line 16) and before `- Pane: …`, add this bullet:

```md
- Navigation: on this page "tabs" on the desktop always means the top bar's four tabs 現在, 工作, 檔案 and 回顧 (`TABS` in `station-ui/src/components/Shell.tsx`), with 偏好 behind the gear. The 11-18 decision's five-item side nav (現在 · Sessions · 專案 · 花費 · 文件) was replaced by these four tabs in the React station ([2026-11-18-station-rework.md](../03-decisions/2026-11-18-station-rework.md) keeps the decision as it was taken). 等你, Sessions, TODO and 回顧 are the phone page's own tabs at `/m`.
```

5. Write the four new sections. In `docs/02-architecture/users.md`, after the line `roles ↔ render.json: match` and before `## Screens`, add:

```md
## Entry

The one user runs many sessions at once and comes in four ways:

- From chat, on the desktop: a session at a gate prints the station's gate page, `http://127.0.0.1:28888/#/s/<id>/gate`, on a line of its own; the user clicks it to read the survey report, the design or the plan and answer there.
- From the station's home, 現在, when several sessions run: to see which one waits on them.
- From the phone, through the tailnet, at `/m`: 等你 opens first, and a gate is answered on its row or in the session's sheet.
- Inside Claude Code: the Pane overview of the session in front of them.

## Jobs

In this order, every time:

1. Find the session that waits on me and what it asks — 現在 or `/m` 等你, on the first screen.
2. Read what the gate rests on — the report, the plan or the mockup the link opens — enough to pick.
3. Answer — pick an option or type my own, and see that it was sent.

## Not shown

- The same session list drawn in full on more than one page: each set of data has one page that holds its full version (11-18 decision).
- Ended sessions on the first screen: 現在 and `/m` 等你 hold the sessions waiting or running, not all 950.
- A block whose purpose the user has to ask about (`docs/90-agent/reports/2026-11-24-station-history.md`, problem 5).
- A phone frame on a desktop task the user did not ask a phone for.

## Success

Targets, from the 11-18 decision's 30-second glance between tasks:

| job | done when |
|---|---|
| 1 find | the waiting session and its question are on the first screen 2 s after the page opens, with 0 scrolls at 1440×900 and at 390 wide |
| 2 read | from the chat link, the gate page shows the question and the report's first section 2 s after the click: 1 click |
| 3 answer | 1 click on the gate float or 1 tap on the `/m` row; 3 clicks at most from any other page (the `## Roles` row) |

Today the first screen waits on the whole 11,503,049 B pack of `## Scale`, so job 1 and job 2 miss their 2 s on this machine's data; a screen task over the design stage's threshold (200 rows or 500 KB) carries a `## Loading` section and a budget test.
```

6. Write `## Scale` at the end of the file. In `docs/02-architecture/users.md`, after the last `## Screens` bullet (`- Pane overview …`), add:

```md

## Scale

One row per screen in `## Screens`. `rows now` counts the largest list the screen holds; `first-screen payload` is the bytes it fetches before it shows anything, uncompressed. A design's `volume:` line takes its numbers from here.

| screen | rows now | rows in a year | first-screen payload |
|---|---|---|---|
| 現在 | 950 sessions across 32 projects | about 4,700 | 11,503,049 B — `/station/station-data.js`, fetched again every 3 s |
| 工作 | 950 sessions, the same pack | about 4,700 | 11,503,049 B — the same pack |
| 檔案 | 6,779 tracked files in this repo | about 42,800 | 11,503,049 B — the same pack, before the tree is read |
| 回顧 | 116 recorded tasks in this repo | about 2,000 | 11,503,049 B — the same pack, before `/station/spend` or `/station/review.json` |
| 偏好 | 23 profile keys | 23 | 11,503,049 B — the same pack |
| /m 等你 | 0 sessions at a gate | under 20, bounded by the sessions open at once | 19,765 B — `/station/mobile.json` |
| /m Sessions | 1 running task, 0 stopped | under 20, bounded by the sessions open at once | 19,765 B — `/station/mobile.json` |
| /m TODO | 57 open entries of 752 in this repo | about 5,600 entries, of them open under 200 | 5,245 B — `/station/todos.json?root=F:/ymlab/fankeel` |
| /m 回顧 | 40 finished tasks in `mobile.json`'s `done` | about 2,000 recorded tasks | 19,765 B — `/station/mobile.json` |
| /m session | 1 session; the longest transcript here is 5,231 lines | 1 session | 95,275 B — `/station/phone.json?id=c0702a43-56de-423a-a80e-d643fc089bec`, the 11-24 judgement's session |
| /m ☰ menu | 32 projects | 32 or a few more; projects are added by hand | 19,765 B — `/station/mobile.json` |
| Pane overview | 1 session | 1 session | 0 B over the network — the mod reads this machine's files |

measured: 2026-11-24 at bb829ffeb, against the station serving 127.0.0.1:28888.

- Sessions, projects, profile keys: `/station/station-data.js` parsed — `sessions` 950, `projects` 32, `profileKeys` 23; 310 sessions started in the last 30 days, so about 3,770 more a year.
- Bytes: `curl -s -o /dev/null -w "%{size_download}" <route>` per route, no gzip. The 11-24 judgement serialised the same pack offline at 10,131,018 B, 3,018,020 B gzipped.
- Files: `git ls-files | wc -l` is 6,779; 3,785 at the last commit before 2026-10-25, so about 3,000 more a month.
- Recorded tasks: `ls -d docs/90-agent/records/task-*` is 116, the first added 2026-11-02, about 5 a day.
- TODO: `ls docs/90-agent/todo` is 752, 349 at the last commit before 2026-10-25; 57 files have no `state: done`.
- Transcript: the largest `.jsonl` in this project's Claude Code folder, `wc -l`.
```

7. Run it and watch it pass, then the two neighbours that read the same page:

```sh
cd F:/ymlab/fankeel && node --test tests/users-doc-scale.test.js tests/users-doc.test.js && node scripts/docs-check.js
```

8. Commit:

```sh
cd F:/ymlab/fankeel && git add docs/02-architecture/users.md tests/users-doc-scale.test.js && git commit -m "docs: users.md entry, jobs, success and ## Scale (B1 task 1)"
```

## Task 2: `volume:`、`budget:` 與 `## Loading`，entryProblem 擋 mockup

**Files:**
- Modify: `lib/situation.js` — 加 `volumeOf`、門檻、`## Loading` 判斷與兩種拒絕，`entryProblem` 在 `mockup: none` 之後檢查；export `volumeOf`
- Modify: `skills/fankeel-design/direction.md` — Gate A 之後加 `## Volume, budget and Loading` 一節；`last_verified` 改 2026-11-24
- Test: `tests/situation-volume.test.js`
- Read: `hooks/guard.js` — `mockupSituationReason`（第 475-496 行）把 `entryProblem` 的字串去掉 `fankeel: ` 前綴後接在拒絕訊息裡
- Read: `tests/situation.test.js` — `CONFIRMED`、`ENTRY` fixture 的寫法，與會受影響的放行斷言（第 144-151 行）
- Read: `tests/guard-entry-lines.test.js` — `situation()` fixture（第 44 行）
- Read: `tests/guard-situation.test.js` — `CONFIRMED` fixture（第 45 行）
- Read: `tests/design-direction.test.js` — direction.md 的 header 與選項列數限制
- Read: `hooks/gate.js` — 第 228 行附近離開模式與多題呼叫的註解，只核對

**Interfaces:**
- Consumes: `docs/02-architecture/users.md` 的 `## Scale`（Task 1）— 只在 direction.md 與拒絕訊息裡以名字指向它，程式不讀它
- Produces: `volumeOf(designText: string) → { now: number, year: number, bytes: number } | null`（`lib/situation.js`，讀最後一個 `## Situation` 裡最後一行 `volume:`）；`entryProblem(designText, prompt)` 簽名不變，多兩種拒絕字串，開頭都是 `fankeel: design.md`

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡，照抄後跑測試。

1. Write the failing test. In `tests/situation-volume.test.js`, the whole file:

```js
'use strict';

// design §2 (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md) and the
// 2026-11-24 workflow-users-first judgement, task one: the 11-19 design wrote
// 12 rows for a first screen that carried 10 MB. Before a mockup, the last
// `## Situation` carries a measured `volume:` line, and past 200 rows or
// 500 KB design.md says how the screen loads (`## Loading`).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { entryProblem, volumeOf } = require('../lib/situation.js');

const ROOT = path.join(__dirname, '..');
const RULE = '`volume: now <rows> · year <rows> · payload <n> <B|KB|MB> — <how each number was measured>`';

const design = (lines, extra) => [
    '# design — x',
    '',
    '## Situation',
    '',
    'PM running several tasks, 30 seconds between them.',
    'Q1. 有沒有事卡在我身上？',
].concat(lines, [
    'confirmed: 首頁依急迫程度回答',
    'mockup: one · phone no — 使用者：「直接畫一張」',
    '',
    '## Use',
    '',
    '- When x, guest wants to y, so that z.',
]).join('\n') + (extra || '');
const SMALL = 'volume: now 12 · year 40 · payload 30 KB — counted in the fixture';
const BUDGET = 'budget: 首屏 1000 ms 內畫出，payload 不超過 200 KB';
const LOADING = '\n\n## Loading\n\n首屏只抓等你的列，其餘按頁讀：`GET /station/sessions?cursor=<c>&limit=50`。\n';

test('confirmed:, a well-formed mockup: and no volume: is refused, and the refusal states the rule', () => {
    const out = entryProblem(design([]), 'draw the now page');
    assert.equal(typeof out, 'string');
    assert.match(out, /^fankeel: design\.md/);
    assert.match(out, /no well-formed `volume:` line/);
    assert.ok(out.includes(RULE), 'the volume: shape');
    assert.ok(out.includes('`budget: <首屏預算的一句話>`'), 'the budget: shape');
    assert.ok(out.includes('`## Scale`'), 'where the numbers come from');
    assert.ok(out.includes('200 rows') && out.includes('500 KB') && out.includes('`## Loading`'), 'the threshold');
});

test('a small volume: lets the mockup go, with or without budget:', () => {
    assert.equal(entryProblem(design([SMALL, BUDGET]), 'draw the now page'), null);
    assert.equal(entryProblem(design([SMALL]), 'draw the now page'), null);
});

test('over 200 rows now or in a year with no ## Loading is refused; with it, the mockup goes', () => {
    for (const line of [
        'volume: now 950 · year 4,700 · payload 30 KB — station-data.js sessions',
        'volume: now 150 · year 201 · payload 30 KB — 150 today, 4 a day',
    ]) {
        const out = entryProblem(design([line, BUDGET]), 'draw the now page');
        assert.match(out, /over 200 rows or 500 KB/, line);
        assert.match(out, /no `## Loading` section/, line);
        assert.equal(entryProblem(design([line, BUDGET], LOADING), 'draw the now page'), null, line);
    }
});

test('over 500 KB with no ## Loading is refused; exactly 200 rows and 500 KB is not over', () => {
    const big = 'volume: now 12 · year 40 · payload 11,503,049 B — curl station-data.js';
    assert.match(entryProblem(design([big]), 'draw'), /no `## Loading` section/);
    assert.equal(entryProblem(design([big], LOADING), 'draw'), null);
    assert.equal(entryProblem(design(['volume: now 200 · year 200 · payload 500 KB — at the line']), 'draw'), null);
});

test('volumeOf reads rows and bytes; 1 KB is 1024 B and the middle dot may be U+30FB', () => {
    assert.deepEqual(volumeOf(design(['volume: now 950 · year 4,700 · payload 11,503,049 B — curl'])), { now: 950, year: 4700, bytes: 11503049 });
    assert.deepEqual(volumeOf(design(['volume: now 3 ・ year 9 ・ payload 1.5 MB — counted'])), { now: 3, year: 9, bytes: 1572864 });
    assert.deepEqual(volumeOf(design(['volume: now 0 · year 0 · payload 2 KB — empty today'])), { now: 0, year: 0, bytes: 2048 });
});

test('a volume: line with a word for a count, no unit, no how-measured, or outside the last Situation reads as null', () => {
    for (const line of [
        'volume: many sessions',
        'volume: now many · year 4700 · payload 1 MB — guess',
        'volume: now 950 · year 4700 · payload 11 — curl',
        'volume: now 950 · year 4700 · payload 11 MB',
        'volume: now 950 · year 4700 · payload 11 GB — curl',
    ]) {
        assert.equal(volumeOf(design([line])), null, line);
        assert.match(entryProblem(design([line]), 'draw'), /no well-formed `volume:` line/, line);
    }
    const old = design([SMALL]);
    const again = old + '\n\n## Situation\n\n誰：同一位 PM，重新確認。\nconfirmed: 重新確認\nmockup: one · phone no\n';
    assert.equal(volumeOf(again), null);
    assert.equal(volumeOf(''), null);
    assert.equal(volumeOf(undefined), null);
});

test('mockup: none and a missing mockup: still answer first; a sketch dispatch also needs volume:', () => {
    const none = design([]).replace('mockup: one · phone no — 使用者：「直接畫一張」', 'mockup: none · phone no');
    assert.match(entryProblem(none, 'draw'), /`mockup: none`/);
    const missing = design([]).replace('mockup: one · phone no — 使用者：「直接畫一張」\n', '');
    assert.match(entryProblem(missing, 'draw'), /`畫面草圖`/);
    const sketches = design([]).replace('mockup: one · phone no — 使用者：「直接畫一張」', 'mockup: sketches 4 layout · phone no');
    assert.match(entryProblem(sketches, 'direction sketch: A 時間軸 — 繞著時刻組織'), /no well-formed `volume:` line/);
});

test('direction.md writes the same two lines, the threshold and ## Loading, outside the two gates', () => {
    const text = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'direction.md'), 'utf8').replace(/\r\n/g, '\n');
    const sec = text.split('\n## Volume, budget and Loading\n')[1];
    assert.ok(sec, 'direction.md has a ## Volume, budget and Loading section');
    const body = sec.split('\n## ')[0];
    assert.ok(body.includes(RULE));
    assert.ok(body.includes('`budget: <首屏預算的一句話>`'));
    assert.ok(body.includes('`## Scale`') && body.includes('docs/02-architecture/users.md'));
    assert.match(body, /200 rows/);
    assert.match(body, /500 KB/);
    assert.ok(body.includes('`## Loading`'));
    assert.ok(body.includes('`entryProblem`'));
    assert.ok(text.indexOf('\n## Volume, budget and Loading\n') > text.indexOf('\n## Gate A: before anything is drawn\n'));
    assert.ok(text.indexOf('\n## Volume, budget and Loading\n') < text.indexOf('\n## The lines the answers become\n'));
});
```

2. Run it and watch it fail:

```sh
cd F:/ymlab/fankeel && git add tests/situation-volume.test.js && node --test tests/situation-volume.test.js
```

Expected: `volumeOf is not a function`, and the first test gets `null` where a string is asserted.

3. Write the check. In `lib/situation.js`, directly after `function entryLines(designText) { … }` (it ends at line 71) and before `function entryProblem`, add:

```js
// design §2 (task-20261124T130719) and the 2026-11-24 workflow-users-first
// judgement: the 11-19 design wrote 12 rows for a first screen that carried
// 10 MB every 3 s, because nothing asked how much data the screen holds.
// `volume:` sits above `confirmed:` in the last `## Situation`; past
// THRESHOLD, design.md also carries a `## Loading` section.
const SIZE = '(\\d[\\d,]*(?:\\.\\d+)?)\\s*(B|KB|MB)(?![A-Za-z])';
const VOLUME = new RegExp('^volume:\\s*now\\s+(\\d[\\d,]*)\\s*[·・]\\s*year\\s+(\\d[\\d,]*)\\s*[·・]\\s*payload\\s+' + SIZE + '\\s*—\\s*\\S');
const LOADING = /^##\s+Loading(?![A-Za-z])/;
const UNIT = { B: 1, KB: 1024, MB: 1024 * 1024 };
const THRESHOLD = { rows: 200, bytes: 500 * 1024 };
const VOLUME_RULE = ' Above `confirmed:` in the last `## Situation`, write `volume: now <rows> · year <rows> · payload <n> <B|KB|MB> — <how each number was measured>`'
    + ' and `budget: <首屏預算的一句話>`. Take the numbers from the `## Scale` table of docs/02-architecture/users.md;'
    + ' for a screen it does not list, measure them (count the rows, fetch the first screen\'s data and take its bytes), and ask the user only for a number nothing can measure.'
    + ' Over 200 rows (now or in a year) or 500 KB, design.md also needs a `## Loading` section: how the data is split, what the first screen fetches, and the API shape. Then dispatch.';

function volumeOf(designText) {
    const lines = (situationLines(designText) || []).map((l) => l.trim());
    const line = lines.filter((l) => l.startsWith('volume:')).pop();
    const m = line ? VOLUME.exec(line) : null;
    if (!m) return null;
    const num = (s) => Number(s.replace(/,/g, ''));
    return { now: num(m[1]), year: num(m[2]), bytes: Math.round(num(m[3]) * UNIT[m[4]]) };
}

function overThreshold(volume) {
    return Math.max(volume.now, volume.year) > THRESHOLD.rows || volume.bytes > THRESHOLD.bytes;
}

function hasLoading(designText) {
    return String(designText || '').split(/\r?\n/).some((l) => LOADING.test(l.trim()));
}

function volumeProblem(designText) {
    const volume = volumeOf(designText);
    if (!volume) {
        return 'fankeel: design.md\'s last `## Situation` has no well-formed `volume:` line, so nobody has said how much data this screen holds.' + VOLUME_RULE;
    }
    if (overThreshold(volume) && !hasLoading(designText)) {
        return 'fankeel: design.md says `volume: now ' + volume.now + ' · year ' + volume.year + ' · payload ' + volume.bytes + ' B` — over 200 rows or 500 KB — and has no `## Loading` section, so nothing says how this screen loads its data.' + VOLUME_RULE;
    }
    return null;
}
```

4. Call it from `entryProblem`. In `lib/situation.js`, in `entryProblem`, directly after the `if (mockup.kind === 'none') { … }` block and before `if (mockup.kind === 'sketches' && …`, add:

```js
    const volume = volumeProblem(designText);
    if (volume) return volume;
```

In `lib/situation.js`, replace the last line `module.exports = { situationProblem, situationQuestions, entryLines, entryProblem };` with:

```js
module.exports = { situationProblem, situationQuestions, entryLines, entryProblem, volumeOf };
```

5. Write the rule. In `skills/fankeel-design/direction.md`, change the frontmatter line `last_verified: 2026-11-19` to:

```md
last_verified: 2026-11-24
```

In `skills/fankeel-design/direction.md`, directly after the line `Away: take option one of every question and end the line below with \`離開中，照建議\`.` (line 66) and before `## The lines the answers become`, add:

```md
## Volume, budget and Loading

The 11-19 design wrote 12 rows for a first screen that carried 10 MB every 3 s; nothing asked how much data the screen holds. So before gate A goes out, above `confirmed:` in the last `## Situation`, the session writes two lines:

- `volume: now <rows> · year <rows> · payload <n> <B|KB|MB> — <how each number was measured>`
- `budget: <首屏預算的一句話>`

`now` and `year` count the rows of the largest list the screen holds, today and a year from now; `payload` is the bytes the first screen fetches before it shows anything, uncompressed. 1 KB is 1024 B. The numbers come from the `## Scale` table of `docs/02-architecture/users.md`, the row of the screen this task changes. A screen the table does not list is measured: count the rows on disk or in the station's data, fetch the first screen's route and take its bytes. The user is asked only for a number nothing can measure, and then inside the Situation confirmation, not as a question of its own: the confirmation shows both lines, so the user confirms the numbers with the situation.

Over 200 rows (now or in a year) or over 500 KB, design.md carries a `## Loading` section before the mockup: how the data is split (pages, a cursor, one block at a time), what the first screen fetches and how many bytes, and the API shape — the route, its parameters, what one response holds. `budget:` is one bare line directly under `## Situation` — not bold, not under another heading — and is what that task's plan tests: the plan task that owns it writes ``**Budget:** `<test file>` ``, that file is one of the task's `Test:` files, and it loads the largest volume and asserts the first-screen payload, and the time where it can be measured.

`lib/situation.js` `entryProblem` refuses a `fankeel:fankeel-mockup` dispatch, sketches included, while the last `## Situation` has no well-formed `volume:` line, or while it is over the threshold and design.md has no `## Loading`; the refusal states this rule.

```text
volume: now 950 · year 4,700 · payload 11,503,049 B — sessions in /station/station-data.js; year from 310 started in the last 30 days; bytes by curl
budget: 首屏 1000 ms 內畫出等你的列，payload 不超過 500 KB
```
```

6. Check the away line against the hook, without changing either file:

```sh
cd F:/ymlab/fankeel && sed -n 220,236p hooks/gate.js && sed -n 66p skills/fankeel-design/direction.md
```

If `hooks/gate.js` says a call with more than one question is not answered while away and direction.md:66 says every question takes option one, put one line in the report: `gate.js:228 vs direction.md:66 disagree — <the two sentences>`; the plan session opens the TODO.

7. Run it and watch it pass, with the direction tests beside it:

```sh
cd F:/ymlab/fankeel && node --test tests/situation-volume.test.js tests/design-direction.test.js tests/mockup-sketch.test.js
```

Then the three fixture files of `## Risks`. Once the index has added them to B1 (notes file), each gets its one `volume:` line and runs green; until then expect these to fail and name them in the report:

```sh
cd F:/ymlab/fankeel && node --test tests/situation.test.js tests/guard-entry-lines.test.js tests/guard-situation.test.js
```

8. Commit:

```sh
cd F:/ymlab/fankeel && git add lib/situation.js skills/fankeel-design/direction.md tests/situation-volume.test.js && git commit -m "feat: design needs a measured volume: and ## Loading before a mockup (B1 task 2)"
```

## Task 3: 三個既有測試的 fixture 補 `volume:` 行

**Files:**
- Modify: `tests/situation.test.js` — `CONFIRMED`（第 17-30 行）在 `confirmed:` 前加一行 `volume:`
- Modify: `tests/guard-entry-lines.test.js` — `situation()`（第 44 行）在 `confirmed:` 前加一行 `volume:`
- Modify: `tests/guard-situation.test.js` — `CONFIRMED`（第 45 行）在 `confirmed:` 前加一行 `volume:`
- Read: `.fankeel/build/task-20261124T130719/scratch/b1-fixture.js` — 這一步寫出的一次性改檔腳本，git 忽略、不 commit

**Interfaces:**
- Consumes: Task 2 的 `volumeOf` 格式 `volume: now <rows> · year <rows> · payload <n> <B|KB|MB> — <量法>`
- Produces: none

**Dispatch:** implementer, opus

1. 先看這三檔在 Task 2 之後紅在哪幾案：

   ```sh
   cd F:/ymlab/fankeel && node --test tests/situation.test.js tests/guard-entry-lines.test.js tests/guard-situation.test.js 2>&1 | grep -E "^# (pass|fail)"
   ```

   預期 fail 不為 0（Task 2 已 commit）。

2. 在三個 fixture 各加一行。先寫一次性腳本 `.fankeel/build/task-20261124T130719/scratch/b1-fixture.js`（內容如下，存成檔案，不 commit），再執行它：

```js
// .fankeel/build/task-20261124T130719/scratch/b1-fixture.js
const fs = require('fs');
const V = 'volume: now 12 · year 40 · payload 30 KB — fixture';
const edits = [
    // situation.test.js: CONFIRMED is an array of single-quoted lines
    ['tests/situation.test.js', "    'confirmed: 首頁依急迫程度回答三題',\n", "    '" + V + "',\n    'confirmed: 首頁依急迫程度回答三題',\n"],
    // guard-entry-lines.test.js:44: situation() joins an array
    ['tests/guard-entry-lines.test.js', "'confirmed: 對，照這樣']", "'" + V + "', 'confirmed: 對，照這樣']"],
    // guard-situation.test.js:45: CONFIRMED is one single-quoted string whose newlines are the two characters backslash and n
    ['tests/guard-situation.test.js', '\nconfirmed: 有沒有事卡在我身上\n', '\n' + V + '\nconfirmed: 有沒有事卡在我身上\n'],
];
for (const [file, from, to] of edits) {
    const text = fs.readFileSync(file, 'utf8');
    if (text.split(from).length !== 2) throw new Error(file + ': anchor not found exactly once');
    fs.writeFileSync(file, text.replace(from, to));
}
console.log('fixtures: 3 edited');
```

```sh
cd F:/ymlab/fankeel && node .fankeel/build/task-20261124T130719/scratch/b1-fixture.js && git diff --stat tests/
```

   `tests/situation.test.js:52` 的 replace 只拿掉 confirmed 那一行，`volume:` 留著，那一案仍是「沒有 confirmed」的拒絕，不受影響。

3. 跑三檔，全過：

   ```sh
   cd F:/ymlab/fankeel && node --test tests/situation.test.js tests/guard-entry-lines.test.js tests/guard-situation.test.js tests/situation-volume.test.js
   ```

4. Commit：

   ```sh
   git add tests/situation.test.js tests/guard-entry-lines.test.js tests/guard-situation.test.js
   git commit -m "test(situation): give the entry fixtures a volume: line"
   ```

## Coverage

| promise | task |
|---|---|
| `docs/02-architecture/users.md` 加入口、三件依序的事、不顯示什麼、成功條件（秒數或點擊數），以及 `## Scale`（現在幾列、一年後幾列、首屏資料量）；並把 users.md:16 和 11-18 的導覽用詞統一成一種說法。 | Task 1 |
| `skills/fankeel-design/direction.md` 規定 design.md 在 `confirmed:` 上方寫 `volume:` 與 `budget:`，超過 200 列或 500 KB 時再寫 `## Loading`。 | Task 2 |
| `lib/situation.js` 的 `entryProblem` 遇到沒有 `volume:` 的 design.md，或超過門檻卻沒有 `## Loading` 的，會拒絕派 mockup。 | Task 2 |
| `lib/plantasks.js` 的 lint 會標出缺少流程表的 plan，以及 budget 沒有對應任務的 plan。 | struck — group B2 (2026-11-24-todo-patrol-5-b2-plan-lint.md) owns `lib/plantasks.js` |
| `lib/shots.js` 的 `renderFileRefusal` 要求每一條被認領的流程都有 `walk F<n>: ok`。 | struck — group B2 (2026-11-24-todo-patrol-5-b2-plan-lint.md) owns `lib/shots.js` |
| 驗收：`tests/situation.test.js` 加一案（有 `confirmed:`、有合法的 `mockup:`、沒有 `volume:`，要被拒絕）；`tests/render-walk.test.js` 加一案（只有 `walk F1: ok`、跳過已認領的 F2，要被拒絕）；`tests/plantasks.test.js` 每種 lint 一案；`tests/users-doc.test.js` 斷言有 `## Scale`。 | Task 2 for the `volume:` case and Task 1 for `## Scale`, in the index's own files `tests/situation-volume.test.js` and `tests/users-doc-scale.test.js`; the render-walk and plantasks cases are group B2's |
| 三個既有 fixture 沒有 `volume:` 會被新拒絕擋下（B1 notes） | Task 3 |
