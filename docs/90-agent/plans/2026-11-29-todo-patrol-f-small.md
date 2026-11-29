---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 — group F small Implementation Plan

**Goal:** close upstream-1, pane-39, docs-24 and the docs half of init-5 from §7 of the patrol design.
**Architecture:** Four small, separate fixes. First, `negations` in lib/upstream.js skips three kinds of line a whole judgement carries that rule nothing. Second, the Pane's TODO detail labels a three-section entry's items 驗收. Third, users.md's stale line citations point at where the code is now. Fourth, development.md gets the paragraph on the init draft of the `task` tier. await-30 has no task: it is closed by `record.js write` at land.
**Tech Stack:** Node >=22.13 (`package.json` engines), `node:test`, CommonJS in lib/, scripts/ and tests/, TypeScript hooks loaded by `import()` under node.
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## Global Constraints

- lib/ is pure logic and is tested directly. hooks/ is where stdin, stdout and process exit live, and every hook exits 0 on every path (docs/01-guide/development.md:244).
- No new dependencies. The root `package.json` has no `dependencies`.
- Every Pane word exists in both `ZH` and `EN`. The English carries no CJK, and both carry the same `{vars}` (tests/pane-lang.test.js:16-24).
- A test that reads the live docs tree carries `@docs` in its name (suite-8, tests/sources-doc.test.js:6). That keeps it out of `suite.js --fast`.
- In a `reference` page, a `path:line` citation carries its quote in the next backtick span. docs-check reports `moved` when the cited line does not hold that quote (scripts/docs-check.js:371-386). A sentence over 160 columns is `long-sentence` (lib/plain.js).
- Implementers run only their own test file; the parent runs `suite.js --fast` before committing a group.
- Commit subjects follow the repo's `<type>: <subject>` style (`fix:`, `docs:`, `test:`).
- TODO entries are closed by `record.js write` at land, not by editing the entry files (index, line 46).

## Risks

- The judgement line numbers in Task 1's expected lists are computed from the files at a6c1576db: the old list minus the lines the three rules drop. — Task 1 — the implementer runs the old regression test first. It must still pass on the unchanged lib, which proves the files have not moved.
- `option|pro|con|reason|q:` at a line's start could also open a real rule. — Task 1 — the step greps the two judgements and the tests/upstream*.test.js fixtures for those prefixes before writing.
- pane-39 needs hooks/pane-status.ts (the label is picked at :770) and two test files that are outside this row's `owns`. negations lives in lib/upstream.js, not scripts/upstream.js. — Tasks 1, 2 — the notes file names each real path. No other row owns them.
- users.md's new citations rest on hooks/pane-status.ts:1239 (`indexOf('summary') + 0.5`), :1243 (`todo: 'todo' as const`) and hooks/pane-svg.ts:1414 at a6c1576db. Task 2 edits hooks/pane-status.ts one line for one, so those numbers hold. A neighbour editing those hooks would move them. — Task 3 — the test runs docs-check itself, so a shift shows as red; take the line docs-check names after `it is at`.

## Task 1: negations skips quoted, option and TODO-list lines

**Files:**
- Modify: `lib/upstream.js` — `quotedLines` also drops a whole judgement's lines whose every negation sits inside 「…」, its `option:`/`pro:`/`con:`/`reason:`/`q:` lines, and its TODO list rows
- Read: `scripts/upstream.js` — the `negations` CLI prints `MISSING: <file>:<line> 「<keyword>」` per finding, `negations: clean` when none
- Read: `docs/90-agent/judgements/2026-11-24-workflow-users-first.md` — regression input
- Read: `docs/90-agent/judgements/2026-11-26-todo-skill-injection.md` — regression input
- Test: `tests/upstream-negation-lines.test.js`
- Test: `tests/upstream-negation.test.js` — the two regression lists shrink to the real rule lines

**Interfaces:**
- Consumes: none
- Produces: `negations(upstream, productText)` keeps its signature and return shape `[{ file, line, keyword }]`. Only the set of lines changes, and only for an upstream given whole (no `from`/`to`).

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check that the inputs have not moved. Run the old regression test on the unchanged lib. It must pass. Then look for the new prefixes in places they should not be:

```
node --test tests/upstream-negation.test.js
grep -nE "^\s*(- |\* )?(option|pro|con|reason|q): " tests/upstream.test.js tests/upstream-negation.test.js tests/task-upstream.test.js tests/todo-from.test.js
```

The grep should print nothing. If a fixture there opens a real rule with one of these prefixes, stop and report it.

2. Write the failing test. Create `tests/upstream-negation-lines.test.js`:

```js
'use strict';
// upstream-1 (docs/90-agent/todo/upstream-1.md): negations reads a whole judgement's rules, not the words it
// quotes, its ask-human option lines or the TODO list rows it pastes. A span upstream — a TODO's 使用者原話 —
// is those words themselves and is still read whole.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const upstream = require('../lib/upstream.js');

const ROOT = path.join(__dirname, '..');
const USERS_FIRST = 'docs/90-agent/judgements/2026-11-24-workflow-users-first.md';
const INJECTION = 'docs/90-agent/judgements/2026-11-26-todo-skill-injection.md';
const judgement = (rel) => {
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  return { file: rel, text, number: upstream.judgementNumber(text) };
};
const lines = (up, product) => upstream.negations(up, product || '').map((f) => f.line);

test('negations: a line whose every negation sits inside 「…」 is a quote, not a rule', () => {
  const up = [{ file: 'q.md', text: '使用者說：「完全不能用」\n- 「不要全部讀取」\n「把改動存到別處」這不可行\n不採用「乙案」\n', number: null }];
  assert.deepEqual(lines(up), [3, 4]);
});

test('negations: nested 「…」 still counts as inside the quote; a negation after the close does not', () => {
  const up = [{ file: 'n.md', text: '他說「她說「不要」」\n他說「好」，不要\n', number: null }];
  assert.deepEqual(lines(up), [2]);
});

test('negations: ask-human option, pro, con, reason and q lines are skipped, indented or bulleted', () => {
  const up = [{ file: 'o.md', text: '    option: 什麼都不推，連備份分支也不要 (assumed)\n      pro: 你不用先回想\n- con: 不能退\nreason: 不准猜\n  - q: 要不要推？不要\n不要甲\n', number: null }];
  assert.deepEqual(lines(up), [6]);
});

test('negations: a TODO list row as todo.js list prints it is skipped', () => {
  const up = [{ file: 'l.md', text: 'blocked foreign-1 別專案試跑｜Trovara / watch foreign-model-5 Gemini｜不准程式接\nwatch survey-2 graphify 還不能接\nready 不要這樣寫\n', number: null }];
  assert.deepEqual(lines(up), [3]);
});

test('negations: a span upstream is read whole — its quoted and option lines are the words themselves', () => {
  const up = [{ file: 's.md', text: '「不要乙」\noption: 不要丙\n', number: null, from: 1, to: 2 }];
  assert.deepEqual(lines(up), [1, 2]);
});

test('negations: workflow-users-first keeps its rule lines and drops the quoted user words', () => {
  const got = lines([judgement(USERS_FIRST)]);
  for (const n of [19, 33, 34, 35]) assert.ok(!got.includes(n), 'quoted line ' + n + ' still listed: ' + got.join(','));
  assert.ok(got.includes(209), ':209 不要一套固定配方 is a real rule: ' + got.join(','));
});

test('negations: todo-skill-injection drops list rows and option lines and keeps 不可行', () => {
  const got = lines([judgement(INJECTION)]);
  for (const n of [54, 63, 122, 135]) assert.ok(!got.includes(n), 'line ' + n + ' still listed: ' + got.join(','));
  for (const n of [162, 228]) assert.ok(got.includes(n), ':' + n + ' 不可行 is a real ruling: ' + got.join(','));
});

test('upstream.js negations prints no MISSING for a quoted line and still prints the real rule', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fk-neg-'));
  const product = path.join(dir, 'product.md');
  fs.writeFileSync(product, '空的成品\n');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'upstream.js'), 'negations', '--upstream', USERS_FIRST, '--product', product, '--root', ROOT], { encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  const out = r.stdout.split('\n');
  assert.ok(!out.some((l) => l.startsWith('MISSING: ' + USERS_FIRST + ':33 ')), r.stdout);
  assert.ok(out.some((l) => l.startsWith('MISSING: ' + USERS_FIRST + ':209 ')), r.stdout);
});
```

3. Run it and watch it fail. The quote, option and list tests and the two judgement tests should be red:

```
node --test tests/upstream-negation-lines.test.js
```

4. Write the implementation. In `lib/upstream.js`, below `const WORDS = …` (line 20), add:

```js
// upstream-1: lines a whole judgement carries that rule nothing. An ask-human
// option and its pro/con/reason/q (a judgement's ask human: block), and a TODO row
// as `todo.js list` prints it (`<state> <id> <title> / …`).
const OPTION = /^\s*(?:[-*]\s+)?(?:option|pro|con|reason|q):\s/;
const LISTED = /^\s*(?:ready|decision|blocked|watch|done)\s+[a-z][\w-]*-\d+\s/;

// Whether every negation on the line sits inside 「…」: someone's words quoted,
// counted by depth so a nested 「「…」」 is still inside.
function onlyQuoted(line) {
    const re = new RegExp(NEGATION.source, 'gi');
    let any = false;
    for (const m of line.matchAll(re)) {
        any = true;
        const before = line.slice(0, m.index);
        const depth = (before.match(/「/g) || []).length - (before.match(/」/g) || []).length;
        if (depth <= 0) return false;
    }
    return any;
}
```

Then, in `lib/upstream.js` `quotedLines` (lines 134-144), replace the `lines.forEach` block:

```js
    lines.forEach((line, i) => {
        if (QUOTE.test(line)) out.add(i);
    });
```

with, in `lib/upstream.js`:

```js
    lines.forEach((line, i) => {
        if (QUOTE.test(line) || OPTION.test(line) || LISTED.test(line) || onlyQuoted(line)) out.add(i);
    });
```

Also update the comment above `quotedLines`. In `lib/upstream.js`, replace:

```js
// The 0-based lines a whole upstream quotes rather than rules: its 使用者原話
// sections and its `>` lines. Table rows stay — judgements write 不採用 in
// them. A span (`sources` prints a TODO's 使用者原話 that way) is those words
// themselves, so it skips nothing.
```

with, in `lib/upstream.js`:

```js
// The 0-based lines a whole upstream quotes rather than rules: its 使用者原話
// sections, its `>` lines, a line whose every negation is inside 「…」, its
// ask-human option lines and the TODO rows it pastes (upstream-1). Table rows
// stay — judgements write 不採用 in them. A span (`sources` prints a TODO's
// 使用者原話 that way) is those words themselves, so it skips nothing.
```

5. Update the two regression lists. In `tests/upstream-negation.test.js`, replace the last two tests (lines 64-73):

```js
test('negations: inject-8 against 2026-11-24-workflow-users-first drops 214「別的領域」, 9 → 8', () => {
  // Before §5: 19, 23, 33, 34, 35, 121, 150, 209, 214.
  assert.deepEqual(lines([judgement(USERS_FIRST)], INJECT_8), [19, 23, 33, 34, 35, 121, 150, 209]);
});

test('negations: inject-8 against 2026-11-26-todo-skill-injection drops every 別人／別家／別的 line, 21 → 10', () => {
  // Before §5: 54, 63, 73, 90, 91, 103, 109, 122, 125, 127, 133, 135, 138,
  // 139, 153, 162, 228, 229, 238, 271, 272.
  assert.deepEqual(lines([judgement(INJECTION)], INJECT_8), [54, 63, 90, 91, 122, 135, 162, 228, 238, 271]);
});
```

with, in `tests/upstream-negation.test.js`:

```js
test('negations: inject-8 against 2026-11-24-workflow-users-first keeps only its rule lines, 8 → 4', () => {
  // Before §5: 19, 23, 33, 34, 35, 121, 150, 209, 214. §5 dropped 214「別的領域」;
  // upstream-1 drops 19, 33, 34 and 35, whose negations are all inside 「…」.
  assert.deepEqual(lines([judgement(USERS_FIRST)], INJECT_8), [23, 121, 150, 209]);
});

test('negations: inject-8 against 2026-11-26-todo-skill-injection keeps only its rule lines, 10 → 6', () => {
  // Before §5: 54, 63, 73, 90, 91, 103, 109, 122, 125, 127, 133, 135, 138,
  // 139, 153, 162, 228, 229, 238, 271, 272. upstream-1 drops the TODO rows 54
  // and 63 and the option lines 122 and 135; 271 is a table row and stays.
  assert.deepEqual(lines([judgement(INJECTION)], INJECT_8), [90, 91, 162, 228, 238, 271]);
});
```

6. Run them and watch them pass. `tests/upstream.test.js` must stay green as well; the TODO's `## 不算完成` names it:

```
node --test tests/upstream-negation-lines.test.js tests/upstream-negation.test.js tests/upstream.test.js tests/task-upstream.test.js
```

7. Commit:

```
git add lib/upstream.js tests/upstream-negation-lines.test.js tests/upstream-negation.test.js
git commit -m "fix: negations skips quoted, option and TODO-list lines (upstream-1)"
```

## Task 2: the Pane's TODO detail says 驗收 for a three-section entry

**Files:**
- Modify: `hooks/pane-lang.ts` — a new word `survey.accept`: `驗收：` and `acceptance: `, beside `survey.done` (:106 and :274)
- Modify: `hooks/pane-status.ts:740-775` — the TODO detail's last line (:770) picks `survey.done` only when the body still carries a 完成條件 line
- Read: `hooks/pane-survey.ts` — `parseTodoEntry` (:210-241): `done` is the 驗收 items, else the 完成條件 line, and `body` keeps the 完成條件 line only in the second case
- Test: `tests/pane-todo-accept-label.test.js`
- Test: `tests/pane-todo-press.test.js` — :59, :114 and :121 now expect 驗收

**Interfaces:**
- Consumes: none
- Produces: Pane word `survey.accept` (zh `驗收：`, en `acceptance: `)

**Components:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/pane-todo-accept-label.test.js`:

```js
'use strict';
// pane-39 (docs/90-agent/todo/pane-39.md): the TODO tab's full view labels a three-section entry's ## 驗收
// items 驗收；an older entry that still carries a 完成條件 line keeps 完成條件：.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
const NOW = Date.parse('2026-11-25T09:00:00.000Z');
const entry = { task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'design', 'plan', 'build'], stage: 'survey', active: true, notes: [] };
const line = (row) => row.segs.map((seg) => seg.text).join('');
const words = (rows) => rows.filter((r) => r.block === 'survey' && r.segs.length).map((r) => line(r).trim());
const base = (over) => Object.assign({ id: ID, entry, others: [], plan: null, cols: 41, room: 200, now: NOW, tab: 'todo', desktop: true }, over);
const REPORT = ['一條 TODO。', '', '- do now：盤點｜已做完未關', '', '## Ready', '', '- todo-12 盤點｜已做完未關 — 理由 — do now（12 條 done 未關）', '', 'class: bounded — 一塊。', 'route: unchanged'].join('\n');
const NEW = ['---', 'title: 盤點｜已做完未關', 'state: ready', 'label: todo', '---', '', '逐條找做完它的 commit。', '', '## 要做的', '- scripts/todo.js 關掉做完的', '', '## 驗收', '- run: node scripts/a.js', '', '## 不算完成', '- touch: docs/a.md'].join('\n');
const OLD = ['---', 'title: 盤點｜已做完未關', 'state: done', 'label: todo', '---', '', '逐條找做完它的 commit。', '完成條件：12 條都關掉'].join('\n');

async function detail(text, lang) {
  const m = await hook('pane-status.ts');
  const p = await hook('pane.ts');
  const sv = await hook('pane-survey.ts');
  const survey = p.surveyNext(sv.parseSurvey(REPORT), entry.route);
  return words(m.statusRows(base({ survey, lang, todoOpen: { id: 'todo-12', entry: sv.parseTodoEntry('todo-12', text) }, todoCur: 'todo-12' })));
}

test('a TODO with ## 驗收 shows its item under 驗收：, not 完成條件：', async () => {
  const got = await detail(NEW, 'zh');
  assert.ok(got.includes('驗收：run: node scripts/a.js'), got.join(' | '));
  assert.ok(!got.some((t) => t.startsWith('完成條件：')), got.join(' | '));
});

test('an older done TODO with a 完成條件 line keeps 完成條件：', async () => {
  const got = await detail(OLD, 'zh');
  assert.ok(got.includes('完成條件：12 條都關掉'), got.join(' | '));
  assert.ok(!got.some((t) => t.startsWith('驗收：')), got.join(' | '));
});

test('in English the three-section label is acceptance:', async () => {
  const got = await detail(NEW, 'en');
  assert.ok(got.includes('acceptance: run: node scripts/a.js'), got.join(' | '));
});
```

2. Run it and watch it fail. The first and third tests should be red:

```
node --test tests/pane-todo-accept-label.test.js
```

3. Write the implementation. In `hooks/pane-lang.ts`, the zh table, replace line 106:

```ts
  'survey.done': '完成條件：',
```

with, in `hooks/pane-lang.ts`:

```ts
  // pane-39: an entry in three sections shows its ## 驗收 items under 驗收; 完成條件 is for an older entry's line,
  // which hooks/pane-status.ts tells by a 完成條件 line left in the body.
  'survey.done': '完成條件：',
  'survey.accept': '驗收：',
```

In the en table of `hooks/pane-lang.ts`, replace line 274:

```ts
    'survey.done': 'done when: ',
```

with, in `hooks/pane-lang.ts`:

```ts
    'survey.done': 'done when: ',
    'survey.accept': 'acceptance: ',
```

In `hooks/pane-status.ts`, replace line 770:

```ts
  if (e.done) para(`${say(lang, 'survey.done')}${e.done}`, { bold: true })
```

with this one line, in `hooks/pane-status.ts`, so the file keeps its line count and Task 3's citations of :1239 and :1243 hold:

```ts
  if (e.done) para(`${say(lang, e.body.some((l) => /^\s*完成條件[：:]/.test(l)) ? 'survey.done' : 'survey.accept')}${e.done}`, { bold: true })
```

parseTodoEntry keeps a 完成條件 line in the body only when the entry has no ## 驗收 items, so that line is what says the label is the old one. The comment beside `survey.accept` in hooks/pane-lang.ts says so.

4. Update the existing three-section test. In `tests/pane-todo-press.test.js`, replace:

```js
test('an opened TODO in three sections shows its ## 驗收 item under 完成條件 once, and its other sections as body', async () => {
```

with, in `tests/pane-todo-press.test.js`:

```js
test('an opened TODO in three sections shows its ## 驗收 item under 驗收 once, and its other sections as body', async () => {
```

and, in `tests/pane-todo-press.test.js`, replace:

```js
    assert.ok(detail.includes('完成條件：run: node scripts/a.js'), detail.join(' | '));
```

with, in `tests/pane-todo-press.test.js`:

```js
    assert.ok(detail.includes('驗收：run: node scripts/a.js'), detail.join(' | '));
```

Also in `tests/pane-todo-press.test.js`, line 59's comment, replace:

```js
// todo-acceptance §1: todo-12 rewritten in three sections — its ## 驗收 item is drawn where 完成條件 was.
```

with, in `tests/pane-todo-press.test.js`:

```js
// todo-acceptance §1: todo-12 rewritten in three sections — its ## 驗收 item is drawn where 完成條件 was, under 驗收 (pane-39).
```

5. Run them and watch them pass. tests/pane-todo.test.js and tests/pane-lang.test.js are not edited, and they must stay green:

```
node --test tests/pane-todo-accept-label.test.js tests/pane-todo-press.test.js tests/pane-todo.test.js tests/pane-lang.test.js
```

6. Commit:

```
git add hooks/pane-lang.ts hooks/pane-status.ts tests/pane-todo-accept-label.test.js tests/pane-todo-press.test.js
git commit -m "fix: Pane TODO detail labels ## 驗收 items 驗收 (pane-39)"
```

## Task 3: users.md citations and the init draft of the task tier

**Files:**
- Modify: `docs/02-architecture/users.md` — lines 34-35 cite where the overview's TODO block is placed, pressed and drawn today
- Modify: `docs/01-guide/development.md` — a `**Drafted at init.**` paragraph in `## The task tier`, after the Trovara measurements (:122-127)
- Read: `hooks/pane-svg.ts` — :1414 `const t = todoSvg(`
- Read: `lib/onboard.js` — `isCheckName` (:126-128), `taskCandidates` (:154-182), `writeTask` (:193-235)
- Read: `scripts/docs-check.js` — the `moved:` line it prints
- Test: `tests/users-doc-lines.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus one test.

1. Write the failing test. Create `tests/users-doc-lines.test.js`:

```js
'use strict';
// docs-24 (docs/90-agent/todo/docs-24.md): users.md cites hooks/pane-status.ts and hooks/pane-svg.ts by line,
// each citation with the text it points at, and docs-check reports none of them as moved. `--role reference`
// asks about pages only, so the docs tier is not run from inside a test.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');

test('docs-check prints no moved: line for docs/02-architecture/users.md @docs', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'docs-check.js'), '--role', 'reference', '--root', ROOT], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert.match(r.stdout, /^fankeel docs-check — /m, 'docs-check did not run: ' + r.stderr);
  const moved = r.stdout.split('\n').map((l) => l.trim()).filter((l) => l.startsWith('moved: docs/02-architecture/users.md'));
  assert.deepEqual(moved, []);
});
```

2. Run it and watch it fail on the three `moved:` lines at :34 and :35:

```
node --test tests/users-doc-lines.test.js
```

3. Fix the citations. In `docs/02-architecture/users.md`, replace lines 34-35:

```md
  The overview's TODO block comes right after the spend block (`hooks/pane-status.ts:1223`, `indexOf(v3 ? 'spend' : 'summary')`): one row of TODO, the open count, then each state's word and count, and pressing it opens the Pane's todo tab (`hooks/pane-svg.ts:1278`, `name === 'todo' ? 'todo'`).
  The ring split by state is drawn only on the todo tab (`hooks/pane-svg.ts:1344`, `todoSvg(`).
```

with:

```md
  The overview's TODO block comes right after the summary cards (`hooks/pane-status.ts:1239`, `indexOf('summary') + 0.5`).
  It holds one row of TODO, the open count, then each state's word and count.
  With a survey to show, pressing it opens the Pane's todo tab (`hooks/pane-status.ts:1243`, `todo: 'todo' as const`).
  With none, it opens the station's TODO panel.
  On Desktop the block is drawn as the ring split by state (`hooks/pane-svg.ts:1414`, `const t = todoSvg(`).
```

In the frontmatter of `docs/02-architecture/users.md`, replace:

```md
last_verified: 2026-11-28
```

with, in `docs/02-architecture/users.md`:

```md
last_verified: 2026-11-29
```

4. Add the init paragraph. In `docs/01-guide/development.md`, after the paragraph that ends `project's own file, not here.` (line 127) and before the blank line that comes before `Put no tests in this tier.`, insert:

```md

**Drafted at init.** You need not write the list by hand. `node <plugin>/scripts/onboard.js` prints one line,
`suite task <dir> — npm run <name> — <path:line>`, for each `lint`, `typecheck` or `check:*` script. It looks
in the project's `package.json` and in each first-level `*/package.json` (`lib/onboard.js`, `taskCandidates`).
A script whose name holds `format` or `fix` is left out, and so are test and build. Nothing is printed when
`.fankeel/suite.json` already holds a non-empty `task`. Init shows these lines as a draft. Once you approve it,
`node <plugin>/scripts/onboard.js --write-task` writes them as the `task` key. Every other key in the file keeps
its bytes, and a file that does not parse is left alone. Python checks such as ruff and mypy are not drafted,
because their command cannot be read from the project's settings; add those entries by hand.
```

In the frontmatter of `docs/01-guide/development.md`, replace:

```md
last_verified: 2026-11-14
source_of_truth: package.json, .claude-plugin/plugin.json, knip.json, scripts/todo-check.js, scripts/version.js, scripts/skills-check.js, scripts/stage-registry.js
```

with, in `docs/01-guide/development.md`:

```md
last_verified: 2026-11-29
source_of_truth: package.json, .claude-plugin/plugin.json, knip.json, scripts/todo-check.js, scripts/version.js, scripts/skills-check.js, scripts/stage-registry.js, lib/onboard.js
```

5. Run the test and the TODO's measure, and watch them pass. Also check that neither page gained a docs-check finding:

```
node --test tests/users-doc-lines.test.js
grep -c write-task docs/01-guide/development.md
node scripts/docs-check.js --role reference | grep -E "users.md|development.md"
```

The grep count must be 1 or more. The last command may still show the old `long-sentence` and `bare-code` lines at users.md :16, :17 and :126-:134, which were there before. It must not show `moved:`, or any new finding at users.md :34-:38 or in development.md.

6. Commit:

```
git add docs/02-architecture/users.md docs/01-guide/development.md tests/users-doc-lines.test.js
git commit -m "docs: users.md pane citations moved; development.md drafts the task tier at init (docs-24, init-5)"
```

## Coverage

| promise | task |
|---|---|
| upstream-1 「negations｜誤報引用與選項行」: the negation check in scripts/upstream.js stops counting quoted lines and option lines as negations. tests/upstream-negation-lines.test.js pins this. | Task 1 (the check lives in lib/upstream.js; the test also runs scripts/upstream.js) |
| await-30 「await.js｜brain 卡住無訊號」: the user agreed to close it. | struck — no code; closed by `record.js write` at land (index, line 46) |
| pane-39 「Pane TODO｜驗收欄標錯字」: hooks/pane-lang.ts:106 still reads 「完成條件：」. | Task 2 |
| docs-24 「users.md｜行號引用位移」: scripts/docs-check.js reports users.md:34 and :35 as shifted. | Task 3 |
| init-5 「init｜還沒草擬 task 層」: the code landed in 10a8c464a (lib/onboard.js:184). docs/01-guide/development.md gets the suite `task` tier paragraph. | Task 3 (docs half; the user's Trovara check stays with the user, see notes) |
| entries closed | every entry in §7 is closed by `record.js write` at land, or the land record names why it stays open |
