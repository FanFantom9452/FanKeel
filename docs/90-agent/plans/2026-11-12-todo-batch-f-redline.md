---
status: design-intent
last_verified: 2026-11-12
---

# schema 紅線核心 Implementation Plan

**Goal:** 新增 `lib/schema-redline.js` 與 profile 兩鍵 `schema.snapshot`、`schema.migrations`，只從 git 與工作樹讀 JSON Lines 快照，算出任務改了哪些表與欄，並判定快照是否落後最新 migration。
**Architecture:** `parseSnapshot` 與 `diffSnapshots` 是純函式（Task 1）；`redline` 用 `lib/blame.js` 的 `git(dir, args)` 讀 `git show <base>:<path>` 與 `git log -1 --format=%ct`，再讀工作樹檔（Task 2）。profile 兩鍵照 `prose.style`、`preanswer.rules` 的做法加在 `KEYS` 字面值之後，由新的 `parseRepoPath` 檢查。全程不開任何 socket，也不 require 任何網路或資料庫模組。
**Tech Stack:** Node `>=22.13`，`node:test`、`node:assert/strict`、`node:child_process`（經 `lib/blame.js`），無新依賴。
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

- `tests/profile-table.test.js:13` 要求 `docs/01-guide/profile.md` 等於 `KEYS` 重生成的表；加兩鍵而不重生成，整套就紅 — Task 2 — Task 2 把它列 `Modify:`（索引 F 列 `owns` 已含此路徑），只以 `node scripts/profile-table.js` 生成、不手改，step 5 跑 `tests/profile-table.test.js` 確認。
- 未設值的 `KEYS[key].values` 是 `[]`，`parseValue` 落到最後的 `spec.values.includes(s)` 會拒絕任何值，`read()` 連 builtin `''` 都讀不進 — Task 2 — 先在 `parseValue` 加分派列再加 `KEYS` 列，跑 `parseValue('schema.snapshot', '')` 得 `{ value: '' }`。
- git commit 時間以秒計，同一秒內的兩筆 commit 分不出先後，落後判定會不穩 — Task 2 — 測試的每筆 commit 都以 `GIT_AUTHOR_DATE`／`GIT_COMMITTER_DATE` 指定日期（照 `tests/blame.test.js:15-18`）。
- 「無 socket」的 spy 只攔得到本行程的 `net`；`git` 子行程走 `spawnSync` 管線，不經 `net.Socket.prototype.connect` — Task 2 — 同一測試另外掃 `lib/schema-redline.js` 與 `lib/blame.js` 的原始碼，不得 require `net`、`http`、`https`、`tls`、`dgram` 或任何資料庫 driver。
- `base` 不是有效 commit 時 `git show` 回 `null`，若當成「base 沒有這個檔」會把整份快照列成新增 — Task 2 — `redline` 先 `git rev-parse --verify -q <base>^{commit}`，失敗回 `null`；有一條測試。

## Task 1: 快照解析與比對

**Files:**
- Modify: `lib/schema-redline.js` — 新檔：`parseSnapshot`、`diffSnapshots`
- Modify: `tests/fixtures/schema/before.jsonl` — 新檔：兩個 schema、兩張表的快照，帶 revision 檔頭
- Modify: `tests/fixtures/schema/after.jsonl` — 新檔：同上改一欄、加一表
- Test: `tests/schema-redline.test.js`

**Interfaces:**
- Consumes: none
- Produces: `parseSnapshot(text: string) → { tables: { [key: '<schema>.<table>']: { schema: string, table: string, columns: { [name: string]: { type: string, nullable: boolean, default: string | null } } } }, bad: number }`；`diffSnapshots(before, after) → { added: Item[], removed: Item[], changed: Item[] }`，`before`、`after` 是 `parseSnapshot` 的回傳值（`null` 視同空快照），`Item = { kind: 'table' | 'column', schema, table, column?: string, from?: object, to?: object }`。新增或刪除整張表只出一個 `kind: 'table'` 項，`to`／`from` 是該表的 `columns`；欄的項 `to`／`from` 是 `{ type, nullable, default }`。三個陣列都依 `<schema>.<table>`、再依欄名排序。

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write 兩份 fixture。

   In `tests/fixtures/schema/before.jsonl`, write:

   ```jsonl
   {"revision":"a1b2c3d4"}
   {"schema":"public","table":"users","column":"id","type":"bigint","nullable":false,"default":null}
   {"schema":"public","table":"users","column":"email","type":"varchar(120)","nullable":false,"default":null}
   {"schema":"public","table":"users","column":"created_at","type":"timestamptz","nullable":false,"default":"now()"}
   {"schema":"billing","table":"invoices","column":"id","type":"bigint","nullable":false,"default":null}
   {"schema":"billing","table":"invoices","column":"user_id","type":"bigint","nullable":false,"default":null}
   ```

   In `tests/fixtures/schema/after.jsonl`, write（`email` 改成 `varchar(255)`，加一張 `public.audit_log`）:

   ```jsonl
   {"revision":"e5f6a7b8"}
   {"schema":"public","table":"users","column":"id","type":"bigint","nullable":false,"default":null}
   {"schema":"public","table":"users","column":"email","type":"varchar(255)","nullable":false,"default":null}
   {"schema":"public","table":"users","column":"created_at","type":"timestamptz","nullable":false,"default":"now()"}
   {"schema":"billing","table":"invoices","column":"id","type":"bigint","nullable":false,"default":null}
   {"schema":"billing","table":"invoices","column":"user_id","type":"bigint","nullable":false,"default":null}
   {"schema":"public","table":"audit_log","column":"id","type":"bigint","nullable":false,"default":null}
   {"schema":"public","table":"audit_log","column":"at","type":"timestamptz","nullable":true,"default":null}
   ```

2. Write the failing test.

   In `tests/schema-redline.test.js`, write:

   ```js
   'use strict';
   // lib/schema-redline.js (docs/90-agent/plans/2026-11-12-todo-batch-design.md §5):
   // the snapshot parse and diff, the 落後 flag, and no database socket.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { parseSnapshot, diffSnapshots } = require('../lib/schema-redline.js');

   const FIX = path.join(__dirname, 'fixtures', 'schema');
   const readFix = (name) => fs.readFileSync(path.join(FIX, name), 'utf8');

   test('parseSnapshot groups one line per column into tables keyed <schema>.<table>', () => {
       const snap = parseSnapshot(readFix('before.jsonl'));
       assert.equal(snap.bad, 0, 'the revision header is not a bad line');
       assert.deepEqual(Object.keys(snap.tables).sort(), ['billing.invoices', 'public.users']);
       assert.equal(snap.tables['billing.invoices'].schema, 'billing');
       assert.equal(snap.tables['billing.invoices'].table, 'invoices');
       assert.deepEqual(snap.tables['public.users'].columns.created_at, { type: 'timestamptz', nullable: false, default: 'now()' });
       assert.deepEqual(snap.tables['public.users'].columns.id, { type: 'bigint', nullable: false, default: null });
   });

   test('parseSnapshot counts each bad line in bad and skips it', () => {
       const text = [
           '{"revision":"r1"}',
           'not json',
           '[1]',
           '{"schema":"public","table":"t"}',
           '{"schema":"public","table":"t","column":"x","type":"int","nullable":"yes","default":null}',
           '',
           '{"schema":"public","table":"t","column":"id","type":"int","nullable":true,"default":0}\r',
       ].join('\n');
       const snap = parseSnapshot(text);
       assert.equal(snap.bad, 4);
       assert.deepEqual(Object.keys(snap.tables), ['public.t']);
       assert.deepEqual(snap.tables['public.t'].columns, { id: { type: 'int', nullable: true, default: '0' } });
       assert.deepEqual(parseSnapshot(''), { tables: {}, bad: 0 });
   });

   test('diffSnapshots: one changed column and one added table are exactly two items', () => {
       const d = diffSnapshots(parseSnapshot(readFix('before.jsonl')), parseSnapshot(readFix('after.jsonl')));
       assert.deepEqual(d.removed, []);
       assert.deepEqual(d.changed, [{
           kind: 'column', schema: 'public', table: 'users', column: 'email',
           from: { type: 'varchar(120)', nullable: false, default: null },
           to: { type: 'varchar(255)', nullable: false, default: null },
       }]);
       assert.equal(d.added.length, 1);
       assert.equal(d.added[0].kind, 'table');
       assert.equal(d.added[0].schema + '.' + d.added[0].table, 'public.audit_log');
       assert.equal(d.added[0].column, undefined);
       assert.deepEqual(Object.keys(d.added[0].to).sort(), ['at', 'id']);
   });

   test('diffSnapshots: a removed table, a removed column and an added column', () => {
       const before = parseSnapshot(readFix('after.jsonl'));
       const lines = readFix('before.jsonl').split('\n').filter((l) => !l.includes('"created_at"'));
       lines.push('{"schema":"billing","table":"invoices","column":"total","type":"numeric","nullable":true,"default":null}');
       const d = diffSnapshots(before, parseSnapshot(lines.join('\n')));
       assert.deepEqual(d.removed.map((i) => [i.kind, i.schema + '.' + i.table, i.column]), [
           ['table', 'public.audit_log', undefined],
           ['column', 'public.users', 'created_at'],
       ]);
       assert.deepEqual(d.removed[1].from, { type: 'timestamptz', nullable: false, default: 'now()' });
       assert.deepEqual(d.added, [{ kind: 'column', schema: 'billing', table: 'invoices', column: 'total', to: { type: 'numeric', nullable: true, default: null } }]);
       assert.equal(d.changed.length, 1, 'email went back from 255 to 120');
   });

   test('diffSnapshots reads null as an empty snapshot', () => {
       const d = diffSnapshots(null, parseSnapshot(readFix('before.jsonl')));
       assert.deepEqual(d.added.map((i) => i.kind + ' ' + i.schema + '.' + i.table), ['table billing.invoices', 'table public.users']);
       assert.deepEqual(diffSnapshots(null, null), { added: [], removed: [], changed: [] });
   });
   ```

3. Run it and watch it fail（`Cannot find module '../lib/schema-redline.js'`）:

   ```
   node --test tests/schema-redline.test.js
   ```

4. Write the minimal implementation.

   In `lib/schema-redline.js`, write:

   ```js
   'use strict';

   // docs/90-agent/plans/2026-11-12-todo-batch-design.md §5: which tables and
   // columns a task changed, read from a schema snapshot in git and in the
   // working tree. The snapshot is JSON Lines, one column per line:
   //   {"schema":"public","table":"users","column":"id","type":"bigint","nullable":false,"default":null}
   // A header line carrying only a revision is skipped. Nothing here opens a
   // database connection: the snapshot is the only source.

   const isName = (v) => typeof v === 'string' && v.length > 0;

   function parseSnapshot(text) {
       const tables = {};
       let bad = 0;
       for (const raw of String(text || '').split('\n')) {
           const line = raw.trim();
           if (!line) continue;
           let row;
           try {
               row = JSON.parse(line);
           } catch (e) {
               bad++;
               continue;
           }
           if (!row || typeof row !== 'object' || Array.isArray(row)) { bad++; continue; }
           if (row.revision !== undefined && row.table === undefined) continue;
           if (!isName(row.schema) || !isName(row.table) || !isName(row.column)
               || typeof row.type !== 'string' || typeof row.nullable !== 'boolean') { bad++; continue; }
           const key = row.schema + '.' + row.table;
           const t = tables[key] || (tables[key] = { schema: row.schema, table: row.table, columns: {} });
           t.columns[row.column] = {
               type: row.type,
               nullable: row.nullable,
               default: row.default === undefined || row.default === null ? null : String(row.default),
           };
       }
       return { tables, bad };
   }

   const sameColumn = (x, y) => x.type === y.type && x.nullable === y.nullable && x.default === y.default;

   function diffSnapshots(before, after) {
       const was = (before && before.tables) || {};
       const now = (after && after.tables) || {};
       const added = [];
       const removed = [];
       const changed = [];
       for (const key of Object.keys(now).sort()) {
           const t = now[key];
           if (!was[key]) { added.push({ kind: 'table', schema: t.schema, table: t.table, to: t.columns }); continue; }
           const old = was[key].columns;
           const at = (column) => ({ kind: 'column', schema: t.schema, table: t.table, column });
           for (const col of Object.keys(t.columns).sort()) {
               if (!old[col]) added.push({ ...at(col), to: t.columns[col] });
               else if (!sameColumn(old[col], t.columns[col])) changed.push({ ...at(col), from: old[col], to: t.columns[col] });
           }
           for (const col of Object.keys(old).sort()) {
               if (!t.columns[col]) removed.push({ ...at(col), from: old[col] });
           }
       }
       for (const key of Object.keys(was).sort()) {
           if (!now[key]) removed.push({ kind: 'table', schema: was[key].schema, table: was[key].table, from: was[key].columns });
       }
       const order = (a, b) => (a.schema + '.' + a.table).localeCompare(b.schema + '.' + b.table) || (a.kind === 'table' ? -1 : b.kind === 'table' ? 1 : a.column.localeCompare(b.column));
       return { added: added.sort(order), removed: removed.sort(order), changed: changed.sort(order) };
   }

   module.exports = { parseSnapshot, diffSnapshots };
   ```

5. Run it and watch it pass:

   ```
   node --test tests/schema-redline.test.js
   ```

6. Commit:

   ```
   git add lib/schema-redline.js tests/schema-redline.test.js tests/fixtures/schema/before.jsonl tests/fixtures/schema/after.jsonl
   git commit -m "feat: schema snapshot parse and diff"
   ```

## Task 2: profile 兩鍵、redline 與落後判定

**Files:**
- Modify: `lib/profile.js` — `parseRepoPath` 加在 `parseFlag`（:476）之後；`parseValue`（:483-509）加一列分派；`KEYS['schema.snapshot']`、`KEYS['schema.migrations']` 加在 `KEYS['preanswer.rules']`（:778）之後
- Modify: `lib/schema-redline.js` — 加 `redline`，export 三個名字
- Modify: `docs/01-guide/profile.md` — 只以 `node scripts/profile-table.js` 重生成（`tests/profile-table.test.js:13`）
- Read: `lib/blame.js` — `git(dir, args)`：失敗回 `null`，stderr 不外漏（:9-23）
- Read: `tests/blame.test.js` — 指定 commit 日期的 `git` 測試 helper 形狀（:12-18）
- Read: `scripts/profile-table.js` — 重生成 profile 頁的指令
- Read: `tests/tmp.js` — 測試暫存目錄 helper（step 5 跑的測試用到）
- Read: `tests/profile-table.test.js` — profile 頁須等於重生成的表（step 5 跑）
- Read: `tests/profile.test.js` — profile 既有測試（step 5 跑）
- Read: `tests/fixtures/schema/before.jsonl` — Task 1 寫的 before 快照 fixture
- Read: `tests/fixtures/schema/after.jsonl` — Task 1 寫的 after 快照 fixture
- Test: `tests/schema-redline.test.js`

**Interfaces:**
- Consumes: Task 1 的 `parseSnapshot(text)`、`diffSnapshots(before, after)`（形狀見 Task 1）；`lib/blame.js` 的 `git(dir: string, args: string[]) → string | null`
- Produces: `redline(root: string, base: string, values: object) → null | { path: string, base: string, added: Item[], removed: Item[], changed: Item[], stale: boolean, staleWhy: string | null, tables: <after 的 tables> }`。`values['schema.snapshot']` 未設或為 `''` 回 `null`；工作樹沒有快照檔回 `null`；`base` 不是有效 commit 回 `null`；`base` 底下沒有這個檔時 before 視同空快照。`stale` 為真當且僅當 `values['schema.migrations']`（未設用 `'migrations'`）最新一筆 commit 的 `%ct` 晚於快照檔最新一筆 commit 的 `%ct`；兩者任一沒有 commit 即 `false`。`staleWhy` 形如 `migrations 最新 commit 2026-02-01 晚於快照 db/schema.jsonl 的 2026-01-01`，不落後時是 `null`。profile 鍵 `schema.snapshot`（`values: []`，`builtin: ''`）與 `schema.migrations`（`values: []`，`builtin: 'migrations'`），值是 repo 內的相對路徑，正斜線、無結尾斜線。

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test.

   In `tests/schema-redline.test.js`, add below the existing `require` lines:

   ```js
   const { execFileSync } = require('node:child_process');
   const net = require('node:net');
   const profile = require('../lib/profile.js');
   const { redline } = require('../lib/schema-redline.js');
   const tmp = require('./tmp.js');

   const JAN = '2026-01-01T00:00:00+0000';
   const FEB = '2026-02-01T00:00:00+0000';
   const MAR = '2026-03-01T00:00:00+0000';
   const VALUES = { 'schema.snapshot': 'db/schema.jsonl', 'schema.migrations': 'migrations' };

   function git(dir, args, date) {
       const env = date ? { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : process.env;
       execFileSync('git', args, { cwd: dir, env, stdio: ['ignore', 'ignore', 'ignore'], windowsHide: true });
   }

   // A repository whose first commit (January) holds before.jsonl at
   // db/schema.jsonl and one migration under migrations/.
   function repo() {
       const root = tmp('fankeel-redline-');
       git(root, ['init', '-q']);
       git(root, ['config', 'user.email', 'test@example.invalid']);
       git(root, ['config', 'user.name', 'test']);
       git(root, ['config', 'commit.gpgsign', 'false']);
       fs.mkdirSync(path.join(root, 'db'));
       fs.mkdirSync(path.join(root, 'migrations'));
       fs.writeFileSync(path.join(root, 'migrations', '0001_init.py'), '# init\n');
       fs.copyFileSync(path.join(FIX, 'before.jsonl'), path.join(root, 'db', 'schema.jsonl'));
       git(root, ['add', '-A']);
       git(root, ['commit', '-q', '-m', 'init'], JAN);
       return root;
   }
   const toAfter = (root) => fs.copyFileSync(path.join(FIX, 'after.jsonl'), path.join(root, 'db', 'schema.jsonl'));
   function migrate(root, name, date) {
       fs.writeFileSync(path.join(root, 'migrations', name), '# ' + name + '\n');
       git(root, ['add', '-A']);
       git(root, ['commit', '-q', '-m', name], date);
   }
   ```

   In `tests/schema-redline.test.js`, append:

   ```js
   test('redline is silent while schema.snapshot is unset or empty', () => {
       const root = repo();
       assert.equal(redline(root, 'HEAD', {}), null);
       assert.equal(redline(root, 'HEAD', { 'schema.snapshot': '' }), null);
       assert.equal(redline(root, 'HEAD', null), null);
   });

   test('redline diffs the working-tree snapshot against git show <base>:<path>', () => {
       const root = repo();
       toAfter(root);
       const r = redline(root, 'HEAD', VALUES);
       assert.equal(r.path, 'db/schema.jsonl');
       assert.equal(r.base, 'HEAD');
       assert.deepEqual(r.changed.map((i) => i.schema + '.' + i.table + '.' + i.column), ['public.users.email']);
       assert.deepEqual(r.added.map((i) => i.kind + ' ' + i.schema + '.' + i.table), ['table public.audit_log']);
       assert.deepEqual(r.removed, []);
       assert.equal(r.stale, false);
       assert.equal(r.staleWhy, null);
       assert.ok(r.tables['public.audit_log'] && r.tables['public.audit_log'].columns.at);
   });

   test('redline: a snapshot absent at base is all added; a missing working file or a bad base is null', () => {
       const root = repo();
       fs.copyFileSync(path.join(FIX, 'before.jsonl'), path.join(root, 'db', 'new.jsonl'));
       const r = redline(root, 'HEAD', { 'schema.snapshot': 'db/new.jsonl' });
       assert.deepEqual(r.added.map((i) => i.schema + '.' + i.table), ['billing.invoices', 'public.users']);
       assert.equal(r.stale, false, 'a snapshot with no commit yet is not 落後');
       assert.equal(redline(root, 'HEAD', { 'schema.snapshot': 'db/none.jsonl' }), null);
       assert.equal(redline(root, 'no-such-ref', VALUES), null);
   });

   test('redline marks 落後 when the migrations directory has a later commit than the snapshot', () => {
       const root = repo();
       migrate(root, '0002_email.py', FEB);
       const r = redline(root, 'HEAD', VALUES);
       assert.equal(r.stale, true);
       assert.equal(r.staleWhy, 'migrations 最新 commit 2026-02-01 晚於快照 db/schema.jsonl 的 2026-01-01');
       const dflt = redline(root, 'HEAD', { 'schema.snapshot': 'db/schema.jsonl' });
       assert.equal(dflt.stale, true, 'schema.migrations unset reads migrations');
       toAfter(root);
       git(root, ['add', '-A']);
       git(root, ['commit', '-q', '-m', 'snapshot'], MAR);
       const fresh = redline(root, 'HEAD~1', VALUES);
       assert.equal(fresh.stale, false);
       assert.equal(fresh.staleWhy, null);
       assert.equal(fresh.changed.length, 1);
   });

   test('the whole redline run opens no socket, and no network or database module is loaded', () => {
       const calls = [];
       const saved = { proto: net.Socket.prototype.connect, connect: net.connect, createConnection: net.createConnection };
       net.Socket.prototype.connect = function (...a) { calls.push('Socket.connect'); return saved.proto.apply(this, a); };
       net.connect = (...a) => { calls.push('net.connect'); return saved.connect(...a); };
       net.createConnection = (...a) => { calls.push('net.createConnection'); return saved.createConnection(...a); };
       try {
           const root = repo();
           migrate(root, '0002_email.py', FEB);
           toAfter(root);
           const r = redline(root, 'HEAD', VALUES);
           assert.equal(r.changed.length + r.added.length, 2);
           assert.equal(r.stale, true);
           diffSnapshots(parseSnapshot(readFix('before.jsonl')), parseSnapshot(readFix('after.jsonl')));
       } finally {
           net.Socket.prototype.connect = saved.proto;
           net.connect = saved.connect;
           net.createConnection = saved.createConnection;
       }
       assert.deepEqual(calls, []);
       const NET = /require\(\s*['"](node:)?(net|http|https|http2|tls|dgram)['"]\s*\)/;
       const DRIVER = /require\(\s*['"](pg|postgres|mysql2?|sqlite3|better-sqlite3|mssql|tedious|oracledb|mongodb)['"]\s*\)/;
       for (const file of ['schema-redline.js', 'blame.js']) {
           const src = fs.readFileSync(path.join(__dirname, '..', 'lib', file), 'utf8');
           assert.ok(!NET.test(src) && !DRIVER.test(src), 'lib/' + file + ' requires a network or database module');
       }
   });

   test('schema.snapshot and schema.migrations are repository-relative paths, free text, off the wizard', () => {
       assert.deepEqual(profile.parseValue('schema.snapshot', ' db\\schema.jsonl '), { value: 'db/schema.jsonl' });
       assert.deepEqual(profile.parseValue('schema.snapshot', './db/schema.jsonl'), { value: 'db/schema.jsonl' });
       assert.deepEqual(profile.parseValue('schema.snapshot', ''), { value: '' });
       assert.deepEqual(profile.parseValue('schema.migrations', 'alembic/versions/'), { value: 'alembic/versions' });
       const bad = [
           ['schema.snapshot', '/etc/schema.jsonl'], ['schema.snapshot', '/'], ['schema.snapshot', 'C:/db/s.jsonl'],
           ['schema.snapshot', '../s.jsonl'], ['schema.snapshot', 'a\nb'], ['schema.migrations', ''], ['schema.migrations', 'x/../../y'],
       ];
       for (const [key, raw] of bad) {
           const got = profile.parseValue(key, raw);
           assert.ok(got.error && got.error.startsWith(key + ' is a path inside the repository'), key + ' ' + JSON.stringify(raw));
       }
       assert.equal(profile.KEYS['schema.snapshot'].builtin, '');
       assert.equal(profile.KEYS['schema.migrations'].builtin, 'migrations');
       const page = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
       for (const key of ['schema.snapshot', 'schema.migrations']) {
           const spec = profile.KEYS[key];
           assert.deepEqual(spec.values, []);
           assert.ok(spec.free && spec.desc && !spec.desc.includes('\n'), key);
           assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, key), false, key + ' is on the wizard');
           assert.ok(page.includes('| `' + key + '` |'), 'no ' + key + ' row on docs/01-guide/profile.md');
       }
   });

   test('schema.snapshot set in the project profile reaches redline; the builtin keeps it silent', () => {
       const cfg = tmp('fankeel-redline-cfg-');
       const quiet = repo();
       const off = profile.read(quiet, cfg).values;
       assert.equal(off['schema.snapshot'], '');
       assert.equal(off['schema.migrations'], 'migrations');
       assert.equal(redline(quiet, 'HEAD', off), null);
       const root = repo();
       const res = profile.write(profile.projectFile(root), 'schema.snapshot', 'db/schema.jsonl');
       assert.equal(res.ok, true, res.reason);
       toAfter(root);
       const r = redline(root, 'HEAD', profile.read(root, cfg).values);
       assert.equal(r.changed.length, 1);
       assert.equal(r.added.length, 1);
   });
   ```

2. Run it and watch it fail（`redline is not a function`，及 `unknown key: schema.snapshot`）:

   ```
   node --test tests/schema-redline.test.js
   ```

3. Write the profile check.

   In `lib/profile.js`, after `parseFlag` (:476-481), add:

   ```js
   // `schema.snapshot`, `schema.migrations` (docs/90-agent/plans/2026-11-12-todo-batch-design.md §5):
   // a path inside the repository, relative to its root, with forward slashes and
   // no trailing slash — lib/schema-redline.js hands it to `git show <base>:<path>`
   // and `git log -- <path>`. `schema.snapshot` may be '' (its builtin: the
   // feature off); `schema.migrations` may not.
   function parseRepoPath(key, raw) {
       const s = String(raw === null || raw === undefined ? '' : raw).trim().replace(/\\/g, '/');
       const bad = { error: key + ' is a path inside the repository, relative to its root, such as ' + (key === 'schema.snapshot' ? 'db/schema.jsonl' : 'alembic/versions') };
       if (!s) return key === 'schema.snapshot' ? { value: '' } : bad;
       if (/[\r\n]/.test(s) || s.startsWith('/') || /^[A-Za-z]:/.test(s)) return bad;
       const rel = s.replace(/^(\.\/)+/, '').replace(/\/+$/, '');
       if (!rel || rel.split('/').includes('..')) return bad;
       return { value: rel };
   }
   ```

   In `lib/profile.js`, in `parseValue` (:483-509), after the line `if (key === 'preanswer.rules') return preanswerRules.parseList(raw);`, add:

   ```js
       if (key === 'schema.snapshot' || key === 'schema.migrations') return parseRepoPath(key, raw);
   ```

   In `lib/profile.js`, after the line `KEYS['preanswer.rules'] = …` (:778), add:

   ```js
   // docs/90-agent/plans/2026-11-12-todo-batch-design.md §5: the schema snapshot
   // lib/schema-redline.js diffs against a task's base, and the migration
   // directory whose newer commit marks that snapshot 落後. Added after the
   // literal like the two above; free text, so off the wizard; `parseRepoPath`
   // is the check.
   KEYS['schema.snapshot'] = { values: [], builtin: '', free: '專案內的相對路徑，例如 db/schema.jsonl', desc: 'schema 快照（JSON Lines，一行一欄）的路徑；verify gate 據此列出任務改了哪些表與欄；不設則整個紅線功能靜默，全程不連資料庫' };
   KEYS['schema.migrations'] = { values: [], builtin: 'migrations', free: '專案內的相對目錄，例如 alembic/versions', desc: 'migration 目錄；它最新一筆 commit 晚於 schema 快照時，紅線標「落後」' };
   ```

4. Write `redline`.

   In `lib/schema-redline.js`, after the opening comment, add:

   ```js
   const fs = require('node:fs');
   const path = require('node:path');
   const { git } = require('./blame.js');
   ```

   In `lib/schema-redline.js`, replace `module.exports = { parseSnapshot, diffSnapshots };` with:

   ```js
   // The latest commit time, in seconds, that touched `rel`; null when none did.
   function lastCommit(root, rel) {
       const out = git(root, ['log', '-1', '--format=%ct', '--', rel]);
       const n = out ? Number(out.trim()) : NaN;
       return Number.isFinite(n) && n > 0 ? n : null;
   }

   const day = (sec) => new Date(sec * 1000).toISOString().slice(0, 10);

   // 落後: the migration directory moved after the snapshot was last committed.
   // A side with no commit at all is not evidence either way.
   function staleness(root, rel, migrations) {
       const snap = lastCommit(root, rel);
       const mig = lastCommit(root, migrations);
       if (snap === null || mig === null || mig <= snap) return { stale: false, staleWhy: null };
       return { stale: true, staleWhy: migrations + ' 最新 commit ' + day(mig) + ' 晚於快照 ' + rel + ' 的 ' + day(snap) };
   }

   function redline(root, base, values) {
       const rel = values && values['schema.snapshot'];
       if (!rel) return null;
       let now;
       try {
           now = fs.readFileSync(path.join(root, rel), 'utf8');
       } catch (e) {
           return null;
       }
       if (!git(root, ['rev-parse', '--verify', '-q', base + '^{commit}'])) return null;
       const then = git(root, ['show', base + ':' + rel]);
       const after = parseSnapshot(now);
       const d = diffSnapshots(parseSnapshot(then || ''), after);
       const s = staleness(root, rel, values['schema.migrations'] || 'migrations');
       return { path: rel, base, added: d.added, removed: d.removed, changed: d.changed, stale: s.stale, staleWhy: s.staleWhy, tables: after.tables };
   }

   module.exports = { parseSnapshot, diffSnapshots, redline };
   ```

5. Regenerate the guide's key table, then run it and watch it pass:

   ```
   node scripts/profile-table.js
   node --test tests/schema-redline.test.js tests/profile-table.test.js tests/profile.test.js
   ```

6. Commit:

   ```
   git add lib/profile.js lib/schema-redline.js docs/01-guide/profile.md tests/schema-redline.test.js
   git commit -m "feat: schema redline with stale flag, profile keys"
   ```

## Coverage

| promise | task |
|---|---|
| 設定：`.fankeel/profile` 新鍵 `schema.snapshot: <path>`；未設則整個功能靜默。 | Task 2 |
| lib/schema-redline.js：讀 `git show <base>:<path>` 與工作樹檔，解析 JSON Lines 快照（一行一欄），算出新增、刪除、修改的表與欄；快照比最新 migration 舊時標「落後」。全程不開資料庫連線。 | Task 1（解析與比對）、Task 2（git 讀取、落後、無連線） |
| 測試：一個 fixture 快照改一欄、加一表，gate 報告列出兩項；快照落後 fixture 標「落後」；80 表 fixture 在時間上限內產出 SVG；整段測試程序沒有任何 socket 連線到資料庫埠。 | Task 1（改一欄、加一表得兩項）、Task 2（落後、無 socket）；gate 報告上的顯示屬 H 組，80 表一項屬 G 組 |
