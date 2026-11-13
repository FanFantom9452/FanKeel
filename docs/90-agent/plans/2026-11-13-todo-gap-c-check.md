---
status: design-intent
last_verified: 2026-11-13
---

# todo-check 報 no gap / no bar title Implementation Plan

**Goal:** `node scripts/todo-check.js` reports an error for every open entry whose description is not `現在：… 缺什麼：… 不補會怎樣：…` or whose title is not `對象｜狀態`.
**Architecture:** `folderProblems` in `scripts/todo-check.js` gets two more `on(...)` rules beside `no description`, calling `gapOf` and `barTitle` that group A exports from `lib/todo.js`. The tests whose folder fixtures held plain entries get marked titles and three-part descriptions so they keep asserting what they asserted; the station's 記成 TODO test posts the form shape group A's `fromLine` splits, and gains a refusal for a plain line.
**Tech Stack:** Node >=22.13, CommonJS, `node:test`; no dependencies.
**Spec:** [2026-11-13-todo-gap-design.md](2026-11-13-todo-gap-design.md) §2 (the todo-check bullet). Index: [2026-11-13-todo-gap-index.md](2026-11-13-todo-gap-index.md), group C.

## Global Constraints

- Node `>=22.13` (`package.json` `engines.node`); no new dependency.
- A test runs as `node --test <file>`; the implementer runs only its own test files, never the full suite.
- Commit subject matches `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`.
- `scripts/todo-check.js` uses 4-space indentation; the test files under `tests/` use 2 spaces except `tests/station-todo-files.test.js`, which uses 4 — keep each file's own.
- `lib/todo.js` is group A's (`owns` cell of row A): read it, never modify it. The names taken from it are only the ones in the index's `## 共用介面`: `gapOf(description) → { now, gap, cost } | null`, `barTitle(title) → boolean`.
- The two problems are errors, not warnings (no `warn: true`), with exactly these kinds and details (index `## 共用介面`):
  - `kind: 'no gap'`, detail `the description needs 現在：… 缺什麼：… 不補會怎樣：…, each once and in that order.`
  - `kind: 'no bar title'`, detail `the title is 對象｜狀態 — one full-width ｜ with text on both sides.`
- Only entries whose `state` is not `done` are checked.
- `tests/todo-new-reason.test.js` is group A's; do not touch it.

## Risks

- Group A lands `gapOf` / `barTitle` with a different export name or shape — Task 1 — first step checks `node -e "const t=require('./lib/todo.js'); console.log(typeof t.gapOf, typeof t.barTitle)"` prints `function function`; if not, stop and report rather than define them here.
- Group A also makes `lib/todo.js` `add()` itself refuse a plain description or title (the spec only names `todo.js new`) — Task 1 — `grep -n "gapOf\|barTitle" lib/todo.js` inside `function add`; if it does, the plain-line POST in `tests/station-todo-files.test.js` returns A's message rather than `no gap — …`, and the remaining plain `lib.add` calls in `tests/todo-check-folder.test.js` (lines 157-265, untouched here) throw: give each of those the `GAP(...)` description and a `｜` title the same way, and assert the plain POST's 400 with `/no gap|現在：/` instead.
- Group A's orient change (`待決定` lines show `[id] title`, design §3) is not in `## 共用介面`, and `tests/todo-check-folder.test.js:194` asserts the old `[q-1] 〔q〕a question` — Task 1 — the step that edits that test accepts the title with or without the `〔q〕` label; run the file and read the actual orient line if it still fails.
- This group runs after D1-D5 (index build order), so the real tree already holds the rewritten entries — Task 1 — the before count runs on an export of the pre-D commit 54697ff37 (step 10's second branch), the after count on the tree as it is (step 11).
- Other projects that use fankeel: after they upgrade, `todo-check` reports `no gap` and `no bar title` on every open entry they wrote before this format, so their land/audit runs of todo-check go red and the station's 記成 TODO refuses plain lines until the entries are rewritten — Task 1 — not fixable here; the implementer names it in the commit body so the release note carries it.

## Task 1: todo-check 對沒有三段式或沒有｜的未完成條目報 error

**Files:**
- Modify: `scripts/todo-check.js` — import `gapOf`, `barTitle`; two error rules in `folderProblems`
- Read: `lib/todo.js` — `gapOf`, `barTitle`, `fromLine`, `add`, `serialize`, `close` (group A's; not changed)
- Read: `scripts/station.js` — `addTodoFile` (313-334): the first new todo-check problem becomes the 400 text `<kind> — <detail>`
- Read: `tests/tmp.js` — the temp-dir helper the tests use
- Read: `scripts/orient.js` — group A's `[id] title` decision line, which step 6's orient assertion matches (not changed)
- Test: `tests/todo-check-gap.test.js`
- Test: `tests/todo-check-folder.test.js`
- Test: `tests/todo-check-claims.test.js`
- Test: `tests/station-todo-files.test.js`

**Interfaces:**
- Consumes: `gapOf(description: string) → { now, gap, cost } | null` and `barTitle(title: string) → boolean`, both from `lib/todo.js` (group A, index `## 共用介面`); group A's `fromLine(text, link, state)` taking the text before `現在：` as the title and from `現在：` on as the description (index, paragraph after the title).
- Produces: todo-check problems `{ line: 1, file, kind: 'no gap', detail }` and `{ line: 1, file, kind: 'no bar title', detail }` with the details in Global Constraints, `no gap` pushed before `no bar title` for the same entry.

**Dispatch:** implementer, opus, high — 架構類任務（class architectural）一律 high

### Steps

1. Check group A's names are there:

   ```
   node -e "const t=require('./lib/todo.js'); console.log(typeof t.gapOf, typeof t.barTitle)"
   ```

   Expected: `function function`. Anything else: stop and report.

2. Write the failing test. Create `tests/todo-check-gap.test.js`:

   In `tests/todo-check-gap.test.js`:

   ```js
   'use strict';

   // todo-check's no gap and no bar title (docs/90-agent/plans/2026-11-13-todo-gap-design.md §2):
   // an open entry whose description is not 現在：… 缺什麼：… 不補會怎樣：…, or whose
   // title is not 對象｜狀態, is an error; a done entry is history and is not asked.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const check = require('../scripts/todo-check.js');
   const lib = require('../lib/todo.js');
   const tmp = require('./tmp.js');

   const BODY = 'b'.repeat(200);
   const GOOD = '現在：測試整套跑才偶爾紅。 缺什麼：還沒找到是哪兩個測試互相干擾。 不補會怎樣：每次 land 都要重跑一次整套。';
   const NO_GAP = 'the description needs 現在：… 缺什麼：… 不補會怎樣：…, each once and in that order.';
   const NO_BAR = 'the title is 對象｜狀態 — one full-width ｜ with text on both sides.';

   function root() {
     const dir = tmp('fankeel-todogap-');
     fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
     fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
     fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
       { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
     return dir;
   }
   const put = (dir, id, fields) => fs.writeFileSync(path.join(dir, 'docs', 'todo', id + '.md'), lib.serialize(Object.assign(
     { label: '', title: '測試｜偶發紅', description: GOOD, state: 'ready', link: '', group: '', timing: '', stamp: '', done: null, body: BODY },
     fields)));
   const gapKinds = (r) => r.problems.filter((p) => p.kind === 'no gap' || p.kind === 'no bar title')
     .map((p) => p.file + ' ' + p.kind).sort();

   test('an open entry with 對象｜狀態 and all three parts raises neither error', () => {
     const dir = root();
     put(dir, 'ok-1', {});
     const r = check.check(dir);
     assert.deepEqual(r.problems, []);
     assert.ok(!r.warnings.some((p) => p.kind === 'no gap' || p.kind === 'no bar title'));
   });

   test('a description missing a marker, out of order, repeated or plain is a no gap error', () => {
     const dir = root();
     put(dir, 'gap-1', { description: '缺什麼：還沒找到。 不補會怎樣：一直重跑。' });
     put(dir, 'gap-2', { description: '現在：偶爾紅。 不補會怎樣：一直重跑。' });
     put(dir, 'gap-3', { description: '現在：偶爾紅。 缺什麼：還沒找到。' });
     put(dir, 'gap-4', { description: '現在：偶爾紅。 不補會怎樣：一直重跑。 缺什麼：還沒找到。' });
     put(dir, 'gap-5', { description: '現在：偶爾紅。 缺什麼：還沒找到。 缺什麼：又一次。 不補會怎樣：一直重跑。' });
     put(dir, 'gap-6', { description: 'two tests go red only in the full suite' });
     const r = check.check(dir);
     assert.deepEqual(gapKinds(r), ['1', '2', '3', '4', '5', '6'].map((n) => 'docs/todo/gap-' + n + '.md no gap'));
     for (const p of r.problems.filter((x) => x.kind === 'no gap')) {
       assert.equal(p.detail, NO_GAP);
       assert.equal(p.warn, undefined, 'an error, not a warning');
     }
   });

   test('a title with no ｜, two ｜, an ASCII | or an empty side is a no bar title error', () => {
     const dir = root();
     put(dir, 'bar-1', { title: '測試偶發紅' });
     put(dir, 'bar-2', { title: '測試｜偶發｜紅' });
     put(dir, 'bar-3', { title: '測試|偶發紅' });
     put(dir, 'bar-4', { title: '｜偶發紅' });
     put(dir, 'bar-5', { title: '測試｜ ' });
     const r = check.check(dir);
     assert.deepEqual(gapKinds(r), ['1', '2', '3', '4', '5'].map((n) => 'docs/todo/bar-' + n + '.md no bar title'));
     for (const p of r.problems.filter((x) => x.kind === 'no bar title')) assert.equal(p.detail, NO_BAR);
   });

   test('every open state is checked, and a done entry is not', () => {
     const dir = root();
     const plain = { title: 'plain', description: 'plain' };
     put(dir, 'r-1', Object.assign({ state: 'ready' }, plain));
     put(dir, 'd-1', Object.assign({ state: 'decision' }, plain));
     put(dir, 'b-1', Object.assign({ state: 'blocked', group: 'g', timing: 'after: x', stamp: '2026-11-13' }, plain));
     put(dir, 'w-1', Object.assign({ state: 'watch', group: 'h', timing: 'if: x', stamp: '2026-11-13' }, plain));
     put(dir, 'x-1', Object.assign({ state: 'done', done: { at: '2026-11-13', sha: 'abcdef1', disposition: 'done', session: '' } }, plain));
     const got = gapKinds(check.check(dir));
     for (const id of ['r-1', 'd-1', 'b-1', 'w-1']) {
       assert.ok(got.includes('docs/todo/' + id + '.md no gap'), id + ' no gap not in ' + JSON.stringify(got));
       assert.ok(got.includes('docs/todo/' + id + '.md no bar title'), id + ' no bar title not in ' + JSON.stringify(got));
     }
     assert.ok(!got.some((k) => k.startsWith('docs/todo/x-1.md')), 'a done entry raises neither');
   });

   test('one entry with both faults reports no gap first, and the run fails', () => {
     const dir = root();
     put(dir, 'both-1', { title: 'plain', description: 'plain' });
     const r = check.check(dir);
     assert.deepEqual(r.problems.map((p) => p.kind), ['no gap', 'no bar title']);
     const run = check.main(['--root', dir]);
     assert.equal(run.ok, false);
     assert.ok(run.text.includes('docs/todo/both-1.md:1  no gap — ' + NO_GAP), run.text);
     assert.ok(run.text.includes('docs/todo/both-1.md:1  no bar title — ' + NO_BAR), run.text);
   });
   ```

3. Run it and watch it fail:

   ```
   node --test tests/todo-check-gap.test.js
   ```

   Expected: the first test passes; the other four fail (no `no gap` / `no bar title` problems exist yet).

4. Write the implementation. In `scripts/todo-check.js`, the destructuring of `lib/todo.js` at lines 55-58 gains the two names:

   In `scripts/todo-check.js`, replace lines 55-58 with:

   ```js
   const {
       SECTIONS, TIMED, RETIRED, STALE_DAYS, REREAD_DAYS, MAX_TITLE_WIDTH, completionsPage,
       DATE, conditionAt, mmdd, linksIn, entries, timings, STATES, ID, ISO, folderOf, load, MIN_BODY_CHARS, bodyChars,
       gapOf, barTitle,
   } = require('../lib/todo.js');
   ```

   Then in `scripts/todo-check.js`, in `folderProblems`, directly after the line `if (!e.description) on(e.file, 'no description', 'the description is the line the index shows.');` (line 309), add:

   ```js
           // The line the user reads is the gap: what is there now, what is missing,
           // what it costs to leave it (2026-11-13, docs/90-agent/plans/2026-11-13-todo-gap-design.md §2).
           // A done entry is history and keeps whatever it was written with.
           if (e.state !== 'done' && gapOf(e.description || '') === null) {
               on(e.file, 'no gap', 'the description needs 現在：… 缺什麼：… 不補會怎樣：…, each once and in that order.');
           }
           if (e.state !== 'done' && !barTitle(e.title || '')) {
               on(e.file, 'no bar title', 'the title is 對象｜狀態 — one full-width ｜ with text on both sides.');
           }
   ```

5. Run it and watch it pass:

   ```
   node --test tests/todo-check-gap.test.js
   ```

   Expected: 5 pass, 0 fail.

6. Fix `tests/todo-check-folder.test.js`, whose fixtures at lines 37-127 hold plain open entries and assert no problems. Same intent, marked fixtures.

   In `tests/todo-check-folder.test.js`, after line 18 (`const BODY = 'b'.repeat(200);`), add:

   ```js
   // An open entry's title is 對象｜狀態 and its description has the three parts,
   // or todo-check reports no bar title / no gap (docs/90-agent/plans/2026-11-13-todo-gap-design.md §2).
   const GAP = (now) => '現在：' + now + ' 缺什麼：還沒做。 不補會怎樣：一直開著。';
   ```

   In `tests/todo-check-folder.test.js`, line 39 becomes:

   ```js
     lib.add(dir, { label: 'a', title: '條目｜一', description: GAP('first — [a.md](docs/a.md).'), state: 'ready', body: BODY });
   ```

   In `tests/todo-check-folder.test.js`, line 53 becomes:

   ```js
     lib.add(dir, { label: 'a', title: '條目｜一', description: GAP('first — [a.md](docs/a.md).'), state: 'ready', body: BODY });
   ```

   In `tests/todo-check-folder.test.js`, lines 61-63 become:

   ```js
     lib.add(dir, { label: 'a', title: '條目｜thin', description: GAP('thin one'), state: 'decision', body: 'b'.repeat(199) });
     lib.add(dir, { label: 'a', title: '條目｜full', description: GAP('full one'), state: 'decision', body: BODY });
     lib.add(dir, { label: 'a', title: '條目｜shut', description: GAP('shut one'), state: 'ready' });
   ```

   In `tests/todo-check-folder.test.js`, after line 78 (`const DESC = …`), add:

   ```js
   const GAP_DESC = GAP(DESC);
   ```

   In `tests/todo-check-folder.test.js`, lines 114-115 become:

   ```js
     lib.add(dir, { label: 'a', title: '條目｜只有範本', description: GAP_DESC, state: 'decision', body: TEMPLATE });
     lib.add(dir, { label: 'a', title: '條目｜有原因', description: GAP_DESC, state: 'decision', body: TEMPLATE + '\n\n' + 'why '.repeat(60) });
   ```

   In `tests/todo-check-folder.test.js`, lines 123-124 become:

   ```js
     lib.add(dir, { label: 'a', title: '條目｜短', description: GAP_DESC, state: 'decision', body: TEMPLATE + '\n\n' + 'r'.repeat(199) });
     lib.add(dir, { label: 'a', title: '條目｜夠', description: GAP_DESC, state: 'decision', body: TEMPLATE + '\n\n' + 'r'.repeat(200) });
   ```

   In `tests/todo-check-folder.test.js`, line 131 becomes:

   ```js
     lib.add(dir, { label: 'a', title: '條目｜關了', description: GAP_DESC, state: 'ready', body: TEMPLATE });
   ```

   In `tests/todo-check-folder.test.js`, the orient test's entries (lines 186-187) — group A shows `待決定` as `[id] title` — become:

   ```js
     lib.add(dir, { label: 'r', title: '可做｜ready', description: GAP('ready one'), state: 'ready', body: BODY });
     lib.add(dir, { label: 'q', title: '問題｜待回答', description: GAP('a question'), state: 'decision', body: BODY });
   ```

   In `tests/todo-check-folder.test.js`, lines 193-194 (the `[r-1] ready` and `[q-1] 〔q〕a question` assertions) become:

   ```js
     assert.match(out, /^ {4}\[r-1\] 可做｜ready$/m);
     assert.match(out, /^ {4}\[q-1\] (〔q〕)?問題｜待回答$/m);
   ```

7. Fix `tests/todo-check-claims.test.js`, whose `entry` helper (line 36) writes a plain open entry and whose tests assert exact kind lists.

   In `tests/todo-check-claims.test.js`, line 36 becomes:

   ```js
   // The title and description are in the 2026-11-13 shape, so the only problems are the claims'.
   const entry = (dir, claims) => lib.add(dir, { label: 'c', title: '計數｜待核對', description: '現在：條目裡寫了數字。 缺什麼：要跟樹上的數目對。 不補會怎樣：數字過期沒人發現。', state: 'ready', body: claims + PAD });
   ```

8. Fix `tests/station-todo-files.test.js`: the fixture's open entries get the shape, the form posts the shape group A's `fromLine` splits, and a plain line is now refused with `no gap`.

   In `tests/station-todo-files.test.js`, after line 20 (`const SID = …`), add:

   ```js
   // 記成 TODO's text in the 2026-11-13 shape: group A's fromLine takes what is before 現在： as the
   // title and from 現在： on as the description; a line without it is refused with todo-check's no gap.
   const GAP = '現在：表單送來一個問題。 缺什麼：還沒有人回答。 不補會怎樣：問題會被忘掉。';
   const FORM = (what) => '〔station〕station｜' + what + ' ' + GAP;
   ```

   In `tests/station-todo-files.test.js`, lines 34-35 become:

   ```js
       lib.add(r1, { label: 'a', title: '條目｜一', description: GAP + ' — [station.md](docs/station.md).', state: 'ready', body: BODY });
       lib.add(r1, { label: 'a', title: '條目｜二', description: GAP, state: 'decision', body: BODY });
   ```

   In `tests/station-todo-files.test.js`, lines 81-88 become:

   ```js
           const dead = await post({ text: FORM('死連結'), link: 'docs/nope.md', body: BODY });
           assert.deepEqual([dead.status, dead.text.startsWith('dead link — docs/nope.md')], [400, true]);
           assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a refused entry leaves no file');
           const plain = await post({ text: '〔station〕a new question', link: 'docs/station.md', body: BODY });
           assert.equal(plain.status, 400);
           assert.ok(plain.text.startsWith('no gap — the description needs 現在：'), plain.text);
           assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a plain line leaves no file');
           const ok = await post({ text: FORM('一個新問題'), link: 'docs/station.md', body: BODY });
           assert.equal(ok.status, 201, ok.text);
           assert.equal(ok.text.trim(), 'station-1');
           const made = lib.parse(fs.readFileSync(path.join(dir, 'station-1.md'), 'utf8'));
           assert.deepEqual([made.label, made.state, made.link, made.body], ['station', 'decision', 'docs/station.md', BODY]);
           assert.deepEqual([made.title, made.description], ['station｜一個新問題', GAP]);
   ```

9. Run the four test files:

   ```
   node --test tests/todo-check-gap.test.js
   node --test tests/todo-check-folder.test.js
   node --test tests/todo-check-claims.test.js
   node --test tests/station-todo-files.test.js
   ```

   Expected: every test passes. A failure at `[q-1]` means group A's orient line differs from `[id] title`: print `out` in that test once, match the assertion to the line orient actually prints for a decision entry (keeping the id and the title in it), and say so in the report.

10. Record the spec's "改寫前開這條檢查會報 37 個 error" on this repository's own tree. First see whether any D group has rewritten entries since this plan's base:

    ```
    git log --oneline 54697ff37..HEAD -- docs/90-agent/todo
    ```

    Empty output: run on the tree as it is, the output kept in the task's scratch directory (`.fankeel/build/<task>/scratch/`, mkdir it):

    ```
    node scripts/todo-check.js > <scratch>/todo-check-before.txt; grep -c ':1  no gap — ' <scratch>/todo-check-before.txt; grep -c ':1  no bar title — ' <scratch>/todo-check-before.txt
    ```

    Any output from the `git log`: run on the pre-D tree instead, exported into the same scratch directory:

    ```
    mkdir -p <scratch>/pre-d && git archive 54697ff37 | tar -x -C <scratch>/pre-d && node scripts/todo-check.js --root <scratch>/pre-d > <scratch>/todo-check-before.txt; grep -c ':1  no gap — ' <scratch>/todo-check-before.txt; grep -c ':1  no bar title — ' <scratch>/todo-check-before.txt
    ```

    Expected: `37` and `37` (the 37 open entries in docs/90-agent/todo, none of which has a `｜` title yet); the run itself exits 1. Put both counts in the report and in the commit body; any other number goes in the report with the file list.

11. Record the spec's "改寫後 0 error" on the tree as it is, after D1-D5's rewrites:

    ```
    node scripts/todo-check.js > <scratch>/todo-check-after.txt; echo exit $?; grep -c ' no gap — | no bar title — ' <scratch>/todo-check-after.txt
    ```

    Expected: `exit 0` and `0`. Any `no gap` or `no bar title` line names an entry D1-D5 left unrewritten: stop and report the file, do not rewrite it here. The criterion's "37 個 error" counts entries: step 10's 37 and 37 are the same 37 entries, each failing both rules. Put both runs' counts in the report and the commit body.

12. Commit:

    ```
    git add scripts/todo-check.js tests/todo-check-gap.test.js tests/todo-check-folder.test.js tests/todo-check-claims.test.js tests/station-todo-files.test.js
    git commit -F <message file>
    ```

    Message: subject `feat(todo-check): no gap and no bar title on open entries`; body with the step 10 counts (`before the rewrite: 37 no gap, 37 no bar title`) and the line `Projects using fankeel see both errors on every open entry written before this format until it is rewritten.`

## Coverage

| promise | task |
|---|---|
| `todo-check.js` 對未完成的條目：description 缺標記、或標題缺 `｜`，報 error。37 條改寫完才開這條檢查，所以改寫和這條檢查放在同一次 land。 | Task 1 (the error rules); the same-land half: this group runs after D1-D5 in the index's build order, and step 11 refuses to finish while an open entry still fails |
| `node scripts/todo-check.js` 在 37 條改寫後 0 error；改寫前開這條檢查會報 37 個 error。 | Task 1 step 10 (the before half, 37 entries) and step 11 (0 error after D1-D5) |
