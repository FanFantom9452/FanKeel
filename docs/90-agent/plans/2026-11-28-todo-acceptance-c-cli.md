---
status: design-intent
task: task-20261128T145612
---

# TODO 驗收三段 — C cli Implementation Plan

**Goal:** `todo.js new／rewrite／amend --state／lint／done` 與 `todo-check` 接上 lib/todolint.js 與新的 close，`accept:` 鎖住三段，文件改寫成三段格式。
**Architecture:** scripts/todo.js 是條目唯一的寫入者：`new` 先跑 A 組的 `lint`，把 `acceptHash` 交給 B 組 `add(root, { …, accept })` 寫成 frontmatter `accept:`，之後一律經 `parse(text).accept`／`serialize` 讀寫；改驗收只有 `rewrite` 與 `amend --state` 兩條路，都重跑 `lint`。`done` 把 B 組 `close` 的 throw 逐行印出。todo-check 對每條未結條目：沒有 `accept:` 報 `<id>: open entry has no accept:`，雜湊不同報 `accept changed`，兩者都紅。
**Tech Stack:** Node >=22.13（package.json `engines`），只用 node 內建模組，`node --test`。
**Spec:** [2026-11-28-todo-acceptance-design.md](2026-11-28-todo-acceptance-design.md)
**Planned at:** 259f4d72d

## Global Constraints

- package.json:7-9 `"node": ">=22.13"`；package.json 沒有 `dependencies`，不准新增任何套件。
- 測試是 `node --test`，一個行為一支檔（.fankeel/map.md:89）；暫存目錄一律從 `tests/tmp.js` 取。測試名稱含 `@slow` 的不進 `test:fast`（package.json:12）。
- scripts/ 下 4 格縮排、`'use strict'`；測試照各檔原本的縮排（todo-from、todo-new-barepath 4 格，其餘 2 格）。
- CJK 直接寫，不用 `\u` 跳脫。
- `docs/90-agent/reference/todo.md` 必須保留下列字串，否則 tests/todo-plain-rule.test.js 與 tests/todo-gap-wording-a.test.js 會紅：`under 200 characters`、`plain language`、`token use is not a reason to shorten`、`plain-language.md`、`28 columns`、`U+FF5C`、`對象｜狀態`、`` a `--description` missing any of 現在：, 缺什麼： or 不補會怎樣： ``、`` a `--title` without exactly one ｜ ``、`` (`no gap`) ``、`` (`no bar title`) ``、`shows the three parts on three rows under the title`、description 列整列。
- `agents/fankeel-todo-writer.md` 必須保留 tests/agents.test.js:670-675 與 tests/todo-root-worktree.test.js:80-86 檢查的字串：`tools: [Read, Grep, Glob, Bash]`、`model: sonnet`、`node <plugin>/scripts/todo.js list --root <root>`、`node <plugin>/scripts/todo.js new --root <root>`、`` `filed: <id>` ``、`` `dup: <id>` ``、`` `refused: <why>` ``、`` `found:` ``、`` `foundGaps` ``、`` `<root>` is the absolute path the brief names ``、`never a relative one`、`` from the `fankeel todo: <file>` line it printed ``、`never a path you put together yourself`、`A root in the brief that is not absolute.`。
- tests/record-todo-close.test.js:51-52、71 檢查 closeLines 的 title 行與 done 行格式，不准動那兩行的樣子，只能在後面加行。
- todo-check 對沒有 `accept:` 的未結條目報 `no accept` 並紅（index `## 共用介面`「todo-check 的舊格式旗標」）。不屬本組、用 `lib.add` 建舊格式未結條目再斷言 `problems` 為空的測試會因此紅，清單在 notes 檔；本組的 tests/todo-check-folder.test.js 改用帶 `accept` 的 `add`。
- 每個 implementer 只跑自己 Test: 列的檔，不跑整套。

## Risks

- A 組 `acceptHash` 若把 `## 不算完成` 最後一項之後的段落（`amend --append` 的日期段、`rewrite` 的「驗收改過」行）也算進雜湊，每次 append 都會變雜湊、被拒 — 打到 Task 2 — Task 2 第 1 步先跑 `node -e` 驗 `acceptHash(b) === acceptHash(b + '\n\n2026-11-28 x')`；不相等就停下回報，寫在 notes 檔給 A 組。
- A 組 `lint` 對「三段之前的來源段」與「三段之外的段落」是否放行 — 打到 Task 1、2 的所有 fixture — Task 1 第 1 步先用 `node -e` 對 fixture 的 body 跑 `lint`，確認空陣列再改測試。
- B 組新 `close` 的 throw 在非 git 目錄、`--sha abcdef1` 時必定發生（sha 不存在）— 打到 Task 1 的 todo-files done 段 — 該測試只斷言被拒與條目仍未結，不斷言哪一條訊息。
- B 組的 `add`／`parse`／`serialize` 帶 `accept`（index 共用介面 `lib/todo.js` `add`／`parse` 列）若還沒落地，`accept:` 寫不進檔、`amend` 寫回就掉 — 打到 Task 1、2 — Task 1 第 1 步的第二個 `node -e` 先驗 `parse` 讀得回 `accept`。
- B 組 `close` 對帶 `accept:` 的條目做完整驗證，假 sha 必 throw — 打到 Task 2 改的 tests/todo-check-folder.test.js（第 67-68、136-137 行先 add 再 close）— 那兩條照舊用不帶 `accept` 的 `lib.add`，走 B 的舊路。
- 之前 `todo.js new` 不帶 `--from` 也收（tests/todo-from.test.js:83-87）；現在 body 寫了判決路徑卻沒 `--from` 會被 `lint` 拒 — 打到 Task 1 — 該測試反轉成拒絕案例。
- 技能檔（skills/fankeel、build、audit、land、retro-all、init）仍教「完成條件：」，不屬任何組 — 不打本組任務；寫在 notes 檔。

## Task 1: new 跑 lint 並蓋 accept:，done 逐行印拒絕，closeLines 補停止行

**Components:** none

**Files:**
- Modify: `scripts/todo.js` — `new` 改用 `lint` 取代 `hasDoneLine`，`--from` 先讀再交給 `lint`，`todo.add` 帶 `accept: acceptHash(body)`；`done` 接住 `close` 的 throw 逐行印；新 helper `PLUGIN`、`refusal`、`judgementPaths`、`hashOnDisk`
- Modify: `scripts/record.js` — `closeLines` 在 session 空時印 `<session id>`，最後加一行「done 被拒就停」
- Read: `lib/todolint.js` — `lint`、`acceptHash`（A 組）
- Read: `lib/todo.js` — `close`、`add({ accept })`、`parse().accept`（B 組）、`folderOf`
- Test: `tests/todo-new-reason.test.js`
- Test: `tests/todo-from.test.js`
- Test: `tests/todo-gap.test.js`
- Test: `tests/todo-new-barepath.test.js`
- Test: `tests/todo-root-worktree.test.js`
- Test: `tests/todo-files.test.js`

**Interfaces:**
- Consumes: `lint(text, { state, froms: string[], root, plugin }) → string[]`、`acceptHash(text) → string`（`lib/todolint.js`，A）；`close(root, id, { sha, commits, session, disposition, reason, transcript }) → { file, done }`，失敗 throw，`err.message` 每行一條；`add(root, { …, accept })`、`parse(text).accept`、`serialize(e)` 寫 `accept:`（`lib/todo.js`，B）
- Produces: frontmatter `accept: <64 hex>`；scripts/todo.js 內的 `PLUGIN`、`refusal(head, lines) → string`、`judgementPaths(root, body) → string[]`、`hashOnDisk(file) → string`，供 Task 2 使用；`main` 的 export 不變

**Dispatch:** implementer, sonnet — 程式與測試全在計畫裡，照抄加跑測試。

1. 先驗 A 組的 lint 收得下 fixture（Risk 2）：

```
node -e "const {lint}=require('./lib/todolint.js');const fs=require('fs'),p=require('path'),os=require('os');const d=fs.mkdtempSync(p.join(os.tmpdir(),'c-'));fs.mkdirSync(p.join(d,'lib'));fs.mkdirSync(p.join(d,'docs'));fs.writeFileSync(p.join(d,'lib','a.js'),'// a\n');fs.writeFileSync(p.join(d,'docs','a.md'),'# a\n');const b=(a)=>'來源：x。\n\n## 要做的\n- lib/a.js 改\n\n## 驗收\n- '+a+'\n\n## 不算完成\n- touch: docs/a.md';console.log(lint(b('measure: count-lines lib/a.js >= 5'),{state:'ready',froms:[],root:d,plugin:process.cwd()}),lint(b('user: docs/a.md 「這樣可以」'),{state:'decision',froms:[],root:d,plugin:process.cwd()}))"
```

   兩個都要印 `[]`；不是就停下，把輸出回報。再驗 B 組的 `accept` 欄位（Risk 4），要印 `true`：

```
node -e "const t=require('./lib/todo.js');const h='a'.repeat(64);console.log(t.parse(t.serialize({label:'',title:'t',description:'d',state:'ready',link:'',group:'',timing:'',stamp:'',accept:h,done:null,body:'b'})).accept===h)"
```

2. Write the failing tests. 把 `tests/todo-new-reason.test.js` 整檔換成：

```js
'use strict';

// todo-acceptance §2: todo.js new runs the entry lint (lib/todolint.js) on
// --body before it looks at the description or the title, writes no file
// when it refuses, and stamps accept: — the sha256 of the three sections —
// on the file it files. A ready entry's measure: has to be unmet when filed;
// a blocked one's need not be.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const lib = require('../lib/todo.js');
const { acceptHash } = require('../lib/todolint.js');
const { main } = require('../scripts/todo.js');
const check = require('../scripts/todo-check.js');
const tmp = require('./tmp.js');

const NOW = new Date(2026, 10, 28, 12, 0).getTime();
const DESC = '現在：the index shows this line. 缺什麼：a reason to keep it. 不補會怎樣：nobody reads the entry.';
const WHY = '來源：session 9a6a429a 的觀察。\n\n';
const RED = 'measure: count-lines lib/a.js >= 5';
const GREEN = 'measure: count-lines lib/a.js >= 1';
const ASK = 'user: docs/a.md 「這樣可以」';
const body = (accept) => WHY + '## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n- ' + accept + '\n\n## 不算完成\n- touch: docs/a.md';
const HEAD = 'fankeel todo: not filed — the body fails the entry lint (lib/todolint.js):';

function root() {
  const dir = tmp('fankeel-todo-new-reason-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}
const args = (dir, state, text) => ['new', '--root', dir, '--label', 'r', '--title', '理由｜測試用', '--description', DESC,
  '--state', state, '--body', text].concat(state === 'blocked' ? ['--group', 'g', '--timing', 'after: x'] : []);
const files = (dir) => fs.readdirSync(path.join(dir, 'docs', 'todo'));

for (const state of ['ready', 'decision']) {
  test('todo.js new refuses a ' + state + ' body in the old 完成條件 form, one violation a line, and writes no file', () => {
    const dir = root();
    const r = main(args(dir, state, WHY + '要做成：一條會被讀到的條目。\n\n完成條件：一個測試紅轉綠。'), NOW);
    assert.equal(r.ok, false);
    const lines = r.text.split('\n');
    assert.equal(lines[0], HEAD);
    assert.ok(lines.length > 1 && lines.slice(1).every((l) => l.startsWith('  ')), r.text);
    assert.deepEqual(files(dir), [], 'no file was written');
  });
}

test('todo.js new files a ready entry whose measure: is unmet, and stamps accept: from the three sections', () => {
  const dir = root();
  const r = main(args(dir, 'ready', body(RED)), NOW);
  assert.equal(r.ok, true, r.text);
  assert.equal(r.text, 'fankeel todo: docs/todo/r-1.md');
  const text = fs.readFileSync(path.join(dir, 'docs', 'todo', 'r-1.md'), 'utf8');
  const m = /^accept: ([0-9a-f]{64})$/m.exec(text);
  assert.ok(m, text);
  assert.equal(m[1], acceptHash(lib.parse(text).body));
  assert.equal(lib.parse(text).state, 'ready');
});

test('todo.js new files a decision entry whose acceptance is a user: line', () => {
  const dir = root();
  const r = main(args(dir, 'decision', body(ASK)), NOW);
  assert.equal(r.ok, true, r.text);
  assert.match(fs.readFileSync(path.join(dir, 'docs', 'todo', 'r-1.md'), 'utf8'), /^accept: [0-9a-f]{64}$/m);
});

test('a ready entry whose measure: is already met is refused; the same body files as blocked', () => {
  const dir = root();
  const r = main(args(dir, 'ready', body(GREEN)), NOW);
  assert.equal(r.ok, false, r.text);
  assert.equal(r.text.split('\n')[0], HEAD);
  assert.deepEqual(files(dir), []);
  const b = main(args(dir, 'blocked', body(GREEN)), NOW);
  assert.equal(b.ok, true, b.text);
  assert.deepEqual(check.check(path.join(dir, 'TODO.md')).problems.map((p) => p.kind), []);
});
```

3. 把 `tests/todo-from.test.js` 整檔換成：

```js
'use strict';

// handoff-upstream §4 and todo-acceptance §2: todo.js new --from <judgement>
// runs the negation match of lib/upstream.js over the entry it just wrote,
// and the entry lint refuses a body that says 判決 without the judgement's
// path, or names the path with no --from for it — dropping --from no longer
// skips the check.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

const NOW = new Date(2026, 10, 28, 12, 0).getTime();
const J108 = 'docs/90-agent/judgements/2026-11-23-j108.md';
const J107 = 'docs/90-agent/judgements/2026-11-23-j107.md';
const HEAD = 'fankeel todo: not filed — the body fails the entry lint (lib/todolint.js):';

function root() {
    const dir = tmp('fankeel-todo-from-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', '90-agent', 'judgements'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
    fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' },
        { path: 'docs/90-agent/judgements', role: 'report' }] }));
    // line 9 is the negation: its keyword is 一題多選, cut at the first 、
    fs.writeFileSync(path.join(dir, J108), [
        '---', 'judged: 2026-11-23T15:12:14.660Z', '---', '',
        '# 108 — 截圖留存重問', '', '## Answer', '',
        '不採用「一題多選、每張圖一個選項」的理由都有行號。', ''].join('\n'));
    // line 5 is the negation: its keyword is data URI
    fs.writeFileSync(path.join(dir, J107), [
        '# 107 — 圖片怎麼留存', '', '## Answer', '',
        '圖不要用「data URI」嵌進頁面。', ''].join('\n'));
    return dir;
}

const sections = (what) => '\n\n## 要做的\n- lib/a.js ' + what + '\n\n## 驗收\n- measure: count-lines lib/a.js >= 5'
    + '\n\n## 不算完成\n- touch: docs/a.md';
const body = (what) => '來源：判決 ' + J108 + '。' + sections(what);
const args = (dir, text, froms) => ['new', '--root', dir, '--label', 'p', '--title', '截圖｜留存',
    '--description', '現在：圖會丟。 缺什麼：留存規則。 不補會怎樣：圖不見。', '--state', 'ready',
    '--body', text].concat(...froms.map((f) => ['--from', f]));
const left = (dir) => fs.readdirSync(path.join(dir, 'docs', 'todo'));

test('an entry that leaves out the judgement\'s negation is refused and removed', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選。'), [J108]), NOW);
    assert.equal(r.ok, false, r.text);
    assert.ok(r.text.split('\n').includes('MISSING: ' + J108 + ':9 「一題多選」'), r.text);
    assert.deepEqual(left(dir), [], 'the file written was removed');
});

test('an entry that names the keyword is filed', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選，不要一題多選。'), [J108]), NOW);
    assert.equal(r.ok, true, r.text);
    assert.equal(r.text, 'fankeel todo: docs/todo/p-1.md');
});

test('an entry that cites the line by judgement number is filed', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選（108:9）。'), [J108]), NOW);
    assert.equal(r.ok, true, r.text);
});

test('--from repeats, and only the judgement left out is listed', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選，不要一題多選。'), [J108, J107]), NOW);
    assert.equal(r.ok, false, r.text);
    const missing = r.text.split('\n').filter((l) => l.startsWith('MISSING: '));
    assert.deepEqual(missing, ['MISSING: ' + J107 + ':5 「data URI」'], r.text);
    assert.deepEqual(left(dir), []);
});

test('a --from that is not there is refused before anything is written', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選，不要一題多選。'), ['docs/90-agent/judgements/nope.md']), NOW);
    assert.equal(r.ok, false, r.text);
    assert.match(r.text, /^fankeel todo: --from docs\/90-agent\/judgements\/nope\.md not found/);
    assert.deepEqual(left(dir), []);
});

test('a body naming the judgement\'s path with no --from is refused, and nothing is written', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選，不要一題多選。'), []), NOW);
    assert.equal(r.ok, false, r.text);
    assert.equal(r.text.split('\n')[0], HEAD);
    assert.deepEqual(left(dir), []);
});

test('a body that says 判決 with no path is refused, with or without a --from', () => {
    const dir = root();
    for (const froms of [[], [J108]]) {
        const r = main(args(dir, '來源：依判決 108 的結論。' + sections('每張圖一題單選，不要一題多選。'), froms), NOW);
        assert.equal(r.ok, false, r.text);
        assert.equal(r.text.split('\n')[0], HEAD);
    }
    assert.deepEqual(left(dir), []);
});
```

4. 在 `tests/todo-gap.test.js`，把第 18 行的 `const BODY = …;` 換成下面的 `bodyFor`，`root()` 在 `mkdirSync(… 'docs', 'todo' …)` 之後加 fixture 的 lib/a.js 與 docs/a.md，`args` 改用 `bodyFor(state)`：

```js
const bodyFor = (state) => '來源：session e84bab35 的觀察。\n\n## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n- '
  + (state === 'decision' ? 'user: docs/a.md 「這樣可以」' : 'measure: count-lines lib/a.js >= 5')
  + '\n\n## 不算完成\n- touch: docs/a.md';
```

   同檔 `root()` 內加的兩行與新的 `args`（`tests/todo-gap.test.js`）：

```js
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
```

   同檔（`tests/todo-gap.test.js`）新的 `args`：

```js
const args = (dir, state, o) => ['new', '--root', dir, '--label', 'gap', '--title', o.title, '--description', o.description,
  '--state', state, '--body', o.body === undefined ? bodyFor(state) : o.body]
  .concat(state === 'blocked' ? ['--group', 'g', '--timing', 'after: x'] : []);
```

   同檔第 107 行（`tests/todo-gap.test.js`）改成：

```js
  assert.match(main(args(dir, 'ready', Object.assign({ body: 'x'.repeat(300) }, bad)), NOW).text, /fails the entry lint/);
```

5. 在 `tests/todo-new-barepath.test.js`，第 16 行的 `BODY` 換成下面這行，並在 `root()` 寫 fixture lib/a.js 的那行之後加一行寫 docs/a.md（`fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');`）：

```js
const BODY = '來源：todo-9 的測試。\n\n## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n- measure: count-lines lib/a.js >= 5\n\n## 不算完成\n- touch: docs/a.md';
```

6. 在 `tests/todo-root-worktree.test.js`，第 20 行的 `BODY` 換成第一段；`project()` 在 `DOCS` 那行之後加第二段；第 64-76 行那個測試在 `fs.writeFileSync(path.join(wt, '.fankeel', 'docs.json'), DOCS);` 之後也加第二段（把 `dir` 換成 `wt`）：

```js
const BODY = '來源：a worktree session filing one entry.\n\n## 要做的\n- lib/a.js one entry in the worktree\n\n## 驗收\n- measure: count-lines lib/a.js >= 5\n\n## 不算完成\n- touch: docs/a.md';
```

   `tests/todo-root-worktree.test.js` 的 fixture 補檔：

```js
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
```

7. 在 `tests/todo-files.test.js`：`project()` 的 `put('docs/a.md', '# a\n');` 之後加 `put('lib/a.js', '// a\n');`；第 97-126 行（`BODY` 與 `new and done …` 測試）整段換成下面，並在檔尾加 closeLines 的測試：

```js
const BODY = 'From session 9a6a429a on 2026-10-02: the generated index was read by nobody and drifted from the files.\n\n'
  + '## 要做的\n- lib/a.js one entry file per deferred thing\n\n## 驗收\n- measure: count-lines lib/a.js >= 5\n\n'
  + '## 不算完成\n- touch: docs/a.md';

test('new writes an entry file and no TODO.md, refusing a missing --body or one the entry lint refuses; done prints every check close refused', () => {
  const dir = project(true);
  lib.migrate(dir, NOW);
  assert.equal(fs.existsSync(path.join(dir, 'TODO.md')), false, 'migrate removed TODO.md');
  const args = ['new', '--root', dir, '--label', 'eps', '--title', '條目｜新的一條',
    '--description', '現在：a new entry. 缺什麼：nothing filed yet. 不補會怎樣：the test has nothing to close.', '--state', 'ready'];
  const bare = main(args, NOW);
  assert.equal(bare.ok, false);
  assert.match(bare.text, /--body <text> is required/);
  const undone = main(args.concat(['--body', 'x'.repeat(400)]), NOW);
  assert.equal(undone.ok, false);
  assert.match(undone.text, /fails the entry lint/);
  const made = main(args.concat(['--body', BODY]), NOW);
  assert.equal(made.ok, true, made.text);
  assert.equal(fs.existsSync(path.join(dir, 'TODO.md')), false, 'add wrote no TODO.md');
  assert.equal(lib.readFolder(dir, 'docs/todo').find((e) => e.id === 'eps-1').body, BODY);

  // Not a repository, so the sha is no commit: close throws, and done says so line by line.
  const shut = main(['done', 'eps-1', '--root', dir, '--sha', 'abcdef1', '--session', 'sess-1'], NOW);
  assert.equal(shut.ok, false, shut.text);
  assert.match(shut.text, /^fankeel todo: not closed eps-1 — every check that did not pass:\n {2}\S/);
  assert.equal(lib.readFolder(dir, 'docs/todo').find((e) => e.id === 'eps-1').state, 'ready', 'a refused close leaves it open');
  assert.equal(main(['done', 'alpha-1', '--root', dir], NOW).ok, false, 'no sha, no close');
  assert.equal(main(['index', '--root', dir], NOW).ok, false, 'index is gone');
});
```

   `tests/todo-files.test.js` 檔尾加：

```js
test('closeLines carries --session, a placeholder when none is known, and ends with the line that stops land', () => {
  const { closeLines } = require('../scripts/record.js');
  const dir = project(true);
  lib.migrate(dir, NOW);
  const filed = { file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x' };
  const lines = closeLines(dir, ['alpha-1'], 'sess-9', filed, '/x/todo.js');
  assert.match(lines.join('\n'), /done alpha-1 --sha <sha> --session sess-9 --root /);
  assert.equal(lines[lines.length - 1],
    'a refused done stops land here: print its lines to the user as they are, and close the entry no other way.');
  assert.match(closeLines(dir, ['alpha-1'], '', filed, '/x/todo.js').join('\n'), / --session <session id> --root /);
});
```

8. Run it and watch it fail:

```
node --test tests/todo-new-reason.test.js tests/todo-from.test.js tests/todo-gap.test.js tests/todo-new-barepath.test.js tests/todo-root-worktree.test.js tests/todo-files.test.js
```

9. Write the minimal implementation. 在 `scripts/todo.js`，`const { resolveRoot } = require('../lib/registry.js');` 之後加：

```js
const { lint, acceptHash } = require('../lib/todolint.js');

// todo-acceptance §2: `<plugin>` in a run: line is this plugin's root, the
// directory above scripts/.
const PLUGIN = path.join(__dirname, '..');

// A refusal with one violation a line, indented, under the head that says
// what was not done.
function refusal(head, lines) {
    return ['fankeel todo: ' + head].concat(lines.map((v) => '  ' + v)).join('\n');
}

// The judgement files a body names by path, as `lint` takes them for
// `froms` where nobody typed --from: `lint --all` and `amend --state` ask an
// entry already filed, whose --from was never recorded.
const JUDGEMENT_PATH = /[A-Za-z0-9_./-]*judgements\/[A-Za-z0-9_.-]+\.md/g;
function judgementPaths(root, body) {
    const out = [];
    for (const m of String(body || '').matchAll(JUDGEMENT_PATH)) {
        const rel = m[0].replace(/^\.\//, '');
        if (!out.includes(rel) && fs.existsSync(path.join(root, rel))) out.push(rel);
    }
    return out;
}

// todo-acceptance §3: the hash of the three sections as the file holds them.
// The hash of the body as the file now holds it — parse trims it, and
// todo-check and close read it the same way.
function hashOnDisk(file) {
    return acceptHash(todo.parse(fs.readFileSync(file, 'utf8')).body);
}
```

10. 在 `scripts/todo.js` 的 `new` 分支，把第 130-133 行（`hasDoneLine` 那段）換成下面，並刪掉第 152 行原本的 `const froms = …;`（下面已宣告，第 154 行的迴圈照用）：

```js
            // todo-acceptance §2: the three sections, their items, the run:
            // and measure: lines run once, and the judgement rule — every
            // judgement the body names has its path and a --from. Before the
            // description, so the body is what a writer fixes first.
            const froms = [].concat(values.from || []).filter((f) => typeof f === 'string' && f)
                .map((f) => f.replace(/\\/g, '/').replace(/^\.\//, ''));
            const said = lint(body, { state, froms, root, plugin: PLUGIN });
            if (said.length) {
                return { text: refusal('not filed — the body fails the entry lint (lib/todolint.js):', said), ok: false };
            }
```

11. 同一分支（`scripts/todo.js`），`const made = todo.add(root, { … });` 整段換成帶 `accept` 的版本：

```js
            // todo-acceptance §3: the hash of the three sections lint passed;
            // done, todo-check and lint compare against it.
            const made = todo.add(root, {
                id: str('id'), label: str('label'), title: str('title'), description: str('description'), state,
                link: str('link'), group: str('group'), timing: str('timing'), body, accept: acceptHash(body.trim()),
                stamp: str('stamp') || (state === 'blocked' || state === 'watch' ? todo.isoDay(at) : ''),
            });
```

12. 在 `scripts/todo.js`，`done` 分支整段換成下面；`FLAGS` 加 `'reason', 'transcript'`；`USAGE` 第二行改成 `'       | done <id> --sha <sha> --session <id> [--disposition done|measured-no-change|abandoned] [--reason <text>] [--transcript <jsonl>] [--record <text> --commits <sha,sha>] | migrate    [--root <dir>]',`：

```js
        if (cmd === 'done') {
            if (!arg) return { text: USAGE, ok: false };
            let shut;
            try {
                shut = todo.close(root, arg, { sha: str('sha'), session: str('session'),
                    disposition: str('disposition'), reason: str('reason'), transcript: str('transcript'),
                    at: str('at') || todo.isoDay(at), record: str('record'),
                    commits: (str('commits') || '').split(',').map((s) => s.trim()).filter(Boolean) });
            } catch (e) {
                // todo-acceptance §4: close throws with one failed check a line;
                // every one is printed, and land stops on it.
                const lines = String((e && e.message) || e).split('\n').filter((l) => l.trim());
                return { text: refusal('not closed ' + arg + ' — every check that did not pass:', lines), ok: false };
            }
            return { text: 'fankeel todo: closed ' + shut.file, ok: true };
        }
```

13. 在 `scripts/record.js` 的 `closeLines`，第 227-231 行換成：

```js
        out.push('  node ' + todoScript + ' done ' + id + ' --sha <sha> --session ' + (session || '<session id>')
            + ' --root ' + projectRoot + ' --record "<一兩句>. 詳見 [任務紀錄](' + link + ')" --commits <sha,sha>');
    }
    if (!out.length) return [];
    // todo-acceptance §4: done checks the work now; a refusal is the user's
    // to read, not a reason to close the entry some other way.
    return ['close now, each with the sha that landed it and the --record link below:'].concat(out,
        ['a refused done stops land here: print its lines to the user as they are, and close the entry no other way.']);
```

14. Run it and watch it pass — 第 8 步同一行指令，另加 `node --test tests/record-todo-close.test.js`（不屬本組，必須照舊綠）。
15. Commit：`feat: todo.js new 跑 lint 並蓋 accept:，done 逐行印 close 的拒絕`。

## Task 2: rewrite、amend --state、--append 擋三段、lint --all、todo-check 重算 accept:

**Components:** none

**Files:**
- Modify: `scripts/todo.js` — 新子指令 `rewrite`、`lint`；`amend` 加 `--state`、`--append` 擋三段、`amend` 後核對 `accept:` 沒變；新 helper `openEntry`、`timingRefusal`
- Modify: `scripts/todo-check.js` — `folderProblems` 對未結條目：沒有 `accept:` 報 `no accept`，雜湊不同報 `accept changed`
- Read: `lib/todolint.js` — `lint`、`acceptHash`（A 組）
- Read: `lib/todo.js` — `parse().accept`、`serialize`（帶 `accept`，B 組）、`amend`、`load`、`isoDay`
- Test: `tests/todo-rewrite.test.js`
- Test: `tests/todo-check-folder.test.js`
- Test: `tests/todo-amend.test.js`

**Interfaces:**
- Consumes: Task 1 的 `PLUGIN`、`refusal(head, lines)`、`judgementPaths(root, body)`、`hashOnDisk(file)`（scripts/todo.js 內）；`lint`、`acceptHash`（A）；`parse(text).accept`、`serialize` 帶 `accept`（B）；`negations(upstream, productText) → [{ file, line, keyword }]`（D，rewrite 帶 `--from` 時照 new 呼叫）
- Produces: `todo.js rewrite <id> --body <file> --why <一句話> [--from <judgement>]... [--state ready|decision|watch|blocked [--group <title> --timing <cond>]]`，成功印 `fankeel todo: rewrote <file>`，失敗 exit 1 逐條印違規；`todo.js amend <id> --state ready|decision`，成功印 `amended: <file>`；`todo.js lint --all | <id>`，印 `fankeel todo lint: <n> entries, <m> failing` 再每條 `<id>: <violation>`，只算未結條目，m > 0 時 exit 1；todo-check 問題種類 `no accept`（detail 開頭 `<id>: open entry has no accept:`）與 `accept changed`

**Dispatch:** implementer, sonnet — 程式與測試全在計畫裡，照抄加跑測試。

1. 先驗 Risk 1：

```
node -e "const {acceptHash}=require('./lib/todolint.js');const b='來源：x。\n\n## 要做的\n- lib/a.js 改\n\n## 驗收\n- user: docs/a.md 「好」\n\n## 不算完成\n- touch: docs/a.md';console.log(acceptHash(b)===acceptHash(b+'\n\n2026-11-28 x'))"
```

   要印 `true`；印 `false` 就停下回報（A 組雜湊把三段後的段落算進去，`--append` 與 `rewrite` 的「驗收改過」行會讓 `accept:` 永遠對不上）。

2. Write the failing test. 新檔 `tests/todo-rewrite.test.js`：

```js
'use strict';

// todo-acceptance §3: the three sections are locked by accept:. rewrite and
// amend --state are the only ways to change them, and both run the entry lint
// again; --append that reads as a section line is refused; lint --all reports
// every open entry; todo-check fails an entry whose sections no longer hash
// to its accept: line.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const { acceptHash } = require('../lib/todolint.js');
const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'todo.js');
const NOW = new Date(2026, 10, 28, 12, 0).getTime();
const DESC = '現在：驗收寫好了。 缺什麼：鎖。 不補會怎樣：done 前被改掉。';
const sections = (accept) => '來源：todo-rewrite 的測試。\n\n## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n- ' + accept
  + '\n\n## 不算完成\n- touch: docs/a.md';
const RED = sections('measure: count-lines lib/a.js >= 5');
const RED9 = sections('measure: count-lines lib/a.js >= 9');
const GREEN = sections('measure: count-lines lib/a.js >= 1');

function root() {
  const dir = tmp('fankeel-todo-rewrite-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}
const file = (dir, id) => path.join(dir, 'docs', 'todo', id + '.md');
const read = (dir, id) => fs.readFileSync(file(dir, id), 'utf8');
const acceptIn = (text) => (/^accept: ([0-9a-f]{64})$/m.exec(text) || [])[1] || '';
const bodyFile = (text) => {
  const f = path.join(tmp('fankeel-todo-rewrite-body-'), 'body.md');
  fs.writeFileSync(f, text);
  return f;
};
function file1(dir, state, body) {
  const r = main(['new', '--root', dir, '--label', 'r', '--title', '驗收｜鎖住', '--description', DESC, '--state', state,
    '--body', body].concat(state === 'watch' ? ['--group', 'g', '--timing', 'if: it recurs'] : []), NOW);
  assert.equal(r.ok, true, r.text);
  return r.text.replace('fankeel todo: docs/todo/', '').replace('.md', '');
}

test('rewrite refuses a body the lint refuses, a missing --why or --body file, and leaves the file as it was', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  const before = read(dir, id);
  const bad = main(['rewrite', id, '--root', dir, '--body', bodyFile('完成條件：x'), '--why', '改寫'], NOW);
  assert.equal(bad.ok, false, bad.text);
  assert.equal(bad.text.split('\n')[0], 'fankeel todo: not rewritten — the body fails the entry lint (lib/todolint.js):');
  assert.match(main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9)], NOW).text, /needs --why/);
  assert.match(main(['rewrite', id, '--root', dir, '--body', path.join(dir, 'nope.md'), '--why', 'x'], NOW).text, /needs --body <file>/);
  assert.equal(read(dir, id), before);
});

test('rewrite writes the new body, a fresh accept: and the 驗收改過 line, and prints rewrote', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  const old = acceptIn(read(dir, id));
  const r = main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9), '--why', '改成九行'], NOW);
  assert.equal(r.ok, true, r.text);
  assert.equal(r.text, 'fankeel todo: rewrote docs/todo/' + id + '.md');
  const text = read(dir, id);
  const e = lib.parse(text);
  assert.ok(e.body.startsWith(RED9), e.body);
  assert.ok(e.body.endsWith('驗收改過：2026-11-28 改成九行'), e.body);
  assert.equal(acceptIn(text), acceptHash(e.body));
  assert.notEqual(acceptIn(text), old);
});

test('rewrite --state reruns the lint as that state: ready with a met measure: is refused, decision with a user: is taken', () => {
  const dir = root();
  const id = file1(dir, 'watch', GREEN);
  const no = main(['rewrite', id, '--root', dir, '--body', bodyFile(GREEN), '--why', '可以做了', '--state', 'ready'], NOW);
  assert.equal(no.ok, false, no.text);
  assert.equal(lib.parse(read(dir, id)).state, 'watch');
  const ask = sections('user: docs/a.md 「這樣可以」');
  const yes = main(['rewrite', id, '--root', dir, '--body', bodyFile(ask), '--why', '寫不出紅的指令', '--state', 'decision'], NOW);
  assert.equal(yes.ok, true, yes.text);
  const e = lib.parse(read(dir, id));
  assert.deepEqual([e.state, e.group, e.timing, e.stamp], ['decision', '', '', '']);
  assert.equal(acceptIn(read(dir, id)), acceptHash(e.body));
  const timed = main(['rewrite', id, '--root', dir, '--body', bodyFile(ask), '--why', '再等', '--state', 'blocked'], NOW);
  assert.equal(timed.ok, false, timed.text);
  assert.match(timed.text, /--state blocked needs --group <title> and --timing on: after: upstream:/);
});

test('amend --state ready reruns the lint: refused while the measure: is met, taken once it is not', () => {
  const dir = root();
  const id = file1(dir, 'watch', GREEN);
  const before = read(dir, id);
  const no = main(['amend', id, '--root', dir, '--state', 'ready'], NOW);
  assert.equal(no.ok, false, no.text);
  assert.equal(no.text.split('\n')[0], 'fankeel todo: not amended — as a ready entry the body fails the entry lint (lib/todolint.js):');
  assert.equal(read(dir, id), before);
  assert.equal(main(['rewrite', id, '--root', dir, '--body', bodyFile(RED), '--why', '五行才算'], NOW).ok, true);
  const yes = main(['amend', id, '--root', dir, '--state', 'ready'], NOW);
  assert.equal(yes.ok, true, yes.text);
  const e = lib.parse(read(dir, id));
  assert.deepEqual([e.state, e.group, e.timing, e.stamp], ['ready', '', '', '']);
  assert.equal(acceptIn(read(dir, id)), acceptHash(e.body));
  assert.match(main(['amend', id, '--root', dir, '--state', 'blocked'], NOW).text, /--state takes ready or decision/);
  assert.match(main(['amend', id, '--root', dir, '--state', 'ready', '--append', 'x'], NOW).text, /--state goes alone/);
});

test('--append that reads as a section line is refused; a plain one and a --timing keep accept: matching', () => {
  const dir = root();
  const id = file1(dir, 'watch', GREEN);
  const before = read(dir, id);
  for (const text of ['## 驗收 - run: node scripts/x.js', 'run: node --test tests/a.test.js', '另外 skip: tests/a.test.js']) {
    const r = main(['amend', id, '--root', dir, '--append', text], NOW);
    assert.equal(r.ok, false, text);
    assert.match(r.text, /reads as a line of ## 要做的／## 驗收／## 不算完成/);
    assert.equal(read(dir, id), before, text);
  }
  assert.equal(main(['amend', id, '--root', dir, '--append', '又看了一次，還沒發生。'], NOW).ok, true);
  assert.equal(main(['amend', id, '--root', dir, '--timing', 'if: it recurs twice'], NOW).ok, true);
  const text = read(dir, id);
  assert.equal(acceptIn(text), acceptHash(lib.parse(text).body));
});

test('lint --all counts open entries only, names each failing one, and exits 1', () => {
  const dir = root();
  file1(dir, 'ready', RED);
  lib.add(dir, { id: 'old-1', label: 'old', title: '舊格式｜還沒改', description: DESC, state: 'decision', body: '完成條件：x' });
  lib.add(dir, { id: 'shut-1', label: 'old', title: '關了｜不算', description: DESC, state: 'ready', body: '完成條件：x' });
  lib.close(dir, 'shut-1', { sha: 'abcdef1', at: '2026-11-01' });
  const r = main(['lint', '--all', '--root', dir], NOW);
  assert.equal(r.ok, false, r.text);
  const lines = r.text.split('\n');
  assert.equal(lines[0], 'fankeel todo lint: 2 entries, 1 failing');
  assert.ok(lines.slice(1).length > 0 && lines.slice(1).every((l) => l.startsWith('old-1: ')), r.text);
  assert.ok(lines.includes('old-1: no accept: line — file it with todo.js new, or todo.js rewrite <id> --body <file> --why <一句話>'), r.text);
  const one = main(['lint', 'r-1', '--root', dir], NOW);
  assert.equal(one.text, 'fankeel todo lint: 1 entries, 0 failing');
  assert.equal(one.ok, true);
  const run = spawnSync(process.execPath, [SCRIPT, 'lint', '--all', '--root', dir], { encoding: 'utf8' });
  assert.equal(run.status, 1, run.stdout + run.stderr);
});

test('lint --all reports an accept: that no longer matches the sections', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  fs.writeFileSync(file(dir, id), read(dir, id).replace('>= 5', '>= 6'));
  const r = main(['lint', '--all', '--root', dir], NOW);
  assert.equal(r.ok, false, r.text);
  assert.ok(r.text.split('\n').includes(id + ': accept: does not match ## 要做的／## 驗收／## 不算完成 — they were edited by hand;'
    + ' change them with todo.js rewrite'), r.text);
});
```

   注意：`lib.close(dir, 'shut-1', …)` 在 B 組新 close 下會 throw（sha 不存在）。那一行改成直接寫檔 — 用下面這段取代 `lib.add(… 'shut-1' …)` 與 `lib.close(…)` 兩行（`tests/todo-rewrite.test.js`）：

```js
  fs.writeFileSync(file(dir, 'shut-1'), lib.serialize({ label: 'old', title: '關了｜不算', description: DESC, state: 'done',
    link: '', group: '', timing: '', stamp: '', done: { at: '2026-11-01', sha: 'abcdef1', disposition: 'done', session: '' },
    body: '完成條件：x' }));
```

3. 在 `tests/todo-check-folder.test.js` 檔尾加：

```js
// todo-acceptance §3: an open entry's three sections hash to its accept:
// line; edited by hand they do not, and an open entry with no accept: at all
// is the old format — both fail todo-check.
test('an open entry with no accept: is no accept; one whose sections no longer hash to it is accept changed', () => {
  const dir = root();
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
  const LOCKED = '來源：todo-check 的測試，一條三段的條目。\n\n## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n'
    + '- user: docs/a.md 「這樣可以」\n\n## 不算完成\n- touch: docs/a.md';
  const made = require('../scripts/todo.js').main(['new', '--root', dir, '--label', 'a', '--title', '條目｜鎖住',
    '--description', GAP('locked one'), '--state', 'decision', '--body', LOCKED]);
  assert.equal(made.ok, true, made.text);
  assert.deepEqual(kinds(dir), []);
  lib.add(dir, { label: 'b', title: '條目｜舊格式', description: GAP('old one'), state: 'decision', body: BODY });
  const old = problems(dir);
  assert.deepEqual(old.map((p) => p.file + ' ' + p.kind), ['docs/todo/b-1.md no accept']);
  assert.ok(old[0].detail.startsWith('b-1: open entry has no accept:'), old[0].detail);
  fs.unlinkSync(path.join(dir, 'docs', 'todo', 'b-1.md'));
  const f = path.join(dir, 'docs', 'todo', 'a-1.md');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('「這樣可以」', '「隨便」'));
  assert.deepEqual(problems(dir).map((p) => p.file + ' ' + p.kind), ['docs/todo/a-1.md accept changed']);
  assert.match(problems(dir)[0].detail, /todo\.js rewrite/);
  assert.equal(check.main(['--root', dir]).ok, false);
});
```

   同檔（`tests/todo-check-folder.test.js`）既有的條目要帶 `accept`，否則都會多一條 `no accept`：在 `const tmp = require('./tmp.js');` 之後加下面的 `add`，把第 41-160 行的 `lib.add(` 全換成 `add(` — 第 67 行（`a-3`）與第 136 行（之後被 `lib.close` 的 `a-1`）除外，那兩條照舊不帶 `accept`，B 組 close 才走舊路；第 143-145 行 `put` 的預設欄位加 `accept: acceptHash(BODY)`：

```js
const { acceptHash } = require('../lib/todolint.js');
// An open entry filed with the accept: todo.js new would give it (todo-acceptance §3).
const add = (dir, fields) => lib.add(dir, Object.assign({ accept: acceptHash(fields.body || '') }, fields));
```

4. 在 `tests/todo-amend.test.js`，第 104 行之後（`no id, no amend` 那行之後、同一個測試內）加：

```js
  assert.match(amend(dir, 'wait-1', ['--state', 'someday']).text, /--state takes ready or decision/);
  assert.match(amend(dir, 'shut-1', ['--state', 'ready']).text, /shut-1 is already done/);
```

5. Run it and watch it fail:

```
node --test tests/todo-rewrite.test.js tests/todo-check-folder.test.js tests/todo-amend.test.js
```

6. Write the minimal implementation. 在 `scripts/todo.js`，Task 1 加的 `hashOnDisk` 之後加：

```js
// An open entry as rewrite and amend --state take it: the file, its text
// before the change (to put back), and its fields; or why it cannot change.
function openEntry(root, id) {
    if (!todo.ID.test(String(id || ''))) return { refused: 'fankeel todo: "' + id + '" is not a lowercase kebab id' };
    const folder = todo.folderOf(root);
    if (!folder) return { refused: 'fankeel todo: no todo folder under ' + root };
    const file = folder + '/' + id + '.md';
    const full = path.join(root, file);
    if (!fs.existsSync(full)) return { refused: 'fankeel todo: no entry ' + id + ' in ' + folder };
    const before = fs.readFileSync(full, 'utf8');
    const entry = todo.parse(before);
    if (entry.state === 'done') return { refused: 'fankeel todo: ' + id + ' is already done; only an open entry changes' };
    return { file, path: full, before, entry };
}

// The fields a state change leaves: ready and decision carry no timing;
// blocked and watch carry the --group and --timing given, stamped today.
const TIMED_KIND = { blocked: /^(on|after|upstream):\s*\S/i, watch: /^if:\s*\S/i };
function timingRefusal(state, group, timing) {
    if (!TIMED_KIND[state]) return null;
    if (group && TIMED_KIND[state].test(timing)) return null;
    return 'fankeel todo: --state ' + state + ' needs --group <title> and --timing '
        + (state === 'blocked' ? 'on: after: upstream:' : 'if:') + ' — what it waits for';
}

// todo-acceptance §3: an --append that reads as a heading or an item of the
// three sections is the back door rewrite closes.
const SECTION_TEXT = /##\s*(?:要做的|驗收|不算完成)|(?:^|\s)(?:run|measure|user|touch|limit|skip):\s|(?:^|\n)\s*- /;
```

7. 在 `scripts/todo.js`：`FLAGS` 再加 `'why'`；`options.all = { type: 'boolean' };` 加在 `options.from = …` 之後；`USAGE` 第三行換成下面兩行：

```js
    '       | amend <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>] | amend <id> --state ready|decision',
    '       | rewrite <id> --body <file> --why <一句話> [--from <judgement>]... [--state ready|decision|watch|blocked --group --timing] | lint --all | lint <id>',
```

8. 在 `scripts/todo.js` 的 `amend` 分支，`if (!todo.ID.test(arg)) …` 那行之後加 `--state` 與 `--append` 的檢查：

```js
            const toState = str('state');
            if (toState) {
                if (['timing', 'group', 'stamp', 'append'].some((k) => str(k))) {
                    return { text: 'fankeel todo: --state goes alone; amend the timing, group, stamp or append in a second call', ok: false };
                }
                if (!['ready', 'decision'].includes(toState)) {
                    return { text: 'fankeel todo: --state takes ready or decision — not "' + toState + '"; to wait again, todo.js rewrite'
                        + ' <id> --body <file> --why <一句話> --state blocked|watch --group <title> --timing <cond>', ok: false };
                }
                const open = openEntry(root, arg);
                if (open.refused) return { text: open.refused, ok: false };
                if (open.entry.accept !== acceptHash(open.entry.body)) {
                    return { text: 'fankeel todo: not amended — ' + arg + ': accept: is ' + (open.entry.accept ? 'not the hash of its three sections' : 'missing')
                        + '; lock it first with todo.js rewrite <id> --body <file> --why <一句話> --state ' + toState, ok: false };
                }
                const said = lint(open.entry.body, { state: toState, froms: judgementPaths(root, open.entry.body), root, plugin: PLUGIN });
                if (said.length) {
                    return { text: refusal('not amended — as a ' + toState + ' entry the body fails the entry lint (lib/todolint.js):', said), ok: false };
                }
                fs.writeFileSync(open.path, todo.serialize(Object.assign({}, open.entry, { state: toState, group: '', timing: '', stamp: '' })));
                return { text: 'amended: ' + open.file, ok: true };
            }
            if (str('append') && SECTION_TEXT.test(str('append'))) {
                return { text: 'fankeel todo: not amended — --append "' + str('append') + '" reads as a line of ## 要做的／## 驗收／## 不算完成;'
                    + ' those change only through todo.js rewrite <id> --body <file> --why <一句話>', ok: false };
            }
```

9. 同一分支（`scripts/todo.js`），`const made = todo.amend(…);` 之後、`const found = checkFile(…)` 之前加：

```js
            // serialize carries accept: through; a change that moves the hash
            // wrote into the three sections.
            const kept = todo.parse(made.before).accept;
            if (kept && hashOnDisk(made.path) !== kept) {
                fs.writeFileSync(made.path, made.before);
                return { text: 'fankeel todo: not amended — the change lands inside ## 要做的／## 驗收／## 不算完成 and accept:'
                    + ' would no longer match; change those with todo.js rewrite', ok: false };
            }
```

10. 在 `scripts/todo.js`，`if (cmd === 'migrate')` 之前加 `rewrite` 與 `lint` 兩個分支：

```js
        if (cmd === 'rewrite') {
            if (!arg) return { text: USAGE, ok: false };
            const why = str('why').replace(/\s+/g, ' ').trim();
            if (!why) return { text: 'fankeel todo: rewrite needs --why <一句話> — the reason the acceptance changes, kept in the body', ok: false };
            const src = str('body') ? path.resolve(str('body')) : '';
            if (!src || !fs.existsSync(src) || !fs.statSync(src).isFile()) {
                return { text: 'fankeel todo: rewrite needs --body <file> — the whole new body, read from that file', ok: false };
            }
            const open = openEntry(root, arg);
            if (open.refused) return { text: open.refused, ok: false };
            const state = str('state') || open.entry.state;
            if (!['ready', 'decision', 'blocked', 'watch'].includes(state)) {
                return { text: 'fankeel todo: --state is ready, decision, blocked or watch — not "' + state + '"', ok: false };
            }
            const timed = state === 'blocked' || state === 'watch';
            const group = timed ? (str('group') || (state === open.entry.state ? open.entry.group : '')) : '';
            const timing = timed ? (str('timing') || (state === open.entry.state ? open.entry.timing : '')).replace(/\.$/, '') : '';
            const timingSaid = timingRefusal(state, group, timing);
            if (timingSaid) return { text: timingSaid, ok: false };
            const froms = [].concat(values.from || []).filter((f) => typeof f === 'string' && f)
                .map((f) => f.replace(/\\/g, '/').replace(/^\.\//, ''));
            const upstream = [];
            for (const f of froms) {
                const abs = path.resolve(root, f);
                if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
                    return { text: 'fankeel todo: --from ' + f + ' not found — the judgement this entry is opened from', ok: false };
                }
                upstream.push(judgementOf(root, abs));
            }
            const fresh = fs.readFileSync(src, 'utf8').trim();
            const said = lint(fresh, { state, froms, root, plugin: PLUGIN });
            if (said.length) return { text: refusal('not rewritten — the body fails the entry lint (lib/todolint.js):', said), ok: false };
            const body = fresh + '\n\n驗收改過：' + todo.isoDay(at) + ' ' + why;
            const stamp = timed ? (state === open.entry.state && open.entry.stamp ? open.entry.stamp : todo.isoDay(at)) : '';
            fs.writeFileSync(open.path, todo.serialize(Object.assign({}, open.entry, { state, group, timing, stamp, body, accept: acceptHash(body) })));
            const found = checkFile(root, open.file, 'todo');
            if (found.length) {
                fs.writeFileSync(open.path, open.before);
                return { text: refusal('not rewritten — the body names what the tree does not have:', found.map((f) => f.tag + ': ' + f.what)), ok: false };
            }
            if (upstream.length) {
                const { negations } = require('../lib/upstream.js');
                const missed = negations(upstream, fs.readFileSync(open.path, 'utf8'));
                if (missed.length) {
                    fs.writeFileSync(open.path, open.before);
                    return { text: ['fankeel todo: not rewritten — the entry leaves out what the judgement forbids:']
                        .concat(missed.map((m) => 'MISSING: ' + m.file + ':' + m.line + ' 「' + m.keyword + '」')).join('\n'), ok: false };
                }
            }
            return { text: 'fankeel todo: rewrote ' + open.file, ok: true };
        }
        if (cmd === 'lint') {
            if (values.all !== true && !arg) return { text: USAGE, ok: false };
            const loaded = todo.load(root, at);
            if (!loaded || loaded.mode !== 'folder') return { text: 'fankeel todo lint: no todo folder under ' + root, ok: false };
            // Open entries only: a done one is history and keeps the format it closed with.
            const open = loaded.all.filter((e) => e.state !== 'done' && (values.all === true || e.id === arg));
            if (!open.length && values.all !== true) return { text: 'fankeel todo lint: no open entry ' + arg, ok: false };
            const lines = [];
            let failing = 0;
            for (const e of open) {
                const said = lint(e.body, { state: e.state, froms: judgementPaths(root, e.body), root, plugin: PLUGIN });
                const kept = e.accept;
                if (!kept) said.push('no accept: line — file it with todo.js new, or todo.js rewrite <id> --body <file> --why <一句話>');
                else if (kept !== acceptHash(e.body)) {
                    said.push('accept: does not match ## 要做的／## 驗收／## 不算完成 — they were edited by hand; change them with todo.js rewrite');
                }
                if (said.length) failing++;
                for (const v of said) lines.push(e.id + ': ' + v);
            }
            return { text: ['fankeel todo lint: ' + open.length + ' entries, ' + failing + ' failing'].concat(lines).join('\n'), ok: failing === 0 };
        }
```

11. 在 `scripts/todo-check.js`，第 59 行 `} = require('../lib/todo.js');` 之後加：

```js
const { acceptHash } = require('../lib/todolint.js');
```

12. 在 `scripts/todo-check.js` 的 `folderProblems`，第 334 行（`claimProblems` 那行）之後加：

```js
        // todo-acceptance §3: an open entry is locked by accept:. None is the
        // old format, which close's old path would take; a different hash is
        // a hand edit, caught here because the suite runs this.
        if (e.state !== 'done') {
            if (!e.accept) {
                on(e.file, 'no accept', e.id + ': open entry has no accept: — it predates the three sections or lost the line.'
                    + ' Write them and lock them with `todo.js rewrite <id> --body <file> --why <一句話>`; `todo.js lint <id>` says what the body lacks.');
            } else if (e.accept !== acceptHash(e.body)) {
                on(e.file, 'accept changed', 'the hash of ## 要做的／## 驗收／## 不算完成 is not its accept: line — they were edited by hand'
                    + ' after todo.js filed them. Put them back, or change them with `todo.js rewrite <id> --body <file> --why <一句話>`.');
            }
        }
```

13. Run it and watch it pass — 第 5 步同一行指令，另加 `node --test tests/todo-check.test.js`（手寫 TODO.md 模式，不屬本組，必須照舊綠）。tests/todo-check-gap 等用舊格式未結條目的測試會紅，見 notes 檔，不在本組修。
14. Commit：`feat: todo.js rewrite／amend --state／lint --all，todo-check 重算 accept:`。

## Task 3: reference/todo.md 與 todo-writer 改寫成三段

**Components:** none

**Files:**
- Modify: `docs/90-agent/reference/todo.md` — body 段、new／amend／rewrite／lint／done 的說明、todo-check 清單改成三段與 `accept:`
- Modify: `agents/fankeel-todo-writer.md` — 第 3 步的 body 範例與規則改成三段
- Read: `scripts/todo.js` — Task 1、2 印的訊息原文，文件照抄
- Read: `scripts/docs-check.js` — 驗 reference 頁與 agents 檔裡的路徑、符號
- Test: `tests/todo-reference-wording.test.js`
- Test: `tests/todo-gap-wording-a.test.js`

**Interfaces:**
- Consumes: Task 1、2 的指令形狀與訊息：`not filed — the body fails the entry lint (lib/todolint.js):`、`fankeel todo: rewrote <file>`、`fankeel todo lint: <n> entries, <m> failing`、`accept changed`
- Produces: none

**Dispatch:** implementer, sonnet — 文字全在計畫裡，照抄加跑測試。

1. Write the failing tests. `tests/todo-reference-wording.test.js` 整檔換成：

```js
'use strict';

// The reference page describes todo.js new and todo-check as they now behave:
// the body carries ## 要做的, ## 驗收 and ## 不算完成, the acceptance is locked
// by accept:, and length is only a warning. registry.md is not this group's
// page and still says 「完成條件：」.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = (name) => fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', name), 'utf8');
const writer = () => fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-todo-writer.md'), 'utf8');

test('todo.md no longer says the body has a floor that refuses or fails', () => {
  const text = page('todo.md').replace(/\s+/g, ' ');
  assert.ok(!text.includes('still has a floor (at least 200 characters'));
  assert.ok(!text.includes('carries a body of at least 200 characters'));
  assert.ok(!text.includes('refuses an entry with no `--body` or one under 200'));
  assert.ok(!text.includes('an open entry whose body is under 200 characters;'));
  assert.match(text, /warning/);
});

test('todo.md states the three sections, the three acceptance kinds and the lock', () => {
  const text = page('todo.md').replace(/\s+/g, ' ');
  for (const s of ['`## 要做的`', '`## 驗收`', '`## 不算完成`', '`run:`', '`measure:`', '`user:`', '`touch:`', '`limit:`', '`skip:`',
    '`accept:`', 'todo.js rewrite', 'todo.js lint --all', '`accept changed`', 'amend <id> --state ready', '驗收改過：']) {
    assert.ok(text.includes(s), s);
  }
  assert.ok(!text.includes('a line beginning 「完成條件：」'), 'the old done line is still described');
});

test('the todo writer files a three-section body and knows ready needs a red run', () => {
  const text = writer().replace(/\s+/g, ' ');
  for (const s of ['## 要做的', '## 驗收', '## 不算完成', 'run:', 'user:', '--from']) assert.ok(text.includes(s), s);
  assert.ok(!text.includes('完成條件：<the test or check that shows it done>'), 'the old body is still the example');
});

test('registry.md asks the implementer for the 完成條件 line, not 200 characters', () => {
  const text = page('registry.md').replace(/\s+/g, ' ');
  assert.ok(!text.includes('with a body of at least 200 characters saying where it came from'));
  assert.ok(text.includes('「完成條件：」'));
});
```

2. 在 `tests/todo-gap-wording-a.test.js`，第 47 行換成：

```js
  assert.ok(text.includes('`## 驗收`'));
```

3. Run it and watch it fail:

```
node --test tests/todo-reference-wording.test.js tests/todo-gap-wording-a.test.js
```

4. Write the minimal implementation. 在 `docs/90-agent/reference/todo.md`：frontmatter 的 `last_verified:` 改成 `2026-11-28`，`source_of_truth:` 改成 `lib/todo.js, lib/todolint.js, scripts/todo.js, scripts/todo-check.js`；第 41-42 行（`A body under 200 characters …` 到 `… 「完成條件：」 line instead.`）換成：

```md
entry: token use is not a reason to shorten it into text nobody can read. A body under 200 characters is a `thin body` warning in `todo-check`, not a failure; what
`todo.js new` refuses is a body without the three sections below.
```

5. 同檔（`docs/90-agent/reference/todo.md`）第 46-51 行（`Every entry that is not `done` carries a body in` 到第 3 點結束）換成：

```md
Every entry that is not `done` carries a body: first where it came from — the
incident, the session or the sha that raised it — so that a reader weeks later
need not go to git for the reason; then three headings, each with at least one
`- ` item (`lib/todolint.js`):

1. `## 要做的` — each item opens with a repository path, then what changes
   there. A path not yet on disk says （新檔） and its parent directory exists.
   `package.json`, `CHANGELOG.md`, files under `.claude-plugin/`,
   `docs/90-agent/todo/` and `docs/90-agent/records/` do not count.
2. `## 驗收` — each item opens with one of three kinds, and there is no fourth:
   `run: <command>` is red before the work and green after; `measure: <command>
   <op> <number>`, `op` one of `<=`, `>=`, `<`, `>`, `==`, reads only the number
   printed; `user: <page or file> 「<what the user says>」` is found in the
   session's transcript at done. A command is split into argv and never run
   through a shell: `;`, `&`, `|`, a backtick, `$(`, `>`, `<` and `..` are
   refused, and it opens with `node --test <a file under tests/>`,
   `node scripts/<file>`, `node <plugin>/scripts/<file>`,
   `npx vitest run <file>`, `count-bytes <path>`, `count-lines <path>` or
   `count-matches <text> <path>` — the last three counted in JS, on Windows too.
   A ready entry's `run:` has to be red and its `measure:` unmet when it is
   filed: an acceptance already green proves nothing. A decision entry carries
   at least one `user:`; a blocked or watch entry's commands are run red only
   when it turns ready.
3. `## 不算完成` — each item is `touch: <path>` (the done commits do not change
   it), `limit: <path>` (no number in it grows) or `skip: <path>` (no `.skip`,
   `.todo`, `skip:` or `--no-verify` added, no `test(` or `it(` removed); no
   prose item.

A body that says 判決 names every judgement it means by its path under
`docs/90-agent/judgements/`, and `todo.js new` takes a `--from` for each.

Once filed, the sha256 of the three sections is the frontmatter `accept:`
line. `todo.js done`, `todo.js lint` and `todo-check` recompute it, so an edit
by hand is refused there; the one way to change the acceptance is
`todo.js rewrite`, which appends `驗收改過：<date> <why>` to the body.
```

6. 同檔（`docs/90-agent/reference/todo.md`）表格 `done` 列之後加一列：

```md
| `accept` | an open entry only: the sha256 of its `## 要做的`, `## 驗收` and `## 不算完成`, written by `todo.js new`, `rewrite` and `amend --state` |
```

7. 同檔（`docs/90-agent/reference/todo.md`）第 97 行的 `It refuses an entry with no `--body`, a ready or decision entry whose body has no line beginning 「完成條件：」, and one that` 換成下面這行（後面的 `scripts/docs-check.js` 句子照舊）：

```md
  deletes the file; a `--from` path that does not exist is refused as not found. It refuses an entry with no `--body`, a body `lib/todolint.js` refuses — printed `not filed — the body fails the entry lint (lib/todolint.js):` and one violation a line — and one that
```

   並把第 96 行起的 `deletes the file; a `--from` path that does not exist is refused as not found.` 從原句刪掉（已併入上行）。

8. 同檔（`docs/90-agent/reference/todo.md`）`amend` 那一條（第 104-114 行）結尾之後加兩條：

```md
  `--append` that reads as a heading or an item of the three sections, or a
  change that moves the `accept:` hash, is refused.
  `node scripts/todo.js amend <id> --state ready` (or `decision`) runs the
  entry lint again as that state — a ready entry's `run:` red now — and drops
  `group`, `timing` and `stamp`; it goes alone, with no other flag.
- `node scripts/todo.js rewrite <id> --body <file> --why <一句話>`, with
  `--from <judgement>` (repeatable) and `--state ready|decision|blocked|watch`
  (`--group` and `--timing` for the last two), is the one way to change the
  three sections: it runs the entry lint on the new body as that state,
  writes it with a fresh `accept:` and a closing `驗收改過：<date> <why>` line,
  and prints `fankeel todo: rewrote <file>`; refused, it exits 1 with one
  violation a line and leaves the file as it was.
- `node scripts/todo.js lint --all` (or `lint <id>`) runs the entry lint over
  every open entry and checks its `accept:`, printing
  `fankeel todo lint: <n> entries, <m> failing` and then `<id>: <violation>`
  per line; it exits 1 when any fails. Done entries are not counted.
```

9. 同檔（`docs/90-agent/reference/todo.md`）`record.js write` 那一條（第 120-127 行）的 `run it with the sha that landed the work.` 之後加：

```md
  `done` checks the work (`close`, `lib/todo.js`): the sha, the paths
  changed, every `run:` green and red on the base, every `measure:`, and every
  `user:` in the session's transcript. A refusal prints
  `not closed <id> — every check that did not pass:` and one check a line;
  land stops there and shows the user those lines.
```

10. 同檔（`docs/90-agent/reference/todo.md`）todo-check 段的 `an open entry's `count:` or `refs:` line the tree no longer agrees with;` 之後插入：

```md
an open entry with no `accept:` line (`no accept`), or whose three sections no longer hash to it (`accept changed`);
```

11. 在 `agents/fankeel-todo-writer.md`：frontmatter `last_verified:` 改成 `2026-11-28`；第 34-41 行（`todo.js new` 範例到 `` `\n` is not a line break … `` 段落結尾）換成：

```md
   `node <plugin>/scripts/todo.js new --root <root> --label <one word, the area> --title "<對象>｜<狀態>" --description "現在：<what happens now> 缺什麼：<what is missing> 不補會怎樣：<what breaks if left>" --state <ready|decision> --body "<來源：stage, task, path:line>

## 要做的
- <path> <the change there>

## 驗收
- run: node --test tests/<file>.test.js

## 不算完成
- touch: <a file the fix must not change>"`

   `--body` is one quoted string spanning lines: press a real line break
   inside the quotes. `\n` is not a line break — the shell passes it as a
   backslash and an n, and `todo.js new` refuses the body.

   Each `## 要做的` item opens with a repository path. Each `## 驗收` item is
   `run: <command>`, `measure: <command> <op> <number>` or
   `user: <page or file> 「<what the user says>」` — nothing else, and a
   command is `node --test <tests/ file>`, `node scripts/<file>`,
   `count-lines <path>` and the rest of the list in
   [reference/todo.md](../docs/90-agent/reference/todo.md). For `ready`, every
   `run:` must fail now and every `measure:` be unmet now — `todo.js new` runs
   them. When you cannot name such a command, file `decision` with one
   `user:` line instead of a command that proves nothing. Each `## 不算完成`
   item is `touch:`, `limit:` or `skip:` with a path.
```

12. 同檔（`agents/fankeel-todo-writer.md`）第 54-57 行（`When the problem cites a judgement …` 段）換成：

```md
   When the problem cites a judgement (a `judgements/*.md` path), write that
   path in the body and add `--from <that path>` to `todo.js new`, once per
   judgement; a body that says 判決 without the path, or names it with no
   `--from`, is refused. Each `MISSING: <path>:<line> 「<keyword>」` it prints
   is a rule the body left out: put it in the body, citing that `path:line`,
   and run it once more.
```

13. Run it and watch it pass — 第 3 步同一行指令，另加 `node --test tests/todo-plain-rule.test.js tests/agents.test.js tests/todo-root-worktree.test.js` 與 `node scripts/docs-check.js`（後者對 reference 頁與 agents 檔的路徑、符號），全部要綠。
14. Commit：`docs: reference/todo.md 與 todo-writer 改寫成三段驗收`。

## Coverage

| promise | task |
|---|---|
| 「完成條件：」那一行由 `## 驗收` 取代；docs/90-agent/reference/todo.md 與 agents/fankeel-todo-writer.md 改寫成三段。 | Task 3（`new` 不再認「完成條件：」在 Task 1） |
| body 出現「判決」兩個字或 `docs/90-agent/judgements/` 下的路徑，就要求每一份被提到的判決都有路徑，而且有對應的 `--from`。 | Task 1 — 規則本身在 A 組 `lint`；本任務把 `--from` 交給 `lint`，測試反轉「不帶 --from 也收」 |
| `todo.js done` 先重算三段的 sha256，跟 `accept:` 不同就拒絕：done 前手改驗收的那份不收。 | Task 1 — 比對在 B 組 `close`；本任務蓋 `accept:`、把 `close` 的拒絕逐行印出 |
| `node scripts/todo-check.js` 對每條未結條目重算，不同就紅；suite 跑 todo-check，所以手改會在 suite 被抓到。 | Task 2 — 沒有 `accept:` 的未結條目也紅（`no accept`，index 共用介面「todo-check 的舊格式旗標」） |
| 要改驗收只有一條路：新子指令 `todo.js rewrite <id> --body <file> --why <一句話>`。它重跑第 2 節整套 lint（含 ready 的「必須紅」），通過才寫入新 `accept:`，並在 body 末尾追加一行 `驗收改過：<日期> <why>`。state 改成 ready 也只能經 `todo.js amend <id> --state ready`，它同樣重跑 lint。 | Task 2 |
| 現有 `amend` 的 `--timing/--group/--stamp/--append` 不碰三段，照舊；`--append` 寫到三段裡面就拒絕。 | Task 2 |
| land 的 record.js closeLines（scripts/record.js:211）照舊印 done 指令，但要加上 `--session`；done 被拒時 land 停下、把訊息印給使用者，不另開路。 | Task 1 — `--session` 已在 scripts/record.js:227；本任務補 session 空時的佔位與停止行；land 技能本身不屬任何組（notes） |
| tests/todo-rewrite.test.js（新檔）：`rewrite` 重跑 lint、更新 `accept:`、追加「驗收改過」；`amend --state ready` 重跑 lint；`--append` 寫進三段被拒。 | Task 2 |
| `node scripts/todo.js lint --all` exit 0，72 條全過；`node scripts/todo-check.js` 綠。 | Task 2 提供指令；72 條全過是 E 組 |
