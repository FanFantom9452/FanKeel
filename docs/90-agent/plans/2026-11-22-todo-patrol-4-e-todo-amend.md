---
status: design-intent
task: task-20261121T160736
---

# TODO 全表盤點（第四輪）E：todo.js amend Implementation Plan

**Goal:** 給 `scripts/todo.js` 加一個 `amend` 子命令，只改還開著的條目的 timing、group、stamp，並能在 body 尾端加一段帶日期的段落，改完印 `amended: <path>`；條目不存在或已關就非零結束並說原因。
**Architecture:** 邏輯放在 `lib/todo.js` 的新函式 `amend(root, id, opts)`，沿用同檔的 `parse`、`serialize`、`folderOf`、`ID`、`ISO`、`DATE`、`CONDITION`、`MAX_TITLE_WIDTH`，寫法照 `close()`（`lib/todo.js:563-596`）。`scripts/todo.js` 只多一支 `cmd === 'amend'`：先驗 id，改前改後各跑一次 `checkFile`（`new` 用的同一個 docs-check，`scripts/todo.js:121`），只拒絕這次改動新帶進來的問題，拒絕時把原文寫回。測試一個新檔，文件在 `docs/90-agent/reference/todo.md` 的 `## Opening, listing and closing one` 加一條。
**Tech Stack:** Node >=22.13（`package.json:8`），`node:test`、`node:assert/strict`、`node:util` 的 `parseArgs`；不加任何依賴。
**Spec:** [2026-11-22-todo-patrol-4-index.md](2026-11-22-todo-patrol-4-index.md)
**Planned at:** 0052474a8

## Global Constraints

- 命令形狀照 index `## 共用介面` 的 `scripts/todo.js` 列，一字不改：`node scripts/todo.js amend <id> [--timing "<after:|on:|upstream:|if: …>"] [--group "<名>"] [--stamp YYYY-MM-DD] [--append "<一段文字>"]`；只改還開著的條目；成功印 `amended: <path>`；條目不存在或已關就非零結束並說原因。`new`、`done`、`list`、`migrate` 的行為與輸出一律不動。
- 只改本組 owns：`scripts/todo.js`、`lib/todo.js`、`tests/todo-amend.test.js`、`docs/90-agent/reference/todo.md`（index 第 41 行）。
- timing 的種類：blocked 是 `on`、`after`、`upstream`，watch 是 `if`（`scripts/todo-check.js:61` 的 `CONDITIONS`）；`on:` 後面要是 `MM-DD`（`lib/todo.js:119` 的 `DATE`）。timing、group、stamp 只屬於 blocked 與 watch（`docs/90-agent/reference/todo.md:33-35`）。
- stamp 是 `YYYY-MM-DD`（`lib/todo.js:320` 的 `ISO`）；group 最多 28 欄、CJK 算兩欄（`lib/todo.js:108` 的 `MAX_TITLE_WIDTH`，`width` 來自 `lib/handoff.js`）。
- id 是小寫 kebab（`lib/todo.js:319` 的 `ID`）；錯誤訊息走 `main` 的 catch，前綴 `fankeel todo: `（`scripts/todo.js:144-146`），`ok: false` 讓程序以 1 結束（`scripts/todo.js:150-154`）。
- 縮排四格（`lib/todo.js`、`scripts/todo.js`），測試檔兩格（`tests/todo-files.test.js`）；`'use strict';` 開頭；暫存目錄一律用 `tests/tmp.js`。
- 測試名字帶 `@slow` 的會被 `npm run test:fast` 跳過（`package.json:12` 的 `--test-skip-pattern=@slow`）；要 `git init` 的那一個測試照 `tests/todo-files.test.js:216` 標 `@slow`。
- `tests/todo-reference-wording.test.js:12-20` 要求 `todo.md` 仍含「完成條件：」與 `warning`，且不含四句舊話；改文件時不刪現有句子。
- commit 訊息符合 `.fankeel/profile.json:22` 的 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 共用 checkout：commit 前跑 `git diff --cached --name-only`，只能出現本 task 的四個檔；多了別人的檔就停下來回報，不 `git reset`、不 `git stash`。工作樹上 `.fankeel/profile.json` 與 evidence 檔是別人沒提交的改動，不碰。

## Risks

- `conditionAt`（`lib/todo.js:96-101`）會把結尾的 `MM-DD` 當 stamp 剝掉，`on: 12-01` 經它讀會變成沒有 event — Task 1 — `amend` 直接用 `CONDITION.exec` 取原始 event，不經 `conditionAt`；第 1 步的測試有 `on: 12-01` 成功的一例。
- 條目檔本來就有 docs-check 問題（引用行漂移等）時，照 `new` 那樣「有問題就拒絕」會讓 amend 永遠改不了它，C 組要改的 station-103 可能就是這種 — Task 1 — script 改前先記下 `checkFile` 的結果，只拒絕改後才多出來的那幾條。
- `checkFile` 在不是 git repo 的暫存目錄裡沒有 tracked roots，什麼都不會報（`scripts/docs-check.js:622-627`）— Task 1 — 一般測試因此不受影響；驗「新帶進來的壞路徑被拒」的那一個測試照 `tests/todo-files.test.js:216-234` 先 `git init`、`git add -A`，並標 `@slow`。第 4 步跑 `node --test` 不帶 skip，所以它會跑到。

## Task 1: `todo.js amend` — 改開著的條目，加帶日期的段落

**Files:**
- Modify: `lib/todo.js` — 新增 `TIMING_KINDS` 與 `amend(root, id, opts)`，放在 `close()` 之後；exports 加這兩個名字
- Modify: `scripts/todo.js` — 檔頭用法註解、`USAGE`、`FLAGS` 加 `append`；`main` 加 `cmd === 'amend'` 一支
- Modify: `docs/90-agent/reference/todo.md` — `## Opening, listing and closing one` 在 `new` 那條之後加 `amend` 一條；`last_verified` 改 2026-11-22
- Test: `tests/todo-amend.test.js`
- Read: `scripts/docs-check.js` — `checkFile(root, rel, role) → [{ tag, what }]`（:622），`new` 用的同一個
- Read: `lib/handoff.js` — `width(text)`，`lib/todo.js` 已經 require
- Read: `tests/tmp.js` — `tmp(prefix)` 給暫存目錄，結束時刪掉
- Read: `tests/todo-files.test.js` — fixture 與 `@slow` git 測試的寫法（:37-50、:216-234）

**Interfaces:**
- Consumes: none
- Produces: `scripts/todo.js` — 它的 amend 子命令，命令形狀、成功與拒絕時印的字都照 index ## 共用介面 的 scripts/todo.js 列

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 新檔 `tests/todo-amend.test.js`，全文：

In `tests/todo-amend.test.js`:

```js
'use strict';

// todo.js amend (docs/90-agent/plans/2026-11-22-todo-patrol-4-e-todo-amend.md):
// an open entry's timing, group and stamp change in place, --append adds a
// dated paragraph and never rewrites the body, and a closed or missing id is
// refused with the reason and a non-zero exit.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'todo.js');
const NOW = new Date(2026, 10, 22, 12, 0).getTime();
const BODY = 'From the 2026-11-22 patrol: the entry waits for the redesign session.\n\n完成條件：the redesign lands.';
const GAP = '現在：it waits. 缺什麼：the redesign. 不補會怎樣：nothing moves.';

function entry(state, extra) {
  return Object.assign({ label: 'x', title: '條目｜等著', description: GAP, state, link: '', group: '', timing: '',
    stamp: '', done: null, body: BODY }, extra || {});
}

function project() {
  const dir = tmp('fankeel-todoamend-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  const put = (id, e) => fs.writeFileSync(path.join(dir, 'docs', 'todo', id + '.md'), lib.serialize(e));
  put('wait-1', entry('blocked', { group: '等重做', timing: 'after: the redesign', stamp: '2026-11-01' }));
  put('look-1', entry('watch', { group: '再發生', timing: 'if: it recurs', stamp: '2026-11-01' }));
  put('ready-1', entry('ready'));
  put('shut-1', entry('done', { done: { at: '2026-11-20', sha: 'abcdef1', disposition: 'done', session: '' } }));
  return dir;
}

const read = (dir, id) => fs.readFileSync(path.join(dir, 'docs', 'todo', id + '.md'), 'utf8');
const amend = (dir, id, flags) => main(['amend', id, '--root', dir].concat(flags), NOW);

test('amend changes an open entry\'s timing, group and stamp in place and prints amended: <path>', () => {
  const dir = project();
  const r = amend(dir, 'wait-1', ['--timing', 'upstream: the phone redesign lands', '--group', '等手機版重做',
    '--stamp', '2026-11-22']);
  assert.equal(r.ok, true, r.text);
  assert.equal(r.text, 'amended: docs/todo/wait-1.md');
  const e = lib.parse(read(dir, 'wait-1'));
  assert.deepEqual([e.state, e.group, e.timing, e.stamp],
    ['blocked', '等手機版重做', 'upstream: the phone redesign lands', '2026-11-22']);
  assert.deepEqual([e.title, e.description, e.body, e.done], ['條目｜等著', GAP, BODY, null]);
  const w = amend(dir, 'look-1', ['--timing', 'if: it happens twice.']);
  assert.equal(w.ok, true, w.text);
  assert.equal(lib.parse(read(dir, 'look-1')).timing, 'if: it happens twice');
  const on = amend(dir, 'wait-1', ['--timing', 'on: 12-01']);
  assert.equal(on.ok, true, on.text);
  assert.equal(lib.parse(read(dir, 'wait-1')).timing, 'on: 12-01');
  assert.equal(lib.parse(read(dir, 'wait-1')).group, '等手機版重做', 'a flag not given is left as it was');
});

test('--append adds a dated paragraph after the body and leaves the text already there alone', () => {
  const dir = project();
  const before = lib.parse(read(dir, 'ready-1')).body;
  const r = amend(dir, 'ready-1', ['--append', '使用者原話：  手機版\n要有原本的功能。']);
  assert.equal(r.ok, true, r.text);
  const once = lib.parse(read(dir, 'ready-1')).body;
  assert.equal(once, before + '\n\n2026-11-22 使用者原話： 手機版 要有原本的功能。');
  const again = amend(dir, 'ready-1', ['--append', 'second']);
  assert.equal(again.ok, true, again.text);
  const twice = lib.parse(read(dir, 'ready-1'));
  assert.equal(twice.body, once + '\n\n2026-11-22 second');
  assert.equal(twice.state, 'ready');
});

test('amend refuses a closed or missing id, a flag the state does not take and a malformed value, and leaves the file as it was', () => {
  const dir = project();
  const cases = [
    ['nope-1', ['--append', 'x'], /no entry nope-1 in docs\/todo/],
    ['shut-1', ['--append', 'x'], /shut-1 is already done; amend changes only an open entry/],
    ['wait-1', [], /nothing to amend/],
    ['wait-1', ['--timing', 'if: it recurs'], /a blocked entry's --timing is on: after: upstream:/],
    ['look-1', ['--timing', 'after: the redesign'], /a watch entry's --timing is if:/],
    ['wait-1', ['--timing', 'the redesign'], /a blocked entry's --timing is on: after: upstream:/],
    ['wait-1', ['--timing', 'on: next week'], /on: needs MM-DD/],
    ['wait-1', ['--timing', 'after:'], /names nothing to wait for/],
    ['wait-1', ['--stamp', '11-22'], /--stamp is YYYY-MM-DD/],
    ['wait-1', ['--group', '一二三四五六七八九十一二三四五'], /--group is 30 columns, cap is 28/],
    ['ready-1', ['--timing', 'after: x'], /--timing is for a blocked or watch entry; ready-1 is ready/],
    ['ready-1', ['--stamp', '2026-11-22'], /--stamp is for a blocked or watch entry; ready-1 is ready/],
    ['Bad_Id', ['--append', 'x'], /"Bad_Id" is not a lowercase kebab id/],
  ];
  for (const [id, flags, said] of cases) {
    const file = path.join(dir, 'docs', 'todo', id + '.md');
    const before = fs.existsSync(file) ? read(dir, id) : null;
    const r = amend(dir, id, flags);
    assert.equal(r.ok, false, id + ' ' + flags.join(' '));
    assert.match(r.text, /^fankeel todo: /);
    assert.match(r.text, said);
    if (before !== null) assert.equal(read(dir, id), before, id + ' left unchanged');
  }
  assert.equal(main(['amend', '--root', dir], NOW).ok, false, 'no id, no amend');
});

test('the script exits 1 with the reason on a closed entry and 0 with amended: on an open one', () => {
  const dir = project();
  const run = (args) => spawnSync(process.execPath, [SCRIPT].concat(args, ['--root', dir]), { encoding: 'utf8' });
  const shut = run(['amend', 'shut-1', '--append', 'x']);
  assert.equal(shut.status, 1, shut.stdout + shut.stderr);
  assert.match(shut.stdout, /already done/);
  const ok = run(['amend', 'wait-1', '--stamp', '2026-11-22']);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.equal(ok.stdout, 'amended: docs/todo/wait-1.md\n');
});

// The same docs-check new applies, but only to what this amendment brings in.
test('an --append naming a path the tree does not have is refused and the file put back @slow', () => {
  const dir = project();
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'here.js'), 'function here() {}\n');
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['add', '-A'], { cwd: dir });
  const tick = (p) => String.fromCharCode(96) + p + String.fromCharCode(96);
  const before = read(dir, 'ready-1');
  const gone = amend(dir, 'ready-1', ['--append', 'see ' + tick('lib/gone.js')]);
  assert.equal(gone.ok, false, gone.text);
  assert.match(gone.text, /^fankeel todo: not amended/);
  assert.match(gone.text, /gone: names lib\/gone\.js/);
  assert.equal(read(dir, 'ready-1'), before, 'the refused amendment is not left on disk');
  const here = amend(dir, 'ready-1', ['--append', 'see ' + tick('lib/here.js')]);
  assert.equal(here.ok, true, here.text);
});
```

2. Run it and watch it fail:

```
cd F:/ymlab/fankeel
node --test tests/todo-amend.test.js
```

預期：前四個測試失敗，訊息是 `usage: todo.js list | new ...`（`amend` 還不存在，`main` 落到 `USAGE`）；第五個也失敗。

3. Write the minimal implementation.

3a. In `lib/todo.js`, 緊接在 `close()` 的結尾大括號（`return { id, file };` 之後的 `}`，:596）之後、`// The plain-language record land wrote under an entry` 那段註解之前，加：

```js
// The kinds of timing each timed state takes — the split todo-check's
// CONDITIONS makes under ## Blocked and ## Watch.
const TIMING_KINDS = { blocked: ['on', 'after', 'upstream'], watch: ['if'] };

// Changes an open entry in place: its timing, group or stamp, and a paragraph
// `YYYY-MM-DD <text>` appended after its body. The body's existing text is
// never rewritten and a closed entry is never touched. Every check runs before
// anything is written. `before` is the file as it was, so a caller that
// refuses the result can put it back.
function amend(root, id, opts) {
    const folder = folderOf(root);
    if (!folder) throw new Error('no todo folder under ' + root);
    if (!ID.test(String(id || ''))) throw new Error('"' + id + '" is not a lowercase kebab id');
    const file = folder + '/' + id + '.md';
    const full = path.join(root, file);
    let before;
    try {
        before = fs.readFileSync(full, 'utf8');
    } catch (e) {
        throw new Error('no entry ' + id + ' in ' + folder);
    }
    const e = parse(before);
    if (e.state === 'done') throw new Error(id + ' is already done; amend changes only an open entry');
    const o = opts || {};
    const given = (k) => typeof o[k] === 'string' && o[k].trim() !== '';
    if (!['timing', 'group', 'stamp', 'append'].some(given)) {
        throw new Error('nothing to amend: give --timing, --group, --stamp or --append');
    }
    const kinds = TIMING_KINDS[e.state];
    for (const k of ['timing', 'group', 'stamp']) {
        if (given(k) && !kinds) throw new Error('--' + k + ' is for a blocked or watch entry; ' + id + ' is ' + e.state);
    }
    if (given('timing')) {
        // CONDITION, not conditionAt: conditionAt strips a trailing MM-DD as
        // a stamp, which would read `on: 12-01` as naming no date.
        const timing = o.timing.replace(/\s+/g, ' ').trim().replace(/\.$/, '').trim();
        const m = CONDITION.exec(timing);
        const kind = m ? m[1].toLowerCase() : '';
        if (!kinds.includes(kind)) {
            throw new Error('a ' + e.state + ' entry\'s --timing is ' + kinds.map((k) => k + ':').join(' ')
                + ' — not "' + timing + '"');
        }
        const event = m[2].trim();
        if (!event) throw new Error('--timing "' + timing + '" names nothing to wait for');
        if (kind === 'on' && !DATE.test(event)) throw new Error('on: needs MM-DD first — not "' + event + '"');
        e.timing = timing;
    }
    if (given('group')) {
        const group = o.group.replace(/\s+/g, ' ').trim();
        if (width(group) > MAX_TITLE_WIDTH) {
            throw new Error('--group is ' + width(group) + ' columns, cap is ' + MAX_TITLE_WIDTH + ' — a CJK character counts two');
        }
        e.group = group;
    }
    if (given('stamp')) {
        const stamp = o.stamp.trim();
        if (!ISO.test(stamp)) throw new Error('--stamp is YYYY-MM-DD — not "' + stamp + '"');
        e.stamp = stamp;
    }
    if (given('append')) {
        const day = ISO.test(String(o.at || '')) ? o.at : isoDay(Date.now());
        const para = day + ' ' + o.append.replace(/\s+/g, ' ').trim();
        e.body = (e.body ? e.body + '\n\n' : '') + para;
    }
    fs.writeFileSync(full, serialize(e));
    return { id, file, path: full, before };
}
```

3b. In `lib/todo.js`, 把 `module.exports` 的最後一行（:751，`    GAP_MARKERS, gapOf, barTitle,`）改成：

```js
    GAP_MARKERS, gapOf, barTitle, TIMING_KINDS, amend,
```

3c. In `scripts/todo.js`, 檔頭用法註解的 `done` 那行（:9）之後加一行：

```js
//   node todo.js amend   <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>]
```

3d. In `scripts/todo.js`, 把 `USAGE` 與 `FLAGS`（:57-63）整段換成：

```js
const USAGE = [
    'usage: todo.js list | new --label --title --description --state --body [--link --group --timing --stamp --id]',
    '       | done <id> --sha <sha> [--session <id>] [--disposition done] [--record <text> --commits <sha,sha>] | migrate    [--root <dir>]',
    '       | amend <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>]',
].join('\n');

const FLAGS = ['root', 'label', 'title', 'description', 'state', 'body', 'link', 'group', 'timing', 'stamp', 'id',
    'sha', 'session', 'disposition', 'at', 'record', 'commits', 'append'];
```

3e. In `scripts/todo.js`, `main` 裡 `if (cmd === 'done') { ... }` 那一支結束（:135 的 `}`）之後、`if (cmd === 'migrate')` 之前，加：

```js
        if (cmd === 'amend') {
            if (!arg) return { text: USAGE, ok: false };
            if (!todo.ID.test(arg)) return { text: 'fankeel todo: "' + arg + '" is not a lowercase kebab id', ok: false };
            // The docs-check new applies, asked of what this amendment brings
            // in: a finding the entry already had is not this command's to
            // refuse, or an entry with one stale cite could never be amended.
            const folder = todo.folderOf(root);
            const rel = folder ? folder + '/' + arg + '.md' : '';
            const key = (f) => f.tag + '\n' + f.what;
            const had = rel && fs.existsSync(path.join(root, rel)) ? new Set(checkFile(root, rel, 'todo').map(key)) : new Set();
            const made = todo.amend(root, arg, { timing: str('timing'), group: str('group'), stamp: str('stamp'),
                append: str('append'), at: todo.isoDay(at) });
            const found = checkFile(root, made.file, 'todo').filter((f) => !had.has(key(f)));
            if (found.length) {
                fs.writeFileSync(made.path, made.before);
                return { text: ['fankeel todo: not amended — the change names what the tree does not have:']
                    .concat(found.map((f) => '  ' + f.tag + ': ' + f.what)).join('\n'), ok: false };
            }
            return { text: 'amended: ' + made.file, ok: true };
        }
```

3f. In `docs/90-agent/reference/todo.md`, frontmatter 的 `last_verified: 2026-11-13` 改成 `last_verified: 2026-11-22`；`## Opening, listing and closing one` 底下，`new` 那條（結尾是 `is named without backticks.`）之後、`- node scripts/todo.js list` 那條之前，加：

```md
- `node scripts/todo.js amend <id>` changes an entry that is still open, in
  place, and prints `amended: <path>`. `--timing`, `--group` and `--stamp` are
  for a blocked or watch entry and are checked against the table above: a
  timing of its state's own kind — `on: MM-DD`, `after:` or `upstream:` for
  blocked, `if:` for watch — a group of at most 28 columns, a stamp written
  `YYYY-MM-DD`. `--append "<text>"` adds one paragraph, `YYYY-MM-DD <text>`
  dated today, after the body, and never rewrites the text already there. A
  closed or missing id, a flag the entry's state does not take, or nothing to
  change exits non-zero with the reason and leaves the file as it was; so does
  a change that brings in a path, symbol or cited line the tree does not have
  — a problem the entry already had before the change does not count.
```

4. Run it and watch it pass:

```
cd F:/ymlab/fankeel
node --test tests/todo-amend.test.js
```

預期五個測試全過（含 `@slow` 那個，這裡沒帶 skip pattern）。若第五個的 `gone: names lib/gone.js` 沒出現，先看 `checkFile` 在那個 git 暫存目錄裡對 body 回了什麼，照實回報，不改斷言去遷就。

5. Commit:

```
cd F:/ymlab/fankeel
git add lib/todo.js scripts/todo.js tests/todo-amend.test.js docs/90-agent/reference/todo.md
git diff --cached --name-only
git commit -m "feat(todo): todo.js amend 改寫還開著的條目" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`git diff --cached --name-only` 只能印出這四個檔。回報 commit sha：C 組要等它。

## Coverage

| promise | task |
|---|---|
| `scripts/todo.js` E 只加 `amend` 子命令，`new`、`done`、`list` 照舊 | Task 1（3d、3e 只加一支與一個 flag） |
| `node scripts/todo.js amend <id> [--timing "<after:\|on:\|upstream:\|if: …>"] [--group "<名>"] [--stamp YYYY-MM-DD] [--append "<一段文字>"]` | Task 1 |
| 只改還開著的條目，改完印 `amended: <path>` | Task 1（測試 1、4） |
| 條目不存在或已關就非零結束並說原因 | Task 1（測試 3、4） |
| plan 站你選的「加，當成 E 組」：`todo.js amend` 改寫還開著的條目 | Task 1 |
