---
status: design-intent
task: task-20261127T172551
---

# 任務卡改動地圖 Implementation Plan

**Goal:** worktree 任務的任務卡讀得到 Commit、檔案與每道關卡，卡片多一個 `blocks` 改動地圖陣列，station v3 任務頁把它畫成可點的地圖與右側面板。
**Architecture:** `lib/taskcard.js` 改從 merge 範圍（或 `HEAD..<分支>`）讀 commit，不再要求分支上的 commit 帶 trailer；同一份 git log 的 `--numstat` 與 `--name-status` 算出每塊的檔案、＋～－、行數、證據與 why，塊來自任務 build 目錄裡 `.board` 根 view 的節點（`note` 寫路徑前綴），其餘依頂層目錄分塊。`station-ui/src/v3/task/` 新增 `ChangeMap.tsx`，`TaskPage.tsx` 在卡帶 `blocks` 時畫地圖；不重建 bundle（G 組做）。
**Tech Stack:** Node >=22.13（package.json `engines`），`node --test`；station-ui 是 React 19 + vitest + @testing-library/react 16.3.3（station-ui/package.json），TypeScript strict（station-ui/tsconfig.json）。
**Spec:** [../../../.fankeel/build/task-20261127T172551/design.md](../../../.fankeel/build/task-20261127T172551/design.md)
**Planned at:** 6e48f8f3a

規格來源：design.md `## 做法` 的 `lib/taskcard.js` 與 `station-ui/src/v3/task/TaskPage.tsx、task.css、TaskPage.test.tsx` 兩列、`proves it done:`、`## Design review` 第 2、6 項；mockup `.fankeel/build/2026-11-28-task-card/mockup.html`（B 改動地圖，`change-map`、`block-panel`、`card-route` 三塊）；TODO `docs/90-agent/todo/card-1.md` 與 `docs/90-agent/todo/land-23.md` 的「完成條件：」。不在本組 owns 的部分寫在 [2026-11-28-todo-patrol-6-b-card-notes.md](2026-11-28-todo-patrol-6-b-card-notes.md)。

## Global Constraints

- 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`：`lib/*.js` 是純函式、直接測，不碰 `scripts/` 或 `hooks/`；不加新依賴（`## Issue first` 的 Maintenance 條）；**每個 export 都要有 importer**，新的測試檔要先 `git add` 才看得到（`tests/source.test.js`）。
- `lib/` 是 CommonJS、`'use strict'`、4 格縮排；`station-ui/src/` 是 ESM TypeScript、2 格縮排、strict（`station-ui/tsconfig.json`，`types: ["vite/client", "node"]`）。
- `cardMd` 的六個標題 `## 要求`、`## 決定`、`## 各站`、`## 攔截`、`## Commit`、`## 檔案` 由 `tests/card-md.test.js:68` 與 `tests/task-card-schema.test.js`（對 `docs/90-agent/reference/task-card.md`）釘住；兩檔都不在本組 owns，**不得新增或改名一節**。
- `tests/card-md.test.js:108`：沒有 merge、沒有分支時仍是 `log HEAD … --grep=Fankeel-Task: task-<stamp>`；`tests/card-md.test.js:70-71`：沒記花費的站在 card.md 仍印 `—`；`tests/card-md.test.js:98` 的假 git 對任何其他呼叫回 `abc1234\tfeat: card`，新解析必須略過它。
- `cardMd` 最後把兩個數字間的 `:` 換成 `∶`（`lib/taskcard.js:331`），新字串照樣經過它。
- 任務頁 1440×900 整頁不捲、分頁在自己的框裡捲（`station-ui/src/v3/task/TaskPage.tsx:2`）；可點目標至少 44px（`task.css:5`、`:34` 的 `min-block-size: 44px`）。
- 不跑 `npm --prefix station-ui run build`、不動 `assets/station-v3/`（index 共用介面：bundle 是 G 組的）。
- 不得 Modify `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`（index：鄰居 session 正在改）。
- implementer 只跑自己的測試指令：`node --test tests/taskcard-worktree.test.js`、`node --test tests/taskcard.test.js tests/card-md.test.js`、`npm --prefix station-ui test -- src/v3/task/` 與 `npm --prefix station-ui run check`；整套由 parent 跑 `suite.js --fast`。

## Risks

- `tests/task-card-schema.test.js` 可能逐字比對各站表格的連結格式 — Task 1 — 先讀該檔，若它比對 `[x.md](x.md)` 的列，`filed` 只在 `false` 時改字，`undefined` 照舊（下面程式已如此）。
- v3 的 `/station/v3/s/<id>/card` 由 `lib/station-v3-card.js` 產生，不帶 `blocks`；那檔與 `station-ui/src/v3/types.ts` 不在任何一組 owns — Task 3 — 只經 `ChangeMap.tsx` 的 `blocksOf(card)` 讀，沒帶就是空陣列、不畫地圖；接線寫在 notes 檔。
- jsdom 量不到溢出，「40 塊與 60 檔不溢出」只能斷言數量與 CSS 規則（`overflow: auto`、兩行截斷、ellipsis） — Task 3 — 真畫面由 render reviewer 照 mockup 走 F2。
- `HEAD..fk/<id>` 在 HEAD 已含該分支時是空範圍 — Task 1 — 那時 merge 先被 `mergeOf` 找到，只有沒合併時才走分支；測試兩種都釘。

## Task 1: worktree 任務的 Commit、檔案、決定與報告連結

**Files:**
- Modify: `lib/taskcard.js` — 新增 `rangeOf`、`filesOf`、`decisionsOf`、`filedRows`；`cardInputs` 改用它們；`cardMd` 的報告欄在 `filed === false` 時印 `<name>（還沒寫）`
- Read: `lib/handoff.js` — `answeredOf(root, data)`、`handoffPath(root, data, stage, lap)`、`dirFor(root, data)`
- Read: `tests/card-md.test.js` — `:98`、`:108` 的假 git 與 HEAD 斷言必須照舊通過
- Read: `tests/task-card-schema.test.js` — 確認沒有逐字比對報告連結
- Test: `tests/taskcard-worktree.test.js`

**Interfaces:**
- Consumes: none
- Produces: `rangeOf(gitDir: string, sessionId: string, d: object, run) → { rev: string, keys: string[] }`（module 內部）、`filesOf(gitDir, range, run) → string[]`（module 內部）；`cardInputs(...).rows[i].filed: boolean`

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/taskcard-worktree.test.js`:

In `tests/taskcard-worktree.test.js`, the whole file:

```js
'use strict';
// card-1: a worktree task's branch commits carry no Fankeel-Task trailer (fk/960fee83, cddbdee20..a4d653f6b^2).
// Its card still lists them and their files, every gate the registry saw, and links only reports that exist.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const handoff = require('../lib/handoff.js');
const { cardInputs, cardMd } = require('../lib/taskcard.js');

const SID = 'cccccccc-1111-4111-8111-111111111111';
const T0 = Date.parse('2026-11-26T16:05:36.000Z');
const DATA = {
    task: 'worktree 任務', started: '2026-11-26T16:05:36.000Z', route: ['design', 'build', 'land'],
    moves: [['design', T0], ['build', T0 + 600000], ['land', T0 + 1200000]],
    gates: [{ at: T0 + 1, stage: 'design', header: '照這樣進 plan？', picked: 'Go to Plan (Recommended)' }],
    land: { integration: 'merge', at: new Date(T0 + 1500000).toISOString() },
};

function seed(merge) {
    const root = tmp('fankeel-card-wt-');
    const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 't@t');
    git('config', 'user.name', 't');
    fs.writeFileSync(path.join(root, 'a.txt'), '1\n');
    git('add', '.');
    git('commit', '-q', '-m', 'base');
    git('checkout', '-q', '-b', 'fk/cccccccc');
    fs.mkdirSync(path.join(root, 'lib'));
    fs.writeFileSync(path.join(root, 'lib', 'x.js'), 'x\n');
    git('add', '.');
    git('commit', '-q', '-m', 'feat: x');
    fs.writeFileSync(path.join(root, 'a.txt'), '2\n');
    git('commit', '-q', '-am', 'fix: a');
    git('checkout', '-q', 'main');
    // Another task's commit on main, with its own trailer: never on this card.
    fs.writeFileSync(path.join(root, 'm.txt'), 'm\n');
    git('add', '.');
    git('commit', '-q', '-m', 'docs: other', '-m', 'Fankeel-Task: task-20261101T000000');
    if (merge) git('merge', '--no-ff', '-q', '-m', 'merge: worktree 任務', '-m', 'Fankeel-Task: task-20261126T160536', 'fk/cccccccc');
    return root;
}

for (const merge of [true, false]) {
    test('a worktree task ' + (merge ? 'after its merge' : 'before its merge') + ': Commit and 檔案 list the branch commits with no trailer', () => {
        const root = seed(merge);
        const got = cardInputs(root, root, SID, DATA);
        assert.equal(got.commitsError, null);
        assert.deepEqual(got.commits.map((k) => k.subject), ['feat: x', 'fix: a']);
        assert.deepEqual(got.files, ['a.txt', 'lib/x.js']);
        const text = cardMd(got);
        assert.match(text, /^## Commit\n\n- `[0-9a-f]+` feat: x\n- `[0-9a-f]+` fix: a$/m);
        assert.match(text, /^## 檔案\n\n- `a\.txt`\n- lib\/\n  - `x\.js`$/m);
        assert.doesNotMatch(text, /docs: other/);
    });
}

test('決定 lists a gate the registry recorded even with no answer file', () => {
    const root = seed(true);
    const got = cardInputs(root, root, SID, DATA);
    assert.deepEqual(got.decisions, [{ stage: 'design', question: '照這樣進 plan？', answer: 'Go to Plan (Recommended)' }]);
    assert.match(cardMd(got), /^- design：照這樣進 plan？ → Go to Plan \(Recommended\)$/m);
});

test('a report not written yet is named, not linked; once written it is a link', () => {
    const root = seed(true);
    assert.match(cardMd(cardInputs(root, root, SID, DATA)), /\| land\.md（還沒寫） \|$/m);
    const land = handoff.handoffPath(root, DATA, 'land');
    fs.mkdirSync(path.dirname(land), { recursive: true });
    fs.writeFileSync(land, '# land\n');
    assert.match(cardMd(cardInputs(root, root, SID, DATA)), /\| \[land\.md\]\(land\.md\) \|$/m);
});
```

2. Run it and watch it fail:

```sh
node --test tests/taskcard-worktree.test.js
```

Expected: the two Commit tests fail (`commits` is `[]`, the branch commits carry no trailer), the 決定 test fails (`decisions` is `[]`), the link test fails (`[land.md](land.md)` is printed with no file).

3. Write the implementation. In `lib/taskcard.js`, directly above `// Everything the card says, read once.` (line 249), add:

In `lib/taskcard.js`, above `cardInputs`, add:

```js
// card-1: the commits a task made. Inside its merge every commit is the task's — a worktree's branch commits
// carry no Fankeel-Task trailer (fk/960fee83, cddbdee20..a4d653f6b^2) — so none is asked for; an unmerged
// branch is read as HEAD..<branch> the same way; only HEAD itself, shared with every other task, by trailer.
function rangeOf(gitDir, sessionId, d, run) {
    const merge = mergeOf(gitDir, sessionId, d, run);
    if (merge) return { rev: merge.sha + '^1..' + merge.sha, keys: [] };
    const left = leftoverOf(gitDir, d, sessionId, run);
    if (left.branch) return { rev: 'HEAD..' + left.name, keys: [] };
    return { rev: 'HEAD', keys: ['--grep=Fankeel-Task: task-' + stampOf(d)] };
}
const filesOf = (gitDir, range, run) => [...new Set((run(gitDir, ['log', range.rev, '--no-merges', '--fixed-strings', ...range.keys, '--name-only', '--format=']) || '')
    .split(/\r?\n/).map((s) => s.trim()).filter(Boolean))].sort();

// card-1: every gate the task stopped at. The answer files give question and answer; a gate the registry
// recorded (d.gates) at a stage with no answer file still gets a row: its header and what was picked.
function decisionsOf(root, d) {
    const out = handoff.answeredOf(root, d).map((a) => ({ stage: a.stage, question: a.question, answer: a.answer }));
    const have = new Set(out.map((a) => a.stage));
    for (const g of Array.isArray(d.gates) ? d.gates : []) {
        if (!g || typeof g !== 'object' || typeof g.stage !== 'string' || have.has(g.stage)) continue;
        out.push({ stage: g.stage, question: String(g.header || ''), answer: g.picked == null ? '未回' : String(g.picked) });
    }
    return out;
}

// card-1: a report link the card can open. `filed` is whether the handoff is on disk; cardMd names a
// report that is not, rather than link to a file that does not exist yet (land.md at task.js land).
function filedRows(root, d, rows) {
    return rows.map((r) => {
        const lap = Number((/-(\d+)\.md$/.exec(r.report) || [])[1] || 1);
        let file = null;
        try { file = handoff.handoffPath(root, d, r.stage, lap); } catch (e) { file = null; }
        return Object.assign({}, r, { filed: Boolean(file && fs.existsSync(file)) });
    });
}
```

4. In `lib/taskcard.js`, replace the whole `cardInputs` function (lines 253-287) with:

In `lib/taskcard.js`, `cardInputs` becomes:

```js
function cardInputs(root, gitDir, sessionId, data, run = git) {
    const d = data || {};
    const landAt = d.land ? Date.parse(d.land.at) : NaN;
    const stamp = stampOf(d);
    let commits = [];
    let files = [];
    let commitsError = null;
    const watched = (dir, args) => { const out = run(dir, args); if (out === null && !commitsError) commitsError = 'git ' + args.join(' ') + ' failed'; return out; };
    if (stamp) {
        const range = rangeOf(gitDir, sessionId, d, watched);
        commits = (watched(gitDir, ['log', range.rev, '--no-merges', '--reverse', '--fixed-strings', ...range.keys, '--format=%h%x09%s']) || '')
            .split(/\r?\n/).filter((l) => l.includes('\t'))
            .map((l) => ({ sha: l.slice(0, l.indexOf('\t')), subject: l.slice(l.indexOf('\t') + 1) }));
        files = filesOf(gitDir, range, watched);
    }
    const fields = d.record && d.record.fields;
    return {
        task: typeof d.task === 'string' && d.task ? d.task : sessionId,
        ask: fields && typeof fields.ask === 'string' && fields.ask ? fields.ask : (typeof d.task === 'string' ? d.task : ''),
        decisions: decisionsOf(root, d),
        tasks: tasksOf(root, d),
        rows: filedRows(root, d, stageRows(d, Number.isFinite(landAt) ? landAt : Date.now())),
        intercepts: stamp ? intercepts.summary(root, { task: 'task-' + stamp }) : { total: 0, byRule: [], recent: [] },
        commits,
        files,
        commitsError,
        gap: gapOf(d.land),
        // land-23: false for a card written before task.js land recorded the land (task.js down, land.js clean).
        landed: Boolean(d.land),
    };
}
```

5. In `lib/taskcard.js` `cardMd`, replace the row line (line 317):

In `lib/taskcard.js`, the `for (const r of c.rows)` line in `cardMd` becomes:

```js
    for (const r of c.rows) out.push('| ' + r.stage + ' | ' + r.date + ' | ' + span(r.minutes) + ' | ' + r.cost + ' | ' + (r.filed === false ? r.report + '（還沒寫）' : '[' + r.report + '](' + r.report + ')') + ' |');
```

6. Run it and watch it pass, with the two neighbouring card tests that pin the old behaviour:

```sh
node --test tests/taskcard-worktree.test.js tests/card-md.test.js tests/task-card-schema.test.js tests/taskcard.test.js
```

7. Commit:

```sh
git add tests/taskcard-worktree.test.js
git commit -o lib/taskcard.js tests/taskcard-worktree.test.js -m "fix: task card reads a worktree task's commits from its merge range" -m "Fankeel-Task: task-20261127T172551"
```

## Task 2: 卡片的 `blocks` 改動地圖

**Files:**
- Modify: `lib/taskcard.js` — 新增 `statsOf`、`evidenceOf`、`boardNodes`、`blocksOf`、`blocksFor`；`cardInputs` 與 `cardOf` 多一個 `blocks`；export `blocksFor`
- Read: `lib/suite.js` — `readRecord(root, data)`、`recordPath(root, data)`
- Read: `lib/handoff.js` — `dirFor(root, data)`：任務 build 目錄，`.board` 放在那裡（`lib/board.js:2`）
- Read: `lib/chartroom/README.md` — `.board` 格式：第一行 header `{"chartroom":1,…,"root":<view>}`，每行一筆，`node` 帶 `in`、`label`、`note`
- Test: `tests/taskcard.test.js`

**Interfaces:**
- Consumes: `rangeOf(gitDir, sessionId, d, run) → { rev, keys }`、`filesOf(gitDir, range, run) → string[]`（Task 1，同檔）
- Produces: index 共用介面 `blocks` — `card.blocks: Array<{ name: string, kind: '+'|'~'|'-', files: string[], add: number, del: number, evidence: 'verified'|'partial'|'none', why: string }>`，在 `cardInputs(root, gitDir, sessionId, data, run?)` 與 `cardOf(root, sessionId, data, run?)` 的回傳上；`blocksFor(root: string, gitDir: string, sessionId: string, data: object, run?: (dir: string, args: string[]) => string | null) → Block[]`（給 v3 card 端點接線用）

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

規則（寫進程式註解，也是 Task 3 `ChangeMap.tsx` `untested` 的同一條）：
- 塊來源：任務 build 目錄裡除 `gate.board` 外的每個 `*.board`，根 view 中 `note` 含路徑前綴（含 `/` 或 `.` 的詞，逗號、`、` 或空白分隔）的節點；label 第一行是名字，其後各行是 why。前綴以 `/` 結尾時比對開頭，否則比對等於或 `<前綴>/` 開頭。
- 沒有節點認領的檔：依頂層目錄分塊，名字 `lib/` 這種；放在根目錄的檔歸 `（根目錄）`。
- kind：每檔最後一次狀態 `D` 是 `－`，第一次 `A` 是 `＋`，其餘 `～`；全塊同為 `+` 或 `-` 才是那個，否則 `~`。
- evidence：suite 紀錄不是 `ok: true` → `none`；塊內程式檔（`.js .cjs .mjs .ts .tsx .jsx`，不算測試檔）全部有本任務改到的測試檔名以 `<stem>.` 或 `<stem>-` 開頭 → `verified`，部分 → `partial`，沒有 → `none`；塊內沒有程式檔時，有測試檔就是 `verified`，否則 `none`。
- why：板子節點的 why，沒有就是碰過這塊檔案的前兩個 commit subject，用 `；` 接。

1. Write the failing tests. In `tests/taskcard.test.js`, below the line that requires the tmp helper, add `const handoff = require('../lib/handoff.js');`, then append at the end of the file:

In `tests/taskcard.test.js`, append:

```js
// The index 共用介面 `blocks`: the change map a card carries (design 2026-11-28 任務卡 B 改動地圖).
const B = 'bbbbbbbb-1111-4111-8111-111111111111';
const BDATA = { task: '地圖', stage: 'land', route: ['build', 'land'], active: false, claims: [], started: '2026-11-06T10:00:00.000Z', updated: '2026-11-06T12:00:00.000Z', moves: [['build', 1], ['land', 2]] };
function seedDirs() {
    const root = tmp('fankeel-taskcard-blocks-');
    const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
    const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), text); };
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 't@t');
    git('config', 'user.name', 't');
    put('lib/old.js', '1\n');
    put('docs/x.md', '# x\n');
    git('add', '.');
    git('commit', '-q', '-m', 'base');
    git('checkout', '-q', '-b', 'fk/bbbbbbbb');
    put('lib/foo.js', 'a\nb\nc\n');
    put('tests/foo.test.js', 'x\n');
    git('add', '.');
    git('commit', '-q', '-m', 'feat: foo');
    put('lib/old.js', '2\n');
    git('commit', '-q', '-am', 'fix: bar');
    git('rm', '-q', 'docs/x.md');
    git('commit', '-q', '-m', 'docs: drop x');
    git('checkout', '-q', 'main');
    git('merge', '--no-ff', '-q', '-m', 'merge: 地圖', '-m', 'Fankeel-Task: task-20261106T100000', 'fk/bbbbbbbb');
    registry.ensureLayout(root);
    const rec = suite.recordPath(root, BDATA);
    fs.mkdirSync(path.dirname(rec), { recursive: true });
    fs.writeFileSync(rec, JSON.stringify({ sha: null, at: 1, command: 'npm test', pass: 3, fail: 0, ok: true, ms: 5 }));
    return root;
}

test('blocks: the worktree merge with no trailer on its commit still gives Commit, 檔案 and a block', () => {
    const root = seed();
    const c = taskcard.cardInputs(root, root, A, registry.readSession(root, A));
    assert.deepEqual(c.commits.map((k) => k.subject), ['work']);
    assert.deepEqual(c.files, ['b.txt']);
    assert.deepEqual(c.blocks, [{ name: '（根目錄）', kind: '+', files: ['b.txt'], add: 2, del: 0, evidence: 'none', why: 'work' }]);
    assert.deepEqual(taskcard.cardOf(root, A).blocks, c.blocks);
});

test('blocks: no board, one block per top directory, with kind, lines, evidence and why', () => {
    const root = seedDirs();
    assert.deepEqual(taskcard.cardInputs(root, root, B, BDATA).blocks, [
        { name: 'docs/', kind: '-', files: ['docs/x.md'], add: 0, del: 1, evidence: 'none', why: 'docs: drop x' },
        { name: 'lib/', kind: '~', files: ['lib/foo.js', 'lib/old.js'], add: 4, del: 1, evidence: 'partial', why: 'feat: foo；fix: bar' },
        { name: 'tests/', kind: '+', files: ['tests/foo.test.js'], add: 1, del: 0, evidence: 'verified', why: 'feat: foo' },
    ]);
});

test('blocks: a board node naming a path prefix in its note takes those files; gate.board and other views do not', () => {
    const root = seedDirs();
    const dir = handoff.dirFor(root, BDATA);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'change.board'), [
        '{"chartroom":1,"title":"t","root":"main"}',
        '{"view":"main","title":"t","dir":"TB"}',
        '{"node":"core","in":"main","label":"卡片核心\\n改讀 merge 範圍","note":"lib/"}',
        '{"view":"side","title":"s"}',
        '{"node":"other","in":"side","label":"別的","note":"tests/"}',
    ].join('\n') + '\n');
    fs.writeFileSync(path.join(dir, 'gate.board'), '{"chartroom":1,"root":"g"}\n{"view":"g"}\n{"node":"d","in":"g","label":"文件","note":"docs/"}\n');
    const blocks = taskcard.blocksFor(root, root, B, BDATA);
    assert.deepEqual(blocks.map((b) => b.name), ['docs/', '卡片核心', 'tests/']);
    const core = blocks[1];
    assert.equal(core.why, '改讀 merge 範圍');
    assert.deepEqual(core.files, ['lib/foo.js', 'lib/old.js']);
    assert.equal(core.evidence, 'partial');
});

test('blocks: with no passing suite record every block is none', () => {
    const root = seedDirs();
    fs.rmSync(suite.recordPath(root, BDATA));
    assert.deepEqual(taskcard.blocksFor(root, root, B, BDATA).map((b) => b.evidence), ['none', 'none', 'none']);
});

test('blocks: a failed git read leaves no blocks and says 讀不到', () => {
    const c = taskcard.cardInputs(tmp('fankeel-taskcard-blocks-'), tmp('fankeel-taskcard-blocks-'), B, BDATA, () => null);
    assert.deepEqual(c.blocks, []);
    assert.equal(typeof c.commitsError, 'string');
});
```

2. Run them and watch them fail:

```sh
node --test tests/taskcard.test.js
```

Expected: the five new tests fail (`blocks` is undefined, `taskcard.blocksFor is not a function`); the six old ones pass.

3. Write the implementation. In `lib/taskcard.js`, directly above `// Everything the card says, read once.`, below Task 1's `filedRows`, add:

In `lib/taskcard.js`, add the block helpers:

```js
// ---- blocks: the change map (design 2026-11-28 任務卡 B 改動地圖; plan index 共用介面 `blocks`).
// station-ui/src/v3/task/ChangeMap.tsx `untested` applies the same test-name rule on the page.
const CODE = /\.(?:[cm]?js|tsx?|jsx)$/;
const isTest = (f) => /(^|\/)tests?\//.test(f) || /\.test\.[cm]?[jt]sx?$/.test(f);
const baseOf = (f) => f.slice(f.lastIndexOf('/') + 1);
const stemOf = (f) => baseOf(f).replace(/\.[^.]+$/, '');
// A source file is tested when a test file this task changed is named after it: `<stem>.…` or `<stem>-…`.
const testedBy = (f, tests) => tests.some((t) => baseOf(t).startsWith(stemOf(f) + '.') || baseOf(t).startsWith(stemOf(f) + '-'));
const ROOT_BLOCK = '（根目錄）';

// Per file over the task's range: lines added and deleted, its first and last status letter, and the
// subjects of the commits that touched it, oldest first. Lines that are not numstat or name-status rows
// (a fake git's `abc1234\tfeat: card`) are skipped.
function statsOf(gitDir, range, run) {
    const at = new Map();
    const of = (p) => {
        if (!at.has(p)) at.set(p, { add: 0, del: 0, first: null, last: null, subjects: [] });
        return at.get(p);
    };
    const args = (kind) => ['log', range.rev, '--no-merges', '--reverse', '--fixed-strings', ...range.keys, kind, '--format=%x1e%s'];
    let subject = '';
    for (const line of String(run(gitDir, args('--numstat')) || '').split(/\r?\n/)) {
        if (line.startsWith('\x1e')) { subject = line.slice(1); continue; }
        const p = line.split('\t');
        if (p.length !== 3 || !/^(\d+|-)$/.test(p[0]) || !/^(\d+|-)$/.test(p[1])) continue;
        const s = of(p[2]);
        s.add += Number(p[0]) || 0;
        s.del += Number(p[1]) || 0;
        if (subject && !s.subjects.includes(subject)) s.subjects.push(subject);
    }
    for (const line of String(run(gitDir, args('--name-status')) || '').split(/\r?\n/)) {
        const p = line.split('\t');
        if (p.length < 2 || !/^[ACDMRTU]\d*$/.test(p[0])) continue;
        const s = of(p[p.length - 1]);
        if (s.first === null) s.first = p[0][0];
        s.last = p[0][0];
    }
    return at;
}

// verified: every source file in the block has a test this task changed, and the suite passed; partial:
// some do; none: no test, or no passing suite record. A block with no source file is verified when it
// holds a test, else none.
function evidenceOf(files, all, suiteOk) {
    if (suiteOk !== true) return 'none';
    const tests = all.filter(isTest);
    const code = files.filter((f) => CODE.test(f) && !isTest(f));
    if (!code.length) return files.some(isTest) ? 'verified' : 'none';
    const n = code.filter((f) => testedBy(f, tests)).length;
    return n === code.length ? 'verified' : n ? 'partial' : 'none';
}

function suiteOkOf(root, d) {
    try {
        const r = suite.readRecord(root, d);
        return Boolean(r && !r.unreadable && r.ok === true);
    } catch (e) { return false; }
}

// The task's own boards (every `*.board` in its build directory but gate.board, which is redrawn per
// stage): each node in the board's root view whose `note` names path prefixes. The label's first line is
// the block's name, the lines after it its why.
function boardNodes(root, d) {
    let dir = null;
    let names = [];
    try {
        dir = handoff.dirFor(root, d);
        names = fs.readdirSync(dir).filter((n) => n.endsWith('.board') && n !== 'gate.board').sort();
    } catch (e) { return []; }
    const out = [];
    for (const name of names) {
        let text = '';
        try { text = fs.readFileSync(path.join(dir, name), 'utf8'); } catch (e) { continue; }
        const recs = [];
        for (const line of text.replace(/^﻿/, '').split(/\r?\n/)) {
            if (!line.trim()) continue;
            try { recs.push(JSON.parse(line)); } catch (e) { /* a bad line names no block */ }
        }
        const head = recs[0] && recs[0].chartroom ? recs[0] : null;
        const view = head && typeof head.root === 'string' ? head.root : (recs.find((r) => typeof r.view === 'string') || {}).view;
        for (const r of recs) {
            if (typeof r.node !== 'string' || r.in !== view || typeof r.note !== 'string') continue;
            const prefixes = r.note.split(/[,，、\s]+/).map((s) => s.replace(/`/g, '').trim()).filter((s) => s && /[/.]/.test(s));
            if (!prefixes.length) continue;
            const lines = String(typeof r.label === 'string' ? r.label : r.node).split(/\r?\n/);
            out.push({ name: lines[0].trim() || r.node, why: lines.slice(1).join(' ').trim(), prefixes });
        }
    }
    return out;
}

const claims = (p, f) => (p.endsWith('/') ? f.startsWith(p) : f === p || f.startsWith(p + '/'));

function blocksOf(root, d, files, stats, suiteOk) {
    const nodes = boardNodes(root, d);
    const groups = [];
    const byName = new Map();
    const put = (name, why, f) => {
        if (!byName.has(name)) {
            const g = { name, why, files: [] };
            byName.set(name, g);
            groups.push(g);
        }
        byName.get(name).files.push(f);
    };
    for (const f of files) {
        const n = nodes.find((x) => x.prefixes.some((p) => claims(p, f)));
        // No board, or a file no node names: one block per top-level directory.
        if (n) put(n.name, n.why, f);
        else put(f.includes('/') ? f.slice(0, f.indexOf('/') + 1) : ROOT_BLOCK, '', f);
    }
    return groups.map((g) => {
        const s = g.files.map((f) => stats.get(f) || { add: 0, del: 0, first: null, last: null, subjects: [] });
        const kinds = s.map((x) => (x.last === 'D' ? '-' : x.first === 'A' ? '+' : '~'));
        const subjects = [...new Set(s.flatMap((x) => x.subjects))];
        return {
            name: g.name,
            kind: kinds.every((k) => k === '+') ? '+' : kinds.every((k) => k === '-') ? '-' : '~',
            files: g.files.slice().sort(),
            add: s.reduce((n, x) => n + x.add, 0),
            del: s.reduce((n, x) => n + x.del, 0),
            evidence: evidenceOf(g.files, files, suiteOk),
            why: g.why || subjects.slice(0, 2).join('；'),
        };
    });
}

// The blocks alone, for a reader that has no card inputs (the v3 card endpoint). [] on any failed git read.
function blocksFor(root, gitDir, sessionId, data, run = git) {
    const d = data || {};
    if (!stampOf(d)) return [];
    let failed = false;
    const watched = (dir, args) => { const out = run(dir, args); if (out === null) failed = true; return out; };
    const range = rangeOf(gitDir, sessionId, d, watched);
    const files = filesOf(gitDir, range, watched);
    if (failed) return [];
    return blocksOf(root, d, files, statsOf(gitDir, range, run), suiteOkOf(root, d));
}
```

4. In `lib/taskcard.js` `cardInputs` (Task 1's version), add `let blocks = [];` under `let commitsError = null;`, and inside `if (stamp) {` after `files = filesOf(gitDir, range, watched);` add:

In `lib/taskcard.js`, inside `cardInputs`'s `if (stamp)` block:

```js
        // The stats go through `run`, not `watched`: a failed stats read leaves the counts at 0, not Commit 讀不到.
        if (!commitsError) blocks = blocksOf(root, d, files, statsOf(gitDir, range, run), suiteOkOf(root, d));
```

and in its returned object, after `files,`, add the line `blocks,`.

5. In `lib/taskcard.js` `cardOf`, after the `leftover:` line, add:

In `lib/taskcard.js`, in `cardOf`'s returned object:

```js
        blocks: blocksFor(root, root, sessionId, d, run),
```

6. In `lib/taskcard.js`, the export line becomes:

In `lib/taskcard.js`, the last line:

```js
module.exports = { cardOf, linesOf, find, cardFor, settled, persist, stageRows, cardInputs, cardMd, blocksFor, SECTIONS };
```

7. Run them and watch them pass, with every test that reads the card:

```sh
node --test tests/taskcard.test.js tests/taskcard-worktree.test.js tests/card-md.test.js tests/taskcard-gap.test.js tests/taskcard-retry.test.js tests/taskcard-ignore.test.js tests/taskcard-static.test.js tests/task-card-schema.test.js
```

8. Commit:

```sh
git commit -o lib/taskcard.js tests/taskcard.test.js -m "feat: task card carries a blocks change map" -m "Fankeel-Task: task-20261127T172551"
```

## Task 3: 任務頁的改動地圖與右側面板

**Files:**
- Modify: `station-ui/src/v3/task/TaskPage.tsx` — 卡帶 `blocks` 時在關卡與分頁之間畫 `<ChangeMap>`；路線上沒記花費的站畫「未記」
- Modify: `station-ui/src/v3/task/ChangeMap.tsx` — 新檔：`Block` 型別、`blocksOf(card)`、`untested(block, all)`，地圖（`change-map`）與右側面板（`block-panel`）
- Modify: `station-ui/src/v3/task/task.css` — 加 `tc-body`、`tc-map`、`tc-board`、`tc-node`、`tc-side`、`tc-file`、`tc-unk` 等規則
- Read: `station-ui/src/v3/types.ts` — `Card`（`:86`）沒有 `blocks`，不改它
- Read: `station-ui/src/v3/task/GateAnswer.tsx` — `usdText`、`waitText`
- Read: `station-ui/src/v3/task/fixtures.ts` — `CARD_FX`
- Read: `.fankeel/build/2026-11-28-task-card/mockup.html` — `cm-map`、`cm-node`、`cm-side`、`cm-file` 的樣子（`:29-112`）
- Test: `station-ui/src/v3/task/ChangeMap.test.tsx`
- Test: `station-ui/src/v3/task/TaskPage.test.tsx`

**Interfaces:**
- Consumes: index 共用介面 `blocks` — `Array<{ name: string, kind: '+'|'~'|'-', files: string[], add: number, del: number, evidence: 'verified'|'partial'|'none', why: string }>`，在 v3 card JSON 的 `blocks`（沒帶時當空陣列）
- Produces: `ChangeMap({ blocks }: { blocks: Block[] }): JSX.Element`；`blocksOf(card: Card): Block[]`；`untested(block: Block, all: Block[]): string[]`

**Flows:** F2

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. Create `station-ui/src/v3/task/ChangeMap.test.tsx`:

In `station-ui/src/v3/task/ChangeMap.test.tsx`, the whole file:

```tsx
// covers: v3-task#change-map
// covers: v3-task#block-panel
// station-ui/src/v3/task/ChangeMap.test.tsx — 任務卡改動地圖：點一塊面板出現、還沒驗在檔案前、40 塊與 60 檔留在自己的框裡。
import { fireEvent, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChangeMap, untested, type Block } from './ChangeMap';
const B: Block[] = [
  { name: 'lib/', kind: '~', files: ['lib/foo.js', 'lib/old.js'], add: 4, del: 1, evidence: 'partial', why: 'feat: foo；fix: bar' },
  { name: 'tests/', kind: '+', files: ['tests/foo.test.js'], add: 1, del: 0, evidence: 'verified', why: 'feat: foo' },
  { name: 'docs/', kind: '-', files: ['docs/x.md'], add: 0, del: 1, evidence: 'none', why: '' },
];
const KINDS = ['+', '~', '-'] as const;
const many = (n: number, first: number): Block[] => Array.from({ length: n }, (_, i) => ({
  name: 'block-' + i + '：一個很長很長、要折兩行然後省略的塊名字，例如 gate 圖真實測試四問題',
  kind: KINDS[i % 3],
  files: Array.from({ length: i === 0 ? first : 1 }, (_, j) => 'station-ui/src/v3/task/very/deep/path/' + i + '/file-' + j + '.tsx'),
  add: i * 10, del: i, evidence: 'none', why: '',
}));
const css = readFileSync(resolve(__dirname, 'task.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (sel: string) => (new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}').exec(css) ?? [])[1] ?? '';
const panel = () => document.querySelector('[data-block="block-panel"]')!;
const nodes = () => [...document.querySelectorAll<HTMLButtonElement>('[data-action="pick-block"]')];
describe('ChangeMap', () => {
  it('starts with no block picked; clicking one fills the panel with why, proof, what is not verified and files', () => {
    render(<ChangeMap blocks={B} />);
    expect(panel().getAttribute('data-state')).toBe('empty');
    fireEvent.click(nodes()[0]);
    expect(nodes()[0].getAttribute('aria-pressed')).toBe('true');
    expect(panel().hasAttribute('data-state')).toBe(false);
    expect(panel().textContent).toContain('feat: foo；fix: bar');
    expect(panel().textContent).toContain('部分');
    expect([...panel().querySelectorAll('.tc-list li')].map((li) => li.textContent)).toEqual(['lib/old.js']);
    expect(panel().querySelectorAll('.tc-files li')).toHaveLength(2);
    fireEvent.click(nodes()[0]);
    expect(panel().getAttribute('data-state')).toBe('empty');
  });
  it('the panel reads 為什麼改, 怎麼證明, 還沒驗, then 檔案', () => {
    render(<ChangeMap blocks={B} />);
    fireEvent.click(nodes()[2]);
    expect([...panel().querySelectorAll('h3')].map((h) => h.textContent)).toEqual(['為什麼改', '怎麼證明', '還沒驗', '檔案']);
    expect(panel().textContent).toContain('沒有寫');
  });
  it('each node shows its glyph, evidence, file count and lines', () => {
    render(<ChangeMap blocks={B} />);
    const [lib, tests, docs] = nodes();
    expect(lib.getAttribute('data-kind')).toBe('~');
    expect(tests.getAttribute('data-ev')).toBe('verified');
    expect(docs.textContent).toContain('－');
    expect(lib.textContent).toContain('2 檔');
    expect(lib.textContent).toContain('+4');
    expect(lib.textContent).toContain('−1');
  });
  it('untested matches a test by the source file stem', () => {
    expect(untested(B[0], B)).toEqual(['lib/old.js']);
    expect(untested(B[1], B)).toEqual([]);
    expect(untested(B[2], B)).toEqual([]);
  });
  it('40 blocks and a 60-file block stay inside their own scrolling boxes', () => {
    const big = many(40, 60);
    render(<ChangeMap blocks={big} />);
    expect(nodes()).toHaveLength(40);
    for (const [i, n] of nodes().entries()) expect(n.getAttribute('title')).toBe(big[i].name);
    fireEvent.click(nodes()[0]);
    expect(panel().querySelectorAll('.tc-files li')).toHaveLength(60);
    expect(rule('.tc-board')).toContain('overflow: auto');
    expect(rule('.tc-side')).toContain('overflow: auto');
    expect(rule('.tc-name')).toContain('-webkit-line-clamp: 2');
    expect(rule('.tc-dir')).toContain('text-overflow: ellipsis');
    expect(rule('.tc-file')).toContain('min-block-size: 44px');
    expect(rule('.tc-body')).toContain('max-block-size: 45%');
  });
});
```

2. In `station-ui/src/v3/task/TaskPage.test.tsx`, add two tests inside the `describe('TaskPage', …)` block, after the last `it(…)`:

In `station-ui/src/v3/task/TaskPage.test.tsx`, append inside `describe`:

```tsx
  it('a card with blocks draws the change map above the tabs; one without draws none', () => {
    const withBlocks = { ...CARD_FX, blocks: [{ name: 'lib/', kind: '~', files: ['lib/taskcard.js'], add: 3, del: 1, evidence: 'none', why: 'fix: card' }] };
    poll(withBlocks);
    const { unmount } = render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    const map = document.querySelector('[data-block="change-map"]')!;
    expect(map).toBeTruthy();
    const detail = document.querySelector('[data-block="card-detail"]')!;
    expect(map.compareDocumentPosition(detail) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /lib\// }));
    expect(document.querySelector('[data-block="block-panel"]')!.textContent).toContain('fix: card');
    unmount();
    poll(CARD_FX);
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    expect(document.querySelector('[data-block="change-map"]')).toBeNull();
  });
  it('a stage that ran with no recorded spend says 未記, never $0', () => {
    poll({ ...CARD_FX, stages: [{ ...CARD_FX.stages[0], usd: null }, ...CARD_FX.stages.slice(1)] });
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    const first = document.querySelector('[data-block="card-route"] li')!;
    expect(first.querySelector('.tc-unk')!.textContent).toBe('未記');
  });
```

3. Run them and watch them fail:

```sh
npm --prefix station-ui test -- src/v3/task/
```

Expected: ChangeMap.test.tsx fails: the ChangeMap module does not exist yet; the two new TaskPage tests fail (no `change-map`, no `.tc-unk`).

4. Write `station-ui/src/v3/task/ChangeMap.tsx` — the data shape (plan index 共用介面 `blocks`) and the 還沒驗 rule sit at its top:

In `station-ui/src/v3/task/ChangeMap.tsx`, the whole file:

```tsx
// station-ui/src/v3/task/ChangeMap.tsx — 任務卡 B 改動地圖（.fankeel/build/2026-11-28-task-card/mockup.html 的 change-map、block-panel）：
// 每塊一顆按鈕，標 ＋～－、證據、檔數與 +/− 行；點一塊右側出現為什麼改、怎麼證明、還沒驗、檔案。地圖與面板各在自己的框裡捲。
// Block 是 plan index 共用介面 `blocks`（lib/taskcard.js blocksOf 產生）；untested 和 lib/taskcard.js evidenceOf 同一條測試檔名規則。
// v3 Card 型別（../types.ts）沒有 blocks，blocksOf 這裡讀，不改它。
import { useState } from 'react';
import type { Card } from '../types';
export type Block = { name: string; kind: '+' | '~' | '-'; files: string[]; add: number; del: number; evidence: 'verified' | 'partial' | 'none'; why: string };
/** /station/v3/s/<id>/card 帶了 blocks 就是它，沒帶是空陣列：任務頁不畫地圖。 */
export function blocksOf(card: Card): Block[] {
  const b = (card as Card & { blocks?: unknown }).blocks;
  return Array.isArray(b) ? (b as Block[]) : [];
}
const CODE = /\.(?:[cm]?js|tsx?|jsx)$/;
const isTest = (f: string) => /(^|\/)tests?\//.test(f) || /\.test\.[cm]?[jt]sx?$/.test(f);
const baseOf = (f: string) => f.slice(f.lastIndexOf('/') + 1);
const stemOf = (f: string) => baseOf(f).replace(/\.[^.]+$/, '');
/** 這塊裡沒有對應測試的程式檔：這次改到的測試檔名以 `<stem>.` 或 `<stem>-` 開頭才算。 */
export function untested(block: Block, all: Block[]): string[] {
  const tests = all.flatMap((b) => b.files).filter(isTest);
  return block.files
    .filter((f) => CODE.test(f) && !isTest(f))
    .filter((f) => !tests.some((t) => baseOf(t).startsWith(stemOf(f) + '.') || baseOf(t).startsWith(stemOf(f) + '-')));
}
export const GLYPH = { '+': '＋', '~': '～', '-': '－' } as const;
export const KIND_TEXT = { '+': '新增', '~': '修改', '-': '刪除' } as const;
export const EVIDENCE = { verified: '已驗', partial: '部分', none: '沒驗' } as const;
export const MARK = { verified: '✓', partial: '◐', none: '○' } as const;
const PROOF = {
  verified: '這塊的程式檔都有這次改到的測試，suite 過了。',
  partial: '只有一部分程式檔有這次改到的測試。',
  none: '沒有這次改到的測試，或 suite 沒過、沒紀錄。',
} as const;
export function ChangeMap({ blocks }: { blocks: Block[] }) {
  const [at, setAt] = useState<number | null>(null);
  const files = blocks.reduce((n, b) => n + b.files.length, 0);
  const max = Math.max(1, ...blocks.map((b) => b.add + b.del));
  const b = at === null ? null : blocks[at] ?? null;
  const gaps = b ? untested(b, blocks) : [];
  return (
    <div className="tc-body" data-block="card-body">
      <section className="tc-map" data-block="change-map" aria-labelledby="tc-map-t">
        <div className="tc-map-h">
          <h2 id="tc-map-t">改了哪些塊</h2>
          <span>{blocks.length} 塊 · {files} 檔</span>
          <ul className="tc-legend" aria-label="圖例">
            <li>＋ 新增</li><li>～ 修改</li><li>－ 刪除</li><li>✓ 已驗 · ◐ 部分 · ○ 沒驗</li>
          </ul>
        </div>
        <div className="tc-board" data-block="map-board">
          {blocks.map((x, i) => (
            <button key={x.name} type="button" className="tc-node" data-action="pick-block" data-kind={x.kind} data-ev={x.evidence}
              aria-pressed={i === at} title={x.name} onClick={() => setAt(i === at ? null : i)}>
              <span className="tc-node-t">
                <span className="tc-g" aria-hidden="true">{GLYPH[x.kind]}</span>
                <span className="tc-name" dir="auto">{x.name}</span>
                <span className="tc-ev" aria-hidden="true">{MARK[x.evidence]}</span>
                <span className="sr-only">{KIND_TEXT[x.kind]}，{EVIDENCE[x.evidence]}</span>
              </span>
              <span className="tc-node-m"><span>{x.files.length} 檔</span><span>+{x.add}</span><span>−{x.del}</span></span>
              <span className="tc-bar" aria-hidden="true">
                <i style={{ inlineSize: (x.add / max) * 100 + '%' }} />
                <i style={{ inlineSize: (x.del / max) * 100 + '%' }} />
              </span>
            </button>
          ))}
        </div>
      </section>
      <aside className="tc-side" data-block="block-panel" data-state={b ? undefined : 'empty'} aria-label="選中的塊" aria-live="polite">
        {b ? (
          <>
            <h2 className="tc-p-h" title={b.name}>
              <span aria-hidden="true">{GLYPH[b.kind]}</span><span dir="auto">{b.name}</span>
              <span className="tc-p-of">{b.files.length} 檔 · +{b.add} −{b.del}</span>
            </h2>
            <section className="tc-sec"><h3>為什麼改</h3><p dir="auto">{b.why || '沒有寫'}</p></section>
            <section className="tc-sec" data-ev={b.evidence}><h3>怎麼證明</h3><p><b>{EVIDENCE[b.evidence]}</b> {PROOF[b.evidence]}</p></section>
            <section className="tc-sec">
              <h3>還沒驗</h3>
              {gaps.length
                ? <ul className="tc-list">{gaps.map((f) => <li key={f} className="mono" dir="ltr" title={f}>{f}</li>)}</ul>
                : <p>{b.evidence === 'verified' ? '沒有' : PROOF.none}</p>}
            </section>
            <section className="tc-sec">
              <h3>檔案</h3>
              <ul className="tc-files">
                {b.files.map((f) => {
                  const k = f.lastIndexOf('/') + 1;
                  return <li key={f} className="tc-file mono" dir="ltr" title={f}><span className="tc-dir">{f.slice(0, k)}</span><span className="tc-base">{f.slice(k)}</span></li>;
                })}
              </ul>
            </section>
          </>
        ) : <p className="tp-empty">點地圖上一塊，看為什麼改、怎麼證明、還沒驗與檔案。</p>}
      </aside>
    </div>
  );
}
```

5. In `station-ui/src/v3/task/TaskPage.tsx`, wire it in. Add two imports below `import { TASK_TABS, TabPanel, tabBadge, tabKeyOf } from './Tabs';`:

In `station-ui/src/v3/task/TaskPage.tsx`, the imports gain:

```tsx
import { ChangeMap, blocksOf } from './ChangeMap';
```

6. In `station-ui/src/v3/task/TaskPage.tsx`, under `const lastNote = card.notes[card.notes.length - 1];` add `const blocks = blocksOf(card);`; replace the route `<span>` line (line 52) and insert the map right before `<section className="tp-detail"`:

In `station-ui/src/v3/task/TaskPage.tsx`, the route line becomes:

```tsx
            <span>{s.state === 'todo' ? '還沒到' : <>{waitText(s.ms)} · {s.usd === null ? <span className="tc-unk" title="這站沒有記花費">未記</span> : usdText(s.usd)}</>}</span>
```

and in `station-ui/src/v3/task/TaskPage.tsx`, directly above `<section className="tp-detail" data-block="card-detail" aria-label="任務細節分頁">`:

```tsx
      {blocks.length > 0 && <ChangeMap blocks={blocks} />}
```

7. In `station-ui/src/v3/task/task.css`, append:

In `station-ui/src/v3/task/task.css`, at the end:

```css
/* 改動地圖（2026-11-28 任務卡 B，mockup.html 的 cm-map、cm-node、cm-side）：地圖與右側面板並排、各自捲；高度上限讓分頁區仍有地方，整頁不捲。 */
.tc-body { flex: 0 1 auto; max-block-size: 45%; min-block-size: 160px; display: grid; grid-template-columns: minmax(0, 1fr) 400px; gap: 16px; }
.tc-map { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; min-block-size: 0; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--card); }
.tc-map-h { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; font-size: 13px; line-height: 1.5; color: var(--sd-muted-ink); }
.tc-map-h h2 { margin: 0; font-size: 16px; line-height: 1.4; font-weight: 600; color: var(--foreground); }
.tc-legend { list-style: none; margin: 0 0 0 auto; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 12px; }
.tc-board { flex: 1; min-block-size: 0; overflow: auto; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); align-content: start; gap: 8px 16px; }
.tc-node { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; min-block-size: 44px; padding: 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--background); text-align: start; color: var(--foreground); cursor: pointer; transition: border-color 150ms ease-out, background-color 150ms ease-out; }
.tc-node:hover { border-color: color-mix(in oklch, var(--foreground) 40%, transparent); }
.tc-node:active { background: var(--muted); }
.tc-node:focus-visible { outline: 2px solid var(--foreground); outline-offset: 2px; }
.tc-node[aria-pressed=true] { border-color: var(--foreground); box-shadow: inset 0 0 0 1px var(--foreground); background: color-mix(in oklch, var(--foreground) 6%, var(--background)); }
.tc-node-t { display: grid; grid-template-columns: 16px minmax(0, 1fr) 16px; align-items: start; gap: 8px; }
.tc-g { font-size: 14px; line-height: 1.4; font-weight: 700; text-align: center; }
.tc-node[data-kind="+"] .tc-g { color: var(--sd-ok); }
.tc-node[data-kind="-"] .tc-g { color: var(--destructive); }
.tc-name { font-size: 14px; line-height: 1.4; font-weight: 600; min-inline-size: 0; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.tc-ev { font-size: 14px; line-height: 1.4; text-align: center; color: var(--sd-muted-ink); }
.tc-node[data-ev=verified] .tc-ev { color: var(--sd-ok); }
.tc-node[data-ev=partial] .tc-ev { color: var(--sd-warn); }
.tc-node-m { display: flex; gap: 8px; padding-inline-start: 24px; font-size: 12px; line-height: 1.5; color: var(--sd-muted-ink); font-variant-numeric: tabular-nums; }
.tc-bar { display: flex; margin-inline-start: 24px; block-size: 4px; border-radius: 2px; background: var(--muted); overflow: hidden; }
.tc-bar i:first-child { background: var(--sd-ok); }
.tc-bar i:last-child { background: var(--destructive); }
.tc-side { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; min-block-size: 0; padding: 16px; border: 1px solid var(--border); border-radius: 10px; overflow: auto; }
.tc-p-h { margin: 0; display: flex; align-items: baseline; gap: 8px; font-size: 16px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; }
.tc-p-of { margin-inline-start: auto; font-size: 12px; font-weight: 400; color: var(--sd-muted-ink); white-space: nowrap; font-variant-numeric: tabular-nums; }
.tc-sec { display: flex; flex-direction: column; gap: 8px; }
.tc-sec h3 { margin: 0; font-size: 13px; line-height: 1.4; font-weight: 600; color: var(--sd-muted-ink); }
.tc-sec p { margin: 0; font-size: 13px; line-height: 1.7; overflow-wrap: anywhere; }
.tc-sec[data-ev=verified] b { color: var(--sd-ok); }
.tc-sec[data-ev=partial] b { color: var(--sd-warn); }
.tc-list, .tc-files { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.tc-list li { font-size: 12px; line-height: 1.7; overflow-wrap: anywhere; }
.tc-file { display: flex; align-items: center; min-inline-size: 0; min-block-size: 44px; border-block-end: 1px solid var(--border); font-size: 12px; }
.tc-dir { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--sd-muted-ink); }
.tc-base { flex-shrink: 0; white-space: nowrap; }
.tc-unk { display: inline-flex; align-items: center; padding-inline: 4px; border: 1px dashed var(--sd-muted-ink); border-radius: 4px; font-size: 12px; line-height: 1.4; }
@media (prefers-reduced-motion: reduce) { .tc-node { transition: none; } }
@media (max-width: 1100px) {
  .tc-body { grid-template-columns: minmax(0, 1fr); }
  .tc-board { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
```

8. Run them and watch them pass, then the type check:

```sh
npm --prefix station-ui test -- src/v3/task/
npm --prefix station-ui run check
```

9. Commit (no bundle rebuild — G 組做):

```sh
git add station-ui/src/v3/task/ChangeMap.tsx station-ui/src/v3/task/ChangeMap.test.tsx
git commit -o station-ui/src/v3/task/TaskPage.tsx station-ui/src/v3/task/ChangeMap.tsx station-ui/src/v3/task/task.css station-ui/src/v3/task/ChangeMap.test.tsx station-ui/src/v3/task/TaskPage.test.tsx -m "feat: task page draws the change map and block panel" -m "Fankeel-Task: task-20261127T172551"
```

## Coverage

| promise | task |
|---|---|
| lib/taskcard.js — 卡片多一個 `blocks` 陣列：每塊來自任務 .board 的節點（沒有 .board 時依頂層目錄分塊），帶 files、+/− 行數、證據狀態（已驗／部分／沒驗）、why | Task 2 |
| lib/taskcard.js — worktree 任務的 commit 從 merge 範圍算 | Task 1 |
| lib/taskcard.js — 沒記花費的站寫 `null`（畫成未記） | Task 3（v3 card 的 `stages[].usd` 已是 `null`，路線畫「未記」）；card.md 維持 `—`，因為 `tests/card-md.test.js:70` 釘住且不在本組 owns — 見 notes |
| station-ui/src/v3/task/TaskPage.tsx、task.css、TaskPage.test.tsx — 改動地圖＋點塊右側面板（為什麼改、怎麼證明、還沒驗、檔案）＋各站列 | Task 3 |
| 測試：點一塊面板出現、40 塊與 60 檔不溢出 | Task 3 |
| proves it done: tests 裡 taskcard 的 worktree 情境「Commit 與檔案欄有內容、blocks 非空」現在失敗 | Task 1（Commit、檔案）、Task 2（blocks） |
| proves it done: TaskPage.test.tsx 點塊出面板現在失敗 | Task 3 |
| proves it done: render reviewer 照兩張 mockup 走 F1、F2 | struck — F1 是 A 組的 Pane；F2 的 render 審查在 G 組重建 bundle 之後由 verify 派，不是本組的 task |
| Design review 2. TaskPage 沒有會失敗的測試 → fixed，加 TaskPage.test.tsx | Task 3 |
| Design review 6. taskcard.js 沒資料形狀、塊來源 → fixed，寫明 `blocks` 與來源 | Task 2 |
| mockup review polish: move 還沒驗 above 檔案 in block-panel；raise a.cm-file heights to 44px | Task 3 |
| card-1 完成條件：一個 worktree 任務收工後，任務卡的 Commit、檔案、決定、花費欄都有內容 | Task 1（Commit、檔案、決定）；花費從 transcript 算 struck — 在 registry 的 spend 寫入端（hooks/leave.js），不在本組 owns，見 notes |
| card-1 完成條件：land.md 連結打得開 | Task 1（沒寫的報告不再連結；land.js clean 重寫卡時變成連結） |
| card-1 完成條件：有測試釘住 worktree 情境 | Task 1 |
| card-1 目標：卡在 record.js write 與收工後重寫一次 | struck — `scripts/record.js`、`scripts/task.js` 不在本組 owns，見 notes |
| land-23 完成條件：新 land 的卡有圖、有證據節、有設計重來次數 | Task 2（`blocks` 是圖與每塊證據的資料）、Task 3（station 畫圖）；card.md 加節 struck — `docs/90-agent/reference/task-card.md`、`tests/task-card-schema.test.js`、`tests/card-md.test.js:68` 不在本組 owns；設計重來次數同，見 notes |
| land-23 完成條件：station 首屏只顯示 schema 標為預設的節 | struck — v3 任務頁的分頁由 `Tabs.tsx` 決定、schema 節沒有進 v3 card，見 notes |
| land-23 完成條件：down 結束的任務也有卡 | struck — 已於 2026-11-26 做完（land-23.md:30，commit 0d660d71e、6a29a5121、3b1027570） |
| land-23 完成條件：使用者在一張真卡上核可過格式 | struck — 使用者在 build 後的 gate 上做，不是 task |
| hooks/pane-svg.ts — overview：最上面的 v3 關卡區 | struck — A 組（index） |
| hooks/pane-status.ts — 和 pane-svg.ts 同一個任務 | struck — A 組（index） |
| tests/pane-v3-overview.test.js — 改寫 :152、:169 | struck — A 組（index） |
| skills/fankeel-design/mockup.md — Pane 這條 TODO 的完成條件 | struck — D 組（index） |
