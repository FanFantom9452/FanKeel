---
status: current
last_verified: 2026-11-10
---

# 突變擴大抽樣 Implementation Plan

**Goal:** Run a second 30-file mutation sample on a different batch of test files, to show whether the 6 of 30 kill rate of 2026-11-10 was sampling bias, and write the combined rate into the report and into the test-22 TODO entry.
**Architecture:** `scripts/mutation-sample.js` already picks files (seeded mulberry32) and formats a report; the mutations are applied by the `fankeel-mutator` agent, one pick at a time. This plan adds three things to that script: `pick --exclude <prior report or picks>` so the new batch shares no test file with the old one, `--distinct` so no mutated line is chosen twice, and `combine` so both batches give one rate. Then the run is made, and the numbers are written down.
**Tech Stack:** Node `>=22.13` (`package.json` engines), `node:test`, `node:util` `parseArgs`; no dependencies, none added.
**Spec:** ../records/task-20261109T235742/survey.md

## Global Constraints

Generated 2026-11-10 with `node F:/ymlab/fankeel-dist/scripts/map.js` (map written to `.fankeel/map.md`, HEAD 9752f929d). The repository has no `CLAUDE.md` of its own, so the conventions below are copied from the files this plan touches.

- `package.json`: `"engines": { "node": ">=22.13" }`; the file has no `dependencies` or `devDependencies` block, so none may be added.
- `package.json` scripts: `"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`; `"test:fast"` adds `--test-skip-pattern=@slow`. An implementer runs only its own file: `node --test tests/mutation-sample.test.js`.
- `scripts/mutation-sample.js`: `'use strict';` first line after the shebang, four-space indent, single quotes, `module.exports = { pick, summarise, format };` at the end, `if (require.main === module) process.exitCode = main(process.argv.slice(2));`, usage and errors on stderr with exit code 2.
- `tests/mutation-sample.test.js`: `node:test` plus `node:assert/strict`; scratch directories come only from `require('./tmp.js')` (its header: every test file that needs a scratch directory takes one from there); a CLI is called through the file's own `cli(...args)` helper.
- `pick` determinism is asserted at `tests/mutation-sample.test.js` line 29 (`assert.deepEqual(a, ms.pick(path.join(base, 'tests'), 8, 7))`): with no new option, `pick` must return exactly what it returns today.
- The mutation is `===` to `!==` on the first non-comment line of the module the test requires first (`mutationFor`, `scripts/mutation-sample.js`); this plan does not change it, so the two batches are comparable.
- The run is one `node --test <one file>` per mutation, never `npm test` or `suite.js`. Mutations are applied in the main checkout, not a worktree: the 2026-11-10 report records that a first attempt in worktrees with an older base was discarded.
- Commit messages: `type: subject (test-22)`, as in `fix: mutation sampler skips frontmatter, validates --n, reads picks (test-22)`.
- Docs: report pages carry `status: current` frontmatter (`docs/90-agent/reports/2026-11-10-test-mutation-sample.md`); TODO entries keep their frontmatter and are checked by `node scripts/todo-check.js`.
- No test is deleted or changed by the run. Deletion waits for the user (`docs/90-agent/todo/test-22.md`).

## Risks

- Two mutations running at once in one checkout can kill each other's tests, and a neighbour session sharing the checkout can see a half-mutated file — Task 2 — it runs the picks strictly one at a time and checks `git diff --stat` is empty before each pick and after each restore.
- A test that is already red before the mutation reports "survived" without meaning it (`tests/skill-size.test.js` did in the first batch) — Task 2 — the mutator's before-run is read first; a red baseline drops the pick and the next spare pick takes its place.
- The new batch may overlap the old one (same test file, or the same `lib/registry.js:102` line five times) and so repeat the bias it is meant to check — Task 1 — `--exclude` removes every test file of the old batch and `--distinct` removes every mutated line of it and of the new batch.
- 30 more picks still describe only those files: a second 20% would show the first figure is not a fluke of that draw, not that the whole suite kills 20% — Task 3 — the report states the combined figure as "60 files" and keeps the sample caveat.
- Version bump and plugin update after landing are not in this plan; they belong to the land stage, not to a task here — none — none.

## Task 1: Sampler excludes a prior batch, picks distinct lines, and combines two batches

**Files:**
- Modify: `scripts/mutation-sample.js` — `pick` takes `opts.exclude` and `opts.distinct`; new `loadResults`; `combine` subcommand; `--exclude` and `--distinct` options
- Test: `tests/mutation-sample.test.js`

**Interfaces:**
- Consumes: none (extends the existing `pick(testsDir, n, seed)`, `summarise`, `format`)
- Produces: `loadResults(file) → [{ test, target, line, kind, killed? }]` (reads a `.json` array, or the rows of a markdown report table); `pick(testsDir, n, seed, opts = {})` with `opts.exclude` an array of such objects and `opts.distinct` a boolean; CLI `pick --n <n> --seed <s> --exclude <file> --distinct` printing JSON; CLI `combine <a> <b>` printing the merged JSON array, exit 2 with a stderr line if the two share a test file.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing tests**

Append to `tests/mutation-sample.test.js`:

```js
test('pick skips excluded test files, and with distinct never mutates one line twice', () => {
    const base = tree();
    fs.writeFileSync(path.join(base, 'tests', 'dup1.test.js'), "const m = require('../lib/m0.js');\n");
    fs.writeFileSync(path.join(base, 'tests', 'dup2.test.js'), "const m = require('../lib/m1.js');\n");
    const dir = path.join(base, 'tests');
    const exclude = [{ test: 'tests/m0.test.js', target: 'lib/m0.js', line: 3 }];
    const plain = ms.pick(dir, 99, 1, { exclude });
    assert.equal(plain.length, 14);
    assert.ok(!plain.some((p) => p.test === 'tests/m0.test.js'));
    const distinct = ms.pick(dir, 99, 1, { exclude, distinct: true });
    assert.equal(distinct.length, 12);
    const lines = distinct.map((p) => p.target + ':' + p.line);
    assert.equal(new Set(lines).size, lines.length);
    assert.ok(!lines.includes('lib/m0.js:3'));
});

test('loadResults reads a json array and the rows of a markdown report', () => {
    const dir = path.resolve(tmp('fankeel-mutload-'));
    fs.writeFileSync(path.join(dir, 'r.json'), JSON.stringify([{ test: 'tests/a.test.js', target: 'lib/a.js', line: 3, kind: 'code', killed: true }]));
    fs.writeFileSync(path.join(dir, 'r.md'), '# Report\n\n| test | mutated | kind | result |\n|---|---|---|---|\n| tests/b.test.js | lib/b.js:9 | code | survived |\n| tests/c.test.js | skills/C.md:4 | text-pin | killed |\n');
    assert.deepEqual(ms.loadResults(path.join(dir, 'r.json')).map((r) => r.test), ['tests/a.test.js']);
    assert.deepEqual(ms.loadResults(path.join(dir, 'r.md')), [
        { test: 'tests/b.test.js', target: 'lib/b.js', line: 9, kind: 'code', killed: false },
        { test: 'tests/c.test.js', target: 'skills/C.md', line: 4, kind: 'text-pin', killed: true },
    ]);
});

test('combine merges two batches and refuses two that share a test file', () => {
    const dir = path.resolve(tmp('fankeel-mutcombine-'));
    const a = [{ test: 'tests/a.test.js', target: 'lib/a.js', line: 3, kind: 'code', killed: true }];
    const b = [{ test: 'tests/b.test.js', target: 'lib/b.js', line: 4, kind: 'code', killed: false }];
    fs.writeFileSync(path.join(dir, 'a.json'), JSON.stringify(a));
    fs.writeFileSync(path.join(dir, 'b.json'), JSON.stringify(b));
    fs.writeFileSync(path.join(dir, 'a2.json'), JSON.stringify(a));
    const ok = cli('combine', path.join(dir, 'a.json'), path.join(dir, 'b.json'));
    assert.equal(ok.status, 0);
    assert.deepEqual(JSON.parse(ok.stdout), [...a, ...b]);
    const bad = cli('combine', path.join(dir, 'a.json'), path.join(dir, 'a2.json'));
    assert.equal(bad.status, 2);
    assert.match(bad.stderr, /tests\/a\.test\.js/);
    assert.equal(bad.stdout, '');
});
```

- [ ] **Step 2: Run it and watch it fail**

```sh
node --test tests/mutation-sample.test.js
```

Expected: the three new tests fail (`ms.loadResults is not a function`, `combine` prints the usage line and exits 2 with no JSON); the older tests still pass.

- [ ] **Step 3: Write the implementation**

In `scripts/mutation-sample.js`, add `loadResults` above `function pick(` and replace `pick` itself with:

```js
// Results (or picks, or a published report) from an earlier batch: a .json
// array as is, anything else by the `| test | target:line | kind | result |` rows.
function loadResults(file) {
    const text = fs.readFileSync(file, 'utf8');
    if (file.endsWith('.json')) return JSON.parse(text);
    return [...text.matchAll(/^\| (tests\/\S+\.test\.js) \| (\S+):(\d+) \| (code|text-pin) \| (killed|survived) \|$/gm)]
        .map((m) => ({ test: m[1], target: m[2], line: Number(m[3]), kind: m[4], killed: m[5] === 'killed' }));
}

// opts.exclude: earlier results; their test files are never picked again.
// opts.distinct: no mutated target:line is chosen twice, earlier ones included.
function pick(testsDir, n, seed, opts = {}) {
    const dir = path.resolve(testsDir);
    const root = path.dirname(dir);
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.test.js')).sort();
    const next = rng(seed);
    const order = files.map((f) => ({ f, k: next() })).sort((a, b) => a.k - b.k).map((x) => x.f);
    const prior = opts.exclude || [];
    const skipTests = new Set(prior.map((r) => r.test));
    const usedLines = new Set(prior.map((r) => r.target + ':' + r.line));
    const out = [];
    for (const f of order) {
        if (out.length >= n) break;
        const test = path.join(dir, f);
        if (skipTests.has(rel(root, test))) continue;
        const target = targetOf(dir, test);
        const m = target && mutationFor(target);
        if (!m) continue;
        const key = rel(root, target.file) + ':' + m.line;
        if (opts.distinct && usedLines.has(key)) continue;
        usedLines.add(key);
        out.push({ test: rel(root, test), target: rel(root, target.file), line: m.line, from: m.from, to: m.to, kind: target.kind, command: 'node --test ' + rel(root, test) });
    }
    return out;
}
```

In `main`, replace the `parseArgs` options and the `pick` branch's final lines, and add the `combine` branch before the `report` branch, all in `scripts/mutation-sample.js`. First the option list:

```js
    const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { n: { type: 'string' }, seed: { type: 'string' }, exclude: { type: 'string' }, distinct: { type: 'boolean' } } });
```

Then, in `scripts/mutation-sample.js`, the end of the `pick` branch and the new `combine` branch:

```js
        const seed = Number(values.seed || 20261110);
        const exclude = values.exclude ? loadResults(path.resolve(values.exclude)) : [];
        process.stdout.write(JSON.stringify(pick(path.join(root, 'tests'), n, seed, { exclude, distinct: values.distinct === true }), null, 2) + '\n');
        return 0;
    }
    if (positionals[0] === 'combine' && positionals[2]) {
        const a = loadResults(path.resolve(positionals[1]));
        const b = loadResults(path.resolve(positionals[2]));
        const shared = a.filter((x) => b.some((y) => y.test === x.test)).map((x) => x.test);
        if (shared.length) {
            process.stderr.write('the two batches share test files: ' + shared.join(', ') + '\n');
            return 2;
        }
        process.stdout.write(JSON.stringify([...a, ...b], null, 2) + '\n');
        return 0;
    }
```

In `scripts/mutation-sample.js`, change the usage line:

```js
    process.stderr.write('usage: mutation-sample.js pick [--n 30] [--seed 20261110] [--exclude <results|picks|report>] [--distinct] | combine <a> <b> | report <results.json> [picks.json]\n');
```

And the export at the end of `scripts/mutation-sample.js`:

```js
module.exports = { pick, summarise, format, loadResults };
```

- [ ] **Step 4: Run it and watch it pass**

```sh
node --test tests/mutation-sample.test.js
```

Expected: every test in the file passes, including the original `pick is deterministic for a seed` test.

- [ ] **Step 5: Commit**

```sh
git add scripts/mutation-sample.js tests/mutation-sample.test.js
git commit -m "feat: mutation sampler excludes a prior batch, picks distinct lines, combines batches (test-22)" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

## Task 2: Pick the second batch and run it, one mutation per node --test file

**Files:**
- Modify: `.fankeel/build/patrol-h/picks2.json` — the 36 picks (30 plus 6 spares) written by `pick`
- Modify: `.fankeel/build/patrol-h/batch2-results.json` — one object per finished pick, appended as the run goes
- Modify: `.fankeel/build/patrol-h/combined.json` — both batches merged by `combine`
- Read: `scripts/mutation-sample.js` — the `pick` and `combine` CLI from Task 1, unchanged here
- Read: `docs/90-agent/reports/2026-11-10-test-mutation-sample.md` — the first batch, excluded in Step 1 and combined in Step 5
- Note: the `fankeel-mutator` temporarily edits one target under `lib/`, `scripts/` or `skills/` per pick and restores it; `git diff --stat` stays clean after every pick.
- Test: none — this task writes no test; its evidence is the results file and `git diff --stat` empty after every pick

**Interfaces:**
- Consumes: Task 1's `pick --n --seed --exclude --distinct` CLI and `combine <a> <b>`
- Produces: `.fankeel/build/patrol-h/batch2-results.json`, a JSON array of `{ test, target, line, kind, killed }` for exactly 30 picks, none sharing a test file with the 2026-11-10 report; the 30 test files and mutated lines for Task 3 to quote

**Dispatch:** in-session — the work is dispatching `fankeel:fankeel-mutator` once per pick and reading its before/after lines, which a dispatched implementer cannot do (it has no Agent tool), and the picks must run one at a time in the shared checkout.

Expected duration: about 60 minutes, up to 90. Each pick is two runs of one test file (before and after) plus one mutator dispatch; budget about 2 minutes a pick, 30 picks, strictly in series. Running them in parallel batches of four, as the first sample did, would take about 20 minutes but brings back the cross-kill caveat in the old report; this plan does not do that.

- [ ] **Step 1: Make the scratch directory and pick 36 files, different from the first 30**

```sh
mkdir -p .fankeel/build/patrol-h
node scripts/mutation-sample.js pick --n 36 --seed 20261111 --distinct --exclude docs/90-agent/reports/2026-11-10-test-mutation-sample.md > .fankeel/build/patrol-h/picks2.json
```

Check that nothing from the old batch came back; both greps must print nothing:

```sh
node -e "const p=require('./.fankeel/build/patrol-h/picks2.json');const old=require('fs').readFileSync('docs/90-agent/reports/2026-11-10-test-mutation-sample.md','utf8');console.log(p.length);for(const x of p){if(old.includes(x.test+' '))console.log('REPEAT',x.test)}"
```

Expected: `36` and no `REPEAT` line.

- [ ] **Step 2: Start the results file**

Write `.fankeel/build/patrol-h/batch2-results.json` as an empty array:

```json
[]
```

- [ ] **Step 3: Run the picks in order, one at a time**

For each pick in `picks2.json`, in file order, until 30 have a result:

1. Run `git diff --stat -- lib scripts skills hooks`. It must print nothing. If it prints a file, a neighbour session is editing it: wait and look again, or skip the pick if its target is that file.
2. Dispatch one `fankeel:fankeel-mutator` with this brief (fill the three fields from the pick, nothing else):

```text
Apply exactly one mutation and restore it.
File: <target>  Line: <line>
Replace the line with: <to>
Command (the only one you may run): node --test <test>
Return the pass and fail lines before and after, and git diff --stat after the restore.
```

3. Read the answer. The before-run must be green; if it is red, drop the pick (write nothing) and take the next spare. If green: `killed` is `true` when the after-run has a failing test, `false` when it passes.
4. `git diff --stat` after the restore must be empty. If it is not, restore the file with `git checkout -- <target>` yourself, say so in the report, and discard this pick's result.
5. Append the object to `batch2-results.json`, for example:

```json
[
  { "test": "tests/example.test.js", "target": "lib/example.js", "line": 12, "kind": "code", "killed": false }
]
```

- [ ] **Step 4: Check the count and print the second batch's rate**

```sh
node -e "const r=require('./.fankeel/build/patrol-h/batch2-results.json');console.log(r.length,new Set(r.map(x=>x.test)).size)"
node scripts/mutation-sample.js report .fankeel/build/patrol-h/batch2-results.json
```

Expected: `30 30`, then a report whose `kill rate:` line reads `<k> of 30`.

- [ ] **Step 5: Combine with the first batch**

```sh
node scripts/mutation-sample.js combine docs/90-agent/reports/2026-11-10-test-mutation-sample.md .fankeel/build/patrol-h/batch2-results.json > .fankeel/build/patrol-h/combined.json
node scripts/mutation-sample.js report .fankeel/build/patrol-h/combined.json | head -5
```

Expected: exit 0 from `combine` (exit 2 means the batches overlap: go back to Step 1) and `kill rate: <k> of 60`.

Nothing in this task is committed: `.fankeel/build/` is working state, and Task 3 carries the numbers into the tracked pages.

## Task 3: Write the combined result into the report, the TODO entry and the sources row

**Files:**
- Modify: `docs/90-agent/reports/2026-11-10-test-mutation-sample.md` — a new section "Second sample and combined result" before `## Caveats`
- Modify: `docs/90-agent/todo/test-22.md` — one paragraph after the 2026-11-10 one
- Modify: `docs/90-agent/reference/sources.md` — the `TEST-MUTATION-SAMPLE-261110` row's scope and result cells
- Read: `.fankeel/build/patrol-h/batch2-results.json` — the second batch, from Task 2
- Read: `.fankeel/build/patrol-h/combined.json` — both batches, from Task 2

**Interfaces:**
- Consumes: Task 2's `batch2-results.json` and `combined.json`, and the `kill rate: <k> of <n> (<p>%)` lines `report` prints for each
- Produces: none

**Dispatch:** in-session — every sentence quotes numbers from the run in this session, and the verdict is a judgement on those numbers.

The verdict rule, fixed before the numbers are seen: let `p1` be 6/30 = 20% and `p2` the second batch's rate. If `p2` is between 5% and 35% (within 15 points of `p1`) the second batch agrees and the sentence is "the first rate was not sampling bias"; if `p2` is below 5% or above 35% the sentence is "the two samples disagree, so 20% is not a stable figure".

- [ ] **Step 1: Take the numbers**

```sh
node scripts/mutation-sample.js report .fankeel/build/patrol-h/batch2-results.json | sed -n 1,12p
node scripts/mutation-sample.js report .fankeel/build/patrol-h/combined.json | sed -n 3,3p
```

Note `k2` (killed in batch 2), `p2` (its percent), `kc` (killed of 60) and `pc` (its percent), and the list of `survived:` lines of batch 2.

- [ ] **Step 2: Add the section to the report**

In `docs/90-agent/reports/2026-11-10-test-mutation-sample.md`, insert this before the `## Caveats` heading, replacing each `<...>` with the number or list from Step 1 and keeping the one verdict sentence the rule above selects:

```md
## Second sample and combined result

A second batch of 30 test files was picked with seed 20261111, excluding every test file of the first batch and every mutated line already used, and run the same way (the first `===` of the required module flipped to `!==`, one `node --test <file>` before and after, restored each time) but strictly one pick at a time, so no kill can come from another pick's mutation.

second batch kill rate: <k2> of 30 (<p2>%)
combined kill rate: <kc> of 60 (<pc>%)

The first batch killed 6 of 30 (20%). <the one verdict sentence: "The second batch agrees, so the first rate was not sampling bias." or "The two samples disagree, so 20% is not a stable figure.">

Tests of the second batch whose mutation survived: <the survivors, as `tests/x.test.js — lib/y.js:N`, one per line>

Every pick of the second batch is again `code` kind, so there is still no text-pin test to classify. Both batches together describe 60 of the suite's test files, not the whole suite.
```

- [ ] **Step 3: Add the paragraph to the TODO entry**

Append to `docs/90-agent/todo/test-22.md`, after the existing 2026-11-10 paragraph, with the same replacements:

```md

2026-11-10（擴大抽樣）：另抽 30 個測試檔（seed 20261111，不與第一批共用測試檔，也不重複同一行），一次只改一個、逐一單檔 node --test。第二批殺率 <k2> of 30（<p2>%），兩批合計 <kc> of 60（<pc>%）。<判讀一句：「第二批與第一批一致，第一批的 20% 不是抽樣偏差。」或「兩批不一致，20% 不是穩定的數字。」> 報告在 docs/90-agent/reports/2026-11-10-test-mutation-sample.md。樣本仍全是 code 類，沒有 text-pin 可分類；沒有刪除或修改任何測試，刪除與否等使用者決定。
```

- [ ] **Step 4: Update the sources row**

In `docs/90-agent/reference/sources.md`, in the row that begins `` | `TEST-MUTATION-SAMPLE-261110` ``, change the scope cell text `抽樣 30 個測試檔各改壞一行，測試抓得到幾個` to `抽樣 60 個測試檔（兩批各 30）各改壞一行，測試抓得到幾個`, and the result cell text `6 of 30 被殺（20%），24 個存活` to `第一批 6 of 30 被殺（20%），第二批 <k2> of 30（<p2>%），合計 <kc> of 60（<pc>%）；第一批 24 個存活`.

- [ ] **Step 5: Check the docs and commit**

```sh
node scripts/todo-check.js
node scripts/docs-check.js
git add docs/90-agent/reports/2026-11-10-test-mutation-sample.md docs/90-agent/todo/test-22.md docs/90-agent/reference/sources.md
git commit -m "docs: second mutation sample of 30 files and the combined rate (test-22)" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

Expected: both checks report nothing new; `git status` then shows no stray change under `lib/`, `scripts/` or `skills/` from the run.

## Coverage

| promise | task |
|---|---|
| 抽樣突變檢驗測試是否有意義 — 2026-11-10 的報告顯示抽樣 30 檔殺率 6 of 30，條目標為 ready 但接下來怎麼處置要人決定 | Task 1 (picker for a different batch), Task 2 (the run), Task 3 (report and TODO) |
| 突變檢驗擴大抽樣。 | Task 1, Task 2, Task 3 |
