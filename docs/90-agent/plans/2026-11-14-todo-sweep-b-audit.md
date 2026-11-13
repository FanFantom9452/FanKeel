---
status: design-intent
last_verified: 2026-11-14
---

# audit 被拒紀錄 Implementation Plan

**Goal:** 使用者在 audit gate 拒絕的提議寫進 `.fankeel/audit.json` 的 `rejected`，下次 `docs-audit.js` 不再列同一個候選，reviewer 也不再提同一條程式碼刪減。
**Architecture:** `scripts/docs-audit.js` 加 `readAudit`／`rejectRun` 兩個函式與 `--reject` 旗標，`recordRun` 改成先讀再寫，兩邊互相保留對方的欄位；`sweep()` 在第 2、3、5 節（merge、move、cut 候選）略過紀錄裡的同 target+kind，結果多一個 `rejectedEarlier`，報告末印 `rejected earlier: N`。程式碼刪減由 reviewer 提出，所以 `skills/fankeel-audit/SKILL.md` 給 reviewer 的 brief 帶上紀錄，gate 段寫明拒絕後跑 `--reject`。
**Tech Stack:** Node >=22.13（package.json:8），`node:test`，`node:util` 的 `parseArgs`，無新依賴。
**Spec:** [2026-11-14-land-log-design.md](2026-11-14-land-log-design.md)
**Planned at:** 3278b4d35

## Global Constraints

- Node `>=22.13`（package.json:8）；不加依賴（CONTRIBUTING.md:41）。測試指令 `node --test`（package.json:11）；implementer 只跑 `node --test tests/docs-audit.test.js`，不跑整套。
- `scripts/*.js` 縮排 4 格，`tests/*.test.js` 縮排 2 格（照兩個檔案現況）。
- 每個匯出名字都要有人 import（CONTRIBUTING.md:24）：新匯出的 `readAudit`、`rejectRun` 由 `tests/docs-audit.test.js` 引用。
- `sweep()` 回傳的每個 key 必須在 `tests/docs-audit.test.js:733` 的 `BOOKKEEPING` 或 `:739` 的 `ROW` 裡，否則 `the sweep table names every category sweep() returns` 失敗；新 key `rejectedEarlier` 加進 `BOOKKEEPING`。
- `defects()` 不改：`tests/docs-audit.test.js:640-692` 拿它加總的欄位數對 `docs/90-agent/reference/documents.md` 的 `first five fail the run`。
- `.fankeel/audit.json` 是提交進 repo 的檔（現值 `{"last": "2026-11-01"}`）；`scripts/orient.js:479` 讀它的 `last`，`tests/orient-todo-order.test.js:282` 釘住，所以 `last` 的格式（`YYYY-MM-DD`）不變。
- `skills/fankeel-audit/SKILL.md` 第 217 行必須仍是含 `todo.js new`、`「完成條件：」`、`` `對象｜狀態` `` 的那一行（`tests/todo-gap-wording-b.test.js:15`、`tests/todo-skill-wording-a.test.js:15`）：新文字只能插在 217 行之後。
- 同一檔 `| Section | Defect | What it means |` 到 `## The part only reading finds` 之間的表由 `tests/docs-audit.test.js:765` 檢查，不動；`(eight by default)` 與 `Eight in one response is the default` 要留著（`tests/inflight-text.test.js:30-33`）。
- TODO 條目用 `scripts/todo.js new` 寫：標題 `對象｜狀態`、描述 `現在：… 缺什麼：… 不補會怎樣：…`、body 至少 200 字並有 `完成條件：` 開頭的一行（CONTRIBUTING.md:27、docs/90-agent/reference/todo.md:51）；結案用 `todo.js done <id> --sha <sha>`。在本 task 所在的 checkout 裡跑 `node scripts/todo.js`，不加 `--root`。
- 版號不在這裡動：land 時由 `scripts/version.js` 升（CONTRIBUTING.md:29）。
- TODO 條目內文用繁體中文；SKILL.md 維持英文。

## Risks

- merge 的 target 不是單一路徑而是兩頁 — Task 1、Task 2 — 本 plan 定為 `<a>,<b>`，比對時兩邊排序後再比，所以順序不影響；Task 2 的 SKILL 文字照這個寫，兩個 task 都先看對方用的 `rejectKey` 規則是否一致。
- 被拒的 landed plan 不再算 defect，`docs-audit.js` 可能從 exit 1 變 exit 0 — Task 1 — 這是設計要的（使用者拒絕封存它）；Task 1 不改 `defects()`，只在 `landed` 進清單前略過。
- `node:util` 的 `parseArgs`（`strict: false`）遇到 `--reject` 沒給值時回 `true` — Task 1 — `parseArgs` 把非字串的值轉成 `''`，`main` 對空 target 回 exit 2。
- `todo.js new` 會檢查 body 裡反引號包起來的路徑，指向不存在的檔就拒收並刪檔 — Task 2 — body 只用反引號包已存在的路徑（`agents/fankeel-slimmer.md`、`agents/fankeel-retro.md`、`.fankeel/audit.json`）；跑完確認輸出是 `fankeel todo: docs/90-agent/todo/retro-2.md`。
- SKILL.md 的插入點以行號描述 — Task 2 — 先讀 241-248 行與檔尾，確認錨點文字還在再插。

## Task 1: docs-audit 記錄並略過被拒的提議

**Files:**
- Modify: `scripts/docs-audit.js` — `recordRun` 改為先讀再寫；新增 `readAudit`、`writeAudit`、`rejectKey`、`rejectRun`、`REJECT_KINDS`；`sweep()` 第 2、3、5 節略過被拒候選並回傳 `rejectedEarlier`；`report()` 末尾印 `rejected earlier: N`；`parseArgs`／`main` 加 `--reject`、`--kind`、`--why`
- Read: `lib/report.js` — `section`、`plural` 的用法，不改
- Read: `scripts/orient.js` — :479 讀 `audit.json` 的 `last`，確認格式不變
- Test: `tests/docs-audit.test.js`

**Interfaces:**
- Consumes: none
- Produces:
  - `readAudit(root: string) → object` — `.fankeel/audit.json` 解析後的物件，缺檔或壞 JSON 回 `{}`
  - `rejectRun(root: string, { target: string, kind: 'cut'|'merge'|'move'|'rule', why?: string }, at: number) → { added: boolean, file: string }` — 同 target+kind（merge 的 `<a>,<b>` 不分順序）已有就 `added: false` 不寫
  - `recordRun(root, at)` 保留既有 `rejected`，只改 `last`
  - CLI：`node <plugin>/scripts/docs-audit.js --reject <target> --kind <cut|merge|move|rule> [--why <text>]`，exit 0，印 `rejected: <kind> <target>` 或 `already rejected: <kind> <target>`；target 空或 kind 不在四種內，exit 2，印 `docs-audit: --reject <target> --kind cut|merge|move|rule [--why <text>]`
  - `sweep()` 結果多 `rejectedEarlier: number`；`report()` 在它大於 0 時最後兩行是空行與 `rejected earlier: <n>`
  - target 形狀：pair（merge）`<a>,<b>`、landed plan（move）plan 路徑、orphan（cut）頁面路徑

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. In `tests/docs-audit.test.js`, replace lines 733-734 (the `BOOKKEEPING` set) with:

   ```js
     const BOOKKEEPING = new Set(['tree', 'error', 'since', 'implied', 'markdown',
       'dates', 'pool', 'declaredOf', 'rejectedEarlier']);
   ```

   Then in `tests/docs-audit.test.js`, after line 85 (the end of the `--batches lists the batches…` test), insert:

   ```js

   // TODO audit-13: a proposal the user turned down at one audit's gate is
   // written to .fankeel/audit.json and not offered at the next.
   test('--reject records a turned-down proposal once, and --record keeps it', () => {
     const root = withTree(tree({ 'docs/01-a.md': '# a\n' }), 'flat');
     const file = path.join(root, '.fankeel', 'audit.json');
     const first = audit.main(['--root', root, '--reject', 'docs/02-b.md', '--kind', 'cut', '--why', 'kept on purpose'], NOW);
     assert.equal(first.code, 0);
     assert.equal(first.text, 'rejected: cut docs/02-b.md');
     const again = audit.main(['--root', root, '--reject', 'docs/02-b.md', '--kind', 'cut'], NOW);
     assert.equal(again.text, 'already rejected: cut docs/02-b.md');
     audit.main(['--root', root, '--record'], NOW);
     assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), {
       rejected: [{ target: 'docs/02-b.md', kind: 'cut', date: '2026-08-21', why: 'kept on purpose' }],
       last: '2026-08-21',
     });
     const moved = audit.rejectRun(root, { target: 'docs/plans/x.md', kind: 'move' }, NOW);
     assert.equal(moved.added, true);
     assert.equal(audit.readAudit(root).last, '2026-08-21', '--reject dropped the last-run date');
     assert.equal(audit.readAudit(root).rejected.length, 2);
     assert.equal(audit.rejectRun(root, { target: 'docs/02-b.md', kind: 'merge' }, NOW).added, true,
       'the same target under another kind is another proposal');
     assert.equal(audit.main(['--root', root, '--reject', 'docs/x.md', '--kind', 'delete'], NOW).code, 2);
     assert.equal(audit.main(['--root', root, '--reject', 'docs/x.md'], NOW).code, 2);
     assert.equal(audit.readAudit(root).rejected.length, 3, 'a refused --reject wrote anyway');
   });

   test('a rejected candidate is left out of the sweep and counted as rejected earlier', () => {
     const orphan = withTree(tree({
       'docs/01-a.md': '# a\n',
       'docs/02-b.md': '[a](01-a.md)\n',
     }), 'flat');
     assert.deepEqual(sweep(orphan).orphans, ['docs/02-b.md']);
     audit.main(['--root', orphan, '--reject', 'docs/02-b.md', '--kind', 'cut'], NOW);
     const r = sweep(orphan);
     assert.deepEqual(r.orphans, []);
     assert.equal(r.rejectedEarlier, 1);
     assert.match(audit.report(r), /^rejected earlier: 1$/m);

     // A merge names two pages; the order they were written in is not the proposal.
     const pair = withTree(tree({
       'docs/01-a.md': 'the badge lives in `lib/badge.js`\n',
       'docs/02-b.md': 'badges are written by `lib/badge.js`\n',
       'lib/badge.js': 'x\n',
     }), 'flat');
     assert.equal(sweep(pair).overlaps.length, 1);
     audit.main(['--root', pair, '--reject', 'docs/02-b.md,docs/01-a.md', '--kind', 'merge'], NOW);
     assert.equal(sweep(pair).overlaps.length, 0);
     assert.equal(sweep(pair).rejectedEarlier, 1);

     // A landed plan the user would not archive; a cut on the same path is not that.
     const plan = withTree(tree({
       'docs/plans/2026-01-01-x.md': { body: 'add `lib/badge.js` and `lib/docs.js`\n', age: 60 },
       'lib/badge.js': 'x\n',
       'lib/docs.js': 'x\n',
     }), 'flat');
     audit.rejectRun(plan, { target: 'docs/plans/2026-01-01-x.md', kind: 'cut' }, NOW);
     assert.equal(sweep(plan).landed.length, 1);
     audit.rejectRun(plan, { target: 'docs/plans/2026-01-01-x.md', kind: 'move' }, NOW);
     assert.deepEqual(sweep(plan).landed, []);
     assert.equal(sweep(plan).rejectedEarlier, 1);

     // Nothing rejected: no line at all.
     const clean = withTree(tree({ 'docs/01-a.md': '# a\n' }), 'flat');
     assert.equal(sweep(clean).rejectedEarlier, 0);
     assert.doesNotMatch(audit.report(sweep(clean)), /rejected earlier/);
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/docs-audit.test.js
   ```

   Expected: the two new tests fail (`audit.rejectRun is not a function`, `r.rejectedEarlier` undefined); the rest pass.

3. Write the implementation. In `scripts/docs-audit.js`, replace lines 488-495 (the comment above `recordRun` and `recordRun` itself) with:

   ```js
   // What `orient`'s todo: block reads to say how long since the last audit, and
   // the proposals a user turned down at an earlier audit's gate (TODO
   // audit-13). Committed, like docs.json: it is the project's, not this
   // machine's. Both writers read the file first and keep the other's field —
   // `recordRun` overwrote the whole object before there was a second field.
   const REJECT_KINDS = ['cut', 'merge', 'move', 'rule'];
   const auditFile = (root) => path.join(root, '.fankeel', 'audit.json');

   function readAudit(root) {
       try {
           const parsed = JSON.parse(fs.readFileSync(auditFile(root), 'utf8'));
           return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
       } catch {
           return {};
       }
   }

   function writeAudit(root, data) {
       const file = auditFile(root);
       fs.mkdirSync(path.dirname(file), { recursive: true });
       fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
       return file;
   }

   // A merge names two pages, `<a>,<b>`, and either order is the same proposal.
   const rejectKey = (kind, target) => kind + '\u0000' + (kind === 'merge'
       ? String(target).split(',').map((s) => s.trim()).sort().join(',')
       : String(target).trim());

   function recordRun(root, at) {
       const data = readAudit(root);
       data.last = new Date(at).toISOString().slice(0, 10);
       return writeAudit(root, data);
   }

   function rejectRun(root, { target, kind, why }, at) {
       const data = readAudit(root);
       const rejected = Array.isArray(data.rejected) ? data.rejected : [];
       const key = rejectKey(kind, target);
       if (rejected.some((e) => e && rejectKey(e.kind, e.target) === key)) return { added: false, file: auditFile(root) };
       rejected.push({ target: String(target).trim(), kind, date: new Date(at).toISOString().slice(0, 10), why: why || '' });
       data.rejected = rejected;
       return { added: true, file: writeAudit(root, data) };
   }
   ```

4. In `scripts/docs-audit.js`, in `sweep()`, after the line `const dates = dateSource(root);` (line 512 before step 3's edit), insert:

   ```js

       // Proposals a user already turned down (TODO audit-13). A merge, move or
       // cut candidate the record names is left out below, and counted, so the
       // report can say how many were rather than look cleaner than it is.
       const prior = readAudit(root).rejected;
       const turnedDown = new Set((Array.isArray(prior) ? prior : [])
           .filter((e) => e && REJECT_KINDS.includes(e.kind) && e.target)
           .map((e) => rejectKey(e.kind, e.target)));
       let rejectedEarlier = 0;
       const offered = (kind, target) => {
           if (!turnedDown.has(rejectKey(kind, target))) return true;
           rejectedEarlier++;
           return false;
       };
   ```

5. In `scripts/docs-audit.js`, section 2, replace the three lines that build `overlaps` (`const overlaps = [...pairs.values()].sort(…` through `|| (x.a < y.a ? -1 : x.a > y.a ? 1 : 0));`, lines 664-666 before this task) with:

   ```js
       const overlaps = [...pairs.values()].sort((x, y) => y.shared.length - x.shared.length
           || y.body - x.body
           || (x.a < y.a ? -1 : x.a > y.a ? 1 : 0))
           .filter((p) => offered('merge', p.a + ',' + p.b));
   ```

   In `scripts/docs-audit.js`, section 3, replace the line `landed.push({ file: rel, age: daysBetween(now, at), named: named.length });` with:

   ```js
           if (!offered('move', rel)) continue;
           landed.push({ file: rel, age: daysBetween(now, at), named: named.length });
   ```

   In `scripts/docs-audit.js`, section 5, replace the last line of the `orphans` filter, `&& !['archive', 'fixture', 'todo', 'data'].includes(docs.roleOf(tree, rel)));`, with:

   ```js
           && !['archive', 'fixture', 'todo', 'data'].includes(docs.roleOf(tree, rel))
           && offered('cut', rel));
   ```

   In `scripts/docs-audit.js`, in `sweep()`'s return literal, replace the line `unfiled: unfiled.length,` with:

   ```js
           unfiled: unfiled.length, rejectedEarlier,
   ```

6. In `scripts/docs-audit.js`, in `report()`, replace the block from `if (quiet) {` through the function's closing `return lines.join('\n');` (lines 997-1010 before this task) with:

   ```js
       // TODO audit-13: candidates left out because a user turned them down at
       // an earlier audit's gate. Said in both endings, so a run that went quiet
       // only because of the record still says so.
       const earlier = r.rejectedEarlier ? ['', 'rejected earlier: ' + r.rejectedEarlier] : [];

       if (quiet) {
           lines.push('');
           lines.push('Nothing drifted, nothing stranded, nothing missing from the index, no diagram behind its directory.');
           lines.push('Whether the prose is true is still the reading only you can do.');
           lines.push(...earlier);
           return lines.join('\n');
       }

       lines.push('');
       lines.push('Drift, landed plans, a broken index, a diagram behind its directory and a');
       lines.push('stale flow region are');
       lines.push('defects. Pairs, orphans, uncovered directories, unresolved source_of_truth');
       lines.push('entries and the undeclared count are context — a pair sharing a file is');
       lines.push('where a contradiction could live, not evidence that one does.');
       lines.push(...earlier);
       return lines.join('\n');
   ```

7. In `scripts/docs-audit.js`, in `parseArgs`, replace `const TAKES_VALUE = new Set(['--root', '--since', '--batch']);` with:

   ```js
       const TAKES_VALUE = new Set(['--root', '--since', '--batch', '--reject', '--kind', '--why']);
   ```

   In `scripts/docs-audit.js`, in `parseArgs`'s `options`, replace `batches: { type: 'boolean' }, batch: { type: 'string' }, record: { type: 'boolean' },` with:

   ```js
               batches: { type: 'boolean' }, batch: { type: 'string' }, record: { type: 'boolean' },
               reject: { type: 'string' }, kind: { type: 'string' }, why: { type: 'string' },
   ```

   In `scripts/docs-audit.js`, in `parseArgs`'s returned object, replace `record: Boolean(values.record),` with:

   ```js
           record: Boolean(values.record),
           // `--reject` given with no value comes back `true`; '' is refused in main().
           reject: values.reject === undefined ? null : (typeof values.reject === 'string' ? values.reject : ''),
           kind: typeof values.kind === 'string' ? values.kind : '',
           why: typeof values.why === 'string' ? values.why : '',
   ```

8. In `scripts/docs-audit.js`, in `main`, replace its first two lines (`const { root, since, settled, quiet, batches: listing, batch, record } = parseArgs(argv);` and `const at = …;`) with:

   ```js
       const { root, since, settled, quiet, batches: listing, batch, record, reject, kind, why } = parseArgs(argv);
       const at = typeof now === 'number' ? now : Date.now();
       // Not a run: it writes one rejected proposal and stops, so no sweep and no --record.
       if (reject !== null) {
           if (!reject.trim() || !REJECT_KINDS.includes(kind)) {
               return { text: 'docs-audit: --reject <target> --kind ' + REJECT_KINDS.join('|') + ' [--why <text>]', code: 2 };
           }
           const done = rejectRun(root, { target: reject, kind, why }, at);
           return { text: (done.added ? 'rejected: ' : 'already rejected: ') + kind + ' ' + reject.trim(), code: 0 };
       }
   ```

   In `scripts/docs-audit.js`, replace the `module.exports` line with:

   ```js
   module.exports = { sweep, report, main, parseArgs, defects, pointsAt, DEFAULT_SINCE, batches, recordRun, readAudit, rejectRun, BATCH_PAGES, staleFlows };
   ```

9. Run it and watch it pass:

   ```
   node --test tests/docs-audit.test.js
   ```

   Expected: every test passes, including the existing `--batches lists the batches…` (its `audit.json` is still `{ last: '2026-08-21' }`) and `the sweep table names every category sweep() returns`.

10. Commit:

    ```
    git add scripts/docs-audit.js tests/docs-audit.test.js
    git commit -m "feat: docs-audit records turned-down proposals and leaves them out"
    ```

## Task 2: audit SKILL 寫入與帶上被拒紀錄，另開 slimmer／retro 條目，結案 audit-13

**Files:**
- Modify: `skills/fankeel-audit/SKILL.md` — 248 行後加 reviewer brief 帶 `rejected` 的段落；檔尾 `## The question at the end` 加 gate 拒絕後跑 `--reject` 的段落
- Modify: `docs/90-agent/todo/retro-2.md` — 新條目，由 `scripts/todo.js new` 建立：slimmer、retro 被拒的提議沒有紀錄
- Modify: `docs/90-agent/todo/audit-13.md` — 由 `scripts/todo.js done` 改成 `state: done`
- Read: `scripts/docs-audit.js` — Task 1 的 `--reject` 旗標、`rejected earlier:` 行
- Read: `agents/fankeel-slimmer.md` — :68 的 Refuse 段，新條目的來源
- Read: `agents/fankeel-retro.md` — :103 被拒 diff 的去向，新條目的來源
- Read: `scripts/todo.js` — `new`、`done` 的參數
- Read: `docs/90-agent/reference/todo.md` — 條目格式
- Test: `tests/docs-audit.test.js`

**Interfaces:**
- Consumes: Task 1 的 CLI `docs-audit.js --reject <target> --kind <cut|merge|move|rule> [--why <text>]`、merge target 形狀 `<a>,<b>`、報告行 `rejected earlier: <n>`
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/docs-audit.test.js`, after the test `a rejected candidate is left out of the sweep and counted as rejected earlier` (added by Task 1), insert:

   ```js

   // TODO audit-13, the skill's half: the gate writes what was turned down, and
   // the code-cut reviewers are briefed with it — docs-audit.js cannot skip a
   // proposal a reviewer makes.
   test('the audit skill writes turned-down proposals and briefs reviewers with them', () => {
     const text = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-audit', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
     assert.match(text, /node <plugin>\/scripts\/docs-audit\.js --reject <target> --kind <cut\|merge\|move\|rule>/);
     assert.match(text, /read `rejected` in `\.fankeel\/audit\.json`/);
     assert.match(text, /`rejected earlier: <n>`/);
     assert.match(text, /for a merge the two pages as `<a>,<b>`/);
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/docs-audit.test.js
   ```

   Expected: only the new test fails.

3. Write the skill text. Read `skills/fankeel-audit/SKILL.md` lines 241-248 first and confirm line 248 is the `` `node <plugin>/scripts/test-audit.js [--root <dir>]` lists stale and duplicate tests, deleting none. `` line. In `skills/fankeel-audit/SKILL.md`, after that line, insert:

   ```md

   **What the user already turned down is not offered again.** Before the three
   reviewers go out, read `rejected` in `.fankeel/audit.json` and put every
   `cut` and `rule` entry in each reviewer's brief as a list, one
   `target — why` per line, with the instruction: a cut whose target is on that
   list — the same path, or the same `path:line` — is not returned.
   `docs-audit.js` leaves out the merge, move and cut candidates it finds there
   itself and prints `rejected earlier: <n>` at the foot of its report; quote
   that line with the rest of its output.
   ```

   In `skills/fankeel-audit/SKILL.md`, at the end of the file (after `the intent.`, the last line of `## The question at the end`), append:

   ```md

   **Every proposal the user turns down is written down before the run ends.**
   For each cut, merge, archive or rule change the user did not pick, run once:
   `node <plugin>/scripts/docs-audit.js --reject <target> --kind <cut|merge|move|rule> --why "<the user's reason, or the option picked instead>"`.
   `<target>` is the path or `path:line` the proposal pointed at, and for a
   merge the two pages as `<a>,<b>`, in either order. A pair, a landed plan and
   an orphan the sweep listed are `merge`, `move` and `cut`; a code cut from a
   reviewer is `cut`; a rule the prompt lens proposed retiring is `rule`. The
   same target and kind is recorded once, so running it twice is harmless.
   Commit `.fankeel/audit.json` with the rest of the run.
   ```

4. Run it and watch it pass:

   ```
   node --test tests/docs-audit.test.js
   ```

   Expected: every test passes. Also confirm line 217 still holds `todo.js new`:

   ```
   node --test tests/todo-gap-wording-b.test.js tests/todo-skill-wording-a.test.js tests/inflight-text.test.js
   ```

5. Open the slimmer／retro entry. First confirm no entry covers it and the id is free:

   ```sh
   grep -l "被拒" docs/90-agent/todo/*.md
   ls docs/90-agent/todo/retro-2.md
   ```

   Expected: only `audit-13.md` and entries about other subjects (gate-12, tune-3 and the like); `ls` reports no such file. Then, from the checkout this task builds in:

   ```sh
   node scripts/todo.js new --id retro-2 --label retro --state ready \
     --title 'slimmer、retro｜被拒的提議會重提' \
     --description '現在：audit 已把使用者拒絕的提議記在 .fankeel/audit.json 的 rejected，下次不再提；slimmer 與 retro 沒有這種紀錄。 缺什麼：slimmer 的 merge、刪除提議與 retro 的 skill 修改 diff 在 gate 被拒後沒有寫下來，下一次派出時不知道。 不補會怎樣：同一條被拒的刪減或修改可能每次都再提一次；目前沒有重複發生的證據，優先序低。' \
     --body '來源：docs/90-agent/plans/2026-11-14-land-log-design.md 第 3 節最後一條。audit 被拒紀錄這輪只做 audit（scripts/docs-audit.js 的 --reject 與 `.fankeel/audit.json` 的 rejected），slimmer 與 retro 有同樣的缺口，設計時決定另開這條。`agents/fankeel-slimmer.md` 的 Refuse 段要使用者核准才刪記憶檔或合併，但被拒的 merge 與刪除沒有地方記；`agents/fankeel-retro.md` 的 diff 在下一個 gate 被拒後同樣沒有紀錄，下一次 retro 讀到同樣的對話又會提同一塊。要變成：兩個 agent 被拒的提議寫進一份紀錄（可沿用 audit 的 rejected 欄位與 --reject，或各自一份），session 派出它們時把紀錄放進 brief，不再提同一條。優先序低，目前沒有重複發生的證據。
   完成條件：slimmer 與 retro 被拒的提議各自寫進一份紀錄，下次派出時 brief 帶著它，有測試或檢查釘住同一條不再出現。'
   ```

   Expected output: `fankeel todo: docs/90-agent/todo/retro-2.md`. A `not filed` line names a path the body cites that the tree lacks — take its backticks off and run again.

6. Commit:

   ```
   git add skills/fankeel-audit/SKILL.md tests/docs-audit.test.js docs/90-agent/todo/retro-2.md
   git commit -m "docs: audit skill writes turned-down proposals and briefs reviewers with them"
   ```

7. Close audit-13 on Task 1's commit, check the folder, and commit:

   ```sh
   node scripts/todo.js done audit-13 --sha "$(git log -1 --format=%h -- scripts/docs-audit.js)"
   node scripts/todo-check.js
   git add docs/90-agent/todo/audit-13.md
   git commit -m "docs: close audit-13"
   ```

   Expected: `audit-13.md` reads `state: done` with a `done:` record; `todo-check.js` reports no finding for `audit-13` or `retro-2`.

## Coverage

| promise | task |
|---|---|
| `.fankeel/audit.json` 加 `rejected: [{target, kind, date, why}]`；`target` 是提議指向的路徑或 `path:line`，`kind` 是 `cut`\|`merge`\|`move`\|`rule`。 | Task 1 |
| `scripts/docs-audit.js --reject <target> --kind <k> [--why <text>]` 附加一筆（同 target+kind 不重複），沿用 :491 的寫法。 | Task 1 |
| `docs-audit.js` 列 merge/move/cut 候選時，略過 `rejected` 裡同 target+kind 的，報告末印 `rejected earlier: N`。 | Task 1 |
| skills/fankeel-audit/SKILL.md 的 gate 段：使用者拒絕的每一條，在收尾前跑一次 `--reject`；提出程式碼刪減前讀 `rejected`。 | Task 2 |
| slimmer、retro 也有同樣問題（agents/fankeel-slimmer.md:68）；這輪不做，TODO 另開一條。 | Task 2 |
| `tests/docs-audit.test.js` 加：`--reject` 後同一候選不再出現，`rejected earlier: 1`。 | Task 1 |
