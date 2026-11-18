---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 E2 組 — ledger.js complete 的任務交件聯鎖 Implementation Plan

**Goal:** `scripts/ledger.js complete` 補上 entry-6 的防護 (2)（ok 的 run 必須是這個 Task、從這個 range 起點跑的）與防護 (4) 的 ledger.js 半邊（tier 也從 range 起點的 commit 讀、壞掉的 suite.json 拒絕），並把 E 組防護 (5) 會擋下的 `tests/ledger-task-check.test.js:214-236` 改成用程式變綠。
**Architecture:** `taskCheckRefusal` 找到 head sha 上 ok 的 run 後，再交給新的 `otherTask(found, range, n)` 比對 `run.n` 與 range 起點（兩邊 sha 長短不同時以前綴互相比對、不分大小寫）。`taskTier` 的定位抽成 `planScope`，新的 `completeTier(root, planOpt, range)` 只給 `complete` 用：工作樹的 `suite.declared` 有 error 就回 `{ error }`，工作樹沒有 tier 而有 `--range` 時，用 `git show <from>:.fankeel/suite.json` 讀起點的 tier；brief 的 `taskChecksLine` 照舊用 `taskTier`，位元組不變。
**Tech Stack:** Node >= 22.13（`package.json` `engines`），只用 `node:` 內建模組，`node:test` + `node:assert/strict`。
**Spec:** [../../../.fankeel/build/task-20261117T232931/design.md](../../../.fankeel/build/task-20261117T232931/design.md)（本組的規格是 index E2 列：`docs/90-agent/todo/entry-6.md` 的 (2) 與 (4) 的 ledger.js 半邊，與 `docs/90-agent/plans/2026-11-18-todo-patrol-e-suite-notes.md` 第 1 至 3 節）
**Planned at:** f537ba8e8

## Global Constraints

- 沒有 dependencies，也不得新增：`package.json` 只有 `engines.node: ">=22.13"` 與 `scripts`。
- `scripts/` 是 4 格縮排、`'use strict';` 開頭；`tests/` 是 2 格縮排、`'use strict';`，用 `node:test` 與 `node:assert/strict`（照 `tests/ledger-task-check.test.js:1-15`）。
- 測試的暫存目錄一律從 `tests/tmp.js` 的 `tmp(prefix)` 拿，不自己 `mkdtemp`；本組只擴充 `tests/ledger-task-check.test.js`，沿用它的 `repo`、`run`、`writeCheck`、`runAt`、`entry`、`RUN_LINE`、`recorded`、`writeSuite`、`git`（:34-92）。
- 測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/ledger-task-check.test.js`（`package.json` `scripts.test` 的形狀，只換成單檔）。implementer 只跑自己的測試檔，不跑整套。
- `complete` 的拒絕一律走 `fail()`（結束碼 1、印在 stdout），第一行以 `fankeel ledger — ` 開頭，最後一行是 `Run: node <plugin>/scripts/suite.js --task <range> --plan <plan> --n <n>`（`scripts/ledger.js:698-708`）。
- brief 的 `taskChecksLine`（`scripts/ledger.js:178-183`）不改行為：沒有 tier 的專案 brief 位元組不變（:175-177 的註解）。
- 鄰居 session 正在改 `hooks/gate.js`、`scripts/sessions.js`、`tests/sessions-intercepts.test.js`、`lib/handoff.js`（index:13）；`scripts/ledger.js:39` 只 require `contextPath`，本組不碰那一行。
- 本組不改 `docs/90-agent/reference/registry.md`、`subagents.md`（index 共用介面第一列，F 組照 `docs-check.js` 的 moved 行改）。
- 不 commit 升版：升版在 land 時於 main 做（index:38）。

## Risks

- 本組在 E 組做完之後才開工（index:36）；Task 1 改寫的端到端測試走 E 改過的 `scripts/suite.js --task` — Task 1 — 開工前先跑 `tests/ledger-task-check.test.js`，預期只有 :214 那條紅（E 的 notes 第 3 節）；若它是綠的，代表 E 的防護 (5) 還沒落地，停下回報 `blocked: group E not landed`。
- 改寫的測試第二個 commit 若用 `git add -A`，會把 root 在樹裡時寫下的 `.fankeel/build/p/task-check.json` 一起提交，E 的乾淨檢查看不出來但紀錄跟著被改 — Task 1 — 第二個 commit 只 `git add -- src/a.js`，步驟裡照抄。
- `lib/suite.js:310` 以 `shell: true` 跑 entry，Windows 上是 cmd.exe；新 entry `node -e "process.exit(require('./src/a.js') === 2 ? 0 : 1)"` 只有單引號在雙引號裡 — Task 1 — 步驟 2 先跑一次確認 `check(range)` 回 1 是因為 `module.exports = 1`，不是因為指令解析失敗：失敗訊息若有 `SyntaxError`，那是引號問題。
- 壞掉的 suite.json 現在讓任何計畫檔存在的 `complete` 都被拒絕，連從沒有 task tier 的專案也是 — Task 2 — 這是 entry-6 完成條件「壞掉時兩邊同樣拒絕」要的：`scripts/suite.js` 在同樣情形也結束碼 2；別的測試檔若在壞 suite.json 的 repo 裡跑 `complete`，會在整套裡變紅 — 開工前 `Grep` `tests/` 找同時出現 `suite.json` 與 `complete` 的檔（盤點時只有 `tests/ledger-task-check.test.js` 與 `tests/ledger-brief-task.test.js`，後者不跑 `complete`）。
- range 起點 git 讀不到（假 sha、淺 clone）時，`git show` 失敗，`completeTier` 只看工作樹 — Task 2 — 是刻意的：許多既有測試用假 range 跑沒有 tier 的 `complete`；這時防護 (2) 仍要求 run 的起點與 range 一樣，而 suite.js 的 `--task` 在起點讀不到時同樣看不到 tier。Task 2 的 `a start git cannot read` 測試釘住這條。

## Task 1: `complete` 比對 run 的 Task 號與 range 起點，端到端測試改成用程式變綠

**Files:**
- Modify: `scripts/ledger.js` — 新增 `otherTask`；`taskCheckRefusal` 整支換掉（ok 的 run 再比對 `n` 與起點）
- Read: `lib/suite.js` — `readTaskCheck(root, planFile)`（:525-534）的 Run 形狀 `{ range, n, ok, entries, suppressions }`
- Read: `scripts/suite.js` — E 組做完的 `--task`：HEAD 必須是 range 尾端、`.fankeel/suite.json` 與 entry 的 dir 不能有未提交改動
- Read: `docs/90-agent/plans/2026-11-18-todo-patrol-e-suite-notes.md` — 第 1、3 節是本任務的來源
- Test: `tests/ledger-task-check.test.js`

**Interfaces:**
- Consumes: none
- Produces: `otherTask(found, range, n) → string | null`（`found` 是 `readTaskCheck` 的一筆 Run；回傳 `the run at <head8> is for Task <m> over <run.range>, not Task <n> over <range>`，或 null）；測試檔常數 `TWO`

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡，照抄加測試。

1. Write the failing tests. In `tests/ledger-task-check.test.js`, replace the whole test that starts at the comment `// Spec 成功條件 1, end to end through group A's \`suite.js --task\`.` (through its closing `});`, the end of the file) with:

In `tests/ledger-task-check.test.js`, the new end of the file:

```js
// Green when src/a.js exports 2: the range's commit exports 1, so the check
// goes red there and green only on a later commit of the code.
const TWO = 'node -e "process.exit(require(\'./src/a.js\') === 2 ? 0 : 1)"';

// Spec 成功條件 1, end to end through `suite.js --task`. The check turns green
// through the code, in a commit of its own: entry-6 (5) refuses a run over an
// uncommitted .fankeel/suite.json, and entry-6 (4) a range that changes the tier.
test('a red check recorded by suite.js --task refuses complete; after the code goes green in a new commit and is rerun, complete succeeds', () => {
  const { dir, base, head, range } = repo({ task: [{ dir: '.', run: TWO }] });
  const check = (r) => {
    try {
      execFileSync(process.execPath, [SUITE, '--task', r, '--plan', 'p.md', '--n', '1', '--root', dir], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      return 0;
    } catch (e) {
      return e.status;
    }
  };
  assert.equal(check(range), 1);
  const refused = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(refused.code, 1, refused.out);
  assert.equal(refused.out.split(/\r?\n/)[0], 'fankeel ledger — task check: red at ' + head.slice(0, 8));
  assert.ok(refused.out.includes('\n  red .: ' + TWO + '\n'), refused.out);
  assert.ok(refused.out.includes(RUN_LINE(range)), refused.out);
  assert.equal(recorded(dir), false);
  // Only src/a.js: the record under the root, inside this tree, stays untracked.
  fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'module.exports = 2;\n');
  git(dir, ['add', '--', 'src/a.js']);
  git(dir, ['commit', '-qm', 'green']);
  const head2 = git(dir, ['rev-parse', 'HEAD']);
  const range2 = base + '..' + head2;
  assert.equal(check(range2), 0);
  const done = run(dir, '--range', range2, 'complete', '1', 'green now');
  assert.equal(done.code, 0, done.out);
  assert.equal(recorded(dir), true);
});

// entry-6 (2): an ok run is this task's only when it was kept for Task n over
// a range starting where this one does.
test('entry-6 (2): an ok run kept for another task at the head sha is refused, naming both', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  writeCheck(dir, { [head]: Object.assign(runAt(range, true, [entry('green', GREEN)]), { n: 2 }) });
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.deepEqual(out.trim().split(/\r?\n/), [
    'fankeel ledger — task check: the run at ' + head.slice(0, 8) + ' is for Task 2 over ' + range + ', not Task 1 over ' + range,
    RUN_LINE(range),
  ]);
  assert.equal(recorded(dir), false);
});

test('entry-6 (2): an ok run at the head sha over another base is refused, naming both ranges', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  const other = '0'.repeat(40) + '..' + head;
  writeCheck(dir, { [head]: runAt(other, true, [entry('green', GREEN)]) });
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.deepEqual(out.trim().split(/\r?\n/), [
    'fankeel ledger — task check: the run at ' + head.slice(0, 8) + ' is for Task 1 over ' + other + ', not Task 1 over ' + range,
    RUN_LINE(range),
  ]);
  assert.equal(recorded(dir), false);
});

test('entry-6 (2): a run kept over a short-sha range completes a full-sha range of the same start', () => {
  const { dir, base, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  writeCheck(dir, { [head]: runAt(base.slice(0, 8).toUpperCase() + '..' + head.slice(0, 8), true, [entry('green', GREEN)]) });
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 0, out);
  assert.equal(recorded(dir), true);
});
```

2. Run it and watch it fail:

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/ledger-task-check.test.js
```

`another task` 與 `another base` 兩條結束碼 0 而紅（今天只看 `ok`）；`short-sha range` 此時已綠，它釘住的是不該被擋的前綴比對；改寫後的端到端測試此時應該已綠（它只靠 E 組的 suite.js），若紅先看 Risks 第 1、3 條。

3. Write the minimal implementation. In `scripts/ledger.js`, replace the whole `taskCheckRefusal` function (from `function taskCheckRefusal(root, range, opts, n) {` to its closing brace, keeping the comment above it) with:

```js
function taskCheckRefusal(root, range, opts, n) {
    if (!fs.existsSync(path.resolve(root, opts.plan))) return null;
    if (!taskTier(root, opts.plan)) return null;
    if (range === undefined) {
        return 'fankeel ledger — this project declares a task tier in .fankeel/suite.json, and --range <base>..<head> is what the task check is recorded under.';
    }
    const head = range.split('..')[1].toLowerCase();
    const check = suite.readTaskCheck(root, opts.plan);
    const runs = check && check.runs && typeof check.runs === 'object' ? check.runs : {};
    const keys = Object.keys(runs);
    const exact = keys.find((sha) => sha.toLowerCase() === head);
    const prefixed = keys.filter((sha) => sha.toLowerCase().startsWith(head));
    const key = exact || (prefixed.length === 1 ? prefixed[0] : null);
    const found = key ? runs[key] : null;
    const runLine = 'Run: node ' + PLUGIN + '/scripts/suite.js --task ' + range + ' --plan ' + opts.plan + ' --n ' + n;
    if (found && found.ok === true) {
        const other = otherTask(found, range, n);
        return other ? 'fankeel ledger — task check: ' + other + '\n' + runLine : null;
    }
    const lines = ['fankeel ledger — task check: ' + (found ? 'red at ' : 'no run at ') + head.slice(0, 8)];
    if (found) {
        for (const e of found.entries || []) {
            if (e.verdict === 'red' || e.verdict === 'grew') lines.push('  ' + e.verdict + ' ' + e.dir + ': ' + e.run);
        }
        for (const h of (found.suppressions && found.suppressions.block) || []) {
            lines.push('  block ' + h.file + ':' + h.line + ' ' + h.kind);
        }
    }
    lines.push(runLine);
    return lines.join('\n');
}
```

4. In `scripts/ledger.js`, directly above the comment `// 做法 8: where the project declares a task tier, \`complete\` wants --range,`, add:

```js
// entry-6 (2): an ok run at the head sha is this task's check only when it was
// kept for Task n over a range starting where this one does — a run kept for
// another task, or from another base, at the same head is not. Shas of
// different lengths match when one is a prefix of the other, either way,
// whatever their case. The mismatch, said in one line, or null.
function otherTask(found, range, n) {
    const [from, head] = range.toLowerCase().split('..');
    const ran = typeof found.range === 'string' ? found.range : '';
    const ranFrom = ran.split('..')[0].toLowerCase();
    const sameStart = Boolean(ranFrom) && (ranFrom.startsWith(from) || from.startsWith(ranFrom));
    if (found.n === n && sameStart) return null;
    const m = Number.isInteger(found.n) ? found.n : '?';
    return 'the run at ' + head.slice(0, 8) + ' is for Task ' + m + ' over ' + (ran || 'no range') + ', not Task ' + n + ' over ' + range;
}
```

5. Run it and watch it pass:

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/ledger-task-check.test.js
```

Mutations that redden the new tests: replace `if (found.n === n && sameStart) return null;` with `return null;` (`another task` and `another base` complete); drop `|| from.startsWith(ranFrom)` (`short-sha range` is refused); drop `.toLowerCase()` from `ranFrom` (`short-sha range` is refused, its start is upper case).

6. Commit: `fix: ledger.js complete holds an ok run to its task number and range start`.

## Task 2: `complete` 也從 range 起點讀 tier，壞掉的 suite.json 拒絕

**Files:**
- Modify: `scripts/ledger.js` — 新增 `planScope`、`SUITE_JSON`、`tierAtStart`、`completeTier`；`taskTier` 改用 `planScope`（行為不變）；`taskCheckRefusal` 開頭兩行改用 `completeTier`
- Read: `lib/suite.js` — `declared(tree)`（:178-199）的 `{ error }` 與 `task` 形狀
- Read: `lib/shots.js` — `renderScope(root, cwd)`（:299-306）回 `{ base, git, top, stop }`，`git(args)` 在 cwd 跑、stderr 丟掉、失敗時丟出
- Test: `tests/ledger-task-check.test.js`

**Interfaces:**
- Consumes: from Task 1 — `taskCheckRefusal` as Task 1 wrote it (its first two lines are the ones replaced here)
- Produces: `planScope(root, planOpt) → { base, git, top, stop }`；`tierAtStart(git, from) → { declared: boolean } | { error: string }`；`completeTier(root, planOpt, range) → null | { error: string } | { top: string }`

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡，照抄加測試。

1. Write the failing tests. In `tests/ledger-task-check.test.js`, append below the last test:

In `tests/ledger-task-check.test.js`, append:

```js
// entry-6 (4), the ledger.js half: complete judges the tier as it stood at the
// range's start as well as now, and refuses a suite.json that does not parse,
// as scripts/suite.js does (exit 2), rather than read it as no tier.
const commitAll = (dir, files, msg) => {
  git(dir, ['add', '--', ...files]);
  git(dir, ['commit', '-qm', msg]);
  return git(dir, ['rev-parse', 'HEAD']);
};

test('entry-6 (4): a suite.json that does not parse refuses complete, with or without --range', () => {
  const { dir, range } = repo({ task: [{ dir: '.', run: RED }] });
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), '{');
  for (const args of [['complete', '1', 'x'], ['--range', range, 'complete', '1', 'x']]) {
    const { out, code } = run(dir, ...args);
    assert.equal(code, 1, out);
    assert.equal(out.trim(), 'fankeel ledger — .fankeel/suite.json does not parse; the task check cannot be judged');
  }
  assert.equal(recorded(dir), false);
});

test('entry-6 (4): a range whose commit drops the task tier is still held to the tier at its start', () => {
  const { dir, base } = repo({ task: [{ dir: '.', run: RED }] });
  writeSuite(dir, {});
  const head2 = commitAll(dir, ['.fankeel/suite.json'], 'drop');
  const range2 = base + '..' + head2;
  const { out, code } = run(dir, '--range', range2, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.deepEqual(out.trim().split(/\r?\n/), ['fankeel ledger — task check: no run at ' + head2.slice(0, 8), RUN_LINE(range2)]);
  assert.equal(recorded(dir), false);
});

test('entry-6 (4): a suite.json that did not parse at the range\'s start is refused, naming that commit', () => {
  const { dir } = repo(null);
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), '{');
  const broken = commitAll(dir, ['.fankeel/suite.json'], 'broken');
  writeSuite(dir, {});
  const fixed = commitAll(dir, ['.fankeel/suite.json'], 'fixed');
  const { out, code } = run(dir, '--range', broken + '..' + fixed, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.equal(out.trim(), 'fankeel ledger — .fankeel/suite.json does not parse at ' + broken.slice(0, 8) + '; the task check cannot be judged');
});

test('entry-6 (4): a start git cannot read leaves the working tree\'s tier, and no tier there completes', () => {
  const { dir, head } = repo(null);
  const { out, code } = run(dir, '--range', 'abcdef1..' + head, 'complete', '1', 'x');
  assert.equal(code, 0, out);
  assert.equal(recorded(dir), true);
});
```

2. Run it and watch it fail:

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/ledger-task-check.test.js
```

`does not parse` 兩次都結束碼 0（今天 `taskTier` 把 error 當沒有 tier）；`drops the task tier` 結束碼 0（今天讀工作樹的 `{}`）；`did not parse at the range's start` 結束碼 0；`a start git cannot read` 此時已綠，它釘住不該被擋的情形。

3. Write the minimal implementation. In `scripts/ledger.js`, replace the whole `taskTier` function and its comment (from `// The project's \`task\` tier: \`.fankeel/suite.json\` at the git top of the` to its closing brace) with:

```js
// The git top of the plan's directory — its nearest existing ancestor, as
// renderRefusal finds it — as renderScope gives it: { base, git, top, stop }.
function planScope(root, planOpt) {
    let cwd = path.dirname(path.resolve(realPath(root), planOpt));
    while (!fs.existsSync(cwd) && path.dirname(cwd) !== cwd) cwd = path.dirname(cwd);
    return renderScope(root, cwd);
}

// The project's `task` tier: `.fankeel/suite.json` at the git top of the
// plan's directory, in the working tree. null — no repository, no suite.json,
// one that does not parse, or no `task` entries — is the project as it was
// before the tier existed: no brief changes (2026-11-16-task-check-design.md
// 做法 11). `complete` asks completeTier, which is stricter.
function taskTier(root, planOpt) {
    const { top } = planScope(root, planOpt);
    if (!top) return null;
    const found = suite.declared(top);
    if (!found || found.error || !Array.isArray(found.task) || !found.task.length) return null;
    return { top, task: found.task };
}

const SUITE_JSON = '.fankeel/suite.json';

// entry-6 (4): whether .fankeel/suite.json declared a non-empty `task` at the
// commit `from`, read from git rather than the working tree. No such commit or
// no file there is { declared: false }; a file that does not parse is { error }.
function tierAtStart(git, from) {
    let text;
    try { text = git(['show', from + ':' + SUITE_JSON]); } catch (e) { return { declared: false }; }
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return { error: SUITE_JSON + ' does not parse at ' + from.slice(0, 8) }; }
    const list = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw.task : undefined;
    return { declared: Array.isArray(list) && list.length > 0 };
}

// entry-6 (4): the tier `complete` holds a task to. A working-tree suite.json
// that lib/suite.js declared refuses is { error }, as scripts/suite.js refuses
// it with exit 2, never no tier. With no tier now and a --range, the tier at the
// range's start still counts, so a task commit that drops `task` is checked all
// the same. null is no tier either way; { top } is a tier.
function completeTier(root, planOpt, range) {
    const { top, git } = planScope(root, planOpt);
    if (!top) return null;
    const now = suite.declared(top);
    if (now && now.error) return { error: now.error };
    if (now && Array.isArray(now.task) && now.task.length) return { top };
    if (range === undefined) return null;
    const at = tierAtStart(git, range.split('..')[0]);
    if (at.error) return { error: at.error };
    return at.declared ? { top } : null;
}
```

4. In `scripts/ledger.js`, inside `taskCheckRefusal`, replace these two lines:

```
    if (!fs.existsSync(path.resolve(root, opts.plan))) return null;
    if (!taskTier(root, opts.plan)) return null;
```

with, in `scripts/ledger.js` `taskCheckRefusal`:

```js
    if (!fs.existsSync(path.resolve(root, opts.plan))) return null;
    const tier = completeTier(root, opts.plan, range);
    if (!tier) return null;
    if (tier.error) return 'fankeel ledger — ' + tier.error + '; the task check cannot be judged';
```

5. Run it and watch it pass, with the brief's task-tier tests (`taskTier` is now built on `planScope` and must read the same):

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/ledger-task-check.test.js tests/ledger-brief-task.test.js
```

Mutations that redden the new tests: change `completeTier(root, opts.plan, range)` back to `taskTier(root, opts.plan)` (`does not parse`, `drops the task tier` and `at the range's start` all complete); delete `if (now && now.error) return { error: now.error };` (`does not parse` completes); return `{ declared: false }` from the `JSON.parse` catch in `tierAtStart` (`at the range's start` completes).

6. Commit: `fix: ledger.js complete reads the task tier at the range's start and refuses a suite.json that does not parse`.

## Coverage

| promise | task |
|---|---|
| entry-6 (2) scripts/ledger.js complete 只比 head sha 與 ok，不比 run.n 與 range 起點 —— 完成條件：complete 比對 run.n 與 range | Task 1 |
| entry-6 (4) suite.js 的 task 層讀取與 ledger.js 的 complete 拒絕都讀工作樹的 suite.json —— ledger.js 半邊：任務提交若刪掉 task 陣列 complete 不拒絕 | Task 2 |
| entry-6 (4) suite.json 壞掉時 suite.js 結束碼 2，ledger.js 卻當作沒有 tier —— 完成條件：壞掉時兩邊同樣拒絕 | Task 2 |
| entry-6 (4) suite.js 半邊（suite.js 從 range 起點讀 tier） | struck — E 組 Task 3 |
| entry-6 (1)、(3)、(5) | struck — E 組 Task 2、Task 3 |
| E notes 第 3 節：改寫 `tests/ledger-task-check.test.js:231-235`，讓檢查靠程式變綠而不是改 suite.json | Task 1 |
| entry-6 完成條件：每條各有一個測試在拿掉防護時變紅 | Task 1、Task 2（步驟 5 列出對應的 mutation） |
