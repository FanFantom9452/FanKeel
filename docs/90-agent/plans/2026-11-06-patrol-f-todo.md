---
status: design-intent
last_verified: 2026-11-06
---

# 巡查 F 組：todo／task／land 結案路徑 Implementation Plan

**Goal:** 已結案的 TODO 條目可補完成紀錄、task.js 可拿掉 `--todo`、`route` 接受後置 `--session`、結案指令只在 `record.js write` 印出 `filed:` 之後才出現；另把五條沒到期的 Blocked 重蓋今天的日期。
**Architecture:** 四條程式修改各落在自己的檔：`lib/todo.js` 的 `close`、`scripts/task.js` 新的 `todo --drop`、`lib/argv.js` 的 `splitAroundVerb`、`scripts/record.js` 的 `closeLines()` 在 `write` 印出 `filed:` 之後印結案指令（land-12 之後 `task.js` 進站不再印）。Blocked 重蓋只改五個條目檔的 `stamp:` 一行，一次 commit。
**Tech Stack:** Node >=22.13（`package.json` engines）、`node:test`、無新增相依套件。
**Spec:** [../records/task-20261106T132155/survey.md](../records/task-20261106T132155/survey.md)

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`，慣例寫在 `CONTRIBUTING.md`：`lib/*.js` 是純函式、被直接測試，「Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction」；`scripts/*.js` 是 `lib/` 的薄包裝。
- 「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」新檔（`lib/todoclose.js`、各測試檔）要先 `git add`。
- 版號只用 `scripts/version.js` 動，不手改；bug fix 升 patch、feature／UI 升 minor、major 不動；純文件變更只跑 `node scripts/version.js` 檢查與 `node scripts/todo-check.js`。
- TODO 條目是 `docs/90-agent/todo/<id>.md`，由 `scripts/todo.js` 寫；沒有 `TODO.md`（`todo-check` 拒絕）。條目 frontmatter 的 `stamp: YYYY-MM-DD` 就是 Blocked／Watch 的蓋章日（`lib/todo.js` 的 `dueOf` 讀它：`on: MM-DD` 到那天到期，其他 `after:`／`upstream:` 在 stamp 之後 `REREAD_DAYS` 天到期）。
- 判官已判、不重判：`docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md` 的比較表（todo-7、task-2、task-3、land-12 各一列）。land-12 的印出位置是使用者 2026-11-06 選定：結案指令改由 `record.js` 在印出 `filed:` 之後才印，`task.js` 進站不再印。
- 計畫工具上限：`READ_CAP` 1500 行、`FILE_CAP` 3 個 `Modify:`（`lib/plantasks.js:387-388`）。`scripts/task.js` 有 1966 行，所以每個 task 只以 `path:a-b` 範圍改它。
- 實作者只跑自己的測試檔（`node --test tests/<檔>`），不跑整套；整套由 parent 在 land 前跑 `node scripts/suite.js --fast`。
- 縮排跟著所在檔：`lib/*.js`、`scripts/*.js` 四空格；`tests/todo-files.test.js`、`tests/task-todo.test.js`、`tests/argv.test.js` 兩空格；`tests/record.test.js` 四空格。
- 既有測試鎖住的契約：`tests/argv.test.js:121`「a word in the text spelled exactly like a known flag is kept」——`note --root=x …` 的 `--root=x` 是 note 的文字，不是旗標。

## Risks

- `scripts/record.js` 同時是 E 組（`record.js show`）的檔 — Task 4 — 只在 `write()` 尾端（約 186-200 行）、檔頭 require 與新函式 `closeLines` 加幾行，不碰 `show`；build 依 `ledger.js ready` 把這兩組在 record.js 上排成先後，Task 4 動手前先 `git log -3 -- scripts/record.js` 看 E 組是否已改過該檔。
- `lib/argv.js` 是 task-3 判官指名要改的檔，不在索引任何一組的 files 欄；`scripts/ledger.js` 也呼叫 `splitAroundVerb`（`scripts/ledger.js:671`），預設改為前置旗標剝除會連它一起變 — Task 3 — ledger 的位置參數第一個字是序號或空，不會是 `--plan`／`--root`，先跑 `tests/argv.test.js` 與全部 `tests/ledger*.test.js` 確認不變。
- 判官說「一處修好 18 個 verb」，但 `note`、`next`、`task`、`take` 的位置參數是使用者的話，`tests/argv.test.js:121` 要求 `--root=x` 開頭的 note 仍是文字 — Task 3 — 這四個 verb 排除在前置剝除之外，其餘才吃後置 `--session`；計畫照這個縮減做，不是漏判。
- `scripts/task.js` 被 Task 2（加 `todo` 命令）與 Task 4（拿掉 `todoLines`）各改一段，行範圍互不重疊 — 兩個 task 在 build 時依檔案衝突排成先後；Task 4 動手前重讀 825-872 行，Task 2 加的 `cmdTodo` 在 1795 行附近，不會移動它。
- 這次巡查在 land 之前就用 `todo.js done` 關條目，會留下「沒有完成紀錄」的已結案條目 — Task 1 的 `--record` 補寫正是修這個 — Task 1 之後的每個 task 結案時，若 `record.js write` 已印出 `filed:`，結案指令帶 `--record`；之前已關的由 land 用 Task 1 補。
- `todo.js done` 需要 `--sha`，build 當下 commit 還沒有 — 各 task 最後一步 — 先 commit 該 task，再用那個 commit 的 sha 結案（`git rev-parse --short HEAD`）。

## Task 1: todo-7 已結案條目可補完成紀錄

**Files:**
- Modify: `lib/todo.js:524-545` — `close()` 對已結案條目：帶 `--record` 且尚無完成紀錄就補寫，已有則拒絕
- Read: `lib/plain.js` — `DONE_HEADING` 的定義
- Read: `scripts/todo.js` — `done` 子命令已經把 `--record`、`--commits` 傳給 `todo.close`，不用改
- Test: `tests/todo-close-late.test.js`

**Interfaces:**
- Consumes: `recordOf(body) → string`（同檔 `lib/todo.js`）、`DONE_HEADING`（`lib/plain.js`）
- Produces: `close(root, id, { sha, record, commits, ... })` 對 `state: done` 的條目：無 `record` 仍丟 `<id> is already done`；有 `record` 且 body 無 `## 完成紀錄` 就附加該段並保留原本的 `done:` 欄；已有則丟 `<id> is already done and already has a 完成紀錄`

**Dispatch:** implementer, sonnet — 計畫帶完整程式碼，轉抄加測試。

1. 先寫失敗的測試。Create `tests/todo-close-late.test.js`：

```js
'use strict';

// todo-7: an entry closed too early can take its 完成紀錄 later, once.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const lib = require('../lib/todo.js');
const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

function project() {
  const dir = tmp('fankeel-todoclose-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}

function entry(dir) {
  return lib.add(dir, { label: 'x', title: 'late thing', description: 'late thing', state: 'ready', link: 'docs/a.md' });
}

test('a closed entry takes a record once, and keeps the done: it was closed with', () => {
  const dir = project();
  const made = entry(dir);
  lib.close(dir, made.id, { sha: 'abcdef1', at: '2026-11-01' });
  lib.close(dir, made.id, { sha: '1234abc', at: '2026-11-06', record: '補上紀錄。', commits: ['abcdef1'] });
  const text = fs.readFileSync(path.join(dir, made.file), 'utf8');
  assert.match(text, /\n## 完成紀錄\n\n補上紀錄。\n\n- commit abcdef1\n$/);
  assert.match(text, /sha: abcdef1/, 'the first close stays the closing commit');
  assert.doesNotMatch(text, /1234abc\n|sha: 1234abc/);
});

test('a closed entry that already has a record refuses a second one', () => {
  const dir = project();
  const made = entry(dir);
  lib.close(dir, made.id, { sha: 'abcdef1', record: '第一份。' });
  const before = fs.readFileSync(path.join(dir, made.file), 'utf8');
  assert.throws(() => lib.close(dir, made.id, { sha: 'abcdef1', record: '第二份。' }), /already has a 完成紀錄/);
  assert.equal(fs.readFileSync(path.join(dir, made.file), 'utf8'), before);
});

test('a closed entry without --record is still already done', () => {
  const dir = project();
  const made = entry(dir);
  lib.close(dir, made.id, { sha: 'abcdef1' });
  assert.throws(() => lib.close(dir, made.id, { sha: 'abcdef1' }), /is already done$/);
});

test('todo.js done --record on a closed entry reports closed and writes the section', () => {
  const dir = project();
  const made = entry(dir);
  lib.close(dir, made.id, { sha: 'abcdef1' });
  const out = main(['done', made.id, '--sha', 'abcdef1', '--record', '補上。', '--root', dir]);
  assert.equal(out.ok, true, out.text);
  assert.match(fs.readFileSync(path.join(dir, made.file), 'utf8'), /## 完成紀錄/);
});
```

2. Run `node --test tests/todo-close-late.test.js` and watch the first, second and fourth tests fail with `is already done`.
3. In `lib/todo.js`, replace the body of `close()` from `const e = parse(text);` through the record block (the lines now reading `if (e.state === 'done') throw …` to the `if (typeof o.record …) { … }` closing brace) with:

```js
    const e = parse(text);
    const o = opts || {};
    const hasRecord = typeof o.record === 'string' && o.record.trim() !== '';
    const wasDone = e.state === 'done';
    if (wasDone) {
        if (!hasRecord) throw new Error(id + ' is already done');
        if (recordOf(e.body)) throw new Error(id + ' is already done and already has a 完成紀錄');
    }
    if (!SHA.test(String(o.sha || ''))) throw new Error('--sha <commit> is required: the durable link to the work');
    const disposition = o.disposition || 'done';
    if (!DISPOSITIONS.includes(disposition)) throw new Error('disposition is one of ' + DISPOSITIONS.join(', '));
    if (!wasDone) {
        e.state = 'done';
        e.done = { at: o.at || isoDay(Date.now()), sha: o.sha, disposition, session: o.session || '' };
    }
    if (hasRecord) {
        const commits = (Array.isArray(o.commits) && o.commits.length ? o.commits : [o.sha]);
        for (const s of commits) if (!SHA.test(String(s))) throw new Error('--commits entry is not a commit sha: ' + s);
        e.body = (e.body ? e.body + '\n\n' : '') + DONE_HEADING + '\n\n' + o.record.trim() + '\n\n' + commits.map((s) => '- commit ' + s).join('\n');
    }
    fs.writeFileSync(full, serialize(e));
    return { id, file };
```

   Keep the `}` that closes `close()` and the lines around it unchanged.
4. Run `node --test tests/todo-close-late.test.js tests/todo-files.test.js` and watch both pass.
5. `git add tests/todo-close-late.test.js`, commit `fix: todo.js done adds a record to an entry closed without one`.
6. Close the entry with the sha of that commit:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done todo-7 --sha <commit-sha> --session <session-id> --root F:/ymlab/fankeel
```

## Task 2: task-2 `task.js todo --drop <id>`

**Files:**
- Modify: `scripts/task.js:193-203` — `STRING_FLAGS` 加 `drop`
- Modify: `scripts/task.js:1795-1800` — 在 `cmdPreanswer` 前加 `cmdTodo`
- Modify: `scripts/task.js:1874-1925` — `COMMANDS` 加 `todo`、`USAGE` 加一行
- Read: `lib/registry.js` — `update(projectRoot, sessionId, change)`、`todosOf(data)`
- Test: `tests/task-todo-drop.test.js`

**Interfaces:**
- Consumes: `registry.update`、`registry.todosOf`（`lib/registry.js`）、`requireSession(opts)`、`fail(message)`（同檔 `scripts/task.js`）
- Produces: `task.js todo --drop <id> --session <id>` 把 `<id>` 從這個任務的 `todo` 清單拿掉，印 `fankeel — todo: dropped <id>` 加剩下的 id；id 不在清單時印原因並 exit 1

**Dispatch:** implementer, sonnet — 計畫帶完整程式碼，轉抄加測試。

1. 先寫失敗的測試。Create `tests/task-todo-drop.test.js`：

```js
'use strict';

// task-2: a patrol entry the survey gate split into its own task is taken off
// this task, so stage land has nothing to close for it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-6666-4666-8666-666666666666';

function task(dir, args) {
  const cfg = path.join(dir, 'cfg');
  return execFileSync(process.execPath, [SCRIPT, ...args, '--session', A, '--root', dir, '--claude-dir', cfg],
    { encoding: 'utf8', cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

function root() {
  const dir = tmp('fankeel-taskdrop-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  return dir;
}

test('todo --drop takes one id off the task and keeps the others', () => {
  const dir = root();
  task(dir, ['start', '--task', 'patrol', '--route', 'build,land', '--todo', 'a-1', '--todo', 'a-2']);
  const out = task(dir, ['todo', '--drop', 'a-1']);
  assert.match(out, /dropped a-1/);
  assert.deepEqual(registry.todosOf(registry.readSession(dir, A)), ['a-2']);
});

test('dropping the last id leaves no todo key', () => {
  const dir = root();
  task(dir, ['start', '--task', 'patrol', '--route', 'build,land', '--todo', 'a-1']);
  task(dir, ['todo', '--drop', 'a-1']);
  assert.equal(registry.readSession(dir, A).todo, undefined);
});

test('an id the task does not hold is refused, and nothing changes', () => {
  const dir = root();
  task(dir, ['start', '--task', 'patrol', '--route', 'build,land', '--todo', 'a-1']);
  assert.throws(() => task(dir, ['todo', '--drop', 'zz-9']), (e) => e.status === 1 && /does not close zz-9/.test(String(e.stdout)));
  assert.deepEqual(registry.todosOf(registry.readSession(dir, A)), ['a-1']);
});

test('todo with no --drop says what it needs', () => {
  const dir = root();
  task(dir, ['start', '--task', 'patrol', '--route', 'build,land']);
  assert.throws(() => task(dir, ['todo']), (e) => e.status === 1 && /--drop/.test(String(e.stdout)));
});
```

2. Run `node --test tests/task-todo-drop.test.js` and watch it fail (`todo` is not a command).
3. In `scripts/task.js`, in `STRING_FLAGS`, after `todo: 'todo',` add:

```js
    drop: 'drop',
```

4. In `scripts/task.js`, directly above `function cmdPreanswer(root, opts) {`, add:

```js
// task-2: the survey gate can split a patrol entry into a task of its own; this
// task then no longer closes it, and `record.js write` stops listing its
// `todo.js done` line. An explicit command, because nothing records the split.
function cmdTodo(root, opts) {
    const id = requireSession(opts);
    if (!opts.drop) fail('todo needs --drop <entry id>: the entry this task no longer closes.');
    const drop = String(opts.drop).trim();
    let held = false;
    const wrote = registry.update(root, id, (d) => {
        if (d.active !== true) return false;
        const list = registry.todosOf(d);
        if (!list.includes(drop)) return false;
        held = true;
        const rest = list.filter((t) => t !== drop);
        if (rest.length) d.todo = rest;
        else delete d.todo;
        return true;
    });
    if (!wrote) fail('Could not write the entry.');
    if (!held) fail('This task does not close ' + drop + '.');
    const left = registry.todosOf(registry.readSession(root, id));
    return 'fankeel — todo: dropped ' + drop + (left.length ? NL + '  still closes: ' + left.join(', ') : '');
}

```

5. In `scripts/task.js`, in `COMMANDS`, after `intends: cmdIntends,` add:

```js
    todo: cmdTodo,
```

6. In the `USAGE` array of `scripts/task.js`, after the two `intends` lines (`'  intends <plan-or-design> …'` and its `'                                    warn/note per live neighbour already in them',`), add:

```js
    '  todo --drop <entry-id>            this task no longer closes that TODO entry',
```

7. Run `node --test tests/task-todo-drop.test.js tests/task-todo.test.js` and watch both pass.
8. `git add tests/task-todo-drop.test.js`, commit `feat: task.js todo --drop takes a split-off entry off the task`.
9. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done task-2 --sha <commit-sha> --session <session-id> --root F:/ymlab/fankeel
```

## Task 3: task-3 `route` 接受後置 `--session`

**Files:**
- Modify: `lib/argv.js:60-155` — `splitAroundVerb` 多一個選用的第四參數 `proseVerbs`，前置旗標剝除
- Test: `tests/argv-leading-flags.test.js`

**Interfaces:**
- Consumes: `splitAroundVerb(argv, stringFlags, verbs)`（`lib/argv.js`，既有）
- Produces: `splitAroundVerb(argv, stringFlags, verbs, proseVerbs = PROSE_VERBS)`，`PROSE_VERBS` 是檔內常數 `new Set(['note', 'next', 'task', 'take'])`（不匯出）；動詞不在其中時，緊接動詞之後的「已知字串旗標＋值」（或 `--flag=value`）移進 head，其後才是文字

**Dispatch:** implementer, sonnet — 演算法和程式碼都在計畫裡，轉抄加測試。

1. 先寫失敗的測試。Create `tests/argv-leading-flags.test.js`：

```js
'use strict';

// task-3: `route --session S "a,b"` read the flag as the route; every verb whose
// words are not prose now takes known flags straight after it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { splitAroundVerb } = require('../lib/argv.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const FLAGS = { session: 'session', root: 'root', task: 'task' };
const VERBS = new Set(['route', 'note', 'next', 'task', 'take', 'stage']);

test('a known flag pair straight after the verb moves into the head', () => {
  assert.deepEqual(splitAroundVerb(['route', '--session', 'S', 'a,b'], FLAGS, VERBS), {
    head: ['--session', 'S'],
    verb: 'route',
    text: ['a,b'],
  });
});

test('--flag=value straight after the verb moves too, and trailing flags still peel', () => {
  assert.deepEqual(splitAroundVerb(['route', '--session=S', 'a,b', '--root', 'w'], FLAGS, VERBS), {
    head: ['--root', 'w', '--session=S'],
    verb: 'route',
    text: ['a,b'],
  });
});

test('note, next, task and take keep a flag-shaped first word as their text', () => {
  for (const verb of ['note', 'next', 'task', 'take']) {
    assert.deepEqual(splitAroundVerb([verb, '--root=x', 'rest'], FLAGS, VERBS), {
      head: [],
      verb,
      text: ['--root=x', 'rest'],
    });
  }
});

test('an unknown flag after the verb is left where it is', () => {
  assert.deepEqual(splitAroundVerb(['route', '--bogus', 'a,b'], FLAGS, VERBS), {
    head: [],
    verb: 'route',
    text: ['--bogus', 'a,b'],
  });
});

test('a known flag whose value is a verb is left for the caller to refuse', () => {
  assert.deepEqual(splitAroundVerb(['route', '--session', 'stage'], FLAGS, VERBS), {
    head: [],
    verb: 'route',
    text: ['--session', 'stage'],
  });
});

test('task.js route accepts --session straight after the subcommand', () => {
  const dir = tmp('fankeel-routeflag-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  const A = 'aaaaaaaa-7777-4777-8777-777777777777';
  const cfg = path.join(dir, 'cfg');
  const script = path.join(__dirname, '..', 'scripts', 'task.js');
  const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg });
  const run = (args) => execFileSync(process.execPath, [script, ...args, '--root', dir, '--claude-dir', cfg],
    { encoding: 'utf8', cwd: dir, env });
  run(['start', '--task', 'x', '--route', 'build,land', '--session', A]);
  const out = run(['route', '--session', A, 'build,verify,land']);
  assert.match(out, /build.*verify.*land/);
  assert.deepEqual(registry.readSession(dir, A).route, ['build', 'verify', 'land']);
});
```

2. Run `node --test tests/argv-leading-flags.test.js` and watch it fail.
3. In `lib/argv.js`, directly above `function splitAroundVerb(argv, stringFlags, verbs) {`, add the constant and change the signature line to take the new parameter:

```js
// The verbs whose words are the user's own: a first word spelled like a known
// flag stays a word there (tests/argv.test.js, "a word in the text spelled
// exactly like a known flag is kept"). Every other verb takes known flags
// straight after it — task-3, `route --session S "a,b"`.
const PROSE_VERBS = new Set(['note', 'next', 'task', 'take']);

function splitAroundVerb(argv, stringFlags, verbs, proseVerbs = PROSE_VERBS) {
```

4. In `lib/argv.js`, replace the last three statements of `splitAroundVerb` (from `// The leading flags sit between the two` through `return { head: trailing.concat(head, withoutValue), verb, text };`) with:

```js
    // The leading flags sit between the two, because a verb the left split
    // refused to spend leaves its own flag dangling at the end of that half —
    // `--root down` — and with nothing here to follow it that one is already last.
    const left = splitAtVerb(argv.slice(0, end), stringFlags, verbs);

    // Known string flags straight after a non-prose verb are flags. A flag with
    // no value, or whose value is a verb, is left in the text for the caller's
    // own refusal.
    const lead = [];
    let text = left.text;
    if (left.verb !== undefined && !proseVerbs.has(String(left.verb).toLowerCase())) {
        let i = 0;
        while (i < text.length && text[i].startsWith('--')) {
            const eq = text[i].indexOf('=');
            const flag = text[i].slice(2, eq === -1 ? undefined : eq);
            if (!Object.hasOwn(stringFlags, flag)) break;
            if (eq !== -1) {
                lead.push(text[i]);
                i += 1;
                continue;
            }
            if (i + 1 >= text.length || isVerb(text[i + 1], verbs)) break;
            lead.push(text[i], text[i + 1]);
            i += 2;
        }
        text = text.slice(i);
    }
    return { head: trailing.concat(lead, left.head, withoutValue), verb: left.verb, text };
```

5. Run `node --test tests/argv-leading-flags.test.js tests/argv.test.js tests/task.test.js` and every `tests/ledger*.test.js`; watch all pass. If an existing `tests/argv.test.js` case fails, it is a case where a non-prose verb's first word is a known flag: read it before changing anything, and report rather than edit that test.
6. `git add tests/argv-leading-flags.test.js`, commit `fix: task.js route takes --session straight after the subcommand`.
7. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done task-3 --sha <commit-sha> --session <session-id> --root F:/ymlab/fankeel
```

## Task 4: land-12 結案指令只在 `filed:` 之後印

**Files:**
- Modify: `scripts/record.js` — 新函式 `closeLines()` 並匯出；`write()` 尾端呼叫它
- Modify: `scripts/task.js:825-872` — 拿掉 `stage land` 進站的 `todoLines` 呼叫與 `todoLines()` 本身
- Modify: `skills/fankeel/SKILL.md:449-455` — 「`stage land` 印」改成「`record.js write` 印」
- Read: `lib/todo.js` — `folderOf`、`readFolder`、`recordOf`
- Test: `tests/record-todo-close.test.js`
- Test: `tests/task-todo.test.js`

**Interfaces:**
- Consumes: `todo.folderOf(root) → string|null`、`todo.readFolder(root, folder) → entry[]`、`todo.recordOf(body) → string`（`lib/todo.js`）；`registry.todosOf(mine)`；Task 2 的 `todo --drop`（已拿掉的 id 不在 `mine.todo`）
- Produces: `closeLines(projectRoot, ids, session, filed, todoScript) → string[]`，`filed` 是 `{ file, anchor }`（`file` 相對 `projectRoot`）；每個尚未有完成紀錄的 id 回一行 `  id：標題` 與一行 `  node <todoScript> done <id> --sha <sha> --session <session> --root <projectRoot> --record "<一兩句>. 詳見 [任務紀錄](<相對 TODO 資料夾的路徑>#<anchor>)" --commits <sha,sha>`，前面一行說明；沒有 todo 資料夾或沒有要關的 id 回 `[]`。`task.js stage land` 的輸出不再含 `todo.js done`

**Dispatch:** implementer, sonnet — 計畫帶完整程式碼，轉抄、刪除加改測試。

1. 先寫失敗的測試。Create `tests/record-todo-close.test.js`：

```js
'use strict';

// land-12: the closing command is printed after `filed:`, carrying the record's
// own path, not at stage land before any record exists.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const todo = require('../lib/todo.js');
const { closeLines } = require('../scripts/record.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'record.js');
const A = 'aaaaaaaa-8888-4888-8888-888888888888';
const GOOD = [
    '要求: 收尾時才印結案指令。',
    '做了什麼:',
    '  - 結案指令跟在紀錄後面',
    '為什麼這樣做: 先關條目會留下沒有紀錄的已結案條目。',
    '驗過・沒驗過: 單元測試全過；沒有跑過真的收尾。',
    '還剩什麼: 沒有。',
].join('\n');

function seed(ids) {
    const root = tmp('fankeel-recclose-');
    registry.ensureLayout(root);
    fs.mkdirSync(path.join(root, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
    todo.add(root, { label: 'a', title: '第一件', description: 'first', state: 'ready' });
    registry.writeSession(root, A, { task: '結案', stage: 'land', route: ['build', 'land'], active: true, claims: [],
        todo: ids, started: new Date(Date.now() - 60000).toISOString(), updated: new Date().toISOString() });
    return root;
}

function write(root) {
    return execFileSync(process.execPath, [SCRIPT, 'write', '--session', A, '--root', root, '--config-dir', path.join(root, 'cfg')],
        { encoding: 'utf8', input: GOOD });
}

test('write prints the done line after filed:, linking the record relative to the todo folder', () => {
    const root = seed(['a-1']);
    const lines = write(root).split('\n');
    const filedAt = lines.findIndex((l) => l.startsWith('filed: '));
    const doneAt = lines.findIndex((l) => l.includes('todo.js done a-1'));
    assert.ok(filedAt >= 0 && doneAt > filedAt, lines.join('\n'));
    assert.equal(lines[doneAt - 1], '  a-1：第一件');
    assert.match(lines[doneAt], /--session aaaaaaaa-8888-4888-8888-888888888888 --root .+ --record "<一兩句>\. 詳見 \[任務紀錄\]\(\.\.\/90-agent\/records\/\d{4}-\d{2}\.md#r-[^)]+\)"/);
});

test('a task naming no todo prints no done line', () => {
    assert.doesNotMatch(write(seed([])), /todo\.js done/);
});

test('closeLines skips an entry that is closed and already has a record, and a project with no folder', () => {
    const root = seed(['a-1']);
    todo.close(root, 'a-1', { sha: 'abcdef1', record: '做完了。' });
    const filed = { file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x' };
    assert.deepEqual(closeLines(root, ['a-1'], A, filed, '/x/todo.js'), []);
    assert.deepEqual(closeLines(tmp('fankeel-recclose-bare-'), ['a-1'], A, filed, '/x/todo.js'), []);
});

test('closeLines still lists an entry closed without a record', () => {
    const root = seed(['a-1']);
    todo.close(root, 'a-1', { sha: 'abcdef1' });
    const lines = closeLines(root, ['a-1'], A, { file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x' }, '/x/todo.js');
    assert.match(lines.join('\n'), /node \/x\/todo\.js done a-1 .*\(\.\.\/90-agent\/records\/2026-11\.md#r-x\)/);
});
```

2. Run `node --test tests/record-todo-close.test.js` and watch it fail (`closeLines` is not exported).
3. In `scripts/record.js`, after `const sensitive = require('../lib/sensitive.js');` add:

```js
const todoFiles = require('../lib/todo.js');
```

4. In `scripts/record.js`, directly above `function write(opts) {`, add:

```js
// land-12: the `todo.js done` lines for the entries this task named, printed
// once `filed:` is out so the record exists before any entry closes and its
// path can ride in `--record`. `filed` is { file, anchor }, `file` relative to
// `projectRoot`. An entry already closed with a record is left out; one closed
// too early, without, still gets its line (`todo.close` accepts it, todo-7).
function closeLines(projectRoot, ids, session, filed, todoScript) {
    const folder = todoFiles.folderOf(projectRoot);
    if (!folder || !ids.length) return [];
    let held = [];
    try {
        held = todoFiles.readFolder(projectRoot, folder);
    } catch (e) {
        held = [];
    }
    const byId = new Map(held.map((e) => [e.id, e]));
    const link = path.posix.relative(folder, filed.file) + '#' + filed.anchor;
    const out = [];
    for (const id of ids) {
        const e = byId.get(id);
        if (e && e.state === 'done' && todoFiles.recordOf(e.body)) continue;
        out.push('  ' + (e && e.title ? id + '：' + e.title : id));
        out.push('  node ' + todoScript + ' done ' + id + ' --sha <sha> --session ' + session + ' --root ' + projectRoot
            + ' --record "<一兩句>. 詳見 [任務紀錄](' + link + ')" --commits <sha,sha>');
    }
    if (!out.length) return [];
    return ['close now, each with the sha that landed it and the --record link below:'].concat(out);
}

```

5. In `scripts/record.js` `write()`, after the `for (const [name, key] of FIELDS) { … }` loop and before `process.stdout.write(out.join('\n') + '\n');`, add:

```js
    out.push(...closeLines(projectRoot, registry.todosOf(mine), opts.session, { file: rel, anchor },
        path.join(__dirname, 'todo.js')));
```

6. In `scripts/record.js`, change the last line `module.exports = { parse, problems, appendUnder, fileStageReport, homePattern };` to:

```js
module.exports = { parse, problems, appendUnder, fileStageReport, homePattern, closeLines };
```

7. Run `node --test tests/record-todo-close.test.js tests/record.test.js` and watch both pass. If the first test's link regex misses because the test project's todo folder sits at another depth, fix only that expected regex: the link must equal `path.posix.relative(<todo folder>, <record file>)`.
8. Now the other half. Change the tests first. In `tests/task-todo.test.js`, replace the whole test titled `stage land prints the todo.js done line for each id where the project keeps entry files` with:

```js
test('stage land no longer prints todo.js done lines; record.js write does, after filed:', () => {
  const dir = root(true);
  lib.add(dir, { label: 'a', title: 'one', description: 'first', state: 'ready' });
  task(dir, ['start', '--task', 'close one', '--route', 'build,land', '--todo', 'a-1']);
  const out = task(dir, ['stage', 'land']);
  assert.doesNotMatch(out, /todo\.js done/);
  assert.doesNotMatch(out, /close at land/);
  assert.ok(out.includes('stage rules:'), out);
  assert.ok(out.trimEnd().endsWith('進到這一站後在同一回合開工，不要先收回合。'), out);
});
```

   In `tests/task-todo.test.js` again, replace the two tests that read `stage land` for a done line (`a titled entry prints id：title, above its done line …` and `an entry folder that cannot be read prints bare ids …`) with:

```js
test('a titled entry prints id：title under todo: in the description', () => {
  const dir = root(true);
  lib.add(dir, { label: 'demo', title: '示範標題', description: 'first', state: 'ready' });
  const started = task(dir, ['start', '--task', 'close demo', '--route', 'build,land', '--todo', 'demo-1']);
  assert.match(started, /^ {2}todo:\n {4}demo-1：示範標題$/m);
});

test('an entry folder that cannot be read prints bare ids at start instead of throwing', () => {
  const dir = root(true);
  // A directory where an entry file belongs: readdir lists it and reading it throws EISDIR.
  fs.mkdirSync(path.join(dir, 'docs', 'todo', 'broken-1.md'));
  const started = task(dir, ['start', '--task', 'close demo', '--route', 'build,land', '--todo', 'demo-1']);
  assert.match(started, /^ {2}todo:\n {4}demo-1$/m);
  assert.doesNotMatch(task(dir, ['stage', 'land']), /todo\.js done/);
});
```

9. Run `node --test tests/task-todo.test.js` and watch the first replaced test fail on `todo\.js done`.
10. In `scripts/task.js`, delete the `if (data.stage === 'land') {` block that holds only `const closing = todoLines(root, id, data);` and `if (closing) lines.push(...closing);`, and delete the comment block plus the whole function `todoLines(root, id, data)` below it (from `// The entries \`start --todo\` named, as the lines \`land\` closes them with.` to its closing brace). `titledIds` stays: `describe()` still uses it.
11. In `skills/fankeel/SKILL.md`, replace the words ``and `stage land` then prints the `todo.js done` line that closes each`` with:

```md
and `record.js write` then prints the `todo.js done` line that closes each, after `filed:`
```

12. Run `node --test tests/task-todo.test.js tests/task-todo-drop.test.js tests/record-todo-close.test.js tests/record.test.js` and `node scripts/docs-check.js`; watch all clean.
13. `git add tests/record-todo-close.test.js`, commit `fix: todo.js done lines print after filed:, not at stage land`.
14. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done land-12 --sha <commit-sha> --session <session-id> --root F:/ymlab/fankeel
```

## Task 5: Blocked 重蓋（上）audit-1、build-1、docs-1

**Files:**
- Modify: `docs/90-agent/todo/audit-1.md` — `stamp:` 改今天
- Modify: `docs/90-agent/todo/build-1.md` — `stamp:` 改今天
- Modify: `docs/90-agent/todo/docs-1.md` — `stamp:` 改今天
- Test: none — 以 `node scripts/todo-check.js` 與 `grep` 驗證，不寫新測試檔

**Interfaces:**
- Consumes: none
- Produces: 三個條目 frontmatter 的 `stamp: 2026-11-06`，其餘欄位不動

**Dispatch:** implementer, sonnet — 三行 sed，要照條目核對。

1. 這三條 survey 查過條件沒成立（audit-1：repo 內無法驗證換新機器；build-1：`knip.json:4` 仍排除 exports；docs-1：另一專案尚未做出流程圖），patrol 規則是「沒過的 Blocked 蓋今天的日期」。確認現況：

```
grep -n "^stamp:" docs/90-agent/todo/audit-1.md docs/90-agent/todo/build-1.md docs/90-agent/todo/docs-1.md
```

   三行都應是 `stamp: 2026-11-03`。
2. 改三個檔的 `stamp:` 行（`todo.js` 沒有改蓋章日的子命令，frontmatter 一行直接改）：

```
sed -i 's/^stamp: 2026-11-03$/stamp: 2026-11-06/' docs/90-agent/todo/audit-1.md docs/90-agent/todo/build-1.md docs/90-agent/todo/docs-1.md
```

3. 再跑第 1 步的 `grep`，三行應都是 `stamp: 2026-11-06`；`git diff --stat` 應只有這三個檔各一行。**這一步不 commit**，Task 6 一次 commit 全部。

## Task 6: Blocked 重蓋（下）foreign-1、security-1，一次 commit

**Files:**
- Modify: `docs/90-agent/todo/foreign-1.md` — `stamp:` 改今天
- Modify: `docs/90-agent/todo/security-1.md` — `stamp:` 改今天
- Read: `docs/90-agent/todo/spend-6.md` — `on: 11-10` 沒到期，保持原樣
- Read: `docs/90-agent/todo/station-70.md` — `on: 11-07` 沒到期，保持原樣
- Test: none — 以 `node scripts/todo-check.js` 驗證，不寫新測試檔

**Interfaces:**
- Consumes: Task 5 留在工作樹的三個 `stamp:` 修改
- Produces: 五個條目 `stamp: 2026-11-06` 的單一 commit

**Dispatch:** implementer, sonnet — 兩行 sed 加一個 commit。

1. 確認現況，兩行應都是 `stamp: 2026-11-03`：

```
grep -n "^stamp:" docs/90-agent/todo/foreign-1.md docs/90-agent/todo/security-1.md
```

2. 改兩個檔：

```
sed -i 's/^stamp: 2026-11-03$/stamp: 2026-11-06/' docs/90-agent/todo/foreign-1.md docs/90-agent/todo/security-1.md
```

3. 驗證：五條都是新日期，spend-6 與 station-70 沒動，todo-check 不報錯：

```
grep -c "^stamp: 2026-11-06$" docs/90-agent/todo/audit-1.md docs/90-agent/todo/build-1.md docs/90-agent/todo/docs-1.md docs/90-agent/todo/foreign-1.md docs/90-agent/todo/security-1.md
git diff --stat -- docs/90-agent/todo/spend-6.md docs/90-agent/todo/station-70.md
node scripts/todo-check.js
node scripts/version.js
```

   五個檔各計 1；兩個 Read 檔 diff 為空；`todo-check` 沒有這五條的 due 或 stale 行。
4. 一次 commit 五個檔：`git add docs/90-agent/todo/audit-1.md docs/90-agent/todo/build-1.md docs/90-agent/todo/docs-1.md docs/90-agent/todo/foreign-1.md docs/90-agent/todo/security-1.md`，commit `docs: restamp the five Blocked timings the patrol checked and found not met`。沒有 Watch timing 過期，所以沒有刪除。

## Coverage

| promise | task |
|---|---|
| todo-7 — lib/todo.js:528 已結案條目仍 throw — do now | Task 1 |
| task-2 — lib/todo.js 無 todo --drop，判官已判 — do now | Task 2 |
| task-3 — scripts/task.js:285 route 缺 --session 報 required — do now | Task 3 |
| land-12 — do now（結案指令改由 record.js 在 `filed:` 之後印，task.js 進站不再印） | Task 4 |
| audit-1 — 要使用者換到新機器，repo 內無法驗證 — waiting on 使用者換新機器 | Task 5 |
| build-1 — knip.json:4 仍排除 exports，6.44.1（11-01）未驗新版 — waiting on knip 認得 CJS namespace | Task 5 |
| docs-1 — 需使用者在另一專案做出流程圖生成 — waiting on 該專案 | Task 5 |
| foreign-1 — 11-01 改為 RH，未檢查 RH 目錄 — waiting on RH 跑滿一週 | Task 6 |
| security-1 — F:/ymlab/sec-test 最後 commit 2026-09-02 — waiting on AI CODING SECURITY 定案 | Task 6 |
| spend-6 — on: 11-10 未到 — waiting on 2026-11-10 | struck — 沒到期，保留原 `on:` 日期 |
| station-70 — on: 11-07 未到 — waiting on 2026-11-07 | struck — 沒到期，保留原 `on:` 日期 |
