---
status: design-intent
last_verified: 2026-11-07
---

# station 花費與計時測試 Implementation Plan

**Goal:** 讓 CLI 2.1.319 的 session 在站台上算得出花費，並讓三條 station 計時測試在整套並行時不再紅、單跑時 200 ms 的檢查仍有效。
**Architecture:** station-77 不猜 2.1.319 把對話紀錄放哪：hook 每次 payload 都帶 `transcript_path`，改由 `touch` 把它寫進登錄項（`data.transcript`），`lib/detail.js` 在 `projects/` 索引找不到時改讀這個路徑，用量照舊從 `lib/usage.js` 的 `summarise` 算出。test-20 的三條測試改用同伺服器上的「對照請求」決定上限（`max(200, 25 × 對照)`），並把測試用的 HTTP 請求改成不共用連線。
**Tech Stack:** Node `>=22.13`，`node --test`，無相依套件；`lib/` 純函式、`hooks/` 一律 exit 0。
**Spec:** `../records/task-20261107T032623/survey.md`

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js`（快照 HEAD 969ba5d9e：1787 份 markdown、6 份 planned 未建、456 份 retired、320 份 undeclared）、`CONTRIBUTING.md`（本 repo 沒有 `CLAUDE.md`、也沒有 `AGENTS.md`）與 `package.json` 取出：

- `package.json`：`"version": "0.177.0"`、`"engines": { "node": ">=22.13" }`、`"private": true`，沒有 dependencies 欄，不得新增相依套件。
- 測試指令：`npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；`npm run test:fast` 加 `--test-skip-pattern=@slow`。
- 整套要跑時：`FANKEEL_BROWSER` 設為 chrome.exe 全路徑並帶 `--session`，否則整套會失敗或靜默不跑。
- CONTRIBUTING「Core logic」：`lib/*.js` 是純函式、直接測；`lib/` 不得反向 require `scripts/` 或 `hooks/`。
- CONTRIBUTING「Hooks」：每個 hook 在每條路徑（含自己的錯誤）都 exit `0`。
- CONTRIBUTING「Tests」：`node --test`；每個 export 的名字都要有 importer；新檔要先 `git add`，`tests/source.test.js` 才看得到。
- 縮排沿用各檔既有的：`lib/`、`hooks/` 與 `tests/station-*.test.js` 是 4 空格，`tests/registry-sight.test.js`、`tests/live.test.js` 是 2 空格。
- Commit 訊息格式 `type: message`（例 `docs: …`、`chore: …`），結尾加 `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`。
- 每次 fankeel 變更都要發版：bug fix 升 patch、功能升 minor、major 不動；改了程式碼就跑整套，commit 後更新 plugin。
- 計時測試現況：`tests/station-focus-route.test.js:56` 與 `tests/station-focus-page.test.js:182` 的上限是 `ms < 200`；`@slow` 是 `--test-skip-pattern` 認的測試名後綴。

## Risks

- 無法在這台機器取得 2.1.319 的對話紀錄——`~/.claude/projects/` 下所有 `.jsonl` 的 `version` 都是 2.1.317 或更舊，`sessions/` 下只有 `<pid>.<hash>.key`——所以「2.1.319 把紀錄寫在哪、欄位長什麼樣」只能由 Task 7 的真機驗證確認 — Task 3、Task 7 — Task 7 先看登錄項的 `transcript` 指到的檔存不存在，若不存在則本計畫只能做到把路徑記下來，要回頭開新條目查「2.1.319 根本不寫紀錄」。
- `transcript_path` 若指到不在 `projects/` 底下的檔，`sessionDirOf` 推出的 agent 目錄可能不對 — Task 3 — 先確認 `usage.sessionDirOf` 對任意路徑不丟例外，只回 null。
- `lib/station.js` 的 `rowKeyOf` 只認 `projects/` 索引裡的紀錄；紀錄在別處時，列的快取鍵不隨紀錄變動 — Task 3 — 本計畫只動 `lib/detail.js`，快取鍵的缺口寫進 Task 3 的測試註解，不在此修。
- 整套裡慢的真正原因（首次載入、port 或檔案競爭）沒有量過，只從測試碼推論 — Task 4、Task 5 — Task 5 第一步先在整套負載下重現並印出對照請求的毫秒數，再改檔。
- ECONNRESET 的根因推論是「全域 agent 預設 keep-alive，沿用的 socket 在負載下被伺服器那端關掉」 — Task 6 — 改 `agent: false` 後仍有 reset，就要查 `s.close()` 的順序而不是再放寬。

## Task 1: touch 把 transcript 路徑記進登錄項

**Files:**
- Modify: `lib/registry.js:463-490` — `touch` 的 `sight` 多收 `transcript`，寫入 `data.transcript`
- Modify: `lib/live.js:230-245` — `sightOf(transcript)` 把路徑放進回傳物件
- Test: `tests/registry-sight.test.js`
- Test: `tests/live.test.js`

**Interfaces:**
- Consumes: none
- Produces: `live.sightOf(transcript?: string) → { pid, key, account, transcript }`（`transcript` 非字串時為 `''`）；`registry.touch(root, id, used, machine, sight)` 在 `sight.transcript` 為非空字串時寫 `data.transcript`，每次覆蓋為最新值，空字串不寫。

**Dispatch:** implementer, sonnet — 兩處小改動，程式碼已在計畫裡，加上測試。

- [ ] **Step 1: 寫失敗的測試**

In `tests/registry-sight.test.js`, after the last test, add:

```js
test('touch sight: the transcript path follows the latest touch, and an empty one writes nothing', () => {
  const root = seeded();
  registry.touch(root, SID, undefined, undefined, { pid: 1, transcript: '/a/one.jsonl' });
  assert.equal(read(root).transcript, '/a/one.jsonl');
  registry.touch(root, SID, undefined, undefined, { pid: 1, transcript: '/b/two.jsonl' });
  assert.equal(read(root).transcript, '/b/two.jsonl');
  registry.touch(root, SID, undefined, undefined, { pid: 1, transcript: '' });
  assert.equal(read(root).transcript, '/b/two.jsonl');
  registry.touch(root, SID, undefined, undefined, { pid: 1 });
  assert.equal(read(root).transcript, '/b/two.jsonl');
});
```

In `tests/live.test.js`, after the `sightOf: key is the` test, add:

```js
test('sightOf: transcript is the path handed in, empty for anything that is not a string', () => {
  assert.equal(live.sightOf('/x/y.jsonl').transcript, '/x/y.jsonl');
  assert.equal(live.sightOf().transcript, '');
  assert.equal(live.sightOf(42).transcript, '');
});
```

- [ ] **Step 2: 跑測試確認紅**

```sh
node --test tests/registry-sight.test.js tests/live.test.js
```

Expected: 兩條新測試 fail（`transcript` 是 `undefined`）。

- [ ] **Step 3: 實作**

In `lib/registry.js`, in `touch()` right after the `if (typeof sight.key === 'string' && sight.key) data.key = sight.key; else delete data.key; }` block closes (still inside `if (sight && typeof sight === 'object')`), add:

```js
            // Where the session's own transcript is, as its hook was told. A CLI
            // that keeps it outside projects/ is found by this and by nothing
            // else (lib/detail.js `findTranscript`); the latest path wins.
            if (typeof sight.transcript === 'string' && sight.transcript) data.transcript = sight.transcript;
```

In `lib/live.js`, replace `function sightOf() {` and its returned object so it reads:

```js
function sightOf(transcript) {
    const pid = Number(process.env.CLAUDE_PID);
    return {
        pid,
        key: keyOf(liveConfigDir(), pid),
        transcript: typeof transcript === 'string' ? transcript : '',
        account: () => {
            const host = liveHostId();
            return host ? require('./desktop.js').accountOfHost(host) : accountOf(liveConfigDir());
        },
    };
}
```

- [ ] **Step 4: 跑測試確認綠**

```sh
node --test tests/registry-sight.test.js tests/live.test.js
```

- [ ] **Step 5: Commit**

```sh
git add lib/registry.js lib/live.js tests/registry-sight.test.js tests/live.test.js
git commit -m "fix: record the hook's transcript path on the registry entry"
```

## Task 2: inject 與 resume 兩個 hook 把 transcript_path 交給 sightOf

**Files:**
- Modify: `hooks/inject.js:371` — `live.sightOf(payload.transcript_path)`
- Modify: `hooks/resume.js:131` — 同上
- Test: `tests/hook-sight.test.js`

**Interfaces:**
- Consumes: `live.sightOf(transcript?: string)`（Task 1）
- Produces: 跑過 `inject.js` 或 `resume.js` 後，登錄項的 `transcript` 等於該次 payload 的 `transcript_path`。

**Dispatch:** implementer, sonnet — 兩行改動加一條跑真 hook 的測試。

- [ ] **Step 1: 寫失敗的測試**

In `tests/hook-sight.test.js`, after the existing tests (use the file's own `seed`, `run` and registry-reading helper; read the file's last test first to copy how it reads the entry back), add:

```js
test('inject and resume leave the payload transcript_path on the entry', () => {
    const t = seed();
    run('inject.js', t, { prompt: 'hello', hook_event_name: 'UserPromptSubmit' });
    const afterInject = registry.readAll(t.root).entries.find((e) => e.sessionId === SID).data;
    assert.equal(afterInject.transcript, t.jsonl);
    const elsewhere = path.join(path.dirname(t.jsonl), 'moved.jsonl');
    run('resume.js', t, { transcript_path: elsewhere, hook_event_name: 'PostToolUse' });
    const afterResume = registry.readAll(t.root).entries.find((e) => e.sessionId === SID).data;
    assert.equal(afterResume.transcript, elsewhere);
});
```

- [ ] **Step 2: 跑測試確認紅**

```sh
node --test tests/hook-sight.test.js
```

Expected: 新測試 fail（`transcript` 為 `undefined`）。

- [ ] **Step 3: 實作**

In `hooks/inject.js`, in the line `registry.touch(root, sessionId, info && info.used, machine, live.sightOf());` change to:

```js
        registry.touch(root, sessionId, info && info.used, machine, live.sightOf(payload.transcript_path));
```

In `hooks/resume.js`, in the line `registry.touch(root, sessionId, undefined, undefined, live.sightOf());` change to:

```js
        registry.touch(root, sessionId, undefined, undefined, live.sightOf(payload.transcript_path));
```

- [ ] **Step 4: 跑測試確認綠**

```sh
node --test tests/hook-sight.test.js
```

- [ ] **Step 5: Commit**

```sh
git add hooks/inject.js hooks/resume.js tests/hook-sight.test.js
git commit -m "fix: inject and resume pass the transcript path to sightOf"
```

## Task 3: detail 在 projects/ 找不到時改讀登錄項的 transcript

**Files:**
- Modify: `lib/detail.js:852-857` — `findTranscript` 多一個 `data` 參數與後備
- Modify: `lib/detail.js:985-1030` — `readDetail`、`detailOf` 兩處呼叫改傳 `data`
- Read: `lib/usage.js` — `sessionDirOf`、`summarise` 對任意路徑的行為
- Test: `tests/detail-index.test.js`

**Interfaces:**
- Consumes: 登錄項的 `data.transcript`（Task 1、2 寫入）
- Produces: `findTranscript(configDir, sessionId, o, data) → string | null`；索引（或 `transcriptOf`）沒有該 session 時，`data.transcript` 是存在的一般檔就回它。`detailOf` 與 `readDetail` 的簽名不變。

**Dispatch:** implementer, sonnet — 後備邏輯與測試都已寫在計畫裡。

- [ ] **Step 1: 寫失敗的測試**

In `tests/detail-index.test.js`, after the last test, add a test that pins a registry path outside `projects/` pricing the session:

```js
test('detailOf: a transcript the registry entry names is read when projects/ has none', () => {
    const cfg = tmp('fankeel-detail-elsewhere-');
    fs.mkdirSync(path.join(cfg, 'projects'), { recursive: true });
    const elsewhere = path.join(tmp('fankeel-detail-tx-'), 'moved.jsonl');
    fs.writeFileSync(elsewhere, said('r1', 1, 1000) + said('r2', 3, 5000));
    const bare = detail.detailOf(cfg, SID, DATA, { transcripts: new Map() });
    assert.equal(bare, null, 'no index entry and no registry path: no detail');
    const named = detail.detailOf(cfg, SID, Object.assign({ transcript: elsewhere }, DATA), { transcripts: new Map() });
    assert.ok(named && named.detail, 'the entry\'s own path is read');
    assert.ok(named.detail.key, 'and keyed, so it is cached like any other');
    const gone = detail.detailOf(cfg, SID, Object.assign({ transcript: elsewhere + '.none' }, DATA), { transcripts: new Map() });
    assert.equal(gone, null, 'a path that is not a file is no transcript');
});
```

- [ ] **Step 2: 跑測試確認紅**

```sh
node --test tests/detail-index.test.js
```

Expected: 新測試 fail 在 `named`（回 null）。

- [ ] **Step 3: 實作**

In `lib/detail.js`, replace the `findTranscript` definition with:

```js
const findTranscript = (configDir, sessionId, o, data) => {
    const own = data && typeof data.transcript === 'string' && data.transcript && fileAt(data.transcript)
        ? data.transcript : null;
    if (!(o.transcripts instanceof Map)) return transcriptOf(configDir, sessionId) || own;
    const file = o.transcripts.get(sessionId);
    return file && fileAt(file) ? file : own;
};
```

In `lib/detail.js`, in `readDetail`, change `const transcript = findTranscript(configDir, sessionId, o);` to:

```js
    const transcript = findTranscript(configDir, sessionId, o, data);
```

Also in `lib/detail.js`, in `detailOf`, change its own `findTranscript` call to:

```js
        const transcript = findTranscript(configDir, sessionId, o, data);
```

(`lib/detail.js:1025` is the `detailOf` one; `:994` is the `readDetail` one.)

- [ ] **Step 4: 跑測試確認綠**

```sh
node --test tests/detail-index.test.js tests/detail.test.js tests/detail-cache.test.js tests/station-detail.test.js
```

- [ ] **Step 5: Commit**

```sh
git add lib/detail.js tests/detail-index.test.js
git commit -m "fix: price a session from the transcript its registry entry names"
```

## Task 4: 計時對照 helper

**Files:**
- Modify: `tests/timing.js` — 新檔：`control(base)`、`ceilingFor(controlMs)`、`SOLO_CEILING_MS`、`FACTOR`
- Test: `tests/timing.test.js`

**Interfaces:**
- Consumes: none
- Produces: `control(base: string) → Promise<number>`（對 `base` 這台 server 先暖一次，再量兩個連續的 404 往返共幾 ms，連線不共用）；`ceilingFor(controlMs: number) → number`（`Math.max(SOLO_CEILING_MS, FACTOR * controlMs)`）；`SOLO_CEILING_MS = 200`；`FACTOR = 25`。

**Dispatch:** implementer, sonnet — 小 helper，程式碼與測試都已寫好。

- [ ] **Step 1: 寫失敗的測試**

Create `tests/timing.test.js`:

```js
'use strict';
// tests/timing.js: the 200 ms ceiling of the focus-page tests stays 200 ms when
// the machine is idle, and stretches only as far as a plain request on the same
// server has stretched.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { control, ceilingFor, SOLO_CEILING_MS, FACTOR } = require('./timing.js');

test('ceilingFor: an idle machine keeps 200 ms, a loaded one scales by FACTOR', () => {
    assert.equal(SOLO_CEILING_MS, 200);
    assert.equal(ceilingFor(0), 200);
    assert.equal(ceilingFor(8), 200);
    assert.equal(ceilingFor(40), 40 * FACTOR);
    assert.equal(ceilingFor(1000), 1000 * FACTOR);
});

test('control: times two round trips after a warm-up, each on its own connection', async () => {
    let seen = 0;
    const sockets = new Set();
    const server = http.createServer((req, res) => {
        seen++;
        sockets.add(req.socket);
        setTimeout(() => { res.statusCode = 404; res.end('no'); }, 30);
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    try {
        const ms = await control('http://127.0.0.1:' + server.address().port + '/');
        assert.equal(seen, 3, 'one warm-up and two timed requests');
        assert.equal(sockets.size, 3, 'no socket shared');
        assert.ok(ms >= 55, 'two 30 ms answers took ' + ms);
    } finally {
        server.close();
    }
});
```

- [ ] **Step 2: 跑測試確認紅**

```sh
node --test tests/timing.test.js
```

Expected: `Cannot find module './timing.js'`.

- [ ] **Step 3: 實作**

Create `tests/timing.js`:

```js
'use strict';
// A ceiling for a "no gather() behind it" timing check that means 200 ms on an
// idle machine and no more than a plain request on the same server has stretched
// to when the suite runs files in parallel. A route that scans (hundreds of ms
// beside a control of a few) still fails; a loaded runner that slows every
// request alike does not. Measured 2026-11-07: the same pair that takes under
// 200 ms alone took 336-1334 ms inside `npm test`.
const http = require('node:http');

const SOLO_CEILING_MS = 200;
const FACTOR = 25;

const roundTrip = (url) => new Promise((resolve, reject) => {
    http.get(url, { agent: false }, (res) => {
        res.resume();
        res.on('end', resolve);
    }).on('error', reject);
});

// Two 404 round trips to `base`, timed after one that is not. The warm-up is
// the cold first request; the two timed ones are the machine's speed right now.
async function control(base) {
    const url = base + 'station/timing-control-none';
    await roundTrip(url);
    const t0 = performance.now();
    await roundTrip(url);
    await roundTrip(url);
    return performance.now() - t0;
}

const ceilingFor = (controlMs) => Math.max(SOLO_CEILING_MS, FACTOR * controlMs);

module.exports = { control, ceilingFor, SOLO_CEILING_MS, FACTOR };
```

- [ ] **Step 4: 跑測試確認綠**

```sh
git add tests/timing.js tests/timing.test.js
node --test tests/timing.test.js
```

- [ ] **Step 5: Commit**

```sh
git commit -m "test: a ceiling that scales with a control request on the same server"
```

## Task 5: 兩條計時測試改用對照上限與不共用連線

**Files:**
- Modify: `tests/station-focus-route.test.js:34-58` — `get` 不共用連線；上限用 `ceilingFor(await control(...))`
- Modify: `tests/station-focus-page.test.js:166-185` — 同上

**Interfaces:**
- Consumes: `control(base) → Promise<number>`、`ceilingFor(controlMs) → number`（Task 4）
- Produces: none

**Dispatch:** implementer, sonnet, high — 這步的根因（首次載入、port/檔案競爭）沒量過，要先在整套負載下重現再改檔，第一步的判讀要靠推理，不是照抄。

- [ ] **Step 1: 在整套負載下重現並量對照值**

先暫時在 `tests/station-focus-route.test.js` 的計時處加一行 `console.error('control', await require('./timing.js').control(s.url), 'pair', Math.round(ms))`，在整套裡跑並記下數字，確認「對照請求也一樣變慢」；若對照仍在個位數而 pair 是數百 ms，表示慢的是該路由本身（有掃描），那就不能放寬，改回報而不是往下做。確認後刪掉這行。

```sh
npm test
```

- [ ] **Step 2: 改 `tests/station-focus-route.test.js`**

In `tests/station-focus-route.test.js`, next to the other requires, add:

```js
const { control, ceilingFor } = require('./timing.js');
```

In `tests/station-focus-route.test.js`, replace the `get` helper's first lines so the request does not share a connection:

```js
const get = (url) => new Promise((resolve, reject) => {
    http.get(url, { agent: false }, (res) => {
```

In `tests/station-focus-route.test.js`, in the first test, replace the timing part (from `const t0` through the `ms < 200` assert) so the control is taken first:

```js
        const idle = await control(s.url);
        const t0 = performance.now();
        const page = await get(s.url + 'f/' + SID + '/plan');
        const data = await get(s.url + 'station/focus/' + SID + '.js');
        const ms = performance.now() - t0;
        assert.equal(page.status, 200);
        assert.match(page.type, /^text\/html/);
        assert.ok(page.text.includes('/station/focus/' + SID + '.js'));
        assert.doesNotMatch(page.text, /station-data\.js/);
        assert.equal(data.status, 200);
        assert.match(data.type, /^text\/javascript/);
        assert.ok(ms < ceilingFor(idle), 'took ' + Math.round(ms) + ' ms, ceiling ' + Math.round(ceilingFor(idle)) + ' (control ' + Math.round(idle) + ' ms)');
```

- [ ] **Step 3: 改 `tests/station-focus-page.test.js`**

In `tests/station-focus-page.test.js`, next to the other requires, add:

```js
const { control, ceilingFor } = require('./timing.js');
```

In `tests/station-focus-page.test.js`, in the `done line` test, replace the timing lines (from `const t0` through the `ms < 200` assert) with the following, and give its `get` helper the same `{ agent: false }` second argument as above:

```js
        const idle = await control(s.url);
        const t0 = performance.now();
        const page = await get(s.url + 'f/' + SID + '/plan');
        const data = await get(s.url + 'station/focus/' + SID + '.js');
        const ms = performance.now() - t0;
        assert.ok(ms < ceilingFor(idle), 'took ' + Math.round(ms) + ' ms, ceiling ' + Math.round(ceilingFor(idle)) + ' (control ' + Math.round(idle) + ' ms)');
```

- [ ] **Step 4: 單跑確認並 commit**

```sh
node --test tests/timing.test.js tests/station-focus-route.test.js tests/station-focus-page.test.js
git add tests/station-focus-route.test.js tests/station-focus-page.test.js
git commit -m "test: scale the focus-route ceiling with a control request"
```

Expected: 單跑 0 fail（200 ms 仍是上限，因為對照請求只有個位數 ms）。

## Task 6: 連線重設與整套連跑三次，並關閉 test-20

**Files:**
- Modify: `tests/station-serve-docs-settings.test.js:55-66` — `request` 不共用連線
- Modify: `scripts/station.js:1478-1495` — 條件式：只有 Step 2 改完整套仍有 ECONNRESET 時才動 `close()` 的順序；否則不碰

**Interfaces:**
- Consumes: Task 5 已改好的兩條計時測試
- Produces: none

**Dispatch:** implementer, sonnet, high — ECONNRESET 的根因只是從測試碼推論，若改後仍重設，要推理 `close()` 的順序，不是照抄。

- [ ] **Step 1: 改 `tests/station-serve-docs-settings.test.js`**

In `tests/station-serve-docs-settings.test.js`, in the `request` helper replace the first line of the body so no request reuses a socket the server may already have closed:

```js
const request = (url, opts, body) => new Promise((resolve, reject) => {
    const req = http.request(url, Object.assign({ agent: false }, opts), (res) => {
```

- [ ] **Step 2: 單跑與整套連跑三次**

```sh
node --test tests/station-serve-docs-settings.test.js
npm test
npm test
npm test
```

Expected: 單跑 0 fail；整套三次裡這三條都不紅。若 `station-serve-docs-settings` 仍有 ECONNRESET，不放寬上限，改查 `scripts/station.js` 的 `close()` 順序（這是 `scripts/station.js:1478-1495` 唯一會被改的情形）並回報。把三次的結果寫進 commit 訊息。

- [ ] **Step 3: Commit，然後關閉 test-20**

```sh
git add tests/station-serve-docs-settings.test.js
git commit -m "test: station-serve-docs-settings requests share no socket"
node F:/ymlab/fankeel-dist/scripts/todo.js done test-20 --sha $(git rev-parse HEAD)
```

## Task 7: 真機確認 2.1.319 的花費，並關閉 station-77

**Files:**
- Modify: `docs/90-agent/reference/station.md:468-480` — 在記錄「列怎麼找對話紀錄」的段落加一句：`projects/` 找不到時讀登錄項的 `transcript`
- Read: `lib/detail.js` — `findTranscript` 的後備行為，句子要與它一致
- Read: `lib/usage.js` — 檔頭的去重規則，真機比對花費時用
- Test: `tests/station-doc.test.js`

**Interfaces:**
- Consumes: Task 1-3 的 `data.transcript` 與 `findTranscript` 後備
- Produces: none

**Dispatch:** user — 要在真的 CLI 2.1.319 的 Desktop 分頁開一個新 session，沒有 subagent 能做；放最後，沒有其他任務依賴它。

- [ ] **Step 1: 使用者在真機驗證**

開一個新的 CLI 2.1.319 session 於任一已登錄的專案，送兩三句話，然後在另一個終端機：

```sh
node F:/ymlab/fankeel/scripts/station.js --json
```

找到該 session 的列，確認 (a) 登錄項 `.fankeel/` 裡該 session 的 JSON 有 `transcript` 欄，且該路徑的檔存在；(b) 站台的花費不是 $0，且與該檔 `type: "assistant"` 行的 `message.usage` 合計相符（去重規則見 Read 的 `lib/usage.js` 檔頭）。若 (a) 的檔不存在，停在這裡回報：2.1.319 沒寫紀錄，本計畫只能記路徑，需另開條目。

- [ ] **Step 2: 寫失敗的文件測試**

In `tests/station-doc.test.js`, after the last test, add (read the file's top first and reuse its `fs` and `path` requires if present; add them if not):

```js
test('station.md says a row falls back to the transcript path its registry entry recorded', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'station.md'), 'utf8');
    assert.match(text, /registry entry[^.]*`transcript`|`transcript`[^.]*registry entry/);
});
```

```sh
node --test tests/station-doc.test.js
```

Expected: 新測試 fail（文件還沒有那句）。

- [ ] **Step 3: 補文件**

In `docs/90-agent/reference/station.md`, where it describes how a row finds its transcript, add one sentence saying the station looks in `projects/` first and then at the `transcript` the session's own hook recorded on its registry entry, so a CLI that keeps its transcript elsewhere is still priced.

- [ ] **Step 4: 跑測試並 commit，關閉 station-77**

```sh
node --test tests/station-doc.test.js
git add docs/90-agent/reference/station.md
git commit -m "docs: station finds a transcript through the registry entry's own path"
node F:/ymlab/fankeel-dist/scripts/todo.js done station-77 --sha $(git rev-parse HEAD)
```

## Coverage

| promise | task |
|---|---|
| station-77: find where 2.1.319 keeps its usage, or have the hook record usage in the registry entry itself, so the station can price a session without a transcript | Task 1, Task 2, Task 3 |
| station-77: Done when a 2.1.319 session's row shows a non-zero spend that matches its usage. | Task 7 |
| test-20 (1): 看這三條在整套裡為什麼慢：是 station 首次載入的掃描，還是跟其他測試搶同一個 port 或檔案 | Task 5 Step 1 |
| test-20 (2): 計時上限改成相對於單跑基準的倍數，或把計時斷言移到 @slow 只在單跑時檢查 | Task 4, Task 5, Task 6 |
| test-20 (2): ECONNRESET 找出是誰先關了 server | Task 6 Step 1、Step 2 |
| test-20: 完成條件：整套連跑三次，這三條都不紅；單跑時 200 ms 的檢查仍然有效。 | Task 6 Step 2 |
