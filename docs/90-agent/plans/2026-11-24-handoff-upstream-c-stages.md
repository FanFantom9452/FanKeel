---
status: design-intent
task: task-20261123T160542
---

# 換手對回上游 — C stages Implementation Plan

**Goal:** 任務的 TODO 引了判決時，survey、design、verify 三站離開前要看得到報告對回了上游，第一站的 read first 直接列出上游原文。
**Architecture:** `scripts/task.js` 在 `foundRefusal` 旁加 `upstreamRefusal`，用 group A 的 `lib/upstream.js` `sources` 找出判決，再依離開的站讀該站報告（survey 的 `reads:`、design.md 的 `upstream:` 行與 reply 檔、verify 的上游表）；`cmdStage` 在往前走時兩個檢查都跑。`lib/render.js` 的 `readFirst` 在沒有上一站報告且 entry 有 `todo` 時，改列 `sources` 的每個路徑，判決在前、原話其次、TODO 最後。
**Tech Stack:** Node >= 22.13（`package.json` `engines`），只用 `node:` 內建模組，無相依套件；測試用 `node:test`。
**Spec:** [2026-11-24-handoff-upstream-design.md](2026-11-24-handoff-upstream-design.md)
**Planned at:** 3694bbd92

上游：TODO「換手｜細節一層層流失」（`docs/90-agent/todo/handoff-5.md`）。index：[2026-11-24-handoff-upstream-index.md](2026-11-24-handoff-upstream-index.md)，本組是 C stages，依賴 A。

## Global Constraints

- `package.json`：`"engines": { "node": ">=22.13" }`，沒有 `dependencies`；不得新增套件。
- 每個檔開頭 `'use strict';`；`scripts/` 與 `lib/` 用 4 格縮排（`scripts/task.js`、`lib/render.js` 現況），新測試檔照 `tests/todo-found.test.js` 用 4 格。
- `scripts/task.js` 有 2378 行，超過 `READ_CAP`（1500，`lib/plantasks.js`）：只改 `:1017-1067` 這一段。
- 拒絕用 `fail(<text>)`（印到 stdout、exit 1），在 `cmdStage` 進 `registry.update` 鎖之前，和 `foundRefusal`（`scripts/task.js:1061-1067`）同一處；鎖裡面不能 `fail`（`scripts/task.js:1069-1073` 的註解）。
- 只有往前走才檢查：沿用 `:1063-1064` 的 `preRoute.indexOf(name) > preRoute.indexOf(pre.stage)` 條件，往回與 `down` 不擋。
- `hooks/brief.js` 不能丟例外（hooks 每條路都 exit 0，`.fankeel/map.md` hooks 列）：`lib/render.js` 呼叫 `sources` 時 catch，失敗就當沒有上游。
- Brain brief 不得超過 `BRIEF_MAX`（`lib/render.js` 匯出，`tests/brief.test.js:639` 用 `sizeAtReference(text) <= BRIEF_MAX` 斷言）。
- 測試只跑自己的檔：`node --test tests/task-upstream.test.js`；task.js 的 CLI 測試照 `tests/todo-found.test.js:18-23` 的 `task()`：`answerGate` 再 `execFileSync`，`--claude-dir` 與 `CLAUDE_CONFIG_DIR` 指到 tmp 下的 `cfg`。
- 不碰 `lib/stages.js`、`hooks/gate.js`、`lib/stagegate.js`、`docs/90-agent/reference/enforcement.md`（鄰居 session `ac20971e` 正在改）。
- 印出的字照 index `## 共用介面`：`fankeel — survey not left: reads: misses <path>`、`fankeel — design not left: no upstream: line`、`fankeel — design not left: upstream: reply <path> not found`、`fankeel — verify not left: no upstream table`。

## Risks

- `lib/upstream.js` 的 `sources` 怎麼解析 TODO 裡的 markdown 連結（相對 TODO 檔，如 `docs/90-agent/todo/ask-4.md:9` 的 `../judgements/…`）由 group A 決定 — Task 1、Task 2 的 fixture 都靠它 — Task 1 第 4 步在 `refused` 測試仍失敗時對 fixture 跑 `node scripts/upstream.js sources --todo demo-1 --root <fixture>`，要印出 `judgement docs/90-agent/judgements/2026-11-23-demo-rule.md 108`；不是的話照 A 的實際寫法改 fixture 的連結，不改 `sources`。
- 既有測試裡用 `--todo` 開任務、而 TODO 正好引了判決的，會在離開 survey／design／verify 時被新檢查擋下 — Task 1 — 第四步跑 `node --test tests/todo-found.test.js tests/brief.test.js`，並 `grep -l -- "'--todo'" tests/*.test.js` 逐檔看 fixture 的 TODO 有沒有 `judgements/` 連結。
- 第一站 brief 多了上游幾行，可能把 brain brief 推過 `BRIEF_MAX` — Task 2 — 測試斷言 `sizeAtReference(text) <= BRIEF_MAX`。
- design 在 session 內跑、沒有寫 design.md 時，有上游的任務會被擋在 design（報告不存在視同沒有 `upstream:` 行）— Task 1 — 這是 spec §6 要的行為；拒絕訊息最後一行指出要寫的報告路徑。

## Task 1: 三站離開時對上游的檢查

**Files:**
- Modify: `scripts/task.js:1017-1067` — `foundRefusal` 之後加 `readPath`、`lastUpstreamLine`、`upstreamRefusal`；`cmdStage` 的 `:1065` 改成兩個檢查都跑
- Read: `lib/upstream.js` — group A 的 `sources(root, todoIds)`
- Read: `lib/handoff.js` — `readsOf(file)`（`:831`）、`handoffPath`、`baseFor`
- Read: `lib/registry.js` — `todosOf(data)`（`:1462`）
- Read: `tests/todo-found.test.js` — `task()`、`report()` 的寫法
- Read: `tests/gate-answered.js` — `answerGate`
- Read: `lib/docs.js` — `projectRootsFor`（`scripts/task.js` 已經 require 成 `docs`）
- Modify: `docs/90-agent/plans/2026-11-24-handoff-upstream-c-stages-notes.md` — 只在第 4 步有 fixture 被擋、要記給別組時才建立
- Test: `tests/task-upstream.test.js`

**Interfaces:**
- Consumes: `lib/upstream.js` `sources(root, todoIds) → { index: [{ id, file }], judgements: [{ file, number }], words: [{ file, from, to }] }`（group A，index `## 共用介面`）
- Produces: survey 報告的上游檢查、design.md 的 `upstream:` 行、verify 報告的上游表（index `## 共用介面` 三列，group D 照它寫 skill）；`upstreamRefusal(root, data, next) → string | null`（只在 `scripts/task.js` 內用）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 新檔 `tests/task-upstream.test.js`：

In `tests/task-upstream.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-24-handoff-upstream-design.md §5-§7: a task whose
// TODO cites judgements leaves survey, design and verify only once the stage's
// report shows the upstream was read, compared, and checked row by row.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const { handoffPath } = require('../lib/handoff.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-5050-4050-8050-505050505050';
const JUDGEMENT = 'docs/90-agent/judgements/2026-11-23-demo-rule.md';
const TODO_FILE = 'docs/90-agent/todo/demo-1.md';

function task(dir, args) {
    answerGate(dir, args, A);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--session', A, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

// A project whose TODO demo-1 cites judgement 108 (cites: false leaves the link out).
function project(route, cites) {
    const dir = tmp('fankeel-task-upstream-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', '90-agent', 'todo'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', '90-agent', 'judgements'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 },
        { path: 'docs/90-agent/todo', role: 'todo' },
        { path: 'docs/90-agent/judgements', role: 'report' }] }));
    fs.writeFileSync(path.join(dir, JUDGEMENT), '# 108 — 示範判決\n\n不採用「一題多選、每張圖一個選項」。\n');
    const link = cites === false ? '' : '- 現行：[2026-11-23-demo-rule](../judgements/2026-11-23-demo-rule.md)（判決 108）。\n\n';
    fs.writeFileSync(path.join(dir, TODO_FILE),
        '---\nlabel: demo\ntitle: 示範｜有上游\nstate: ready\n---\n\n' + link
        + '使用者原話（2026-11-23）：\n「不要一題多選」\n\n完成條件：示範。\n');
    task(dir, ['start', '--task', 'check upstream', '--route', route, '--todo', 'demo-1']);
    return dir;
}

function report(dir, stage, text) {
    const file = handoffPath(dir, registry.readSession(dir, A), stage);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

function refused(dir, args, re) {
    assert.throws(() => task(dir, args), (e) => re.test(String(e.stdout) + String(e.stderr)));
}

const SURVEY_OK = '# Survey\n\nreads:\n- ' + JUDGEMENT + ' — 判決 108\n- ' + TODO_FILE + ' — the TODO\n\n';

function atDesign() {
    const dir = project('survey,design,plan');
    report(dir, 'survey', SURVEY_OK);
    task(dir, ['stage', 'design']);
    return dir;
}

const UPSTREAM_LINE = 'upstream: cold read: 0 MISSING, 0 CHANGED, 0 bad cite — scratch/reply-1.md';

test('survey is not left while its reads: block misses a judgement the TODO cites', () => {
    const dir = project('survey,design,plan');
    report(dir, 'survey', '# Survey\n\nreads:\n- ' + TODO_FILE + ' — the TODO\n\n');
    refused(dir, ['stage', 'design'], new RegExp('^fankeel — survey not left: reads: misses ' + JUDGEMENT + '$', 'm'));
    assert.equal(registry.readSession(dir, A).stage, 'survey');
});

test('survey with no report at all misses every judgement', () => {
    const dir = project('survey,design,plan');
    refused(dir, ['stage', 'design'], /^fankeel — survey not left: reads: misses /m);
});

test('survey leaves once reads: names the judgement, backticked or not', () => {
    const dir = project('survey,design,plan');
    report(dir, 'survey', '# Survey\n\nreads:\n- `' + JUDGEMENT + '` — 判決 108\n\n');
    assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
    assert.equal(registry.readSession(dir, A).stage, 'design');
});

test('design is not left without an upstream: line', () => {
    const dir = atDesign();
    report(dir, 'design', '# Design\n\nno line here.\n');
    refused(dir, ['stage', 'plan'], /^fankeel — design not left: no upstream: line$/m);
    assert.equal(registry.readSession(dir, A).stage, 'design');
});

test('an upstream: line inside a fence is quoted evidence, not the line', () => {
    const dir = atDesign();
    fs.mkdirSync(path.join(dir, 'scratch'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'scratch', 'reply-1.md'), 'clean\n');
    report(dir, 'design', '# Design\n\n```\n' + UPSTREAM_LINE + '\n```\n');
    refused(dir, ['stage', 'plan'], /^fankeel — design not left: no upstream: line$/m);
});

test('design is not left when the upstream: line names a reply that is not there', () => {
    const dir = atDesign();
    report(dir, 'design', '# Design\n\n' + UPSTREAM_LINE + '\n');
    refused(dir, ['stage', 'plan'], /^fankeel — design not left: upstream: reply scratch\/reply-1\.md not found$/m);
});

test('design leaves once the upstream: line and its reply are there', () => {
    const dir = atDesign();
    fs.mkdirSync(path.join(dir, 'scratch'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'scratch', 'reply-1.md'), 'clean\n');
    report(dir, 'design', '# Design\n\n' + UPSTREAM_LINE + '\n');
    assert.match(task(dir, ['stage', 'plan']), /^fankeel — design to plan/m);
    assert.equal(registry.readSession(dir, A).stage, 'plan');
});

test('verify is not left without the upstream table, and leaves with it', () => {
    const dir = project('verify,audit');
    report(dir, 'verify', '# Verify\n\nall green.\n');
    refused(dir, ['stage', 'audit'], /^fankeel — verify not left: no upstream table$/m);
    assert.equal(registry.readSession(dir, A).stage, 'verify');
    report(dir, 'verify', '# Verify\n\n| 上游 path:行 | 證據 |\n|---|---|\n| ' + JUDGEMENT + ':3 | tests/x.test.js:10 |\n');
    assert.match(task(dir, ['stage', 'audit']), /^fankeel — verify to audit/m);
});

test('a TODO that cites no judgement holds no stage', () => {
    const dir = project('survey,design,plan', false);
    report(dir, 'survey', '# Survey\n\nnothing to read.\n');
    task(dir, ['stage', 'design']);
    report(dir, 'design', '# Design\n\nno line here.\n');
    assert.match(task(dir, ['stage', 'plan']), /^fankeel — design to plan/m);
});

test('going back from design is not held by a missing upstream: line', () => {
    const dir = atDesign();
    report(dir, 'design', '# Design\n\nno line here.\n');
    task(dir, ['stage', 'survey']);
    assert.equal(registry.readSession(dir, A).stage, 'survey');
});
```

2. Run it and watch it fail:

```sh
node --test tests/task-upstream.test.js
```

Expected: the six tests that call `refused` fail (`Missing expected exception`); the other four pass already.

3. Write the implementation. In `scripts/task.js`, directly after `foundRefusal` ends (the `}` at `:1044`), add:

In `scripts/task.js`, after `foundRefusal`:

```js
// handoff-5 (docs/90-agent/plans/2026-11-24-handoff-upstream-design.md §5-§7):
// when the task's TODO cites judgements, survey, design and verify are left only
// once their report shows the upstream was read (survey's `reads:` names every
// judgement), compared (design's `upstream:` line, and the reply file it names)
// or checked row by row (verify's `| 上游 path:行 | 證據 |` table). Null for every
// other stage, a task naming no TODO, and a TODO citing no judgement. A report
// not written yet misses all of it, as an empty one would.
const UPSTREAM_STAGES = ['survey', 'design', 'verify'];
const UPSTREAM_TABLE = /^\|\s*上游 path:行\s*\|\s*證據\s*\|\s*$/m;
const COLD_READ = /cold read: \d+ MISSING, \d+ CHANGED/;

// A `reads:` line's path: the part before ` — `, backticks and a trailing
// `:<line>` or `:<from>-<to>` taken off.
const readPath = (r) => String(r).split(' — ')[0].replace(/`/g, '').trim()
    .replace(/\\/g, '/').replace(/:\d+(?:-\d+)?$/, '');

// The last `upstream: ` line outside a ``` or ~~~ fence, read as lib/handoff.js
// lastMarked reads `fanout:` (await-27: a fenced line is quoted evidence).
function lastUpstreamLine(text) {
    let fence = null;
    let found = null;
    for (const line of String(text).split(/\r?\n/)) {
        const f = /^ {0,3}(`{3,}|~{3,})/.exec(line);
        if (f) {
            if (!fence) fence = f[1];
            else if (f[1][0] === fence[0] && f[1].length >= fence.length && !line.trim().slice(f[1].length).trim()) fence = null;
            continue;
        }
        if (!fence && line.startsWith('upstream: ')) found = line.trim();
    }
    return found;
}

const UPSTREAM_HINT = {
    survey: 'List each judgement under the `reads:` block of',
    design: 'Run the upstream cold read (scripts/upstream.js brief, then tally) and put `upstream: <its cold read: line> — <reply path>` above the gate block of',
    verify: 'Add the `| 上游 path:行 | 證據 |` table, one row per judgement rule and per line of the user\'s words, to',
};

function upstreamRefusal(root, data, next) {
    if (!UPSTREAM_STAGES.includes(data.stage)) return null;
    const ids = registry.todosOf(data);
    if (!ids.length) return null;
    const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
    const up = require('../lib/upstream.js').sources(projectRoot, ids);
    if (!up.judgements.length) return null;
    const report = handoffPath(root, data, data.stage);
    if (!report) return null;
    const base = baseFor(root, data);
    let text = '';
    try { text = fs.readFileSync(report, 'utf8'); } catch (e) {
        if (!e || e.code !== 'ENOENT') throw e;
    }
    const gaps = [];
    if (data.stage === 'survey') {
        const read = require('../lib/handoff.js').readsOf(report).map(readPath);
        for (const j of up.judgements) {
            if (!read.some((p) => p === j.file || p.endsWith('/' + j.file))) gaps.push('reads: misses ' + j.file);
        }
    } else if (data.stage === 'design') {
        const line = lastUpstreamLine(text);
        const cut = line ? line.lastIndexOf(' — ') : -1;
        const reply = cut === -1 ? '' : line.slice(cut + 3).replace(/`/g, '').trim();
        if (!line || !COLD_READ.test(line) || !reply) gaps.push('no upstream: line');
        else {
            const at = path.isAbsolute(reply) ? [reply] : [base, projectRoot, root].map((r) => path.resolve(r, reply));
            if (!at.some((f) => fs.existsSync(f))) gaps.push('upstream: reply ' + reply + ' not found');
        }
    } else if (!UPSTREAM_TABLE.test(text)) {
        gaps.push('no upstream table');
    }
    if (!gaps.length) return null;
    return gaps.map((g) => 'fankeel — ' + data.stage + ' not left: ' + g)
        .concat([UPSTREAM_HINT[data.stage] + ' ' + posix(path.relative(base, report)) + ', then run `stage ' + next + '` again.'])
        .join(NL);
}
```

Then in `cmdStage`, the line at `:1065`:

In `scripts/task.js`, inside `cmdStage`, replace `const loose = foundRefusal(root, pre, name);` with:

```js
        const loose = foundRefusal(root, pre, name) || upstreamRefusal(root, pre, name);
```

4. Run it and watch it pass. If the `refused` tests still fail, `sources` is not finding the fixture's judgement (Risks, first line): print the fixture directory from `project()` once and run

```sh
node scripts/upstream.js sources --todo demo-1 --root <that directory>
```

It must print `judgement docs/90-agent/judgements/2026-11-23-demo-rule.md 108`; when it does not, change the fixture's link to the form group A reads, not `sources`. Then the two suites whose fixtures leave stages with `--todo` or `found:`:

```sh
node --test tests/task-upstream.test.js
node --test tests/todo-found.test.js tests/brief.test.js
grep -l -- "'--todo'" tests/*.test.js
```

Every file the grep lists: open its fixture TODO and confirm it has no `judgements/` link; one that does is another group's file: name it, and the stage it now stops at, in `docs/90-agent/plans/2026-11-24-handoff-upstream-c-stages-notes.md`.

5. Commit:

```sh
git add scripts/task.js tests/task-upstream.test.js
git commit -m "feat(task): survey, design, verify not left without the upstream check"
```

## Task 2: 第一站的 read first 列上游

**Files:**
- Modify: `lib/render.js` — `readFirst`（`:649`）多一個 `upstream` 參數；新增 `upstreamReads`；`renderBrainBrief`（`:721-723`）算出並傳入
- Read: `lib/upstream.js` — group A 的 `sources(root, todoIds)`
- Read: `tests/brief.test.js` — `run`、`start`、`contextOf` 的寫法（`:48-68`）
- Read: `hooks/brief.js` — SubagentStart 怎麼呼叫 `renderBrainBrief`
- Test: `tests/task-upstream.test.js`

**Interfaces:**
- Consumes: `lib/upstream.js` `sources(root, todoIds) → { index: [{ id, file }], judgements: [{ file, number }], words: [{ file, from, to }] }`（group A）；Task 1 的 `project()`、`JUDGEMENT`、`TODO_FILE`（同一個測試檔）
- Produces: `readFirst(before, reads, plan, upstream)`、`upstreamReads(root, data, rel) → string[]`（`lib/render.js` 內用，不匯出）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Append to the end of the test file:

In `tests/task-upstream.test.js`, append:

```js
const { BRIEF_MAX, sizeAtReference } = require('../lib/render.js');
const BRIEF_HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');

function brainBrief(dir) {
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['survey'] }) + '\n');
    const out = execFileSync(process.execPath, [BRIEF_HOOK], {
        input: JSON.stringify({ session_id: A, cwd: dir, hook_event_name: 'SubagentStart', agent_id: 'agt_01', agent_type: 'fankeel:fankeel-brain' }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: dir, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
    });
    return JSON.parse(out).hookSpecificOutput.additionalContext;
}

test('the first stage of a task with a TODO reads its judgements first and the TODO last, as the index', () => {
    const dir = project('survey,design,plan');
    const text = brainBrief(dir);
    assert.ok(!text.includes('read first: none'), 'the upstream replaces "none"');
    assert.ok(text.includes('判決與原話是上游原文，整份讀；TODO 是索引'));
    const judged = text.indexOf(JUDGEMENT + ' — 判決 108');
    const indexed = text.indexOf(TODO_FILE + ' — TODO demo-1，索引');
    assert.ok(judged !== -1 && indexed !== -1 && judged < indexed, 'judgement listed, and before the TODO');
    assert.ok(sizeAtReference(text) <= BRIEF_MAX, 'brain brief is ' + sizeAtReference(text) + ' chars at the reference root');
});

test('a later stage reads the last report, not the upstream again', () => {
    const dir = project('survey,design,plan');
    report(dir, 'survey', SURVEY_OK);
    task(dir, ['stage', 'design']);
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['design'] }) + '\n');
    const out = execFileSync(process.execPath, [BRIEF_HOOK], {
        input: JSON.stringify({ session_id: A, cwd: dir, hook_event_name: 'SubagentStart', agent_id: 'agt_02', agent_type: 'fankeel:fankeel-brain' }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: dir, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
    });
    const text = JSON.parse(out).hookSpecificOutput.additionalContext;
    assert.match(text, /read first: \.fankeel\/build\/task-\d{8}T\d{6}\/survey\.md/);
    assert.ok(!text.includes('TODO 是索引'));
});
```

2. Run it and watch it fail:

```sh
node --test tests/task-upstream.test.js
```

Expected: the first new test fails on `the upstream replaces "none"`; the second passes already.

3. Write the implementation. In `lib/render.js`, replace `readFirst` (`:649-663`) with the version below, and add `upstreamReads` right above it:

In `lib/render.js`, replacing `function readFirst`:

```js
// handoff-5 §5 (docs/90-agent/plans/2026-11-24-handoff-upstream-design.md): the
// first stage of a task that names a TODO reads what that TODO cites — the
// judgements, then the user's words, the TODO itself last as the index that
// found them. Empty when the task names no TODO, or when lib/upstream.js
// throws: a SubagentStart hook still has to print a brief.
function upstreamReads(root, data, rel) {
    const ids = data && Array.isArray(data.todo) ? data.todo.filter((t) => typeof t === 'string' && t) : [];
    if (!ids.length) return [];
    const projectRoot = projectRootOf(root, data);
    let up;
    try { up = require('./upstream.js').sources(projectRoot, ids); } catch (e) { return []; }
    const at = (file) => rel(path.join(projectRoot, file));
    return up.judgements.map((j) => at(j.file) + ' — 判決' + (j.number === null ? '' : ' ' + j.number) + '，上游原文')
        .concat(up.words.map((w) => at(w.file) + ':' + w.from + '-' + w.to + ' — 使用者原話，上游原文'))
        .concat(up.index.map((t) => at(t.file) + ' — TODO ' + t.id + '，索引'));
}

function readFirst(before, reads, plan, upstream) {
    if (!before && upstream && upstream.length) {
        return ['  - read first: 判決與原話是上游原文，整份讀；TODO 是索引 — then the map (.fankeel/map.md) and the task line:']
            .concat(upstream.map((u) => '      ' + u));
    }
    if (!before && plan) return ['  - read first: ' + plan + ' — the plan this task is building from; no earlier stage left a report.'];
    if (!before) return ['  - read first: none — the map (.fankeel/map.md) and the task line.'];
    const out = ['  - read first: ' + before + ' — the last stage\'s report' + (reads.length ? ', then:' : '.')];
    let used = 0;
    let shown = 0;
    for (const r of reads) {
        if (shown === READ_LINES || used + r.length > READ_CHARS) break;
        out.push('      ' + r);
        used += r.length;
        shown++;
    }
    if (shown < reads.length) out.push('      … ' + (reads.length - shown) + ' more not listed');
    return out;
}
```

Then in `renderBrainBrief`, replace the two lines at `:722-723` (`const plan = …` and the `for (const l of readFirst(…))` line) with:

In `lib/render.js`, inside `renderBrainBrief`:

```js
    const plan = beforeFile ? null : rel(newestPlan(projectRootOf(root, data), data.started));
    const upstream = beforeFile ? [] : upstreamReads(root, data, rel);
    for (const l of readFirst(rel(beforeFile), beforeFile ? readsOf(beforeFile) : [], plan, upstream)) lines.push(l);
```

4. Run it and watch it pass, then the brief suite that pins the old `read first:` lines:

```sh
node --test tests/task-upstream.test.js
node --test tests/brief.test.js
```

5. Commit:

```sh
git add lib/render.js tests/task-upstream.test.js
git commit -m "feat(render): first stage reads the TODO's judgements and words first"
```

## Coverage

| promise | task |
|---|---|
| `lib/render.js` 的第一站 read first（現在是 `none — the map (.fankeel/map.md) and the task line.`）在 entry 有 `todo` 時，改成列出 §1 `sources` 的每個路徑，判決在前、TODO 在後，並寫明「判決與原話是上游原文，整份讀；TODO 是索引」。 | Task 2 |
| `scripts/task.js` 離開 survey 時（`:1017` 的 `found:` 檢查旁），§1 有上游而 survey 報告的 `reads:` 沒列出其中每份判決，就拒絕離開並印出缺的路徑。 | Task 1 |
| `scripts/task.js` 離開 design 時，§1 有上游而 design.md 沒有 `upstream:` 行，或它指的 reply 檔不存在，就拒絕離開。 | Task 1 |
| `scripts/task.js` 離開 verify 時，§1 有上游而 verify 報告沒有那張表，就拒絕離開。 | Task 1 |
| `tests/task-upstream.test.js`：一個有上游的任務，survey 報告 `reads:` 沒列判決時 `task.js stage design` 被拒；design.md 沒有 `upstream:` 行時 `task.js stage plan` 被拒；補上後兩者都放行。 | Task 1 |
