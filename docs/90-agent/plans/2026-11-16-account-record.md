---
status: design-intent
last_verified: 2026-11-16
---

# 每個 fankeel session 記下帳號 Implementation Plan

**Goal:** 每個 session 的 5h/7d 讀數和 registry 都記下它真正在用的帳號（Desktop 的 `CLAUDE_CODE_ACCOUNT_UUID` 優先），CLI 登入帳號不同時另記 `login`，花費頁在重置時間旁顯示 uuid，暱稱一次寫進重置鍵與 uuid 鍵，全站通用。
**Architecture:** 帳號來源改在兩個讀取點（`lib/live.js` 的 `sightOf` 給 registry，`hooks/pane.ts` 的 `accountFor` 給讀數）一律先讀環境變數；registry 的 `touch` 每次都查帳號，`account` 照舊只寫一次，另加 `accounts` 歷史。`lib/quota.js` 讓每個帳號多帶 `uuids`，`lib/station.js` 的 `serialize` 已經原樣把 `quota.accounts` 送上頁面，所以花費頁直接讀得到。
**Tech Stack:** Node >=22.13（`package.json:8`），沒有任何 npm 依賴；測試是 `node --test`；`hooks/pane.ts` 是 Claude Code engine 模組（TypeScript，兩格縮排、無分號）。
**Planned at:** d4206c369
**Spec:** F:/ymlab/fankeel/.fankeel/build/task-20261116T014749/design.md

## Global Constraints

- Node 版本下限 `>=22.13`，`package.json` 沒有 `dependencies`，不得新增任何套件（`package.json:7-8`）。
- `lib/` 只放可直接測的邏輯，不得 require `scripts/` 或 `hooks/`；hook 每條路徑都 exit 0，工作交給 `lib/`（`.fankeel/map.md` tree：`lib/`、`hooks/` 兩列）。
- 測試用 `node --test`，一個模組或行為一個檔；暫存目錄一律從 `tests/tmp.js` 取（`.fankeel/map.md` tree：`tests/` 列）。
- 縮排照檔案現狀：`lib/live.js`、`lib/registry.js`、`lib/quota.js`、`assets/station/days-page.js` 四格；`tests/live.test.js`、`tests/registry-sight.test.js` 兩格；`hooks/pane.ts` 兩格、無分號。
- `lib/registry.js` 有 1505 行，超過 `READ_CAP`（1500），所以 `Modify:` 寫成行號範圍；`touch` 以函式名找，不以行號找。
- registry 的 `account` 契約不變：「the account uuid the session first ran under, written once and never replaced」（`docs/90-agent/reference/registry.md:720-722`）。
- `station.accounts` 的值是 `key=name;key=name`，名字去掉 `=`、`;`、換行，最多 24 字元；花費頁用重置鍵 `<weekday> HH:MM`，進行中頁與手機用 uuid 前 8 碼小寫（`assets/station/days-page.js:667`、`assets/station/live-page.js:111-118`）。
- station 模組裡每個中文字面量都必須是某個 `loc()` 的中文，且在同模組的 `EN` 表有英文（`tests/station-module.js` 的 `stringsLeft`）。
- 實作者只跑自己的測試檔，不跑整套；整套由 build 在每組 commit 前跑 `suite.js --fast`。

## Risks

- 鄰座任務「鄰座等待」正在 land，它也改了 `lib/registry.js` 與 `lib/station.js` — 會打到 Task 2 的行號範圍 — build 開始前先在 fk/eba56fe9 把 main 併進來（等鄰座 land 後），Task 2 以 `function touch(` 找位置，再確認範圍內仍是 `sight` 那一段。
- 開發者在 Claude Desktop 裡跑測試時，`CLAUDE_CODE_ACCOUNT_UUID` 已經設好，環境變數優先後舊測試會讀到真帳號 — 打到 Task 1 — Task 1 先把 `tests/live.test.js` 與 `tests/hook-sight.test.js` 裡的子行程環境刪掉這個變數，再跑。
- `touch` 改成每次都查帳號，Desktop 分頁沒有環境變數時每個 prompt 都讀一次 Desktop store — 打到 Task 2 — Task 2 確認查帳號丟例外時 `pid`、`updated`、`used` 照寫（`tests/registry-sight.test.js` 既有的 boom 測試）。
- 花費頁帳號行的 HTML 結構改了，`tests/station-token-usd.test.js` 與 `tests/station-days-tabs.test.js` 有比對舊結構的正規式 — 打到 Task 3 — Task 3 先改這兩檔的正規式，再寫新結構。
- 未驗證：CLI 在 `/logout` + `/login` 後，同一個 process 的 hook 是否馬上讀到新帳號；本計畫不處理，`accounts` 歷史會在讀到時記下。

## Task 1: 當前帳號先讀環境變數，讀數多記 login

**Files:**
- Modify: `lib/live.js` — `sightOf` 的 `account()` 先讀 `CLAUDE_CODE_ACCOUNT_UUID`，加 `login()`
- Modify: `hooks/pane.ts` — `accountFor` 之上加 `accountsFor`，`recordLimits` 寫 `account` 與 `login`
- Read: `hooks/pane-limits.ts` — `appendRow(text, row: object)` 的形狀，不改
- Read: `lib/desktop.js` — `accountOfHost(id)`，不改
- Test: `tests/live.test.js`
- Test: `tests/limits-account.test.js`
- Test: `tests/hook-sight.test.js`

**Interfaces:**
- Consumes: `lib/registry.js` — `lib/live.js` requires it already; Task 2 changes only `touch`, which nothing in Task 1 calls
- Produces: `live.sightOf(transcript).account() → string | null`（環境變數優先，否則 Desktop 分頁的帳號，否則設定目錄的 `.claude.json`）；`live.sightOf(transcript).login() → string | null`（`.claude.json` 的帳號，與 `account()` 相同或讀不到時是 null）；limits 讀數一列 `{ ...row, account?: string, login?: string }`，寫在 `.fankeel/build/limits/<session>.jsonl`

**Dispatch:** implementer, sonnet

1. 先讓舊測試不受開發機的環境變數影響。在 `tests/live.test.js` 的 `sightOf: pid from CLAUDE_PID, NaN when unset; account reads the config dir sign-in` 測試裡，把第一行的 keys 改成：

   In `tests/live.test.js`, in the test `sightOf: pid from CLAUDE_PID, NaN when unset; account reads the config dir sign-in`, replace the `keys` line and add the delete after `delete process.env.CLAUDE_CODE_HOST_SESSION_ID;`:

   ```js
     const keys = ['CLAUDE_PID', 'CLAUDE_CONFIG_DIR', 'CLAUDE_CODE_HOST_SESSION_ID', 'CLAUDE_CODE_ACCOUNT_UUID'];
   ```

   並在 `delete process.env.CLAUDE_CODE_HOST_SESSION_ID;` 下一行加 `delete process.env.CLAUDE_CODE_ACCOUNT_UUID;`。

   In `tests/hook-sight.test.js`, in `run()`, right after `delete env.CLAUDE_CODE_HOST_SESSION_ID;`, add:

   ```js
       delete env.CLAUDE_CODE_ACCOUNT_UUID;
   ```

2. 寫會紅的測試。

   In `tests/live.test.js`, after the test that ends with `assert.equal(live.sightOf().account(), 'acct-1');`, add:

   ```js
   test('sightOf: CLAUDE_CODE_ACCOUNT_UUID is the account, and a different config dir sign-in is the login', () => {
     const keys = ['CLAUDE_CONFIG_DIR', 'CLAUDE_CODE_HOST_SESSION_ID', 'CLAUDE_CODE_ACCOUNT_UUID'];
     const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
     const dir = tmp('fankeel-sight-env-');
     fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: 'acct-cli' } }));
     try {
       delete process.env.CLAUDE_CODE_HOST_SESSION_ID;
       process.env.CLAUDE_CONFIG_DIR = dir;
       process.env.CLAUDE_CODE_ACCOUNT_UUID = 'acct-env';
       assert.equal(live.sightOf().account(), 'acct-env');
       assert.equal(live.sightOf().login(), 'acct-cli');
       process.env.CLAUDE_CODE_ACCOUNT_UUID = 'acct-cli';
       assert.equal(live.sightOf().login(), null, 'the same account is not a login of its own');
       delete process.env.CLAUDE_CODE_ACCOUNT_UUID;
       assert.equal(live.sightOf().account(), 'acct-cli');
       assert.equal(live.sightOf().login(), null);
       fs.rmSync(path.join(dir, '.claude.json'));
       process.env.CLAUDE_CODE_ACCOUNT_UUID = 'acct-env';
       assert.equal(live.sightOf().account(), 'acct-env', 'no .claude.json still leaves the env account');
       assert.equal(live.sightOf().login(), null);
     } finally {
       for (const k of keys) if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k];
     }
   });
   ```

   In `tests/limits-account.test.js`, at the end of the file, add:

   ```js
   test('CLAUDE_CODE_ACCOUNT_UUID is the row\'s account, and a different .claude.json sign-in rides along as login', async () => {
       const { recordLimits } = await pane();
       const store = { 'H/.claude.json': claude('acc-1111') };
       await recordLimits(engine(store, { HOME: 'H', CLAUDE_CODE_ACCOUNT_UUID: 'acc-9999' }), 'R', 'acct-d', live, L, {});
       const row = rowOf(store, 'acct-d');
       assert.equal(row.account, 'acc-9999');
       assert.equal(row.login, 'acc-1111');
   });

   test('the same account in the env and in .claude.json writes no login', async () => {
       const { recordLimits } = await pane();
       const store = { 'H/.claude.json': claude('acc-1111') };
       await recordLimits(engine(store, { HOME: 'H', CLAUDE_CODE_ACCOUNT_UUID: 'acc-1111' }), 'R', 'acct-e', live, L, {});
       const row = rowOf(store, 'acct-e');
       assert.equal(row.account, 'acc-1111');
       assert.equal('login' in row, false);
   });

   test('the env account with no .claude.json anywhere is the account, with no login', async () => {
       const { recordLimits } = await pane();
       const store = {};
       await recordLimits(engine(store, { HOME: 'H', CLAUDE_CODE_ACCOUNT_UUID: 'acc-9999' }), 'R', 'acct-f', live, L, {});
       const row = rowOf(store, 'acct-f');
       assert.equal(row.account, 'acc-9999');
       assert.equal('login' in row, false);
   });
   ```

3. 跑它們，看到紅：

   ```
   node --test tests/live.test.js tests/limits-account.test.js tests/hook-sight.test.js
   ```

   預期 `sightOf().login is not a function`，以及 `acct-d` 的 `account` 是 `acc-1111`、不是 `acc-9999`。

4. Write the implementation in `lib/live.js`. In `lib/live.js`, replace the whole `sightOf` function and the comment above it with:

   ```js
   // The account this session runs on (account-record design §1): CLAUDE_CODE_ACCOUNT_UUID
   // first — Claude Desktop sets it for the account the tab really uses — else the
   // Desktop store's folder for a Desktop tab, else the config dir's sign-in. Null
   // when none reads.
   function currentAccount() {
       const env = process.env.CLAUDE_CODE_ACCOUNT_UUID;
       if (typeof env === 'string' && env) return env;
       const host = liveHostId();
       return host ? require('./desktop.js').accountOfHost(host) : accountOf(liveConfigDir());
   }

   // What a hook hands `registry.touch` as `sight`: its own pid, the `.key` file
   // name beside it, and two lookups — `account`, the account it runs on
   // (currentAccount), and `login`, the config dir's sign-in when that is another
   // account, else null. touch records only `account`; `login` is for the reader
   // that wants both.
   function sightOf(transcript) {
       const pid = Number(process.env.CLAUDE_PID);
       return {
           pid,
           key: keyOf(liveConfigDir(), pid),
           transcript: typeof transcript === 'string' ? transcript : '',
           account: currentAccount,
           login: () => {
               const cli = accountOf(liveConfigDir());
               return cli && cli !== currentAccount() ? cli : null;
           },
       };
   }
   ```

5. Write the implementation in `hooks/pane.ts`. In `hooks/pane.ts`, directly below the closing brace of `async function accountFor(...)`, add:

   ```ts
   // account-record design §1: the account is CLAUDE_CODE_ACCOUNT_UUID when the engine has it
   // (Claude Desktop sets it), else the .claude.json sign-in accountFor reads; `login` is that
   // sign-in only when it names another account. Either one null when nothing reads.
   async function accountsFor($: EngineInterface, entry: Entry): Promise<{ account: string | null; login: string | null }> {
     let env = ''
     try {
       env = String((await $.env.get('CLAUDE_CODE_ACCOUNT_UUID')) || '')
     } catch (err) {
       env = ''
     }
     const signIn = await accountFor($, entry)
     const account = env || signIn
     return { account: account || null, login: signIn && signIn !== account ? signIn : null }
   }
   ```

   In `hooks/pane.ts`, in `recordLimits`, replace these two lines:

   ```ts
       const account = await accountFor($, entry)
       await $.fs.write(file, appendRow(text, account ? { ...next.row, account } : next.row))
   ```

   with, in `hooks/pane.ts`:

   ```ts
       const { account, login } = await accountsFor($, entry)
       await $.fs.write(file, appendRow(text, { ...next.row, ...(account ? { account } : {}), ...(login ? { login } : {}) }))
   ```

6. 再跑一次，全綠：

   ```
   node --test tests/live.test.js tests/limits-account.test.js tests/hook-sight.test.js
   ```

7. Commit 由 build 的 session 代做；回報改了哪些檔與測試輸出。

## Task 2: registry 記下帳號歷史 accounts

**Files:**
- Modify: `lib/registry.js:515-560` — `touch` 每次查帳號，`account` 只寫一次，`accounts` 有變才追加，最多 10 筆
- Modify: `docs/90-agent/reference/registry.md` — `accounts` 與 limits 讀數 `login` 的契約
- Test: `tests/registry-sight.test.js`

**Interfaces:**
- Consumes: `lib/live.js` — `lib/registry.js` requires it already; Task 1 changes only `sightOf`, which `touch` reads as a plain `sight` object（`sight.account` 可以是字串或函式，這是既有形狀）
- Produces: registry 欄位 `accounts: [[string /* ISO time */, string /* account uuid */], …]`，最多 `ACCOUNTS_CAP` = 10 筆、最舊的先丟

**Dispatch:** implementer, sonnet

1. 改寫會變紅的舊測試，並加新測試。

   In `tests/registry-sight.test.js`, replace the whole test `touch sight: a function account is not called once the entry has one, and an empty result writes nothing` with:

   ```js
   test('touch sight: the account is looked up on every touch, kept once known, and an empty result writes nothing', () => {
     const root = seeded();
     registry.touch(root, SID, undefined, undefined, { pid: 1, account: () => '' });
     assert.equal(read(root).account, undefined);
     assert.equal(read(root).accounts, undefined);
     registry.touch(root, SID, undefined, undefined, { account: () => 'A' });
     let called = 0;
     registry.touch(root, SID, undefined, undefined, { account: () => { called++; return 'B'; } });
     assert.equal(called, 1);
     assert.equal(read(root).account, 'A');
   });

   test('touch sight: accounts gains [at, uuid] only when the account differs from its last entry, ten at most', () => {
     const root = seeded();
     registry.touch(root, SID, undefined, undefined, { account: 'A' });
     registry.touch(root, SID, undefined, undefined, { account: 'A' });
     registry.touch(root, SID, undefined, undefined, { account: 'B' });
     let d = read(root);
     assert.equal(d.account, 'A');
     assert.deepEqual(d.accounts.map((p) => p[1]), ['A', 'B']);
     assert.ok(d.accounts.every((p) => Number.isFinite(Date.parse(p[0]))));
     for (let i = 0; i < 12; i++) registry.touch(root, SID, undefined, undefined, { account: 'U' + i });
     d = read(root);
     assert.equal(d.accounts.length, 10);
     assert.deepEqual([d.accounts[0][1], d.accounts[9][1]], ['U2', 'U11']);
     assert.equal(d.account, 'A', 'account stays the first one');
   });
   ```

2. 跑它，看到紅：

   ```
   node --test tests/registry-sight.test.js
   ```

   預期 `called` 是 0 而不是 1，以及 `d.accounts` 是 undefined。

3. Write the implementation in `lib/registry.js`. In `lib/registry.js`, directly above `function touch(projectRoot, sessionId, used, machine, sight) {`, add:

   ```js
   // How many account changes `accounts` keeps (account-record design §2); the oldest goes first.
   const ACCOUNTS_CAP = 10;
   ```

   In `lib/registry.js`, inside `touch`, replace the block that starts `if (typeof data.account !== 'string' || !data.account) {` and ends at its closing brace (the one holding `let account;` and the `try … catch`) with:

   ```js
               // The account is looked up on every touch (account-record design §2):
               // `account` stays the first one seen, and `accounts` gains a
               // [time, uuid] pair each time the lookup names another account than
               // its last pair, ACCOUNTS_CAP at most.
               let account;
               try {
                   account = typeof sight.account === 'function' ? sight.account() : sight.account;
               } catch (e) {
                   // a failed lookup must not cost the touch its pid, clock and `used`
               }
               if (typeof account === 'string' && account) {
                   if (typeof data.account !== 'string' || !data.account) data.account = account;
                   const seen = Array.isArray(data.accounts) ? data.accounts.filter((p) => Array.isArray(p) && p.length === 2) : [];
                   const last = seen.length ? seen[seen.length - 1][1] : null;
                   if (account !== last) data.accounts = seen.concat([[new Date().toISOString(), account]]).slice(-ACCOUNTS_CAP);
               }
   ```

   In `lib/registry.js`, in the comment at the top of `touch` that ends `A function is called only when there is none to keep, so a hook pays the lookup once per session.`, replace those last two sentences with:

   ```js
           // after its config dir signs in to another. The lookup runs on every
           // touch so `accounts` sees a change of account (account-record design §2).
   ```

4. Write the contract in `docs/90-agent/reference/registry.md`. In `docs/90-agent/reference/registry.md`, after the sentence ending `the station labels a stopped session with it. The station reads both and never writes either.`, add a new paragraph:

   ```md
   `accounts` is the same hook's record of which account the session ran under
   over time: `[[<ISO time>, <account uuid>], …]`, one pair appended each time
   the touch's lookup names another account than the last pair, the ten newest
   kept. The lookup takes `CLAUDE_CODE_ACCOUNT_UUID` first (Claude Desktop sets
   it), then the Desktop store, then the config dir's `.claude.json`
   (`lib/live.js` `currentAccount`). Each 5h/7d reading in
   `.fankeel/build/limits/<session>.jsonl` carries the same account as
   `account`, and `login` beside it when the `.claude.json` sign-in is another
   account (`hooks/pane.ts` `accountsFor`); either is left out when it cannot be
   read.
   ```

5. 再跑一次，全綠：

   ```
   node --test tests/registry-sight.test.js
   ```

6. Commit 由 build 的 session 代做；回報改了哪些檔與測試輸出。

## Task 3: 花費頁帳號行顯示 uuid，暱稱寫進兩種鍵

**Files:**
- Modify: `lib/quota.js` — `accountsOf` 每個帳號多 `uuids`，`quotaOf` 帶上
- Modify: `assets/station/days-page.js` — 帳號行改成名字行加「重置 · uuid」小字，改名框上方有標籤，`saveName` 同時寫 uuid 鍵
- Modify: `assets/station/days-page.css` — 照 mockup 的帳號行樣式
- Read: `assets/station/live-page.js` — 進行中頁的 `acctNames` 用 uuid 前 8 碼查名字，不改
- Read: `lib/station.js` — `serialize` 已把 `quota.accounts` 原樣送上頁面（`quota: { accounts: q.accounts }`），不改
- Read: `tests/station-module.js` — `page()` 測試骨架，不改
- Test: `tests/account-record.test.js`
- Test: `tests/station-token-usd.test.js`
- Test: `tests/station-days-tabs.test.js`

**Interfaces:**
- Consumes: none（讀數的 `account` 欄位是既有的）
- Produces: `quota.accountsOf(rows).accounts[i].uuids → string[]`（這個 7d 重置鍵一起出現過的帳號 uuid，次數多的在前，同次數依字母）；`quota.quotaOf(roots, now).accounts[i].uuids → string[]`；花費頁帳號行 `<small class="ova-id">週五 12:00 重置 · <span class="ova-uid">904971ae</span></small>`

**Flows:** F1, F2

**Dispatch:** implementer, sonnet

1. 先把舊結構的正規式改成新結構。

   In `tests/station-token-usd.test.js`, replace every occurrence (each regex appears more than once: `工作帳號` at lines 149 and 273, `個人` at 171 and 298, `19:00 帳號` at 290; search the file, not one line) of `/<\/i>工作帳號 \$8\.30<\/span>/` with `/<span class="ova-name" dir="auto">工作帳號<\/span><span class="ova-usd">\$8\.30<\/span>/`, replace `/<\/i>個人 \$1\.40<\/span>/` with `/<span class="ova-name" dir="auto">個人<\/span><span class="ova-usd">\$1\.40<\/span>/`, and replace `/<\/i>19:00 帳號 \$1\.40<\/span>/` with `/<span class="ova-name" dir="auto">19:00 帳號<\/span><span class="ova-usd">\$1\.40<\/span>/`. In the same file, in the CSS class list of the test `every string has English, and the new classes have rules in days-page.css`, add `'.ova-acc', '.ova-id', '.ova-uid'` after `'.ova-said'`.

   In `tests/station-days-tabs.test.js`, replace the line:

   ```js
       assert.match(split, /04:00 帳號 \$4\.00.*19:00 帳號 \$2\.00.*未知 \$0\.50/);
   ```

   with, in `tests/station-days-tabs.test.js`:

   ```js
       assert.match(split.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), /04:00 帳號 \$4\.00.*19:00 帳號 \$2\.00.*未知 \$0\.50/);
   ```

   and replace the line, in `tests/station-days-tabs.test.js`:

   ```js
       const sw = [...split.matchAll(/<span><i class="sw" style="background:([^"]+)"><\/i>([^<]+?) \$/g)].map((m) => [m[2], m[1]]);
   ```

   with, in `tests/station-days-tabs.test.js`:

   ```js
       const sw = [...split.matchAll(/<i class="sw" style="background:([^"]+)"><\/i><span class="ova-name" dir="auto">([^<]+)<\/span>/g)].map((m) => [m[2], m[1]]);
   ```

   In `tests/station-days-tabs.test.js`, also replace these three lines (lines 101, 102 and 203 at d4206c369):

   ```js
       assert.match(ov, /<\/i>19:00 帳號 \$2\.00 估<\/span>/);
       assert.match(ov, /<\/i>04:00 帳號 \$4\.00<\/span>/);
       assert.match(head, /04:00 帳號 \$4\.00/);
   ```

   with, in `tests/station-days-tabs.test.js`:

   ```js
       assert.match(ov, /<span class="ova-name" dir="auto">19:00 帳號<\/span><span class="ova-usd">\$2\.00 估<\/span>/);
       assert.match(ov, /<span class="ova-name" dir="auto">04:00 帳號<\/span><span class="ova-usd">\$4\.00<\/span>/);
       assert.match(head.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), /04:00 帳號 \$4\.00/);
   ```

2. 寫會紅的新測試。

   Write `tests/account-record.test.js`:

   ```js
   'use strict';
   // account-record design §3 and §4 (docs/90-agent/plans/2026-11-16-account-record.md Task 3):
   // each account carries the uuids its 7d reset was read with, the 花費 overview shows the
   // first eight of each beside the reset, and a name given there is written under the reset
   // key and each uuid's first eight, so 進行中's badge shows the same name.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const quota = require('../lib/quota.js');
   const tmp = require('./tmp.js');
   const { page } = require('./station-module.js');

   const A = '904971ae-67f6-40eb-839b-7a71c3008edd';
   const B = '1e4feb89-d534-453c-933a-d6fdfabaec86';
   const FRI = new Date(2026, 10, 20, 12, 0, 0).getTime(); // a Friday 12:00
   const THU = new Date(2026, 10, 19, 19, 0, 0).getTime(); // a Thursday 19:00

   test('accountsOf lists the uuids each 7d reset was read with, most readings first', () => {
       const at = new Date(2026, 10, 16, 9, 0).getTime();
       const r = (m, session, account, sevenResets) => ({ at: at + m * 60e3, session, account, five: 1, fiveResets: null, seven: 10 + m, sevenResets });
       const { accounts } = quota.accountsOf([r(0, 's1', B, FRI), r(1, 's1', A, FRI), r(2, 's2', A, FRI), r(3, 's3', null, FRI), r(4, 's4', null, THU)]);
       assert.deepEqual(accounts.map((a) => [a.key, a.uuids]), [['4 19:00', []], ['5 12:00', [A, B]]]);
   });

   test('quotaOf carries each account\'s uuids to the page', () => {
       const root = tmp('fankeel-account-record-');
       const dir = path.join(root, '.fankeel', 'build', 'limits');
       fs.mkdirSync(dir, { recursive: true });
       const line = (m, account, reset) => JSON.stringify(Object.assign({ at: new Date(2026, 10, 16, 9, m).toISOString(), task: 'x', stage: 'build', five: 10,
           fiveResets: new Date(2026, 10, 16, 12, 0).toISOString(), seven: 20 + m, sevenResets: new Date(reset).toISOString() }, account ? { account } : {})) + '\n';
       fs.writeFileSync(path.join(dir, 's1.jsonl'), line(0, A, FRI) + line(1, A, FRI));
       fs.writeFileSync(path.join(dir, 's2.jsonl'), line(2, null, THU));
       const q = quota.quotaOf([root], new Date(2026, 10, 16, 10, 0).getTime());
       assert.deepEqual(q.accounts.map((a) => [a.key, a.uuids]), [['4 19:00', []], ['5 12:00', [A]]]);
   });

   const NOW = new Date(2026, 9, 30, 12).getTime();
   const tokens = { input: 0, output: 50000, cacheRead: 0, cacheWrite1h: 0, cacheWrite5m: 0 };
   const cost = { input: 0, output: 1, cacheRead: 0, cacheWrite1h: 0, cacheWrite5m: 0 };
   const sess = (id, account) => ({ id, root: 'F:\\ws', project: 'ws', pkey: 'F:\\ws/ws', task: id, state: 'down', account,
       started: new Date(NOW - 3 * 3600e3).toISOString(), updated: new Date(NOW - 2 * 3600e3).toISOString(),
       days: [{ day: '2026-10-30', stage: 'build', model: 'claude-opus-5-5', who: 'main', type: null, tokens, cost, usd: 1 }], spans: [], segments: [], bins: [] });
   const ACCOUNTS = [{ key: '4 19:00', wd: 4, hm: '19:00', uuids: [], span: null, forecast: null, steps7: [], windows: [] },
       { key: '5 12:00', wd: 5, hm: '12:00', uuids: [A, B], span: null, forecast: null, steps7: [], windows: [] }];
   const pending = () => new Promise(() => {});
   const overview = (html) => html.slice(html.indexOf('data-panel="overview"'), html.indexOf('data-panel="quota7"'));
   function boot(more, extra) {
       const { V, M } = page([], Object.assign({ generatedAt: new Date(NOW).toISOString(), sessions: [sess('s1', '5 12:00'), sess('s2', '4 19:00')], quota: { accounts: ACCOUNTS } }, more), extra);
       const ctx = V.daysCtx();
       ctx.draw = () => {};
       return { D: M['days-page.js'], ctx };
   }
   const UID = (u) => '<span class="ova-uid" title="帳號 uuid 的前 8 碼">' + u + '</span>';

   test('the overview\'s account line shows the reset and the first eight of every uuid, the reset alone when there is none', () => {
       const { D, ctx } = boot({ serve: true });
       const ov = overview(D.page({ view: 'days', day: null }, ctx));
       assert.ok(ov.includes('<small class="ova-id">週五 12:00 重置<span class="ova-sep" aria-hidden="true"> · </span>' + UID('904971ae') + ' / ' + UID('1e4feb89') + '</small>'), ov);
       assert.ok(ov.includes('<small class="ova-id">週四 19:00 重置</small>'), ov);
       assert.match(ov, /data-action="rename-account"/);
   });

   test('a name given on 花費 is written under the reset key and each uuid\'s first eight, and clearing it clears all three', async () => {
       const calls = [];
       const fetch = (url, init) => { if (url !== 'profile') return pending(); calls.push(new URLSearchParams(String(init.body)).get('value')); return Promise.resolve({ ok: true }); };
       const { D, ctx } = boot({ serve: true, nonce: 'n1' }, { fetch });
       D.page({ view: 'days', day: null }, ctx);
       await D.rename('5 12:00', '我的 Max', ctx);
       assert.deepEqual(calls, ['5 12:00=我的 Max;904971ae=我的 Max;1e4feb89=我的 Max']);
       await D.rename('5 12:00', '', ctx);
       assert.deepEqual(calls.slice(1), ['']);
   });

   test('a name set under a uuid alone labels its account on 花費 too', () => {
       const prof = { machine: { values: { 'station.accounts': '904971ae=工作' }, sources: {}, unreadable: [] }, projects: {} };
       const { D, ctx } = boot({ serve: true, profiles: prof });
       const ov = overview(D.page({ view: 'days', day: null }, ctx));
       assert.match(ov, /<span class="ova-name" dir="auto">工作<\/span>/);
   });

   test('進行中 names the session by the name 花費 wrote, found by the uuid', async () => {
       const fetch = (url) => (url === 'profile' ? Promise.resolve({ ok: true }) : pending());
       const { D, ctx } = boot({ serve: true, nonce: 'n1' }, { fetch });
       D.page({ view: 'days', day: null }, ctx);
       await D.rename('5 12:00', '我的 Max', ctx);
       const value = ctx.S.profiles.machine.values['station.accounts'];
       const el = () => ({ innerHTML: '', textContent: '', className: '', title: '', addEventListener() {} });
       const document = { getElementById: el, createElement: el, head: { appendChild() {} }, querySelectorAll: () => [], querySelector: () => null, activeElement: null, addEventListener() {} };
       const { win } = page(['tip.js', 'live-page.js'], {}, { document });
       const live = { id: 'aaaa0001', root: 'F:\\w', project: 'app', pkey: 'F:\\w/app', task: 'Task', route: ['survey', 'build'], stage: 'build',
           state: 'live', started: new Date(NOW - 3600e3).toISOString(), updated: new Date(NOW - 300e3).toISOString(), usd: 0, agentUsd: 0, gateAt: null, accountId: A };
       const html = win.FK_LIVE.page({ sessions: [live], unregistered: [], profiles: { machine: { values: { 'station.accounts': value }, sources: {}, unreadable: [] }, projects: {} } },
           { names: {}, now: NOW, redraw() {} });
       assert.match(html, /<span class="lv-acct-n" dir="auto">我的 Max<\/span>/);
   });
   ```

3. 跑它們，看到紅：

   ```
   node --test tests/account-record.test.js tests/station-token-usd.test.js tests/station-days-tabs.test.js
   ```

   預期 `uuids` 是 undefined、`ova-id` 找不到，以及寫入值只有 `5 12:00=我的 Max`。

4. Write the implementation in `lib/quota.js`. In `lib/quota.js`, in `accountsOf`, directly above `const accounts = [...keyed.keys()].sort().map((key) => ({`, add:

   ```js
       // account-record design §3: the uuids each reset key was read with, from the
       // readings that carry both, most readings first and then by name.
       const uuidsAt = new Map();
       for (const r of rows) {
           if (!r.account || r.sevenResets === null) continue;
           const key = resetKey(r.sevenResets);
           if (!uuidsAt.has(key)) uuidsAt.set(key, new Map());
           tally(uuidsAt.get(key), r.account);
       }
       const order = (m) => [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map((e) => e[0]);
   ```

   In `lib/quota.js`, in the same `accounts` map, replace:

   ```js
           key, wd: Number(key.split(' ')[0]), hm: key.split(' ')[1],
   ```

   with, in `lib/quota.js`:

   ```js
           key, wd: Number(key.split(' ')[0]), hm: key.split(' ')[1], uuids: uuidsAt.has(key) ? order(uuidsAt.get(key)) : [],
   ```

   In `lib/quota.js`, in `quotaOf`, replace `return { key: a.key, wd: a.wd, hm: a.hm, steps7,` with `return { key: a.key, wd: a.wd, hm: a.hm, uuids: a.uuids, steps7,`.

5. Write the page change in `assets/station/days-page.js`. In `assets/station/days-page.js`, in the `EN` table, directly after the `'q.renameIn'` line, add:

   ```js
           'q.uidTip': 'The first eight characters of the account uuid',
           'q.renameKeys': 'Enter saves · Esc cancels · empty goes back to {name}',
   ```

   In `assets/station/days-page.js`, replace the line `function customName(key) { var m = accNames(C && C.S); return has(m, key) ? m[key] : ''; }` with:

   ```js
       // An account as the page carries it (lib/quota.js quotaOf), and the first eight of
       // each uuid it was read with: the key 進行中 and the phone name an account by.
       function accOf(key) {
           var all = (C && C.S && C.S.quota && C.S.quota.accounts) || [];
           return all.filter(function (x) { return x.key === key; })[0] || null;
       }
       function uid8s(key) {
           var a = accOf(key);
           return (a && Array.isArray(a.uuids) ? a.uuids : []).map(function (u) { return String(u).slice(0, 8).toLowerCase(); })
               .filter(function (u, i, all) { return /^[0-9a-f]{8}$/.test(u) && all.indexOf(u) === i; });
       }
       // The reset key's name first, else a name one of its uuids was given (account-record design §3).
       function customName(key) {
           var m = accNames(C && C.S);
           if (has(m, key)) return m[key];
           var hit = uid8s(key).filter(function (u) { return has(m, u); })[0];
           return hit ? m[hit] : '';
       }
   ```

   In `assets/station/days-page.js`, replace the whole `renameBtn` and `renameHtml` functions with:

   ```js
       function renameBtn(k) {
           if (!C.S.serve || k === 'unknown') return '';
           var label = C.H.esc(loc('q.renameAcc', '重新命名 {name}', { name: accShort(k) }));
           return '<button type="button" class="ova-ren" data-ren="' + C.H.esc(k) + '" data-action="rename-account" aria-label="' + label + '" title="' + label + '">' + PENCIL + '</button>';
       }
       // The small line under an account's name (account-record design §3): its 7d reset,
       // then the first eight of every uuid it was read with; the reset alone when none.
       function idLine(k) {
           var H = C.H, a = accOf(k);
           if (!a) return '';
           var tip = H.esc(loc('q.uidTip', '帳號 uuid 的前 8 碼'));
           var ids = uid8s(k).map(function (u) { return '<span class="ova-uid" title="' + tip + '">' + u + '</span>'; }).join(' / ');
           return H.esc(resetName(a)) + (ids ? '<span class="ova-sep" aria-hidden="true"> · </span>' + ids : '');
       }
       function accHtml(k, color, name, usd) {
           var id = idLine(k);
           return '<span class="ova-acc"><span class="ova-l1"><span class="ova-nm"><i class="sw" style="background:' + color + '"></i><span class="ova-name" dir="auto">'
               + C.H.esc(name) + '</span><span class="ova-usd">' + usd + '</span></span>' + renameBtn(k) + '</span>'
               + (id ? '<small class="ova-id">' + id + '</small>' : '') + '</span>';
       }
       // The rename box keeps its reset · uuid line as a visible label above it (mockup review).
       function renameHtml(k, color) {
           var H = C.H, id = idLine(k), inId = 'ova-in-' + String(k).replace(/[^0-9A-Za-z]/g, '');
           return '<span class="ova-acc ova-editing">' + (id ? '<label class="ova-id" for="' + inId + '">' + id + '</label>' : '')
               + '<span class="ova-l1 ova-edit"><i class="sw" style="background:' + color + '"></i><input class="ova-in" data-ren-in="' + H.esc(k) + '" maxlength="24" value="' + H.esc(renameVal)
               + '" id="' + inId + '" enterkeyhint="done" autocomplete="off" aria-describedby="' + inId + '-k" aria-label="'
               + H.esc(loc('q.renameIn', '帳號名稱（{reset}）；Enter 存，Esc 取消，清空改回 {name}', { reset: resetOf(k), name: defaultShort(k) })) + '"></span>'
               + '<small class="ova-keys" id="' + inId + '-k">' + H.esc(loc('q.renameKeys', 'Enter 存 · Esc 取消 · 清空改回 {name}', { name: defaultShort(k) })) + '</small></span>';
       }
   ```

   In `assets/station/days-page.js`, in `saveName`, replace:

   ```js
           var S = C.S, m = accNames(S), before = has(m, k) ? m[k] : '';
   ```

   with, in `assets/station/days-page.js`:

   ```js
           var S = C.S, m = accNames(S), before = customName(k);
   ```

   and replace, in `assets/station/days-page.js`:

   ```js
           if (name) m[k] = name; else delete m[k];
   ```

   with, in `assets/station/days-page.js`:

   ```js
           // Both kinds of key at once (account-record design §3): the reset key for this page,
           // each uuid's first eight for 進行中 and the phone, so one name reads the same everywhere.
           [k].concat(uid8s(k)).forEach(function (x) { if (name) m[x] = name; else delete m[x]; });
   ```

   In `assets/station/days-page.js`, in `overviewHtml`, replace:

   ```js
                   return '<span><i class="sw" style="background:' + color + '"></i>' + H.esc(names[k]) + ' ' + H.usd(sums[k], true) + mark(k) + '</span>' + renameBtn(k);
   ```

   with, in `assets/station/days-page.js`:

   ```js
                   return accHtml(k, color, names[k], H.usd(sums[k], true) + mark(k));
   ```

6. Write the styles in `assets/station/days-page.css`. In `assets/station/days-page.css`, at the end of the file, add:

   ```css
   /* the account line (account-record design §3, mockup .fankeel/build/2026-11-16-account-record/mockup.html):
      each account is its name line over a smaller reset · uuid line */
   .ovsplit{align-items:flex-start;gap:4px 8px}
   .ovsplit>.dot{height:28px;line-height:28px}
   .ovsplit>.ova-acc{display:inline-flex;flex-direction:column;align-items:flex-start;gap:0;white-space:normal;min-width:0;max-width:100%}
   .ova-l1{display:flex;align-items:flex-start;gap:4px;min-width:0;max-width:100%}
   .ova-nm{display:flex;align-items:flex-start;gap:8px;min-width:0;padding-top:4px;line-height:20px;color:var(--ink2)}
   .ova-nm .sw{margin-top:4px;flex-shrink:0}
   .ova-name{min-width:0;overflow-wrap:anywhere}
   .ova-usd{flex-shrink:0;white-space:nowrap;margin-inline-start:4px}
   .ova-l1 .ova-ren{flex-shrink:0;touch-action:manipulation}
   .ova-id{display:block;margin-top:-4px;padding-inline-start:18px;font-size:12px;line-height:18px;color:var(--muted);overflow-wrap:anywhere}
   .ova-uid{font-family:var(--f-mono);font-size:12px}
   .ova-editing>.ova-id{margin:0 0 4px}
   .ova-editing .sw{margin-top:8px}
   .ova-keys{display:block;margin-top:4px;padding-inline-start:18px;font-size:12px;line-height:18px;color:var(--muted)}
   @media (pointer:coarse){.ova-in{font-size:16px;height:44px}}
   @media (max-width:720px){.ovsplit>.dot{display:none}.ovsplit{flex-direction:column;gap:4px}}
   ```

7. 再跑一次，全綠：

   ```
   node --test tests/account-record.test.js tests/station-token-usd.test.js tests/station-days-tabs.test.js
   ```

8. Commit 由 build 的 session 代做；回報改了哪些檔與測試輸出。

## Coverage

| promise | task |
|---|---|
| 「當前帳號」先讀環境變數 `CLAUDE_CODE_ACCOUNT_UUID`（Desktop 會設，這個 session 實測是 904971ae），沒有才走現在的路 | Task 1 |
| 另外讀 `.claude.json` 的 `oauthAccount.accountUuid` 當「CLI 登入帳號」；跟當前帳號不同時才記成 `login`，相同或讀不到就不寫。 | Task 1 |
| 任何一個讀不到就留空，照常寫其他欄位（使用者說抓不到沒關係）。 | Task 1（讀數），Task 2（registry） |
| 5h/7d 每一筆讀數（`.fankeel/build/limits/<session>.jsonl`）：`account` 改成第 1 節的當前帳號，不同時多一個 `login`。 | Task 1 |
| registry：`account` 照舊是首見帳號、不覆寫（`registry.md` 契約不變）；新增 `accounts: [[時間, uuid], …]` | Task 2 |
| 不另開檔、不加 profile 鍵。 | Task 1、Task 2、Task 3（都只改既有檔與既有 `station.accounts` 鍵） |
| `lib/quota.js` accountsOf 每個帳號（以 7d 重置為鍵）多回傳 `uuids` | Task 3 |
| 花費頁 總覽帳號行在名字下加一行小字「週五 12:00 重置 · 904971ae」；兩個 uuid 都列，沒有就只寫重置時間。 | Task 3 |
| 取暱稱時同時寫兩種鍵：重置時間鍵和每個 uuid 前 8 碼，所以進行中頁和手機的帳號標記（已用 uuid 前 8 碼查名字）不改程式就顯示同一個名字。清空名字時兩種鍵一起清。 | Task 3 |
| `sightOf` 在 env=X、`.claude.json`=Y 時回傳 account X、login Y（現在回 Y，會紅）。 | Task 1 |
| `touch` 兩次、帳號不同：`account` 是第一個，`accounts` 兩筆（現在沒有這個欄位，會紅）。 | Task 2 |
| `accountsOf` 回傳每個鍵的 `uuids`（會紅）。 | Task 3 |
| 成品檢查：同一個 `station.accounts` 值，花費頁帳號行和進行中頁標記顯示同一個名字。 | Task 3 |
| mockup：`.fankeel/build/2026-11-16-account-record/mockup.html`。審查記錄在 `mockup-review.md` | Task 3（帳號行、改名框標籤在上、提示列照 mockup） |
| 鉛筆按鈕維持只有圖示，加上 aria-label 和 title。這是 station 現有的做法，所以不改。 | Task 3（`renameBtn` 保留 aria-label 與 title） |
| 「未知」帳號不能改名，因為它沒有重置時間，也沒有 uuid。 | Task 3（`renameBtn` 對 `unknown` 回空字串，照舊） |
| 路線加了 plan，因為 A 組（`lib/live.js`、`lib/registry.js`、`hooks/pane.ts`）和 B 組 | struck — 這是路線的決定，本計畫就是它的結果，沒有程式要寫 |
| 鄰座的「鄰座等待」任務也改了 `lib/registry.js` 和 `lib/station.js`，所以 build 前要先把 main 併進來。 | struck — 由 build 的 session 在派工前做（Risks 第一條）；本計畫的 Task 3 不改 `lib/station.js`，只讀 |
