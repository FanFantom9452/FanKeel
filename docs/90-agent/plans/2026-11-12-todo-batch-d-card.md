---
status: design-intent
last_verified: 2026-11-12
---

# 任務卡留存與合成 Implementation Plan

**Goal:** 換站時把關卡回答檔一併提交，收工時把 land.md、context.md 與合成的 card.md 提交進 `docs/90-agent/records/task-<started>/`。
**Architecture:** `scripts/record.js` 的 `fileStageReport` 拆出一個多檔、一次 commit 的 `fileRecords`，換站時多帶回答檔；`lib/taskcard.js` 新增純函式 `stageRows`、`cardMd` 與讀取端 `cardInputs`（registry、`lib/handoff.js` 的 `answeredOf`、`lib/intercepts.js` 的 `summary`、git），`record.js` 的 `fileClosing` 寫卡並提交；`task.js land` 呼叫一次，`land.js clean` 在移除 worktree 前再呼叫一次，接住 `task.js land` 之後才寫的 land 報告與回答。A 組加的 registry 欄 `later`，由本組在 `scripts/task.js` 補上三處：重開任務清掉、接手複製、`note` 回報分開數（Task 1）。
**Tech Stack:** Node `>=22.13`，`node:test`，git CLI；無新依賴。
**Spec:** [2026-11-12-todo-batch-design.md](2026-11-12-todo-batch-design.md)

## Global Constraints

每份組 plan 照抄這一節，數值取自 `node scripts/map.js`、`CONTRIBUTING.md`、`package.json` 與測試：

- 執行環境 Node `>=22.13`（`package.json` 的 `engines`）；不加任何依賴。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`，只能反方向（`CONTRIBUTING.md:20`「Core logic」列）。
- 每支 hook 在每條路徑都 exit `0`，連自己的錯誤也是（`CONTRIBUTING.md:22`「Hooks」列）。
- 每個 export 出去的名字都要有東西 import 它，測試算數（`tests/source.test.js:144`）；新的測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。
- 每一站的規則區塊注入後要小於 `BLOCK_CAP = 2640` 字元（`lib/render.js:795`）。
- 新頁面在同一個變更裡補 `docs/README.md` 的索引列（`CONTRIBUTING.md:25`）；報告進 `docs/90-agent/reports`，參考頁進 `docs/90-agent/reference`（`.fankeel/map.md` filing）。
- 縮排：`lib/`、`hooks/`、`scripts/` 四個空白；測試檔沿用所在檔的縮排（新檔四個空白）。`lib/chartroom/` 沿用它自己的兩個空白。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；發版在 land，不在任何組的任務裡。
- Commit：`type: what changed`，60 字元以內（`lib/stages.js:219` `COMMIT`）。
- 被派出的 implementer 只跑自己任務的測試檔；整套由 parent 跑 `node scripts/suite.js --fast`。
- `READ_CAP = 1500`、`FILE_CAP = 3`（`lib/plantasks.js:387-388`）：`scripts/task.js` 有 2022 行，`Modify:` 一律帶行號範圍；每個任務最多三個 `Modify:`。
- CJK 字元直接寫進工具輸入，不轉義；暫存檔寫 brief 的 `scratch:` 目錄（`lib/render.js:677`），不寫系統暫存。

## Risks

- 每站「花費」在收工當下多半還沒有：`registry.spendOf` 的 `spend` 由 `hooks/leave.js` 在 session 結束才寫（`lib/registry.js:664-676`）— Task 2 — `stageCost` 先讀 `spend` 換成美元，沒有就退 `burnOf` 的 token 數（`<n>k tok`），兩者皆無寫 `—`；測試三種都覆蓋，卡上不假裝有金額。
- `moves` 只留最新 60 筆（`MAX_MOVES`，`lib/handoff.js:81-83` 已記為已知限制）— Task 2 — `stageRows` 只從 `moves` 算，超過 60 次換站的任務前段會少列；不處理，與 `lapOf` 同一限制。
- commit 清單靠 `Fankeel-Task: task-<started>` trailer（`lib/taskcard.js:18-19` 說一般 commit 也帶）— Task 2 — 沒帶 trailer 的 commit 不會列；`cardInputs` 在 merge 範圍內也用 `--grep` 篩，同一 checkout 裡鄰居的 commit 因此不會混入。implementer 先跑 `git log -3 --format=%B` 確認本 repo 的 commit 確實帶 trailer。
- `land.md` 與 land 的回答檔可能在 `task.js land` 之後才寫完 — Task 3 — `land.js clean` 在 `worktree remove` 之前再跑一次 `fileClosing`；內容沒變的檔印 `unchanged` 不再 commit，所以重跑不會多出空 commit。
- 自由文字（要求、回答、commit 主旨）可能含 `10:30` 這類字樣，違反「全檔不出現 `HH:MM`」— Task 2 — `cardMd` 最後把 `(\d{1,2}):(\d{2})` 的 ASCII 冒號換成 `∶`（U+2236），測試以含 `10:30` 的主旨驗證。
- 本組排在 A 組之後：`registry.laterOf` 與 `addNote` 的 `later: ` 分流是 A 組 Task 1 的產物（索引共用介面表 `registry 欄 later`）— Task 1 — implementer 先 `grep -n laterOf lib/registry.js` 確認已在；不在就停下回報，不自己補。
- `task.js start --route` 若不接受完整七站 — Task 3 — implementer 先讀 `scripts/task.js:598-610` 的 route 處理；`FULL_ROUTE` 就是 `lib/stages.js:492` 的七站，照理接受。

## Task 1: 換站時一併提交關卡回答檔

**Files:**
- Modify: `scripts/record.js` — `fileStageReport` 拆出 `fileRecords`（多檔、一次 commit、內容未變印 `unchanged`），`fileStageReport` 多收 `answer`
- Modify: `scripts/task.js:928-1180` — `cmdStage` 記下離開那站的回答檔路徑，傳給 `fileStageReport`；`cmdTask` 重開任務時 `later` 與 `notes` 一起清（`:1114`）；`cmdNote` 的 `later: ` 備註另回一行，不印 `n of 5 kept`（`:1177`）
- Modify: `scripts/task.js:1435-1495` — `cmdAdopt` 接手時 `later` 與 `notes` 一起複製（`:1486`）
- Read: `lib/handoff.js` — `answerPath(root, data, stage, lap)`、`handoffPath`，檔名 `<stage>[-<lap>]-answer.md`
- Read: `lib/sensitive.js` — `readList`、`redact`，遮罩照舊
- Read: `lib/registry.js` — `readSession(root, id)`（測試用；共用介面表 `lib/registry.js 既有匯出`）、`laterOf(data) → string[]`、`addNote` 把 `later: ` 寫進 `later`（A 組 Task 1，共用介面表 `registry 欄 later`）
- Read: `tests/task.test.js:497-524` — `adopt` 的測試寫法
- Read: `tests/bucket-fallback.test.js:75-103` — 既有呼叫 `fileStageReport({ projectRoot, report, slug, stage })` 不帶 `answer`，回傳仍要含 `records: wrote docs/records — not declared` 那行
- Read: `tests/stage-record.test.js` — fixture 寫法（`repo()`、`task()`、`answerGate`）
- Read: `tests/gate-answered.js` — `answerGate(dir, args)`
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/record-answer.test.js`

**Interfaces:**
- Consumes: `answerPath(root, data, stage, lap) → string | null`（`lib/handoff.js`）；`registry.readSession(root, id)`（`lib/registry.js`，測試用）；`registry.laterOf(data) → string[]`（A 組，索引共用介面表 `registry 欄 later`）
- Produces: `task.js note "later: …"` 回 `fankeel — noted for land. <n> in later.`，一般備註照舊 `fankeel — noted. <n> of 5 kept.`；`task.js task` 清掉 `later`，`adopt` 複製 `later`。`fileStageReport({ projectRoot, report, answer, slug, stage }) → string | null`，`answer` 可省略；回傳每個檔一行 `record: <rel> committed` / `record: <rel> written, not committed — <why>.` / `record: <rel> unchanged`，無檔可交時 `null`。`fileRecords({ projectRoot, slug, files: [{ src, name }], message }) → string[]`（`record.js` 內部，Task 2 使用，不 export）。

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test。在 `tests/record-answer.test.js` 寫：

In `tests/record-answer.test.js`:

```js
'use strict';

// docs/90-agent/plans/2026-11-12-todo-batch-design.md §4 留存: a stage change
// files the stage's gate answer beside its report, in the same commit.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');
const registry = require('../lib/registry.js');
const { handoffPath, answerPath } = require('../lib/handoff.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const ANSWER = JSON.stringify({ questions: [{ question: '往下走嗎？' }], answers: { '往下走嗎？': 'Go (Recommended)' } }) + '\n';

const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function repo() {
    const dir = tmp('fankeel-record-answer-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');
    return dir;
}

function task(dir, args) {
    answerGate(dir, args);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

function leave(dir, stage, { report = true, answer = true } = {}) {
    const d = registry.readSession(dir, A);
    if (report) {
        const file = handoffPath(dir, d, stage);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, '一句話：' + stage + '\n');
    }
    if (answer) {
        const file = answerPath(dir, d, stage);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, ANSWER);
    }
}

test('stage <next> commits the report and its answer in one commit', () => {
    const dir = repo();
    task(dir, ['start', '--session', A, '--task', 'x']);
    task(dir, ['stage', 'design', '--session', A]);
    leave(dir, 'design');
    const out = task(dir, ['stage', 'plan', '--session', A]);
    const slug = path.basename(path.dirname(handoffPath(dir, registry.readSession(dir, A), 'design')));
    const rels = ['docs/records/' + slug + '/design.md', 'docs/records/' + slug + '/design-answer.md'];
    for (const rel of rels) assert.match(out, new RegExp('^record: ' + rel.replace(/[.]/g, '\\.') + ' committed$', 'm'));
    assert.deepEqual(git(dir, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort(), rels.slice().sort());
    assert.match(git(dir, 'log', '-1', '--format=%s'), /^docs: task-\d{8}T\d{6} design conclusion$/);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, ...rels[1].split('/')), 'utf8')).answers, { '往下走嗎？': 'Go (Recommended)' });
});

test('a second visit files <stage>-2.md and <stage>-2-answer.md', () => {
    const dir = repo();
    task(dir, ['start', '--session', A, '--task', 'x']);
    task(dir, ['stage', 'design', '--session', A]);
    leave(dir, 'design');
    task(dir, ['stage', 'plan', '--session', A]);
    task(dir, ['stage', 'design', '--session', A]);
    leave(dir, 'design');
    const out = task(dir, ['stage', 'plan', '--session', A]);
    assert.match(out, /^record: docs\/records\/task-\d{8}T\d{6}\/design-2\.md committed$/m);
    assert.match(out, /^record: docs\/records\/task-\d{8}T\d{6}\/design-2-answer\.md committed$/m);
});

test('an answer with no report is filed alone', () => {
    const dir = repo();
    task(dir, ['start', '--session', A, '--task', 'x']);
    task(dir, ['stage', 'design', '--session', A]);
    leave(dir, 'design', { report: false });
    const out = task(dir, ['stage', 'plan', '--session', A]);
    assert.match(out, /^record: docs\/records\/task-\d{8}T\d{6}\/design-answer\.md committed$/m);
    assert.doesNotMatch(out, /design\.md committed/);
});

// The batch index's 共用介面 row `registry 欄 later`: the three places in task.js that handle `notes` handle `later` too.
test('later: counted on its own, carried by adopt, cleared by a new task', () => {
    const dir = repo();
    const B = 'bbbbbbbb-1111-2222-3333-444444444444';
    task(dir, ['start', '--session', A, '--task', 'x']);
    assert.match(task(dir, ['note', 'one', '--session', A]), /^fankeel — noted\. 1 of 5 kept\.$/m);
    assert.match(task(dir, ['note', 'later: 在手機上按一次', '--session', A]), /^fankeel — noted for land\. 1 in later\.$/m);
    assert.match(task(dir, ['note', 'two', '--session', A]), /^fankeel — noted\. 2 of 5 kept\.$/m);

    task(dir, ['adopt', A, '--session', B]);
    const mine = registry.readSession(dir, B);
    assert.deepEqual(registry.laterOf(mine), ['在手機上按一次']);
    assert.deepEqual(mine.notes, ['one', 'two']);

    task(dir, ['task', 'another', '--session', B]);
    const after = registry.readSession(dir, B);
    assert.equal(after.later, undefined, 'a new task drops what the old one left for later');
    assert.equal(after.notes, undefined);
});
```

2. Run it and watch it fail：

```
node --test tests/record-answer.test.js
```

3. Write the minimal implementation。在 `scripts/record.js` 把 671-694 行的 `fileStageReport` 整段換成下面兩個函式（註解保留原本 662-670 行那段，接在後面）：

In `scripts/record.js`, replacing `fileStageReport` (lines 671-694):

```js
// The files of `files` that exist, copied masked to `<records>/<slug>/<name>`
// and committed together with one `git commit -o`, so whatever else is staged
// stays staged. A file whose copy matches what is committed already is said
// `unchanged` and makes no commit. One line per file; [] when none existed.
// Never throws.
function fileRecords({ projectRoot, slug, files, message }) {
    const present = [];
    for (const f of files) {
        if (!f || !f.src) continue;
        try { present.push({ name: f.name, text: fs.readFileSync(f.src, 'utf8') }); } catch (e) { /* not written: nothing to file */ }
    }
    if (!present.length) return [];
    const list = sensitive.readList(projectRoot);
    if (list.error) return ['record: not copied — .fankeel/sensitive.txt could not be read (' + list.error + '), so nothing could be masked against it.'];
    const rels = [];
    try {
        for (const p of present) {
            const rel = recordsRel(projectRoot) + '/' + slug + '/' + p.name;
            const file = path.join(projectRoot, ...rel.split('/'));
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, sensitive.redact(p.text, list.words, {}));
            rels.push(rel);
        }
    } catch (e) {
        return ['record: not copied — ' + ((e && e.code) || 'write failed') + '.'];
    }
    const note = undeclaredLine(projectRoot);
    const tail = note ? [note] : [];
    const git = (args) => execFileSync('git', ['-C', projectRoot, ...args], { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', timeout: 15000, windowsHide: true });
    try {
        git(['add', '--', ...rels]);
        const changed = new Set(git(['diff', '--cached', '--name-only', '--relative', '--', ...rels]).split(/\r?\n/).filter(Boolean));
        const moved = rels.filter((r) => changed.has(r));
        if (moved.length) git(['commit', '-o', '-m', message + '\n\n' + moved.map((r) => '- ' + r + ', masked').join('\n'), '--', ...moved]);
        return rels.map((r) => 'record: ' + r + (changed.has(r) ? ' committed' : ' unchanged')).concat(tail);
    } catch (e) {
        try { git(['reset', '-q', '--', ...rels]); } catch (e2) { /* best effort */ }
        const why = String((e && (e.stderr || e.message)) || e).trim().split(/\r?\n/)[0];
        return rels.map((r) => 'record: ' + r + ' written, not committed — ' + (why || 'git failed') + '.').concat(tail);
    }
}

// The stage just left: its report and, when `answer` is given, its gate's
// answer file, in one commit. Null when neither was written.
function fileStageReport({ projectRoot, report, answer, slug, stage }) {
    const files = [report, answer].filter(Boolean).map((src) => ({ src, name: path.basename(src) }));
    const lines = fileRecords({ projectRoot, slug, files, message: 'docs: ' + slug + ' ' + stage + ' conclusion' });
    return lines.length ? lines.join('\n') : null;
}
```

4. 在 `scripts/task.js` 的 `cmdStage`：948 行 `let leaving = null;` 下加一行，983 行換成同時記回答檔，1054 行的呼叫多傳 `answer`：

In `scripts/task.js:928-1180`, below `let leaving = null;` (line 948):

```js
    let leavingAnswer = null;
```

In `scripts/task.js:928-1180`, replacing line 983:

```js
        if (d.stage && d.stage !== name) {
            leaving = handoffPath(root, d, d.stage);
            leavingAnswer = require('../lib/handoff.js').answerPath(root, d, d.stage);
        }
```

In `scripts/task.js:928-1180`, replacing the call on line 1054:

```js
            const filed = require('./record.js').fileStageReport({ projectRoot, report: leaving, answer: leavingAnswer, slug: path.basename(path.dirname(leaving)), stage: from });
```

5. Write the `later` handling in `scripts/task.js`。`cmdTask` 的 `delete d.notes;`（1114 行）下加一行：

In `scripts/task.js:928-1180`, below `delete d.notes;` (line 1114):

```js
        delete d.later;
```

In `scripts/task.js:928-1180`, replacing the `return` of `cmdNote` (line 1177):

```js
    // A `later: ` note went to `later` (lib/registry.js addNote), so the count of five says nothing about it.
    if (/^later:\s*/.test(text.trim())) return 'fankeel — noted for land. ' + registry.laterOf(data).length + ' in later.';
    return 'fankeel — noted. ' + registry.notesOf(data).length + ' of ' + registry.MAX_NOTES + ' kept.';
```

In `scripts/task.js:1435-1495`, below `if (source.notes) data.notes = source.notes;` (line 1486):

```js
    if (registry.laterOf(source).length) data.later = registry.laterOf(source);
```

6. Run it and watch it pass，連同既有的換站、`adopt` 與 `later` 測試：

```
node --test tests/record-answer.test.js tests/stage-record.test.js tests/bucket-fallback.test.js tests/task.test.js tests/registry-later.test.js
```

7. Commit：`feat: stage change files the gate answer, later kept`

## Task 2: 合成 card.md 並在 task.js land 提交

**Files:**
- Modify: `lib/taskcard.js` — 新增 `stageRows`、`cardMd`、`cardInputs` 與內部 `span`、`stageCost`、`tasksOf`、`treeLines`
- Modify: `scripts/record.js` — 新增並 export `fileClosing`；`show` 印卡片路徑
- Modify: `scripts/task.js:1747-1794` — `cmdLand` 在記下 integration 後呼叫 `fileClosing`，行接在回傳字串後
- Read: `lib/handoff.js` — `dirFor`、`handoffPath`、`answerPath`、`contextPath`、`answeredOf(root, data) → [{ stage, question, answer, stale, lead }]`
- Read: `lib/intercepts.js` — `summary(root, { task }) → { total, byRule: [{ hook, rule, n, decisions }], recent, error? }`
- Read: `lib/registry.js` — `spendOf(data, stage)`、`burnOf(data, stage)`（共用介面表 `lib/registry.js 既有匯出`；`lib/taskcard.js:8` 已 require 它）
- Read: `lib/prices.js` — `costOf(models) → { usd, priced, unpriced, estimated }`
- Read: `lib/docs.js` — `bucketFor(root, 'records').rel`
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/card-md.test.js`

**Interfaces:**
- Consumes: `fileRecords({ projectRoot, slug, files, message }) → string[]`（Task 1，`scripts/record.js` 內部）；`answeredOf`、`summary`、`spendOf`、`burnOf`、`costOf` 如 Read 所列。
- Produces（`lib/taskcard.js`）：`stageRows(data, end: number) → [{ stage, date: 'YYYY-MM-DD', minutes: number, cost: string, report: '<stage>[-<lap>].md' }]`；`cardInputs(root, gitDir, sessionId, data, run?) → { task, ask, decisions: [{ stage, question, answer }], tasks: number | null, rows, intercepts, commits: [{ sha, subject }], files: string[] }`；`cardMd(inputs) → string`，形狀即索引共用介面表的 `card.md`，卡頭第三行 `總耗時：<span>　拆出任務：<n> 個 | 無`。
- Produces（`scripts/record.js`）：`fileClosing({ root, projectRoot, sessionId, data }) → string[]`，把 `<handoff dir>/card.md` 寫好，連同 `land.md`、land 回答檔、`context.md` 交 `fileRecords`，commit 主旨 `docs: task-<started> task card`。

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test。

In `tests/card-md.test.js`:

```js
'use strict';

// docs/90-agent/plans/2026-11-12-todo-batch-design.md §4 合成與時間: card.md
// in the shape the batch index's 共用介面 table fixes, dates and spans only.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { stageRows, cardMd, cardInputs } = require('../lib/taskcard.js');
const { fileClosing } = require('../scripts/record.js');
const { dirFor } = require('../lib/handoff.js');

const T0 = Date.parse('2026-11-12T01:00:00.000Z');
const M = 60000;
const DATA = {
    task: '任務卡測試',
    started: '2026-11-12T01:00:00.000Z',
    route: ['survey', 'design', 'plan', 'build', 'land'],
    moves: [['survey', T0], ['design', T0 + 12 * M], ['plan', T0 + 57 * M], ['design', T0 + 87 * M], ['plan', T0 + 95 * M], ['build', T0 + 100 * M], ['land', T0 + 195 * M]],
    burn: { survey: [1000, 41000] },
    spend: { design: { requests: 3, models: {} } },
    land: { integration: 'keep', at: new Date(T0 + 203 * M).toISOString() },
    record: { fields: { ask: '收工時留一張卡' } },
};
const toMin = (s) => { const m = /^(?:(\d+)h)?(\d+)m$/.exec(s); return Number(m[1] || 0) * 60 + Number(m[2]); };
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

test('stageRows: one row per visit, laps named like the handoffs, minutes to the next move', () => {
    const rows = stageRows(DATA, Date.parse(DATA.land.at));
    assert.deepEqual(rows.map((r) => r.report), ['survey.md', 'design.md', 'plan.md', 'design-2.md', 'plan-2.md', 'build.md', 'land.md']);
    assert.deepEqual(rows.map((r) => r.minutes), [12, 45, 30, 8, 5, 95, 8]);
    assert.equal(rows[0].date, '2026-11-12');
    assert.equal(rows[0].cost, '40k tok');
    assert.equal(rows[1].cost, '$0.00');
    assert.equal(rows[3].cost, '—', 'a later visit of a stage carries no figure of its own');
    assert.equal(rows[5].cost, '—');
});

test('cardMd: the sections in order, the table shape, no HH:MM, the spans add up to the head', () => {
    const text = cardMd({
        task: DATA.task, ask: '收工 10:30 前', tasks: 3,
        decisions: [{ stage: 'design', question: '照這個切分嗎？', answer: 'Go (Recommended)' }],
        rows: stageRows(DATA, Date.parse(DATA.land.at)),
        intercepts: { total: 2, byRule: [{ hook: 'guard', rule: 'away-hold', n: 2, decisions: { ask: 2 } }], recent: [] },
        commits: [{ sha: 'abc1234', subject: 'feat: lands at 10:30' }],
        files: ['lib/taskcard.js', 'scripts/record.js', 'tests/card-md.test.js'],
    });
    const lines = text.split('\n');
    assert.equal(lines[0], '# 任務卡：任務卡測試');
    const heads = lines.filter((l) => l.startsWith('## '));
    assert.deepEqual(heads, ['## 要求', '## 決定', '## 各站', '## 攔截', '## Commit', '## 檔案']);
    assert.ok(lines.includes('| 站 | 日期 | 耗時 | 花費 | 報告 |'));
    assert.ok(lines.includes('| design | 2026-11-12 | 8m | — | [design-2.md](design-2.md) |'));
    assert.ok(lines.includes('| build | 2026-11-12 | 1h35m | — | [build.md](build.md) |'));
    assert.doesNotMatch(text, /\d{1,2}:\d{2}/);
    const head = /^總耗時：(\S+)　拆出任務：3 個$/m.exec(text);
    assert.ok(head, 'the head line');
    const spans = lines.filter((l) => /^\| [a-z]+ \| \d{4}-\d{2}-\d{2} \|/.test(l)).map((l) => toMin(l.split(' | ')[2]));
    assert.equal(spans.reduce((a, b) => a + b, 0), toMin(head[1]));
    assert.match(text, /^- 共 2 次$/m);
    assert.match(text, /^- guard away-hold：2 次$/m);
    assert.match(text, /^- `abc1234` feat: lands at 10∶30$/m);
    assert.match(text, /^- lib\/\n  - `taskcard\.js`$/m);
});

test('cardInputs: answers, the plan count, this task\'s intercepts and its commits', () => {
    const dir = tmp('fankeel-card-md-');
    const hand = dirFor(dir, DATA);
    fs.mkdirSync(hand, { recursive: true });
    fs.writeFileSync(path.join(hand, 'design-answer.md'), JSON.stringify({ questions: [{ question: '照這個切分嗎？' }], answers: { '照這個切分嗎？': 'Go (Recommended)' } }));
    fs.writeFileSync(path.join(hand, 'plan-2.md'), 'docs/plans/x.md — 4 tasks\n');
    const log = path.join(dir, '.fankeel', 'build', 'intercepts');
    fs.mkdirSync(log, { recursive: true });
    const row = (task) => JSON.stringify({ at: '2026-11-12T02:00:00.000Z', hook: 'guard', rule: 'away-hold', decision: 'ask', task });
    fs.writeFileSync(path.join(log, '2026-11-12.jsonl'), [row('task-20261112T010000'), row('task-20261112T010000'), row('task-other')].join('\n') + '\n');
    const asked = [];
    const run = (where, args) => {
        asked.push(args);
        if (args.includes('--merges')) return '';
        if (args[0] === 'branch') return '';
        if (args.includes('--name-only')) return 'lib/taskcard.js\n\nscripts/record.js\nlib/taskcard.js\n';
        return 'abc1234\tfeat: card\n';
    };
    const got = cardInputs(dir, dir, 'aaaaaaaa-1111', DATA, run);
    assert.equal(got.ask, '收工時留一張卡');
    assert.deepEqual(got.decisions, [{ stage: 'design', question: '照這個切分嗎？', answer: 'Go (Recommended)' }]);
    assert.equal(got.tasks, 4);
    assert.equal(got.intercepts.total, 2);
    assert.deepEqual(got.commits, [{ sha: 'abc1234', subject: 'feat: card' }]);
    assert.deepEqual(got.files, ['lib/taskcard.js', 'scripts/record.js']);
    assert.ok(asked.some((a) => a[0] === 'log' && a[1] === 'HEAD' && a.includes('--grep=Fankeel-Task: task-20261112T010000')), 'no merge, no branch: HEAD, by trailer');
});

test('fileClosing: card.md and context.md committed together; a second run is unchanged', () => {
    const dir = tmp('fankeel-card-md-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');
    const hand = dirFor(dir, DATA);
    fs.mkdirSync(hand, { recursive: true });
    fs.writeFileSync(path.join(hand, 'context.md'), '- 一條事實\n');
    const first = fileClosing({ root: dir, projectRoot: dir, sessionId: 'aaaaaaaa-1111', data: DATA });
    assert.ok(first.includes('record: docs/records/task-20261112T010000/card.md committed'), first.join('\n'));
    assert.ok(first.includes('record: docs/records/task-20261112T010000/context.md committed'));
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'docs: task-20261112T010000 task card');
    assert.match(fs.readFileSync(path.join(dir, 'docs', 'records', 'task-20261112T010000', 'card.md'), 'utf8'), /^# 任務卡：任務卡測試$/m);
    const again = fileClosing({ root: dir, projectRoot: dir, sessionId: 'aaaaaaaa-1111', data: DATA });
    assert.ok(again.includes('record: docs/records/task-20261112T010000/card.md unchanged'), again.join('\n'));
});
```

2. Run it and watch it fail：

```
node --test tests/card-md.test.js
```

3. Write the minimal implementation。`lib/taskcard.js` 頂端 require 區（第 11 行 `worktreeOf` 之後）加三行：

In `lib/taskcard.js`, after line 11:

```js
const handoff = require('./handoff.js');
const intercepts = require('./intercepts.js');
const prices = require('./prices.js');
```

4. 在 `lib/taskcard.js` 的 `if (require.main === module)`（163 行）之前加：

In `lib/taskcard.js`, above `if (require.main === module)`:

```js
// docs/90-agent/plans/2026-11-12-todo-batch-design.md §4: card.md, committed at land. Dates and spans only —
// no clock time (docs/03-decisions/2026-10-30-weekly-facets.md:23, kept by the user's 2026-11-12 design answer).
const stampOf = (data) => String((data && data.started) || '').replace(/[-:]/g, '').slice(0, 15);
const flat = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

// `n` minutes as the card writes them: `<n>m` under an hour, `<h>h<m>m` from one.
function span(n) {
    return n < 60 ? n + 'm' : Math.floor(n / 60) + 'h' + (n % 60) + 'm';
}

// What a stage cost: `spend` priced (hooks/leave.js writes it at session end), else the tokens `burn` measured, else —.
function stageCost(data, stage) {
    const s = registry.spendOf(data, stage);
    if (s) {
        const usd = prices.costOf(s.models).usd + (s.subagents && s.subagents.models ? prices.costOf(s.subagents.models).usd : 0);
        return '$' + usd.toFixed(2);
    }
    const t = registry.burnOf(data, stage);
    return t ? Math.round(t / 1000) + 'k tok' : '—';
}

// One row per visit in `moves`; a visit runs to the next move, the last one to `end`. Minutes are rounded per row,
// so the head's total, their sum, always agrees with the table. A stage's figure sits on its first visit only.
function stageRows(data, end) {
    const moves = (Array.isArray(data && data.moves) ? data.moves : [])
        .filter((m) => Array.isArray(m) && typeof m[0] === 'string' && Number.isFinite(m[1]));
    const base = data && Number.isInteger(data.lapped) && data.lapped > 0 ? data.lapped : 0;
    const visits = {};
    return moves.map((m, i) => {
        const to = i + 1 < moves.length ? moves[i + 1][1] : (Number.isFinite(end) ? end : m[1]);
        visits[m[0]] = (visits[m[0]] || 0) + 1;
        const lap = base + visits[m[0]];
        return {
            stage: m[0],
            date: new Date(m[1]).toISOString().slice(0, 10),
            minutes: Math.max(0, Math.round((to - m[1]) / 60000)),
            cost: visits[m[0]] === 1 ? stageCost(data, m[0]) : '—',
            report: m[0] + (lap > 1 ? '-' + lap : '') + '.md',
        };
    });
}

// How many tasks the plan stage's last report says it split into (`<plan> — <n> tasks`, fankeel-plan's Output).
function tasksOf(root, data) {
    if (!Array.isArray(data.route) || !data.route.includes('plan')) return null;
    let text = '';
    try { text = fs.readFileSync(handoff.handoffPath(root, data, 'plan'), 'utf8'); } catch (e) { return null; }
    const m = /—\s*(\d+)\s*tasks?\b/.exec(text);
    return m ? Number(m[1]) : null;
}

// Paths as a nested list: directories `name/`, files in backticks, both sorted.
function treeLines(paths) {
    const top = {};
    for (const p of paths) {
        let node = top;
        for (const part of p.split('/')) node = node[part] = node[part] || {};
    }
    const out = [];
    const walk = (node, depth) => {
        for (const name of Object.keys(node).sort()) {
            const kids = node[name];
            const leaf = !Object.keys(kids).length;
            out.push('  '.repeat(depth) + '- ' + (leaf ? '`' + name + '`' : name + '/'));
            if (!leaf) walk(kids, depth + 1);
        }
    };
    walk(top, 0);
    return out;
}

// Everything the card says, read once. `root` holds the registry and the handoffs, `gitDir` the history.
// Commits are this task's by its trailer: within the merge where there is one, else its branch, else HEAD.
function cardInputs(root, gitDir, sessionId, data, run = git) {
    const d = data || {};
    const landAt = d.land ? Date.parse(d.land.at) : NaN;
    const stamp = stampOf(d);
    let commits = [];
    let files = [];
    if (stamp) {
        const merge = mergeOf(gitDir, sessionId, d, run);
        const left = merge ? null : leftoverOf(gitDir, d, sessionId, run);
        const rev = merge ? merge.sha + '^1..' + merge.sha : left.branch ? left.name : 'HEAD';
        const key = '--grep=Fankeel-Task: task-' + stamp;
        commits = (run(gitDir, ['log', rev, '--no-merges', '--reverse', '--fixed-strings', key, '--format=%h%x09%s']) || '')
            .split(/\r?\n/).filter((l) => l.includes('\t'))
            .map((l) => ({ sha: l.slice(0, l.indexOf('\t')), subject: l.slice(l.indexOf('\t') + 1) }));
        files = [...new Set((run(gitDir, ['log', rev, '--no-merges', '--fixed-strings', key, '--name-only', '--format=']) || '')
            .split(/\r?\n/).map((s) => s.trim()).filter(Boolean))].sort();
    }
    const fields = d.record && d.record.fields;
    return {
        task: typeof d.task === 'string' && d.task ? d.task : sessionId,
        ask: fields && typeof fields.ask === 'string' && fields.ask ? fields.ask : (typeof d.task === 'string' ? d.task : ''),
        decisions: handoff.answeredOf(root, d).map((a) => ({ stage: a.stage, question: a.question, answer: a.answer })),
        tasks: tasksOf(root, d),
        rows: stageRows(d, Number.isFinite(landAt) ? landAt : Date.now()),
        intercepts: stamp ? intercepts.summary(root, { task: 'task-' + stamp }) : { total: 0, byRule: [], recent: [] },
        commits,
        files,
    };
}

// The card, in the shape the 2026-11-12 batch index's 共用介面 table fixes. An ASCII colon between digits
// becomes ∶ (U+2236) last, so no free text a user or a commit wrote puts an HH:MM on the card.
function cardMd(c) {
    const none = '無';
    const total = c.rows.reduce((s, r) => s + r.minutes, 0);
    const out = ['# 任務卡：' + flat(c.task), '', '總耗時：' + span(total) + '　拆出任務：' + (c.tasks == null ? none : c.tasks + ' 個'), ''];
    out.push('## 要求', '', flat(c.ask) || none, '', '## 決定', '');
    if (c.decisions.length) for (const d of c.decisions) out.push('- ' + d.stage + '：' + flat(d.question) + ' → ' + flat(d.answer));
    else out.push('- ' + none);
    out.push('', '## 各站', '', '| 站 | 日期 | 耗時 | 花費 | 報告 |', '|---|---|---|---|---|');
    for (const r of c.rows) out.push('| ' + r.stage + ' | ' + r.date + ' | ' + span(r.minutes) + ' | ' + r.cost + ' | [' + r.report + '](' + r.report + ') |');
    out.push('', '## 攔截', '');
    const i = c.intercepts || { total: 0, byRule: [] };
    if (i.error) out.push('- 讀不到攔截紀錄：' + flat(i.error));
    else {
        out.push('- 共 ' + i.total + ' 次');
        for (const g of i.byRule) out.push('- ' + g.hook + ' ' + g.rule + '：' + g.n + ' 次');
    }
    out.push('', '## Commit', '');
    if (c.commits.length) for (const k of c.commits) out.push('- `' + k.sha + '` ' + flat(k.subject));
    else out.push('- ' + none);
    out.push('', '## 檔案', '', ...(c.files.length ? treeLines(c.files) : ['- ' + none]));
    return out.join('\n').replace(/(\d{1,2}):(\d{2})/g, '$1∶$2') + '\n';
}
```

5. 在 `lib/taskcard.js` 把 165 行的 export 換成：

In `lib/taskcard.js`, replacing the `module.exports` line:

```js
module.exports = { cardOf, linesOf, find, cardFor, settled, persist, stageRows, cardInputs, cardMd };
```

6. 在 `scripts/record.js`：第 25 行 `taskcard` 之後加 `const handoff = require('../lib/handoff.js');`，在 Task 1 的 `fileStageReport` 之後加 `fileClosing`，`show` 改成多印卡片路徑，export 加 `fileClosing`：

In `scripts/record.js`, after line 25:

```js
const handoff = require('../lib/handoff.js');
```

In `scripts/record.js`, below `fileStageReport`:

```js
// docs/90-agent/plans/2026-11-12-todo-batch-design.md §4: at land, the card is written beside the handoffs and
// filed with land's report, its answer and context.md, in one commit. `task.js land` runs it and `land.js clean`
// runs it again, so a land report written after the first run still lands. Never throws.
function fileClosing({ root, projectRoot, sessionId, data }) {
    try {
        const dir = handoff.dirFor(root, data);
        if (!dir) return ['record: card not written — the record has no task directory.'];
        const card = path.join(dir, 'card.md');
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(card, taskcard.cardMd(taskcard.cardInputs(root, projectRoot, sessionId, data)));
        const files = [handoff.handoffPath(root, data, 'land'), handoff.answerPath(root, data, 'land'), handoff.contextPath(root, data), card]
            .filter(Boolean).map((src) => ({ src, name: path.basename(src) }));
        const slug = path.basename(dir);
        return fileRecords({ projectRoot, slug, files, message: 'docs: ' + slug + ' task card' });
    } catch (e) {
        return ['record: card not written — ' + String((e && e.message) || e).split(/\r?\n/)[0]];
    }
}
```

In `scripts/record.js`, replacing `show` (lines 697-704):

```js
// station-74: the same card the station draws for a finished task, by task or session id, and where its
// committed card.md is, once land has filed one.
function show(opts, id) {
    if (!id) fail('record.js show <task|session id> [--root <dir>] [--json]');
    const root = opts.root ? path.resolve(opts.root) : registry.rootFor({ cwd: process.cwd(), session: opts.session });
    const hit = taskcard.find(root, id);
    if (!hit) fail('No task or session matches ' + id + ' under ' + root);
    const card = taskcard.cardOf(root, hit.sessionId, hit.data);
    if (opts.json) return process.stdout.write(JSON.stringify(card, null, 2) + '\n');
    const stamp = String((hit.data && hit.data.started) || '').replace(/[-:]/g, '').slice(0, 15);
    const rel = recordsRel(root) + '/task-' + stamp + '/card.md';
    const filed = stamp && fs.existsSync(path.join(root, ...rel.split('/'))) ? ['任務卡：' + rel] : [];
    process.stdout.write(taskcard.linesOf(card).concat(filed).join('\n') + '\n');
}
```

In `scripts/record.js`, replacing the `module.exports` line:

```js
module.exports = { parse, problems, appendUnder, fileStageReport, fileClosing, homePattern, closeLines };
```

7. 在 `scripts/task.js` 的 `cmdLand`：1791 行 scratch 那段 `}` 之後、1793 行 `return` 之前加，並把 `closing` 接在回傳字串最後：

In `scripts/task.js:1747-1794`, between the scratch block and the `return`:

```js
    // docs/90-agent/plans/2026-11-12-todo-batch-design.md §4: land's report, its answer, context.md and the
    // card it composes go into the task's records directory now. Said, never blocking.
    let closing = '';
    try {
        closing = require('./record.js').fileClosing({ root, projectRoot, sessionId: id, data }).map((l) => NL + l).join('');
    } catch (e) { closing = NL + 'record: card not written — ' + e.message; }
```

In `scripts/task.js:1747-1794`, replacing the `return` on line 1793:

```js
    return 'fankeel — land: ' + (landedOn ? 'direct (already on ' + landedOn + ', nothing to merge)' : verb) + (opts.push === true ? ', push' : opts.push === false ? ', no push' : '') + reds + asBase + swept + closing;
```

8. Run it and watch it pass，連同既有卡片與換站測試：

```
node --test tests/card-md.test.js tests/taskcard.test.js tests/record-answer.test.js tests/stage-record.test.js
```

9. Commit：`feat: land composes and commits card.md`

## Task 3: land.js clean 補交，survey 到 land 的端到端測試

**Files:**
- Modify: `scripts/land.js` — `clean` 在移除 worktree 前先跑 `fileClosing`，印出非 `unchanged` 的行
- Read: `lib/registry.js` — `readSession(root, id)`（測試用；共用介面表 `lib/registry.js 既有匯出`）
- Read: `lib/docs.js` — `projectRootsFor(root, projects, warn)`
- Read: `lib/handoff.js` — `handoffPath`、`answerPath`、`contextPath`
- Read: `tests/gate-answered.js` — `answerGate(dir, args)`
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/card-route-e2e.test.js`

**Interfaces:**
- Consumes: `fileClosing({ root, projectRoot, sessionId, data }) → string[]`（Task 2，`scripts/record.js` export；Task 2 寫這個檔，所以本任務照這裡的簽名用，不另列 `Read:`）；`fileStageReport` 帶 `answer`（Task 1）；`registry.readSession(root, id)`（測試用）。
- Produces: `land.js clean` 的輸出在原有行之前多出 `record: <rel> committed` 等行；無新 export。

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test。

In `tests/card-route-e2e.test.js`:

```js
'use strict';

// docs/90-agent/plans/2026-11-12-todo-batch-design.md §4 測試: a task walked
// from survey to land leaves card.md, every stage's report and answer in its
// records directory; the card has no HH:MM, and its spans add up to its head.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');
const registry = require('../lib/registry.js');
const { handoffPath, answerPath, contextPath } = require('../lib/handoff.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const LAND = path.join(__dirname, '..', 'scripts', 'land.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const SPANS = [12, 45, 30, 95, 20, 8];
const M = 60000;

const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const toMin = (s) => { const m = /^(?:(\d+)h)?(\d+)m$/.exec(s); return Number(m[1] || 0) * 60 + Number(m[2]); };

function run(script, dir, args) {
    answerGate(dir, args);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [script, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

function put(file, text) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

const answer = (stage) => JSON.stringify({ questions: [{ question: stage + ' 往下走嗎？' }], answers: { [stage + ' 往下走嗎？']: 'Go (Recommended)' } }) + '\n';

test('survey to land: the records directory holds the card, every report and every answer', () => {
    const dir = tmp('fankeel-card-e2e-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');

    run(TASK, dir, ['start', '--session', A, '--task', '端到端任務卡', '--route', ROUTE.join(',')]);
    for (let i = 0; i + 1 < ROUTE.length; i++) {
        const d = registry.readSession(dir, A);
        put(handoffPath(dir, d, ROUTE[i]), '一句話：' + ROUTE[i] + (ROUTE[i] === 'plan' ? '\n\ndocs/plans/x.md — 2 tasks\n' : '\n'));
        put(answerPath(dir, d, ROUTE[i]), answer(ROUTE[i]));
        run(TASK, dir, ['stage', ROUTE[i + 1], '--session', A]);
    }

    // Fixed move times, raw like tests/gate-answered.js: six spans, then land runs to `task.js land`'s own now.
    const file = path.join(dir, '.fankeel', 'sessions', A + '.json');
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    let at = Date.now() - 300 * M;
    raw.moves = ROUTE.map((s, i) => { const m = [s, at]; at += (SPANS[i] || 0) * M; return m; });
    fs.writeFileSync(file, JSON.stringify(raw) + '\n');

    const d = registry.readSession(dir, A);
    const stamp = 'task-' + d.started.replace(/[-:]/g, '').slice(0, 15);
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a\n');
    git(dir, 'add', 'a.txt');
    git(dir, 'commit', '-q', '-m', 'feat: a at 10:30', '-m', 'Fankeel-Task: ' + stamp);
    put(handoffPath(dir, d, 'land'), '一句話：land\n');
    put(answerPath(dir, d, 'land'), answer('land'));
    put(contextPath(dir, d), '- 一條事實\n');

    const out = run(TASK, dir, ['land', 'keep', '--session', A]);
    const rec = path.join(dir, 'docs', 'records', stamp);
    assert.match(out, new RegExp('^record: docs/records/' + stamp + '/card\\.md committed$', 'm'), out);
    for (const s of ROUTE.slice(0, -1)) {
        assert.ok(fs.existsSync(path.join(rec, s + '.md')), s + '.md');
        assert.ok(fs.existsSync(path.join(rec, s + '-answer.md')), s + '-answer.md');
    }
    for (const n of ['land.md', 'land-answer.md', 'context.md', 'card.md']) assert.ok(fs.existsSync(path.join(rec, n)), n);
    assert.equal(git(dir, 'status', '--porcelain', '--', 'docs/records'), '', 'everything filed is committed');

    const card = fs.readFileSync(path.join(rec, 'card.md'), 'utf8');
    assert.match(card, /^# 任務卡：端到端任務卡$/m);
    assert.doesNotMatch(card, /\d{1,2}:\d{2}/);
    const head = /^總耗時：(\S+)　拆出任務：2 個$/m.exec(card);
    assert.ok(head, card);
    const rows = card.split('\n').filter((l) => /^\| [a-z]+ \| \d{4}-\d{2}-\d{2} \|/.test(l));
    assert.deepEqual(rows.map((l) => l.split(' | ')[0].slice(2)), ROUTE);
    assert.deepEqual(rows.slice(0, -1).map((l) => toMin(l.split(' | ')[2])), SPANS);
    assert.equal(rows.map((l) => toMin(l.split(' | ')[2])).reduce((a, b) => a + b, 0), toMin(head[1]));
    assert.match(card, /^- design：design 往下走嗎？ → Go \(Recommended\)$/m);
    assert.match(card, /^- `[0-9a-f]{7,}` feat: a at 10∶30$/m);
    assert.match(card, /^- `a\.txt`$/m);
});

test('land.js clean files a land report rewritten after task.js land', () => {
    const dir = tmp('fankeel-card-e2e-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');
    run(TASK, dir, ['start', '--session', A, '--task', 'x', '--route', 'survey,land']);
    run(TASK, dir, ['stage', 'land', '--session', A]);
    const d = registry.readSession(dir, A);
    put(handoffPath(dir, d, 'land'), '一句話：第一版\n');
    run(TASK, dir, ['land', 'keep', '--session', A]);
    put(handoffPath(dir, d, 'land'), '一句話：第二版\n');
    const out = run(LAND, dir, ['clean', '--session', A]);
    assert.match(out, /^record: docs\/records\/task-\d{8}T\d{6}\/land\.md committed$/m, out);
    assert.doesNotMatch(out, /card\.md unchanged/, 'unchanged files are not said');
    assert.match(git(dir, 'show', 'HEAD:docs/records/task-' + d.started.replace(/[-:]/g, '').slice(0, 15) + '/land.md'), /第二版/);
});
```

2. Run it and watch it fail（第一個測試在 Task 1、2 落地後應已過，第二個在本任務的 `land.js` 改動前失敗）：

```
node --test tests/card-route-e2e.test.js
```

3. Write the minimal implementation。在 `scripts/land.js` 的 `scratchLine` 之後加 `closingLines`，`clean` 的 `const lines = …`（116 行）換成先收卡片行：

In `scripts/land.js`, below `scratchLine`:

```js
// docs/90-agent/plans/2026-11-12-todo-batch-design.md §4: land's report and answer may be written after
// `task.js land` filed the card, so they are filed again here, while the worktree holding them still exists.
// Only what changed is said.
function closingLines(root, sessionId, data) {
    if (!data) return [];
    try {
        const docs = require('../lib/docs.js');
        const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], () => {})[0] || root;
        return require('./record.js').fileClosing({ root, projectRoot, sessionId, data }).filter((l) => !/ unchanged$/.test(l));
    } catch (e) {
        return ['record: card not refiled — ' + oneLine(e.message)];
    }
}
```

In `scripts/land.js`, replacing line 116 in `clean`:

```js
    const lines = closingLines(root, sessionId, at.data).concat(procLines(root, at.data, at.where));
```

4. Run it and watch it pass，連同既有 land 測試：

```
node --test tests/card-route-e2e.test.js tests/land.test.js tests/land-clean-procs.test.js
```

5. Commit：`feat: land.js clean refiles the task card`

## Coverage

| promise | task |
|---|---|
| 留存：換站時（scripts/task.js:1043）除報告外，一併提交該站的關卡回答檔；收工時補提交 land.md 與 context.md，都進 docs/90-agent/records/task-<started>/。 | Task 1（回答檔）、Task 2（land.md、context.md 於 `task.js land`）、Task 3（`land.js clean` 補交） |
| 合成：`task.js land` 之後寫 card.md 並提交。卡片列要求、決定、拆出的任務數、每站一列（站名、日期、耗時、花費、報告連結）、攔截次數（lib/intercepts.js）、commit 清單、檔案樹。 | Task 2 |
| 時間只寫日期與每站耗時，不寫幾點幾分（使用者 2026-11-12 design 決定，延續 docs/03-decisions/2026-10-30-weekly-facets.md:23）。 | Task 2 |
| 索引共用介面 `registry 欄 later`：`scripts/task.js` 重開任務清 `later`、接手複製 `later`、`n of 5 kept` 只數 `notes`。 | Task 1 |
| 測試：一個從 survey 走到 land 的測試任務收工後，records 目錄有 card.md、每站報告與回答；card.md 不含 `HH:MM` 形狀的時刻；卡上的每站耗時加總等於卡頭的總耗時。 | Task 3 |
