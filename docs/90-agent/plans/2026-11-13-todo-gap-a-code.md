---
status: design-intent
last_verified: 2026-11-13
---

# TODO 缺口 A 組：寫入端與顯示 Implementation Plan

**Goal:** `lib/todo.js` 匯出 `GAP_MARKERS`、`gapOf`、`barTitle`，`todo.js new` 拒絕沒有三段式 description 或「對象｜狀態」標題的條目，station 面板把三段拆成三行，orient 的「待決定」行改印 `[id] title`。
**Architecture:** 格式的判斷只在 `lib/todo.js` 一處（`gapOf`、`barTitle`），寫入端（`scripts/todo.js new`）、station 資料（`lib/station.js` `todoOf` 的 `gap` 欄位）和 C 組的 todo-check 都呼叫它；`lib/todo.js` 的 `add` 本身不檢查格式，因為 `migrate` 和 station 的「記成 TODO」也經過它，station 那條路由 C 組的 todo-check error 擋。顯示端只讀 `todoOf` 已經拆好的 `gap`，不在瀏覽器裡再拆一次。
**Tech Stack:** Node >=22.13（package.json `engines`），只用 `node:` 內建模組；station 前端是不經打包的 vanilla JS（`assets/station/*.js`，`tests/station-module.js` 在 vm 裡跑）。
**Spec:** [2026-11-13-todo-gap-design.md](2026-11-13-todo-gap-design.md)

索引：[2026-11-13-todo-gap-index.md](2026-11-13-todo-gap-index.md)（A 組；本組產出 `GAP_MARKERS`、`gapOf`、`barTitle`，形狀照索引的 `## 共用介面`）。

## Global Constraints

- Node 版本下限 `>=22.13`（package.json `engines.node`）。
- 不加任何依賴：package.json 沒有 `dependencies` 也沒有 `devDependencies`，只用 `node:` 內建模組。
- 測試一律 `node --test <file>`，實作者只跑自己任務的測試檔；整套（`suite.js --fast`）由派工端在 commit 一組前跑。
- commit 訊息符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- 標題寬度上限 `MAX_TITLE_WIDTH = 28`（lib/todo.js:108），CJK 一字算 2 欄；「對象｜狀態」的 `｜`（U+FF5C）也算 2 欄。
- `ready`、`decision` 條目的 `--body` 仍要有行首 `完成條件：`（scripts/todo.js:53-56），`--body` 仍必填（scripts/todo.js:49-52）。
- station 模組的每個 CJK 字串都要是 `loc('<key>', '<中文>')`，key 在模組自己的 `EN` 表有不含 CJK 的英文，`EN` 每個 key 都有人用（`stringsLeft`，tests/station-module.js:37-60；tests/station-project-redesign.test.js:109 斷言結果是 `[]`）。
- 所有路徑都在 worktree `F:/ymlab/fankeel/.fankeel/worktrees/e84bab35` 裡。

## Risks

- 測試目錄裡還有別的測試用平的 title／description 呼叫 `todo.js new` 並期待成功，加上檢查後會紅 — Task 1 — 動手前先跑 `grep -rn "'new', '--root'" tests/` 與 `grep -rn "main(\['new'" tests/`，context 記錄只有 tests/todo-files.test.js 與 tests/todo-new-reason.test.js；出現第三個檔就停下回報（它不在本組 owns 裡）。
- `todo.js new` 以前沒給 `--title` 時用 `titleOf(description)` 推一個標題，現在三段式 description 推出來的是「現在」，沒有 `｜`，等於 `--title` 變成必填 — Task 1 — 這是刻意的（design §2「標題沒有 `｜` 也拒絕」）；技能檔的 `todo.js new` 寫法由 B 組改，本組不動。
- C 組的 `no gap` error 上線後，station「記成 TODO」對沒有格式的輸入一律回 400（scripts/station.js:313-334 比對前後 problems）— Task 1 — `fromLine` 照索引第二段改成從 `現在：` 切開標題與 description，讓合格輸入存得進去；沒有 `現在：` 的輸入行為和現在一模一樣（tests/todo-files.test.js:139-152 照舊通過）。
- mockup 有兩份樣式：頁首 `<style>`（mockup.html:14-35，不補會怎樣加粗、手機版 label 移到標題上方），和每一列自帶的 `<style>`（mockup.html:82 起，取消加粗、手機版 label 與標題同列）— Task 3 — 照 design §3 與頁首那份：`.tg-risk dd` 用 `font-weight:600`，640px 以下 `.tr-lb` 在第一列、`.tr-tx` 在第二列；列內那份不搬。
- Task 2 把「待決定」行改成 `[id] title` 之後，C 組的 tests/todo-check-folder.test.js:194 仍斷言舊的 `[q-1] 〔q〕a question`，會紅到 C 組改它為止 — Task 2 — 不改那個檔（C 組 owns）；回報時寫明這一條預期中的紅，build 收尾的整套測試在 C 組做完後才跑。
- orient 的 folder 條目若沒有 `title`（舊檔或手寫檔）會印成 `[id] `— Task 2 — 跟 `entryLine`（scripts/orient.js:493）一樣退回 `e.text`。
- 新的 `<dt>` 文字若直接寫 CJK 字串會讓 `stringsLeft` 不再是 `[]` — Task 3 — 三個標記都經 `loc()`，EN 表加三個 key；新測試也斷言 `stringsLeft('project-page.js', EN)` 是 `[]`。

## Task 1: `gapOf`／`barTitle` 與 `todo.js new` 的拒絕

**Files:**
- Modify: `lib/todo.js` — 匯出 `GAP_MARKERS`、`gapOf`、`barTitle`；`fromLine` 遇到 `現在：` 時把前段當標題
- Modify: `scripts/todo.js` — `new` 在 body 檢查之後拒絕 `gapOf` 回 `null` 的 description，再拒絕 `barTitle` 回 `false` 的 title
- Modify: `lib/station.js:409-436` — folder 模式的 open 條目加 `gap: todoFiles.gapOf(e.description)`
- Read: `tests/tmp.js` — 暫存目錄 helper
- Read: `scripts/docs-check.js` — `checkFile` 的 `gone` 訊息是 `'names ' + ref`（scripts/docs-check.js:357），todo-files 的路徑測試靠它
- Read: `scripts/todo-check.js` — tests/todo-new-reason.test.js:52 用它的 `check()`
- Test: `tests/todo-gap.test.js`
- Test: `tests/todo-files.test.js`
- Test: `tests/todo-new-reason.test.js`

**Interfaces:**
- Consumes: none
- Produces: `GAP_MARKERS = ['現在：', '缺什麼：', '不補會怎樣：']`；`gapOf(description: string) → { now: string, gap: string, cost: string } | null`；`barTitle(title: string) → boolean`，三個都從 `lib/todo.js` 匯出，形狀照索引 `## 共用介面`。`require('../lib/station.js').todoOf(dir, now).open[i].gap` 是同一個 `gapOf` 的結果（folder 模式；file 模式不帶這個欄位）。`fromLine(text, link, state)` 回傳形狀不變：`{ label, title, description, state, link }`。

**Dispatch:** implementer, opus, high — 架構類任務（class architectural）一律 high

檢查順序（定案）：`--body` 必填 → `ready`／`decision` 的 `完成條件：` → description 的三段式 → title 的 `｜`。body 的兩個訊息排在最前面，所以 tests/todo-new-reason.test.js:33 與 tests/todo-files.test.js:106、109 不管 description 寫什麼都還是拿到 body 的訊息；那幾行仍改成合格的 title／description，讓同一組 `args` 在補上 body 後能成功。

1. 寫失敗的測試。新增 `tests/todo-gap.test.js`：

```js
'use strict';
// TODO 條目的三段式 description 與「對象｜狀態」標題（docs/90-agent/plans/2026-11-13-todo-gap-design.md §1–§2）：
// gapOf 拆三段、barTitle 認標題、todo.js new 對每一種 state 拒絕缺格式的條目而且不留檔、
// fromLine 從表單文字拆出標題，station 的 todoOf 把 gapOf 的結果放在 gap。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const todo = require('../lib/todo.js');
const station = require('../lib/station.js');
const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

const NOW = new Date(2026, 10, 13, 12, 0).getTime();
const GAP = '現在：面板只印一行。 缺什麼：三段沒有分開。 不補會怎樣：使用者看不懂缺口。';
const TITLE = '面板｜敘述看不懂';
const BODY = '來源：session e84bab35 的觀察。\n\n要做成：一條三段式的條目。\n\n完成條件：一個測試紅轉綠。';
const HEAD = 'fankeel todo: --description needs 現在：… 缺什麼：… 不補會怎樣：…, each once and in that order';

function root() {
  const dir = tmp('fankeel-todo-gap-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}
const args = (dir, state, o) => ['new', '--root', dir, '--label', 'gap', '--title', o.title, '--description', o.description,
  '--state', state, '--body', o.body === undefined ? BODY : o.body]
  .concat(state === 'blocked' ? ['--group', 'g', '--timing', 'after: x'] : []);
const files = (dir) => fs.readdirSync(path.join(dir, 'docs', 'todo'));

test('GAP_MARKERS are the three markers, in order', () => {
  assert.deepEqual(todo.GAP_MARKERS, ['現在：', '缺什麼：', '不補會怎樣：']);
});

test('gapOf splits a complete description into its three parts, markers dropped', () => {
  assert.deepEqual(todo.gapOf(GAP), { now: '面板只印一行。', gap: '三段沒有分開。', cost: '使用者看不懂缺口。' });
  assert.deepEqual(todo.gapOf('  現在：a\n   b 缺什麼：c 不補會怎樣：d  '), { now: 'a b', gap: 'c', cost: 'd' });
});

test('gapOf is null when a marker is missing, repeated, out of order, preceded by text, or a part is empty', () => {
  for (const d of [
    '缺什麼：b 不補會怎樣：c',
    '現在：a 不補會怎樣：c',
    '現在：a 缺什麼：b',
    '現在：a 不補會怎樣：c 缺什麼：b',
    '現在：a 缺什麼：b 缺什麼：b2 不補會怎樣：c',
    '前言 現在：a 缺什麼：b 不補會怎樣：c',
    '現在：a 缺什麼： 不補會怎樣：c',
    '現在：a 缺什麼：b 不補會怎樣：  ',
    'a plain line',
    '',
    undefined,
  ]) assert.equal(todo.gapOf(d), null, JSON.stringify(d));
});

test('barTitle wants one full-width bar with text on both sides', () => {
  for (const t of ['測試｜偶發紅', ' 測試 ｜ 偶發紅 ', 'station｜面板']) assert.equal(todo.barTitle(t), true, t);
  for (const t of ['plain title', '測試|偶發紅', '｜偶發紅', '測試｜', '測試｜ ', 'a｜b｜c', '', undefined]) {
    assert.equal(todo.barTitle(t), false, JSON.stringify(t));
  }
});

for (const state of ['ready', 'decision', 'blocked', 'watch']) {
  test('todo.js new refuses a ' + state + ' description missing markers, naming them, and writes no file', () => {
    const dir = root();
    const r = main(args(dir, state, { title: TITLE, description: '現在：只有一段。' }), NOW);
    assert.equal(r.ok, false);
    assert.equal(r.text, HEAD + ' — missing 缺什麼： 不補會怎樣：');
    assert.deepEqual(files(dir), []);
  });

  test('todo.js new refuses a ' + state + ' title with no full-width bar, and writes no file', () => {
    const dir = root();
    const r = main(args(dir, state, { title: 'plain title', description: GAP }), NOW);
    assert.equal(r.ok, false);
    assert.equal(r.text, 'fankeel todo: --title is 對象｜狀態 — one full-width ｜ with text on both sides, not "plain title"');
    assert.deepEqual(files(dir), []);
  });

  test('todo.js new files a ' + state + ' entry with a bar title and a three-part description', () => {
    const dir = root();
    const r = main(args(dir, state, { title: TITLE, description: GAP }), NOW);
    assert.equal(r.ok, true, r.text);
    assert.equal(r.text, 'fankeel todo: docs/todo/gap-1.md');
    const e = todo.readFolder(dir, 'docs/todo').find((x) => x.id === 'gap-1');
    assert.deepEqual([e.title, e.description], [TITLE, GAP]);
  });
}

test('todo.js new names markers that are out of order, repeated, or preceded by text', () => {
  const dir = root();
  const say = (description) => main(args(dir, 'ready', { title: TITLE, description }), NOW).text;
  assert.equal(say('缺什麼：b 現在：a 不補會怎樣：c'), HEAD + ' — out of order: 缺什麼： 現在： 不補會怎樣：');
  assert.equal(say('現在：a 缺什麼：b 缺什麼：b2 不補會怎樣：c'), HEAD + ' — more than once: 缺什麼：');
  assert.equal(say('前言 現在：a 缺什麼：b 不補會怎樣：c'), HEAD + ' — text before 現在：');
  assert.equal(say('現在：a 缺什麼： 不補會怎樣：c'), HEAD + ' — a part is empty');
  assert.deepEqual(files(dir), []);
});

test('the body is checked before the description, and the description before the title', () => {
  const dir = root();
  const bad = { title: 'plain title', description: 'a plain line' };
  assert.match(main(args(dir, 'ready', Object.assign({ body: '' }, bad)), NOW).text, /--body <text> is required/);
  assert.match(main(args(dir, 'ready', Object.assign({ body: 'x'.repeat(300) }, bad)), NOW).text, /needs a line beginning 完成條件：/);
  assert.equal(main(args(dir, 'ready', bad), NOW).text, HEAD + ' — missing 現在： 缺什麼： 不補會怎樣：');
  assert.deepEqual(files(dir), []);
});

test('fromLine takes the text before 現在： as the title, and keeps the old split without it', () => {
  assert.deepEqual(todo.fromLine('〔test〕測試｜偶發紅 現在：a 缺什麼：b 不補會怎樣：c', 'docs/a.md', 'decision'), {
    label: 'test', title: '測試｜偶發紅', description: '現在：a 缺什麼：b 不補會怎樣：c', state: 'decision', link: 'docs/a.md' });
  assert.deepEqual(todo.fromLine('  〔station〕a  question：with detail ', '', 'decision'), {
    label: 'station', title: 'a question', description: 'a question：with detail', state: 'decision', link: '' });
});

test('station todoOf carries gapOf on every open entry in folder mode', () => {
  const dir = root();
  todo.add(dir, { id: 'gap-1', label: 'gap', title: TITLE, description: GAP, state: 'ready' });
  todo.add(dir, { id: 'plain-1', label: 'plain', title: 'plain one', description: 'one plain line', state: 'ready' });
  const open = station.todoOf(dir, NOW).open;
  assert.deepEqual(open.find((e) => e.id === 'gap-1').gap, todo.gapOf(GAP));
  assert.equal(open.find((e) => e.id === 'plain-1').gap, null);
});
```

2. 跑它，看它失敗（`todo.GAP_MARKERS` 是 `undefined`，`main` 收下平的 title）：

```
node --test tests/todo-gap.test.js
```

3. 在 `lib/todo.js`，`titleOf` 之後（line 432 後）、`fromLine` 之前，加入三個標記與兩個判斷：

```js
// The description an open entry carries, in three parts on one line: what is
// there now, what is missing, and what happens if nobody fills it in
// (docs/90-agent/plans/2026-11-13-todo-gap-design.md §1). Each marker once, in
// this order, the first at the very start; every part non-empty once trimmed.
const GAP_MARKERS = ['現在：', '缺什麼：', '不補會怎樣：'];

function gapOf(description) {
    const t = String(description || '').replace(/\s+/g, ' ').trim();
    if (!t.startsWith(GAP_MARKERS[0])) return null;
    const at = [];
    for (const m of GAP_MARKERS) {
        const i = t.indexOf(m);
        if (i === -1 || t.indexOf(m, i + m.length) !== -1) return null;
        at.push(i);
    }
    if (!(at[0] < at[1] && at[1] < at[2])) return null;
    const part = (k) => t.slice(at[k] + GAP_MARKERS[k].length, k + 1 < at.length ? at[k + 1] : t.length).trim();
    const out = { now: part(0), gap: part(1), cost: part(2) };
    return out.now && out.gap && out.cost ? out : null;
}

// A title is `<對象>｜<狀態>`: exactly one full-width bar (U+FF5C) with text on
// both sides.
function barTitle(title) {
    const parts = String(title || '').split('｜');
    return parts.length === 2 && parts[0].trim() !== '' && parts[1].trim() !== '';
}
```

4. 在 `lib/todo.js`，把 `fromLine`（line 434-441）整段換成：

```js
// One line in TODO.md's shape — an optional `〔label〕`, then the text — as the
// fields of an entry. The station's 記成 TODO and `migrate` both come here. Text
// holding `現在：` after something else is `<title> 現在：… 缺什麼：… 不補會怎樣：…`:
// what comes before the marker is the title, the rest the description.
function fromLine(text, link, state) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    const m = /^〔([^〕]+)〕\s*/.exec(t);
    const rest = m ? t.slice(m[0].length) : t;
    const at = rest.indexOf(GAP_MARKERS[0]);
    const title = at > 0 ? rest.slice(0, at).trim() : '';
    const description = at > 0 ? rest.slice(at) : rest;
    return { label: m ? m[1] : '', title: title || titleOf(description), description, state, link: String(link || '').trim() };
}
```

5. 在 `lib/todo.js` 的 `module.exports`（line 714-718）最後一行加上三個名字：

```js
module.exports = {
    MIN_BODY_CHARS, SECTIONS, TIMED, RETIRED, STALE_DAYS, REREAD_DAYS, MAX_TITLE_WIDTH, COMPLETIONS_PAGE, completionsPage,
    STATES, ID, ISO, DATE, conditionAt, mmdd, linksIn, entries, timings, dueOf, bodyChars, hasDoneLine,
    isoDay, folderOf, parse, serialize, readFolder, render, fromLine, add, close, recordOf, load, migrate,
    GAP_MARKERS, gapOf, barTitle,
};
```

6. 在 `scripts/todo.js`，`const USAGE` 之前（line 19 前）加入說明拒絕原因的函式：

```js
// Why `new` refuses a description, or null when gapOf accepts it: the marker
// missing, repeated or out of place, so the message says which one to fix.
function gapRefusal(description) {
    if (todo.gapOf(description)) return null;
    const t = String(description || '').replace(/\s+/g, ' ').trim();
    const head = 'fankeel todo: --description needs 現在：… 缺什麼：… 不補會怎樣：…, each once and in that order';
    const count = (m) => t.split(m).length - 1;
    const missing = todo.GAP_MARKERS.filter((m) => count(m) === 0);
    if (missing.length) return head + ' — missing ' + missing.join(' ');
    const twice = todo.GAP_MARKERS.filter((m) => count(m) > 1);
    if (twice.length) return head + ' — more than once: ' + twice.join(' ');
    const order = todo.GAP_MARKERS.slice().sort((a, b) => t.indexOf(a) - t.indexOf(b));
    if (order.join(' ') !== todo.GAP_MARKERS.join(' ')) return head + ' — out of order: ' + order.join(' ');
    if (!t.startsWith(todo.GAP_MARKERS[0])) return head + ' — text before ' + todo.GAP_MARKERS[0];
    return head + ' — a part is empty';
}
```

7. 在 `scripts/todo.js` 的 `new` 分支，`完成條件：` 那個 `if`（line 53-56）之後、`const made = todo.add(` 之前，插入：

```js
            // todo-gap §2: every state, after the body — the description is
            // 現在：… 缺什麼：… 不補會怎樣：…, the title 對象｜狀態.
            const gapSaid = gapRefusal(str('description'));
            if (gapSaid) return { text: gapSaid, ok: false };
            if (!todo.barTitle(str('title'))) {
                return { text: 'fankeel todo: --title is 對象｜狀態 — one full-width ｜ with text on both sides, not "'
                    + str('title') + '"', ok: false };
            }
```

8. 在 `lib/station.js`，`todoOf` 上方註解（line 409-413）最後補一句，folder 模式的 open 條目（line 429-431）加 `gap`：

```js
// One project directory's TODO entries for the project page, both modes
// through `load`: `open` always, in the index's order; `done` only where the
// project keeps entry files. null where the directory has neither. Every open
// entry carries `due` and `dueAt` from `todoFiles.dueOf` — the Blocked rule
// todo-check reads — so the page never re-derives it from the stamp. A folder
// entry also carries `gap`, `todoFiles.gapOf(description)`: the three parts the
// page draws as three rows, or null for a description without them.
```

同一個 `lib/station.js` 函式裡，folder 分支的 `open` map 改成：

```js
            open: loaded.all.filter((e) => e.state !== 'done').sort((a, b) => order(a) - order(b)).map((e) => Object.assign({
                id: e.id, label: e.label, title: e.title, description: e.description, state: e.state,
                condition: e.timing, stamp: e.stamp, body: e.body || '', gap: todoFiles.gapOf(e.description),
            }, todoFiles.dueOf(e.state, e.timing, e.stamp, at))),
```

9. 更新兩個舊測試，讓會成功的 `new` 帶合格格式。`tests/todo-files.test.js` line 105 的 `args` 改成：

```js
  const args = ['new', '--root', dir, '--label', 'eps', '--title', '條目｜新的一條',
    '--description', '現在：a new entry. 缺什麼：nothing filed yet. 不補會怎樣：the test has nothing to close.', '--state', 'ready'];
```

`tests/todo-files.test.js` line 223 與 line 228 的兩次 `main` 改成（gone 那條斷言不動，`checkFile` 只看 description 反引號裡的路徑），並在 line 222 的 `const base` 之前加一行 `const tick = (p) => String.fromCharCode(96) + p + String.fromCharCode(96);`（包一層反引號）：

```js
  const out = main(base.concat(['--title', '路徑｜已經不在',
    '--description', '現在：names ' + tick('lib/gone.js') + ' 缺什麼：the file 不補會怎樣：a dead name']), NOW);
```

`tests/todo-files.test.js` line 228：

```js
  const ok = main(base.concat(['--title', '路徑｜還在',
    '--description', '現在：names ' + tick('lib/here.js') + ' 缺什麼：nothing 不補會怎樣：nothing']), NOW);
```

`tests/todo-new-reason.test.js` line 3-5 的開頭註解改成：

```js
// todo.js new refuses a ready or decision body with no 「完成條件：」 line,
// writes no file, and says so — before it looks at the description or the
// title; a body with the line is filed whatever its length; blocked and watch
// carry timing lines and are not asked for it.
```

`tests/todo-new-reason.test.js` line 16 改成：

```js
const DESC = '現在：the index shows this line. 缺什麼：a reason to keep it. 不補會怎樣：nobody reads the entry.';
```

`tests/todo-new-reason.test.js` line 27-28 改成：

```js
const args = (dir, state, body) => ['new', '--root', dir, '--label', 'r', '--title', '理由｜測試用', '--description', DESC,
  '--state', state, '--body', body].concat(state === 'blocked' ? ['--group', 'g', '--timing', 'after: x'] : []);
```

10. 跑三個測試檔，看它們通過：

```
node --test tests/todo-gap.test.js
node --test tests/todo-files.test.js
node --test tests/todo-new-reason.test.js
```

11. Commit：

```
git add lib/todo.js scripts/todo.js lib/station.js tests/todo-gap.test.js tests/todo-files.test.js tests/todo-new-reason.test.js
git commit -m "feat(todo): gapOf, barTitle and todo.js new refuses an entry without them"
```

## Task 2: orient 的「待決定」行印 `[id] title`

**Files:**
- Modify: `scripts/orient.js:544-549` — folder 模式的 offered 行改用 title
- Read: `tests/orient-todo-groups.test.js` — 沿用它的 folder 夾具寫法與 `blockOf`；它的 88-106 行要照舊通過
- Read: `tests/tmp.js` — 暫存目錄 helper
- Test: `tests/orient-todo-title.test.js`

**Interfaces:**
- Consumes: none（夾具直接寫條目檔，不呼叫 `lib/todo.js`）
- Produces: none

**Dispatch:** implementer, opus, high — 架構類任務（class architectural）一律 high

1. 寫失敗的測試。新增 `tests/orient-todo-title.test.js`：

```js
'use strict';
// todo-gap §3: in folder mode the todo: block's Needs a decision offer lines
// read `[id] title`, the way Ready does, and no longer cut the description.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const SCRIPT = path.join(__dirname, '..', 'scripts', 'orient.js');

const DESC = '現在：DESC-MARK 這段只該出現在條目檔裡。 缺什麼：orient 不該印它。 不補會怎樣：offer 行又長又看不懂。';

function project(titles) {
  const dir = tmp('fankeel-orient-todo-title-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  titles.forEach((title, i) => {
    const lines = ['---', 'label: need'].concat(title ? ['title: ' + title] : [])
      .concat(['description: ' + DESC.replace('DESC-MARK', 'DESC-MARK-' + (i + 1)), 'state: decision', '---', '', '要做成：一個決定。', '']);
    fs.writeFileSync(path.join(dir, 'docs', 'todo', 'need-' + (i + 1) + '.md'), lines.join('\n'));
  });
  execFileSync('git', ['init', '-q'], { cwd: dir });
  return dir;
}

const offerLines = (out) => {
  const lines = out.split(/\r?\n/);
  const at = lines.findIndex((l) => /^ {2}Needs a decision \d+ — newest/.test(l));
  assert.notEqual(at, -1, out);
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((l) => !/^ {4}\S/.test(l));
  return (end === -1 ? rest : rest.slice(0, end)).filter((l) => !/^ {4}and \d+ more/.test(l));
};

test('folder mode offers Needs a decision as [id] title, never the description', () => {
  const dir = project(['決定｜選哪一個', '決定｜要不要做']);
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir], { encoding: 'utf8', cwd: dir });
  assert.deepEqual(offerLines(out).sort(), ['    [need-1] 決定｜選哪一個', '    [need-2] 決定｜要不要做']);
  assert.doesNotMatch(out, /DESC-MARK/, 'the description is not printed anywhere in the block');
});

test('an entry file with no title falls back to its text', () => {
  const dir = project(['']);
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir], { encoding: 'utf8', cwd: dir });
  const [line] = offerLines(out);
  assert.match(line, /^ {4}\[need-1\] 〔need〕現在：DESC-MARK-1/, 'the bullet text, label first');
});
```

2. 跑它，看第一個測試失敗（offer 行印的是 description）：

```
node --test tests/orient-todo-title.test.js
```

3. 在 `scripts/orient.js`，`todoBlock` 裡 offered 行的迴圈（line 546-549）改成：

```js
        for (const e of shown) {
            // Folder mode names an entry the way Ready does, `[id] title`; the
            // title is the 對象｜狀態 line written to be read here (todo-gap §3).
            const t = (folder ? '[' + e.id + '] ' + (e.title || e.text) : e.text).replace(/\s+/g, ' ').trim();
            lines.push('    ' + (t.length > TODO_ENTRY_WIDTH ? t.slice(0, TODO_ENTRY_WIDTH - 1) + '…' : t));
        }
```

4. 跑新測試和舊的 orient 分組測試，看它們通過：

```
node --test tests/orient-todo-title.test.js
node --test tests/orient-todo-groups.test.js
```

5. Commit：

```
git add scripts/orient.js tests/orient-todo-title.test.js
git commit -m "feat(orient): Needs a decision offer lines print [id] title in folder mode"
```

## Task 3: station TODO 面板畫三行缺口

**Files:**
- Modify: `assets/station/project-page.js` — `EN` 表加三個 key；`todoHtml` 遇到 `x.gap` 畫 `<dl class="tg todo-gap">` 三列，沒有就照舊一行 description
- Modify: `assets/station/project-page.css` — mockup 頁首 `<style>` 的 `.tg` 規則，與 640px 以下 label 移到標題上方
- Read: `lib/station.js` — `todoOf(dir, now).open[i].gap`（Task 1 加的）
- Read: `lib/todo.js` — `add`、`gapOf`（Task 1 匯出）
- Read: `tests/station-module.js` — `page`、`stringsLeft`
- Read: `tests/tmp.js` — 暫存目錄 helper
- Read: `.fankeel/build/2026-11-13-todo-gap/mockup.html` — 版面與頁首 `<style>`（line 14-35）；這個檔在主 checkout，不在 worktree，開 F:/ymlab/fankeel/.fankeel/build/2026-11-13-todo-gap/mockup.html
- Test: `tests/station-todo-gap.test.js`

**Interfaces:**
- Consumes: `gapOf(description) → { now, gap, cost } | null`（`lib/todo.js`，Task 1）；`todoOf(dir, now).open[i].gap`（`lib/station.js`，Task 1）
- Produces: none

**Dispatch:** implementer, opus, high — 架構類任務（class architectural）一律 high

1. 寫失敗的測試。新增 `tests/station-todo-gap.test.js`：

```js
'use strict';
// todo-gap §3 and the success line on the station panel: an entry whose
// description gapOf splits draws three rows under its title, one without draws
// its one description line — counted from the same station data todoOf builds.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const todo = require('../lib/todo.js');
const station = require('../lib/station.js');
const { page, stringsLeft } = require('./station-module.js');
const tmp = require('./tmp.js');

const NOW = new Date(2026, 10, 13, 12, 0).getTime();
const A = 'F:\\w/gap';
const GAP = '現在：面板只印一行。 缺什麼：三段沒有分開。 不補會怎樣：使用者看不懂 `lib/todo.js` 的缺口。';

function openOf() {
  const dir = tmp('fankeel-station-todo-gap-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  todo.add(dir, { id: 'gap-1', label: 'gap', title: '面板｜敘述看不懂', description: GAP, state: 'ready' });
  todo.add(dir, { id: 'plain-1', label: 'plain', title: 'plain one', description: 'one plain line', state: 'ready' });
  return station.todoOf(dir, NOW).open;
}

function mod(lang) {
  const { win } = page(['tip.js', 'projects-page.js', 'project-page.js'], {});
  if (lang) win.FK_I18N = { lang };
  win.FK_PROJECT.reset();
  return win.FK_PROJECT;
}
const draw = (P, open) => P.page({ sessions: [], projects: [{ todos: [{ pkey: A, open }] }] }, A,
  { names: {}, now: NOW, redraw() {} });
const rowOf = (html, id) => {
  const at = html.indexOf('<li id="todo-' + id + '"');
  assert.notEqual(at, -1, id + ' is not drawn');
  return html.slice(at, html.indexOf('</li>', at));
};
const count = (s, needle) => s.split(needle).length - 1;

test('every entry draws as many rows as gapOf says: three with a gap, one without', () => {
  const open = openOf();
  const html = draw(mod(), open);
  for (const x of open) {
    const row = rowOf(html, x.id);
    assert.deepEqual(x.gap, todo.gapOf(x.description));
    assert.equal(count(row, 'class="tg-r') + count(row, 'class="tr-cd"'), x.gap ? 3 : 1, x.id);
  }
  assert.equal(count(rowOf(html, 'gap-1'), 'class="tg-r'), 3);
  assert.equal(count(rowOf(html, 'plain-1'), 'class="tg-r'), 0);
  assert.ok(rowOf(html, 'plain-1').includes('<span class="tr-cd">one plain line</span>'));
});

test('the gap block sits under the title: markers as dt, the cost row marked, names as code', () => {
  const row = rowOf(draw(mod(), openOf()), 'gap-1');
  assert.ok(row.includes('<b>面板｜敘述看不懂</b><dl class="tg todo-gap" data-block="todo-gap">'), row);
  assert.ok(row.includes('<div class="tg-r"><dt>現在</dt><dd>面板只印一行。</dd></div>'), row);
  assert.ok(row.includes('<div class="tg-r"><dt>缺什麼</dt><dd>三段沒有分開。</dd></div>'), row);
  assert.ok(row.includes('<div class="tg-r tg-risk"><dt>不補會怎樣</dt><dd>使用者看不懂 <code>lib/todo.js</code> 的缺口。</dd></div>'), row);
  assert.ok(!row.includes('現在：'), 'the markers are not repeated inside the text');
});

test('the markers have English, and every string in the module still does', () => {
  const P = mod('en');
  const row = rowOf(draw(P, openOf()), 'gap-1');
  assert.ok(row.includes('<dt>Now</dt>') && row.includes('<dt>Missing</dt>') && row.includes('<dt>If left</dt>'), row);
  assert.deepEqual(stringsLeft('project-page.js', P.EN), []);
});

test('the stylesheet lays the gap out as the mockup does, the cost row bold and the label above the title on a phone', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'project-page.css'), 'utf8');
  assert.match(css, /\.tg\{display:grid;grid-template-columns:max-content minmax\(0,1fr\)/);
  assert.match(css, /\.tg-r\{display:contents\}/);
  assert.match(css, /\.tg-risk dd\{color:var\(--ink\);font-weight:600\}/);
  const phone = css.slice(css.lastIndexOf('@media (max-width:640px)'));
  assert.match(phone, /\.tr-lb\{grid-column:1;grid-row:1\}/);
  assert.match(phone, /\.tr-tx\{grid-column:1\/-1;grid-row:2\}/);
});
```

2. 跑它，看它失敗（還沒有 `class="tg-r"`，也沒有 `.tg` 規則）：

```
node --test tests/station-todo-gap.test.js
```

3. 在 `assets/station/project-page.js` 的 `EN` 表，`'pp.noLanded'` 那行之後加三個 key：

```js
        'pp.gapNow': 'Now',
        'pp.gapMissing': 'Missing',
        'pp.gapCost': 'If left',
```

4. 在 `assets/station/project-page.js`，`function todoHtml(open, focus)` 之前（line 159 前）加入：

```js
    // The three parts `todoOf` split the description into (`gap`, lib/todo.js gapOf), under the title:
    // the marker as <dt>, the text as <dd>, the cost row bold (mockup .fankeel/build/2026-11-13-todo-gap/mockup.html).
    function code(s) { return esc(plain(s)).replace(/`([^`]+)`/g, '<code>$1</code>'); }
    function gapHtml(g) {
        var row = function (cls, label, text) { return '<div class="' + cls + '"><dt>' + label + '</dt><dd>' + code(text) + '</dd></div>'; };
        return '<dl class="tg todo-gap" data-block="todo-gap">'
            + row('tg-r', loc('pp.gapNow', '現在'), g.now)
            + row('tg-r', loc('pp.gapMissing', '缺什麼'), g.gap)
            + row('tg-r tg-risk', loc('pp.gapCost', '不補會怎樣'), g.cost) + '</dl>';
    }
```

5. 在 `assets/station/project-page.js` 的 `todoHtml`，line 177 換成（有 `gap` 畫三列，沒有照舊一行 description）：

```js
                        + '<span class="tr-tx"><b>' + esc(plain(x.title)) + '</b>' + (x.gap ? gapHtml(x.gap) : x.description ? '<span class="tr-cd">' + esc(plain(x.description)) + '</span>' : '')
```

6. 在 `assets/station/project-page.css`，`.tr-due.soon` 那行（line 68）之後加入 mockup 頁首 `<style>` 的規則：

```css
/* The three-part gap under a TODO title (project-page.js gapHtml; mockup
   .fankeel/build/2026-11-13-todo-gap/mockup.html): markers faint, the cost row bold. */
.tg{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 8px;margin:4px 0;max-width:72ch}
.tg-r{display:contents}
.tg dt{font-size:12px;line-height:1.75;color:var(--muted);white-space:nowrap}
.tg dd{margin:0;min-width:0;font-size:12.5px;line-height:1.75;color:var(--ink2);overflow-wrap:anywhere}
.tg-risk dd{color:var(--ink);font-weight:600}
.tg code{font:12px var(--f-mono);padding:0 4px;border-radius:4px;background:var(--inset);color:var(--ink);overflow-wrap:anywhere}
.tr-lb{flex-shrink:0}
```

7. 在 `assets/station/project-page.css` 最後的 `@media (max-width:640px)` 區塊（line 78-84），`.ptd-tabs` 那行之後、`}` 之前加入（label 移到標題上方，文字欄占滿寬度）：

```css
  .tr{grid-template-columns:minmax(0,1fr) auto;row-gap:4px}
  .tr-lb{grid-column:1;grid-row:1}
  .tr-tx{grid-column:1/-1;grid-row:2}
  .tr>span:last-child{grid-column:2;grid-row:1}
```

8. 跑新測試和專案頁的舊測試，看它們通過：

```
node --test tests/station-todo-gap.test.js
node --test tests/station-project-redesign.test.js
```

9. Commit：

```
git add assets/station/project-page.js assets/station/project-page.css tests/station-todo-gap.test.js
git commit -m "feat(station): the TODO panel draws the three-part gap under each title"
```

## Coverage

| promise | task |
|---|---|
| `description` 寫成 `現在：<…> 缺什麼：<…> 不補會怎樣：<…>`，三個標記照這個順序各出現一次，每段至少一句。 | Task 1（`gapOf` 只收這個形狀，`todo.js new` 拒絕其他） |
| 標題寫成 `<對象>｜<狀態>`，全形直線，28 欄上限不變（`MAX_TITLE_WIDTH`，lib/todo.js:108）。 | Task 1（`barTitle`；28 欄仍由 `add` 擋，lib/todo.js:513-515） |
| 本文（來源、要做、完成條件：）不變。 | Task 1（body 的兩個檢查原樣保留且排在最前） |
| `lib/todo.js` 匯出 `gapOf(description)`：依三個標記拆成 `{ now, gap, cost }`，任何一個標記缺少就回 `null`。 | Task 1 |
| `todo.js new` 對每一種 state 都拒絕 `gapOf` 回 `null` 的 description，訊息列出缺哪個標記；標題沒有 `｜` 也拒絕。 | Task 1 |
| `todo-check.js` 對未完成的條目：description 缺標記、或標題缺 `｜`，報 error。 | struck — C 組（2026-11-13-todo-gap-c-check.md），本組只產出它用的 `gapOf`、`barTitle` |
| station TODO 面板（assets/station/project-page.js，`data-block="project-lists"`）：`gapOf` 有值時，標題下顯示三行 `todo-gap` | Task 3（資料端的 `gap` 在 Task 1） |
| orient 的 `todo:` 區塊：「待決定」那幾行改成顯示 `[id] title`，跟 Ready 一致，不再截 description。 | Task 2 |
| `todo.js list` 照舊印 description（一行）。 | Task 1（`list` 分支不動；tests/todo-files.test.js:127-137 照舊通過） |
| docs/90-agent/reference/todo.md:29-51 改寫 title 與 description 的定義。 | struck — B 組（2026-11-13-todo-gap-b-docs.md） |
| 重複寫法規則的技能檔一起改：skills/fankeel/SKILL.md（Task memory 那一列）、fankeel-land、fankeel-audit、fankeel-build、fankeel-init、fankeel-retro-all。 | struck — B 組（2026-11-13-todo-gap-b-docs.md） |
| docs/90-agent/todo/ 下 37 條未完成的條目，標題與 description 全部照 §1 重寫；直接改檔，不加 `edit` 指令。 | struck — D1 到 D5 組 |
| 改寫只動 title 與 description，本文和其他欄位不動。 | struck — D1 到 D5 組 |
| 新測試（tests/todo-gap.test.js）：`gapOf` 對三種缺標記的輸入回 `null`、對完整輸入回三段；`todo.js new` 拒絕缺標記的 description。現在會失敗，做完會通過。 | Task 1 |
| `node scripts/todo-check.js` 在 37 條改寫後 0 error；改寫前開這條檢查會報 37 個 error。 | struck — C 組量改寫前的 37、D 組改寫後歸零 |
| station 面板上，一條改寫後的條目顯示三行，一條沒有標記的條目顯示一行，同一份 station 資料畫出的兩種行數要和 `gapOf` 的結果一致。 | Task 3 |
| spec 之外：`fromLine` 遇到 `現在：` 時前段當標題（索引第二段） | Task 1 |
