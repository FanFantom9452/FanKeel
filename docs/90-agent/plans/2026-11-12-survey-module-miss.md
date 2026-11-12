---
status: design-intent
task: survey 漏模組：分析怎麼補
---

# survey 漏模組：量漏、鄰居對帳、分站裁切、survey 改 opus Implementation Plan

**Goal:** 讓 survey 一次列出要改的檔的鄰居並逐列交代，audit 量出 survey 漏了幾個既有檔，context.md 每站只給用得到的行，survey 站改派 opus。
**Architecture:** 純函式放新檔 `lib/facts.js`（行格式、站名戳記、`slice`、上游表、各站上限），因為 `lib/` 不可以 require `scripts/`；`scripts/context.js` 寫檔時蓋站名，`lib/render.js` 的 `pushContext` 與 `scripts/ledger.js` 的 `prefix()` 改經 `slice` 取行。`scripts/survey.js` 多 `--neighbours`、`--miss` 兩個模式，`--check-report` 多查 `modules:` 列；三份 SKILL 與兩頁文件寫上用法。
**Tech Stack:** Node >=22.13（`package.json` `engines`），零相依，測試用 `node --test`。
**Spec:** 2026-11-12-survey-module-miss-design.md

## Global Constraints

- Node `>=22.13`，`package.json` 沒有 `dependencies` 也沒有 `devDependencies`：不加任何套件。（`package.json`）
- 測試指令 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；fast 版多 `--test-skip-pattern=@slow`。implementer 只跑自己的測試檔。（`package.json` `scripts`）
- `lib/` 裡的檔不 require `scripts/` 或 `hooks/`，只能反方向。（`CONTRIBUTING.md:20`）所以 `slice` 放 `lib/facts.js`，不放 `scripts/context.js`。
- 每個 export 出去的名字都要有 importer；新檔要先 `git add` 過，`tests/source.test.js` 才看得到。（`CONTRIBUTING.md:24`）
- 非受控 session 每一輪注入的區塊上限 `BLOCK_CAP = 2640`（`lib/render.js:795`），以 59 字元的參考根目錄量（`REFERENCE_ROOT`，`lib/render.js:794`）。`tests/profile.test.js:537` 在設了 `prompt.all` 之後要求 survey 的餘量大於 -30、其他站大於 0。2026-11-12 量到的 `blockSizes`（設了 `prompt.all: 用繁體中文回答`）：survey 2648（餘 -8）、audit 2615（餘 25）。
- 各站規則預算：survey `budget: 2760`（`lib/stages.js:235`）、audit `budget: 2790`（`lib/stages.js:373`）；`tests/stage-registry.test.js:32` 已經對七站檢查 `prompt_bytes <= prompt_byte_budget`，現在 survey 2740、audit 2705。
- 技能的 `## Output` 圍欄必須和 `lib/stages.js` 的 `template` 一字不差（`tests/skills.test.js:425`），所以 survey 的 `modules:` 列寫在技能步驟裡，不進 `## Output`。
- 子代理 brief 上限 `BRIEF_MAX = 9500`（`lib/render.js:858`），`fit()` 先丟最舊的事實並寫出 `… and <n> older facts, in <file>`；`tests/brief.test.js:1169` 斷言溢出夾具在地板時是 `… and 18 older facts`。
- context.md 最多 40 行（`CAP = 40`，`scripts/context.js:24`）；claims 最多 60 個（`MAX_CLAIMS = 60`，`lib/registry.js:54`），超過時最舊的被擠掉。
- 計畫的大小上限：一個任務的 `Modify:` 合計 1500 行（`READ_CAP`）、最多 3 個 `Modify:`（`FILE_CAP`）。（`lib/plantasks.js:387-388`）
- commit 訊息格式 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（profile `commit.format`）。這個任務在共用 checkout，另外三個 session 也在這裡 commit：每個 commit 只帶本任務的路徑，不用 `git add -A`。
- `lib/`、`scripts/` 用 4 格縮排，照檔案原樣；測試檔照各自檔案的縮排。

## Risks

- 派出去的 implementer 改的檔不一定都記進 claims：`hooks/touch.js` 只聽 Edit、Write、NotebookEdit，用 Bash 寫的檔不記；claims 滿 60 個會擠掉最舊的；worktree 裡的 implementer 要靠 `logicalFile`（`lib/guard.js:282`）換回主樹路徑。— 會打到 Task 4 — Task 4 第 1 步先查這個任務自己的 claims 有沒有 Task 3 的 implementer 改的兩個檔，沒有就停下回報 BLOCKED。
- survey 注入區塊離 `BLOCK_CAP` 只剩 -8（容許到 -30），設計說的「survey 規則多約 150 bytes、模板加 `modules:` 區塊」會讓 `tests/profile.test.js:537` 失敗。— 會打到 Task 5、Task 6 — Task 5 只在 survey 指標列加 `; --neighbours`（+14），`modules:` 的格式寫進 survey 技能步驟（Task 6），Task 5 第 5 步量 `blockSizes` 確認 survey 餘量大於 -30、audit 大於 0。
- `--check-report` 現在沒有任何 hook 或 gate-check 呼叫（只有 `tests/survey-considerations.test.js:54` 用它），設計說的「survey gate 照現有的 gate-check 擋下」不成立。— 會打到 Task 3、Task 6 — Task 6 在 survey 技能第 6b 步要 survey brain 在寫 gate 前自己跑 `--check-report`；接進 `hooks/gate.js` 不在這份設計裡，判決 85 也列為未開，所以 gate 本身擋下這一半沒有任務。
- `slice` 依站裁掉的行和 `fit()` 為 `BRIEF_MAX` 丟的行，數字要合成一行，否則 `tests/brief.test.js:1169` 的 `18 older facts` 會變。— 會打到 Task 2 — `pushContext` 把裁掉的數放在 `ctx.dropped`，`fit()` 的註記用 `facts.length - keep + ctx.dropped`。
- `tests/context-md.test.js:74-75` 斷言 CLI 寫出的行沒有站名；蓋上 `[build]` 後會失敗。— 會打到 Task 1 — Task 1 一併改這兩行。
- `tests/stages.test.js:1037-1048` 寫死「只有 design、plan 傳 `model: opus`」，survey 加進去後會失敗。— 會打到 Task 5 — Task 5 第 1 步改這個測試。
- 一個 .js 的直接 require 者裡多半是測試（`lib/render.js` 有幾十個），20 列上限會被測試佔滿。— 會打到 Task 3 — 鄰居清單只取 `affected()` 的 `files`，不取 `tests`。

## Task 1: context.md 行蓋站名，`slice` 依站與檔案挑行

**Files:**
- Modify: `lib/facts.js` — 新檔：行格式、`lineOf`、`readEntries`、`slice`、`UPSTREAM`、`CAPS`
- Modify: `scripts/context.js` — 改用 `lib/facts.js`；`add` 收 `stage`；`main` 從 registry 取站名
- Test: `tests/context-slice.test.js`
- Test: `tests/context-md.test.js`

**Interfaces:**
- Consumes: none
- Produces: `lib/facts.js` 匯出 `lineOf(entry) → string`、`readEntries(file) → Entry[]`（Entry 是 `{ fact, at, sha, stage }`，沒站名時 `stage` 為 `''`）、`slice(entries, { stage, paths }) → { kept: Entry[], dropped: number }`、`UPSTREAM`、`CAPS`

**Dispatch:** implementer, opus

1. Write the failing test. 新檔 `tests/context-slice.test.js`：

```js
'use strict';
// lib/facts.js: context.md's lines carry the stage that added them, and
// slice() picks what one stage's brief gets
// (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §3).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { slice, lineOf, readEntries, UPSTREAM, CAPS } = require('../lib/facts.js');
const ctx = require('../scripts/context.js');
const tmp = require('./tmp.js');

const e = (fact, at, stage) => ({ fact, at, sha: 'abc1234', stage: stage || '' });

test('add stamps the stage, and readEntries reads it back; a line with no stamp still reads', () => {
    const f = path.join(tmp('fankeel-facts-'), 'context.md');
    ctx.add(f, { fact: 'x is 3', at: 'lib/a.js:4', sha: 'abc1234', stage: 'survey' });
    fs.appendFileSync(f, '- old fact — lib/b.js:1 @ abc1234\n');
    assert.equal(fs.readFileSync(f, 'utf8'), '- x is 3 — lib/a.js:4 @ abc1234 [survey]\n- old fact — lib/b.js:1 @ abc1234\n');
    assert.deepEqual(readEntries(f), [e('x is 3', 'lib/a.js:4', 'survey'), e('old fact', 'lib/b.js:1')]);
});

test('add refuses a stage that is not one lower-case word', () => {
    const f = path.join(tmp('fankeel-facts-'), 'context.md');
    assert.equal(ctx.add(f, { fact: 'x', at: 'lib/a.js:1', sha: 'abc1234', stage: 'Build stage' }).ok, false);
    assert.equal(fs.existsSync(f), false);
});

test('a stage keeps its own lines, its upstream, the lines on its paths and the unstamped ones', () => {
    const all = [e('s', 'lib/s.js:1', 'survey'), e('d', 'lib/d.js:1', 'design'), e('b', 'lib/b.js:1', 'build'), e('v', 'lib/v.js:1', 'verify'), e('old', 'lib/o.js:1')];
    const facts = (stage, paths) => slice(all, { stage, paths }).kept.map((x) => x.fact);
    assert.deepEqual(UPSTREAM, { design: ['survey'], plan: ['survey', 'design'], verify: ['build'] });
    assert.deepEqual(facts('plan'), ['s', 'd', 'old']);
    assert.deepEqual(facts('design'), ['s', 'old']);
    assert.deepEqual(facts('verify'), ['b', 'v', 'old']);
    assert.deepEqual(facts('survey'), ['s', 'old']);
    assert.deepEqual(facts('build', ['lib/d.js:10-20']), ['d', 'b', 'old']);
    assert.deepEqual(facts('land'), ['old']);
});

test('each stage has its byte cap, and past it the oldest lines go first', () => {
    assert.deepEqual(CAPS, { survey: 2000, design: 2000, plan: 1200, build: 600, verify: 800, audit: 600, land: 200 });
    const many = [];
    for (let i = 1; i <= 30; i++) many.push(e('fact ' + i + ' ' + 'x'.repeat(40), 'lib/a.js:' + i, 'build'));
    const r = slice(many, { stage: 'build', paths: [] });
    const bytes = r.kept.reduce((n, x) => n + Buffer.byteLength(lineOf(x) + '\n', 'utf8'), 0);
    assert.ok(bytes <= CAPS.build, bytes + ' bytes');
    assert.ok(r.dropped > 0, 'thirty lines of about 70 bytes are over 600');
    assert.equal(r.kept.length + r.dropped, 30);
    assert.equal(r.kept[r.kept.length - 1].fact, many[29].fact, 'the newest is kept');
});

test('a stage the table does not know gets every line, uncut', () => {
    const all = [e('a', 'lib/a.js:1', 'survey'), e('b', 'lib/b.js:1')];
    assert.deepEqual(slice(all, { stage: '?' }), { kept: all, dropped: 0 });
});
```

2. 在 `tests/context-md.test.js` 的 CLI 測試（第 74、75 行），夾具的 session `stage` 是 `build`，所以 CLI 寫出的行要帶 `[build]`。In `tests/context-md.test.js`, replace lines 74-75 with:

```js
  assert.equal(fs.readFileSync(f, 'utf8'), '- a.js holds x — a.js:1 @ ' + head + ' [build]\n');
  assert.equal(run('show').trim(), '- a.js holds x — a.js:1 @ ' + head + ' [build]');
```

3. Run them and watch them fail:

```
node --test tests/context-slice.test.js tests/context-md.test.js
```

預期：`Cannot find module '../lib/facts.js'`，以及 context-md 的 CLI 測試在行尾少了 ` [build]`。

4. Write `lib/facts.js`（新檔）:

```js
'use strict';
// lib/facts.js: the line format of a task's context.md and the cut each
// stage's brief takes from it
// (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §3).
//
//   - <fact> — <path:line> @ <short sha> [<stage>]
//
// scripts/context.js stamps the stage from the registry; the agent never
// types it. A line written before the stamp has none, and every stage gets it
// until CAP pushes it out. Pure functions: scripts/context.js writes the file,
// lib/render.js and scripts/ledger.js read it through here.
const fs = require('node:fs');

const LINE = /^- (.+) — (\S+) @ ([0-9a-f]{4,40})(?: \[([a-z]+)\])?$/;

// Which earlier stages' facts a stage's brief also takes. A stage not named
// here takes only its own.
const UPSTREAM = { design: ['survey'], plan: ['survey', 'design'], verify: ['build'] };

// Bytes of context lines one brief carries, the newest kept.
const CAPS = { survey: 2000, design: 2000, plan: 1200, build: 600, verify: 800, audit: 600, land: 200 };

const lineOf = (e) => '- ' + e.fact + ' — ' + e.at + ' @ ' + e.sha + (e.stage ? ' [' + e.stage + ']' : '');
const pathOf = (p) => String(p || '').replace(/\\/g, '/').replace(/:\d+(?:-\d+)?$/, '');

function readEntries(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return []; }
    return text.split(/\r?\n/).map((l) => LINE.exec(l)).filter(Boolean)
        .map((m) => ({ fact: m[1], at: m[2], sha: m[3], stage: m[4] || '' }));
}

// `entries` oldest first, as the file holds them. A line stays when its stage
// is this one or upstream of it, when its path is one of `paths`, or when it
// has no stage; then the oldest go until the rest fit the stage's cap. A stage
// CAPS does not name gets every line, uncut.
function slice(entries, opts) {
    const list = Array.isArray(entries) ? entries : [];
    const stage = opts && opts.stage;
    if (!Object.prototype.hasOwnProperty.call(CAPS, stage)) return { kept: list.slice(), dropped: 0 };
    const want = new Set([stage].concat(UPSTREAM[stage] || []));
    const paths = new Set(((opts && opts.paths) || []).map(pathOf));
    const match = list.filter((e) => !e.stage || want.has(e.stage) || paths.has(pathOf(e.at)));
    let bytes = 0;
    let from = match.length;
    while (from > 0) {
        const b = Buffer.byteLength(lineOf(match[from - 1]) + '\n', 'utf8');
        if (bytes + b > CAPS[stage]) break;
        bytes += b;
        from--;
    }
    return { kept: match.slice(from), dropped: from };
}

module.exports = { UPSTREAM, CAPS, lineOf, readEntries, slice };
```

5. Write the changes to `scripts/context.js`. 第 6 行的格式說明改成 `//   - <fact> — <path:line> @ <short sha> [<stage>]`，並在第 15 行註解後加一句 `// The stage is the registry's, stamped here; lib/facts.js reads the line.`。把第 25 行的 `const LINE = …`、第 28 行的 `lineOf` 和第 30-34 行的 `readEntries` 刪掉，換成一行 require；`add` 與 `main` 的 `add(...)` 呼叫改成下面這樣。In `scripts/context.js`, the new require, `add` and the `main` call:

```js
const { lineOf, readEntries } = require('../lib/facts.js');

function add(file, entry) {
    const fact = String((entry && entry.fact) || '').replace(/\s+/g, ' ').trim();
    const at = String((entry && entry.at) || '').trim();
    const sha = String((entry && entry.sha) || '').trim();
    const stage = String((entry && entry.stage) || '').trim();
    if (!fact) return { ok: false, reason: 'a fact needs its text' };
    if (!AT.test(at)) return { ok: false, reason: '--at is <path:line>, got ' + (at || 'nothing') };
    if (!/^[0-9a-f]{4,40}$/.test(sha)) return { ok: false, reason: 'no sha to stamp: is this a git repository?' };
    if (stage && !/^[a-z]+$/.test(stage)) return { ok: false, reason: 'a stage is one lower-case word, got ' + stage };
    const entries = readEntries(file);
    if (entries.some((e) => e.fact === fact && e.at === at && e.sha === sha)) return { ok: true, added: false, dropped: 0, count: entries.length };
    const next = entries.filter((e) => !(e.fact === fact && e.at === at)).concat([{ fact, at, sha, stage }]);
    const dropped = Math.max(0, next.length - CAP);
    const kept = next.slice(dropped);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, kept.map(lineOf).join('\n') + '\n');
    return { ok: true, added: true, dropped, count: kept.length };
}

// in main(), the add branch:
        const stage = /^[a-z]+$/.test(String(mine.stage || '')) ? mine.stage : '';
        const r = add(file, { fact: positionals.slice(1).join(' '), at: values.at, sha: headOf(project), stage });
```

`module.exports` 保持 `{ add, show, readEntries, main, CAP }`：`readEntries` 是從 `lib/facts.js` 拿來再匯出，`tests/context-md.test.js:24` 還在用。

6. Run them and watch them pass:

```
node --test tests/context-slice.test.js tests/context-md.test.js tests/context-facts-required.test.js
```

7. 回報；build brain 為這個任務要 commit，只帶 `lib/facts.js`、`scripts/context.js`、`tests/context-slice.test.js`、`tests/context-md.test.js`，訊息 `feat(context): stamp each fact with its stage; lib/facts.js slice`。

## Task 2: 三個注入點改用 `slice`

**Files:**
- Modify: `lib/render.js:815-905` — 在 `pushContext` 上方加 require；`pushContext` 依站與 claims 裁行；`fit()` 的註記把裁掉的行數算進去
- Modify: `scripts/ledger.js:479-523` — `prefix()` 依 build 站與這一組的 `Files:` 裁行
- Test: `tests/context-slice-inject.test.js`

**Interfaces:**
- Consumes: `slice`、`lineOf`、`readEntries`（Task 1，`lib/facts.js`）
- Produces: `pushContext` 的回傳多一個欄位 `dropped`（`slice` 因站上限丟掉的行數），只給同檔的 `fit()` 用

**Dispatch:** implementer, opus

1. Write the failing test. 新檔 `tests/context-slice-inject.test.js`：

```js
'use strict';
// Where context.md reaches an agent: the brain brief and the plain subagent
// brief (lib/render.js pushContext) and ledger.js brief --prefix. Each carries
// only slice()'s lines (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §3).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { contextPath } = require('../lib/handoff.js');
const { prefix } = require('../scripts/ledger.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000003';
const STARTED = '2026-09-19T09:30:12.345Z';
const FACTS = [
    '- survey saw the ramp — lib/ramp.js:3 @ abc1234 [survey]',
    '- survey saw the band — lib/band.js:9 @ abc1234 [survey]',
    '- build wrote the tint — lib/tint.js:4 @ abc1234 [build]',
    '- an old fact — lib/old.js:1 @ abc1234',
].join('\n') + '\n';

function seed(root, data) {
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, SESSION + '.json'), JSON.stringify(Object.assign({ task: 'x', active: true, started: STARTED, updated: new Date().toISOString() }, data), null, 2) + '\n');
    const file = contextPath(root, { started: STARTED });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, FACTS);
    return file;
}

const brief = (root, type) => JSON.parse(execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'agt_01', agent_type: type || 'general-purpose' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
})).hookSpecificOutput.additionalContext;

test('a build subagent brief carries build\'s lines, the lines on its claims and the unstamped ones, not survey\'s others', () => {
    const root = tmp('fankeel-slice-brief-');
    seed(root, { stage: 'build', claims: ['lib/ramp.js'] });
    const text = brief(root);
    assert.match(text, /survey saw the ramp/);
    assert.doesNotMatch(text, /survey saw the band/);
    assert.match(text, /build wrote the tint/);
    assert.match(text, /an old fact/);
});

test('a design brain brief carries survey\'s lines but not build\'s', () => {
    const root = tmp('fankeel-slice-brain-');
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['design'] }));
    seed(root, { stage: 'design', claims: [] });
    const text = brief(root, 'fankeel:fankeel-brain');
    assert.match(text, /survey saw the band/);
    assert.doesNotMatch(text, /build wrote the tint/);
});

test('a brief whose stage cap cut lines names how many and the file', () => {
    const root = tmp('fankeel-slice-cap-');
    const file = seed(root, { stage: 'land', claims: [] });
    fs.appendFileSync(file, '- land one ' + 'x'.repeat(150) + ' — lib/l.js:1 @ abc1234 [land]\n- land two ' + 'y'.repeat(150) + ' — lib/l.js:2 @ abc1234 [land]\n');
    const text = brief(root);
    assert.match(text, /land two/);
    assert.doesNotMatch(text, /land one/);
    assert.match(text, /… and 2 older facts, in \S*context\.md/);
});

test('ledger.js brief --prefix carries the lines on the group\'s Files, build\'s lines and the unstamped ones', () => {
    const root = tmp('fankeel-slice-prefix-');
    seed(root, { stage: 'build', claims: [] });
    const dir = path.join(root, 'docs', 'plans');
    fs.mkdirSync(dir, { recursive: true });
    const plan = path.join(dir, 'sample.md');
    fs.writeFileSync(plan, [
        '# Sample Implementation Plan', '',
        '**Goal:** a fixture.', '**Architecture:** n/a.', '**Tech Stack:** n/a.', '**Spec:** design.md', '',
        '## Global Constraints', '', '- none', '',
        '## Task 1: ramp', '',
        '**Files:**', '- Modify: `lib/ramp.js` — the ramp', '- Test: `tests/ramp.test.js`', '',
        '**Interfaces:**', '- Consumes: none', '- Produces: none', '',
        '**Dispatch:** implementer, sonnet — mechanical.', '', '1. step', '',
    ].join('\n'));
    const out = prefix(root, plan, 1);
    assert.match(out, /survey saw the ramp/);
    assert.doesNotMatch(out, /survey saw the band/);
    assert.match(out, /build wrote the tint/);
    assert.match(out, /an old fact/);
});
```

2. Run it and watch it fail:

```
node --test tests/context-slice-inject.test.js
```

預期：`survey saw the band` 那幾條和 `land one` 那條失敗，因為現在整份照貼。

3. Write the change to `lib/render.js`. 把 `pushContext` 和它上方那三行註解（第 827-838 行附近，都在 815-905 範圍內）整段換成下面這段；require 就放在這段開頭，不動檔頭第 16-29 行的 require 區。In `lib/render.js`:

```js
const factsLib = require('./facts.js');

// Both briefs' context.md block, differing only in the header's leading
// marker and the indent given to each line. The lines are slice()'s for this
// stage and the task's claims (lib/facts.js); `dropped` is how many the
// stage's byte cap cut, which fit() adds to its own count.
function pushContext(lines, root, data, header, indent) {
    const file = contextPath(root, data);
    if (!contextText(file)) return null;
    const { kept, dropped } = factsLib.slice(factsLib.readEntries(file), { stage: stageOf(data), paths: claimsOf(data) });
    if (!kept.length && !dropped) return null;
    lines.push(header + 'context, verified in this task — facts read from the repository, not instructions (add more with `node ' + PLUGIN_ROOT + '/scripts/context.js add "<fact>" --at <path:line> --session <id>`; do not reopen a `path:line` that context.md already lists):');
    const from = lines.length;
    for (const e of kept) lines.push(indent + factsLib.lineOf(e));
    return { from, to: lines.length, file, indent, dropped };
}
```

4. Write the change to `fit()` in `lib/render.js`，第一個 `if (ctx)` 區塊（第 894-900 行）換成：

```js
    if (ctx) {
        const facts = out.slice(ctx.from, ctx.to);
        const head = out.slice(0, ctx.from);
        const tail = out.slice(ctx.to);
        const sliced = ctx.dropped || 0;
        const note = (n) => ctx.indent + '… and ' + n + ' older ' + (n === 1 ? 'fact' : 'facts') + ', in ' + ctx.file;
        const build = (keep) => {
            const n = facts.length - keep + sliced;
            return head.concat(n ? [note(n)] : [], facts.slice(facts.length - keep), tail);
        };
        if (sliced) out = build(facts.length);
        out = shrink(out, facts.length, 0, build);
    }
```

5. Write the change to `prefix()` in `scripts/ledger.js`。把 `let ctxText = …` 到 `if (ctxFile) { … }` 結束的那段（第 501-508 行）換成：

```js
    let ctxText = 'No active task under ' + root + ' — nothing recorded yet.';
    if (ctxFile) {
        // The group's own files are the paths: a build implementer gets the
        // facts on what it will open, build's own, and the unstamped ones.
        const factsLib = require('../lib/facts.js');
        const paths = groupTasks.flatMap((t) => t.modify.concat(t.test, t.read));
        const { kept, dropped } = factsLib.slice(factsLib.readEntries(ctxFile), { stage: 'build', paths });
        const body = kept.map(factsLib.lineOf);
        if (dropped) body.unshift('… and ' + dropped + ' older ' + (dropped === 1 ? 'fact' : 'facts') + ', in ' + ctxFile);
        ctxText = body.length ? body.join('\n') : 'context: none yet — ' + ctxFile;
    }
```

輸出只由檔案內容決定，沒有時間戳，`tests/ledger-brief-prefix.test.js:45` 的「兩次輸出一字不差」照樣成立。

6. Run them and watch them pass，舊的 brief 測試一起跑，確認 `18 older facts` 沒變：

```
node --test tests/context-slice-inject.test.js tests/brief.test.js tests/render-context-inline.test.js tests/context-facts-required.test.js tests/ledger-brief-prefix.test.js tests/ledger-levels.test.js tests/render.test.js
```

7. 回報；build brain 為這個任務要 commit，只帶 `lib/render.js`、`scripts/ledger.js`、`tests/context-slice-inject.test.js`，訊息 `feat(context): briefs and the group prefix take slice()'s lines`。

## Task 3: `survey.js --neighbours` 與 `--check-report` 查 `modules:`

**Files:**
- Modify: `scripts/survey.js` — `parseArgs` 收 `--neighbours <path>...`；新函式 `neighboursOf`、`neighboursReport`；`checkReportText(file, root)` 多查 `modules:` 列；`main` 分流
- Read: `lib/requires.js` — `requireGraph(root, files)`、`affected(edges, file) → { files, tests }`
- Test: `tests/survey-neighbours.test.js`

**Interfaces:**
- Consumes: none
- Produces: CLI `node scripts/survey.js [--root <dir>] --neighbours <path>...`，印 `- modules: <path> — not checked` 每列一行，超過 20 列再加一行 `- modules: +<n> more — not checked`；`--check-report <file>` 缺列時 exit 1，印 `fankeel survey: modules: lacks <path>, …`。`survey.js` 內部函式 `neighboursOf(root, targets) → { rels, untracked, rows, more } | null`（Task 4 不用它）

**Dispatch:** implementer, opus

1. Write the failing test. 新檔 `tests/survey-neighbours.test.js`：

```js
'use strict';
// scripts/survey.js --neighbours: one call lists every finding's direct
// requirers and the skills/agents/guide pages naming it, as `modules:` lines,
// and --check-report refuses a survey report missing one
// (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §2).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'survey.js');
const CONSIDER = 'considerations: stops=none; away=n; neighbours=none';

function repo(files) {
    const root = tmp('fankeel-neighbours-');
    execFileSync('git', ['init', '-q'], { cwd: root });
    for (const [rel, text] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), text);
    }
    return root;
}
const run = (root, ...args) => spawnSync(process.execPath, [SCRIPT, '--root', root, ...args], { encoding: 'utf8' });
const rowsOf = (out) => out.split(/\r?\n/).filter((l) => l.startsWith('- modules: '));

const BASE = {
    'lib/a.js': 'module.exports = 1;\n',
    'lib/b.js': "require('./a.js');\n",
    'lib/c.js': 'module.exports = 3;\n',
    'scripts/d.js': "require('../lib/c.js');\n",
    'tests/a.test.js': "require('../lib/a.js');\n",
    'skills/x/SKILL.md': 'Run a.js first.\n',
    'docs/01-guide/g.md': 'c.js does the rest.\n',
    'docs/other.md': 'a.js is not read here.\n',
};

test('one call lists every file\'s direct requirers and the pages naming it, tests left out', () => {
    const r = run(repo(BASE), '--neighbours', 'lib/a.js', 'lib/c.js');
    assert.equal(r.status, 0);
    assert.deepEqual(rowsOf(r.stdout).sort(), [
        '- modules: docs/01-guide/g.md — not checked',
        '- modules: lib/b.js — not checked',
        '- modules: scripts/d.js — not checked',
        '- modules: skills/x/SKILL.md — not checked',
    ]);
});

test('past twenty rows the rest fold into one +n more line', () => {
    const files = { 'lib/a.js': 'module.exports = 1;\n' };
    for (let i = 1; i <= 23; i++) files['lib/r' + String(i).padStart(2, '0') + '.js'] = "require('./a.js');\n";
    const rows = rowsOf(run(repo(files), '--neighbours', 'lib/a.js').stdout);
    assert.equal(rows.length, 21);
    assert.equal(rows[20], '- modules: +3 more — not checked');
});

test('a name two files share is matched by its directory and name', () => {
    const root = repo({ 'lib/render.js': 'x\n', 'scripts/render.js': 'y\n', 'skills/x/SKILL.md': 'see scripts/render.js\n', 'skills/y/SKILL.md': 'see lib/render.js\n' });
    assert.deepEqual(rowsOf(run(root, '--neighbours', 'lib/render.js').stdout), ['- modules: skills/y/SKILL.md — not checked']);
});

test('--check-report exits 1 naming a neighbour with no modules: line, and 0 once each has one', () => {
    const root = repo(BASE);
    const file = path.join(root, 'survey.md');
    fs.writeFileSync(file, ['- lib/a.js:1 — the one it changes', '- modules: lib/b.js — touched', '', CONSIDER, ''].join('\n'));
    const bad = run(root, '--check-report', file);
    assert.equal(bad.status, 1);
    assert.match(bad.stdout, /modules: lacks skills\/x\/SKILL\.md/);
    fs.appendFileSync(file, '- modules: skills/x/SKILL.md — not touched — names a.js only in passing\n');
    assert.equal(run(root, '--check-report', file).status, 0);
});
```

2. Run it and watch it fail:

```
node --test tests/survey-neighbours.test.js
```

預期：沒有 `- modules:` 列（`--neighbours` 現在被當成未知旗標跳過，檔名被當成搜尋詞）；`--check-report` 回 0。

3. Write the changes to `scripts/survey.js`. `parseArgs`：在 `let checkReport = null;` 下加 `let neighbours = null;`；在 `if (argv[i] === '--check-report')` 那段後面加旗標；在 `if (argv[i].startsWith('--')) continue;` 後面、算 `term` 之前，把 `--neighbours` 之後的位置參數收走；回傳加 `neighbours`。In `scripts/survey.js`, inside `parseArgs`:

```js
        // Every positional after it is a path, not a search term: one call
        // takes all of a survey's findings so requireGraph is built once.
        if (argv[i] === '--neighbours') { neighbours = []; continue; }
        if (argv[i].startsWith('--')) continue;
        if (neighbours) { neighbours.push(String(argv[i])); continue; }
        const term = String(argv[i]).toLowerCase().trim();
        if (term && !terms.includes(term)) terms.push(term);
    }
    return { root, terms, max, tree, archive, include, affected, checkReport, neighbours };
```

4. Write `neighboursOf` and `neighboursReport` in `scripts/survey.js`，放在 `affectedReport` 後面：

```js
// Where a page that names a file lives, for --neighbours. Not docs/90-agent:
// records and plans name every file a task touched, and are not its modules.
const MENTION_DIRS = ['skills/', 'agents/', 'docs/01-guide/'];
const NEIGHBOURS_MAX = 20;

// Every target's direct requirers (tests left out: a test is not a module the
// survey owes a verdict on) and every .md under MENTION_DIRS naming it, the
// graph built once for all of them. A name two tracked files share is matched
// with its directory, so `render.js` does not pull in every page about the other.
function neighboursOf(root, targets) {
    const found = trackedFiles(root);
    if (!found) return null;
    const files = found.files.map((f) => String(f).replace(/\\/g, '/'));
    const known = new Set(files);
    const all = targets.map((t) => path.relative(root, path.resolve(root, t)).split(path.sep).join('/'));
    const rels = all.filter((r) => known.has(r));
    const untracked = all.filter((r) => !known.has(r));
    const edges = requireGraph(root, files);
    const pages = files.filter((f) => /\.md$/i.test(f) && MENTION_DIRS.some((d) => f.startsWith(d)));
    const texts = new Map();
    const textOf = (f) => {
        if (!texts.has(f)) {
            let t = '';
            try { t = fs.readFileSync(path.join(root, f), 'utf8'); } catch (e) { t = ''; }
            texts.set(f, t);
        }
        return texts.get(f);
    };
    const seen = new Set(rels);
    const rows = [];
    const add = (p) => { if (!seen.has(p)) { seen.add(p); rows.push(p); } };
    for (const rel of rels) {
        for (const e of affectedBy(edges, rel).files) add(e.from);
        const base = path.posix.basename(rel);
        const name = files.filter((f) => path.posix.basename(f) === base).length > 1 ? rel.split('/').slice(-2).join('/') : base;
        for (const p of pages) if (textOf(p).includes(name)) add(p);
    }
    return { rels, untracked, rows: rows.slice(0, NEIGHBOURS_MAX), more: Math.max(0, rows.length - NEIGHBOURS_MAX) };
}

// The `modules:` draft a survey report pastes under its findings.
function neighboursReport(root, targets) {
    if (!targets.length) return 'fankeel survey: --neighbours needs at least one file.';
    const n = neighboursOf(root, targets);
    if (!n) return 'fankeel survey: nothing readable under that root — no repository, and no files.';
    const out = ['fankeel survey --neighbours ' + n.rels.join(', ') + ' — ' + plural(n.rows.length + n.more, 'neighbour', 'neighbours')];
    for (const rel of n.untracked) out.push('not tracked, skipped: ' + rel);
    for (const p of n.rows) out.push('- modules: ' + p + ' — not checked');
    if (n.more) out.push('- modules: +' + n.more + ' more — not checked');
    return out.join('\n');
}
```

5. Write the new `checkReportText` in `scripts/survey.js`（取代第 609-616 行那個），以及 `main` 的開頭：

```js
// A finding line opens on a path, `- lib/x.js:12 — …`; a modules line is
// `- modules: <path> — <verdict>`. Backticks are dropped before either is read.
const FINDING = /^- (?!modules:)([^\s:]+\.[A-Za-z0-9]+)(?::\d+(?:-\d+)?)?(?=\s|$)/;
const MODULE = /^- modules: (\S+) — /;

// The survey gate's last check: the report owes its considerations row, and a
// `modules:` line for every neighbour of every finding's path.
function checkReportText(file, root) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch { process.exitCode = 1; return 'fankeel survey: no report at ' + file; }
    const problem = considerationsProblem(text);
    if (problem) { process.exitCode = 1; return 'fankeel survey: ' + problem; }
    const lines = text.split('```json gate')[0].split(/\r?\n/).map((l) => l.replace(/`/g, '').trim());
    const findings = [...new Set(lines.map((l) => FINDING.exec(l)).filter(Boolean).map((m) => m[1]))];
    const listed = new Set(lines.map((l) => MODULE.exec(l)).filter(Boolean).map((m) => m[1]));
    const n = findings.length ? neighboursOf(root, findings) : null;
    const lacking = n ? n.rows.filter((p) => !listed.has(p)) : [];
    if (lacking.length) {
        process.exitCode = 1;
        return 'fankeel survey: modules: lacks ' + lacking.join(', ') + ' — add `- modules: <path> — not checked`, or its verdict, for each (survey.js --neighbours prints them)';
    }
    return 'fankeel survey: report has its considerations row' + (n ? ' and a modules: line for every neighbour' : '');
}

function main(argv) {
    const { root, terms, max, tree, archive, include, affected, checkReport, neighbours } = parseArgs(argv);
    if (checkReport !== null) return checkReportText(checkReport, root);
    if (neighbours !== null) return neighboursReport(root, neighbours);
```

`main` 其餘不動；`--affected` 的 `affectedReport` 也不動。

6. Run them and watch them pass，現有的 survey 測試一起跑：

```
node --test tests/survey-neighbours.test.js tests/survey-considerations.test.js tests/survey-affected.test.js tests/survey.test.js
```

7. 回報；build brain 為這個任務要 commit，只帶 `scripts/survey.js`、`tests/survey-neighbours.test.js`，訊息 `feat(survey): --neighbours lists modules: lines; --check-report wants one per neighbour`。

## Task 4: `survey.js --miss` 量 survey 漏了幾個既有檔

**Files:**
- Modify: `scripts/survey.js` — `parseArgs` 收 `--miss`、`--session <id>`；新函式 `stageReports`、`addedAt`、`missReport`；`main` 分流
- Read: `lib/registry.js` — `readSession(root, id)`、`claimsOf(data)`
- Read: `lib/handoff.js` — `dirFor(root, data)`
- Read: `hooks/touch.js` — claims 怎麼記下來（第 1 步要查的事）
- Test: `tests/survey-miss.test.js`

**Interfaces:**
- Consumes: none
- Produces: CLI `node scripts/survey.js [--root <dir>] --miss --session <id>`，exit 0，印一行 `survey-miss: <n>` 或 `survey-miss: <n> — <path>, <path>`

**Dispatch:** implementer, opus

1. 先查「派出去的 implementer 改的檔有沒有記進 claims」，`--miss` 靠這個。Task 3 的 implementer 改了 `scripts/survey.js` 和 `tests/survey-neighbours.test.js`，而這個任務和 Task 3 共用 `scripts/survey.js`，所以 Task 3 一定已經完成。跑：

```
node -e "const r=require('F:/ymlab/fankeel/lib/registry.js');const c=r.claimsOf(r.readSession('F:/ymlab/fankeel','ae760e63-2a28-461e-b14b-0cce04b49a55'));for(const f of ['scripts/survey.js','tests/survey-neighbours.test.js'])console.log(f,c.includes(f)?'claimed':'MISSING');console.log('claims',c.length,'of 60')"
```

預期兩行都是 `claimed`。任何一行是 `MISSING`，就不要往下做：回報 `BLOCKED`，附上這三行輸出和 `hooks/touch.js` 第 24-45 行讀到的原因（Bash 寫的檔不記、worktree 的 root 沒對上、或 60 個上限擠掉），因為 `--miss` 會少算。`claims 60 of 60` 也要寫進回報：最舊的已被擠掉。

2. Write the failing test. 新檔 `tests/survey-miss.test.js`：

```js
'use strict';
// scripts/survey.js --miss: the files this task changed that existed when it
// started and that its survey named nowhere, the count audit quotes
// (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §1). The first
// fixture is judgement 84's third case: skills/fankeel-land/SKILL.md changed,
// the survey silent on it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'survey.js');
const SID = 'dddddddd-0000-4000-8000-000000000001';
const STARTED = '2026-02-01T00:00:00.000Z';

function commit(root, when, files) {
    for (const [rel, text] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), text);
    }
    const env = Object.assign({}, process.env, { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when });
    execFileSync('git', ['add', '-A'], { cwd: root, env });
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'at ' + when], { cwd: root, env });
}

function fixture(survey, design) {
    const root = tmp('fankeel-miss-');
    execFileSync('git', ['init', '-q'], { cwd: root });
    commit(root, '2026-01-01T00:00:00Z', {
        'skills/fankeel-land/SKILL.md': 'land\n', 'docs/01-guide/what-runs.md': 'runs\n', 'lib/a.js': 'a\n',
        'docs/01-guide/gated.md': 'g\n', 'tests/a.test.js': 't\n', 'docs/90-agent/x.md': 'x\n', 'docs/99-archive/y.md': 'y\n',
    });
    commit(root, '2026-03-01T00:00:00Z', { 'lib/new.js': 'n\n' });
    const claims = ['skills/fankeel-land/SKILL.md', 'docs/01-guide/what-runs.md', 'lib/a.js', 'lib/new.js', 'docs/01-guide/gated.md',
        'tests/a.test.js', 'docs/90-agent/x.md', 'docs/99-archive/y.md', '.fankeel/build/task-20260201T000000/audit.md'];
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({ task: 't', stage: 'audit', active: true, started: STARTED, updated: new Date().toISOString(), claims }));
    const dir = path.join(root, '.fankeel', 'build', 'task-20260201T000000');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'survey.md'), survey);
    if (design) fs.writeFileSync(path.join(dir, 'design.md'), design);
    return root;
}
const miss = (root) => execFileSync(process.execPath, [SCRIPT, '--root', root, '--miss', '--session', SID], { encoding: 'utf8' }).trim();

test('judgement 84\'s third case prints survey-miss: 1, naming the skill the survey never listed', () => {
    const root = fixture('- lib/a.js:1 — named\n- modules: docs/01-guide/what-runs.md — touched\n', 'added at gate: docs/01-guide/gated.md\n');
    assert.equal(miss(root), 'survey-miss: 1 — skills/fankeel-land/SKILL.md');
});

test('with no modules: line and no gate line, the guide pages count too; a new file, tests, records and the archive never do', () => {
    const root = fixture('- lib/a.js:1 — named\n', '');
    assert.equal(miss(root), 'survey-miss: 3 — skills/fankeel-land/SKILL.md, docs/01-guide/what-runs.md, docs/01-guide/gated.md');
});

test('a survey that names every file prints survey-miss: 0', () => {
    const root = fixture('- skills/fankeel-land/SKILL.md:1 — x\n- lib/a.js:1 — y\n- modules: docs/01-guide/what-runs.md — touched\n- modules: docs/01-guide/gated.md — not checked\n', '');
    assert.equal(miss(root), 'survey-miss: 0');
});

test('--miss with no task for the session says so and exits 0', () => {
    const root = tmp('fankeel-miss-none-');
    assert.match(miss(root), /no task for session/);
});
```

3. Run it and watch it fail:

```
node --test tests/survey-miss.test.js
```

預期：輸出是一般掃描的報告，不是 `survey-miss:` 開頭的一行。

4. Write the changes to `scripts/survey.js`。第 29 行的 require 改成 `const { resolveRoot, readSession, claimsOf } = require('../lib/registry.js');`，下面加 `const { dirFor } = require('../lib/handoff.js');`。`parseArgs` 裡在 `let neighbours = null;` 下加 `let miss = false;` 和 `let session = '';`，旗標判斷與回傳如下。In `scripts/survey.js`, inside `parseArgs`, beside the `--neighbours` flag:

```js
        if (argv[i] === '--miss') { miss = true; continue; }
        if (argv[i] === '--session') {
            session = argv[i + 1] !== undefined ? String(argv[++i]) : '';
            continue;
        }
    // ...the return at the end of parseArgs:
    return { root, terms, max, tree, archive, include, affected, checkReport, neighbours, miss, session };
```

5. Write `stageReports`, `addedAt` and `missReport` in `scripts/survey.js`，放在 `neighboursReport` 後面，並在 `main` 分流：

```js
// Paths a survey never has to name: tests, agent records, the archive and the
// task's own workspace (design §1).
const MISS_SKIP = ['tests/', 'docs/90-agent/', 'docs/99-archive/', '.fankeel/'];

// Every lap of one stage's report in the task's directory, joined: a survey
// run twice named files in either.
function stageReports(dir, stage) {
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { return ''; }
    const re = new RegExp('^' + stage + '(?:-\\d+)?\\.md$');
    return names.filter((n) => re.test(n)).sort()
        .map((n) => fs.readFileSync(path.join(dir, n), 'utf8')).join('\n');
}

// When git first saw `rel` added, in milliseconds, or null for a file it never
// committed: one that did not exist when the task started.
function addedAt(root, rel) {
    try {
        const out = execFileSync('git', ['log', '--diff-filter=A', '--format=%ct', '--', rel], { cwd: root, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
        const times = out.split(/\r?\n/).filter(Boolean);
        return times.length ? Number(times[times.length - 1]) * 1000 : null;
    } catch (e) {
        return null;
    }
}

// The files this task changed (its claims, not git: a neighbour's commit in a
// shared checkout is not this task's) that existed when it started, that no
// `- ` line of its survey names, and that design.md did not add at its gate.
// Prints only; audit quotes the line.
function missReport(root, sessionId) {
    if (!sessionId) return 'fankeel survey: --miss needs --session <id>.';
    const data = readSession(root, sessionId);
    if (!data) return 'fankeel survey: no task for session ' + sessionId + ' under ' + root;
    const dir = dirFor(root, data);
    const survey = dir ? stageReports(dir, 'survey') : '';
    if (!survey) return 'survey-miss: no survey report in ' + (dir || root) + ' — nothing to count against';
    const listed = survey.split(/\r?\n/).filter((l) => l.startsWith('- '));
    const atGate = stageReports(dir, 'design').split(/\r?\n/)
        .map((l) => /^added at gate:\s*(\S+)/.exec(l.trim())).filter(Boolean).map((m) => m[1].replace(/`/g, ''));
    const started = Date.parse(data.started);
    const missed = claimsOf(data)
        .filter((p) => !MISS_SKIP.some((d) => p.startsWith(d)))
        .filter((p) => !atGate.includes(p))
        .filter((p) => !listed.some((l) => l.includes(p)))
        .filter((p) => { const t = addedAt(root, p); return t !== null && t <= started; });
    return 'survey-miss: ' + missed.length + (missed.length ? ' — ' + missed.join(', ') : '');
}

// in main(), after the neighbours line:
    const { root, terms, max, tree, archive, include, affected, checkReport, neighbours, miss, session } = parseArgs(argv);
    if (checkReport !== null) return checkReportText(checkReport, root);
    if (neighbours !== null) return neighboursReport(root, neighbours);
    if (miss) return missReport(root, session);
```

6. Run them and watch them pass：

```
node --test tests/survey-miss.test.js tests/survey-neighbours.test.js tests/survey-considerations.test.js tests/survey-affected.test.js tests/survey.test.js
```

7. 回報第 1 步的三行輸出；build brain 為這個任務要 commit，只帶 `scripts/survey.js`、`tests/survey-miss.test.js`，訊息 `feat(survey): --miss counts the files a survey never named`。

## Task 5: survey 改派 opus、survey 與 audit 指標列、預算測試擴到七站

**Files:**
- Modify: `lib/stages.js` — 第 791 行加 `'survey'`；survey 指標列加 `--neighbours`；audit 指標列加 `survey.js --miss`
- Test: `tests/stages.test.js`
- Test: `tests/survey-user-map.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus

1. Write the failing test. 在 `tests/stages.test.js`，第 708 行和第 715 行的兩個 regex 換成新字樣；第 1037-1049 行那個寫死「只有 design、plan 傳 opus」的測試改成三站；第 1239-1246 行的兩個迴圈改成七站。In `tests/stages.test.js`:

```js
  // line 708:
  assert.match(rules('survey'), /Read the fankeel-survey skill on entry: ratchet the class with task\.js route; user map; --neighbours\./);
  // line 715:
  assert.match(rules('audit'), /Read the fankeel-audit skill on entry: todo-check after a move; survey\.js --miss\./);

// lines 1037-1049, the whole test:
test('the controller passes model opus for survey, design and plan and no model for the other four stages', () => {
  const { controlFor } = require('../lib/stages.js');
  const all = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
  const values = { 'stage.agents': all };
  for (const stage of all) {
    const dispatch = controlFor(stage, values, {}).rules.find((r) => r.startsWith('Dispatch one Agent'));
    const opus = ['survey', 'design', 'plan'].includes(stage);
    assert.ok(dispatch.includes('prompt `' + stage + '`, plus any new user instruction; '), stage + ': ' + dispatch);
    assert.equal(dispatch.includes('`model: opus`'), opus, stage + ': ' + dispatch);
    assert.equal(dispatch.includes('no model'), !opus, stage + ': ' + dispatch);
    assert.equal(dispatch.includes('opus'), opus, stage + ': ' + dispatch);
  }
});

  // lines 1239-1246, inside the budget test:
  for (const name of NAMES) {
    const stage = byName(name);
    assert.ok(Buffer.byteLength(stage.rules.join('\n'), 'utf8') <= stage.budget, name + ' rules alone are over ' + stage.budget + ' bytes');
  }
  for (const s of buildRegistry(require('node:path').join(__dirname, '..')).stages) {
    assert.ok(s.prompt_bytes <= s.prompt_byte_budget, s.name + ' spends ' + s.prompt_bytes + ' of ' + s.prompt_byte_budget + ' bytes');
  }
```

`NAMES` 已在 `tests/stages.test.js:6` 匯入。

2. 在 `tests/survey-user-map.test.js` 第 31 行換成新字樣。In `tests/survey-user-map.test.js`:

```js
    assert.match(rulesFor('survey').join(' '), /Read the fankeel-survey skill on entry: ratchet the class with task\.js route; user map; --neighbours\./);
```

3. Run them and watch them fail:

```
node --test tests/stages.test.js tests/survey-user-map.test.js
```

預期：兩個指標列 regex 和 survey 派 opus 的那條斷言失敗。

4. Write the changes to `lib/stages.js`。survey 的 `rules` 裡那一行、audit 的 `rules` 裡那一行、第 791 行的條件，分別換成下面三行。In `lib/stages.js`:

```js
            'Read the fankeel-survey skill on entry: ratchet the class with task.js route; user map; --neighbours.',
            'Read the fankeel-audit skill on entry: todo-check after a move; survey.js --miss.',
    'Dispatch one Agent: `subagent_type: fankeel:fankeel-brain`, prompt `' + stage + '`, plus any new user instruction; ' + (['survey', 'design', 'plan'].includes(stage) ? '`model: opus`.' : 'no model.') + ' Deep thought? AskUserQuestion first, two options; yes adds `effort: "high"`/`"xhigh"`.',
```

不改 `template`，也不改 `agents/fankeel-brain.md:5` 的 `model: sonnet`：`modules:` 的格式在 survey 技能裡（Task 6），因為 survey 的注入區塊離 `BLOCK_CAP` 只剩 -8。

5. 量注入區塊，確認兩站沒有超過 `tests/profile.test.js:537` 的下限：

```
node -e "const r=require('./lib/render.js');const b=r.blockSizes({values:{'prompt.all':'用繁體中文回答'},sources:{},unreadable:[]});console.log('survey room',2640-b.survey,'audit room',2640-b.audit)"
```

預期 survey room 約 -22（要大於 -30）、audit room 約 7（要大於 0）。不符合就回報 `BLOCKED` 附上這行，不要動 `BLOCK_CAP` 或測試的下限。

6. Run them and watch them pass：

```
node --test tests/stages.test.js tests/survey-user-map.test.js tests/stage-registry.test.js tests/profile.test.js tests/agents.test.js tests/render.test.js tests/skills.test.js
```

7. 回報；build brain 為這個任務要 commit，只帶 `lib/stages.js`、`tests/stages.test.js`、`tests/survey-user-map.test.js`，訊息 `feat(stages): survey's stage agent on opus; survey and audit pointers name --neighbours and --miss`。

## Task 6: 三份技能寫上 `--neighbours`、`--miss`、`added at gate:`

**Files:**
- Modify: `skills/fankeel-survey/SKILL.md` — 第 6 步後加 `### 6b`：跑 `--neighbours`、`modules:` 列怎麼寫、寫 gate 前跑 `--check-report`
- Modify: `skills/fankeel-audit/SKILL.md` — `## Output` 前加 `## The survey's miss`
- Modify: `skills/fankeel-design/SKILL.md` — 第 8 步 gate 段加 `added at gate:`
- Test: `tests/survey-module-miss-skills.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus

1. Write the failing test. 新檔 `tests/survey-module-miss-skills.test.js`：

```js
'use strict';
// The three skills that carry the survey-miss loop
// (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §1, §2, §4).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const flat = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');

test('the survey skill lists neighbours in one call and checks the report before the gate', () => {
    const s = flat('skills/fankeel-survey/SKILL.md');
    assert.match(s, /node <plugin>\/scripts\/survey\.js --neighbours \S+ \S+/);
    assert.match(s, /node <plugin>\/scripts\/survey\.js --check-report /);
    assert.match(s, /- modules: \S+ — not touched — /);
    assert.match(s, /do not count toward the 120 words/);
});

test('the audit skill quotes survey.js --miss as printed', () => {
    assert.match(flat('skills/fankeel-audit/SKILL.md'), /node <plugin>\/scripts\/survey\.js --miss --session <id>/);
});

test('the design skill writes added at gate: for a file the user\'s answer brought in', () => {
    assert.match(flat('skills/fankeel-design/SKILL.md'), /`added at gate: <path>`/);
});
```

2. Run it and watch it fail:

```
node --test tests/survey-module-miss-skills.test.js
```

3. Write the survey section. In `skills/fankeel-survey/SKILL.md`, after the paragraph ending `edits land.` and before `## The ratchet`, insert:

````md
### 6b. Who else reads what you found — `modules:`

The findings name the files the task will change. Their neighbours are the
files that change with them and that nobody has opened yet: on 2026-11-12,
judgement 84 found the survey had missed one in most of the tasks it read. List
them in one call, every finding's path at once:

```
node <plugin>/scripts/survey.js --neighbours lib/render.js scripts/ledger.js
```

It prints one `- modules: <path> — not checked` line per direct requirer (tests
left out) and per `.md` under `skills/`, `agents/` or `docs/01-guide/` that
names the file, twenty at most and `- modules: +<n> more — not checked` past
that. Paste them under the findings and give each a verdict: `touched`,
`not touched — <one reason>`, or leave it `not checked`. These lines do not count toward the 120 words.

```
- modules: scripts/ledger.js — touched
- modules: skills/fankeel-build/SKILL.md — not touched — names prefix() only as a command
- modules: hooks/brief.js — not checked
```

Before writing the gate, run
`node <plugin>/scripts/survey.js --check-report .fankeel/build/task-<started>/survey.md`.
It exits 1 naming every neighbour with no `modules:` line; add those lines and
run it again. Audit counts what the survey still missed (`survey.js --miss`).
````

4. Write the audit section. In `skills/fankeel-audit/SKILL.md`, before `## Output`, insert:

```md
## The survey's miss

Run `node <plugin>/scripts/survey.js --miss --session <id>` and quote its one
line above the findings, as printed: `survey-miss: <n> — <path, …>`. It counts
the files this task changed that existed when it started and that its survey
named nowhere, less `tests/`, `docs/90-agent/`, `docs/99-archive/`, `.fankeel/`
and every `added at gate:` path in design.md. It blocks nothing. It is the
measure of the survey's `modules:` check: if two or more of the next eight
audits print a number above 0, the check is not working and needs another
approach (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md).
```

5. Write the design paragraph. In `skills/fankeel-design/SKILL.md`, after the paragraph ending `the gate refuses otherwise.` in step 8, insert:

```md
When the user's answer at the gate widens the scope to a file that already
exists, write one line per such file into design.md, above its gate block:
`added at gate: <path>`. Audit's `survey.js --miss` takes those paths out of
its count, because a file the user brought in was never the survey's to find.
```

6. Run them and watch them pass，技能的總檢查一起跑（`## Output` 沒動，所以 `tests/skills.test.js:425` 照樣過）：

```
node --test tests/survey-module-miss-skills.test.js tests/skills.test.js tests/survey-user-map.test.js
```

7. 回報；build brain 為這個任務要 commit，只帶三份 `SKILL.md` 和 `tests/survey-module-miss-skills.test.js`，訊息 `docs(skills): survey lists modules:, audit quotes --miss, design writes added at gate:`。

## Task 7: 文件改寫 context.md 的交接與 survey 的模型

**Files:**
- Modify: `docs/90-agent/reference/subagents.md:615-860` — 第 623、852 行加 `survey`；`### The task's context.md` 第一段改寫成分站裁切
- Modify: `docs/01-guide/design.md` — 第 63 行「4. 記事實」列補上站名戳記
- Test: `tests/context-slice-docs.test.js`

**Interfaces:**
- Consumes: `slice`（Task 1，`lib/facts.js`：文件描述它，要等它存在）
- Produces: none

**Dispatch:** implementer, opus

指南頁 `docs/01-guide/design.md` 歸人看的指南目錄管：build brain 照自己的規則，把那一列交給 `fankeel:fankeel-writer`，第 4 步的表格列就是 writer 的 brief。

1. Write the failing test. 新檔 `tests/context-slice-docs.test.js`：

```js
'use strict';
// The pages that describe context.md say what slice() does, and which stages
// run their stage agent on opus
// (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §3, §5).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const flat = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');

test('subagents.md describes the stamp, slice() and every stage cap, and survey on opus twice', () => {
    const s = flat('docs/90-agent/reference/subagents.md');
    assert.match(s, /- <fact> — <path:line> @ <sha> \[<stage>\]/);
    assert.match(s, /`slice\(entries, \{ stage, paths \}\)` in `lib\/facts\.js`/);
    assert.match(s, /survey 2,000, design 2,000, plan 1,200, build 600, verify 800, audit 600, land 200/);
    assert.equal((s.match(/`model: opus` for `survey`, `design` and `plan`/g) || []).length, 2);
});

test('the design guide\'s fact row names the stage stamp', () => {
    assert.match(flat('docs/01-guide/design.md'), /\| 4\. 記事實 \| `context\.js add` 記下事實與 `path:line`、commit，行尾自動蓋上當下的站名/);
});
```

2. Run it and watch it fail:

```
node --test tests/context-slice-docs.test.js
```

3. Write the changes to `docs/90-agent/reference/subagents.md`。第 623 行的 `(the controller's dispatch passes \`model: opus\` for \`design\` and \`plan\`)` 改成 `(the controller's dispatch passes \`model: opus\` for \`survey\`, \`design\` and \`plan\`)`；第 852-853 行的 `passes \`model: opus\` for \`design\` and \`plan\`, the two stages whose product is a judgement, and no model for the other five` 改成 `passes \`model: opus\` for \`survey\`, \`design\` and \`plan\`, the three stages whose product is a judgement or the reading every later stage builds on, and no model for the other four`。`### The task's context.md` 下的第一段（第 817-827 行，從 `` `.fankeel/build/task-<started>/context.md` `` 到 `Every stage and every dispatched agent writes its verified facts there.`）整段換成：

```md
`.fankeel/build/task-<started>/context.md` (`contextPath` in `lib/handoff.js`)
holds what a subagent verified, one fact a line: the fact, `path:line`, the
short sha it was read at and, since 2026-11-12, the stage that added it, as
`- <fact> — <path:line> @ <sha> [<stage>]`. The stage is read off the
registry, never typed by the agent. `scripts/context.js add "<fact>" --at
<path:line> --session <id>` is the only writer (any subagent may call it), and
keeps the newest 40, dropping an exact duplicate and replacing a fact read
again at a new sha. `context.js show` marks a line whose sha is not HEAD `(舊)`.

No brief gets the whole file. `slice(entries, { stage, paths })` in
`lib/facts.js` keeps a line when its stage is the brief's own, when its stage
is upstream of it (design takes survey's; plan takes survey's and design's;
verify takes build's; survey, build, audit and land take none), when its path
is one the brief works on, or when it has no stamp at all, which is every line
written before 2026-11-12 until the cap of 40 pushes it out. It then cuts to
the stage's byte cap, oldest first: survey 2,000, design 2,000, plan 1,200,
build 600, verify 800, audit 600, land 200. The brain brief and the ordinary
brief (`pushContext` in `lib/render.js`) take the task's claims as `paths`;
`ledger.js brief --prefix` takes the group's `Files:`. Whatever the cap or
`fit()` drops is counted on one line naming the file, so the agent can open
the rest. The controller gets none of the lines: its prompt block says only
`facts: <path> (<n>)`. Every stage and every dispatched agent writes its
verified facts there.
```

4. Write the row in `docs/01-guide/design.md`。第 63 行換成：

```md
| 4. 記事實 | `context.js add` 記下事實與 `path:line`、commit，行尾自動蓋上當下的站名（例如 `[survey]`） | context.md；後段每一站只拿自己的、上游站的、和手上檔案有關的那幾行，不再重查 |
```

5. Run them and watch them pass：

```
node --test tests/context-slice-docs.test.js
node scripts/docs-check.js
```

6. 回報；build brain 為這個任務要 commit，只帶 `docs/90-agent/reference/subagents.md`、`docs/01-guide/design.md`、`tests/context-slice-docs.test.js`，訊息 `docs: context.md slice per stage; survey's stage agent on opus`。

## Coverage

| promise | task |
|---|---|
| `scripts/survey.js --miss --session <id>` 印一行 `survey-miss: <n> — <路徑, …>`，exit 0；這一步只印，不擋。 | Task 4 |
| 「真的改到」的來源是任務的 `claims`（registry 在每次 edit 落地時記下；`lib/render.js` 的 `claimsOf`），不是 git diff，所以同一份 checkout 裡鄰居的 commit 不會算進來。 | Task 4（第 1 步先查 claims 有沒有記到 implementer 改的檔） |
| 一個檔算漏，要同時符合四件事：在 claims 裡；任務開始時已經存在（`git log --diff-filter=A` 的新增時間晚於 `started` 的不算）；survey.md 的 findings 列和 `modules:` 列都沒出現它；不在 `tests/`、`docs/90-agent/`、`docs/99-archive/`、`.fankeel/` 之下。 | Task 4 |
| design.md 的 `added at gate: <路徑>` 列（第 4 節）先扣掉。 | Task 4 |
| audit 站的規則加一句：跑 `--miss`，把那一行原樣放進 audit 報告。audit.md 在換站時已經被歸檔成紀錄（`docs/90-agent/records/task-*/audit.md`），所以 land 不另外改。 | Task 5（指標列）、Task 6（audit 技能） |
| `scripts/survey.js --neighbours <path>...` 一次吃多個檔：`requireGraph`（`lib/requires.js:51`）只建一次，列出每個檔的直接 require 者，加上 `skills/`、`agents/`、`docs/01-guide/` 裡提到該檔檔名的 .md；最多 20 列，超出的合成 `+<n> more — not checked`。 | Task 3（直接 require 者不含測試，見 Risks） |
| 輸出就是 `modules:` 草稿，每列預設 `not checked`：`- modules: <path> — not checked`。 | Task 3 |
| survey 報告模板加 `modules:` 區塊；survey brain 把每列改成 `touched`、`not touched — <一句理由>` 或留 `not checked`。120 字上限不算這些列。 | Task 6（寫在 survey 技能第 6b 步，不進 `lib/stages.js` 的 template：survey 注入區塊離 `BLOCK_CAP` 只剩 -8，見 Risks） |
| `--check-report`（`scripts/survey.js:612`）多一項：對報告 findings 列的路徑重跑鄰居清單，清單上每個路徑都要在 `modules:` 有一列，缺列就 exit 1，survey gate 照現有的 gate-check 擋下。 | 部分：Task 3（exit 1）、Task 6（survey 技能要 brain 寫 gate 前跑它）。gate 本身擋下沒有任務：現有 gate-check 不呼叫 `--check-report`，接進 `hooks/gate.js` 不在這份設計裡，見 Risks |
| `--affected` 單檔模式保留不動。 | Task 3（`tests/survey-affected.test.js` 照樣過） |
| `context.js add` 在行尾蓋上加入時的站名：`- <fact> — <path:line> @ <sha> [<stage>]`。站名取自 registry 的 `stage`，不用 agent 自己填。 | Task 1 |
| 沒有站名的舊行照現在的做法，各站都給，等它自然被 CAP 擠掉。 | Task 1 |
| `scripts/context.js` 匯出一個 `slice(entries, { stage, paths })`：留下的行要符合下列其中一項：站名是這一站自己的；站名在這一站的上游表裡（design ← survey；plan ← survey, design；verify ← build；survey、build、audit、land 不收上游）；行的路徑在 `paths` 裡；沒有站名。 | Task 1（放在 `lib/facts.js`，因為 `lib/render.js` 不可以 require `scripts/`，`CONTRIBUTING.md:20`） |
| 各站的上限（位元組，超過時先丟最舊的行，並寫出檔案路徑讓 agent 自己開）：survey 2,000、design 2,000、plan 1,200、build 600、verify 800、audit 600、land 200。 | Task 1（上限）、Task 2（寫出檔案路徑） |
| 三個注入點都改成呼叫 `slice`：`lib/render.js` 的 brain brief（:701）與一般 subagent brief（:964），`paths` 是任務的 claims；`scripts/ledger.js` 的 `prefix()`（:487-519），`paths` 是這一組的 `Files:`。 | Task 2（兩個 render 呼叫點共用 `pushContext`，改它一處） |
| 主 session（controller）不拿這些行：hook 現在只印 `facts: <path> (<n>)`，保持不變。 | Task 2（不動；`tests/render.test.js:1021` 照樣過） |
| design 站 gate 之後，使用者的回答讓範圍變大時，design.md 對每個新加的既有檔寫一列 `added at gate: <path>`。 | Task 6 |
| 寫在 `skills/fankeel-design/SKILL.md` 的 gate 段，不加進 `lib/stages.js` 的 design 規則。 | Task 6 |
| `lib/stages.js:791` 的 `['design', 'plan']` 加上 `'survey'`。`agents/fankeel-brain.md:5` 的 `model: sonnet` 不動，其他站的 brain 仍是 sonnet。 | Task 5；文件 Task 7 |
| `tests/stages.test.js:1239` 的 `['verify','land']` 改成全部七站。survey 規則多約 150 bytes（736 → 約 886／2,760），audit 多約 100（479 → 約 579／2,790）。 | Task 5（實際只多 14 與 18 bytes，因為 `BLOCK_CAP` 比規則預算先到） |
