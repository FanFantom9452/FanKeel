---
status: design-intent
last_verified: 2026-11-10
---

# 等鄰居的 session 自己等、自己醒 Implementation Plan

**Goal:** session 撞到鄰居佔用的檔時，不必等人敲下一句，鄰居一放手它就被叫醒接著做；land 的全套 suite 排隊時不在前景乾等超過工具上限。
**Architecture:** 新增 `scripts/wait.js`，每 `--poll` 毫秒用 `lib/guard.js` 的 `blockers()` 重判一次，空了印一行退出 0，到 `--max` 印 `still held` 退出 3；主控在背景跑它，退出就是 task-notification。`lib/guard.js` 的撞檔原文改成印這條命令。land 的全套 suite 改成背景跑加前景 `--wait`，和 build 收尾同一寫法。
**Tech Stack:** Node 內建模組（`node:util` parseArgs、`node:child_process`）、`node --test`；不加依賴。
**Spec:** [../records/task-20261109T211811/design.md](../records/task-20261109T211811/design.md)

## Global Constraints

- `scripts/` 與 `lib/` 縮排 4 個空白、開頭 `'use strict';`；`tests/` 縮排 2 個空白（`tests/guard.test.js:1-30` 的寫法）。
- 不加任何 npm 依賴；只用 Node 內建模組。
- 測試的暫存目錄一律經 `tests/tmp.js`（`mkTmp(prefix)`），不自己建在 `%TEMP%`。
- 測試指令是 `package.json:11` 的 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；實作者只跑自己的測試檔。
- `tests/skill-size.test.js:21`：`'fankeel-land': 26200`，`skills/fankeel-land/SKILL.md` 目前 26199 bytes；cap 是 ratchet，提高時要寫明理由與日期，值取 100 的倍數。
- commit 訊息第一行符合 profile `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- `lib/guard.js` 的 `reasonFor` 只回傳文字，不讀檔、不做 I/O（`lib/guard.js:157-185`）。

## Risks

- `blockers()` 在 liveness 讀不到時把所有 active claim 都算活（`lib/live.js:149-158`、`lib/guard.js:126-127`）— Task 1 — 測試用空的 `CLAUDE_CONFIG_DIR`，所以鄰居一律算活，「放手」只靠 `active: false` 觸發；測試先確認這點。
- land SKILL 已在 byte cap 邊上 — Task 3 — 先量 `wc -c`，改完同一個 commit 提高 cap。
- `tests/guard.test.js:279-287` 斷言原文含 `move off the file`、`task.js clear`、`guard off` — Task 2 — 新原文保留這三段。

## Task 1: 等待器 `scripts/wait.js`

**Files:**
- Modify: `scripts/wait.js` — 新檔
- Read: `lib/registry.js` — `readSession`、`readActive`、`resolveRoot`、`rootFor`，不改
- Read: `lib/live.js` — `readLive`、`liveConfigDir`，不改
- Read: `tests/tmp.js` — `mkTmp`
- Test: `tests/wait.test.js`

**Interfaces:**
- Consumes: `blockers(mine, others, rel, liveState) → Array<{sessionId, data}>`（lib/guard.js:128）
- Produces: 命令 `node scripts/wait.js --path <rel> --session <id> [--root <dir>] [--max <seconds>] [--poll <ms>]`；印 `wait: <rel> is free — <task> is <down|gone|released>` exit 0；`wait: <rel> still held by <task> @ <stage> after <n> s — run the same command again; if that session is gone: node <task.js> clear <id> --force --session <me>` exit 3；用法錯 exit 2；自己沒有 entry exit 1。Task 2 印的就是這條命令。`blockers` 的簽名已寫在 Consumes，Task 2 同時在改 lib/guard.js，所以本任務不開它。

**Dispatch:** implementer, sonnet — 計畫附完整程式碼，照抄加跑測試。

1. Write the failing test, in `tests/wait.test.js`:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const mkTmp = require('./tmp.js');
const WAIT = path.join(__dirname, '..', 'scripts', 'wait.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const THEIRS = 'bbbbbbbb-0000-4000-8000-000000000002';

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, sessionId, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({
    task: 'first task',
    claims: [],
    stage: 'build',
    active: true,
    started: ago(2 * 3600e3),
    updated: ago(60e3),
  }, over);
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
}

// An empty config directory: liveness cannot be measured from it, so every
// active claim counts as live (lib/live.js isLive) and only `active: false`
// lets go — which is what these tests drive.
const env = () => Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: mkTmp('fankeel-wait-cfg-') });
const args = (root, extra) => [WAIT, '--root', root, '--session', MINE, '--path', 'web/a.js', '--poll', '200'].concat(extra);

test('a live neighbour holding the file is still held at --max, exit 3, with the clear command', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, { claims: ['web/a.js'] });
  const r = spawnSync(process.execPath, args(root, ['--max', '1']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: web\/a\.js still held by first task @ build after \d+ s/);
  assert.match(r.stdout, new RegExp('task\\.js clear ' + THEIRS + ' --force --session ' + MINE));
});

test('the wait ends, exit 0, once the holder stands down mid-wait', async () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, { claims: ['web/a.js'] });
  const child = spawn(process.execPath, args(root, ['--max', '20']), { env: env() });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  setTimeout(() => seed(root, THEIRS, { claims: ['web/a.js'], active: false }), 600);
  const code = await new Promise((resolve) => child.on('exit', resolve));
  assert.equal(code, 0, out);
  assert.match(out, /wait: web\/a\.js is free — first task is down/);
});

test('a file nobody holds is free at once', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, { claims: ['web/b.js'] });
  const r = spawnSync(process.execPath, args(root, ['--max', '5']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: web\/a\.js is free/);
});

test('no --path is a usage error, exit 2', () => {
  const r = spawnSync(process.execPath, [WAIT, '--session', MINE], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage: wait\.js --path <rel> --session <id>/);
});
```

2. Run it and watch it fail:

```
node --test --require ./tests/subprocess-timeout.js tests/wait.test.js
```

3. Write the implementation, in `scripts/wait.js`:

```js
#!/usr/bin/env node
'use strict';

// Waits for a neighbour to let go of one file, and prints one line when it
// has. guard's refusal (lib/guard.js reasonFor) prints this command: a
// controller runs it with Bash run_in_background and ends its turn, so the
// exit is the task-notification that wakes it — before this, a session told to
// "wait for that task" ended its turn and nothing ever woke it
// (docs/90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md). A stage
// agent runs it in the foreground; --max stays under the 10-minute cap on a
// foreground Bash call, and `still held` says to run it again.
//
// What blocks is decided by the same `blockers()` the guard uses, re-read
// every --poll ms: the holder's entry going inactive, its process going away,
// or its claim no longer covering the path each ends the wait. Writes nothing.

const path = require('node:path');
const util = require('node:util');
const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const { blockers } = require('../lib/guard.js');

const TASK_SCRIPT = path.join(__dirname, 'task.js').replace(/\\/g, '/');
const USAGE = 'wait.js: usage: wait.js --path <rel> --session <id> [--root <dir>] [--max <seconds>] [--poll <ms>]';

function parse(argv) {
    let values;
    try {
        ({ values } = util.parseArgs({
            args: argv,
            strict: true,
            options: { path: { type: 'string' }, session: { type: 'string' }, root: { type: 'string' }, max: { type: 'string' }, poll: { type: 'string' } },
        }));
    } catch {
        return null;
    }
    const max = values.max === undefined ? 540 : Number(values.max);
    const poll = values.poll === undefined ? 3000 : Number(values.poll);
    if (!values.path || !values.session || !(max > 0) || !(poll > 0)) return null;
    return { rel: values.path.replace(/\\/g, '/'), session: values.session, root: values.root, max, poll };
}

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const taskOf = (data) => (data && typeof data.task === 'string' && data.task.trim()) || 'untitled';

function holdersNow(root, opts) {
    const mine = registry.readSession(root, opts.session);
    if (!mine) return null;
    const others = registry.readActive(root).filter((e) => e.sessionId !== opts.session);
    return blockers(mine, others, opts.rel, live.readLive(live.liveConfigDir(), opts.session));
}

// Why the last holder stopped blocking: its entry stood down, or it is still
// active and its process is gone, or it is live and its claim moved off.
function howLetGo(root, holder, mySession) {
    const now = registry.readSession(root, holder.sessionId);
    if (!now || now.active !== true) return 'down';
    const liveState = live.readLive(live.liveConfigDir(), mySession);
    return live.isLive(liveState, holder.sessionId, now.configDir) ? 'released' : 'gone';
}

function main(argv) {
    const opts = parse(argv);
    if (!opts) {
        process.stderr.write(USAGE + '\n');
        return 2;
    }
    const root = opts.root ? registry.resolveRoot(opts.root) : registry.rootFor({ cwd: process.cwd() });
    const start = Date.now();
    let last = [];
    for (;;) {
        const held = holdersNow(root, opts);
        if (held === null) {
            process.stdout.write('wait: no session ' + opts.session + ' under ' + root + '\n');
            return 1;
        }
        if (!held.length) {
            const why = last.map((h) => taskOf(h.data) + ' is ' + howLetGo(root, h, opts.session)).join(', ');
            process.stdout.write('wait: ' + opts.rel + ' is free' + (why ? ' — ' + why : '') + '\n');
            return 0;
        }
        last = held;
        const spent = Date.now() - start;
        if (spent >= opts.max * 1000) {
            const h = held[0];
            const stage = (h.data && typeof h.data.stage === 'string' && h.data.stage.trim()) || '?';
            process.stdout.write('wait: ' + opts.rel + ' still held by ' + taskOf(h.data) + ' @ ' + stage
                + ' after ' + Math.round(spent / 1000) + ' s — run the same command again; if that session is gone: node '
                + TASK_SCRIPT + ' clear ' + h.sessionId + ' --force --session ' + opts.session + '\n');
            return 3;
        }
        sleep(Math.min(opts.poll, opts.max * 1000 - spent));
    }
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { parse, main };
```

4. Run it and watch it pass:

```
node --test --require ./tests/subprocess-timeout.js tests/wait.test.js
```

5. Commit: `feat(wait): wait.js waits for a neighbour to let go of a file`

## Task 2: guard 撞檔原文印出等待命令

**Files:**
- Modify: `lib/guard.js:157-185` — `reasonFor` 的等待段落，與檔頭的 `WAIT_SCRIPT` 常數（`TASK_SCRIPT` 那行之下，`lib/guard.js:33`）
- Test: `tests/guard.test.js`

**Interfaces:**
- Consumes: Task 1 的命令字串 `node <scripts/wait.js> --path <rel> --session <id>`（只印字串，不 require wait.js）
- Produces: none

**Dispatch:** implementer, sonnet — 計畫附完整程式碼，照抄加跑測試。

1. Write the failing test, appended to `tests/guard.test.js` after the test named `the refusal prints the clear command whole, and says why --force is part of it`:

```js
// The old line said "Wait for that task" and nothing else: the session ended
// its turn and no one woke it (docs/90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md).
// The refusal now prints the command that waits and exits when the file is free.
test('the refusal prints the wait command for the file it refused, to run in the background', () => {
  const text = guard.reasonFor('web/a.js', [{ sessionId: THEIRS, data: { task: 't', stage: 'build' } }], MINE);
  assert.match(text, new RegExp('node .*wait\\.js --path web/a\\.js --session ' + MINE));
  assert.match(text, /run_in_background/);
  assert.match(text, /`still held`/);
  assert.doesNotMatch(text, /Wait for that task/);
  assert.match(text, /move off the file/);
});
```

2. Run it and watch it fail:

```
node --test --require ./tests/subprocess-timeout.js tests/guard.test.js
```

3. In `lib/guard.js`, under `const TASK_SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');`, add:

```js
const WAIT_SCRIPT = path.join(__dirname, '..', 'scripts', 'wait.js');
```

4. In `lib/guard.js`, in `reasonFor`, replace these four lines:

```js
    lines.push('');
    lines.push('Wait for that task, or ask that session to move off the file. The command');
    lines.push('under it puts the claim down without taking the task over, for the case');
    lines.push('where you can see the terminal is gone and the registry cannot.');
```

with, in `lib/guard.js`:

```js
    lines.push('');
    lines.push('To wait for it without a person: run the line below with Bash');
    lines.push('run_in_background and end your turn. It exits once the file is free, and');
    lines.push('that exit wakes you. A stage agent runs it in the foreground instead, and');
    lines.push('runs it again when it prints `still held`.');
    lines.push('  node ' + WAIT_SCRIPT + ' --path ' + rel + ' --session ' + sessionId);
    lines.push('');
    lines.push('Or ask that session to move off the file. The clear command under each');
    lines.push('task puts the claim down without taking the task over, for the case');
    lines.push('where you can see the terminal is gone and the registry cannot.');
```

5. Run it and watch it pass:

```
node --test --require ./tests/subprocess-timeout.js tests/guard.test.js
```

6. Commit: `feat(guard): the collision refusal prints the wait.js command`

## Task 3: land 的全套 suite 改成背景跑加前景 `--wait`

**Files:**
- Modify: `skills/fankeel-land/SKILL.md:59-65` — 全套 suite 那段
- Modify: `tests/skill-size.test.js:21` — `fankeel-land` 的 cap
- Read: `skills/fankeel-build/SKILL.md:533-541` — build 收尾的同一寫法，不改

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 兩處文字替換加一個 cap，照抄。

1. Record the bytes before the change:

```
wc -c skills/fankeel-land/SKILL.md
```

2. In `skills/fankeel-land/SKILL.md`, replace:

````md
why, and the full run is what answers it:

```
````

with, in `skills/fankeel-land/SKILL.md`:

````md
why, and the full run is what answers it, with `run_in_background`, because
behind another session's suite the queue outlasts a foreground call:

```
````

3. In `skills/fankeel-land/SKILL.md`, directly under the fence holding `node <plugin>/scripts/suite.js --session <id>` (the one after step 2's text), insert this paragraph before `A record verify made with`:

```md
Then block in the foreground on
`node <plugin>/scripts/suite.js --session <id> --wait <sha>`, as build's close
does; on `still running` run it again.

```

4. Measure again (`wc -c skills/fankeel-land/SKILL.md`). In `tests/skill-size.test.js`, change the `fankeel-land` line to the measured size rounded up to the next multiple of 100, with the reason:

```js
    'fankeel-land': 26500, // raised by the background full suite (neighbour-wait, 2026-11-10)
```

   If the measured size is over 26500, use the next multiple of 100 above it instead of 26500.

5. Run it and watch it pass:

```
node --test --require ./tests/subprocess-timeout.js tests/skill-size.test.js
```

6. Commit: `feat(land): run the full suite in the background and block on --wait`

## Coverage

| promise | task |
|---|---|
| 每 3 秒讀一次：自己的 entry（`registry.readSession`）、其他 active 條目（`registry.readActive` 去掉自己）、`live.readLive`，呼叫 `lib/guard.js` 的 `blockers(mine, others, rel, liveState)`。 | Task 1 |
| 結果為空：印 `wait: <rel> is free — <holder task> is <down\|ended\|gone>`，exit 0。 | Task 1 — `ended` 改為 `released`：leave.js 不改 active（hooks/leave.js:7-10），ended 的 session 以 pid 消失顯示為 `gone`；claim 移開的情況叫 `released` |
| 到 `--max`（預設 540 秒，低於前景 Bash 的 10 分鐘上限）還被佔：印 `wait: <rel> still held by <task> @ <stage> after <n> s — run the same command again; if that session is gone: node task.js clear <id> --force --session <me>`，exit 3。 | Task 1 |
| 不寫任何檔，不碰 registry。 | Task 1 |
| `lib/guard.js` `reasonFor` 的「Wait for that task, or ask that session to move off the file」改成：主控在背景跑 `node <wait.js> --path <rel> --session <me>`（`run_in_background`）然後結束回合，它退出時就會叫醒你；站 agent 在前景跑，印 `still held` 就再跑一次。 | Task 2 |
| `clear --force` 那行與 `guard off` 那行保留。 | Task 2 |
| `skills/fankeel-land/SKILL.md` 第 63 行附近：`suite.js --session <id>` 改成 `run_in_background`，接著在前景跑 `suite.js --session <id> --wait <sha>`，印 `still running` 就再跑一次，寫法和 build 收尾那段（build SKILL.md:537-541）一樣。 | Task 3 |
| land 時在 scripts 區加一列 wait.js（`.fankeel/map.md`） | struck — land 站本來就重寫 map（fankeel-land 的 Done when：the map is rewritten），不另開任務 |
