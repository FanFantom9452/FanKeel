---
status: design-intent
last_verified: 2026-11-13
---

# TODO 全表盤點 G 組：ERD 相鄰表與 spy Implementation Plan

**Goal:** gate 頁 ERD 的「只看改到的表」開關畫出改到的表加上與它們外鍵相連的表，摺疊鈕對讀屏器說清楚打開會做什麼，並替 `lib/erd.js` 與 `lib/gatereport.js` 各補一個不會假綠的 socket spy 測試。
**Architecture:** `lib/erd.js` 匯出既有的 `foreignKeys`；`lib/gatereport.js` 的 `erdOf` 用它算出每個 schema 的「改到的表 ∪ 一條外鍵相鄰的表」，第二張圖改畫這組表，快取鍵 `ERD_LAYOUT` 換新值讓舊檔重排。`assets/station/gate-tab.js` 的 `se-only` 摺疊的 summary 加 `aria-describedby` 指向一段 `hidden` 說明，英文字串進 `assets/station/i18n.js`。兩個 spy 測試照 `tests/schema-redline.test.js:190` 的寫法，先對自己開一條連線證明 spy 接得到，再在 spy 底下載入並執行模組。
**Tech Stack:** Node >=22.13（`package.json:8`），`node:test` 與 `node:assert/strict`，無任何 npm 依賴；`assets/station/*.js` 是瀏覽器端 ES5 寫法（`var`、`function`）。
**Spec:** [../records/task-20261112T194201/survey.md](../records/task-20261112T194201/survey.md)

索引：[2026-11-13-patrol-index.md](2026-11-13-patrol-index.md)，本組是 G 列。範圍是 survey 的 Ready verify-9 與 Needs a decision audit-12。

## Global Constraints

- 每個 `.js` 檔第一行 `'use strict';`，縮排 4 空格，單引號（`lib/erd.js:1`、`tests/erd.test.js:1`）。
- Node 下限 `>=22.13`（`package.json:8`）；不加任何依賴，`package.json` 沒有 `dependencies`。
- 測試命令：`node --test tests/<file>.test.js`；整套是 `npm test`，等同 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（`package.json:11`）。實作者只跑自己的測試檔，不跑整套。
- 暫存目錄一律用 `tests/tmp.js`：`tmp('<prefix>')` 回傳新目錄（`tests/gate-redline.test.js:61`），不用系統 temp。
- commit 訊息符合 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（`.fankeel/profile.json:24`）。
- `assets/station/` 的程式在瀏覽器跑：只用 `var`、`function`、字串串接，不用箭頭函式與樣板字串（照 `assets/station/gate-tab.js:300-330`）。
- 每個 `loc('<key>', '<中文>')` 的鍵都要在 `assets/station/i18n.js` 有英文，格式 `'<key>': '<英文字串>',` 一行一條（索引 `## 共用介面`）；英文輸出不得含 CJK（`tests/gate-redline.test.js:309` 的 `CJK = /[㐀-鿿]/`）。G 寫完 `i18n.js` 後 B 組才加自己的鍵。
- `foreignKeys` 的匯出形狀照索引 `## 共用介面`：`foreignKeys(list: Array<{table: string, columns: object}>) → Array<{from: string, fromCol: string, to: string, toCol: 'id'}>`，由 `module.exports = { schemasOf, renderErd, foreignKeys }` 匯出；D 組依賴這個形狀。
- gate 頁 svg 原樣插進頁面，表名欄名的跳脫已由 `lib/erd.js` 負責（`tests/erd.test.js:73`），本組不改這部分。
- TODO 條目用 `node scripts/todo.js done <id> --sha <sha> [--record <text>]` 關（`scripts/todo.js:21`），只動該條的 `docs/90-agent/todo/<id>.md`；這個 repo 沒有 `TODO.md`（`CONTRIBUTING.md:27`，索引同段）。
- dispatch.floor 是 sonnet。

## Risks

- `tests/gate-redline.test.js` 以舊形狀寫死兩處：第 30 行的 erd 替身只有 `schemasOf`、`renderErd`，Task 1 讓 `erdOf` 呼叫 `erd.foreignKeys` 後會丟 `TypeError: erd.foreignKeys is not a function`；第 278 行的正規式寫死 `<summary>只看改到的表<\/summary>`，Task 2 加屬性與說明後會紅 — Task 1、Task 2 — 各在造成它的 task 裡一併改（Task 1 加替身成員，Task 2 換正規式），兩個 task 的通過步驟都跑 `node --test tests/gate-redline.test.js`。替身照 `TABLES` 回答固定的一條外鍵 `reminders.user_id → users`；第 144 行那個測試多出的 `audit_log` 沒有外鍵，第二張圖仍是兩張表，斷言不用改。
- 用 `role="switch"` 加 `aria-checked` 是更直接的讀屏標示，但 `keepOpen`（`assets/station/focus-page.js:302`）在 5 秒重繪時只改 `<details>` 的 ` open`，不會同步 `aria-checked`，重繪後讀屏器聽到的狀態會錯；而且狀態同步要改 `assets/station/station.js`，不在 owns — Task 2 — 所以保留原生 details 的展開/收起狀態，用 `aria-describedby` 說明「展開時換成改到的表與相鄰表」。Task 2 先確認 `keepOpen` 的正規式 `(<details class="[^"]*" data-gv="([a-z0-9-]+)")( open)?` 仍吃得到新標記（屬性加在 summary，不在 details）。
- verify-9 的完成條件含「亮色主題與 412 寬的 render 截圖各一張通過」，這兩張屬於 D 組 audit-6 的 render.json 格 — Task 2 — Task 2 關 verify-9 時用 `--record` 寫明截圖併入 audit-6，由 D 組的 render reviewer 拍、拿到 ship 才結 audit-6。
- spy 的自我檢查連線若真的連上某個服務，測試可能卡住 — Task 3 — 連 `127.0.0.1:9` 後同一個 tick 立刻 `destroy()`，並掛上 `error` 監聽，不等任何回應。

## Task 1: 匯出 foreignKeys，「只看改到的表」帶進外鍵相鄰的表

**Files:**
- Modify: `lib/erd.js` — 第 92 行的 `module.exports` 加上 `foreignKeys`
- Modify: `lib/gatereport.js` — `ERD_LAYOUT` 換成 `'near-1'`；新增 `nearOf`；`erdOf` 裡的 `lit`／`alone` 換成以 `nearOf` 算出的表組畫第二張圖
- Read: `tests/fixtures/erd/shop.json` — 四張 public 表與一張 billing 表的快照
- Modify: `tests/gate-redline.test.js:30-38` — erd 替身加 `foreignKeys` 成員；新測試的 `seeded()` 寫法（git repo、profile、verify.md）也照這個檔
- Read: `lib/profile.js` — `profile.projectFile(root)` 寫 `schema.snapshot`
- Read: `tests/tmp.js` — 暫存目錄
- Read: `lib/schema-redline.js` — 測試以 `require.resolve` 換成替身
- Test: `tests/erd-neighbours.test.js`

**Interfaces:**
- Consumes: none
- Produces: `require('../lib/erd.js').foreignKeys(list: Array<{table: string, columns: object}>) → Array<{from: string, fromCol: string, to: string, toCol: 'id'}>`；`lib/gatereport.js` 內部 `nearOf(tables: object, highlight: string[], schema: string) → { keys: string[], all: number }`（不匯出）；`parts.erd.schemas[i].only` 仍是 `string | null`，內容改為改到的表加上外鍵相鄰表的 svg

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 建立 `tests/erd-neighbours.test.js`：

   In `tests/erd-neighbours.test.js`, the whole file:

   ```js
   'use strict';
   // verify-9（docs/90-agent/todo/verify-9.md）：lib/erd.js 匯出 foreignKeys，gate 頁 ERD 的「只看改到的表」
   // 那張圖畫改到的表加上與它們外鍵相連的表。lib/schema-redline.js 以 require.cache 換成固定回答，
   // lib/erd.js 用真的，所以這裡測的是兩個模組接起來的結果。
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');
   const profile = require('../lib/profile.js');

   const SHOP = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'erd', 'shop.json'), 'utf8'));
   const RED_FILE = require.resolve('../lib/schema-redline.js');
   let REDLINE = null;
   require.cache[RED_FILE] = { id: RED_FILE, filename: RED_FILE, loaded: true, exports: { redline: () => REDLINE }, children: [], paths: [] };
   const erd = require('../lib/erd.js');
   const { read, erdSettled } = require('../lib/gatereport.js');

   const STARTED = '2026-09-11T10:00:00.000Z';
   const TASK = '.fankeel/build/task-20260911T100000';
   const DATA = { stage: 'verify', started: STARTED, moves: [['verify', 1]] };
   const nodes = (svg) => [...String(svg).matchAll(/data-id="([^"]+)" data-type="node"/g)].map((m) => m[1]).sort();
   const col = (type, nullable) => ({ type, nullable, default: null });
   // schema-redline 的回答：`changed` 每張表改一欄，表全來自 SHOP
   const redOf = (changed) => ({
       path: 'db/schema.jsonl', base: '', stale: false, staleWhy: null, tables: SHOP, added: [], removed: [],
       changed: changed.map((key) => {
           const [schema, table] = key.split('.');
           return { kind: 'column', schema, table, column: 'id', from: col('integer', false), to: col('bigint', false) };
       }),
   });

   // 一個 git repo：任務開始前一小時有一個 commit，profile 設了 schema.snapshot，handoff 目錄有 verify.md
   function seeded() {
       const r = tmp('fankeel-erd-neighbours-');
       const env = Object.assign({}, process.env, {
           GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid',
           GIT_AUTHOR_DATE: '2026-09-11T09:00:00Z', GIT_COMMITTER_DATE: '2026-09-11T09:00:00Z',
       });
       const git = (...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd: r, env, windowsHide: true, encoding: 'utf8' }).trim();
       git('init', '-q');
       fs.writeFileSync(path.join(r, 'a.txt'), 'a\n');
       git('add', 'a.txt');
       git('commit', '-q', '-m', 'base');
       fs.mkdirSync(path.dirname(profile.projectFile(r)), { recursive: true });
       fs.writeFileSync(profile.projectFile(r), JSON.stringify({ 'schema.snapshot': 'db/schema.jsonl' }) + '\n');
       const dir = path.join(r, TASK);
       fs.mkdirSync(dir, { recursive: true });
       fs.writeFileSync(path.join(dir, 'verify.md'), '- the neighbours draw — held\nthen AskUserQuestion\n');
       return r;
   }
   async function erdFor(changed) {
       REDLINE = redOf(changed);
       const r = seeded();
       assert.equal(read(r, DATA).parts.erd.pending, true);
       await erdSettled();
       const got = read(r, DATA).parts.erd;
       return Object.fromEntries(got.schemas.map((s) => [s.schema, s]));
   }

   test('lib/erd.js exports foreignKeys in the shape the plan index names', () => {
       assert.equal(typeof erd.foreignKeys, 'function');
       const pub = Object.values(SHOP).filter((t) => t.schema === 'public');
       assert.deepEqual(erd.foreignKeys(pub), [
           { from: 'orders', fromCol: 'user_id', to: 'users', toCol: 'id' },
           { from: 'order_items', fromCol: 'order_id', to: 'orders', toCol: 'id' },
           { from: 'order_items', fromCol: 'product_id', to: 'products', toCol: 'id' },
       ]);
       assert.deepEqual(erd.foreignKeys(Object.values(SHOP).filter((t) => t.schema === 'billing')), [], 'a key into another schema is no edge');
   });

   test('the changed-only layout carries the changed table and every table one foreign key away, either direction', async () => {
       const s = await erdFor(['public.orders']);
       assert.equal(s.public.tables, 4);
       assert.deepEqual(nodes(s.public.svg), ['order_items', 'orders', 'products', 'users']);
       // orders.user_id 指向 users，order_items.order_id 指向 orders；products 只連到 order_items，不算
       assert.deepEqual(nodes(s.public.only), ['order_items', 'orders', 'users']);
       assert.match(s.public.only, /data-id="orders" data-type="node"><rect class="cr-shape cr-table"[^>]*stroke-width="2"/, 'the changed table keeps its highlight');
       assert.doesNotMatch(s.public.only, /data-id="users" data-type="node"><rect class="cr-shape cr-table"[^>]*stroke-width="2"/, 'a neighbour is not highlighted');
       assert.ok(s.public.only.includes('data-id="fk:orders.user_id"') && s.public.only.includes('data-id="fk:order_items.order_id"'));
       assert.equal(s.billing.only, null, 'a schema with nothing changed has no second layout');
   });

   test('a table changed at the far end of a key brings in the table that points to it', async () => {
       const s = await erdFor(['public.products']);
       assert.deepEqual(nodes(s.public.only), ['order_items', 'products']);
   });

   test('when the changed tables and their neighbours are the whole schema there is no second layout', async () => {
       const s = await erdFor(['public.orders', 'public.products']);
       assert.equal(s.public.changed, 2);
       assert.equal(s.public.only, null);
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/erd-neighbours.test.js
   ```

   預期：第一個測試 `typeof erd.foreignKeys` 是 `undefined`；第二個 `nodes(s.public.only)` 只有 `['orders']`。

3. Write the minimal implementation, `lib/erd.js`. In `lib/erd.js`, replace line 92 `module.exports = { schemasOf, renderErd };` with:

   ```js
   module.exports = { schemasOf, renderErd, foreignKeys };
   ```

4. Write the minimal implementation, `lib/gatereport.js`. In `lib/gatereport.js`, replace lines 397-399 (the `// Part of the cache key` comment, `const ERD_LAYOUT = 'only-1';` and `const inflight = new Map();`) with:

   ```js
   // Part of the cache key: bump it when the file's shape changes, so a file from before is laid out again.
   // near-1: the changed-only layout carries the tables one foreign key away as well (verify-9).
   const ERD_LAYOUT = 'near-1';
   const inflight = new Map();
   // A schema's changed tables and every table one inferred foreign key away from one of them, in
   // either direction — lib/erd.js `foreignKeys` reads the keys off `<x>_id` columns — as keys of
   // `tables`, beside how many tables the schema has.
   function nearOf(tables, highlight, schema) {
       const own = Object.entries(tables).filter(([, t]) => t && t.schema === schema && typeof t.table === 'string' && t.table !== '');
       const mine = new Set(own.map(([k]) => k));
       const lit = new Set(highlight.filter((k) => mine.has(k)).map((k) => tables[k].table));
       const near = new Set(lit);
       for (const f of erd.foreignKeys(own.map(([, t]) => t))) {
           if (lit.has(f.from)) near.add(f.to);
           if (lit.has(f.to)) near.add(f.from);
       }
       return { keys: own.filter(([, t]) => near.has(t.table)).map(([k]) => k), all: own.length };
   }
   ```

   In `lib/gatereport.js`, inside `erdOf`, replace the block from `// The mockup's "only changed tables" toggle` through `alone(schema) ? erd.renderErd(lit, { schema, highlight }) : null])))` (lines 411-419 before step 4's insertion) with:

   ```js
           // The mockup's "only changed tables" toggle: a second layout of a schema's changed tables and
           // their foreign-key neighbours, for a schema where those are some of its tables but not all.
           const only = (schema) => {
               const { keys, all } = nearOf(tables, highlight, schema);
               return keys.length > 0 && keys.length < all
                   ? erd.renderErd(Object.fromEntries(keys.map((k) => [k, tables[k]])), { schema, highlight }) : null;
           };
           const job = Promise.all(names.map((schema) => Promise.all([erd.renderErd(tables, { schema, highlight }), only(schema)])))
   ```

   其後的 `.then((got) => {` 起原樣不動：`got` 仍是 `[full, only]` 一對。

   In `tests/gate-redline.test.js`, inside `stub('erd.js', {`, after line 31 `schemasOf: (tables) => [...new Set(Object.values(tables).map((t) => t.schema))].sort(),`, add:

   ```js
       // lib/erd.js foreignKeys reads keys off `<x>_id` columns; for TABLES the one key is reminders.user_id -> users.
       foreignKeys: (list) => (list.some((t) => t.table === 'reminders') && list.some((t) => t.table === 'users')
           ? [{ from: 'reminders', fromCol: 'user_id', to: 'users', toCol: 'id' }] : []),
   ```

5. Run it and watch it pass.

   ```
   node --test tests/erd-neighbours.test.js
   node --test tests/erd.test.js
   node --test tests/gate-redline.test.js
   ```

   三個檔都綠；`tests/gate-redline.test.js` 若紅在 `foreignKeys` 以外的地方，停下回報，不要改斷言。

6. Commit.

   ```
   git add lib/erd.js lib/gatereport.js tests/erd-neighbours.test.js tests/gate-redline.test.js
   git commit -m "feat(erd): changed-only layout carries foreign-key neighbours"
   ```

## Task 2: 摺疊鈕對讀屏器說明打開會做什麼，關掉 verify-9

**Files:**
- Modify: `assets/station/gate-tab.js:318-330` — `se-only` 的 summary 加 `aria-describedby` 與一段 `hidden` 說明
- Modify: `assets/station/i18n.js:536` — `det.seOnly` 之後加 `det.seOnlyHint` 的英文
- Modify: `docs/90-agent/todo/verify-9.md` — 由 `node scripts/todo.js done verify-9` 關掉
- Read: `assets/station/focus-page.js` — `keepOpen(html, open)` 的正規式（第 302 行）
- Read: `assets/station/station.js` — `gateTabHtml(state, detail, list)` 是測試的進入點
- Read: `lib/gatereport.js` — `parseReport('verify', text)` 給測試組 `parts`
- Read: `scripts/todo.js` — `done <id> --sha <sha> [--record <text>]`
- Test: `tests/erd-neighbours.test.js`
- Test: `tests/gate-redline.test.js` — 原第 278 行（Task 1 加了三行後是 281）的 `se-only` 正規式換成帶 `aria-describedby` 與 `hidden` 說明的新標記

**Interfaces:**
- Consumes: none（gate 頁只讀 `parts.erd.schemas[i].only`，形狀沒變）
- Produces: gate 頁標記 `<summary aria-describedby="<key>-only-d">只看改到的表<span hidden id="<key>-only-d">…</span></summary>`，`<key>` 是既有的 `erd-<i>-<schema slug>`；i18n 鍵 `det.seOnlyHint`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 在 `tests/erd-neighbours.test.js` 檔尾加上：

   In `tests/erd-neighbours.test.js`, append at the end of the file:

   ```js
   // ---- Task 2: the changed-only fold's summary says what opening it does, in both languages
   function gateHtml(lang, erdPart) {
       for (const f of ['station.js', 'gate-tab.js']) delete require.cache[require.resolve('../assets/station/' + f)];
       const I = require('../assets/station/i18n.js');
       global.window = { STATION: { serve: false, pricesVerified: '2026-09-04' } };
       if (lang === 'en') global.window.FK_I18N = I.make({ navigator: { language: 'en-US' }, localStorage: { getItem: () => 'en', setItem() {} } });
       const V = require('../assets/station/station.js');
       const gr = require('../lib/gatereport.js');
       return V.gateTabHtml({ stage: 'verify' }, { stage: 'verify', path: TASK + '/verify.md', text: '', gate: null,
           parts: Object.assign(gr.parseReport('verify', '- the fold reads right — held\n'), { redline: null, erd: erdPart }) }, []);
   }
   const PART = { open: 'public', schemas: [
       { schema: 'public', svg: '<svg data-v="all"></svg>', only: '<svg data-v="only"></svg>', fallback: false, tables: 4, changed: 1 },
       { schema: 'billing', svg: '<svg data-v="billing"></svg>', only: null, fallback: false, tables: 1, changed: 0 },
   ] };

   test('the changed-only switch names a description a screen reader reads with it, kept through the repaint', () => {
       const zh = gateHtml('zh', PART);
       const m = /<details class="se-only" data-gv="erd-0-public-only"><summary aria-describedby="([a-z0-9-]+)">只看改到的表<span hidden id="([a-z0-9-]+)">([^<]+)<\/span><\/summary><div class="se-canvas"/.exec(zh);
       assert.ok(m, 'the summary carries aria-describedby and its hidden description');
       assert.deepEqual([m[1], m[2]], ['erd-0-public-only-d', 'erd-0-public-only-d']);
       assert.match(m[3], /外鍵相連/);
       assert.equal(zh.match(/id="erd-0-public-only-d"/g).length, 1, 'the id is unique on the page');
       assert.equal((zh.match(/aria-describedby=/g) || []).length, 1, 'a schema with no changed-only layout has no switch and no description');
       const F = require('../assets/station/focus-page.js');
       assert.match(F.keepOpen(zh, { 'erd-0-public-only': true }), /<details class="se-only" data-gv="erd-0-public-only" open><summary aria-describedby="erd-0-public-only-d">/);
   });

   test('EN: the switch and its description come from the string table', () => {
       const en = gateHtml('en', PART);
       const m = /<summary aria-describedby="erd-0-public-only-d">([^<]*)<span hidden id="erd-0-public-only-d">([^<]+)<\/span><\/summary>/.exec(en);
       assert.ok(m);
       assert.equal(m[1], 'Changed tables only');
       assert.doesNotMatch(m[2], /[㐀-鿿]/);
       assert.match(m[2], /foreign key/);
   });
   ```

   In `tests/gate-redline.test.js`, in the test `a schema with a changed-only layout carries a keepOpen-keyed toggle that CSS swaps for the full canvas`, replace the line that begins `assert.match(html, /<details class="se-only" data-gv="erd-0-public-only"><summary>只看改到的表` (line 278 before Task 1, 281 after) with:

   ```js
       assert.match(html, /<details class="se-only" data-gv="erd-0-public-only"><summary aria-describedby="erd-0-public-only-d">只看改到的表<span hidden id="erd-0-public-only-d">[^<]+<\/span><\/summary><div class="se-canvas"[^>]*><svg data-v="only"><\/svg><\/div><\/details><div class="se-canvas se-all"[^>]*><svg data-v="all"><\/svg><\/div><\/details>/);
   ```

   其後的 `keepOpen` 斷言（`<details class="se-only" data-gv="erd-0-public-only" open>`）不用改：屬性加在 summary，不在 details。

2. Run it and watch it fail.

   ```
   node --test tests/erd-neighbours.test.js
   node --test tests/gate-redline.test.js
   ```

   預期：新的兩個測試找不到 `aria-describedby`，`tests/gate-redline.test.js` 換過的那條也紅；Task 1 的四個仍綠。

3. Write the minimal implementation, `assets/station/gate-tab.js`. In `assets/station/gate-tab.js`, replace lines 322-324 (the two comment lines and `var only = x.only ? ...`) with:

   ```js
                   // The "only changed tables" switch is a fold of its own: keepOpen holds it through the
                   // repaint, and gate-frame.css hides the full canvas while it is open. A screen reader
                   // hears a disclosure; the hidden description says what opening it swaps the diagram for.
                   // No role="switch": keepOpen rewrites only `open`, so an aria-checked would go stale.
                   var hint = key + '-only-d';
                   var only = x.only ? '<details class="se-only" data-gv="' + key + '-only"><summary aria-describedby="' + hint + '">' + loc('det.seOnly', '只看改到的表')
                       + '<span hidden id="' + hint + '">' + loc('det.seOnlyHint', '展開時圖換成改到的表與外鍵相連的表；收起回到整個 schema') + '</span></summary>'
                       + canvas(x.only, '') + '</details>' : '';
   ```

4. Write the minimal implementation, `assets/station/i18n.js`. In `assets/station/i18n.js`, after line 536 `'det.seOnly': 'Changed tables only',`, add:

   ```js
               'det.seOnlyHint': 'Expanded, the diagram shows the changed tables and the tables a foreign key links them to; collapse it for the whole schema',
   ```

5. Run it and watch it pass.

   ```
   node --test tests/erd-neighbours.test.js
   node --test tests/gate-redline.test.js
   ```

6. Commit, then close verify-9 with that commit.

   ```
   git add assets/station/gate-tab.js assets/station/i18n.js tests/erd-neighbours.test.js tests/gate-redline.test.js
   git commit -m "fix(station): changed-only ERD switch describes itself to screen readers"
   node scripts/todo.js done verify-9 --sha $(git rev-parse --short HEAD) --record "相鄰表與讀屏說明已落地；亮色主題與 412 寬的截圖併入 audit-6 的 render.json 格，由 D 組的 render reviewer 拍"
   git add -u docs/90-agent/todo/verify-9.md
   git commit -m "docs: close verify-9"
   ```

## Task 3: erd 與 gatereport 的 socket spy，關掉 audit-12

**Files:**
- Modify: `docs/90-agent/todo/audit-12.md` — 由 `node scripts/todo.js done audit-12` 關掉
- Read: `lib/erd.js` — `renderErd`、`foreignKeys`，在 spy 底下重新載入
- Read: `lib/gatereport.js` — `read`、`erdSettled`，在 spy 底下重新載入
- Read: `tests/schema-redline.test.js` — 第 190-216 行的 spy 與 `NET`／`DRIVER` 正規式
- Read: `tests/fixtures/erd/shop.json` — 畫圖用的快照
- Read: `lib/profile.js` — `profile.projectFile(root)`
- Read: `tests/tmp.js` — 暫存目錄
- Read: `scripts/todo.js` — `done <id> --sha <sha>`
- Read: `lib/schema-redline.js` — `tests/gatereport-net.test.js` 以 `require.resolve` 換成替身
- Test: `tests/erd-net.test.js`
- Test: `tests/gatereport-net.test.js`

**Interfaces:**
- Consumes: Task 1 的 `foreignKeys` 匯出（`require('../lib/erd.js').foreignKeys`，形狀見 Task 1 Produces）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 兩個檔各自完整：

   In `tests/erd-net.test.js`, the whole file:

   ```js
   'use strict';
   // audit-12（docs/90-agent/todo/audit-12.md）：lib/erd.js 畫圖時不開任何網路連線。spy 先對自己開一條
   // 連線證明它接得到，再在 spy 底下重新載入 erd.js、畫一張有連線與一張退成格線的圖；
   // 拿掉 spy 的任何一個註冊，自我檢查那一步就紅，不會假綠。寫法照 tests/schema-redline.test.js:190。
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const net = require('node:net');
   const fs = require('node:fs');
   const path = require('node:path');

   const SHOP = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'erd', 'shop.json'), 'utf8'));

   function spy() {
       const calls = [];
       const saved = { proto: net.Socket.prototype.connect, connect: net.connect, createConnection: net.createConnection };
       net.Socket.prototype.connect = function (...a) { calls.push('Socket.connect'); return saved.proto.apply(this, a); };
       net.connect = (...a) => { calls.push('net.connect'); return saved.connect(...a); };
       net.createConnection = (...a) => { calls.push('net.createConnection'); return saved.createConnection(...a); };
       const restore = () => {
           net.Socket.prototype.connect = saved.proto;
           net.connect = saved.connect;
           net.createConnection = saved.createConnection;
       };
       return { calls, restore };
   }
   // 自我檢查：三個入口各開一條，立刻關掉，不等回應
   function canary(calls) {
       for (const open of [() => net.connect({ host: '127.0.0.1', port: 9 }), () => net.createConnection({ host: '127.0.0.1', port: 9 }),
           () => new net.Socket().connect({ host: '127.0.0.1', port: 9 })]) {
           const s = open();
           s.on('error', () => {});
           s.destroy();
       }
       assert.ok(calls.includes('net.connect') && calls.includes('net.createConnection') && calls.includes('Socket.connect'),
           'the spy saw ' + JSON.stringify(calls) + '; with a registration removed it would be blind');
       calls.length = 0;
   }

   test('lib/erd.js loads and draws without opening a socket, and requires no network or database module', async () => {
       const { calls, restore } = spy();
       try {
           canary(calls);
           delete require.cache[require.resolve('../lib/erd.js')];
           const erd = require('../lib/erd.js');
           const r = await erd.renderErd(SHOP, { schema: 'public', highlight: ['public.orders'] });
           assert.equal(r.tables, 4);
           assert.match(r.svg, /^<svg /);
           const grid = await erd.renderErd(SHOP, { schema: 'public', highlight: [], maxExpand: 1 });
           assert.equal(grid.fallback, true);
           assert.equal(erd.foreignKeys(Object.values(SHOP).filter((t) => t.schema === 'public')).length, 3);
           assert.deepEqual(calls, []);
       } finally {
           restore();
       }
       const NET = /require\(\s*['"](node:)?(net|http|https|http2|tls|dgram)['"]\s*\)/;
       const DRIVER = /require\(\s*['"](pg|postgres|mysql2?|sqlite3|better-sqlite3|mssql|tedious|oracledb|mongodb)['"]\s*\)/;
       const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'erd.js'), 'utf8');
       assert.ok(!NET.test(src) && !DRIVER.test(src), 'lib/erd.js requires a network or database module');
   });
   ```

   In `tests/gatereport-net.test.js`, the whole file:

   ```js
   'use strict';
   // audit-12（docs/90-agent/todo/audit-12.md）：lib/gatereport.js 讀 verify gate 時不開任何網路連線，
   // 連同它背景排版的 ERD。lib/schema-redline.js 換成固定回答（它有自己的 spy，tests/schema-redline.test.js:190），
   // gatereport 與 erd 在 spy 底下重新載入。spy 先對自己開一條連線證明接得到，拿掉註冊時不會假綠。
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const net = require('node:net');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');
   const profile = require('../lib/profile.js');

   const SHOP = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'erd', 'shop.json'), 'utf8'));
   const col = (type, nullable) => ({ type, nullable, default: null });
   const RED_FILE = require.resolve('../lib/schema-redline.js');
   require.cache[RED_FILE] = { id: RED_FILE, filename: RED_FILE, loaded: true, children: [], paths: [], exports: {
       redline: () => ({ path: 'db/schema.jsonl', base: '', stale: false, staleWhy: null, tables: SHOP, added: [], removed: [],
           changed: [{ kind: 'column', schema: 'public', table: 'orders', column: 'total', from: col('integer', false), to: col('numeric(12,2)', false) }] }),
   } };
   const TASK = '.fankeel/build/task-20260911T100000';
   const DATA = { stage: 'verify', started: '2026-09-11T10:00:00.000Z', moves: [['verify', 1]] };

   function seeded() {
       const r = tmp('fankeel-gatereport-net-');
       const env = Object.assign({}, process.env, {
           GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid',
           GIT_AUTHOR_DATE: '2026-09-11T09:00:00Z', GIT_COMMITTER_DATE: '2026-09-11T09:00:00Z',
       });
       const git = (...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd: r, env, windowsHide: true, encoding: 'utf8' }).trim();
       git('init', '-q');
       fs.writeFileSync(path.join(r, 'a.txt'), 'a\n');
       git('add', 'a.txt');
       git('commit', '-q', '-m', 'base');
       fs.mkdirSync(path.dirname(profile.projectFile(r)), { recursive: true });
       fs.writeFileSync(profile.projectFile(r), JSON.stringify({ 'schema.snapshot': 'db/schema.jsonl' }) + '\n');
       const dir = path.join(r, TASK);
       fs.mkdirSync(dir, { recursive: true });
       fs.writeFileSync(path.join(dir, 'verify.md'), '- the gate reads offline — held\nthen AskUserQuestion\n');
       return r;
   }
   function spy() {
       const calls = [];
       const saved = { proto: net.Socket.prototype.connect, connect: net.connect, createConnection: net.createConnection };
       net.Socket.prototype.connect = function (...a) { calls.push('Socket.connect'); return saved.proto.apply(this, a); };
       net.connect = (...a) => { calls.push('net.connect'); return saved.connect(...a); };
       net.createConnection = (...a) => { calls.push('net.createConnection'); return saved.createConnection(...a); };
       const restore = () => {
           net.Socket.prototype.connect = saved.proto;
           net.connect = saved.connect;
           net.createConnection = saved.createConnection;
       };
       return { calls, restore };
   }
   function canary(calls) {
       for (const open of [() => net.connect({ host: '127.0.0.1', port: 9 }), () => net.createConnection({ host: '127.0.0.1', port: 9 }),
           () => new net.Socket().connect({ host: '127.0.0.1', port: 9 })]) {
           const s = open();
           s.on('error', () => {});
           s.destroy();
       }
       assert.ok(calls.includes('net.connect') && calls.includes('net.createConnection') && calls.includes('Socket.connect'),
           'the spy saw ' + JSON.stringify(calls) + '; with a registration removed it would be blind');
       calls.length = 0;
   }

   test('lib/gatereport.js reads a verify gate and lays its ERD out without opening a socket', async () => {
       const r = seeded();
       const { calls, restore } = spy();
       try {
           canary(calls);
           for (const f of ['gatereport.js', 'erd.js']) delete require.cache[require.resolve('../lib/' + f)];
           const { read, erdSettled } = require('../lib/gatereport.js');
           const first = read(r, DATA).parts;
           assert.deepEqual(first.redline.rows.map((x) => x.key), ['public.orders']);
           assert.equal(first.erd.pending, true);
           await erdSettled();
           const erd = read(r, DATA).parts.erd;
           assert.equal(erd.open, 'public');
           assert.match(erd.schemas.find((s) => s.schema === 'public').svg, /^<svg /);
           assert.deepEqual(calls, []);
       } finally {
           restore();
       }
       const NET = /require\(\s*['"](node:)?(net|http|https|http2|tls|dgram)['"]\s*\)/;
       const DRIVER = /require\(\s*['"](pg|postgres|mysql2?|sqlite3|better-sqlite3|mssql|tedious|oracledb|mongodb)['"]\s*\)/;
       const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'gatereport.js'), 'utf8');
       assert.ok(!NET.test(src) && !DRIVER.test(src), 'lib/gatereport.js requires a network or database module');
   });
   ```

2. Run them and watch them fail the right way: 先把 `spy()` 裡 `net.connect = ...` 那一行暫時註解掉，跑一次，確認 `canary` 的斷言紅（證明不會假綠），再把那一行放回。

   ```
   node --test tests/erd-net.test.js tests/gatereport-net.test.js
   ```

   這兩個檔測的是已存在的行為，放回註冊後應直接綠；若 `calls` 不是 `[]`，那是模組真的開了連線，停下回報，不要放寬斷言。

3. Write the minimal implementation: 無程式改動，本 task 只補測試。

4. Run it and watch it pass.

   ```
   node --test tests/erd-net.test.js tests/gatereport-net.test.js
   ```

5. Commit, then close audit-12 with that commit.

   ```
   git add tests/erd-net.test.js tests/gatereport-net.test.js
   git commit -m "test: socket spies for lib/erd.js and lib/gatereport.js"
   node scripts/todo.js done audit-12 --sha $(git rev-parse --short HEAD)
   git add -u docs/90-agent/todo/audit-12.md
   git commit -m "docs: close audit-12"
   ```

## Coverage

| promise | task |
|---|---|
| verify-9 ERD 只看改到的表缺相鄰表 — `lib/erd.js:92` 沒有匯出 `foreignKeys` — do now | Task 1 |
| verify-9 要做成：摺疊鈕補上正確的讀屏標示 | Task 2 |
| verify-9 要做成：亮色與 412 寬各拍一張 | struck — 索引分給 D 組 audit-6 的 render.json 格；Task 2 關條目時以 `--record` 註明 |
| audit-12 gatereport、erd 缺 spy — erd.test.js 與 gatereport.test.js 沒有 net spy，`tests/schema-redline.test.js:192` 有現成寫法 — do now | Task 3 |
| audit-12 完成條件：把 spy 的註冊拿掉時測試不會假綠 | Task 3 |
| 共用介面：`foreignKeys` 由 `module.exports = { schemasOf, renderErd, foreignKeys }` 匯出 | Task 1 |
| 共用介面：「只看改到的表」開關打開時，畫出改到的表加上與它們外鍵相連的表 | Task 1 |
| 共用介面：`assets/station/i18n.js` 格式不變，G 先寫完 | Task 2 |
