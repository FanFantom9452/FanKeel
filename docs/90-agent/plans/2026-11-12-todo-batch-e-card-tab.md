---
status: design-intent
last_verified: 2026-11-12
---

# 任務卡分頁 Implementation Plan

**Goal:** session 頁加「任務卡」分頁 `#/s/<id>/card`（hash 路由認得 `card`），逐站重開該站報告與關卡回答；station 放行 records 底下的 md；serve 送出 `/station/flows.json` 給 K 組。
**Architecture:** 伺服端由 `lib/gatepage.js` 的 `taskRecordOf(root, started)` 讀 `docs/90-agent/records/task-<started>/`（列檔、解析 `card.md` 與 `<stage>-answer.md`），`lib/station.js` 把結果放進每個 session 的 `taskRecord` 欄；同檔的 `pageFile` 放行該目錄下的 `.md`（`text/plain`）。前端 `assets/station/session-page.js` 依 `s.taskRecord` 畫 `data-block="session-card"`：有 `card.md` 用它的各站表，還沒有（任務進行中）就用 registry 計時的站，報告與回答連到 `/station/page/<session>/<records 路徑>`。`assets/station/station.js` 的 `TABS` 與 `SESSION_TABS` 加 `card`（`fmt.js` 的 `parseHash` 讀的就是 `TABS`）。`scripts/station.js` 的 `SERVED`/`TYPES` 與 `lib/station.js` 的 `EMITTED` 加 `flows.json`，內容由 I 組生成。
**Tech Stack:** Node `>=22.13`，`node:test`，瀏覽器端 ES5 IIFE（沿用 session-page.js），無新依賴。
**Spec:** [2026-11-12-todo-batch-design.md](2026-11-12-todo-batch-design.md)

## Global Constraints

每份組 plan 照抄這一節，數值取自 `node scripts/map.js`、`CONTRIBUTING.md`、`package.json` 與測試：

- 執行環境 Node `>=22.13`（`package.json` 的 `engines`）；不加任何依賴。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`，只能反方向（`CONTRIBUTING.md:20`「Core logic」列）。
- 每支 hook 在每條路徑都 exit `0`，連自己的錯誤也是（`CONTRIBUTING.md:22`「Hooks」列）。
- 每個 export 出去的名字都要有東西 import 它，測試算數（`tests/source.test.js:144`）；新的測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。
- 每一站的規則區塊注入後要小於 `BLOCK_CAP = 2640` 字元（`lib/render.js:795`）。
- 新頁面在同一個變更裡補 `docs/README.md` 的索引列（`CONTRIBUTING.md:25`）；報告進 `docs/90-agent/reports`，參考頁進 `docs/90-agent/reference`（`.fankeel/map.md` filing）。
- 縮排：`lib/`、`hooks/`、`scripts/` 四個空白；測試檔沿用所在檔的縮排（新檔四個空白）。`lib/chartroom/` 沿用它自己的兩個空白。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；發版在 land，不在任何組的任務裡。
- Commit：`type: what changed`，60 字元以內（`lib/stages.js:219` `COMMIT`）。
- 被派出的 implementer 只跑自己任務的測試檔；整套由 parent 跑 `node scripts/suite.js --fast`。
- `READ_CAP = 1500`、`FILE_CAP = 3`（`lib/plantasks.js:387-388`）：`scripts/task.js` 有 2022 行，`Modify:` 一律帶行號範圍；每個任務最多三個 `Modify:`。
- CJK 字元直接寫進工具輸入，不轉義；暫存檔寫 brief 的 `scratch:` 目錄（`lib/render.js:677`），不寫系統暫存。

## Risks

- 路由白名單：`assets/station/station.js:216` 的 `TABS` 與 `:967` 的 `SESSION_TABS` 沒有 `card`，`#/s/<id>/card` 會落回 `timeline` — Task 2 — 兩個陣列都加 `'card'`。`assets/station/fmt.js:54` 的 `parseHash` 用的 `TABS` 是 `make(K)` 收到的 `K.TABS`（`fmt.js:9`，由 `station.js:251` 傳入），所以 fmt.js 不用改，只當 Read；測試從 `parseHash` 與整頁 boot 兩頭驗。分頁列只在 session-page.js 的 `tabs()`；`session-body.js:435` 的 `tabsHtml`（計畫、關卡頁）不在本組，那兩頁不顯示任務卡分頁。
- `card.md` 的 `## 攔截`、`## Commit`、`## 檔案` 三節內部格式不在共用介面表 — Task 1 — `parseCardMd` 寬鬆解析：攔截取第一個整數，commit 取行內 7–40 位十六進位加其後文字，檔案吃清單或縮排樹（`dir/` 開頭的行當前綴）；讀不懂的行略過，不報錯。D 落地後 parent 用它的真 `card.md` 跑一次 `parseCardMd` 對照。
- 「放行該任務的 md」：`scripts/station.js:848` 以 `pageFile(reg.root, rel)` 呼叫，不傳 `started`；改那條路由要動 page 路由與它的測試，本組不做 — Task 1 — 放行限定為 `docs/90-agent/records/task-<8 位數字>T<6 位數字>/<檔名>.md` 恰好五段，不放子目錄、不放其他副檔名；該目錄本就是 commit 進 repo 的文件。
- `lib/station.js` 有 1471 行、`lib/detail.js` 有 1066 行，兩者加起來會超過 `READ_CAP`：讀取函式因此放在 `lib/gatepage.js`（98 行，本就管 records 的放行），`lib/detail.js` 不動 — Task 1 — `Modify: lib/station.js:30-1135` 涵蓋 require 與兩處接線。
- `gather()` 每 3 秒對每個 session 跑一次 — Task 1 — `taskRecordOf` 對不存在的目錄只付一次 `readdirSync` 的 ENOENT；有目錄才讀 `card.md` 與回答檔。
- records 目錄以 registry 的 `root` 為準（與 `pageFile(reg.root, …)` 同一個根）— Task 1 — 測試用 fixture 根目錄直接驗。
- `tests/station-intercepts-page.test.js:144-145` 斷言 `session-page.css` 從 `.ic{container` 之後不出現 `margin-left|margin-right`；新 CSS 接在檔尾 — Task 2 — 一律用 `margin-inline-start`。
- `<stage>-answer.md` 是 hook 寫的 JSON（`hooks/resume.js`、`lib/handoff.js:186-209` 的 `answers` / `questions`），D 原檔照抄 — Task 1 — 用 `readObject` 讀，不是 JSON 就當沒有回答。
- `/station/flows.json` 由 I 組生成，本組不寫 `assets/station/flows.json` — Task 3 — serve 的 STATIC 分支改讀 `opts.assets || ASSETS`，測試把 fixture 寫進 `tmp()` 目錄再以 `assets` 傳入；檔案不在時照舊 404 `no such asset`。
- `tests/station.test.js:599-608` 斷言 `write()` 留下的檔正好是 `EMITTED` — Task 3 — `EMITTED` 加 `station/flows.json` 時 `emit()` 一定寫它：有 `assets/station/flows.json` 就照抄，沒有（I 組落地前）就寫空形狀 `{"version":1,"route":"","stages":{}}`，K 讀到空的 `stages` 就是沒有可鑽入的站。
- `lib/station.js` 被 Task 1（`:30-1135`）與 Task 3（`:1386-1440`）兩個任務改 — Task 3 — 範圍不重疊，但同檔，依 `conflict()` 排在 Task 1 之後。
- 預估行數：Task 1 約 160 行實作 + 140 行測試，Task 2 約 290 行（JS 200、CSS 90）+ 150 行測試，Task 3 約 20 行實作 + 60 行測試，合計約 800。

## Task 1: 任務紀錄讀取與 records md 放行

**Files:**
- Modify: `lib/gatepage.js` — `pageFile` 放行 `docs/90-agent/records/task-<stamp>/<name>.md`，型別 `text/plain; charset=utf-8`；新增 `recordStamp`、`parseCardMd`、`taskRecordOf` 並 export
- Modify: `lib/station.js:30-1135` — 檔頭 require `./gatepage.js`，`gather()` 的 row 加 `taskRecord`，`serialize()` 的 session 帶出 `taskRecord`
- Read: `lib/json.js` — `readObject`、`readText`
- Read: `lib/handoff.js` — `:186-209` `answeredOf` 讀回答檔 `answers` / `questions` 的方式
- Read: `scripts/station.js` — `:845-856` page 路由以 `gatepage.pageFile(reg.root, pageOf.rel)` 取檔、送 `hit.type`
- Read: `tests/tmp.js` — 暫存根目錄
- Read: `tests/gatepage.test.js` — 舊的 `pageFile` 斷言（`.fankeel/build/` 放行、其他拒絕），step 6 一起跑
- Test: `tests/gatepage-records.test.js`

**Interfaces:**
- Consumes: 任務紀錄目錄與 `card.md` 的形狀（D，共用介面表）——本任務只用 fixture，不 import D 的任何程式。
- Produces:
  - `gatepage.recordStamp(started: string) → string | null`：`started` 去掉 `-`、`:` 取前 15 字元，須合 `/^\d{8}T\d{6}$/`
  - `gatepage.parseCardMd(text: string) → Card`，`Card = { title: string, ask: string, decide: string, split: number | null, intercepts: number | null, stops: [{ stage: string, date: string | null, mins: number | null, usd: number | null, report: string | null }], commits: [{ sha: string, subject: string }], files: string[] }`
  - `gatepage.taskRecordOf(root: string, started: string) → null | TaskRecord`，`TaskRecord = { dir: 'docs/90-agent/records/task-<stamp>', files: string[]（排序後的 .md 檔名）, card: Card | null, answers: { [stage]: { head: string, answer: string, more: number } }, error: string | null }`；目錄不存在回 `null`
  - station.json 每個 session 多一欄 `taskRecord: TaskRecord | null`
  - `gatepage.pageFile(root, 'docs/90-agent/records/task-<stamp>/<name>.md') → { file, type: 'text/plain; charset=utf-8' }`

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. 寫失敗的測試。

   Create `tests/gatepage-records.test.js`:

   ```js
   'use strict';
   // todo-batch design §4 第四個 bullet（station 入口）: the station serves a task's
   // records md (lib/gatepage.js pageFile) and reads the records directory into the
   // session's `taskRecord` (lib/gatepage.js taskRecordOf, parseCardMd, recordStamp).
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const gp = require('../lib/gatepage.js');
   const tmp = require('./tmp.js');

   const DIR = 'docs/90-agent/records/task-20261111T232250';
   const FENCE = '`'.repeat(3);
   const CARD = ['# 任務卡：TODO 大批次', '## 要求', '收 35 條 TODO，一次走完。', '## 決定', '照四類切分；拆出 13 個任務群組。',
       '## 各站', '| 站 | 日期 | 耗時 | 花費 | 報告 |\n|---|---|---|---|---|\n| survey | 2026-11-11 | 53m | $19.37 | [survey.md](survey.md) |\n| design | 2026-11-12 | 1h43m | $14.68 | [design.md](design.md) |',
       '## 攔截', '23 次', '## Commit', '- `160b0ae11` docs: design for the 35-entry TODO batch\n- `59c2b9942` docs: file the plan-handover record',
       '## 檔案', [FENCE, 'lib/', '  detail.js', '  gatepage.js', 'docs/90-agent/plans/2026-11-12-todo-batch-design.md', FENCE].join('\n')].join('\n\n') + '\n';

   function project(o) {
       o = o || {};
       const root = tmp('fankeel-records-');
       const put = (rel, text) => { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
       put(DIR + '/survey.md', '# survey'); put(DIR + '/design.md', '# design');
       put(DIR + '/survey-answer.md', JSON.stringify({ questions: [{ question: 'Go on?', header: '→Design' }], answers: { 'Go on?': 'Go to Design (Recommended)' } }));
       put(DIR + '/design-answer.md', JSON.stringify({ questions: [{ question: 'Plan?', header: 'Design→Plan' }, { question: 'Cap?' }], answers: { 'Plan?': 'Go to Plan (Recommended)', 'Cap?': ['15', '30'] } }));
       put(DIR + '/land-answer.md', 'not json');
       for (const rel of [DIR + '/notes.txt', DIR + '/sub/deep.md', DIR + '/page.html', 'docs/90-agent/records/task-2026/a.md',
           'docs/90-agent/records/loose.md', '.fankeel/build/m/notes.md']) put(rel, 'x');
       if (o.card !== false) put(DIR + '/card.md', CARD);
       return root;
   }

   test('pageFile: a md directly in a task records directory is served as plain text', () => {
       const root = project();
       for (const name of ['survey.md', 'survey-answer.md', 'card.md']) {
           const got = gp.pageFile(root, DIR + '/' + name);
           assert.ok(got, name);
           assert.equal(got.type, 'text/plain; charset=utf-8', name);
           assert.ok(fs.readFileSync(got.file, 'utf8').length > 0, name);
       }
   });

   test('pageFile: nothing else under records, and a build note is still refused', () => {
       const root = project();
       for (const rel of [DIR + '/notes.txt', DIR + '/sub/deep.md', DIR + '/page.html', DIR + '/missing.md', 'docs/90-agent/records/task-2026/a.md',
           'docs/90-agent/records/loose.md', '.fankeel/build/m/notes.md', DIR + '/../../records/loose.md', DIR + '\\survey.md', DIR + '/survey.md\0']) {
           assert.equal(gp.pageFile(root, rel), null, JSON.stringify(rel));
       }
   });

   test('recordStamp: the registry started cut to the records directory stamp', () => {
       assert.equal(gp.recordStamp('2026-11-11T23:22:50.123Z'), '20261111T232250');
       assert.equal(gp.recordStamp('2026-11-11'), null);
       assert.equal(gp.recordStamp(null), null);
   });

   test('parseCardMd: every section of the card.md shape', () => {
       const c = gp.parseCardMd(CARD);
       assert.equal(c.title, 'TODO 大批次');
       assert.equal(c.ask, '收 35 條 TODO，一次走完。');
       assert.equal(c.decide, '照四類切分；拆出 13 個任務群組。');
       assert.equal(c.split, 13);
       assert.equal(c.intercepts, 23);
       assert.deepEqual(c.stops, [
           { stage: 'survey', date: '2026-11-11', mins: 53, usd: 19.37, report: 'survey.md' },
           { stage: 'design', date: '2026-11-12', mins: 103, usd: 14.68, report: 'design.md' }]);
       assert.deepEqual(c.commits, [{ sha: '160b0ae11', subject: 'docs: design for the 35-entry TODO batch' }, { sha: '59c2b9942', subject: 'docs: file the plan-handover record' }]);
       assert.deepEqual(c.files, ['lib/detail.js', 'lib/gatepage.js', 'docs/90-agent/plans/2026-11-12-todo-batch-design.md']);
   });

   test('parseCardMd: a card with no sections reads as empty, never throws', () => {
       const c = gp.parseCardMd('');
       assert.deepEqual(c, { title: '', ask: '', decide: '', split: null, intercepts: null, stops: [], commits: [], files: [] });
   });

   test('taskRecordOf: the files, each answer, and the card', () => {
       const root = project();
       const r = gp.taskRecordOf(root, '2026-11-11T23:22:50.000Z');
       assert.equal(r.dir, DIR);
       assert.deepEqual(r.files, ['card.md', 'design-answer.md', 'design.md', 'land-answer.md', 'survey-answer.md', 'survey.md']);
       assert.deepEqual(r.answers, {
           survey: { head: '→Design', answer: 'Go to Design (Recommended)', more: 0 },
           design: { head: 'Design→Plan', answer: 'Go to Plan (Recommended)', more: 1 } });
       assert.equal(r.card.stops.length, 2);
       assert.equal(r.error, null);
   });

   test('taskRecordOf: no card.md yet is card null; no directory is null', () => {
       const root = project({ card: false });
       assert.equal(gp.taskRecordOf(root, '2026-11-11T23:22:50.000Z').card, null);
       assert.equal(gp.taskRecordOf(root, '2026-11-12T01:00:00.000Z'), null);
       assert.equal(gp.taskRecordOf(root, 'junk'), null);
   });

   test('the station carries taskRecord on every session row', () => {
       const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'station.js'), 'utf8');
       assert.match(src, /const gatepage = require/);
       assert.match(src, /taskRecord: gatepage\.taskRecordOf\(root, data\.started\),/);
       assert.match(src, /taskRecord: s\.taskRecord \|\| null,/);
   });
   ```

2. 跑它，看它失敗。

   ```
   git add tests/gatepage-records.test.js
   node --test tests/gatepage-records.test.js
   ```

   預期：`pageFile` 兩例與 `recordStamp`、`parseCardMd`、`taskRecordOf`、station 一例都失敗（`gp.recordStamp is not a function`）。

3. 寫 `pageFile` 的放行。

   In `lib/gatepage.js`, above `function within`, add:

   ```js
   // A task's records (todo-batch design §4): docs/90-agent/records/task-<stamp>/<name>.md,
   // exactly five segments, shown as plain text so a phone reads it in place.
   const RECORD_DIR = /^task-\d{8}T\d{6}$/;
   const RECORD_FILE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/;
   const TEXT = 'text/plain; charset=utf-8';
   function recordMd(parts) {
       return parts.length === 5 && parts[0] === 'docs' && parts[1] === '90-agent' && parts[2] === 'records'
           && RECORD_DIR.test(parts[3]) && RECORD_FILE.test(parts[4]);
   }
   ```

   In `lib/gatepage.js`, replace the body of `pageFile` from `const type = TYPES[...]` through the `if (!build && !judged ...)` line with:

   ```js
       const parts = path.relative(base, file).split(path.sep);
       const record = recordMd(parts);
       const type = record ? TEXT : TYPES[path.extname(file).toLowerCase()];
       if (!type) return null;
       const build = parts[0] === '.fankeel' && parts[1] === 'build';
       const hidden = parts.some((p) => p.startsWith('.') || p === 'node_modules');
       // A judgement's page (scripts/judge.js record) sits beside its record in a
       // directory named judgements, wherever the project's docs bucket puts it.
       const judged = type === TYPES['.html'] && parts.length > 1 && parts[parts.length - 2] === 'judgements' && !hidden;
       if (!build && !judged && !record && (type !== TYPES['.css'] || hidden)) return null;
   ```

   並把檔頭註解「Under .fankeel/build/ any of TYPES; elsewhere in the project only a stylesheet」那段補一句：`and a task's records md (recordMd), as plain text.`

4. 寫紀錄讀取。

   In `lib/gatepage.js`, below `const path = require('node:path');`, add:

   ```js
   const { readObject, readText } = require('./json.js');
   ```

   In `lib/gatepage.js`, above `module.exports`, add:

   ```js
   // ---- task record (todo-batch design §4: the session page's 任務卡 tab) ----
   // docs/90-agent/records/task-<stamp>/, the directory scripts/record.js files a
   // task's stage reports, gate answers, land.md, context.md and card.md into.
   const RECORDS = 'docs/90-agent/records';

   // The registry's `started` cut to the directory's stamp: no `-` or `:`, 15 characters.
   function recordStamp(started) {
       if (typeof started !== 'string') return null;
       const s = started.replace(/[-:]/g, '').slice(0, 15);
       return /^\d{8}T\d{6}$/.test(s) ? s : null;
   }

   function cardSections(text) {
       const out = {};
       let at = null;
       for (const line of String(text).split(/\r?\n/)) {
           const h = /^##\s+(.+?)\s*$/.exec(line);
           if (h) { at = h[1]; out[at] = []; continue; }
           if (at !== null) out[at].push(line);
       }
       return out;
   }
   // `<n>m` or `<h>h<m>m`, as card.md writes a stage's time.
   function cardMins(cell) {
       const m = /^(?:(\d+)h)?(\d+)m$/.exec(String(cell).trim());
       return m ? Number(m[1] || 0) * 60 + Number(m[2]) : null;
   }
   function cardUsd(cell) {
       const m = /(\d+(?:\.\d+)?)/.exec(String(cell));
       return m ? Number(m[1]) : null;
   }
   function cardCells(line) {
       return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
   }
   // 檔案 is a list or an indented tree: a line ending in `/` is a directory the
   // deeper lines under it sit in. Fence lines and blank lines are not files.
   function cardFiles(lines) {
       const out = [];
       const stack = [];
       for (const raw of lines) {
           if (!raw.trim() || /^\s*```/.test(raw)) continue;
           const lead = /^[\s│├└─|*+-]*/.exec(raw)[0].length;
           const name = raw.slice(lead).replace(/`/g, '').trim();
           if (!name) continue;
           while (stack.length && stack[stack.length - 1].lead >= lead) stack.pop();
           const full = stack.map((d) => d.name).join('') + name;
           if (name.endsWith('/')) stack.push({ lead, name });
           else out.push(full);
       }
       return out;
   }

   // card.md as the session page draws it. A section it does not find is empty; a
   // line it cannot read is skipped.
   function parseCardMd(text) {
       const src = String(text || '');
       const sec = cardSections(src);
       const para = (k) => (sec[k] || []).map((l) => l.trim()).filter(Boolean).join('\n');
       const title = /^#\s+任務卡：(.*)$/m.exec(src);
       const stops = (sec['各站'] || []).filter((l) => /^\s*\|/.test(l)).map(cardCells)
           .filter((c) => c.length >= 5 && c[0] !== '站' && !/^:?-+:?$/.test(c[0]))
           .map((c) => {
               const r = /\[[^\]]*\]\(([^)]+)\)/.exec(c[4]);
               return { stage: c[0], date: /^\d{4}-\d{2}-\d{2}$/.test(c[1]) ? c[1] : null, mins: cardMins(c[2]), usd: cardUsd(c[3]), report: r ? r[1] : null };
           });
       const ic = /(\d+)/.exec(para('攔截'));
       const split = /拆出\s*(\d+)/.exec(src);
       const commits = [];
       for (const l of sec.Commit || []) {
           const m = /^\s*[-*]?\s*`?([0-9a-f]{7,40})`?\s+(.+?)\s*$/.exec(l);
           if (m) commits.push({ sha: m[1], subject: m[2] });
       }
       return {
           title: title ? title[1].trim() : '', ask: para('要求'), decide: para('決定'),
           split: split ? Number(split[1]) : null, intercepts: ic ? Number(ic[1]) : null,
           stops, commits, files: cardFiles(sec['檔案'] || []),
       };
   }

   // One stage's `<stage>-answer.md`: the JSON hooks/resume.js writes (lib/handoff.js
   // answeredOf reads the same). The first answer, its question's header, how many more.
   function recordAnswer(file) {
       const got = readObject(file);
       const a = got && got.answers;
       if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
       const keys = Object.keys(a);
       if (!keys.length) return null;
       const q = Array.isArray(got.questions) ? got.questions.find((x) => x && x.question === keys[0]) : null;
       const v = a[keys[0]];
       return { head: q && typeof q.header === 'string' ? q.header : keys[0], answer: Array.isArray(v) ? v.join(', ') : String(v), more: keys.length - 1 };
   }

   // What the records directory holds for the task that started at `started`, or
   // null when nothing is filed there yet. A directory that is there and cannot be
   // read is `error`, kept apart from one that is not there.
   function taskRecordOf(root, started) {
       const stamp = recordStamp(started);
       if (!stamp || typeof root !== 'string' || !root) return null;
       const dir = RECORDS + '/task-' + stamp;
       const abs = path.join(root, ...dir.split('/'));
       let names;
       try {
           names = fs.readdirSync(abs);
       } catch (e) {
           return e && (e.code === 'ENOENT' || e.code === 'ENOTDIR') ? null : { dir, files: [], card: null, answers: {}, error: String((e && e.message) || e) };
       }
       const files = names.filter((n) => /\.md$/.test(n)).sort();
       const answers = {};
       for (const n of files) {
           const m = /^(.+)-answer\.md$/.exec(n);
           const got = m ? recordAnswer(path.join(abs, n)) : null;
           if (got) answers[m[1]] = got;
       }
       let card = null;
       let error = null;
       if (files.includes('card.md')) {
           const text = readText(path.join(abs, 'card.md'));
           if (text === null) error = 'card.md could not be read';
           else card = parseCardMd(text);
       }
       return { dir, files, card, answers, error };
   }
   ```

   In `lib/gatepage.js`, replace `module.exports` with:

   ```js
   module.exports = { CSP, pageFile, pagePath, parseRoute, rewriteLinks, mockupHref, routeOf, recordStamp, parseCardMd, taskRecordOf };
   ```

5. 接進 station。

   In `lib/station.js`, after `const taskcard = require('./taskcard.js');` add:

   ```js
   const gatepage = require('./gatepage.js');
   ```

   In `lib/station.js`, in `gather()`'s row, after `card: taskcard.cardFor(root, sessionId, data),` add:

   ```js
                   // todo-batch design §4: the 任務卡 tab's records (lib/gatepage.js taskRecordOf).
                   taskRecord: gatepage.taskRecordOf(root, data.started),
   ```

   In `lib/station.js`, in `serialize()`, replace `record: s.record || null, card: s.card || null,` on the `claims:` line with:

   ```js
               claims: s.claims, seen: s.seen || [], notes: s.notes, next: s.next, guard: s.guard, record: s.record || null, card: s.card || null,
               taskRecord: s.taskRecord || null,
   ```

6. 跑它，看它通過。

   ```
   node --test tests/gatepage-records.test.js tests/gatepage.test.js
   ```

   預期：全綠（舊的 `tests/gatepage.test.js` 也照舊通過，`.fankeel/build/m/notes.md` 仍是 null）。

7. Commit。

   ```
   git add lib/gatepage.js lib/station.js tests/gatepage-records.test.js
   git commit -m "feat: station reads and serves a task's records md"
   ```

## Task 2: session 頁的任務卡分頁

**Files:**
- Modify: `assets/station/session-page.js` — 分頁列加「任務卡」，`page()` 收 `card`，新增 `cardTab` 與其子函式、展開切換、EN 字串
- Modify: `assets/station/session-page.css:240-247` — 檔尾加 `.tcd` 系列規則（照 mockup，`margin-inline-start` 取代 `margin-left`）；只接在檔尾，不讀前面
- Modify: `assets/station/station.js:216-977` — `:216` `TABS` 與 `:967` `SESSION_TABS` 加 `'card'`；`:968-977` `VIEWS.session` 照舊把 `r.tab` 傳給 `FK_SESSION.page`
- Read: `.fankeel/build/2026-11-12-todo-batch/mockup.html` — `data-block="task-card-tab"` 區塊（:306-313）、`.tcd*` CSS（:37-130、:275）、`cardHtml` / `cardLoading` / `cardError`（:448-504）
- Read: `assets/station/fmt.js` — `:9` `TABS = K.TABS`、`:54` `parseHash` 的 tab 白名單、`:69` `sessionHash`（不改）
- Read: `tests/station-plan-route.test.js` — `:19-46` 整頁 boot 與 `V.parseHash` 的寫法
- Read: `tests/station-src.js` — `SRC`
- Read: `assets/station/nav.js` — `:32` 圖示 `list`、`:35` `chev`
- Read: `tests/station-module.js` — `page()`、`stringsLeft()`
- Read: `tests/station-intercepts-page.test.js` — `:117-146` 模擬點擊與 CSS 斷言的寫法
- Test: `tests/session-card-tab.test.js`

**Interfaces:**
- Consumes: station.json session 欄（Task 1 的 `gatepage.taskRecordOf` 經 `lib/station.js` 帶出）`taskRecord: null | { dir, files: string[], card: null | { title, ask, decide, split, intercepts, stops: [{ stage, date, mins, usd, report }], commits: [{ sha, subject }], files: string[] }, answers: { [stage]: { head, answer, more } }, error: string | null }`（Task 1 產出；本任務測試用同形狀的 fixture，可與 Task 1 並行）。
- Produces: session 頁分頁 `#/s/<id>/card`（`TABS`、`SESSION_TABS` 含 `card`，`parseHash('#/s/<id>/card').tab === 'card'`），`data-block="session-card"`（`data-state` 為 `loading` / `error` / `live` / `card`）；報告與回答連結 `/station/page/<session>/docs/90-agent/records/task-<started>/<file>.md`（只在 `o.serve` 時是連結）；`FK_SESSION.cardTab(s, o) → string`。

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. 寫失敗的測試。

   Create `tests/session-card-tab.test.js`:

   ```js
   'use strict';
   // todo-batch design §4 第四個 bullet（station 入口; mockup
   // .fankeel/build/2026-11-12-todo-batch/mockup.html, block task-card-tab): the
   // session page's 任務卡 tab, #/s/<id>/card — each stage a row that reopens its
   // report and its gate answer through /station/page; a skeleton before the data
   // carries taskRecord, the error with a retry, the timed stages before card.md exists.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { page, stringsLeft } = require('./station-module.js');

   const T0 = Date.parse('2026-11-11T10:00:00.000Z');
   const SID = 'dddddddd-1111-4111-8111-111111111111';
   const DIR = 'docs/90-agent/records/task-20261111T232250';
   const LONG = '所有過程這些盡可能都留存下來，每個 GATE 前面寫的 MD 事後都可以重新打開來看，我希望可以還原整個流程。';
   const REC = {
       dir: DIR, error: null,
       files: ['card.md', 'design-answer.md', 'design.md', 'survey-answer.md', 'survey.md'],
       answers: { survey: { head: '→Design', answer: 'Go to Design (Recommended)', more: 0 }, design: { head: 'Design→Plan', answer: LONG, more: 1 } },
       card: { title: 'TODO 大批次', ask: '收 35 條 TODO，一次走完。', decide: '照四類切分；拆出 13 個任務群組。', split: 13, intercepts: 23,
           stops: [{ stage: 'survey', date: '2026-11-11', mins: 53, usd: 19.37, report: 'survey.md' }, { stage: 'design', date: '2026-11-12', mins: 103, usd: 14.68, report: 'design.md' }],
           commits: [{ sha: '160b0ae11', subject: 'docs: design <script>x</script>' }], files: ['lib/detail.js', 'lib/gatepage.js', 'TODO.md'] },
   };
   const session = (taskRecord, o) => Object.assign({ id: SID, root: 'F:\\ws', project: 'fankeel', pkey: 'F:\\ws/fankeel', task: '任務卡測試', state: 'down', stage: 'land',
       route: ['survey', 'design'], started: new Date(T0).toISOString(), usd: 1, agentUsd: 0, hasDetail: false, intercepts: { total: 0, byRule: [], recent: [] },
       stages: [{ stage: 'survey', from: T0, to: T0 + 20 * 60e3, burn: null, usd: 0.5, waited: null }] }, taskRecord === undefined ? {} : { taskRecord }, o);

   function boot(o) {
       o = o || {};
       const p = page(['session-page.js'], { sessions: [] }, o.document ? { document: o.document } : undefined);
       if (o.lang) p.win.FK_I18N = { lang: o.lang };
       if (o.hash) p.win.location.hash = o.hash;
       const S = p.M['session-page.js'];
       return { S, win: p.win, draw: (s, opt) => S.page(s, null, Object.assign({ tab: 'card', names: {}, serve: Boolean(o.serve) }, opt)) };
   }
   const card = (html) => { const i = html.indexOf('data-block="session-card"'); return i < 0 ? null : html.slice(i); };

   test('the tabs carry 任務卡, selected on its tab', () => {
       const html = boot().draw(session(REC));
       assert.match(html, new RegExp('<a href="#/s/' + SID + '/card" role="tab" aria-selected="true">任務卡</a>'));
       assert.match(boot().draw(session(REC), { tab: 'timeline' }), new RegExp('<a href="#/s/' + SID + '/card" role="tab" aria-selected="false">任務卡</a>'));
   });

   test('the router knows card: parseHash, and the whole page booted on #/s/<id>/card', () => {
       global.window = global.window || { STATION: { serve: false, pricesVerified: '2026-09-04' } };
       const V = require('../assets/station/station.js');
       assert.deepEqual(V.parseHash('#/s/' + SID + '/card'), { view: 'session', id: SID, tab: 'card' });
       assert.equal(card(boot().draw(session(REC), { tab: 'timeline' })), null);
       const vm = require('node:vm'), { SRC } = require('./station-src.js');
       const el = () => ({ tagName: 'DIV', innerHTML: '', textContent: '', className: '', title: '', attrs: {}, style: {}, hidden: false, parentNode: null,
           setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
           hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; }, appendChild() {}, addEventListener() {}, focus() {} });
       const els = { page: el() };
       const s = session(REC, { notes: [], claims: [], conflicts: [], days: [], burn: 0, backtracks: 0, updated: T0 });
       const win = { location: { hash: '#/s/' + SID + '/card' }, addEventListener() {}, scrollTo() {}, STATION_DETAIL: {},
           setInterval: () => 1, setTimeout: () => 1, clearTimeout() {}, navigator: { language: 'zh-TW' },
           localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
           STATION: { generatedAt: new Date(T0).toISOString(), configDir: 'C:\\cfg', pricesVerified: '2026-09-24', serve: false, nonce: 'N0NCE',
               projects: [{ root: s.root, gone: false, unreadable: 0, build: [], mapAt: null, docs: [] }],
               profiles: { machine: { values: {}, sources: {}, unreadable: [] }, projects: {} }, profileKeys: {}, classes: {}, sessions: [s] } };
       const doc = { hidden: false, documentElement: el(), body: el(), title: '', head: { appendChild() {} },
           getElementById: (id) => els[id] || (els[id] = el()), addEventListener() {}, createElement: el, querySelectorAll: () => [], querySelector: () => null };
       vm.runInNewContext(SRC, { window: win, document: doc, URLSearchParams, fetch: () => Promise.resolve({ ok: true }), module: { exports: {} } });
       assert.match(els.page.innerHTML, /data-block="session-card"/);
       assert.match(els.page.innerHTML, new RegExp('<a href="#/s/' + SID + '/card" role="tab" aria-selected="true">任務卡</a>'));
   });

   test('served, each stage reopens its report and its answer', () => {
       const c = card(boot({ serve: true }).draw(session(REC)));
       assert.match(c, /data-state="card"/);
       assert.equal((c.match(/<tr style="--c:var\(--st-/g) || []).length, 2);
       for (const f of ['survey.md', 'design.md', 'design-answer.md']) assert.ok(c.includes('href="/station/page/' + SID + '/' + DIR + '/' + f + '"'), f);
       assert.match(c, /<b>Design→Plan<\/b>所有過程/);
       assert.match(c, /另 1 次回答/);
       assert.match(c, /data-tcd-more="ans"/);
       assert.match(c, /<dd>收 35 條 TODO，一次走完。<\/dd>/);
       assert.match(c, /<b>13<\/b>個拆出的任務/);
       assert.match(c, /途中攔截 23 次/);
   });

   test('the head total is the sum of the rows, and no HH:MM time is printed', () => {
       const c = card(boot({ serve: true }).draw(session(REC)));
       assert.match(c, /<span class="tcd-when">2026-11-11 至 2026-11-12 · 2 站 · 共 2 小時 36 分<\/span>/);
       assert.match(c, /<tfoot><tr><td class="nm">合計<\/td><td class="r dur">2 小時 36 分<\/td>/);
       assert.doesNotMatch(c, /\b\d{2}:\d{2}\b/);
   });

   test('not served, a report is named but not a link', () => {
       const c = card(boot().draw(session(REC)));
       assert.doesNotMatch(c, /href="\/station\/page\//);
       assert.match(c, /<a class="tcd-rep" role="link" aria-disabled="true" title="serve 啟動後才能開">報告<\/a>/);
   });

   test('before card.md, the timed stages: the running one says so', () => {
       const rec = { dir: DIR, error: null, files: ['survey.md'], answers: {}, card: null };
       const c = card(boot({ serve: true }).draw(session(rec, { state: 'live', stage: 'survey' })));
       assert.match(c, /data-state="live"/);
       assert.match(c, /<td class="r dur run">進行中<\/td>/);
       assert.match(c, /<dd class="none">還沒有：design 關卡回答後寫在這裡。<\/dd>/);
       assert.match(c, /<dd>任務卡測試<\/dd>/);
       assert.match(c, /還沒有 commit/);
       const none = card(boot({ serve: true }).draw(session(null)));
       assert.match(none, /data-state="live"/);
       assert.match(none, /title="這站還沒寫出報告">報告<\/a>/);
   });

   test('a skeleton before the data carries it, the error with a retry after a failed read', () => {
       assert.match(card(boot().draw(session(undefined))), /data-state="loading" aria-busy="true"/);
       const e = card(boot({ serve: true }).draw(session({ dir: DIR, files: [], card: null, answers: {}, error: 'EACCES: permission denied' })));
       assert.match(e, /data-state="error"/);
       assert.match(e, /<code>docs\/90-agent\/records\/task-20261111T232250<\/code> EACCES: permission denied/);
       assert.match(e, /data-ic-retry="1"/);
   });

   test('what the card holds is escaped', () => {
       const c = card(boot().draw(session(REC)));
       assert.doesNotMatch(c, /<script>/);
       assert.match(c, /&lt;script&gt;/);
   });

   test('展開全文 stays open through the redraw', () => {
       const on = [];
       const td = { classList: { toggle() {} } };
       const el = () => ({ innerHTML: '', textContent: '', className: '', title: '', addEventListener() {}, parentNode: td, classList: { toggle() {} } });
       const document = { getElementById: el, createElement: el, head: { appendChild() {} }, querySelectorAll: () => [], querySelector: () => null,
           addEventListener(type, fn) { if (/session-page\.js/.test(new Error().stack)) on.push([type, fn]); } };
       const b = boot({ document });
       b.draw(session(REC));
       const attrs = { 'aria-controls': 'cd-a1', 'aria-expanded': 'false', 'data-tcd-more': 'ans', 'data-label': '展開全文' };
       const btn = { textContent: '展開全文', getAttribute: (k) => attrs[k], setAttribute(k, v) { attrs[k] = v; } };
       const target = { closest: (sel) => (sel === '[data-tcd-more]' ? btn : null) };
       on.filter(([t]) => t === 'click').forEach(([, fn]) => fn({ target }));
       assert.equal(attrs['aria-expanded'], 'true');
       assert.equal(btn.textContent, '收合');
       assert.match(card(b.draw(session(REC))), /<td class="ans open">/);
   });

   test('English when the page is in English, and every string has English', () => {
       const b = boot({ lang: 'en', serve: true });
       const c = card(b.draw(session(REC)));
       assert.match(c, /<b>Task card<\/b>/);
       assert.match(c, /2026-11-11 to 2026-11-12 · 2 stages · 2 h 36 min in all/);
       assert.deepEqual(stringsLeft('session-page.js', b.S.EN), []);
   });

   test('session-page.css carries the card rules, logical margins only', () => {
       const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'session-page.css'), 'utf8');
       for (const r of ['.tcd{container:tcd/inline-size', '.tcd-when{margin-inline-start:auto', '.tcd-st td.open .tcd-aw{', '@container tcd (max-width:640px){', '.tcd-skel .row{'])
           assert.ok(css.includes(r), r);
       assert.doesNotMatch(css.slice(css.indexOf('.tcd{container')), /margin-left|margin-right/);
   });
   ```

2. 跑它，看它失敗。

   ```
   git add tests/session-card-tab.test.js
   node --test tests/session-card-tab.test.js
   ```

   預期：除「not served」外幾乎全紅（沒有 `任務卡` 分頁、沒有 `session-card` 區塊，`parseHash` 回 `tab: 'timeline'`）。

3. 寫分頁與路由。

   In `assets/station/session-page.js`, in `EN` after `'spage.tabTalk': 'Talk',` add:

   ```js
           'spage.tabCard': 'Task card',
           'spage.cd': 'Task card',
           'spage.cdMin': '{m} min',
           'spage.cdHour': '{h} h',
           'spage.cdHourMin': '{h} h {m} min',
           'spage.cdSpan': '{a} to {b}',
           'spage.cdStops': '{n} stages',
           'spage.cdTotal': '{d} in all',
           'spage.cdIc': '{n} intercepts on the way',
           'spage.cdNoIc': 'No intercepts on the way',
           'spage.cdSplit': ' tasks split out',
           'spage.cdNoSplit': ' tasks: known after plan',
           'spage.cdCommits': ' commits',
           'spage.cdFiles': ' files changed',
           'spage.cdOff': 'Opens once serve is running',
           'spage.cdNoRep': 'This stage has not written its report yet',
           'spage.cdReport': 'Report',
           'spage.cdRepAria': 'Report: reopen the {st} report',
           'spage.cdAnsFile': 'Answer file',
           'spage.cdAnsAria': 'Answer file: reopen the {st} gate answer',
           'spage.cdFull': 'Show all',
           'spage.cdLess': 'Collapse',
           'spage.cdMore': '{n} more answers',
           'spage.cdNoGate': 'No gate yet',
           'spage.cdRun': 'Running',
           'spage.cdNoCm': 'No commit yet',
           'spage.cdNoCmWhy': 'Once build starts committing, they are listed here newest first.',
           'spage.cdMoreCm': 'Show the other {n} commits',
           'spage.cdNoFiles': 'No file changed yet',
           'spage.cdNoFilesWhy': 'Once commits come in, the changed files are listed by directory.',
           'spage.cdRoot': '(root)',
           'spage.cdNFiles': '{n} files',
           'spage.cdLoading': 'Reading the task card',
           'spage.cdErr': 'The task\'s records could not be read.',
           'spage.cdStage': 'Stage',
           'spage.cdDurCol': 'Time',
           'spage.cdAnsCol': 'Gate answer',
           'spage.cdSum': 'Total',
           'spage.cdAsk': 'Asked',
           'spage.cdDecide': 'Decided',
           'spage.cdNoDecide': 'Nothing yet: written here once the design gate is answered.',
           'spage.cdEach': 'Each stage',
           'spage.cdFilesH': 'Files changed',
   ```

   In `assets/station/session-page.js`, in `tabs()`, replace the `var list = …` line with:

   ```js
           var list = [['timeline', loc('spage.tabRun', '經過')], ['dispatch', loc('spage.tabDisp', '派工')], ['talk', loc('spage.tabTalk', '對話')], ['card', loc('spage.tabCard', '任務卡')]];
   ```

   In `assets/station/station.js`, replace the `var TABS = …` line (:216) with:

   ```js
       var TABS = ['timeline', 'cost', 'dispatch', 'events', 'talk', 'plan', 'gate', 'card'];
   ```

   In `assets/station/station.js`, replace the `var SESSION_TABS = …` line (:967) with:

   ```js
       // card is the 任務卡 tab (todo-batch design §4), drawn by session-page.js.
       var SESSION_TABS = ['timeline', 'cost', 'dispatch', 'talk', 'card'];
   ```

4. 寫任務卡本體。

   In `assets/station/session-page.js`, above `// ---- what landed ----`, add:

   ```js
       // ---- 任務卡 (todo-batch design §4; mockup .fankeel/build/2026-11-12-todo-batch/mockup.html, block task-card-tab) ----
       // `s.taskRecord` is lib/gatepage.js taskRecordOf: absent before the data carries it
       // (a skeleton), `error` when the records directory could not be read, null when
       // nothing is filed yet. With a card.md the rows are its 各站; without one they are
       // the stages the registry timed, so a task mid-route has the tab too. Times are
       // dates and minutes only, never a clock time (design §4 第三個 bullet).
       var CD_OPEN = {}, CD_SHOW_C = 10;
       function ymd(ms) { return new Date(ms).getFullYear() + '-' + md(ms); }
       function cdDur(m) {
           if (m < 60) return loc('spage.cdMin', '{m} 分', { m: m });
           var h = Math.floor(m / 60), r = m % 60;
           return r ? loc('spage.cdHourMin', '{h} 小時 {m} 分', { h: h, m: r }) : loc('spage.cdHour', '{h} 小時', { h: h });
       }
       function cdStops(s, rec) {
           var c = rec && rec.card, files = (rec && rec.files) || [];
           if (c && c.stops && c.stops.length) return c.stops.map(function (x) {
               return { stage: x.stage, date: x.date, mins: num(x.mins) ? x.mins : null, usd: num(x.usd) ? x.usd : 0,
                   report: x.report && files.indexOf(x.report) >= 0 ? x.report : null, run: false };
           });
           return stagesOf(s).map(function (g) {
               var run = s.state === 'live' && g.stage === s.stage;
               return { stage: g.stage, date: ymd(g.from), mins: run ? null : Math.round(g.span / 60000), usd: g.usd,
                   report: files.indexOf(g.stage + '.md') >= 0 ? g.stage + '.md' : null, run: run };
           });
       }
       function cdMins(st) { return st.reduce(function (n, x) { return n + (x.mins || 0); }, 0); }
       function cdUsd(st) { return st.reduce(function (n, x) { return n + (x.usd || 0); }, 0); }
       function cdHref(s, rec, file, serve) {
           return serve && rec && rec.dir && file ? '/station/page/' + encodeURIComponent(s.id) + '/' + rec.dir + '/' + encodeURIComponent(file) : null;
       }
       function cdHead(st) {
           var when = '';
           if (st) {
               var days = st.map(function (x) { return x.date; }).filter(Boolean).sort();
               when = '<span class="tcd-when">' + (days.length ? esc(days[0] === days[days.length - 1] ? days[0]
                   : loc('spage.cdSpan', '{a} 至 {b}', { a: days[0], b: days[days.length - 1] })) + ' · ' : '')
                   + loc('spage.cdStops', '{n} 站', { n: st.length }) + ' · ' + loc('spage.cdTotal', '共 {d}', { d: cdDur(cdMins(st)) }) + '</span>';
           }
           return '<div class="dcard-h">' + kit().icon('list') + '<b>' + loc('spage.cd', '任務卡') + '</b>' + when + '</div>';
       }
       function cdCounts(s, c, st) {
           var ic = c && num(c.intercepts) ? c.intercepts : s.intercepts && num(s.intercepts.total) ? s.intercepts.total : 0;
           var li = function (v, lab, na) { return '<li' + (na ? ' class="na"' : '') + '><b>' + v + '</b>' + lab + '</li>'; };
           return '<ul class="pv-counts"><li class="key"><b>' + kit().usd(cdUsd(st), true) + '</b><span>' + loc('spage.cost', '花費') + '</span><small>'
               + (ic ? loc('spage.cdIc', '途中攔截 {n} 次', { n: ic }) : loc('spage.cdNoIc', '途中沒有攔截')) + '</small></li>'
               + (c && num(c.split) ? li(c.split, loc('spage.cdSplit', '個拆出的任務')) : li('–', loc('spage.cdNoSplit', '個任務：plan 後才知道'), true))
               + li(c ? c.commits.length : 0, loc('spage.cdCommits', '個 commit')) + li(c ? c.files.length : 0, loc('spage.cdFiles', '個改了的檔')) + '</ul>';
       }
       // A report or answer file: a link once served, else named and disabled with why.
       function cdLink(s, rec, file, serve, label, aria, why) {
           var h = cdHref(s, rec, file, serve);
           if (h) return '<a class="tcd-rep" href="' + esc(h) + '" aria-label="' + esc(aria) + '">' + label + '</a>';
           return '<a class="tcd-rep" role="link" aria-disabled="true" title="' + esc(file ? loc('spage.cdOff', 'serve 啟動後才能開') : why) + '">' + label + '</a>';
       }
       function cdRow(s, rec, x, i, serve) {
           var a = rec && rec.answers ? rec.answers[x.stage] : null, id = 'cd-a' + i, open = Boolean(CD_OPEN[id]);
           var ansFile = rec && (rec.files || []).indexOf(x.stage + '-answer.md') >= 0 ? x.stage + '-answer.md' : null;
           var full = loc('spage.cdFull', '展開全文');
           var ans = a ? '<div class="tcd-aw" id="' + id + '"><b>' + esc(a.head) + '</b>' + esc(a.answer) + '</div><div class="tcd-am">'
                   + (a.answer.length > 40 ? '<button type="button" class="tcd-more" data-tcd-more="ans" data-label="' + esc(full) + '" aria-controls="' + id + '" aria-expanded="' + open + '">'
                       + (open ? loc('spage.cdLess', '收合') : full) + '</button>' : '')
                   + (a.more ? '<small>' + loc('spage.cdMore', '另 {n} 次回答', { n: a.more }) + '</small>' : '')
                   + (ansFile ? cdLink(s, rec, ansFile, serve, loc('spage.cdAnsFile', '回答原檔'), loc('spage.cdAnsAria', '回答原檔：重開 {st} 的關卡回答', { st: x.stage }), '') : '') + '</div>'
               : '<span class="tcd-dash">' + loc('spage.cdNoGate', '還沒到關卡') + '</span>';
           return '<tr style="--c:var(--st-' + esc(x.stage) + ')"><td class="nm"><span class="tcd-nm"><span class="tcd-dot" aria-hidden="true"></span>' + esc(x.stage) + '</span></td>'
               + '<td class="r dur' + (x.run ? ' run' : '') + '">' + (x.run ? loc('spage.cdRun', '進行中') : x.mins === null ? '—' : cdDur(x.mins)) + '</td>'
               + '<td class="ans' + (open ? ' open' : '') + '">' + ans + '</td>'
               + '<td class="r cost">' + kit().usd(x.usd || 0, true) + '</td>'
               + '<td class="rep">' + cdLink(s, rec, x.report, serve, loc('spage.cdReport', '報告'), loc('spage.cdRepAria', '報告：重開 {st} 的報告', { st: x.stage }),
                   loc('spage.cdNoRep', '這站還沒寫出報告')) + '</td></tr>';
       }
       function cdTable(s, rec, st, serve) {
           if (!st.length) return '<p class="tcd-none">' + loc('spage.noStages', '沒有一站有計時') + '</p>';
           return '<table class="t tcd-st"><thead><tr><th scope="col">' + loc('spage.cdStage', '站') + '</th><th scope="col" class="r">' + loc('spage.cdDurCol', '耗時') + '</th><th scope="col">'
               + loc('spage.cdAnsCol', '關卡回答') + '</th><th scope="col" class="r">' + loc('spage.cost', '花費') + '</th><th scope="col">' + loc('spage.cdReport', '報告') + '</th></tr></thead><tbody>'
               + st.map(function (x, i) { return cdRow(s, rec, x, i, serve); }).join('') + '</tbody>'
               + (st.length > 1 ? '<tfoot><tr><td class="nm">' + loc('spage.cdSum', '合計') + '</td><td class="r dur">' + cdDur(cdMins(st)) + '</td><td class="ans"></td><td class="r cost">'
                   + kit().usd(cdUsd(st), true) + '</td><td class="rep"></td></tr></tfoot>' : '') + '</table>';
       }
       function cdCommits(c) {
           var list = c ? c.commits : [];
           if (!list.length) return '<p class="tcd-none"><b>' + loc('spage.cdNoCm', '還沒有 commit') + '</b>' + loc('spage.cdNoCmWhy', 'build 站開始提交後，這裡由新到舊逐個列出。') + '</p>';
           var open = Boolean(CD_OPEN['cd-cm']), rest = loc('spage.cdMoreCm', '展開其餘 {n} 個 commit', { n: list.length - CD_SHOW_C });
           return '<ol class="tcd-cm' + (open ? ' open' : '') + '" id="cd-cm">' + list.map(function (x, i) {
               return '<li tabindex="0"' + (i >= CD_SHOW_C ? ' class="rest"' : '') + '><code>' + esc(x.sha) + '</code><span title="' + esc(x.subject) + '">' + esc(x.subject) + '</span></li>';
           }).join('') + '</ol>' + (list.length > CD_SHOW_C ? '<p><button type="button" class="tcd-more" data-tcd-more="cm" data-label="' + esc(rest) + '" aria-controls="cd-cm" aria-expanded="' + open + '">'
               + (open ? loc('spage.cdLess', '收合') : rest) + '</button></p>' : '');
       }
       function cdGroups(files) {
           var g = {};
           files.forEach(function (f) {
               var p = String(f).split('/'), key = p.length > 1 ? p[0] + '/' : '';
               (g[key] = g[key] || []).push(p.length > 1 ? p.slice(1).join('/') : String(f));
           });
           return Object.keys(g).map(function (key) { return [key, g[key]]; }).sort(function (a, b) { return b[1].length - a[1].length || a[0].localeCompare(b[0]); });
       }
       function cdTree(c) {
           var files = c ? c.files : [], k = kit();
           if (!files.length) return '<p class="tcd-none"><b>' + loc('spage.cdNoFiles', '還沒改檔') + '</b>' + loc('spage.cdNoFilesWhy', 'commit 進來後，依目錄列出改了哪些檔。') + '</p>';
           return '<div class="tcd-tree">' + cdGroups(files).map(function (g) {
               return '<details data-key="cd-' + esc(g[0]) + '"' + (g[1].length <= 8 ? ' open' : '') + '><summary>' + k.icon('chev') + esc(g[0] || loc('spage.cdRoot', '（根目錄）'))
                   + '<small>' + loc('spage.cdNFiles', '{n} 檔', { n: g[1].length }) + '</small></summary><ul>'
                   + g[1].map(function (f) { var i = f.lastIndexOf('/'); return '<li>' + (i > 0 ? '<i>' + esc(f.slice(0, i + 1)) + '</i>' : '') + esc(f.slice(i + 1)) + '</li>'; }).join('') + '</ul></details>';
           }).join('') + '</div>';
       }
       function cdSkel() {
           var row = '<div class="row"><i class="w80"></i><i></i><i class="w60"></i><i></i><i></i></div>';
           return cdHead(null) + '<div class="tcd-skel" aria-hidden="true"><div class="tcd-top"><div class="blk"><i class="w30"></i><i class="w80"></i><i class="w30"></i><i class="w60"></i></div>'
               + '<div class="blk"><i class="num"></i><i class="num"></i></div></div><div class="blk tcd-skr">' + row + row + row + row + '</div></div>'
               + '<p class="hm-sr" role="status">' + loc('spage.cdLoading', '讀取任務卡') + '</p>';
       }
       function cardTab(s, o) {
           o = o || {};
           var rec = s.taskRecord, top = '<section class="dcard tcd" data-block="session-card" aria-label="' + loc('spage.cd', '任務卡') + '"';
           if (rec === undefined) return top + ' data-state="loading" aria-busy="true">' + cdSkel() + '</section>';
           if (rec && rec.error) {
               return top + ' data-state="error">' + cdHead(null) + '<div class="ic-err" role="alert"><p><b>' + loc('spage.cdErr', '讀不到這個任務的紀錄。') + '</b><code>' + esc(rec.dir) + '</code> '
                   + esc(rec.error) + '</p><span class="ic-act">' + icRetry(o) + '</span></div></section>';
           }
           var c = rec && rec.card, st = cdStops(s, rec);
           return top + ' data-state="' + (c ? 'card' : 'live') + '">' + cdHead(st)
               + '<div class="tcd-top"><dl class="tcd-ask"><div><dt>' + loc('spage.cdAsk', '要求') + '</dt><dd>' + esc((c && c.ask) || s.task || loc('spage.unnamed', '（未命名）')) + '</dd></div>'
               + '<div><dt>' + loc('spage.cdDecide', '決定') + '</dt><dd' + (c && c.decide ? '>' + esc(c.decide) : ' class="none">' + loc('spage.cdNoDecide', '還沒有：design 關卡回答後寫在這裡。')) + '</dd></div></dl>'
               + cdCounts(s, c, st) + '</div>'
               + '<div><h3 class="tcd-sub">' + loc('spage.cdEach', '每一站') + ' <small>' + st.length + '</small></h3>' + cdTable(s, rec, st, o.serve) + '</div>'
               + '<div class="tcd-cols"><section><h3 class="tcd-sub">commit <small>' + (c ? c.commits.length : 0) + '</small></h3>' + cdCommits(c) + '</section>'
               + '<section><h3 class="tcd-sub">' + loc('spage.cdFilesH', '改了的檔') + ' <small>' + (c ? c.files.length : 0) + '</small></h3>' + cdTree(c) + '</section></div></section>';
       }
       // 展開全文 / 展開其餘: the open state is kept in CD_OPEN by the list or answer it
       // controls, so the 3 s redraw draws it open again.
       function cdToggle(b) {
           var id = b.getAttribute('aria-controls'), open = b.getAttribute('aria-expanded') !== 'true';
           CD_OPEN[id] = open;
           b.setAttribute('aria-expanded', open ? 'true' : 'false');
           b.textContent = open ? loc('spage.cdLess', '收合') : b.getAttribute('data-label');
           var el = doc && doc.getElementById ? doc.getElementById(id) : null;
           if (!el) return;
           if (b.getAttribute('data-tcd-more') === 'cm') { if (el.classList) el.classList.toggle('open', open); }
           else if (el.parentNode && el.parentNode.classList) el.parentNode.classList.toggle('open', open);
       }
   ```

   In `assets/station/session-page.js`, in `listen()`'s click handler, after `if (rb) { icRetrying(rb); return; }` add:

   ```js
               var more = t.closest('[data-tcd-more]');
               if (more) { cdToggle(more); return; }
   ```

   In `assets/station/session-page.js`, in `page()`, replace the `var tab = …` line and the `else if (tab === 'talk')` line with:

   ```js
           var tab = o.tab === 'dispatch' || o.tab === 'talk' || o.tab === 'card' ? o.tab : 'timeline';
   ```

   In `assets/station/session-page.js`, in `page()`, the body chain becomes:

   ```js
           else if (tab === 'talk') body = w.FK_STALK ? w.FK_STALK.html(s.id, o.talk, { stages: s.stages, task: s.task }) : '';
           else if (tab === 'card') body = cardTab(s, o);
   ```

   In `assets/station/session-page.js`, in `var api = { … }`, add `cardTab: cardTab,` after `icCard: icCard,`.

5. 寫樣式。

   In `assets/station/session-page.css`, at the end of the file, add:

   ```css
   /* 任務卡 (todo-batch design §4; mockup .fankeel/build/2026-11-12-todo-batch/mockup.html, block task-card-tab) */
   .tcd{container:tcd/inline-size;display:flex;flex-direction:column;gap:32px}
   .tcd .dcard-h{flex-wrap:wrap;row-gap:4px}.tcd .dcard-h b{font-size:14px}
   .tcd-when{margin-inline-start:auto;font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
   .tcd-top{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:16px 32px;align-items:start}
   .tcd-ask{margin:0;display:grid;gap:16px}
   .tcd-ask dt{margin:0 0 4px;font-size:12px;color:var(--muted)}
   .tcd-ask dd{margin:0;max-width:65ch;font-size:14px;line-height:1.7;color:var(--ink);overflow-wrap:anywhere}
   .tcd-ask dd.none{font-size:13px;color:var(--muted)}
   .tcd .pv-counts{margin:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px 24px;align-items:baseline}
   .tcd .pv-counts li.key{grid-column:1/-1;display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:8px;row-gap:4px}
   .tcd .pv-counts li.key b{font-size:32px;line-height:1.1}
   .tcd .pv-counts li.key small{grid-column:1/-1;font-size:12px;line-height:1.5;color:var(--muted)}
   .tcd .pv-counts li{flex-wrap:wrap;min-width:0}
   .tcd .pv-counts .na b{color:var(--muted)}
   .tcd-sub{display:flex;align-items:baseline;gap:8px;margin:0 0 8px;font-size:13px;font-weight:600;line-height:1.35;color:var(--ink2)}
   .tcd-sub small{font:500 12px var(--f-mono);font-variant-numeric:tabular-nums;color:var(--muted)}
   .tcd-more:focus-visible,.tcd-rep:focus-visible,.tcd-tree summary:focus-visible,.tcd-cm li:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
   .tcd-more{display:inline-flex;align-items:center;gap:4px;min-height:32px;padding:0 8px;border:0;border-radius:var(--r-sm);background:transparent;box-shadow:inset 0 0 0 1px var(--rule2);font:600 12px var(--f-ui);color:var(--ink2);cursor:pointer;touch-action:manipulation;user-select:none;-webkit-tap-highlight-color:transparent}
   .tcd-more:active,.tcd-rep:active,.tcd .btn:active,.tcd-tree summary:active{transform:scale(.97);transition:transform .12s ease-out}
   .tcd-cm li:active{background:var(--wash)}
   .tcd-more:disabled,.tcd .btn:disabled{cursor:not-allowed;opacity:.55;transform:none}
   .tcd .ic-retry{min-height:32px}
   .tcd-none{margin:0;max-width:65ch;font-size:13px;line-height:1.7;color:var(--muted)}
   .tcd-none b{display:block;font-weight:600;color:var(--ink2)}
   table.t.tcd-st{table-layout:auto}
   .tcd-st td{height:auto;padding-block:12px;vertical-align:baseline;font-size:13px}
   .tcd-st th.r,.tcd-st td.r{font-family:var(--f-mono);font-variant-numeric:tabular-nums}
   .tcd-nm{display:inline-flex;align-items:center;gap:8px;font:700 13px var(--f-mono);color:var(--ink)}
   .tcd-dot{flex-shrink:0;width:10px;height:10px;border-radius:50%;background:var(--c)}
   .tcd-st td.ans{width:100%;min-width:0;white-space:normal;color:var(--ink2);overflow-wrap:anywhere}
   .tcd-aw{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;max-width:72ch;line-height:1.7}
   .tcd-st td.open .tcd-aw{display:block;-webkit-line-clamp:none;overflow:visible}
   .tcd-am{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:4px}
   .tcd-am:empty{display:none}
   .tcd-st td.ans b{font:600 12px var(--f-mono);color:var(--ink);margin-inline-end:8px}
   .tcd-st td.ans small{font-size:12px;color:var(--muted)}
   .tcd-st td .tcd-dash{color:var(--muted)}
   .tcd-st td.dur.run{color:var(--keel-deep);font-family:var(--f-ui)}
   .tcd-rep{display:inline-flex;align-items:center;min-height:32px;padding:0 8px;border-radius:var(--r-sm);color:var(--keel-deep);font-size:12.5px;text-decoration:underline;text-decoration-color:var(--keel-mid);text-underline-offset:3px;touch-action:manipulation;white-space:nowrap}
   .tcd-rep[aria-disabled=true]{color:var(--muted);text-decoration:none;cursor:not-allowed}
   .tcd-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:24px 32px;align-items:start}
   .tcd-cm{margin:0;padding:0;list-style:none;border-top:1px solid var(--rule)}
   .tcd-cm li{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:16px;align-items:center;min-height:36px;border-bottom:1px solid var(--rule);font-size:12.5px}
   .tcd-cm code{font:600 12px var(--f-mono);color:var(--ink)}
   .tcd-cm span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--ink2)}
   .tcd-cm li:focus-visible span{white-space:normal;overflow-wrap:anywhere}
   .tcd-cm .rest{display:none}.tcd-cm.open .rest{display:grid}
   .tcd-tree{border-top:1px solid var(--rule)}
   .tcd-tree details{border-bottom:1px solid var(--rule)}
   .tcd-tree summary{display:flex;align-items:center;gap:8px;min-height:36px;list-style:none;cursor:pointer;font:600 12.5px var(--f-mono);color:var(--ink);border-radius:var(--r-sm);touch-action:manipulation}
   .tcd-tree summary::-webkit-details-marker{display:none}
   .tcd-tree summary .ico{flex-shrink:0;width:14px;height:14px;color:var(--muted);transform:rotate(-90deg);transition:transform .18s cubic-bezier(.16,1,.3,1)}
   .tcd-tree details[open] summary .ico{transform:none}
   .tcd-tree summary small{margin-inline-start:auto;font:500 12px var(--f-mono);font-variant-numeric:tabular-nums;color:var(--muted)}
   .tcd-tree ul{margin:0;padding:0 0 8px 24px;list-style:none;display:grid;row-gap:4px}
   .tcd-tree li{font:12px/1.7 var(--f-mono);color:var(--ink2);overflow-wrap:anywhere;min-width:0}
   .tcd-tree li i{font-style:normal;color:var(--muted)}
   .tcd-skel i{display:block;height:12px;border-radius:var(--r-sm);background:var(--inset)}
   .tcd-skel .row{display:grid;grid-template-columns:minmax(0,96px) minmax(0,48px) minmax(0,1fr) minmax(0,48px) minmax(0,40px);gap:16px;align-items:center;height:44px;border-bottom:1px solid var(--rule)}
   .tcd-skel .blk{display:grid;gap:8px}
   .tcd-skel .tcd-skr{margin-top:24px}
   .tcd-skel .w30{width:30%}.tcd-skel .w60{width:60%}.tcd-skel .w80{width:80%}.tcd-skel .num{height:24px;width:56px}
   @media (hover:hover) and (pointer:fine){.tcd-more:hover{color:var(--ink);background:var(--wash)}.tcd-rep:hover{text-decoration-color:var(--keel-deep)}.tcd-tree summary:hover{background:var(--wash)}}
   @media (pointer:coarse){.tcd-more,.tcd-rep,.tcd .ic-retry{min-height:44px;min-width:44px;justify-content:center}.tcd-tree summary{min-height:44px}}
   @container tcd (max-width:640px){
     .tcd-top,.tcd-cols{grid-template-columns:minmax(0,1fr)}
     .tcd-st thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
     .tcd-st,.tcd-st tbody,.tcd-st tfoot{display:block}
     .tcd-st tr{display:grid;grid-template-columns:minmax(0,1fr) auto auto;grid-template-areas:"nm dur cost" "ans ans rep";column-gap:16px;row-gap:4px;padding:8px 0;border-bottom:1px solid var(--rule)}
     .tcd-st td{display:block;height:auto;padding:0;border:0}
     .tcd-st td.nm{grid-area:nm}.tcd-st td.dur{grid-area:dur}.tcd-st td.cost{grid-area:cost}
     .tcd-st td.ans{grid-area:ans;width:auto;font-size:13px}
     .tcd-st td.rep{grid-area:rep;justify-self:end;align-self:start}
     .tcd .pv-counts{grid-template-columns:repeat(2,minmax(0,1fr))}
     .tcd-st tfoot tr{grid-template-areas:"nm dur cost";border-bottom:0}
     .tcd-st tfoot td:empty{display:none}
     .tcd-skel .row{grid-template-columns:minmax(0,72px) minmax(0,1fr) minmax(0,48px)}
     .tcd-skel .row i:nth-child(4),.tcd-skel .row i:nth-child(5){display:none}
   }
   @media (prefers-reduced-motion:reduce){.tcd-tree summary .ico,.tcd-more,.tcd-rep{transition:none!important}}
   ```

6. 跑它，看它通過。

   ```
   node --test tests/session-card-tab.test.js tests/station-intercepts-page.test.js tests/station-plan-route.test.js tests/station-gate-route.test.js
   ```

   預期：全綠；`station-intercepts-page` 的 CSS 斷言（`.ic{container` 之後無 `margin-left|margin-right`）照舊通過，`plan`、`gate` 兩條路由測試也照舊。`kit().usd` 若把 `19.37` 印成別的形狀，只調測試裡依賴金額字樣的斷言，不改 `cdCounts`。

7. Commit。

   ```
   git add assets/station/session-page.js assets/station/session-page.css assets/station/station.js tests/session-card-tab.test.js
   git commit -m "feat: session page task card tab"
   ```

## Task 3: serve 送出 flows.json

**Files:**
- Modify: `scripts/station.js:74-80` — `SERVED` 加 `'flows.json'`，`TYPES` 加 `'.json': 'application/json; charset=utf-8'`，註解補一句
- Modify: `scripts/station.js:1193-1202` — STATIC 分支讀 `opts.assets || ASSETS`（`opts` 是 `serve(opts)` 的參數，`:329`；`handler` 在 `:514` 定義於同一函式內）
- Modify: `lib/station.js:1386-1440` — `EMITTED` 加 `'station/flows.json'`；`write()` 的 `emit()` 寫它（有檔照抄，沒有寫空形狀）
- Read: `tests/station-spend-route.test.js` — `:41-57` 的 `get` 與 `served(fn)` 寫法
- Read: `tests/station.test.js` — `:599-608` 斷言 `write()` 留下的檔等於 `EMITTED`
- Read: `tests/tmp.js` — 暫存根目錄
- Test: `tests/station-flows-json.test.js`

**Interfaces:**
- Consumes: `assets/station/flows.json`（I 組生成，共用介面表：`{ "version": 1, "route": "<mermaid>", "stages": { "<stage>": "<mermaid>" } }`）——本任務不讀它的內容，只照抄；測試用 fixture。
- Produces:
  - `GET /station/flows.json` → `200`，`content-type: application/json; charset=utf-8`，`cache-control: no-store`，內容即該檔；檔案不在 → `404 no such asset`
  - `scripts/station.js` 的 `STATIC` 認得 `/station/flows.json`；`serve(opts)` 多收 `opts.assets: string`（STATIC 檔的來源目錄，預設 plugin 的 `assets/station`）
  - `station.EMITTED` 含 `'station/flows.json'`；`write()` 在 `<configDir>/fankeel/station/flows.json`（與 registry 旁的 `.fankeel/station/`）留下它

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. 寫失敗的測試。

   Create `tests/station-flows-json.test.js`:

   ```js
   'use strict';
   // todo-batch index 共用介面 `/station/flows.json`: group I writes
   // assets/station/flows.json, group K fetches it. serve answers it as JSON
   // from its assets directory (scripts/station.js SERVED, TYPES), 404 while it
   // is not there; write() leaves a copy under station/ (lib/station.js EMITTED),
   // the empty shape until group I has generated the file.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const http = require('node:http');
   const registry = require('../lib/registry.js');
   const station = require('../lib/station.js');
   const { serve, STATIC } = require('../scripts/station.js');
   const tmp = require('./tmp.js');

   const ASSETS = path.join(__dirname, '..', 'assets', 'station');
   const FLOWS = { version: 1, route: 'flowchart LR\n  survey --> design', stages: { survey: 'flowchart TD\n  a --> b' } };

   const get = (url) => new Promise((resolve, reject) => {
       http.get(url, (res) => { let text = ''; res.setEncoding('utf8'); res.on('data', (c) => { text += c; }); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text })); }).on('error', reject);
   });
   // A station on a scratch config, its STATIC files read from `assets`.
   async function served(assets, fn) {
       const base = tmp('fankeel-flows-json-'), cfg = path.join(base, 'cfg'), root = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       registry.ensureLayout(root);
       const s = await serve({ configDir: cfg, roots: [root], port: 0, idleMs: 60e3, open: false, assets });
       try { await fn(s); } finally { s.close(); }
   }
   // A scratch assets directory; with `text`, a flows.json in it.
   function assetsWith(text) {
       const dir = tmp('fankeel-flows-assets-');
       if (text !== undefined) fs.writeFileSync(path.join(dir, 'flows.json'), text);
       return dir;
   }

   test('STATIC lists flows.json and no other json', () => {
       assert.ok(STATIC.test('/station/flows.json'));
       for (const n of ['flows.js', 'other.json', 'vendor/flows.json', '../package.json']) assert.ok(!STATIC.test('/station/' + n), n);
   });

   test('/station/flows.json is 200 as JSON when the file is there', () => served(assetsWith(JSON.stringify(FLOWS)), async (s) => {
       const res = await get(s.url + 'station/flows.json');
       assert.equal(res.status, 200);
       assert.equal(res.headers['content-type'], 'application/json; charset=utf-8');
       assert.equal(res.headers['cache-control'], 'no-store');
       assert.deepEqual(JSON.parse(res.text), FLOWS);
   }));

   test('/station/flows.json is 404 while it has not been generated', () => served(assetsWith(), async (s) => {
       const res = await get(s.url + 'station/flows.json');
       assert.equal(res.status, 404);
       assert.equal(res.text, 'no such asset\n');
   }));

   test('EMITTED lists station/flows.json and write() leaves it, the empty shape until the file exists', () => {
       assert.ok(station.EMITTED.includes('station/flows.json'));
       const cfg = path.join(tmp('fankeel-flows-write-'), 'cfg');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       station.write({ configDir: cfg });
       const got = fs.readFileSync(path.join(cfg, 'fankeel', 'station', 'flows.json'), 'utf8');
       const src = path.join(ASSETS, 'flows.json');
       if (fs.existsSync(src)) assert.equal(got, fs.readFileSync(src, 'utf8'));
       else assert.deepEqual(JSON.parse(got), { version: 1, route: '', stages: {} });
   });
   ```

2. 跑它，看它失敗。

   ```
   git add tests/station-flows-json.test.js
   node --test tests/station-flows-json.test.js
   ```

   預期：STATIC、200、EMITTED 三例紅（`STATIC` 不認得 `flows.json`，請求落到別的 404，`EMITTED` 還沒有 flows.json 那一項）；404 那例紅或綠取決於未知路徑回的字樣，都算預期。

3. 寫 serve 的路由。

   In `scripts/station.js`, replace `:74-80` (the comment above `SERVED` through the `TYPES` line) with:

   ```js
   // The files `serve` answers from ASSETS, by name: the page's own two, the
   // language table, the phone page's two, the flow diagrams scripts/flows.js
   // generates (flows.json, todo-batch index 共用介面) and every module
   // lib/station.js reads off index.html (`station.MODULES`). A list, so nothing
   // else under the plugin directory is reachable by url.
   const SERVED = ['station.js', 'i18n.js', 'station.css', 'mobile.js', 'mobile.css', 'vendor/jsqr.js', 'flows.json', ...station.MODULES];
   const STATIC = new RegExp('^/station/(' + SERVED.map((n) => n.replace(/\./g, '\\.')).join('|') + ')$');
   const TYPES = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8' };
   ```

   In `scripts/station.js`, in the STATIC branch (`:1193-1202`), replace the `body = fs.readFileSync(path.join(ASSETS, file[1]), 'utf8');` line with:

   ```js
                   // opts.assets: where these are read from, the plugin's own
                   // unless a test hands it a scratch copy (tests/station-flows-json.test.js).
                   body = fs.readFileSync(path.join(opts.assets || ASSETS, file[1]), 'utf8');
   ```

4. 寫 write() 的副本。

   In `lib/station.js`, replace the `const EMITTED = …` line (:1388) with:

   ```js
   const EMITTED = ['index.html', 'station/station.css', 'station/station.js', 'station/i18n.js', ...MODULES.map((n) => 'station/' + n), 'station/station-data.js', 'station/flows.json', 'station/detail'];
   // The flow diagrams scripts/flows.js generates (todo-batch index 共用介面
   // assets/station/flows.json), copied beside the page. Until that file has
   // been generated it is the empty shape, so write() still leaves EMITTED.
   const FLOWS_EMPTY = JSON.stringify({ version: 1, route: '', stages: {} }) + '\n';
   function flowsText() {
       try {
           return fs.readFileSync(path.join(ASSETS, 'flows.json'), 'utf8');
       } catch (e) {
           return FLOWS_EMPTY;
       }
   }
   ```

   In `lib/station.js`, in `write()`'s `emit`, after the `['station/i18n.js', …],` entry add:

   ```js
               ['station/flows.json', flowsText()],
   ```

5. 跑它，看它通過。

   ```
   node --test tests/station-flows-json.test.js tests/station.test.js tests/station-module-lists.test.js tests/station-spend-route.test.js
   ```

   預期：全綠；`tests/station.test.js` 的「write leaves the shell at the top and its siblings under station/」照舊相等（`EMITTED` 與 `emit()` 同時多一個 flows.json），`station-module-lists` 的反例（`nope.js`、`../package.json`）照舊被拒。

6. Commit。

   ```
   git add scripts/station.js lib/station.js tests/station-flows-json.test.js
   git commit -m "feat: station serves and emits flows.json"
   ```

## Coverage

| promise | task |
|---|---|
| station 入口：session 頁（assets/station/session-page.js:235）加「任務卡」分頁，逐站可重開該站報告與回答 | Task 2 |
| lib/gatepage.js 放行 records 底下該任務的 md | Task 1（限 `docs/90-agent/records/task-<stamp>/<name>.md`；見 Risks 第三條） |
| 之後的 agent 從固定路徑 docs/90-agent/records/task-<started>/card.md 讀 | Task 1（`gatepage.taskRecordOf` 讀同一固定路徑；寫入在 D 組） |
| 索引 E 列：`#/s/<id>/card` 進得了 hash 路由（`TABS`、`SESSION_TABS`、`parseHash`） | Task 2 |
| 共用介面表 `/station/flows.json`：`SERVED` 列 `flows.json`、`TYPES` 加 `.json`、`EMITTED` 列 `station/flows.json`（替 K 組送出，內容由 I 組生成） | Task 3 |
