---
status: design-intent
last_verified: 2026-11-16
---

# wait.js 認 commit Implementation Plan

**Goal:** `wait.js --for` 在分支 HEAD 變了時只因被等的 session 的 commit（或沒有 trailer 的 commit）醒來，自己的 commit 不醒（待辦 wait-2）。
**Architecture:** `watch()` 看到 HEAD 變了，就用 `git log --format=%(trailers:key=Fankeel-Session,...)` 讀 `head..moved` 每筆 commit 的 `Fankeel-Session` trailer（`scripts/commit.js:347` 寫的那一行）。有一筆是被等的 session 或沒有 trailer → 照舊印 moved 並 exit 0；否則印一行「仍在等」，把 `head` 換成新值繼續等。`waitingFor` 的寫入與清除完全不動（索引 `## 共用介面` 固定它的形狀）。
**Tech Stack:** Node `>=22.13`（`package.json` 的 `engines`），只用 `node:` 內建模組；git 的 `%(trailers:key=…,valueonly,separator=…)` 格式。
**Spec:** [2026-11-16-neighbour-notify-design.md](2026-11-16-neighbour-notify-design.md)
**Planned at:** c513917a9

## Global Constraints

- 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`。`scripts/*.js` 是 `lib/` 之上的薄殼；這次只改 `scripts/wait.js` 自己的私有函式，不新增 export、不新增旗標、不改任何一行既有輸出、不改 exit code（`CONTRIBUTING.md:36-41` 的 Behavior 條件：同樣的輸出形狀與 exit code）。
- 不加相依套件（`CONTRIBUTING.md:41`）；`package.json` 沒有 `dependencies`。
- 縮排照檔案現狀：`scripts/wait.js` 四格空白、`'use strict';`；`tests/*.test.js` 兩格空白（`tests/wait.test.js`）。
- 測試用 `node --test`；暫存目錄一律由 `tests/tmp.js` 的 `mkTmp(prefix)` 給，不自己 `os.tmpdir()`。
- 新測試檔要先 `git add` 才看得到它：`tests/source.test.js` 只看已暫存的檔（`CONTRIBUTING.md:24`）。
- commit 訊息符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- 版本號不在這組動：`scripts/version.js` 由 rules 組最後跑（索引 build order）。
- `waitingFor` 的形狀 `{ session, why, since, pid }` 與 `scripts/wait.js:186-196` 的寫入／清除不改（索引 `## 共用介面`，station 組讀它）。

## Risks

- 第三個 session 的 commit：設計 §C 只說「全是 `--session` 自己的 → 繼續等」，待辦 wait-2 說「只有出現被等的 session 的 commit 才算 moved」。這裡照待辦較嚴的寫法：自己的與第三者的 commit 都不醒，只有被等者的或沒有 trailer 的才醒 — Task 1 — 測試 `a third session's commit does not wake it, a commit with no trailer does` 把這個選擇釘住；審查若要第三者也醒，只改 `wakes()` 一行與該測試。
- `head..moved` 為空（分支被 reset 到較舊的 commit）或 `git log` 失敗：沒有 commit 可看 — Task 1 — `wakes()` 對 `null` 與空陣列回 `true`，維持現在的 moved 行為，不會因此永遠不醒。
- 既有測試 `--for ends exit 0 moved when a commit lands on the branch mid-wait`（`tests/wait.test.js:118`）提交的 commit 沒有 trailer — Task 1 — 照規則仍然醒；實作後先跑 `tests/wait.test.js` 確認它還綠。

## Task 1: wait.js 只因被等者的 commit 醒來

**Files:**
- Modify: `scripts/wait.js` — 加 `sessionsIn()`、`wakes()`，改 `watch()` 的 moved 分支，改檔頭 `--for` 段的說明
- Read: `scripts/commit.js` — `taskTrailers()`（第 344-348 行）寫 `Fankeel-Session: <id>`，是 trailer 的來源，不改
- Read: `tests/wait.test.js` — `seed`、`env` 的寫法照抄，不改
- Read: `tests/tmp.js` — `mkTmp(prefix)`，不改
- Test: `tests/wait-trailer.test.js`

**Interfaces:**
- Consumes: none（`registry`、`live`、`headOf` 都是 `scripts/wait.js` 已有的）
- Produces: `wait.js --for <id> --session <me>` 的行為：HEAD 變了且 `head..HEAD` 有一筆 `Fankeel-Session: <id>` 或沒有 trailer 的 commit → 印 `wait: <branch> moved <a8>..<b8> — rerun the suite`、exit 0；否則印 `wait: <branch> moved <a8>..<b8> with no commit from <task> (<id8>) — still waiting` 並繼續等。`waitingFor` 形狀不變。

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 新建 `tests/wait-trailer.test.js`：

In `tests/wait-trailer.test.js`, the whole file:

```js
'use strict';

// wait-2 (docs/90-agent/todo/wait-2.md): wait.js --for wakes on a branch move
// only when a commit in it was made by the session it waits on — its
// `Fankeel-Session` trailer (scripts/commit.js taskTrailers) — or carries no
// trailer at all. Its own commits, and a third session's, keep it waiting.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');

const mkTmp = require('./tmp.js');
const WAIT = path.join(__dirname, '..', 'scripts', 'wait.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const THEIRS = 'bbbbbbbb-0000-4000-8000-000000000002';
const OTHER = 'cccccccc-0000-4000-8000-000000000003';

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, sessionId) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = { task: 'first task', claims: [], stage: 'build', active: true, started: ago(2 * 3600e3), updated: ago(60e3) };
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
}

// An empty config directory: liveness cannot be read, so the neighbour counts
// as live (lib/live.js isLive) and only a branch move can end the wait.
const env = () => Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: mkTmp('fankeel-wait-cfg-') });
const entryOf = (root, id) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', id + '.json'), 'utf8'));

function repo() {
  const root = mkTmp('fankeel-wait-trailer-');
  const git = (args) => execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' });
  git(['init', '-q', '-b', 'main']);
  git(['commit', '-q', '--allow-empty', '-m', 'one']);
  seed(root, MINE);
  seed(root, THEIRS);
  // A second -m is its own paragraph, so the trailer is the message's last block.
  const commit = (msg, session) => git(['commit', '-q', '--allow-empty', '-m', msg].concat(session ? ['-m', 'Fankeel-Session: ' + session] : []));
  return { root, commit };
}

function start(root) {
  const child = spawn(process.execPath, [WAIT, '--root', root, '--session', MINE, '--for', THEIRS, '--poll', '200', '--max', '30'], { env: env() });
  const state = { child, out: '', code: undefined };
  child.stdout.on('data', (d) => { state.out += d; });
  state.done = new Promise((resolve) => child.on('exit', (code) => { state.code = code; resolve(code); }));
  return state;
}

async function until(pred, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (pred()) return true;
    await new Promise((r) => setTimeout(r, 100));
  }
  return pred();
}

// waitingFor is written after the starting head is read (scripts/wait.js waitFor),
// so once it is there a commit is a move the wait will see.
const started = (root) => until(() => Boolean(entryOf(root, MINE).waitingFor), 10000);

test('its own commit does not wake it; the waited-on session\'s commit does, exit 0 moved', async () => {
  const { root, commit } = repo();
  const w = start(root);
  try {
    assert.ok(await started(root), 'waitingFor never appeared: ' + w.out);
    commit('mine', MINE);
    assert.ok(await until(() => /with no commit from first task \(bbbbbbbb\) — still waiting/.test(w.out), 10000), w.out);
    assert.equal(w.code, undefined, 'woke on its own commit: ' + w.out);
    commit('theirs', THEIRS);
    const code = await w.done;
    assert.equal(code, 0, w.out);
    assert.match(w.out, /wait: main moved [0-9a-f]{8}\.\.[0-9a-f]{8} — rerun the suite/);
    assert.equal(entryOf(root, MINE).waitingFor, undefined);
  } finally {
    if (w.code === undefined) w.child.kill();
  }
});

test('a third session\'s commit does not wake it, a commit with no trailer does', async () => {
  const { root, commit } = repo();
  const w = start(root);
  try {
    assert.ok(await started(root), 'waitingFor never appeared: ' + w.out);
    commit('other', OTHER);
    assert.ok(await until(() => /still waiting/.test(w.out), 10000), w.out);
    assert.equal(w.code, undefined, 'woke on a third session\'s commit: ' + w.out);
    commit('plain');
    assert.equal(await w.done, 0, w.out);
    assert.match(w.out, /wait: main moved [0-9a-f]{8}\.\.[0-9a-f]{8} — rerun the suite/);
  } finally {
    if (w.code === undefined) w.child.kill();
  }
});

test('one move holding its own commit and the waited-on session\'s wakes it at once', async () => {
  const { root, commit } = repo();
  const w = start(root);
  try {
    assert.ok(await started(root), 'waitingFor never appeared: ' + w.out);
    commit('theirs', THEIRS);
    commit('mine', MINE);
    assert.equal(await w.done, 0, w.out);
    assert.doesNotMatch(w.out, /still waiting/);
    assert.match(w.out, /wait: main moved [0-9a-f]{8}\.\.[0-9a-f]{8} — rerun the suite/);
  } finally {
    if (w.code === undefined) w.child.kill();
  }
});
```

第三個測試的兩筆 commit 之間 wait.js 可能剛好輪詢到只含 `theirs` 的那一步，那也是醒；兩種時序都 exit 0 且不印 `still waiting`。

2. Run it and watch it fail:

```sh
node --test tests/wait-trailer.test.js
```

預期第一、二個測試失敗：自己的 commit 讓現在的 `watch()` 直接印 moved 並 exit 0，`still waiting` 那行等不到。

3. Write the minimal implementation. 在 `scripts/wait.js` 的 `headOf()` 之後加兩個函式：

In `scripts/wait.js`, after `function headOf(root, branch) { ... }`, add:

```js
// wait-2: the sessions each commit in from..to names in its `Fankeel-Session`
// trailer (scripts/commit.js taskTrailers), one array per commit, [] for a
// commit with none; null when git cannot list the range.
function sessionsIn(root, from, to) {
    const r = spawnSync('git', ['-C', root, 'log', '--format=%(trailers:key=Fankeel-Session,valueonly,separator=%x2C)%x1e', from + '..' + to],
        { encoding: 'utf8', windowsHide: true });
    if (r.status !== 0) return null;
    return r.stdout.split('\x1e').slice(0, -1).map((rec) => rec.split(/[,\n]/).map((s) => s.trim()).filter(Boolean));
}

// A move wakes the wait when one of its commits is the waited-on session's, or
// carries no trailer (made outside commit.js, so nobody can say whose it is).
// Commits only by this session, or by a third one, are not the neighbour
// moving. No commits to read (a reset backwards) or no git answer wakes it, as
// a move always did before.
function wakes(commits, theirs) {
    if (!commits || !commits.length) return true;
    return commits.some((names) => !names.length || names.includes(theirs));
}
```

在 `scripts/wait.js` 的 `watch()` 裡，把原本的 moved 分支：

In `scripts/wait.js`, inside `watch()`, replace:

```js
        const moved = head ? headOf(root, opts.branch) : null;
        if (moved && moved !== head) {
            say('wait: ' + opts.branch + ' moved ' + head.slice(0, 8) + '..' + moved.slice(0, 8) + ' — rerun the suite');
            return 0;
        }
```

換成：

In `scripts/wait.js`, inside `watch()`, the replacement:

```js
        const moved = head ? headOf(root, opts.branch) : null;
        if (moved && moved !== head) {
            const span = head.slice(0, 8) + '..' + moved.slice(0, 8);
            if (wakes(sessionsIn(root, head, moved), theirs)) {
                say('wait: ' + opts.branch + ' moved ' + span + ' — rerun the suite');
                return 0;
            }
            say('wait: ' + opts.branch + ' moved ' + span + ' with no commit from ' + name + ' — still waiting');
            head = moved;
        }
```

`head` 是 `watch(root, opts, theirs, head)` 的參數，直接重新指定即可；`name` 是同一圈迴圈上面已算好的 `taskOf(data) + ' (' + id8 + ')'`。

再改檔頭說明，讓它講新的規則：

In `scripts/wait.js`, in the header comment, replace:

```js
// waits on the session a red test belongs to. Exit 0 when its entry stands
// down (`down`), its process is gone (`gone`), or --branch's head moves
// (`moved`) — a neighbour's fix reaches main only as a commit, so a moved
// head is the moment to rerun the suite; 3 still waiting at --max; 4 when
```

換成：

In `scripts/wait.js`, the header comment becomes:

```js
// waits on the session a red test belongs to. Exit 0 when its entry stands
// down (`down`), its process is gone (`gone`), or --branch's head moves
// (`moved`) — a neighbour's fix reaches main only as a commit, so a moved
// head is the moment to rerun the suite. A move counts only when one of its
// commits carries the neighbour's `Fankeel-Session` trailer or none at all
// (wait-2); a move made only of this session's commits, or a third's, prints
// `still waiting` and the wait goes on from the new head; 3 still waiting at --max; 4 when
```

4. Run it and watch it pass, together with the existing wait tests:

```sh
node --test tests/wait-trailer.test.js tests/wait.test.js
```

預期全部通過；`tests/wait.test.js:118` 那個沒有 trailer 的 commit 仍然醒。

5. Commit:

```sh
git add scripts/wait.js tests/wait-trailer.test.js
```

訊息 `fix(wait): wake only on the waited-on session's commit (wait-2)`，由 `scripts/commit.js` 送出，它會補上 `Fankeel-Session` trailer。

## Coverage

| promise | task |
|---|---|
| HEAD 變了：讀 `head..moved` 每筆 commit 的 `Fankeel-Session` trailer。有一筆是被等的 session（或沒有 trailer）→ moved，exit 0；全是 `--session` 自己的 → `head = moved`，繼續等。 | Task 1 |
| C：待辦 wait-2 的完成條件（自己的 commit 不醒、被等的 commit 醒）。 | Task 1 |
