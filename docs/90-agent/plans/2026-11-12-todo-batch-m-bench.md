---
status: design-intent
last_verified: 2026-11-12
---

# M 兩項付費實驗 Implementation Plan

**Goal:** 給 `scripts/bench.js run` 加上「有規則／無規則」與「brain opus／sonnet」兩組 arm 和整批花費上限，再由使用者各以 `--cap 15` 跑一次，寫成兩份報告，決定 ponytail-1 並關掉 model-3。
**Architecture:** arm 全部進 `lib/bench.js` 的 `ARMS`：`rules`／`bare` 只差有沒有 `--plugin-dir`，`brain-opus`／`brain-sonnet` 只差 `agent.fankeel-brain.model`；四個都帶 `any: true`，不必改 `bench/*/bench.json`。`run` 改收逗號分隔的多個專案，排程每輪內依序跑每個專案、arm 依輪次交替，`--cap` 從單次上限改成整批上限，剩不到 $0.50 就停並寫明停在第幾輪。brain 對照不沿用 2026-10-05 的 `ab.sh`（它只有單次上限、`REPO` 寫死成主 checkout、每輪在本 repo 開 worktree），改跑 `bench/add-feature`：計畫已寫在 fixture 裡、`setup.sh` 每次重建同一個 base、build 與 verify 交給站 agent，正好是「同一份計畫同一組 task、同一 base」——`setup.sh` 每次 `git init`，commit sha 每次不同，所以「同一 base」比的是 setup 之後的 `HEAD^{tree}`，每列記成 `baseTree`、報告斷言全批只有一個；主控來回次數照 `tally.js` 的數法搬進 `lib/bench.js`；「brain 連子 agent 花費」是 brain 與 meta `parentAgentId` 追得到 brain 的每個 agent 的花費，與整次 run 的 `usd` 分開記成 `brainUsd`。
**Tech Stack:** Node `>=22.13`，`node:test`，`bash`（bench 的 `setup.sh`／`check.sh`），`claude -p`（只在使用者任務裡付費）。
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

- `--cap` 從「每次 run 的上限」改成「整批上限」，舊批次的 provenance 寫的 `cap: $5` 意思跟新的不同 — Task 1 — 先讀 `tests/bench.test.js:42-59` 兩條 `--dry` 測試：它們只看每行的 `cap=$5`，行數不變就不受影響；usage 字串與檔頭註解同步改寫成 batch 上限。
- `bare` 不能跑 `review-planted`：它的 `task.md` 要求派 `fankeel:fankeel-reviewer`，`bench.json` 的 `requires` 是 `["fankeel-reviewer"]`，不載入 plugin 就沒有這個 agent，每次都判無效 — Task 1、Task 2 — Task 1 讓 `run` 在花錢前拒絕這個組合；Task 2 只跑 `add-feature,fix-bug`，報告寫明 review-planted 為何不在表裡。`bench/` 不在本組 owns，不另寫一份無規則版題目。
- 有規則的一臂會在 fixture 裡寫 `.fankeel/`、`.claude/` 與 `docs/` 底下的站報告，算進 LOC 會讓規則一臂吃虧 — Task 1 — `locAfter` 排除這三個目錄，只量程式碼；測試用 `locOf` 固定 numstat 解析。
- 從 Claude Code 子 session 開的終端繼承 `CLAUDE_CODE_CHILD_SESSION` 時 `claude -p` 不留 transcript，每次 run 都會變成 `no transcript` — Task 2、Task 3 — 兩個使用者任務的指令前都帶 `env -u CLAUDE_CODE_CHILD_SESSION`，第一步先 `--dry` 再看一次 `probe`。
- brain 若沒被派出（例如 profile 的 `stage.agents` 沒交出 build），`brain-*` 每次都無效 — Task 1、Task 3 — `bench/add-feature/setup.sh:10` 寫入 `"stage.agents": ["build", "verify"]`；`pinErrors` 對沒跑過 brain 的 run 回 `no fankeel-brain ran`，Task 3 第一輪跑完先看 `pass=` 那行再決定續跑。
- Task 2 先寫好 Task 3 報告的索引列，兩份報告一起在 Task 3 提交：`FILE_CAP` 讓 Task 3 放不下第四個 `Modify:` — Task 2、Task 3 — 若 Task 3 沒跑，Task 2 提交前刪掉 brain 報告那一列。
- 「同一 base sha」照字面做不到：`bench/add-feature/setup.sh:11-13` 每次 `git init` 再 commit，sha 隨時間變 — Task 1、Task 3 — `runOne` 在 setup.sh 之後、`profile set` 之前記 `git rev-parse HEAD^{tree}`（`profile set` 會寫 `.claude/agents/fankeel-brain.md`，兩臂從那裡才分開）；測試在兩次真的 setup 上斷言 tree 相同；`pairMd` 每個 tree 印一行 `- base tree <project>: <hash> (r1, r2, …)`，Task 3 報告斷言 add-feature 只有一行並引用它。
- 「brain 連子 agent 花費」靠 subagent meta 的 `parentAgentId`（`lib/usage.js:656` 已在讀）；某版 Claude Code 沒寫這個欄位時，brain 派的子 agent 會被當成主控派的，`brainUsd` 只剩 brain 自己 — Task 1、Task 3 — 測試釘住「brain 派的算進、主控派的 reviewer 不算」；Task 3 報告在數字下寫明 `brainUsd` 只含追得到 brain 的 agent，並列出整次 run 的 `usd` 對照。

## Task 1: rules／bare 與 brain 兩組 arm、多專案批次與整批上限

**Files:**
- Modify: `lib/bench.js` — `ARMS` 加四個 arm；`claudeArgs` 加 `plugin` 參數；新 `batchOrder`、`runTag`、`capStop`、`locOf`、`pinCheck`、`baseTree`、`pinErrors`、`controllerFigures`、`brainTreeUsd`、`pairMd`；`dryLines` 認 `bare`；`tally` 加 pin 檢查、`tokens`、`controller`、`brainUsd`
- Modify: `scripts/bench.js` — `runOne` 處理 `bare` 與 pin、記 `baseTree`、量 LOC；`cmdRun` 收多專案、整批上限、停在第幾輪；`tallyBatch` 接 `pairMd`；`cmdTally` 把 `runs.jsonl`、`stopped.txt` 抄進 evidence
- Read: `lib/usage.js` — `entriesOf(file)`（`dispatchesIn` 已在用）、`agentFiles`、`sessionDirOf`、`summarise(file, { sidechain: true })`；meta 的 `parentAgentId` 讀法在 :656
- Read: `lib/prices.js` — `costOf(models) → { usd, … }`，`brainTreeUsd` 與測試的期望值都用它
- Read: `bench/add-feature/setup.sh` — 測試在暫存目錄跑它，再跑 `task.js profile set`；:11-13 每次 `git init` 再 commit
- Read: `bench/add-feature/bench.json` — `route: "build,verify"`，dry 指令的預期行
- Read: `bench/fix-bug/bench.json` — `route: "plan,build,verify"`、`seeded: true`，第 11 步第一個 dry 的 fix-bug 行
- Read: `bench/review-planted/bench.json` — `requires: ["fankeel-reviewer"]`，第 11 步第三個 dry 要 exit 1
- Read: `lib/agentfile.js` — `syncAgent` 在 `agent.<name>.model` 有值時一定寫 `.claude/agents/<name>.md`，sonnet 也寫
- Read: `tests/tmp.js` — `tmp(prefix)`
- Read: `tests/bench.test.js` — 既有 `--dry`、`claudeArgs`、`tally` 斷言，改完仍要成立
- Test: `tests/bench-rules-arm.test.js`

**Interfaces:**
- Consumes: none
- Produces: `bench.ARMS.rules = { profile: {}, impl: 'sonnet', haiku: [], any: true }`；`bench.ARMS.bare = { profile: {}, impl: 'sonnet', haiku: [], any: true, plugin: false }`；`bench.ARMS['brain-opus'|'brain-sonnet'] = { profile: { 'agent.fankeel-brain.model': '<m>' }, impl: 'sonnet', haiku: [], pin: { 'fankeel-brain': '<m>' }, any: true }`；`claudeArgs(root, model?, plugin?) → string[]`；`batchOrder(projects: string[], arms: string[], runs: number) → [{ round, project, arm, seed }]`；`runTag(item, many: boolean) → 'r<round>-<arm>' | 'r<round>-<project>-<arm>'`；`capStop(spent, cap, item, done, total) → null | string`；`locOf(numstat: string) → { added, removed, files }`；`pinCheck(dir, pin) → null | string`；`baseTree(dir) → string | null`（setup.sh 之後的 `HEAD^{tree}`，`runs.jsonl` 每列的 `baseTree`）；`tally(rows, raw).runs[i].brainUsd → number | null`（brain 與追得到它的子 agent 的花費，非 brain arm 為 null）；`pairMd(t) → string`（pair 表欄 `project | arm | valid | passed | median loc | median tokens | median usd | median brain+sub usd | median wall s`，brain 逐次表欄 `run | arm | brain+sub usd | brain dispatches | SendMessage | commit.js | back to build | reviewer findings | fixers`，每個 tree 一行 `- base tree <project>: <hash> (r1, …)`；沒有這四個 arm 時回 `''`）；`node scripts/bench.js run <p>[,<p>...] --arms <a,b> --runs <n> --cap <usd> [--dry]`，停下時印一行 `capped: $<spent> of $<cap> spent — stopped before round <r> (<project> <arm>), <k> of <n> runs done`

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test. Create `tests/bench-rules-arm.test.js`:

```js
'use strict';
// ponytail-1 and model-3: the rules/bare pair and the brain-opus/brain-sonnet
// pair, a batch that spans projects under one cap, and the figures each pair
// is read by — all without a claude call.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const bench = require('../lib/bench.js');
const prices = require('../lib/prices.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'bench.js');
const U = '22222222-3333-4444-5555-666666666666';
const jsonl = (rows) => rows.map((r) => JSON.stringify(r)).join('\n') + '\n';

test('the four arms: rules and bare differ only in the plugin, the brain pair only in the brain model', () => {
    const { rules, bare } = bench.ARMS;
    assert.deepEqual(rules.profile, {});
    assert.deepEqual(bare.profile, {});
    assert.equal(bare.plugin, false);
    assert.notEqual(rules.plugin, false);
    assert.equal(rules.any && bare.any, true);
    assert.deepEqual(bench.ARMS['brain-opus'].profile, { 'agent.fankeel-brain.model': 'opus' });
    assert.deepEqual(bench.ARMS['brain-sonnet'].profile, { 'agent.fankeel-brain.model': 'sonnet' });
    assert.deepEqual(bench.ARMS['brain-opus'].pin, { 'fankeel-brain': 'opus' });
    assert.deepEqual(bench.ARMS['brain-sonnet'].pin, { 'fankeel-brain': 'sonnet' });
});

test('claudeArgs leaves --plugin-dir out only when the plugin is false', () => {
    assert.equal(bench.claudeArgs('/plug', 'sonnet', false).includes('--plugin-dir'), false);
    assert.deepEqual(bench.claudeArgs('/plug').slice(2, 4), ['--plugin-dir', '/plug']);
});

test('batchOrder interleaves the projects inside a round and alternates the arms by round', () => {
    assert.deepEqual(bench.batchOrder(['a', 'b'], ['rules', 'bare'], 2).map((x) => x.round + x.project + x.arm + x.seed),
        ['1arules1', '1abare1', '1brules1', '1bbare1', '2abare2', '2arules2', '2bbare2', '2brules2']);
    assert.equal(bench.runTag({ round: 1, project: 'a', arm: 'bare' }, false), 'r1-bare');
    assert.equal(bench.runTag({ round: 1, project: 'a', arm: 'bare' }, true), 'r1-a-bare');
});

test('capStop lets a run start while $0.50 or more of the batch cap is left, and names the round it stopped at', () => {
    const item = { round: 3, project: 'fix-bug', arm: 'bare' };
    assert.equal(bench.capStop(14.5, 15, item, 8, 12), null);
    assert.equal(bench.capStop(14.51, 15, item, 8, 12),
        'capped: $14.51 of $15 spent — stopped before round 3 (fix-bug bare), 8 of 12 runs done');
});

test('locOf sums a numstat, a binary line counting as a file with no lines', () => {
    assert.deepEqual(bench.locOf('3\t1\tlib/slug.js\n-\t-\tlogo.png\n10\t0\tspec/x.spec.js\n'), { added: 13, removed: 1, files: 3 });
    assert.deepEqual(bench.locOf(''), { added: 0, removed: 0, files: 0 });
});

// Three projects: a on build,verify, b seeded on plan,build,verify, c requiring the reviewer.
function projects() {
    const root = tmp('fankeel-bench-pair-');
    const write = (rel, text) => {
        const f = path.join(root, rel);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, text);
    };
    write('a/bench.json', JSON.stringify({ title: 'A', route: 'build,verify', seeded: false, arms: ['base'], requires: [] }));
    write('a/task.md', 'x\n');
    write('b/bench.json', JSON.stringify({ title: 'B', route: 'plan,build,verify', seeded: true, arms: ['base'], requires: [] }));
    write('b/task.md', 'y\n');
    write('c/bench.json', JSON.stringify({ title: 'C', route: null, seeded: false, arms: ['base'], requires: ['fankeel-reviewer'] }));
    write('c/task.md', 'z\n');
    return root;
}

const dry = (root, ...args) => spawnSync(process.execPath, [SCRIPT, 'run', ...args, '--dry', '--projects', root], { encoding: 'utf8' });

test('--dry over two projects: one line per run, bare with no --plugin-dir and no route, rules on the project route', () => {
    const r = dry(projects(), 'a,b', '--arms', 'rules,bare', '--runs', '2', '--cap', '15');
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split(/\r?\n/);
    assert.equal(lines.length, 8);
    assert.match(lines[0], /^r1 a rules seed=- impl=sonnet route=build,verify cap=\$15 claude -p .*--plugin-dir /);
    assert.match(lines[1], /^r1 a bare seed=- impl=sonnet route=single cap=\$15 claude -p /);
    assert.doesNotMatch(lines[1], /--plugin-dir/);
    assert.match(lines[2], /^r1 b rules seed=1 .*route=plan,build,verify /);
    assert.match(lines[4], /^r2 a bare seed=- /);
});

test('--dry for the brain pair prints the one profile key that differs', () => {
    const r = dry(projects(), 'a', '--arms', 'brain-opus,brain-sonnet', '--runs', '1', '--cap', '15');
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split(/\r?\n/);
    assert.equal(lines.length, 2);
    assert.match(lines[0], /^r1 a brain-opus .*profile: agent\.fankeel-brain\.model=opus$/);
    assert.match(lines[1], /^r1 a brain-sonnet .*profile: agent\.fankeel-brain\.model=sonnet$/);
});

test('run refuses bare on a project that requires a fankeel role, before anything runs', () => {
    const r = dry(projects(), 'c', '--arms', 'rules,bare', '--runs', '1', '--cap', '15');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /bare cannot run c: it requires fankeel-reviewer/);
});

test('pinCheck passes once task.js profile set has pinned the brain, both arms on one base tree, in a real add-feature setup', () => {
    const trees = [];
    for (const model of ['opus', 'sonnet']) {
        const dir = tmp('fankeel-bench-pin-');
        const env = { ...process.env, BENCH_SEED: '1', BENCH_IMPL: 'sonnet', BENCH_PLUGIN: bench.posix(ROOT) };
        const s = spawnSync('bash', [bench.posix(path.join(ROOT, 'bench', 'add-feature', 'setup.sh'))], { cwd: dir, env, encoding: 'utf8' });
        assert.equal(s.status, 0, s.stderr);
        trees.push(bench.baseTree(dir));
        assert.match(bench.pinCheck(dir, { 'fankeel-brain': model }), /does not pin /);
        const p = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'task.js'), 'profile', 'set', 'agent.fankeel-brain.model', model], { cwd: dir, encoding: 'utf8' });
        assert.equal(p.status, 0, p.stderr);
        assert.equal(bench.pinCheck(dir, { 'fankeel-brain': model }), null);
    }
    // setup.sh runs git init each time, so the commit differs; the tree it committed does not.
    assert.match(trees[0], /^[0-9a-f]{40}$/);
    assert.equal(trees[1], trees[0]);
});

// One brain run as runOne leaves it: the controller dispatching a brain and a
// reviewer, a SendMessage, a commit.js and one move back to build; the
// brain's sidechain on `brainModel`, an implementer the brain dispatched
// (meta parentAgentId a0) and the reviewer the controller dispatched.
function brainRun(raw, tag, brainModel) {
    const dir = path.join(raw, tag);
    const sub = path.join(dir, U, 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    const use = (id, name, input) => ({ type: 'assistant', requestId: 'q' + id,
        message: { model: 'claude-sonnet-5-5', usage: { input_tokens: 100, output_tokens: 10 }, content: [{ type: 'tool_use', id, name, input }] } });
    const back = (id, text) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content: text }] } });
    fs.writeFileSync(path.join(dir, U + '.jsonl'), jsonl([
        use('t1', 'Agent', { subagent_type: 'fankeel:fankeel-brain', prompt: 'build' }),
        back('t1', 'done'),
        use('t2', 'Agent', { subagent_type: 'fankeel:fankeel-reviewer', prompt: 'review' }),
        back('t2', 'lib/slug.js:4: `x`\nlib/slug.js:9: `y`'),
        use('t3', 'SendMessage', { to: 'a0' }),
        use('t4', 'Bash', { command: 'node scripts/commit.js --session ' + U }),
        use('t5', 'Bash', { command: 'node scripts/task.js stage build --session ' + U }),
    ]));
    fs.writeFileSync(path.join(sub, 'agent-a0.jsonl'), jsonl([{ type: 'assistant', isSidechain: true, requestId: 'b0',
        message: { model: brainModel, usage: { input_tokens: 10, output_tokens: 20 } } }]));
    fs.writeFileSync(path.join(sub, 'agent-a0.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-brain' }));
    fs.writeFileSync(path.join(sub, 'agent-a1.jsonl'), jsonl([{ type: 'assistant', isSidechain: true, requestId: 'b1',
        message: { model: 'claude-sonnet-5-5', usage: { input_tokens: 1000, output_tokens: 100 } } }]));
    fs.writeFileSync(path.join(sub, 'agent-a1.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-implementer', parentAgentId: 'a0' }));
    fs.writeFileSync(path.join(sub, 'agent-a2.jsonl'), jsonl([{ type: 'assistant', isSidechain: true, requestId: 'b2',
        message: { model: 'claude-sonnet-5-5', usage: { input_tokens: 50, output_tokens: 5 } } }]));
    fs.writeFileSync(path.join(sub, 'agent-a2.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-reviewer' }));
}

const priced = (model, input, output) => prices.costOf({ [model]: { input, output, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } }).usd;

test('tally: a brain-sonnet run whose brain ran on opus is not valid, and the controller figures come off the transcript', () => {
    const raw = tmp('fankeel-bench-brain-');
    brainRun(raw, 'r1-brain-opus', 'claude-opus-5-5');
    brainRun(raw, 'r1-brain-sonnet', 'claude-opus-5-5');
    const t = bench.tally([
        { tag: 'r1-brain-opus', project: 'add-feature', arm: 'brain-opus', route: 'build,verify', pass: true, requires: [] },
        { tag: 'r1-brain-sonnet', project: 'add-feature', arm: 'brain-sonnet', route: 'build,verify', pass: true, requires: [] },
    ], raw);
    assert.equal(t.runs[0].valid, true);
    assert.equal(t.runs[1].valid, false);
    assert.match(t.runs[1].mismatched.join('; '), /fankeel-brain ran claude-opus-5-5, not sonnet/);
    assert.deepEqual(t.runs[0].controller, { brainDispatches: 1, sendMessages: 1, commitRuns: 1, backToBuild: 1, reviewerFindings: 2 });
    assert.equal(t.runs[0].tokens, 5 * 110 + 30 + 1100 + 55);
    // The brain and the implementer it dispatched; not the controller, not the controller's reviewer.
    assert.ok(Math.abs(t.runs[0].brainUsd - (priced('claude-opus-5-5', 10, 20) + priced('claude-sonnet-5-5', 1000, 100))) < 1e-12);
    assert.ok(t.runs[0].brainUsd > 0 && t.runs[0].brainUsd < t.runs[0].usd);
});

test('tally: a brain arm in which no brain ran is not valid', () => {
    const raw = tmp('fankeel-bench-brain-');
    brainRun(raw, 'r1-brain-opus', 'claude-opus-5-5');
    fs.writeFileSync(path.join(raw, 'r1-brain-opus', U, 'subagents', 'agent-a0.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-reviewer' }));
    const t = bench.tally([{ tag: 'r1-brain-opus', project: 'add-feature', arm: 'brain-opus', route: 'build,verify', pass: true, requires: [] }], raw);
    assert.equal(t.runs[0].valid, false);
    assert.match(t.runs[0].mismatched.join('; '), /no fankeel-brain ran/);
    assert.equal(t.runs[0].brainUsd, 0);
});

test('pairMd: a median row per pair arm, a controller row per brain run and one line per base tree, nothing for the older arms', () => {
    const raw = tmp('fankeel-bench-brain-');
    brainRun(raw, 'r1-brain-opus', 'claude-opus-5-5');
    brainRun(raw, 'r2-brain-opus', 'claude-opus-5-5');
    const row = (tag, round) => ({ tag, round, project: 'add-feature', arm: 'brain-opus', route: 'build,verify', pass: true, requires: [],
        loc: { added: 5, removed: 2, files: 1 }, wallS: 60, baseTree: 'abc123' });
    const t = bench.tally([row('r1-brain-opus', 1), row('r2-brain-opus', 2)], raw);
    const md = bench.pairMd(t);
    assert.match(md, /\| add-feature \| brain-opus \| 2 \| 2 \| 7 \| 1735 \| \d+\.\d{4} \| \d+\.\d{4} \| 60 \|/);
    assert.match(md, /\| r1-brain-opus \| brain-opus \| \d+\.\d{4} \| 1 \| 1 \| 1 \| 1 \| 2 \| 0 \|/);
    assert.match(md, /^- base tree add-feature: abc123 \(r1, r2\)$/m);
    assert.equal(bench.pairMd({ arms: [{ project: 'p', arm: 'base' }], runs: [] }), '');
});
```

2. Run it and watch it fail:

```
node --test tests/bench-rules-arm.test.js
```

預期：`bench.batchOrder is not a function` 一類的失敗，`ARMS.rules` 為 undefined。

3. Write the minimal implementation in `lib/bench.js`. In `lib/bench.js`, replace the comment above `ARMS` from `// Each arm changes the profile` through the closing `};` of `ARMS` (lines 29-40) with:

```js
// Each arm changes the profile and `haiku` (the roles that must show Haiku
// 5.5); the `impl` arm also sets `impl`. The rest stays as in `base`. `profile` is what `task.js
// profile set` writes before the run; `impl` replaces `@IMPL@` in task.md and
// reaches setup.sh as BENCH_IMPL; `haiku` lists the roles whose transcripts
// must show Haiku 5.5 for the run to count. There is no whole-session arm.
// rules and bare (ponytail-1) are the with/without-rules pair: the same task,
// the plugin loaded or not (`plugin: false`); bare has no route, since with no
// plugin there is no stage to move. brain-opus and brain-sonnet (model-3)
// differ only in `agent.fankeel-brain.model`, and `pin` is the model each
// role's override file and transcript must show. An `any` arm runs on every
// project, so no bench.json has to list it.
const brainArm = (model) => ({ profile: { 'agent.fankeel-brain.model': model }, impl: 'sonnet', haiku: [], pin: { 'fankeel-brain': model }, any: true });
const ARMS = {
    base: { profile: {}, impl: 'sonnet', haiku: [] },
    sub: { profile: haikuAt(SUB_ROLES, 'high'), impl: 'sonnet', haiku: SUB_ROLES },
    impl: { profile: haikuAt(['fankeel-implementer'], 'high'), impl: 'haiku', haiku: ['fankeel-implementer'] },
    reviewer: { profile: haikuAt(['fankeel-reviewer'], 'high'), impl: 'sonnet', haiku: ['fankeel-reviewer'] },
    rules: { profile: {}, impl: 'sonnet', haiku: [], any: true },
    bare: { profile: {}, impl: 'sonnet', haiku: [], any: true, plugin: false },
    'brain-opus': brainArm('opus'),
    'brain-sonnet': brainArm('sonnet'),
};
const PIN_MODEL = { opus: /^claude-opus-/, sonnet: /^claude-sonnet-/ };
const PAIR_ARMS = ['rules', 'bare', 'brain-opus', 'brain-sonnet'];
const CAP_FLOOR = 0.5;
```

4. In `lib/bench.js`, right after `order()`, add:

```js
// A batch over several projects: each round runs every project in turn, the
// arms in order()'s parity within each, so a batch the cap stops part-way
// still holds whole rounds of every project before the one it stopped in.
function batchOrder(projects, arms, runs) {
    const out = [];
    for (let r = 1; r <= runs; r++) {
        const round = r % 2 === 1 ? arms.slice() : arms.slice().reverse();
        for (const project of projects) for (const arm of round) out.push({ round: r, project, arm, seed: r });
    }
    return out;
}

// A one-project batch keeps the tag it always had; several need the project in it.
function runTag(item, many) {
    return 'r' + item.round + '-' + (many ? item.project + '-' : '') + item.arm;
}

// Why the batch stops before `item`, or null while CAP_FLOOR or more is left.
function capStop(spent, cap, item, done, total) {
    if (cap - spent >= CAP_FLOOR) return null;
    return 'capped: $' + spent.toFixed(2) + ' of $' + cap + ' spent — stopped before round ' + item.round
        + ' (' + item.project + ' ' + item.arm + '), ' + done + ' of ' + total + ' runs done';
}

// `git diff --numstat` summed; a binary file (`-\t-`) counts as a file with no lines.
function locOf(numstat) {
    let added = 0;
    let removed = 0;
    let files = 0;
    for (const line of String(numstat || '').split(/\r?\n/)) {
        const m = /^(\d+|-)\t(\d+|-)\t.+$/.exec(line);
        if (!m) continue;
        files += 1;
        if (m[1] !== '-') added += Number(m[1]);
        if (m[2] !== '-') removed += Number(m[2]);
    }
    return { added, removed, files };
}

// Before a pinned arm's run: every pinned role's override file in `dir`
// names the arm's model. The reason it does not, or null.
function pinCheck(dir, pin) {
    for (const [role, model] of Object.entries(pin || {})) {
        const f = path.join(dir, '.claude', 'agents', role + '.md');
        const text = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
        if (!new RegExp('^model: ' + model + '$', 'm').test(text)) return f + ' does not pin ' + model;
    }
    return null;
}

// The tree setup.sh committed, read before `profile set` writes the arm's
// override file. setup.sh runs `git init` each time, so the commit sha
// differs run to run; the tree does not, and it is the "same base" both arms
// share (design §7). null when the fixture has no commit.
function baseTree(dir) {
    const r = spawnSync('git', ['rev-parse', 'HEAD^{tree}'], { windowsHide: true, cwd: dir, encoding: 'utf8' });
    return r.status === 0 ? r.stdout.trim() : null;
}

// After it: every pinned role ran, and on the arm's model throughout.
function pinErrors(roles, pin) {
    const out = [];
    for (const [role, model] of Object.entries(pin || {})) {
        const r = roles && roles[role];
        if (!r) {
            out.push('no ' + role + ' ran');
            continue;
        }
        const off = r.models.filter((m) => !PIN_MODEL[model].test(m));
        if (off.length) out.push(role + ' ran ' + off.join(',') + ', not ' + model);
    }
    return out;
}
```

5. In `lib/bench.js`, replace `claudeArgs` and `dryLines` with:

```js
// Every claude -p call of a run carries these; the run adds the session
// flag, what is left of the cap, and the prompt on stdin. A role run's relay
// passes `haiku`; a whole run keeps `sonnet`. `plugin: false` (the bare arm)
// leaves --plugin-dir out, and with --setting-sources project nothing else
// loads fankeel.
function claudeArgs(root, model, plugin) {
    return ['--setting-sources', 'project', ...(plugin === false ? [] : ['--plugin-dir', posix(root)]),
        '--permission-mode', 'bypassPermissions', '--model', model || 'sonnet', '--output-format', 'json'];
}

function dryLines(name, conf, schedule, opts) {
    return schedule.map(({ round, arm, seed }) => {
        const a = ARMS[arm];
        const set = Object.entries(a.profile).map(([k, v]) => k + '=' + v).join(' ') || '(none)';
        const route = a.plugin === false ? 'single' : conf.route || 'single';
        return 'r' + round + ' ' + name + ' ' + arm + ' seed=' + (conf.seeded ? seed : '-') + ' impl=' + a.impl
            + ' route=' + route + ' cap=$' + opts.cap + ' claude -p ' + claudeArgs(opts.root, null, a.plugin).join(' ')
            + ' profile: ' + set;
    });
}
```

6. In `lib/bench.js`, after `dispatchesIn()`, add `controllerFigures` and `brainTreeUsd`, and replace the `runs` mapping at the top of `tally()` (the `const runs = rows.map(...)` block, lines 343-346) with the one below:

```js
// The controller's round trips in one run, counted the way the 10-05 brain
// A/B's tally.js counts them: a tool_use once by its id, brain dispatches,
// SendMessage, commit.js runs, moves back to build past the one a route that
// starts before build makes, and the `path:line:` findings every reviewer
// dispatch returned.
function controllerFigures(main, route) {
    const uses = new Map();
    for (const e of usage.entriesOf(main) || []) {
        if (!e || e.type !== 'assistant' || e.isSidechain === true || !e.message || !Array.isArray(e.message.content)) continue;
        for (const b of e.message.content) if (b && b.type === 'tool_use' && b.id) uses.set(b.id, b);
    }
    const all = [...uses.values()];
    const typeOf = (u) => String((u.input && u.input.subagent_type) || '');
    const bash = all.filter((u) => u.name === 'Bash').map((u) => String((u.input && u.input.command) || ''));
    const toBuild = bash.filter((c) => /task\.js\s+stage\s+build\b/.test(c)).length;
    const planned = String(route || '').split(',').indexOf('build') > 0 ? 1 : 0;
    const reviews = dispatchesIn(main).filter((c) => /fankeel-reviewer/.test(String(c.input.subagent_type || '')));
    return {
        brainDispatches: all.filter((u) => (u.name === 'Agent' || u.name === 'Task') && /fankeel-brain/.test(typeOf(u))).length,
        sendMessages: all.filter((u) => u.name === 'SendMessage').length,
        commitRuns: bash.filter((c) => /scripts\/commit\.js/.test(c)).length,
        backToBuild: Math.max(0, toBuild - planned),
        reviewerFindings: reviews.reduce((n, c) => n + (String(c.result).match(/^\S+:\d+:/gm) || []).length, 0),
    };
}

// Design §7's "brain 連子 agent 花費": the brain and every agent under it,
// followed up meta.parentAgentId, priced the way runFigures prices the whole
// run. The controller's own requests and the agents it dispatched itself
// stay out. 0 when no brain ran.
function brainTreeUsd(main) {
    const agents = new Map();
    for (const file of usage.agentFiles(usage.sessionDirOf(main))) {
        const meta = readObject(file.replace(/\.jsonl$/, '.meta.json')) || {};
        agents.set(path.basename(file, '.jsonl').slice('agent-'.length), { file, type: agentTypeOf(file),
            parent: typeof meta.parentAgentId === 'string' && meta.parentAgentId ? meta.parentAgentId : null });
    }
    const underBrain = (id) => {
        for (let at = id, hops = 0; at && agents.has(at) && hops <= agents.size; at = agents.get(at).parent, hops++) {
            if (agents.get(at).type === 'fankeel-brain') return true;
        }
        return false;
    };
    let usd = 0;
    for (const [id, a] of agents) {
        if (!underBrain(id)) continue;
        const s = usage.summarise(a.file, { sidechain: true });
        if (s) usd += prices.costOf(s.usage.models).usd;
    }
    return usd;
}
```

In `lib/bench.js`, inside `tally()`:

```js
    const runs = rows.map((row) => {
        const arm = ARMS[row.arm];
        const raw = path.join(rawRoot, row.tag);
        const f = runFigures(raw, arm.haiku, row.requires);
        const pinned = f.roles ? pinErrors(f.roles, arm.pin) : [];
        const main = transcriptIn(raw);
        const tokens = Object.values(f.models || {}).reduce((n, m) => n + m.input + m.output + m.cacheRead + m.cacheWrite5m + m.cacheWrite1h, 0);
        return { ...row, ...f, mismatched: f.roles ? [...f.mismatched, ...pinned] : f.mismatched, tokens,
            controller: main ? controllerFigures(main, row.route) : null,
            brainUsd: main && /^brain-/.test(row.arm) ? brainTreeUsd(main) : null,
            error: row.error || f.error || null, valid: !row.error && f.valid && !pinned.length };
    });
```

7. In `lib/bench.js`, after `summaryMd()`, add `pairMd`, and add `batchOrder, runTag, capStop, locOf, pinCheck, baseTree, pairMd` to `module.exports`:

```js
function median(xs) {
    if (!xs.length) return null;
    const s = xs.slice().sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
}

// The pair arms' own table (design §7): per project and arm, medians over
// the valid runs of the changed lines, the tokens, the whole run's money, the
// brain-and-its-subagents money and the wall time; one line per base tree
// with the rounds on it; then, per brain run, the brain subtree's money, the
// controller's round trips and the fixers. '' when the batch has none of the
// pair arms, so older batches read as before.
function pairMd(t) {
    const pairs = t.arms.filter((a) => PAIR_ARMS.includes(a.arm));
    if (!pairs.length) return '';
    const fmt = (x, d) => (x === null ? '-' : d ? x.toFixed(d) : String(x));
    const lines = ['', '| project | arm | valid | passed | median loc | median tokens | median usd | median brain+sub usd | median wall s |', '|---|---|---|---|---|---|---|---|---|'];
    for (const a of pairs) {
        const ok = t.runs.filter((r) => r.project === a.project && r.arm === a.arm && r.valid);
        lines.push('| ' + [a.project, a.arm, ok.length, ok.filter((r) => r.pass).length,
            fmt(median(ok.filter((r) => r.loc).map((r) => r.loc.added + r.loc.removed))),
            fmt(median(ok.map((r) => r.tokens || 0))), fmt(median(ok.map((r) => r.usd || 0)), 4),
            fmt(median(ok.filter((r) => typeof r.brainUsd === 'number').map((r) => r.brainUsd)), 4),
            fmt(median(ok.map((r) => r.wallS || 0)))].join(' | ') + ' |');
    }
    // Every run, valid or not: a second tree means the fixture changed under the batch.
    lines.push('');
    for (const project of [...new Set(pairs.map((a) => a.project))]) {
        const trees = new Map();
        for (const r of t.runs.filter((x) => x.project === project && PAIR_ARMS.includes(x.arm))) {
            const key = r.baseTree || '(none)';
            trees.set(key, (trees.get(key) || new Set()).add('r' + r.round));
        }
        for (const [tree, rounds] of trees) lines.push('- base tree ' + project + ': ' + tree + ' (' + [...rounds].join(', ') + ')');
    }
    const brains = t.runs.filter((r) => r.controller && /^brain-/.test(r.arm));
    if (brains.length) {
        lines.push('', '| run | arm | brain+sub usd | brain dispatches | SendMessage | commit.js | back to build | reviewer findings | fixers |', '|---|---|---|---|---|---|---|---|---|');
        for (const r of brains) {
            const c = r.controller;
            const fixers = r.roles && r.roles['fankeel-fixer'] ? r.roles['fankeel-fixer'].dispatches : 0;
            lines.push('| ' + [r.tag, r.arm, fmt(typeof r.brainUsd === 'number' ? r.brainUsd : null, 4), c.brainDispatches, c.sendMessages,
                c.commitRuns, c.backToBuild, c.reviewerFindings, fixers].join(' | ') + ' |');
        }
    }
    return lines.join('\n') + '\n';
}
```

8. In `scripts/bench.js`, replace `runOne()` (lines 91-164) with the version below and add `locAfter` above it:

```js
// Lines the run changed against its baseline commit — its own commits and
// its working tree both — with .fankeel/, .claude/ and docs/ left out:
// fankeel's own records there would count against the rules arm alone.
// Runs after check.sh, since it stages everything.
function locAfter(dir, base) {
    git(dir, ['add', '-A']);
    const d = git(dir, ['diff', '--cached', '--numstat', base, '--', '.', ':(exclude).fankeel', ':(exclude).claude', ':(exclude)docs']);
    return d.status === 0 ? bench.locOf(d.stdout) : null;
}

function runOne(ctx, item) {
    const arm = bench.ARMS[item.arm];
    const bare = arm.plugin === false;
    const tag = ctx.tag || 'r' + item.round + '-' + item.arm;
    const row = { tag, project: ctx.name, arm: item.arm, round: item.round, seed: item.seed, requires: bare ? [] : ctx.conf.requires || [],
        route: bare ? null : ctx.conf.route || null, pass: false, check: '', exit: [], claudeUsd: 0, wallS: 0, loc: null, baseTree: null, error: null,
        session: crypto.randomUUID() };
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-bench-'));
    const env = { ...process.env, BENCH_SEED: String(item.seed), BENCH_IMPL: arm.impl, BENCH_PLUGIN: bench.posix(ROOT) };
    try {
        const s = spawnSync('bash', [bench.posix(path.join(ctx.project, 'setup.sh'))], { windowsHide: true, cwd: dir, env, encoding: 'utf8' });
        if (s.status !== 0) {
            row.error = 'setup.sh exited ' + s.status + ': ' + (s.stderr || '').trim();
            return row;
        }
        // Before profile set: the arms part at the override file it writes.
        row.baseTree = bench.baseTree(dir);
        for (const [key, value] of Object.entries(arm.profile)) {
            const p = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'task.js'), 'profile', 'set', key, value], { windowsHide: true, cwd: dir, encoding: 'utf8' });
            if (p.status !== 0) {
                row.error = 'profile set ' + key + ' exited ' + p.status + ': ' + (p.stderr || '').trim();
                return row;
            }
        }
        for (const role of arm.haiku) {
            const f = path.join(dir, '.claude', 'agents', role + '.md');
            if (!/^model: haiku$/m.test(fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '')) {
                row.error = f + ' does not pin haiku';
                return row;
            }
        }
        const pinned = bench.pinCheck(dir, arm.pin);
        if (pinned) {
            row.error = pinned;
            return row;
        }
        for (const args of [['add', '-A'], ['-c', 'user.name=bench', '-c', 'user.email=bench@localhost', 'commit', '-q', '--allow-empty', '-m', 'bench: arm ' + item.arm]]) {
            const g = git(dir, args);
            if (g.status !== 0) {
                row.error = 'baseline git ' + args.find((x) => x === 'add' || x === 'commit') + ' exited ' + g.status + ': ' + (g.stderr || '').trim();
                return row;
            }
        }
        const base = git(dir, ['rev-parse', 'HEAD']).stdout.trim();
        const task = fs.readFileSync(path.join(ctx.project, 'task.md'), 'utf8').trim().replace(/@IMPL@/g, arm.impl);
        const prompts = row.route ? bench.stagePrompts(ctx.conf, task, row.session, ROOT) : [task];
        const t0 = Date.now();
        for (let i = 0; i < prompts.length; i++) {
            const left = ctx.cap - row.claudeUsd;
            if (left < 0.5) {
                row.error = 'capped: $' + row.claudeUsd.toFixed(2) + ' spent before call ' + (i + 1) + ' of ' + prompts.length;
                break;
            }
            if (row.route && i > 0 && !bench.takeGate(dir, row.session)) {
                row.error = 'call ' + (i + 1) + ' of ' + prompts.length + ': the gate could not be recorded — no task record';
                break;
            }
            const args = ['-p', ...(i === 0 ? ['--session-id', row.session] : ['--resume', row.session]),
                '--max-budget-usd', left.toFixed(2), ...bench.claudeArgs(ROOT, null, arm.plugin)];
            const r = spawnClaude(args, { cwd: dir, env, input: prompts[i], encoding: 'utf8', timeout: 45 * 60e3, maxBuffer: 64 * 1024 * 1024 });
            row.exit.push(r.status);
            // --resume reports cost cumulatively (ab.sh), so the run's spend is the largest seen.
            const out = lastJson(r.stdout);
            if (out && typeof out.total_cost_usd === 'number') row.claudeUsd = Math.max(row.claudeUsd, out.total_cost_usd);
            const failed = bench.callError(r);
            if (failed) {
                row.error = 'call ' + (i + 1) + ' of ' + prompts.length + ': ' + failed;
                break;
            }
        }
        row.wallS = Math.round((Date.now() - t0) / 1000);
        const c = spawnSync('bash', [bench.posix(path.join(ctx.project, 'check.sh')), bench.posix(dir)], { windowsHide: true, env, encoding: 'utf8' });
        row.pass = c.status === 0;
        row.check = ((c.stdout || '') + (c.stderr || '')).trim().slice(-500);
        row.loc = locAfter(dir, base);
        if (!copyTranscript(row.session, path.join(ctx.batchDir, 'raw', tag)) && !row.error) row.error = 'no transcript for session ' + row.session;
        return row;
    } finally {
        if (ctx.keep) row.dir = dir;
        else {
            const left = bench.cleanup(dir);
            if (left) row.dir = left;
        }
    }
}
```

9. In `scripts/bench.js`, replace `cmdRun()` (lines 306-357) with:

```js
// One project or a comma list of them, in one batch under one cap: --cap is
// the batch's ceiling, each run gets what is left of it, and the batch stops
// before the first run with less than $0.50 left, saying at which round.
function cmdRun(a, projectsRoot) {
    const names = String(a.positionals[1] || '').split(',').filter(Boolean);
    if (!names.length) {
        console.error('bench.js: run needs a project, or a comma list of them');
        return 1;
    }
    const projects = {};
    for (const name of names) {
        const dir = path.join(projectsRoot, name);
        const conf = readObject(path.join(dir, 'bench.json'));
        if (!conf) {
            console.error('bench.js: no bench.json under ' + dir);
            return 1;
        }
        projects[name] = { dir, conf };
    }
    const arms = String(a.values.arms || '').split(',').filter(Boolean);
    const anyArms = Object.keys(bench.ARMS).filter((x) => bench.ARMS[x].any);
    for (const name of names) {
        const conf = projects[name].conf;
        const bad = arms.filter((x) => !bench.ARMS[x] || (!bench.ARMS[x].any && !conf.arms.includes(x)));
        if (!arms.length || bad.length) {
            console.error('bench.js: --arms is a comma list of ' + conf.arms.join(', ') + ', or of ' + anyArms.join(', ') + (bad.length ? '; not ' + bad.join(', ') : ''));
            return 1;
        }
        const needs = conf.requires || [];
        if (needs.length && arms.some((x) => bench.ARMS[x].plugin === false)) {
            console.error('bench.js: bare cannot run ' + name + ': it requires ' + needs.join(', ') + ', which only the plugin has');
            return 1;
        }
    }
    const runs = Number(a.values.runs || 3);
    const cap = Number(a.values.cap || 5);
    if (!(runs >= 1) || !(cap > 0)) {
        console.error('bench.js: --runs is at least 1 and --cap above 0');
        return 1;
    }
    const schedule = bench.batchOrder(names, arms, runs);
    const many = names.length > 1;
    if (a.values.dry) {
        console.log(schedule.map((it) => bench.dryLines(it.project, projects[it.project].conf, [it], { cap, root: ROOT })[0]).join('\n'));
        return 0;
    }
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
    const evidence = a.values.evidence ? path.resolve(a.values.evidence) : defaultEvidence();
    const batchDir = path.join(ROOT, '.fankeel', 'build', 'bench', names.join('+') + '-' + stamp);
    fs.mkdirSync(evidence, { recursive: true });
    fs.mkdirSync(batchDir, { recursive: true });
    fs.writeFileSync(path.join(batchDir, 'evidence.txt'), evidence + '\n');
    const log = path.join(evidence, 'provenance.txt');
    const extra = ['batch: ' + batchDir, 'project: ' + names.join(',') + '  arms: ' + arms.join(',') + '  runs: ' + runs + '  cap: $' + cap + ' for the batch'];
    if (arms.some((x) => bench.ARMS[x].haiku.length)) {
        const v = probe();
        extra.push('probe: ' + v.why);
        if (!v.ok) {
            provenance(log, extra);
            console.error('bench.js: ' + v.why + ' — no arm ran');
            return 1;
        }
    }
    provenance(log, extra);
    let spent = 0;
    let done = 0;
    for (const item of schedule) {
        const stop = bench.capStop(spent, cap, item, done, schedule.length);
        if (stop) {
            console.log(stop);
            fs.appendFileSync(log, 'stopped: ' + stop + '\n');
            fs.writeFileSync(path.join(batchDir, 'stopped.txt'), stop + '\n');
            break;
        }
        const p = projects[item.project];
        const row = runOne({ name: item.project, conf: p.conf, project: p.dir, cap: cap - spent, keep: Boolean(a.values.keep), batchDir,
            tag: bench.runTag(item, many) }, item);
        spent += row.claudeUsd;
        done += 1;
        fs.appendFileSync(path.join(batchDir, 'runs.jsonl'), JSON.stringify(row) + '\n');
        console.log(row.tag + ' pass=' + row.pass + ' $' + row.claudeUsd.toFixed(4) + ' ' + row.wallS + 's' + (row.error ? ' — ' + row.error : ''));
    }
    console.log('batch: ' + batchDir);
    console.log('next: node scripts/bench.js tally ' + bench.posix(batchDir));
    return 0;
}
```

10. In `scripts/bench.js`, in `tallyBatch()` change the last line to append the pair table, and in `cmdTally()` copy the raw rows beside the summary, right after `fs.writeFileSync(path.join(out, 'summary.md'), b.md);`:

```js
    return { kind: 'run', t, md: bench.summaryMd(t) + bench.pairMd(t) };
```

In `scripts/bench.js`, inside `cmdTally()`:

```js
    // The report cites the raw rows (design §7), and stopped.txt says at which round the cap stopped it.
    for (const f of ['runs.jsonl', 'stopped.txt']) {
        if (fs.existsSync(path.join(batchDir, f))) fs.copyFileSync(path.join(batchDir, f), path.join(out, f));
    }
```

In `scripts/bench.js`, change header line 9 and the `run` part of the usage string in `main()` to `run <project>[,<project>...] --arms <a,b> --runs <n> --cap <usd for the batch> [--dry] [--keep] [--evidence <dir>]`.

11. Run it and watch it pass:

```
node --test tests/bench-rules-arm.test.js
node scripts/bench.js run add-feature,fix-bug --arms rules,bare --runs 3 --cap 15 --dry
node scripts/bench.js run add-feature --arms brain-opus,brain-sonnet --runs 3 --cap 15 --dry
node scripts/bench.js run review-planted --arms rules,bare --runs 1 --cap 15 --dry
```

預期：測試全過；第一個 dry 印 12 行，`r1 add-feature rules`、`r1 add-feature bare`、`r1 fix-bug rules`、`r1 fix-bug bare`、`r2 add-feature bare` 起頭，`bare` 那幾行沒有 `--plugin-dir` 且 `route=single`；第二個印 6 行，`brain-opus` 行以 `profile: agent.fankeel-brain.model=opus` 結尾；第三個 exit 1，stderr `bench.js: bare cannot run review-planted: it requires fankeel-reviewer, which only the plugin has`。都不花錢。

12. Commit:

```
git add tests/bench-rules-arm.test.js lib/bench.js scripts/bench.js
git commit -m "feat: bench rules/bare and brain arms, batch cap"
```

## Task 2: 跑「有規則／無規則」實驗並決定 ponytail-1

**Files:**
- Modify: `docs/90-agent/reports/2026-11-12-rules-bare-bench.md`（新） — 報告
- Modify: `docs/90-agent/todo/ponytail-1.md` — 候選 4 的結論，依完成條件改寫
- Modify: `docs/README.md` — 兩份新報告的索引列（brain 報告那列先寫，Task 3 一起提交）
- Test: `docs/90-agent/reports/evidence/2026-11-12-rules-bare/` — 不是測試檔：第 2 步 `bench.js run --evidence` 寫的 `provenance.txt`，與 `tally` 寫的該批子目錄（`summary.md`、`summary.json`、`runs.jsonl`、`stopped.txt`）；報告引用它，Task 3 提交它
- Read: `docs/90-agent/judgements/2026-10-22-ponytail-5-diff.md` — 候選 4 的原比較列（:125-139）

**Interfaces:**
- Consumes: bench arm 名 `rules`、`bare`（共用介面表）；`run` 停下時的 `capped: …` 行；`bench.js tally` 寫進 `--evidence` 目錄的 `summary.md`、`summary.json`、`runs.jsonl`、`stopped.txt`、`provenance.txt`（含 `HEAD:`）
- Produces: none

**Dispatch:** user — 在本 session 陪同跑 `bench.js run add-feature,fix-bug --arms rules,bare --runs 3 --cap 15`（花費上限 $15，到上限即停），看完報告後在關卡上決定 ponytail-1 候選 4 收或不收。

1. 不花錢的檢查，指令前清掉子 session 標記：

```
env -u CLAUDE_CODE_CHILD_SESSION node scripts/bench.js selftest add-feature fix-bug
env -u CLAUDE_CODE_CHILD_SESSION node scripts/bench.js run add-feature,fix-bug --arms rules,bare --runs 3 --cap 15 --dry
```

預期：`selftest ok: add-feature, fix-bug`；dry 12 行，同 Task 1 第 11 步。

2. 付費跑一次，整批 $15：

```
env -u CLAUDE_CODE_CHILD_SESSION node scripts/bench.js run add-feature,fix-bug --arms rules,bare --runs 3 --cap 15 --evidence docs/90-agent/reports/evidence/2026-11-12-rules-bare
node scripts/bench.js tally <run 印出的 batch 目錄>
```

每次 run 印一行 `<tag> pass=… $… …s`；停在上限時多印一行 `capped: … stopped before round <r> …`，那個 `<r>` 寫進報告。`tally` 把 `summary.md`、`summary.json`、`runs.jsonl`、`stopped.txt`（有的話）寫進 evidence 目錄底下以 batch 為名的子目錄，`provenance.txt` 在 evidence 目錄裡，帶 `HEAD:` 那行。

3. 寫報告。Write `docs/90-agent/reports/2026-11-12-rules-bare-bench.md`，數字全部從 `summary.md` 抄：

```md
---
status: current
last_verified: 2026-11-12
source_of_truth: scripts/bench.js, docs/90-agent/reports/evidence/2026-11-12-rules-bare/
---

# 有規則對無規則：同一題載不載 fankeel（ponytail-1 候選 4）

## 結論

<一段：有規則一臂與無規則一臂在隱藏檢查通過率、LOC、tokens、花費、wall time 上差多少，夠不夠讓 ponytail-1 候選 4 收進來>

## 怎麼跑的

- 指令：`node scripts/bench.js run add-feature,fix-bug --arms rules,bare --runs 3 --cap 15`，HEAD `<provenance.txt 的 HEAD:>`，claude `<provenance.txt 的 claude:>`。
- `rules` 載入 fankeel plugin、走專案的 route；`bare` 不帶 `--plugin-dir`，task.md 一次送出。兩臂同題、同 seed、同 `check.sh`，每輪交替先後。
- 整批上限 $15：<跑完全部 12 次 | 停在第 <r> 輪，stopped.txt 原文 `capped: …`>。
- base：<summary.md 的 `- base tree` 各行>；同一輪兩臂同一個 tree（fix-bug 每輪換 seed，輪與輪不同；add-feature 不 seed，應只有一行）。
- review-planted 不在表裡：它的題目要求派 `fankeel:fankeel-reviewer`，無規則一臂沒有這個 agent。
- 只參考 Ponytail 的成對設計，沒有執行它的 Python。

## 數字

<summary.md 的 pair 表：project、arm、valid、passed、median loc、median tokens、median usd、median wall s（median brain+sub usd 一欄對這兩臂是 `-`）>

<summary.md 的逐次表，含 why not valid>

## 原始資料

evidence/2026-11-12-rules-bare/ 底下該批子目錄的 runs.jsonl、summary.json，以及 evidence 目錄的 provenance.txt。
```

4. 在 `docs/README.md` 裡 `2026-10-08-haiku-bench.md` 那一列之後加兩列：

```md
| 有規則對無規則（ponytail-1 候選 4）：add-feature 與 fix-bug 各三輪，載不載 fankeel plugin 的通過率、LOC、tokens、花費與 wall time，整批 $15 上限 | [reports/2026-11-12-rules-bare-bench.md](90-agent/reports/2026-11-12-rules-bare-bench.md) — *a dated snapshot, 繁體中文* |
| brain 該用 opus 還是 sonnet（model-3）：add-feature 同一份計畫、同一 base，兩臂只差 `agent.fankeel-brain.model`，主控來回、花費、wall time、reviewer 缺陷與 fixer，整批 $15 上限 | [reports/2026-11-12-brain-model-bench.md](90-agent/reports/2026-11-12-brain-model-bench.md) — *a dated snapshot, 繁體中文* |
```

5. 關卡：把報告網址列在問題上方，AskUserQuestion 問候選 4 收不收，兩個選項：「收：改成 Ready 條目」、「不收：留在 Watch」。依完成條件（使用者挑出要收的拆成 Ready，沒挑的留在此條、不刪）改寫 `docs/90-agent/todo/ponytail-1.md` 檔尾加一段，選「收」時另把 frontmatter 的 `state: watch` 改成 `state: ready`、`timing` 改成 `now`：

```md
2026-11-12 候選 4 實測：見 docs/90-agent/reports/2026-11-12-rules-bare-bench.md。<使用者的決定，一句；收的話寫要做成什麼，例如把 rules/bare 排進每次發版前的固定批次；不收的話寫哪個數字不夠>。候選 3 仍留在 Watch。
```

6. 不提交：兩份報告與兩列索引在 Task 3 最後一起提交，索引列才不會指到還不存在的頁。若 Task 3 不跑，先刪掉 brain 報告那一列，再 `git add` 本任務三個檔並 `git commit -m "docs: rules/bare bench report, ponytail-1 ruling"`。

## Task 3: 跑 brain opus 對 sonnet 實驗、寫進 model-choice.md 並關 model-3

**Files:**
- Modify: `docs/90-agent/reports/2026-11-12-brain-model-bench.md`（新） — 報告
- Modify: `docs/90-agent/reference/model-choice.md` — 新一節 `## Brain：opus 或 sonnet（2026-11-12）`，寫結論
- Modify: `docs/90-agent/todo/model-3.md` — `todo.js done` 關閉
- Test: `docs/90-agent/reports/evidence/2026-11-12-brain-model/` — 不是測試檔：第 2 步 `bench.js run --evidence` 寫的 `provenance.txt`，與 `tally` 寫的該批子目錄（`summary.md`、`summary.json`、`runs.jsonl`、`stopped.txt`）；報告引用它，第 5 步提交它
- Read: `docs/90-agent/reports/2026-11-12-rules-bare-bench.md` — Task 2 的報告，第 5 步一起提交
- Read: `docs/90-agent/reports/evidence/2026-11-12-rules-bare/` — Task 2 的 evidence，第 5 步一起提交
- Read: `docs/90-agent/todo/ponytail-1.md` — Task 2 改寫過，第 5 步一起提交
- Read: `docs/README.md` — Task 2 加的兩列索引，第 5 步一起提交
- Read: `scripts/todo.js` — `done <id> --sha <sha> --session <id>`
- Read: `bench/add-feature/task.md` — 題目：照 fixture 裡已寫好的計畫做

**Interfaces:**
- Consumes: bench arm 名 `brain-opus`、`brain-sonnet`（共用介面表）；`pairMd` 的 pair 表欄 `median usd`、`median brain+sub usd`，brain 逐次表欄位 `brain+sub usd | brain dispatches | SendMessage | commit.js | back to build | reviewer findings | fixers`，`- base tree add-feature: <hash> (r1, …)` 行；`runs.jsonl` 每列的 `baseTree`；`stopped.txt`
- Produces: none

**Dispatch:** user — 在本 session 陪同跑 `bench.js run add-feature --arms brain-opus,brain-sonnet --runs 3 --cap 15`（花費上限 $15，到上限即停），看完報告後在關卡上定 brain 維持 sonnet、改 opus 或按 stage 分。

1. 不花錢的檢查：

```
env -u CLAUDE_CODE_CHILD_SESSION node scripts/bench.js selftest add-feature
env -u CLAUDE_CODE_CHILD_SESSION node scripts/bench.js run add-feature --arms brain-opus,brain-sonnet --runs 3 --cap 15 --dry
```

預期：`selftest ok: add-feature`；dry 6 行，`r1 add-feature brain-opus`、`r1 add-feature brain-sonnet`、`r2 add-feature brain-sonnet` 起頭。

2. 付費跑一次，整批 $15：

```
env -u CLAUDE_CODE_CHILD_SESSION node scripts/bench.js run add-feature --arms brain-opus,brain-sonnet --runs 3 --cap 15 --evidence docs/90-agent/reports/evidence/2026-11-12-brain-model
node scripts/bench.js tally <run 印出的 batch 目錄>
```

第一次 run 的那行若是 `— no fankeel-brain ran` 或 `does not pin`，先停下來看 `summary.md` 的 why not valid，不再花後面的錢。停在上限時的 `capped: … stopped before round <r> …` 寫進報告。`tally` 後看 `summary.md` 的 `- base tree add-feature:` 行：只能有一行，括號裡是跑過的每一輪；有兩行以上就是 fixture 在批次中變了，報告寫明哪幾輪落在哪個 tree，那幾輪不算同一 base。

3. 寫報告。Write `docs/90-agent/reports/2026-11-12-brain-model-bench.md`：

```md
---
status: current
last_verified: 2026-11-12
source_of_truth: scripts/bench.js, docs/90-agent/reports/evidence/2026-11-12-brain-model/
---

# brain 用 opus 還是 sonnet（model-3）

## 結論

<一段：brain 維持 sonnet、改 opus 或按 stage 分，憑哪幾個數字>

## 怎麼跑的

- 指令：`node scripts/bench.js run add-feature --arms brain-opus,brain-sonnet --runs 3 --cap 15`，HEAD `<provenance.txt 的 HEAD:>`，claude `<provenance.txt 的 claude:>`。
- 同一份計畫（fixture 的 `docs/plans/2026-01-01-truncate.md`）、同一組 task；`setup.sh` 每次 `git init`，commit sha 每次不同，同一 base 指 setup 之後的 `HEAD^{tree}`：`<summary.md 的 - base tree add-feature: 行原文>`，<n> 次 run 全在這一個 tree（`runs.jsonl` 每列的 `baseTree`）；route `build,verify`，build 與 verify 交給站 agent。兩臂只差 `agent.fankeel-brain.model`，`.claude/agents/fankeel-brain.md` 在 run 前檢查、transcript 在 tally 時檢查，brain 沒跑在該臂模型上的 run 不算。
- 主控固定 sonnet，兩臂每輪交替先後。
- 整批上限 $15：<跑完全部 6 次 | 停在第 <r> 輪，stopped.txt 原文 `capped: …`>。

## 數字

<summary.md 的 pair 表：valid、passed、median loc、median tokens、median usd（整次 run）、median brain+sub usd（brain 與它派出的子 agent）、median wall s>

<summary.md 的 brain 逐次表：brain+sub usd、brain dispatches、SendMessage、commit.js、back to build（verify 退回 build）、reviewer findings、fixers>

brain+sub usd 只含 meta `parentAgentId` 追得到 brain 的 agent；主控本身與主控直接派的 agent 算在整次 run 的 usd 裡，不在這欄。

## 原始資料

evidence/2026-11-12-brain-model/ 底下該批子目錄的 runs.jsonl、summary.json，以及 evidence 目錄的 provenance.txt。
```

4. 關卡：報告網址列在問題上方，AskUserQuestion 三個選項：「brain 維持 sonnet」、「brain 改 opus」、「按 stage 分」（選這個時寫明哪幾站用 opus）。把決定寫進 `docs/90-agent/reference/model-choice.md`，加在 `## Haiku 5.5, ruled onto four roles` 之前：

```md
## Brain：opus 或 sonnet（2026-11-12）

<使用者的決定，一句>。依據：[reports/2026-11-12-brain-model-bench.md](../reports/2026-11-12-brain-model-bench.md)，add-feature 同一份計畫、同一 base tree `<hash>`，brain-opus 與 brain-sonnet 各 <n> 次有效 run，brain 連子 agent median 花費 <x> 對 <y>（整次 run <x2> 對 <y2>）、主控 SendMessage <a> 對 <b>、reviewer 缺陷 <c> 對 <d>、fixer <e> 對 <f>、退回 build <g> 對 <h>。<停在第 r 輪的話，寫明樣本只到哪輪>。
```

5. 提交兩份報告、兩列索引、ponytail-1 與 model-choice，再關 model-3：

```
git add docs/90-agent/reports/2026-11-12-rules-bare-bench.md docs/90-agent/reports/2026-11-12-brain-model-bench.md docs/90-agent/reports/evidence/2026-11-12-rules-bare docs/90-agent/reports/evidence/2026-11-12-brain-model docs/README.md docs/90-agent/todo/ponytail-1.md docs/90-agent/reference/model-choice.md
git commit -m "docs: rules/bare and brain bench reports"
node scripts/todo.js done model-3 --sha <上一個 commit 的 sha> --session 605f7e5a-5c45-454d-8d83-d94b819655f8
git add -u docs/90-agent/todo
git commit -m "docs: close model-3 with the brain bench"
```

## Coverage

| promise | task |
|---|---|
| 「Ponytail 5.3.2 比較與借鏡」候選 4：scripts/bench.js 新增「有規則 / 無規則」一組 arm（無規則 = 不載入 fankeel plugin），沿用 bench/ 現有題目（add-feature、fix-bug、review-planted），每臂交替跑；量 LOC、tokens、花費、wall time、隱藏檢查通過率。只參考 Ponytail 設計，不執行其 Python。 | Task 1（arm、LOC、tokens、pair 表）、Task 2（實跑）；review-planted 的無規則一臂 struck — 題目要求派 `fankeel:fankeel-reviewer`，不載入 plugin 就沒有這個 agent，`run` 在花錢前拒絕，報告寫明 |
| 「brain 該用 opus 還是 sonnet」：同一份計畫同一組 task、同一 base sha，兩臂只差 `agent.fankeel-brain.model`，每臂至少三次交替；量主控來回次數、brain 連子 agent 花費、wall time、reviewer 缺陷與 fixer 次數、verify 退回列。 | Task 1（`brain-opus`／`brain-sonnet`、`pinCheck`、`pinErrors`、`controllerFigures`、brain 連子 agent 花費 `brainTreeUsd`／`brainUsd`、同一 base 的 `baseTree`）、Task 3（實跑，報告斷言只有一個 base tree） |
| 兩項各用 `--cap 15` 設花費上限，合計 $30（使用者 2026-11-12 design 決定）；到上限即停，報告寫明停在第幾輪。 | Task 1（整批上限 `capStop`、`stopped.txt`）、Task 2、Task 3 |
| 產出：各一份報告進 docs/90-agent/reports/，附原始 runs.jsonl 與 HEAD；model-3 據此在 docs/90-agent/reference/model-choice.md 寫下結論。 | Task 1（`tally` 抄 `runs.jsonl`）、Task 2、Task 3 |
