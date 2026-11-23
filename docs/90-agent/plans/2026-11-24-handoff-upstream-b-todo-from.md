---
status: design-intent
task: task-20261123T160542
---

# 換手對回上游 B：todo.js new --from Implementation Plan

**Goal:** `scripts/todo.js new` 接受可重複的 `--from <判決路徑>`，寫檔後拿每份判決跑 `negations`，有 MISSING 就印出、刪檔、exit 1。
**Architecture:** 只動 `scripts/todo.js` 的 `new` 分支：寫檔前先把每個 `--from` 讀成 `{ file, text, number }`（找不到就在寫檔前拒收），`checkFile` 通過之後呼叫 group A 的 `lib/upstream.js` `negations(upstream, productText)`，拒收走和 `checkFile` 同一條路（`fs.unlinkSync(made.path)` 再回 `ok: false`）。`lib/upstream.js` 在分支裡才 `require`，沒給 `--from` 的 `new` 不碰它。
**Tech Stack:** Node >=22.13（`package.json` `engines`），`node:util` `parseArgs`（`multiple: true`），`node:test`，無外部依賴。
**Spec:** [2026-11-24-handoff-upstream-design.md](2026-11-24-handoff-upstream-design.md)
**Planned at:** 3694bbd92

上游原文：TODO「換手｜細節一層層流失」（`docs/90-agent/todo/handoff-5.md`）第 11 行記的漏寫「不要」類規定（不要一題多選、不要 data URI），就是這一組在開 TODO 時擋下的那一類。

## Global Constraints

- `package.json`：`"engines": { "node": ">=22.13" }`，沒有 `dependencies`；不得新增依賴。
- `scripts/todo.js` 的寫法照現有：`'use strict';`、4 格縮排、單引號、`main(argv, now)` 回傳 `{ text, ok }`，CLI 只在 `require.main === module` 時印出並 `process.exit(ok ? 0 : 1)`。
- 拒收時刪檔的方式照 `scripts/todo.js:123-128` 的 `checkFile` 那一段：`fs.unlinkSync(made.path)`，回 `ok: false`；索引列（共用介面 `scripts/todo.js new --from`）要求印出的每行是 `MISSING: <path>:<line> 「<keyword>」`，和 `scripts/upstream.js negations` 印的一字不差，不縮排。
- 測試用 `tests/tmp.js` 的 `tmp(prefix)` 建暫存 root，照 `tests/todo-new-barepath.test.js:18-27` 寫 `.fankeel/docs.json`；只跑自己的測試檔，不跑整個 suite（`npm test` 由上層 session 跑）。
- `lib/upstream.js` 屬 group A（index 的 `## 共用介面`）；這一組只用 `negations(upstream, productText) → [{ file, line, keyword }]`，`upstream` 是 `[{ file, text, number }]`，不改它的檔。
- 鄰居 session `ac20971e` 在改 `lib/stages.js`、`hooks/gate.js`、`lib/stagegate.js`、`docs/90-agent/reference/enforcement.md`；這一組不碰。
- 版本號不在這一組動：land 時由主控 bump（minor，新功能）。

## Risks

- `negations` 拿 `number` 比對 `<判決編號>:<行>` 引用時，若 A 期待字串而這裡給 `Number` — Task 1 — 實作前先讀 `lib/upstream.js` 的 `negations`，看它怎麼把 `number` 拼進引用；它用 `String(number)` 或模板字串時數字與字串都成立，否則照它的型別給。
- `parseArgs` 在 `strict: false` 下，結尾單獨一個 `--from` 會給 `true` 而不是字串 — Task 1 — `froms` 只留 `typeof f === 'string' && f`，測試不依賴這個邊角。
- 判決 H1 在 `docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:11` 與 `:17` 出現兩次（brief 原樣再貼一次）— Task 1 — `numberOf` 取第一個 `^# <n> —`，兩次是同一個數，不影響。

## Task 1: `todo.js new --from` 跑否定句比對

**Files:**
- Modify: `scripts/todo.js` — `new` 多 `--from`（可重複）：寫檔前讀判決，`checkFile` 後跑 `negations`，有 MISSING 就刪檔拒收；usage 註解與 `USAGE` 加上 `--from`
- Test: `tests/todo-from.test.js`
- Read: `lib/upstream.js` — `negations(upstream, productText)` 的回傳形狀與 `number` 怎麼用（group A 產出）
- Read: `scripts/docs-check.js` — `checkFile` 對 TODO 檔查什麼，確認測試正文不踩它
- Read: `lib/todo.js` — `add()` 回傳的 `{ file, path }`
- Read: `tests/tmp.js` — `tmp(prefix)`
- Read: `tests/todo-new-barepath.test.js` — 暫存 root 與 `docs.json` 的寫法

**Interfaces:**
- Consumes: `negations(upstream, productText) → [{ file, line, keyword }]`，`upstream` 是 `[{ file, text, number }]`（`lib/upstream.js`，group A，index `## 共用介面`）
- Produces: `node scripts/todo.js new ... --from <判決路徑>`（可重複）；有 MISSING 時每筆印一行 `MISSING: <path>:<line> 「<keyword>」`、刪掉剛寫的檔、exit 1；`--from` 指的檔不存在時印 `fankeel todo: --from <path> not found — …`、不寫檔、exit 1；沒有 MISSING 時和現在一樣印 `fankeel todo: <file>`、exit 0

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. Write the failing test. 新檔 `tests/todo-from.test.js`：

   In `tests/todo-from.test.js`, the whole file:

   ```js
   'use strict';

   // handoff-upstream §4: todo.js new --from <judgement> runs the negation
   // match of lib/upstream.js over the entry it just wrote. A "不要／不採用"
   // line of the judgement the entry neither names nor cites is printed as
   // MISSING, and the file is removed, the same way checkFile refuses one.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const { main } = require('../scripts/todo.js');
   const tmp = require('./tmp.js');

   const NOW = new Date(2026, 10, 24, 12, 0).getTime();
   const J108 = 'docs/judgements/2026-11-23-j108.md';
   const J107 = 'docs/judgements/2026-11-23-j107.md';

   function root() {
       const dir = tmp('fankeel-todo-from-');
       fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
       fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
       fs.mkdirSync(path.join(dir, 'docs', 'judgements'), { recursive: true });
       fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
           { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' },
           { path: 'docs/judgements', role: 'report' }] }));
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

   const body = (what) => '來源：判決 108。\n\n要做成：' + what + '\n\n完成條件：測試綠。';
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
       const r = main(args(dir, body('每張圖一題單選。'), ['docs/judgements/nope.md']), NOW);
       assert.equal(r.ok, false, r.text);
       assert.match(r.text, /^fankeel todo: --from docs\/judgements\/nope\.md not found/);
       assert.deepEqual(left(dir), []);
   });

   test('without --from the same entry is filed as before', () => {
       const dir = root();
       const r = main(args(dir, body('每張圖一題單選。'), []), NOW);
       assert.equal(r.ok, true, r.text);
   });
   ```

2. Run it and watch it fail:

   ```sh
   node --test tests/todo-from.test.js
   ```

   第一、四、五條失敗（`--from` 現在被 `strict: false` 吞掉，條目照樣寫進去，`ok` 是 `true`）；第二、三、六條通過。

3. Write the minimal implementation. 在 `scripts/todo.js` 改六處。

   In `scripts/todo.js`, the usage comment at the top, replace the `new` lines (`:7-8`) with:

   ```js
   //   node todo.js new     --label <w> --title <t> --description <d> --state <s> --body <text>
   //                        [--link <path>] [--group <title> --timing <cond> --stamp YYYY-MM-DD] [--id <id>]
   //                        [--from <judgement>]...  each judgement's 不要／不採用 lines must be named or cited
   ```

   In `scripts/todo.js`, after `barePaths` and before `const USAGE`, add:

   ```js
   // handoff-upstream §4: a judgement the entry is opened from, as negations
   // (lib/upstream.js) takes it — the path relative to root in posix, the text,
   // and the number of its H1 `# <n> — …` (null when it has none).
   function judgementOf(root, abs) {
       const text = fs.readFileSync(abs, 'utf8');
       const m = /^#\s+(\d+)\s+—/m.exec(text);
       return { file: path.relative(root, abs).split(path.sep).join('/'), text, number: m ? Number(m[1]) : null };
   }
   ```

   In `scripts/todo.js`, replace the first line of `USAGE` with:

   ```js
       'usage: todo.js list | new --label --title --description --state --body [--link --group --timing --stamp --id --from <judgement>...]',
   ```

   In `scripts/todo.js`, in `main`, right after `for (const f of FLAGS) options[f] = { type: 'string' };`, add:

   ```js
       options.from = { type: 'string', multiple: true };
   ```

   In `scripts/todo.js`, in the `new` branch, right before `const made = todo.add(root, {`, add:

   ```js
               // handoff-upstream §4: read every --from before writing, so a
               // judgement that is not there refuses with nothing on disk.
               const froms = [].concat(values.from || []).filter((f) => typeof f === 'string' && f);
               const upstream = [];
               for (const f of froms) {
                   const abs = path.resolve(root, f);
                   if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
                       return { text: 'fankeel todo: --from ' + f + ' not found — the judgement this entry is opened from', ok: false };
                   }
                   upstream.push(judgementOf(root, abs));
               }
   ```

   In `scripts/todo.js`, in the `new` branch, between the `checkFile` refusal block and `return { text: 'fankeel todo: ' + made.file, ok: true };`, add:

   ```js
               // handoff-upstream §4: what the judgement forbids has to reach the
               // entry, by its keyword or by a cite of its line; one that does not
               // is refused the way checkFile refuses, file removed.
               if (upstream.length) {
                   const { negations } = require('../lib/upstream.js');
                   const missed = negations(upstream, fs.readFileSync(made.path, 'utf8'));
                   if (missed.length) {
                       fs.unlinkSync(made.path);
                       return { text: ['fankeel todo: not filed — the entry leaves out what the judgement forbids:']
                           .concat(missed.map((m) => 'MISSING: ' + m.file + ':' + m.line + ' 「' + m.keyword + '」')).join('\n'), ok: false };
                   }
               }
   ```

4. Run it and watch it pass:

   ```sh
   node --test tests/todo-from.test.js tests/todo-new-barepath.test.js
   ```

   六條加原有四條全過。第一條沒過而印出的 keyword 不是「一題多選」時，是 `lib/upstream.js` 的抽詞規則和 spec §2 不合，回報給上層，不在這裡改 A 的檔。

5. Commit:

   ```sh
   git add scripts/todo.js tests/todo-from.test.js
   git commit -m "feat: todo.js new --from runs the judgement negation match (handoff-upstream §4)"
   ```

## Coverage

| promise | task |
|---|---|
| `scripts/todo.js new` 多一個可重複的 `--from <判決路徑>`；有給時，寫檔後對每份判決跑 §2 的 `negations`，有 MISSING 就和 `checkFile` 一樣拒收並刪掉剛寫的檔，印出每筆 MISSING。 | Task 1 |
