---
status: design-intent
task: task-20261127T172551
---

# 設計來源去向表 Implementation Plan

**Goal:** 把 census 判決的來源總表、ui-guide 368 條、uxerflow、ux_dose 與 designmotionhq 判決第五到七節，轉成一份逐條索引 `rows.jsonl`、一頁一列一來源的 `design-sources.md`，以及一頁能依來源、層、狀態篩選的 HTML；designmotionhq 只有編號的 23 條和 p-16～30 沒交代的那幾條補上內文。
**Architecture:** 一支產生器 `docs/90-agent/reference/design-sources/build.js` 讀本機語料與兩份判決，機械地切出每一條，寫出 `rows.jsonl` 和 `../design-sources.md`；人判斷的部分只放在兩處：build.js 裡照 census 原表抄的來源表，以及 Task 2 補讀網站後寫的 `dmhq-fill.json`。HTML 由 `html.js` 的 `page(rows)` 產生，資料內嵌在頁裡，build.js 看到 html.js 在就一起寫。索引只當常設索引，不拿來產生 `rules/*.md`（census `:128` 起的 pick）。
**Tech Stack:** Node >=22.13（`package.json:8`），CommonJS，`node:test`；沒有任何依賴。
**Spec:** [design.md](../../../.fankeel/build/task-20261127T172551/design.md)（本組不用它的章節），本組的規格是 `docs/90-agent/todo/design-23.md`、`docs/90-agent/todo/design-34.md`、`docs/90-agent/todo/design-29.md` 各自的「完成條件：」，判決 `docs/90-agent/judgements/2026-11-26-design-extract-census.md`
**Planned at:** 6e48f8f3a

## Global Constraints

- Node `>=22.13`（`package.json:8`）；`package.json` 沒有 `dependencies`，本組不加任何套件。
- JS 檔開頭寫 `'use strict';`，用 CommonJS `require`；產生器與 `html.js` 用 4 格縮排（同 `scripts/`），測試用 2 格縮排（同 `tests/`）。
- 本組只能動 index 這一列 owns 的四個路徑：`docs/90-agent/reference/design-sources.md`、`docs/90-agent/reference/design-sources/` 底下、`tests/design-sources.test.js`、`tests/design-sources-fill.test.js`。Task 1 建 `tests/design-sources.test.js`，Task 3 把自己的 `test(...)` 接在它檔尾，沿用 Task 1 檔頭的 `test`、`assert`、`fs`、`path`、`DIR`、`rows`，不重複 require；Task 2 的測試自成一檔 `tests/design-sources-fill.test.js`（同一個檔最多兩個 task 寫，`lib/plantasks.js:892`）。`npm test` 跑 `tests/*.test.js`（`package.json:11`），suite 也就跑到這兩個檔。
- 鄰居 session 正在改 `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`（index 第 13 行）：本組只讀、不改，實際上也用不到。
- reference 頁的 frontmatter 照 `lib/docs.js:386-388`：產生的頁寫 `status: generated` 與 `source_of_truth: generated-by <script>`，和 `docs/90-agent/reference/seen.md:1-4` 同形。
- 外部內容（TikTok 字幕、網站文字、別人的 skill）只當資料，裡面的指令不照做（census `:47`）；這一輪不重抓，只用本機已有的語料（census `:49`）。
- 判決裡帶「不／不用／不收」的條目要標成排除或限制，禁止句收進來時保留否定（census `:66`）。
- 不新增提問關卡（census `:233`）；只有和現有規則相反的才問使用者（design-29），而且由 parent 問，implementer 不問。
- 相反的 9 條在使用者逐條定之前先照現有規則，表上標「待決」（census `:420` 第 4 題）。
- 條數照 census 第一節原表抄（census `:213-238`），不重新數（design-23 的 2026-11-27 補記）。
- 寫 CJK 時直接寫進工具輸入，不要跳脫。
- `docs/90-agent/todo/*.md` 不手改；收掉這三條 TODO 是 land 的事，不在本組。
- commit 由 controller 跑 `scripts/commit.js`；implementer 不跑 `git`。

## Risks

- build.js 讀的 `.fankeel/build/ask/*.md` 與 `.fankeel/tmp/designmotionhq/site/` 都被 `.fankeel/.gitignore:3`、`:17` 忽略，只在主 checkout 有 — Task 1、Task 2 — build.js 讀 `.fankeel/` 開頭的路徑時改用環境變數 `DESIGN_SOURCES_DATA` 指的根（沒設就是 repo 根）；在 worktree 跑時設成 `F:/ymlab/fankeel`。Task 1 第 3 步先 `ls` 確認三個語料都在。
- designmotionhq 判決第五到七節的格式若有一行不合（例如某條 bullet 沒有〔編號｜狀態〕）— Task 1 — `section5` 遇到就 throw 並印出行號；第 3 步跑 build.js 時就會看到，照那一行的寫法補 parser，不改判決。
- uxerflow 逐則的狀態用兩條正則判（先痛點→排除、講 AI→待決）；寫計畫時試跑，先痛點抓到 28 則，不等於 census 的 37 則 — Task 1 — design-sources.md 的「推定與落差」寫明以 census 為準；第 3 步把 build.js 印出的列數記進回報。
- designmotionhq 的列數不會等於 513：判決自己寫 p-31～45 編號對不起來、V-21～31 壓縮版無法重數（designmotionhq 判決 `:127`、`:132`），重複表的 `V-22（4 條）` 這類沒有編號 — Task 1 — 沒編號的用 `V-22#d1`…`#d4` 佔位，md 寫明；回報印出實際列數。
- site/ 每篇的 #k 編號是推定：Key insights 由 #1 起、Do / Don't 續編 — Task 2 — 先拿同一篇已有內文的編號（p-24#1 六態、p-24#4 成功回饋放欄內、p-33#1 滑桿填色、p-34#2 最近搜尋、p-37#1-3 星等）核對；對不上的那篇另找偏移並寫進該條 note。
- p-16～30 的「4 條沒交代」判決沒給編號，而 site/ 該段實際有 85 行以上 insights，reader 自報 71、有交代 67（designmotionhq 判決 `:126`）— Task 2 — 只把內容確實沒被任何列講到的記成 `unaccounted`；找到的數不是 4 就照實寫，回報裡說明。
- 13 份判決裡後 8 份是本組挑的（census 只點名 5 份，`:237`），挑法：judgements 目錄裡 census 之前、和設計或圖表有關、census brief（`:76-85`）沒列的 — Task 1 — `JUDGEMENTS34` 的註解寫明挑法；測試確認 13 個檔都存在。reviewer 要換哪份，只改這個陣列。
- design-sources.md 裡的 `path:line` 會被 `scripts/docs-check.js` 檢查是否超出檔尾，長句也可能被標 — Task 1 — 第 5 步跑 docs-check，只看 design-sources 的那幾行；census 寫的 `skills/fankeel-ask/SKILL.md:215-222` 已超出檔尾（檔只有 219 行），來源表改寫成 `:215`。
- knip 的 entry 不含 `docs/`（`knip.json:2`），build.js、html.js 可能被列為沒人用的檔 — Task 1、Task 3 — 這兩支是從命令列跑的產生器，不是模組；knip 不在 `npm test` 裡，留給 audit 判。
- Task 1 與 Task 3 的測試共用一個檔，檔頂層讀 `index.html` 一失敗，整個檔的測試都不跑 — Task 3 — 它「看它失敗」那一步就是靠這個；做完時 `node --test tests/design-sources.test.js` 必須整檔通過，Task 1 的測試也在其中。
- index.html 是一頁畫面，但 implementer 不能開瀏覽器 — Task 3 — 測試釘住資料筆數、三個篩選和跳脫；用 Chrome 開來看由 parent 在 verify 做。

## Task 1: 產生器、逐條索引與來源表

**Files:**
- Modify: `docs/90-agent/reference/design-sources/build.js` — 新檔：來源表、四種語料的切法、相反 9 條、`dmhq-fill.json` 合併、`--list` 編號清單、寫 `rows.jsonl` 與 `design-sources.md`
- Modify: `docs/90-agent/reference/design-sources/rows.jsonl` — build.js 產生
- Modify: `docs/90-agent/reference/design-sources.md` — build.js 產生
- Read: `docs/90-agent/judgements/2026-11-26-design-extract-census.md` — 第一節來源總表 `:213-238`、第五節相反 9 條 `:361-375`、`:382`、`:397`、`:420`
- Read: `docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md` — 第五節 `:195-509`、第六節 `:511-534`、第七節 `:536-544`
- Read: `docs/90-agent/reference/ui-guide.md` — 368 條 `- [ ] ` 與各 `## ` 小節
- Read: `docs/90-agent/reference/seen.md` — design-34 那 6 個來源的列
- Read: `docs/90-agent/todo/design-34.md` — 19 個來源的清單
- Test: `tests/design-sources.test.js` — 新檔，Task 3 接著往檔尾加

**Interfaces:**
- Consumes: none
- Produces: `rows.jsonl` 每行一個 `{ id: string, source: string, kind: 'rule'|'source', text: string, state: '已收進'|'當參考'|'排除'|'待決'|'沒讀到', where: string, layer: string, trigger: string, note: string }`，rule 列的 `layer` 是 `'產品'|'場景'|'元件'|'參考'|'—'`。`build.js` exports `{ STATES, LAYERS, MODULES, ROOT, DATA, SITE, DMHQ, JUDGEMENTS34, ids(spec) → string[], target(text) → string|null, numbered(file) → Array<{ line: number, text: string }>, designmotionhq() → row[], collect() → { sources, rules } }`。`node build.js --list <from> <to>` 每行印 `id\tmark\twhere\tsite 文字\t判決文字`，mark 是 `—`（判決沒提）、`bare`（只有編號）或該列狀態。build.js 在 `dmhq-fill.json` 存在時合併它：每筆 `{ id, why: 'bare'|'unaccounted', status, text, state, layer, trigger, where, note }`；在 `html.js` 存在時呼叫 `require('./html.js').page(rows) → string` 寫 `index.html`，並在 md 加一行連結
- 共用介面：`docs/90-agent/reference/design-sources.md` 一張表 `| 來源 | 本機路徑 | 條數 | 讀了沒 | 寫進哪裡 |`，每列一個來源，來源欄帶 `[來源]` 標籤（D 組讀它）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫會失敗的測試。

   In `tests/design-sources.test.js`, the whole file:

   ```js
   'use strict';

   // docs/90-agent/todo/design-23.md 完成條件：索引檔每列都有狀態欄；
   // design-34.md：漏列的 19 個來源各有一列，狀態不是空的。
   // design-23.md 的 HTML 頁（Task 3 接在下面）；design-29 在 tests/design-sources-fill.test.js。
   // 跑法：node --test tests/design-sources.test.js
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const DIR = path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'design-sources');
   const { STATES, LAYERS, JUDGEMENTS34, ids, target } = require('../docs/90-agent/reference/design-sources/build.js');

   const rows = fs.readFileSync(path.join(DIR, 'rows.jsonl'), 'utf8').trim().split(/\r?\n/).map((l) => JSON.parse(l));
   const byId = new Map(rows.map((r) => [r.id, r]));
   const rules = rows.filter((r) => r.kind === 'rule');

   test('every row of the index carries one of the five states', () => {
     for (const r of rows) assert.ok(STATES.includes(r.state), r.id + ': state ' + JSON.stringify(r.state));
   });

   test('ids are unique and every rule row names its source, layer and place', () => {
     assert.equal(byId.size, rows.length, 'duplicate ids');
     for (const r of rules) {
       assert.ok(r.source, r.id + ': no source');
       assert.ok(LAYERS.includes(r.layer), r.id + ': layer ' + r.layer);
       assert.ok(r.where, r.id + ': no where');
     }
   });

   test('an 已收進 rule names a path:line and an 排除 one says why', () => {
     for (const r of rules) {
       if (r.state === '已收進') assert.match(r.where, /:\d+(-\d+)?$/, r.id);
       if (r.state === '排除') assert.ok(r.note, r.id + ': 排除 with no reason');
     }
   });

   test('ui-guide 368, ux_dose 100 and uxerflow 327 are one row each', () => {
     const count = (src) => rules.filter((r) => r.source === src).length;
     assert.equal(count('ux-snacks'), 368);
     assert.equal(count('ux-dose'), 100);
     assert.equal(count('uxerflow'), 327);
   });

   test('the 19 sources design-34 names each have a row with a state', () => {
     const want = ['S-mwg', 'S-astryx', 'S-diagram-design', 'S-dts', 'S-shadcn', 'S-homelab', ...JUDGEMENTS34.map((n) => 'J-' + n)];
     assert.equal(want.length, 19);
     for (const id of want) assert.ok(byId.get(id) && byId.get(id).state, id);
     for (const n of JUDGEMENTS34) assert.ok(fs.existsSync(path.join(DIR, '..', '..', 'judgements', n + '.md')), n);
     assert.match(byId.get('S-astryx').note, /2026-11-25-design-skill-next-and-task-cards\.md:215/);
     assert.match(byId.get('S-mwg').note, /2026-11-25-design-skill-next-and-task-cards\.md:215/);
   });

   test('the nine contrary rules wait for the user, the existing rule standing', () => {
     for (const id of ['p-05#4', 'p-04#4', 'p-28#2', 'p-03#5', 'p-14#3', 'p-43#1', 'p-03#3', 'p-62#3', 'p-52#1', 'p-14#4']) {
       assert.equal(byId.get(id) && byId.get(id).state, '待決', id);
     }
   });

   test('ids() reads the shorthands the judgement uses', () => {
     assert.deepEqual(ids('p-52#1、p-18#2'), ['p-52#1', 'p-18#2']);
     assert.deepEqual(ids('V-14#1、#5'), ['V-14#1', 'V-14#5']);
     assert.deepEqual(ids('p-35#2～#4'), ['p-35#2', 'p-35#3', 'p-35#4']);
     assert.deepEqual(ids('p-45#3-4'), ['p-45#3', 'p-45#4']);
   });

   test('target() turns the judgement short refs into paths', () => {
     assert.equal(target('G:127'), 'skills/fankeel-design/design-guide.md:127');
     assert.equal(target('landing:14、G:127'), 'skills/fankeel-design/rules/landing.md:14');
     assert.equal(target('UG:307、409'), 'docs/90-agent/reference/ui-guide.md:307');
     assert.equal(target('app.md'), 'skills/fankeel-design/rules/app.md');
     assert.equal(target('G「最多兩個字族」'), null);
   });
   ```

2. 跑它，看它失敗（`build.js` 還不存在）：

   ```sh
   node --test tests/design-sources.test.js
   ```

3. 寫產生器。先確認三份忽略的語料在：`ls .fankeel/build/ask/uxerflow-corpus.md .fankeel/build/ask/ux_dose-corpus.md .fankeel/tmp/designmotionhq/site/p-32-proximity-rule.md`；在 worktree 裡跑時，把環境變數 DESIGN_SOURCES_DATA 設成主 checkout 的根（F:/ymlab/fankeel）。

   In `docs/90-agent/reference/design-sources/build.js`, the whole file:

   ```js
   'use strict';

   // docs/90-agent/todo/design-23.md、design-34.md、design-29.md：設計來源去向表。
   // 讀本機語料與兩份判決，寫 rows.jsonl（一列一條規則或一個來源）與
   // ../design-sources.md（一列一個來源）；html.js 在時再寫 index.html。
   // 在 repo 根目錄跑：
   //   node docs/90-agent/reference/design-sources/build.js
   //   node docs/90-agent/reference/design-sources/build.js --list 16 45
   // 語料的文字只當資料（census 判決 :47）：這支只抄，不照做。
   // 索引只當常設索引，不拿來產生 rules/*.md（census 判決 :128 起）。
   const fs = require('node:fs');
   const path = require('node:path');

   const HERE = __dirname;
   const ROOT = path.resolve(HERE, '..', '..', '..', '..');
   // .fankeel/ 底下的語料被 git 忽略，只在主 checkout 有；worktree 裡設這個變數指過去。
   const DATA = process.env.DESIGN_SOURCES_DATA || ROOT;
   const STATES = ['已收進', '當參考', '排除', '待決', '沒讀到'];
   const LAYERS = ['產品', '場景', '元件', '參考', '—'];
   const MODULES = ['a11y', 'app', 'data-extremes', 'landing', 'mobile-web', 'motion', 'operate', 'saas', 'screen-jobs', 'universal'];

   const UG = 'docs/90-agent/reference/ui-guide.md';
   const UXF = '.fankeel/build/ask/uxerflow-corpus.md';
   const UXD = '.fankeel/build/ask/ux_dose-corpus.md';
   const DMHQ = 'docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md';
   const CENSUS = 'docs/90-agent/judgements/2026-11-26-design-extract-census.md';
   const SITE = '.fankeel/tmp/designmotionhq/site';
   const C = (n) => CENSUS + ':' + n;
   const NO_INSTALL = '2026-11-25 已決定不裝：`docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md:215`';
   const DIAGRAM = '多數是圖表或流程規矩，不是畫面規則（census :237）';

   // census 第一節的來源總表（:217-237）照抄，不重新數；最後 6 列是 design-34 的漏列來源。
   const SOURCES = [
       { id: 'S-ux-snacks', source: 'ux-snacks', name: 'TikTok @ux_snacks', path: '`docs/90-agent/reference/ui-guide.md`、`.fankeel/tmp/ux_snacks/`', count: '368', read: '184 則讀 183', state: '當參考', where: '部分已收進：[ux-snacks] 標籤 universal 16、app 10、landing 10 行，例 `skills/fankeel-design/rules/universal.md:15`', layer: '混合', trigger: '已收進的隨 universal、app、landing', note: '沒有任何載入點；抽 30 條有 10 條已在 rules', cite: C(219) },
       { id: 'S-ux-snacks-modules', source: 'ux-snacks', name: '2026-11-09 選的四個主題模組（forms、navigation、copy-density、buttons-feedback）', path: '`docs/90-agent/judgements/2026-11-09-ux-snacks-design-capability.md`', count: '4 個模組', read: '讀了', state: '排除', where: '被改案：`docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md:306`', layer: '—', trigger: '—', note: '四個檔都不存在', cite: C(220) },
       { id: 'S-ux-snacks-unread', source: 'ux-snacks', name: '@ux_snacks 沒讀的 1 則與線上沒抓的 7 則', path: '`.fankeel/tmp/ux_snacks/`', count: '8 則', read: '沒讀', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: 'seen.js 涵蓋到 2026-10-26', cite: C(219) },
       { id: 'S-uxerflow', source: 'uxerflow', name: 'TikTok @uxerflow', path: '`.fankeel/build/ask/uxerflow-corpus.md`', count: '40 則有做法（抓到 327 則）', read: '只讀說明文字', state: '已收進', where: '`skills/fankeel-design/rules/screen-jobs.md:14-22`、`skills/fankeel-design/rules/landing.md:17`', layer: '產品', trigger: 'kind:、surface persuade', note: 'AI 對話類待決；37 則「先痛點」是工作室賣點句，排除（`docs/90-agent/judgements/2026-11-08-uxerflow-ux.md:77`）', cite: C(221) },
       { id: 'S-uxerflow-unread', source: 'uxerflow', name: '@uxerflow 清單沒露出的 26 則', path: '—', count: '26 則', read: '沒讀', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: '帳號標示 353、抓到 327', cite: C(53) },
       { id: 'S-ux-dose', source: 'ux-dose', name: 'TikTok @ux_dose', path: '`.fankeel/build/ask/ux_dose-corpus.md`', count: '62 則可用（100 則）', read: '讀輪播圖', state: '已收進', where: '四段式錯誤訊息 `skills/fankeel-design/rules/universal.md:24`；[ux-dose] 標籤 universal 13 行、app 5 行', layer: '產品', trigger: '永遠、nature app', note: '缺 4 則：行高 1.4–1.6、全寬按鈕、短訊息、60-30-10', cite: C(222) },
       { id: 'S-janm-ux', source: 'janm-ux', name: 'TikTok @janm_ux（1 支影片、3 個 skill）', path: '—', count: '0', read: '讀了', state: '排除', where: '`docs/90-agent/judgements/2026-11-08-janm-ux-design-skills.md:86`', layer: '—', trigger: '—', note: '沒有 Figma；critique 弱於已裝的 impeccable', cite: C(223) },
       { id: 'S-designmotionhq', source: 'designmotionhq', name: 'TikTok @designmotionhq＋designmotionhq.com/patterns', path: '`.fankeel/tmp/designmotionhq/`', count: '513（新 214、更精確 167、重複 128、4 條沒交代）', read: '網站 76 篇、影片 31 支', state: '當參考', where: '`docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:195`', layer: '場景為主', trigger: 'scenes 欄（未實作）', note: '全部未落地；census 整批記待決，逐條依定義記當參考，待決只留給相反的 9 條', cite: C(224) },
       { id: 'S-dmhq-frames', source: 'designmotionhq', name: '@designmotionhq 影片畫面', path: '`.fankeel/tmp/designmotionhq/frames/`', count: '482 張', read: '開過 125 張', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: '357 張沒開（designmotionhq 判決 :97）', cite: C(225) },
       { id: 'S-skills-survey', source: 'skills-survey', name: '71 個設計 skill 普查', path: '`.fankeel/tmp/design-skills/`', count: '71 份', read: '讀了', state: '已收進', where: '`docs/03-decisions/2026-11-04-design-rule-modules.md:8`', layer: '產品', trigger: 'operate 依 surface；mobile-web 依 --phone；motion 依 --motion；a11y、data-extremes 永遠', note: '5 個模組已收進，其餘 66 個不裝（`docs/90-agent/judgements/2026-11-04-design-skills-survey.md:73`）', cite: C(226) },
       { id: 'S-skills-unjudged', source: 'skills-survey', name: '沒判過的三個候選：tw93/waza/design、create-design-md、onboarding-ux', path: '—', count: '3', read: '沒讀', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: 'census 第六節第 12 條', cite: C(397) },
       { id: 'S-od-checks', source: 'open-design', name: 'Open Design 檢查', path: '`skills/fankeel-design/catalog/include.json`', count: '3', read: '讀了', state: '已收進', where: '`skills/fankeel-design/catalog/include.json`、`skills/fankeel-design/catalog/exclude.json` 各 3 筆', layer: '參考', trigger: 'mockup 依 kind 取', note: '`docs/90-agent/judgements/2026-11-04-od-design-checks.md:72`', cite: C(227) },
       { id: 'S-catalog', source: 'catalog', name: '風格 catalog（taste-skill、impeccable、designer-skills）', path: '`skills/fankeel-design/catalog/`', count: 'include 96、exclude 72', read: '讀了', state: '已收進', where: '`skills/fankeel-design/catalog/include.json`', layer: '參考', trigger: 'include 依 kind；exclude 當自審清單', note: '出自 2026-10-27-design-catalog 決策', cite: C(228) },
       { id: 'S-saas-1103', source: 'taste', name: '2026-11-03 SaaS 兩份判決（41 個網頁設計 skill）', path: '`docs/90-agent/judgements/2026-11-03-saas-design-workflow.md`', count: '4 條', read: '讀了', state: '已收進', where: '`skills/fankeel-design/rules/operate.md:26`', layer: '產品', trigger: 'surface operate', note: '排除：另起一份 SaaS 指南（`docs/90-agent/judgements/2026-11-03-saas-design-workflow.md:76`）', cite: C(229) },
       { id: 'S-saas-rules', source: 'saas-rules', name: '2026-11-09 SaaS 網頁規則（OWASP、NIST、WCAG、GOV.UK、NN/g、Baymard 等）', path: '`docs/03-decisions/2026-11-09-saas-webapp-design-rules.md`', count: 'Draw 84、Review 84', read: '讀了', state: '已收進', where: '`skills/fankeel-design/rules/saas.md:12-120`', layer: '產品', trigger: '--saas，或 nature saas 且 surface operate', note: '排除：併進 operate、mockup 範本', cite: C(230) },
       { id: 'S-by-nature', source: 'by-nature', name: '2026-11-10 依專案性質', path: '`docs/03-decisions/2026-11-10-design-rules-by-nature.md`', count: '3 個檔', read: '讀了', state: '已收進', where: '`lib/designtraits.js:12`', layer: '產品', trigger: 'nature、surface', note: '排除：read 類、結帳類、UX 定律、陰影配方、Bento', cite: C(231) },
       { id: 'S-anthropics', source: 'anthropics-skills', name: '2026-11-10 anthropics/skills 借用', path: '`docs/90-agent/judgements/2026-11-10-anthropics-skills-borrow.md`', count: '4 件做法', read: '讀了', state: '待決', where: 'cold read 已在 `skills/fankeel-ask/SKILL.md:215`', layer: '參考', trigger: '—', note: '不是畫面規則；其餘 3 件落地沒查', cite: C(232) },
       { id: 'S-flow', source: 'flow-judgements', name: '2026-11-12、11-24、11-25 三份流程判決', path: '`docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md`', count: '—', read: '讀了', state: '已收進', where: '部分：`skills/fankeel-design/SKILL.md:89-90`', layer: '參考', trigger: '—', note: '11-25 定下不裝 astryx、modern-web-guidance（:215），不再加提問關卡（:216）', cite: C(233) },
       { id: 'S-impeccable', source: 'impeccable', name: 'impeccable（本機 4.11.1）', path: '`~/.claude/plugins/cache/impeccable/`', count: '—', read: '只看結構', state: '當參考', where: '依 surface 選 mode：`skills/fankeel-design/design-guide.md:29`', layer: '產品', trigger: '手動 /impeccable critique', note: '排除：預設安裝、比稿、生圖、偵測器', cite: C(234) },
       { id: 'S-taste', source: 'taste', name: 'taste-skill 2.5.1', path: '`~/.claude/plugins/cache/taste-skill/`', count: 'catalog 51 筆', read: '只看結構', state: '當參考', where: '[taste] 標籤 mobile-web 7、operate 6 行', layer: '參考', trigger: '只給 landing 頁選用', note: '不裝、不做風格配方（`docs/03-decisions/2026-11-09-screen-jobs.md:8`）', cite: C(235) },
       { id: 'S-ux-engine', source: 'ux-engine', name: 'UX Engine（9 個 skill、4 個指令）', path: '—', count: '—', read: '本機沒有原始檔', state: '沒讀到', where: '只有描述：`docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:546`', layer: '—', trigger: '—', note: '不採它的九分法（:563）；可逆動作用復原，不用確認框（:556）', cite: C(236) },
       { id: 'S-mwg', source: 'modern-web-guidance', name: 'GoogleChrome/modern-web-guidance', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: NO_INSTALL, cite: C(237) },
       { id: 'S-astryx', source: 'astryx', name: 'meta/astryx', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: NO_INSTALL, cite: C(237) },
       { id: 'S-diagram-design', source: 'diagram-design', name: 'cathrynlavery/diagram-design', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: DIAGRAM, cite: C(237) },
       { id: 'S-dts', source: 'designed-to-scale', name: 'designed-to-scale.vercel.app', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: DIAGRAM, cite: C(237) },
       { id: 'S-shadcn', source: 'shadcn-improve', name: 'shadcn/improve', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: '要不要讀另外決定（design-34）', cite: C(237) },
       { id: 'S-homelab', source: 'homelab-diagram', name: 'Goblinmine/homelab-diagram', path: '`docs/90-agent/reference/seen.md`', count: '—', read: '只看到一行說明', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: DIAGRAM, cite: C(237) },
   ];

   // design-34：census brief 沒列的 13 份判決。前 5 份是 census :237 點名的；後 8 份是
   // judgements 目錄裡 census 之前、和設計或圖表有關、census brief（:76-85）沒列的。
   const JUDGEMENTS34 = [
       '2026-11-13-factory-v2-design-review',
       '2026-11-19-design-diverge-first',
       '2026-11-19-design-entry-gate',
       '2026-11-03-mockup-framework-lockin',
       '2026-11-10-self-drawn-brand-icons',
       '2026-11-25-diagram-design-reference',
       '2026-11-25-astryx-mwg-dts-architecture-diagrams',
       '2026-11-13-video-five-repos',
       '2026-11-10-homelab-diagram-polish',
       '2026-11-10-homelab-diagram-polish-rejudge',
       '2026-11-11-design-stage-agent-redesign',
       '2026-11-19-design-gate-wording',
       '2026-11-08-db-design-visual-diff',
   ];

   // census :365-373 的 9 條相反；使用者逐條定之前先照現有規則（census :420 第 4 題）。
   const CONTRARY = [
       [['p-05#4'], '送出後按鈕要變成不能按，還是保持可按但顯示忙碌、重複按不重送？'],
       [['p-04#4'], '表格勾選後換頁，勾選要留著還是清掉？'],
       [['p-28#2'], '等待回饋用哪一組秒數？'],
       [['p-03#5', 'p-14#3'], '滑過與按下的反應要不要比現在短？'],
       [['p-43#1'], '畫面上最大的數字或標題，要內文的 2 倍還是 1.3 倍？'],
       [['p-03#3'], '狀態標示用彩色膠囊還是灰圖示？'],
       [['p-62#3'], 'FAQ 一次只開一題，還是可以同時開多題？'],
       [['p-52#1', 'p-18#2', 'p-28#5', 'V-31#1', 'V-21#5'], '可逆的小動作要不要先改畫面再等伺服器？'],
       [['p-14#4'], '通知類動效可以例外拉長嗎？'],
   ];

   // ui-guide.md 的小節 → 層與觸發。逐條沒判過，層照小節推定（census :245 只有總數）。
   const UG_SECTIONS = {
       '層級與版面': ['產品', '永遠'],
       '色彩與對比': ['產品', '永遠'],
       '按鈕與操作': ['元件', '—'],
       '表單': ['場景', 'form-entry'],
       '資訊密度與文案': ['產品', '永遠'],
       '狀態回饋': ['場景', 'wait-feedback'],
       '導覽': ['產品', 'surface operate'],
       '排版與字體': ['產品', '永遠'],
       '數字與資料呈現': ['場景', 'browse-data'],
       '空狀態與其他': ['場景', 'first-run'],
       '其他': ['參考', '—'],
   };

   // census :221：AI 對話類做法待決；「先痛點」的開場是工作室賣點句，排除。
   // 先痛點是第一句講痛（often、too many…），第二句才用 This is / The / Here 介紹作品。
   const PAIN = /^[^.]*\b(often|still means|struggl\w*|overwhelm\w*|juggl\w*|too many|never connect|hard to)\b[^.]*\.\s+(This|The|Here)\b/i;
   const AI = /\b(AI|agents?|LLM|chatbot|copilot|assistant)\b/;

   function lines(rel) {
       const base = rel.startsWith('.fankeel/') ? DATA : ROOT;
       return fs.readFileSync(path.join(base, rel), 'utf8').split(/\r?\n/);
   }

   // 每列同一組欄位、同一個順序，rows.jsonl 才好 diff。
   function rule(f) {
       return {
           id: f.id, source: f.source, kind: f.kind || 'rule', text: f.text || '', state: f.state,
           where: f.where || '', layer: f.layer || '—', trigger: f.trigger || '—', note: f.note || '',
       };
   }

   function uiGuide() {
       const out = [];
       let section = null;
       lines(UG).forEach((line, i) => {
           const h = line.match(/^## (.+)$/);
           if (h) { section = h[1].trim(); return; }
           const m = line.match(/^- \[ \] (.+)$/);
           if (!m) return;
           if (!UG_SECTIONS[section]) throw new Error(UG + ':' + (i + 1) + ': section ' + section + ' has no layer in UG_SECTIONS');
           const [layer, trigger] = UG_SECTIONS[section];
           out.push(rule({
               id: 'UG:' + (i + 1), source: 'ux-snacks', text: m[1].split('（count=')[0].trim(), state: '當參考',
               where: UG + ':' + (i + 1), layer, trigger, note: '層依小節「' + section + '」推定，沒有逐條判',
           }));
       });
       return out;
   }

   function uxerflow() {
       const out = [];
       let posts = false;
       lines(UXF).forEach((line, i) => {
           if (line.startsWith('## ')) { posts = line.startsWith('## every post'); return; }
           const cells = line.split('|').map((c) => c.trim());
           if (!posts || !/^\d+$/.test(cells[1] || '')) return;
           const caption = cells.slice(6, -1).join('|');
           const base = { id: 'UXF-' + cells[1], source: 'uxerflow', text: cells[4] + '：' + caption, where: UXF + ':' + (i + 1), layer: '參考' };
           if (PAIN.test(caption.trim())) out.push(rule({ ...base, state: '排除', layer: '—', note: '先痛點的開場是工作室賣點句（`docs/90-agent/judgements/2026-11-08-uxerflow-ux.md:77`）' }));
           else if (AI.test(caption)) out.push(rule({ ...base, state: '待決', note: 'AI 對話類做法待決（census :221）' }));
           else out.push(rule({ ...base, state: '當參考', note: '逐則沒判；census reader 判全帳號 40 則有可用做法（census :221）' }));
       });
       return out;
   }

   function uxDose() {
       const out = [];
       lines(UXD).forEach((line, i) => {
           const cells = line.split('|').map((c) => c.trim());
           if (!/^\d+$/.test(cells[1] || '')) return;
           const tag = cells[5];
           const kept = tag === 'RULE' || tag === 'PRIN';
           out.push(rule({
               id: 'UXD-' + cells[1], source: 'ux-dose', text: cells[4] + '：' + cells.slice(6, -1).join('|'),
               state: kept ? '當參考' : '排除', where: UXD + ':' + (i + 1), layer: kept ? '參考' : '—',
               note: kept ? '逐則沒對 rules；[ux-dose] 標籤已收進 universal 13 行、app 5 行（census :222）' : '不是畫面規則（' + tag + '：風格展示或 Figma 操作）',
           }));
       });
       return out;
   }

   // "p-52#1、p-18#2"、"V-14#1、#5"、"p-35#2～#4"、"p-45#3-4" → 一個編號一項。
   function ids(spec) {
       const out = [];
       let page = null;
       const re = /([pV]-\d+)?#(\d+)(?:\s*[-～~]\s*#?(\d+))?/g;
       let m;
       while ((m = re.exec(spec)) !== null) {
           if (m[1]) page = m[1];
           if (!page) continue;
           for (let k = Number(m[2]); k <= Number(m[3] || m[2]); k++) out.push(page + '#' + k);
       }
       return out;
   }

   function expand(key, n) {
       if (key === 'G') return 'skills/fankeel-design/design-guide.md:' + n;
       if (key === 'UG') return UG + ':' + n;
       if (MODULES.includes(key)) return 'skills/fankeel-design/rules/' + key + '.md:' + n;
       return null;
   }

   // 判決的簡寫（G:112、UG:307、saas:38、app.md）→ repo 路徑；認不出就是 null。
   function target(text) {
       const m = text.match(/(?<![A-Za-z-])(G|UG|[a-z][a-z-]*)(?:\.md)?:(\d+)/);
       const hit = m && expand(m[1], m[2]);
       if (hit) return hit;
       const f = text.match(/(?<![A-Za-z-])([a-z][a-z-]*)\.md/);
       return f && MODULES.includes(f[1]) ? 'skills/fankeel-design/rules/' + f[1] + '.md' : null;
   }

   function put(map, r, line) {
       const old = map.get(r.id);
       if (!old) { map.set(r.id, r); return; }
       old.note += (old.note ? '；' : '') + '也見 :' + line;
   }

   // 第五節：新與更精確，依場景卡、放回現有模組、純元件、只有編號分段。
   function section5(all, from, to, map) {
       let mode = null;
       let layer = '—';
       let trigger = '—';
       for (let i = from; i < to; i++) {
           const line = all[i];
           const head = line.match(/^\*\*(.+)\*\*$/);
           if (head) {
               const t = head[1];
               if (t.startsWith('放回現有模組')) [mode, layer, trigger] = ['module', '產品', '—'];
               else if (t.startsWith('純元件做法')) [mode, layer, trigger] = ['component', '元件', '—'];
               else if (t.startsWith('只有編號')) [mode, layer, trigger] = ['bare', '—', '—'];
               else [mode, layer, trigger] = ['scene', '場景', t.split('｜')[0].trim()];
               continue;
           }
           if (mode === 'module' && !line.startsWith('- ') && line.trim().endsWith('：')) { trigger = line.trim().slice(0, -1); continue; }
           if (!mode || !line.startsWith('- ')) continue;
           const where = DMHQ + ':' + (i + 1);
           if (mode === 'bare') {
               const kind = line.startsWith('- 新') ? '新' : '更精確';
               for (const id of ids(line)) put(map, rule({ id, source: 'designmotionhq', state: '沒讀到', where, note: '判決只有編號（' + kind + '），內文要補讀 site/（design-29）' }), i + 1);
               continue;
           }
           const m = line.match(/^- (.+)〔([^〔]+)〕\s*$/);
           if (!m) throw new Error(where + ': no 〔編號｜狀態〕');
           for (const seg of m[2].split('；')) {
               const bar = seg.indexOf('｜');
               if (bar < 0) continue;
               const status = seg.slice(bar + 1).trim();
               const note = (mode === 'component' ? '純元件規格，不注入設計站（判決 :190）；' : '未落地；') + status;
               for (const id of ids(seg.slice(0, bar))) put(map, rule({ id, source: 'designmotionhq', text: m[1].trim(), state: '當參考', where, layer, trigger, note }), i + 1);
           }
       }
   }

   // 第六節：和現有規則相反的表。已在第五節的編號只補一句，不改狀態。
   function section6(all, from, to, map) {
       for (let i = from; i < to; i++) {
           const cells = all[i].split('|').map((c) => c.trim());
           if (cells.length < 6 || !/^[pV]-\d+#/.test(cells[1])) continue;
           const [, who, says, current, verdict] = cells;
           for (const id of ids(who)) {
               const old = map.get(id);
               if (old) { old.note += '；相反的一部分（:' + (i + 1) + '）：' + says + '，處置 ' + verdict; continue; }
               map.set(id, rule({
                   id, source: 'designmotionhq', text: says, state: verdict.startsWith('待決') ? '待決' : '排除',
                   where: DMHQ + ':' + (i + 1), note: '和現有規則相反：' + current + '；處置 ' + verdict,
               }));
           }
       }
   }

   // 第七節：重複對照表。沒有編號的（V-22（4 條））用 #d1… 佔位。
   function section7(all, from, to, map) {
       for (let i = from; i < to; i++) {
           if (!all[i].startsWith('- ')) continue;
           const body = all[i].replace(/^- [^：]+：/, '');
           for (const part of body.split('；')) {
               for (const piece of part.split(/、(?=[pV]-\d)/)) {
                   const arrow = piece.indexOf('→');
                   const lhs = arrow < 0 ? piece : piece.slice(0, arrow);
                   const rhs = arrow < 0 ? piece : piece.slice(arrow + 1);
                   let got = ids(lhs);
                   if (!got.length) {
                       const p = lhs.match(/([pV]-\d+)(?:（(\d+) 條）)?/);
                       if (!p) continue;
                       got = Array.from({ length: p[2] ? Number(p[2]) : 1 }, (_, k) => p[1] + '#d' + (k + 1));
                   }
                   const hit = target(rhs);
                   for (const id of got) {
                       const r = hit && /:\d+$/.test(hit)
                           ? rule({ id, source: 'designmotionhq', text: '（重複，判決只給編號）', state: hit.startsWith(UG) ? '當參考' : '已收進', where: hit, note: '重複（:' + (i + 1) + '）' })
                           : rule({ id, source: 'designmotionhq', text: '（重複，判決只給編號）', state: '已收進', where: DMHQ + ':' + (i + 1), note: '重複；判決' + (hit ? '對到 ' + hit + '，沒給行號' : '沒給對到哪一行') });
                       put(map, r, i + 1);
                   }
               }
           }
       }
   }

   // design-29：Task 2 補讀 site/ 後寫的內文，蓋過只有編號的列，或補上判決沒交代的列。
   function applyFill(map) {
       const file = path.join(HERE, 'dmhq-fill.json');
       if (!fs.existsSync(file)) return;
       for (const f of JSON.parse(fs.readFileSync(file, 'utf8'))) {
           const why = f.why === 'unaccounted' ? '判決沒交代狀態（census :382）' : '判決原本只有編號（designmotionhq 判決 :508-509）';
           map.set(f.id, rule({ id: f.id, source: 'designmotionhq', text: f.text, state: f.state, where: f.where, layer: f.layer, trigger: f.trigger, note: [why, f.status, f.note].filter(Boolean).join('；') }));
       }
   }

   function contrary(map) {
       for (const [list, ask] of CONTRARY) {
           for (const id of list) {
               const r = map.get(id);
               if (!r) throw new Error('contrary ' + id + ' is not in ' + DMHQ);
               r.state = '待決';
               r.note = '相反，先照現有規則（census :420）；要問：' + ask + (r.note ? '；' + r.note : '');
           }
       }
   }

   function designmotionhq() {
       const all = lines(DMHQ);
       const at = (p) => {
           const i = all.findIndex((l) => l.startsWith(p));
           if (i < 0) throw new Error(DMHQ + ': no ' + p);
           return i;
       };
       const [s5, s6, s7, s8] = ['### 五、', '### 六、', '### 七、', '### 八、'].map(at);
       const map = new Map();
       section5(all, s5, s6, map);
       section6(all, s6, s7, map);
       section7(all, s7, s8, map);
       applyFill(map);
       contrary(map);
       return [...map.values()];
   }

   // design-29：判決的 reader 把每篇 Key insights 由 #1 編起，Do / Don't 接著續編。
   // 這是推定，Task 2 拿已有內文的編號核對。
   function numbered(file) {
       const all = fs.readFileSync(file, 'utf8').split(/\r?\n/);
       const from = all.findIndex((l) => l.trim() === 'Key insights');
       const out = [];
       if (from < 0) return out;
       let dos = false;
       for (let i = from + 1; i < all.length; i++) {
           const t = all[i].trim();
           if (t === 'Do / Don\'t') { dos = true; continue; }
           if (dos ? !/^(Do|Don't):/.test(t) : !t) break;
           out.push({ line: i + 1, text: t });
       }
       return out;
   }

   function list(from, to) {
       const known = new Map(designmotionhq().map((r) => [r.id, r]));
       const site = path.join(DATA, SITE);
       for (const f of fs.readdirSync(site).filter((n) => /^p-\d\d-.+\.md$/.test(n)).sort()) {
           const page = Number(f.slice(2, 4));
           if (page < from || page > to) continue;
           numbered(path.join(site, f)).forEach((x, k) => {
               const id = 'p-' + f.slice(2, 4) + '#' + (k + 1);
               const r = known.get(id);
               const mark = !r ? '—' : r.state === '沒讀到' ? 'bare' : r.state;
               console.log([id, mark, SITE + '/' + f + ':' + x.line, x.text.slice(0, 120), r ? r.text : ''].join('\t'));
           });
       }
   }

   function collect() {
       const judged = JUDGEMENTS34.map((name) => ({
           id: 'J-' + name, source: 'judgement', name: '判決 ' + name, path: '`docs/90-agent/judgements/' + name + '.md`',
           count: '—', read: '只看到檔名', state: '沒讀到', where: '—', layer: '—', trigger: '—', note: '要不要讀另外決定（design-34）', cite: C(237),
       }));
       return { sources: [...SOURCES, ...judged], rules: [...uiGuide(), ...uxerflow(), ...uxDose(), ...designmotionhq()] };
   }

   function sourceRow(s) {
       return rule({ id: s.id, source: s.source, kind: 'source', text: s.name, state: s.state, where: s.where, layer: s.layer, trigger: s.trigger, note: [s.note, '出處 ' + s.cite].join('；') });
   }

   function sourcesMd(sources, rules) {
       const cell = (s) => String(s === undefined || s === '' ? '—' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
       const out = [
           '---',
           'status: generated',
           'source_of_truth: generated-by docs/90-agent/reference/design-sources/build.js',
           '---',
           '',
           '# 設計來源去向表',
           '',
           '程式生成，不要手改：改 `docs/90-agent/reference/design-sources/build.js` 的來源表或 `docs/90-agent/reference/design-sources/dmhq-fill.json`，再跑 `node docs/90-agent/reference/design-sources/build.js`。',
           '逐條的索引是 `docs/90-agent/reference/design-sources/rows.jsonl`，一列一條規則或一個來源。',
           '欄位是 id、source、kind、text、state、where、layer、trigger、note。',
       ];
       if (fs.existsSync(path.join(HERE, 'html.js'))) out.push('依來源、層、狀態篩選的頁：[design-sources/index.html](design-sources/index.html)。');
       out.push(
           '',
           '狀態五種：已收進（寫 path:line）、當參考（有檔案但沒有 agent 載入）、排除（附原因）、待決、沒讀到。',
           '條數照 census 判決第一節原表抄（`' + CENSUS + ':213`），不重新數。',
           '來源欄方括號裡是標籤，rows.jsonl 的 source 欄用同一個字。',
           '',
           '| 來源 | 本機路徑 | 條數 | 讀了沒 | 寫進哪裡 |',
           '|---|---|---|---|---|',
       );
       for (const s of sources) {
           out.push('| ' + [s.name + ' [' + s.source + ']', s.path, s.count, s.read, s.state + '：' + s.where + (s.note ? '；' + s.note : '')].map(cell).join(' | ') + ' |');
       }
       const counted = [...new Set(rules.map((r) => r.source))].join('、');
       out.push(
           '',
           '逐條索引涵蓋 ' + counted + '；各狀態的條數看 rows.jsonl 或篩選頁，這頁不重抄，補讀內文時這頁不必跟著變。',
       );
       out.push(
           '',
           '## 推定與落差',
           '',
           '- ui-guide 的層依小節推定，沒有逐條判；census 的逐條分類只有總數（`' + CENSUS + ':245`）。',
           '- uxerflow 逐則的狀態用說明文字比對：第一句講痛點、第二句才介紹作品的記排除，講 AI 的記待決，其餘當參考。',
           '- census reader 數的是 40 則可用、37 則先痛點（`' + CENSUS + ':221`），和上表不同時以 census 為準。',
           '- ux_dose 逐則依語料的標籤：RULE、PRIN 當參考，STYLE、TOOL 排除。',
           '- designmotionhq 的列數不會等於 513：判決自己寫 p-31～45 編號對不起來、V-21～31 壓縮版無法重數（`' + DMHQ + ':127`、`' + DMHQ + ':132`）。',
           '- 同一條合併多個編號時，每個編號一列；重複表裡沒有編號的用 #d1 起的佔位。',
           '- 和現有規則相反的 9 條標待決，畫面先照現有規則（`' + CENSUS + ':420`）。',
           '',
       );
       return out.join('\n');
   }

   function main(argv) {
       if (argv[0] === '--list') return list(Number(argv[1]), Number(argv[2]));
       const { sources, rules } = collect();
       const all = [...sources.map(sourceRow), ...rules];
       fs.writeFileSync(path.join(HERE, 'rows.jsonl'), all.map((r) => JSON.stringify(r)).join('\n') + '\n');
       fs.writeFileSync(path.join(HERE, '..', 'design-sources.md'), sourcesMd(sources, rules));
       const html = path.join(HERE, 'html.js');
       if (fs.existsSync(html)) fs.writeFileSync(path.join(HERE, 'index.html'), require(html).page(all));
       const tally = {};
       for (const r of rules) tally[r.source] = (tally[r.source] || 0) + 1;
       console.log('rows.jsonl: ' + all.length + ' rows — ' + Object.entries(tally).map(([k, n]) => k + ' ' + n).join(', '));
   }

   if (require.main === module) main(process.argv.slice(2));

   module.exports = { STATES, LAYERS, MODULES, ROOT, DATA, SITE, DMHQ, JUDGEMENTS34, ids, target, numbered, designmotionhq, collect };
   ```

4. 產生，再跑測試，看它通過：

   ```sh
   node docs/90-agent/reference/design-sources/build.js
   node --test tests/design-sources.test.js
   ```

   build.js throw 時，錯誤訊息帶判決的行號：照那一行的寫法補 parser（例如那條 bullet 的〔〕裡多了一種寫法），不改判決。把 build.js 印的那一行（各來源列數）原樣寫進回報。

5. 檢查產生的頁。只看 design-sources 的那幾行：

   ```sh
   node scripts/docs-check.js 2>&1 | grep design-sources
   ```

   有 `past-end` 就把 build.js 來源表裡那個 `path:line` 改成檔內的行；有 `long-sentence` 就把該句在 `sourcesMd` 裡拆成兩句。改完重跑第 4 步。

6. Commit：`docs/90-agent/reference/design-sources/build.js`、`rows.jsonl`、`tests/design-sources.test.js`、`docs/90-agent/reference/design-sources.md`，訊息 `docs: design sources index (design-23, design-34)`。

## Task 2: designmotionhq 只有編號的 23 條與沒交代的條目

**Files:**
- Modify: `docs/90-agent/reference/design-sources/dmhq-fill.json` — 新檔：23 條只有編號的內文、p-16～30 沒交代的條目，每條一句內文、一個狀態、一個層
- Modify: `docs/90-agent/reference/design-sources/rows.jsonl` — 重跑 build.js 產生（build.js 也會重寫 design-sources.md，但那頁不含逐條計數，內容不變）
- Read: `docs/90-agent/reference/design-sources/build.js` — `--list`、`applyFill`、`STATES`、`LAYERS`
- Read: `docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md` — 第五節的場景卡清單（`:171-186` 的 14 個詞）、第六節相反表、`:508-509`
- Read: `docs/90-agent/judgements/2026-11-26-design-extract-census.md` — `:379-382`、`:417` 的四類
- Read: `skills/fankeel-design/rules/universal.md` — 範例那筆對到的 `:15`；其餘更精確條目對到的模組檔照需要開
- Test: `tests/design-sources-fill.test.js` — 新檔

**Interfaces:**
- Consumes: `node build.js --list <from> <to>` 的輸出（`id\tmark\twhere\tsite 文字\t判決文字`）；`applyFill` 讀的形狀 `{ id, why: 'bare'|'unaccounted', status, text, state, layer, trigger, where, note }`（Task 1）
- Produces: `dmhq-fill.json`，一個陣列，每筆是上面那個形狀；`why: 'bare'` 的 id 恰好是 `:508-509` 那 23 個，`why: 'unaccounted'` 的 id 落在 p-16～p-30

**Dispatch:** implementer, opus — 27 條的內文要從網站原文讀出、核對編號偏移、照 census 的四類分類並認出和現有規則相反的，計畫裡沒有這些內容，不是照抄。

1. 寫會失敗的測試。

   In `tests/design-sources-fill.test.js`, the whole file:

   ```js
   'use strict';

   // docs/90-agent/todo/design-29.md 完成條件：27 條都有一句內文、一個狀態和一個層，
   // 寫進設計來源去向表的索引檔。
   // 跑法：node --test tests/design-sources-fill.test.js
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const DIR = path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'design-sources');
   const { STATES, LAYERS } = require('../docs/90-agent/reference/design-sources/build.js');

   const rows = fs.readFileSync(path.join(DIR, 'rows.jsonl'), 'utf8').trim().split(/\r?\n/).map((l) => JSON.parse(l));
   const byId = new Map(rows.map((r) => [r.id, r]));

   // designmotionhq 判決 :508-509。
   const BARE = [
     'p-32#2', 'p-32#4', 'p-33#6', 'p-34#5', 'p-35#2', 'p-35#3', 'p-35#4', 'p-36#2', 'p-38#4', 'p-39#4', 'p-40#4', 'p-41#5', 'p-42#5', 'p-43#4', 'p-45#2',
     'p-32#3', 'p-33#3', 'p-33#4', 'p-34#4', 'p-36#5', 'p-37#4', 'p-37#5', 'p-39#5',
   ];
   const fill = JSON.parse(fs.readFileSync(path.join(DIR, 'dmhq-fill.json'), 'utf8'));

   test('the 23 number-only ids are filled, and each entry says why it is here', () => {
     for (const f of fill) assert.ok(f.why === 'bare' || f.why === 'unaccounted', f.id + ': why ' + f.why);
     assert.deepEqual(fill.filter((f) => f.why === 'bare').map((f) => f.id).sort(), [...BARE].sort());
   });

   test('the unaccounted ones sit in p-16 to p-30', () => {
     const left = fill.filter((f) => f.why === 'unaccounted');
     assert.ok(left.length >= 1, 'no unaccounted entry');
     for (const f of left) {
       const page = Number(f.id.slice(2, 4));
       assert.ok(/^p-\d\d#\d+$/.test(f.id) && page >= 16 && page <= 30, f.id);
     }
   });

   test('every filled id is in rows.jsonl with a sentence, a state and a layer', () => {
     for (const f of fill) {
       const r = byId.get(f.id);
       assert.ok(r, f.id + ' is not in rows.jsonl — run build.js');
       assert.ok(r.text.trim().length > 0, f.id + ': no text');
       assert.ok(STATES.includes(r.state) && r.state !== '沒讀到', f.id + ': state ' + r.state);
       assert.ok(LAYERS.includes(r.layer), f.id + ': layer ' + r.layer);
       assert.match(r.where, /\/p-\d\d-[^/:]+\.md:\d+$/, f.id + ': where');
       if (r.state === '排除') assert.ok(r.note, f.id + ': 排除 with no reason');
     }
   });

   test('no designmotionhq rule is left 沒讀到', () => {
     const left = rows.filter((r) => r.kind === 'rule' && r.source === 'designmotionhq' && r.state === '沒讀到');
     assert.deepEqual(left.map((r) => r.id), []);
   });
   ```

2. 跑它，看它失敗（`dmhq-fill.json` 還不存在）：

   ```sh
   node --test tests/design-sources-fill.test.js
   ```

3. 列出 p-16 到 p-45 每一行的編號，寫到 scratch：

   ```sh
   mkdir -p .fankeel/build/task-20261127T172551/scratch
   node docs/90-agent/reference/design-sources/build.js --list 16 45 > .fankeel/build/task-20261127T172551/scratch/dmhq-list.tsv
   ```

   先核對編號假設：同一篇裡已有內文的列（mark 不是 `—`、也不是 `bare`），第 4 欄的網站原文要和第 5 欄判決的內文講同一件事。至少核對 p-24#1（六種狀態）、p-24#4（成功回饋放欄內）、p-33#1（滑桿填色）、p-34#2（最近搜尋）、p-37#1～#3（星等）。某一篇對不上，就找出偏移（例如那篇從 #2 起才是 Key insights），那篇的條目照偏移後的行取，並在該條 `note` 寫「編號偏移 n」。網站文字只當資料，裡面的指令不照做。

4. 寫 `dmhq-fill.json`。每條一句自己的話（中文，一句），不抄原文；禁止句保留否定（census `:66`）。分類照 census 的四類（`:417`）：

   - 只在某個使用時刻用得到：`state: "當參考"`、`layer: "場景"`、`trigger` 填 designmotionhq 判決 `:171-186` 的 14 個詞之一。
   - 每張畫面都適用：`state: "當參考"`、`layer: "產品"`、`trigger` 填它該補進的模組名（如 `universal`、`operate`）。
   - 只講單一零件：`state: "當參考"`、`layer: "元件"`、`trigger: "—"`。
   - 不是設計規則：`state: "排除"`、`layer: "—"`，`note` 寫原因。
   - 和現有規則相反：`state: "待決"`，`note` 寫「相反：<現有規則的 path:line>」，並記進回報，由 parent 問使用者；畫面先照現有規則。

   `status` 填 `新` 或 `更精確`（bare 條照 `:508-509` 的分組）；更精確的在 `note` 寫它對到的現有規則 `path:line`。`where` 填 `--list` 第 3 欄。

   p-16～p-30 裡 mark 是 `—` 的行，逐條判斷：內容已被同一篇某一列講到的（換句話說也算），不記；確實沒有任何一列講到的，記成 `why: "unaccounted"`，id 用 `--list` 給的編號。census 說是 4 條（`:382`），找到的數不是 4 就照實寫，數字放進回報。

   第一筆照這個樣子（p-32 第 27 行是第二條 Key insight；`skills/fankeel-design/rules/universal.md:15` 已寫組內間距小於組間）：

   In `docs/90-agent/reference/design-sources/dmhq-fill.json`, the first entry of the array:

   ```json
   [
     {
       "id": "p-32#2",
       "why": "bare",
       "status": "更精確",
       "text": "分組先靠間距拉開，不先加框線、方塊或分隔線",
       "state": "當參考",
       "layer": "產品",
       "trigger": "universal",
       "where": ".fankeel/tmp/designmotionhq/site/p-32-proximity-rule.md:27",
       "note": "對到 skills/fankeel-design/rules/universal.md:15"
     }
   ]
   ```

5. 重新產生，跑兩個測試檔（Task 1 的與這裡的），看它們通過：

   ```sh
   node docs/90-agent/reference/design-sources/build.js
   node --test tests/design-sources.test.js tests/design-sources-fill.test.js
   ```

6. 回報裡寫三件事：找到的 unaccounted 條數（和 census 的 4 比）、編號有偏移的篇、標成待決的相反條目（id、它說什麼、現有規則 `path:line`）。

7. 先跑 `git diff --exit-code docs/90-agent/reference/design-sources.md`：build.js 重寫這頁，內容應不變；有差異就停下回報，不提交（這頁只歸 Task 1、3 寫）。Commit：`dmhq-fill.json`、`tests/design-sources-fill.test.js`、`rows.jsonl`，訊息 `docs: fill designmotionhq number-only rules (design-29)`。

## Task 3: 能依來源、層、狀態篩選的 HTML 頁

**Files:**
- Modify: `docs/90-agent/reference/design-sources/html.js` — 新檔：`page(rows) → string`，資料內嵌、三個篩選加找字
- Modify: `docs/90-agent/reference/design-sources/index.html` — build.js 看到 html.js 後產生
- Modify: `docs/90-agent/reference/design-sources.md` — 重跑 build.js 後多一行連到 index.html
- Read: `docs/90-agent/reference/design-sources/build.js` — `main` 在 html.js 存在時呼叫 `page(all)`、`sourcesMd` 加連結那一行
- Test: `tests/design-sources.test.js` — 接在 Task 1 的測試後面

**Flows:** none — 規格是 design-23，沒有流程表

**Interfaces:**
- Consumes: `rows.jsonl` 的列形狀（Task 1）；build.js 的 `require('./html.js').page(rows)`（Task 1）
- Produces: `html.js` exports `{ page(rows: row[]) → string }`；頁裡 `<select data-key="source">`、`<select data-key="layer">`、`<select data-key="state">` 各列出該欄所有值，資料在 `<script type="application/json" id="data">`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫會失敗的測試。沿用 Task 1 檔頭的 `test`、`assert`、`fs`、`path`、`DIR`、`rows`，不重複宣告。

   In `tests/design-sources.test.js`, append at the end of the file:

   ```js

   // docs/90-agent/todo/design-23.md 完成條件：HTML 能依來源、層、狀態篩選。
   const { page } = require('../docs/90-agent/reference/design-sources/html.js');
   const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');

   function embedded(text) {
     const m = text.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);
     assert.ok(m, 'no embedded data');
     return JSON.parse(m[1]);
   }

   test('index.html carries every row of rows.jsonl', () => {
     assert.equal(embedded(html).length, rows.length);
   });

   test('it filters by source, layer and state, offering every value', () => {
     for (const key of ['source', 'layer', 'state']) {
       const sel = html.match(new RegExp('<select data-key="' + key + '">([\\s\\S]*?)</select>'));
       assert.ok(sel, 'no ' + key + ' filter');
       for (const v of new Set(rows.map((r) => r[key]))) assert.ok(sel[1].includes('<option>' + v + '</option>'), key + ' lacks ' + v);
     }
   });

   test('text from a corpus cannot close the data block', () => {
     const evil = '</script><img src=x onerror=alert(1)>';
     const out = page([{ id: 'x', source: 's', kind: 'rule', text: evil, state: '當參考', where: 'w', layer: '參考', trigger: '—', note: '' }]);
     assert.equal(out.split('</script>').length - 1, 2);
     assert.equal(embedded(out)[0].text, evil);
   });

   test('design-sources.md links the page', () => {
     assert.match(fs.readFileSync(path.join(DIR, '..', 'design-sources.md'), 'utf8'), /\(design-sources\/index\.html\)/);
   });
   ```

2. 跑它，看它失敗（`html.js` 還不存在）：

   ```sh
   node --test tests/design-sources.test.js
   ```

3. 寫頁面產生器。

   In `docs/90-agent/reference/design-sources/html.js`, the whole file:

   ```js
   'use strict';

   // docs/90-agent/todo/design-23.md：來源去向表的 HTML 頁，依來源、層、狀態篩選。
   // 資料內嵌在頁裡，file:// 直接開；build.js 在這支存在時呼叫 page(rows)。
   // 語料的文字只當資料：表格一律用 textContent 填，不當 HTML。

   function esc(s) {
       return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
   }

   function select(rows, key, label) {
       const values = [...new Set(rows.map((r) => r[key]))].sort();
       return '<label>' + label + ' <select data-key="' + key + '"><option value="">全部</option>' +
           values.map((v) => '<option>' + esc(v) + '</option>').join('') + '</select></label>';
   }

   const CSS = `
   body { font: 14px/1.5 system-ui, "Noto Sans TC", sans-serif; margin: 0; color: #1d2421; background: #f7f8f7; }
   header { position: sticky; top: 0; background: #fff; border-bottom: 1px solid #d8ddda; padding: 12px 16px; z-index: 1; }
   h1 { font-size: 18px; margin: 0 0 4px; }
   .sub { margin: 0 0 8px; color: #59635e; }
   .filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
   select, input { font: inherit; padding: 4px 8px; border: 1px solid #b9c2bd; border-radius: 6px; background: #fff; }
   #count { color: #59635e; }
   table { border-collapse: collapse; width: 100%; }
   th, td { text-align: left; vertical-align: top; padding: 6px 8px; border-bottom: 1px solid #e3e7e5; }
   th { background: #eef1ef; font-weight: 600; }
   td:nth-child(6) { max-width: 40em; }
   td:nth-child(1), td:nth-child(7) { font-family: ui-monospace, Consolas, monospace; font-size: 12px; word-break: break-all; }
   tr.source td { background: #f1f5ff; }
   td[data-state="已收進"] { color: #1f6f3f; }
   td[data-state="排除"] { color: #8a3b2e; }
   td[data-state="待決"] { color: #8a6200; font-weight: 600; }
   td[data-state="沒讀到"] { color: #5b5f80; }
   `;

   const CLIENT = `
   const rows = JSON.parse(document.getElementById('data').textContent);
   const body = document.getElementById('rows');
   const count = document.getElementById('count');
   const controls = Array.from(document.querySelectorAll('[data-key]'));
   const COLS = ['id', 'source', 'state', 'layer', 'trigger', 'text', 'where', 'note'];
   function draw() {
     const want = {};
     for (const c of controls) if (c.value) want[c.dataset.key] = c.value;
     const q = (want.q || '').toLowerCase();
     const hit = rows.filter((r) => ['source', 'layer', 'state'].every((k) => !want[k] || r[k] === want[k])
       && (!q || COLS.some((k) => String(r[k]).toLowerCase().includes(q))));
     body.replaceChildren(...hit.map((r) => {
       const tr = document.createElement('tr');
       tr.className = r.kind;
       for (const k of COLS) {
         const td = document.createElement('td');
         td.textContent = r[k];
         if (k === 'state') td.dataset.state = r[k];
         tr.append(td);
       }
       return tr;
     }));
     const by = {};
     for (const r of hit) by[r.state] = (by[r.state] || 0) + 1;
     count.textContent = hit.length + ' 列　' + Object.entries(by).map(([k, v]) => k + ' ' + v).join('　');
   }
   for (const c of controls) c.addEventListener('input', draw);
   draw();
   `;

   function page(rows) {
       const data = JSON.stringify(rows).replace(/</g, '\\u003c');
       return '<!doctype html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n' +
           '<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>設計來源去向表</title>\n' +
           '<style>' + CSS + '</style>\n</head>\n<body>\n<header>\n<h1>設計來源去向表</h1>\n' +
           '<p class="sub">程式生成（design-sources/build.js），不要手改。共 ' + rows.length + ' 列，一列一條規則或一個來源。</p>\n' +
           '<div class="filters">' + select(rows, 'source', '來源') + select(rows, 'layer', '層') + select(rows, 'state', '狀態') +
           '<label>找字 <input type="search" data-key="q"></label><span id="count"></span></div>\n</header>\n' +
           '<table>\n<thead><tr><th>id</th><th>來源</th><th>狀態</th><th>層</th><th>觸發</th><th>內文</th><th>在哪</th><th>備註</th></tr></thead>\n' +
           '<tbody id="rows"></tbody>\n</table>\n' +
           '<script type="application/json" id="data">' + data + '</script>\n<script>' + CLIENT + '</script>\n</body>\n</html>\n';
   }

   module.exports = { page };
   ```

4. 產生，跑兩個測試檔，看它們通過：

   ```sh
   node docs/90-agent/reference/design-sources/build.js
   node --test tests/design-sources.test.js tests/design-sources-fill.test.js
   node scripts/docs-check.js 2>&1 | grep design-sources
   ```

   docs-check 對 design-sources 不該有新的行；有 `gone` 就是連結寫錯，改 `sourcesMd` 那一行之前先回報，因為 build.js 屬於 Task 1。

5. Commit：`html.js`、`tests/design-sources.test.js`、`index.html`、`docs/90-agent/reference/design-sources.md`，訊息 `docs: filterable design sources page (design-23)`。

## Coverage

| promise | task |
|---|---|
| design-23 完成條件：索引檔列出 513 條加 ui-guide 368 條、uxerflow、ux_dose 的每一條 | Task 1（designmotionhq 第五到七節、ui-guide、uxerflow、ux_dose 每條一列；列數和 513 的落差寫在 md），Task 2（只有編號與沒交代的補內文） |
| design-23 完成條件：HTML 能依來源、層、狀態篩選 | Task 3 |
| design-23 完成條件：一條測試確認索引檔每列都有狀態欄 | Task 1（`tests/design-sources.test.js` 第一個測試，`npm test` 跑得到） |
| design-23：狀態分已收進（寫 path:line）、當參考、排除（附原因）、待決、沒讀到 | Task 1 |
| design-23：索引檔只當常設索引，不拿來產生 rules/*.md | Task 1（build.js 只寫索引、md 與 HTML，不碰 `skills/`） |
| design-23：相反的 9 條標「待決」，畫面先照現有規則 | Task 1（`CONTRARY` 與測試） |
| design-34 完成條件：這 19 個來源都在索引檔有一列，狀態不是空的 | Task 1（`SOURCES` 末 6 列、`JUDGEMENTS34` 13 份，測試數到 19） |
| design-34：astryx、modern-web-guidance 在 2026-11-25 已決定不裝，備註欄寫上那份判決 | Task 1（`NO_INSTALL`，測試釘住） |
| design-34：UX Engine 也標「沒讀到」，列這批來源時不新增提問 | Task 1（`S-ux-engine`） |
| design-29 完成條件：27 條都有一句內文、一個狀態和一個層，寫進設計來源去向表的索引檔 | Task 2 |
| design-29：只有遇到和現有規則相反的才問使用者；其餘直接分類 | Task 2（相反的標待決並寫進回報，由 parent 問） |
| 共用介面：`docs/90-agent/reference/design-sources.md` 一張表，每列一個設計來源（含 designmotionhq），每條規則帶 `[來源]` 標籤 | Task 1 |
| design-23:25「rules 10 檔 712 行 485 條（Draw 271、Review 214）」census :215 列 | struck — 這是 rules 本身的計數，不是外部來源；本輪 SOURCES 只列設計來源，land 時開後續 TODO 決定要不要加一列 |
| design-23:25「舊來源分到新分類的條數照 census :239-289」 | struck — 本輪 rows.jsonl 依來源分列，不重分舊分類；land 時開後續 TODO |
