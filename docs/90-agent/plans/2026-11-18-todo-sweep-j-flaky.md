---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 J 組：整套負載紅燈（flaky-9） Implementation Plan

**Goal:** flaky-9 點名的五個測試，各自把撞上負載的計時或共用資源換成輪詢或明寫的上限，整套在 workers 4 以上連跑不再冒出這幾個名字。
**Architecture:** 只改測試檔（索引的邊界段）。每個任務先寫下它取代的是哪一個計時或資源，再改測試；原因若在原始碼（`lib/serve.js`、`hooks/inject.js`、`lib/agentends.js`、`lib/registry.js`），只寫進測試的註解與本檔「原始碼裡的原因」一節，不改原始碼。
**Tech Stack:** Node.js >=22.13（`package.json` engines），`node:test`，無相依套件；瀏覽器測試靠 `scripts/render.js --act`（`lib/act.js`）。
**Spec:** [../todo/flaky-9.md](../todo/flaky-9.md)
**Planned at:** 20fa06391

## Global Constraints

- 只動本組 owns：`tests/inject.test.js`、`tests/station-flow-expect.test.js`、`tests/agent-end.test.js`、`tests/station-real-305.test.js`。`tests/helpers/station-flow.js`、`tests/fixtures/*`、`lib/*`、`hooks/*` 都只讀（索引邊界段：「J 只改測試檔」）。
- 不加相依套件：`package.json` 沒有 `dependencies`。
- 測試的預設上限是 `--test-timeout=300000`（`package.json` 的 `test`、`test:fast`，`tests/suite.test.js:425-426` 釘住這兩行，不可改）；同步子程序沒寫 timeout 時由 `tests/subprocess-timeout.js:12` 補 120000 ms。
- `lib/act.js:30` 與 `:42`：`wait` 與 `within` 都是 0 到 30000 ms，超過會被拒；上限最多寫到 30000。
- 帶 `@slow` 的測試名字不可改（`test:fast` 用 `--test-skip-pattern=@slow` 跳過它們），五個測試的名字都原樣保留，flaky-9 的完成條件是靠名字比對的。
- 縮排照各檔現狀：`tests/inject.test.js`、`tests/agent-end.test.js` 兩格；`tests/station-flow-expect.test.js`、`tests/station-real-305.test.js` 四格。`'use strict';` 開頭、CommonJS。
- commit 訊息符合 profile 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，本組用 `test(flaky-9): …`。
- 瀏覽器測試要 `FANKEEL_BROWSER` 指到 chrome.exe 的完整路徑，沒有瀏覽器時自動 skip（`findBrowser()`）。
- 實作者只跑自己的測試檔，不跑整套；整套連跑三次是 verify 的事（見 Coverage 最後一列）。

## Risks

- 原來的紅燈輸出不在了：flaky-9 說 suite.tap 在 task-20261116T202620 的 build 目錄，`.fankeel/build/` 底下已沒有這個目錄（2026-11-18 查過）。每個原因都是從程式碼推出來的，不是從紅燈訊息讀出來的 — 三個任務都會碰到 — 所以每個任務除了修計時，也把失敗訊息改成會說出是哪一個原因（例如子程序的 stderr、render 被殺的時間），下一次再紅就有證據。
- flaky-9 點名的「flow 2」已經不存在：`9a3a33446`（2026-11-17 22:53，在 0.236.0 的 `58171c4ce` 13:17 之後）把 flow 2 刪掉並把 flow 1 改到 React 站 — Task 3 — Task 3 先跑 `git show 9a3a33446 -- tests/station-flow-expect.test.js` 確認，flow 2 那一格改成處理它共用的「頁面畫出來」上限（`DRAWN`，flow 3 也用它），不重寫 flow 2。
- inject 的根因在原始碼：hook 啟動太慢時 `ensureServe` 的探測只剩 `PROBE_FLOOR_MS`（250 ms，`lib/serve.js:153`、`:175`），會把正在跑的站讀成 busy — Task 1 — 測試只能縮短站這邊的回應時間並在讀到 busy 時有上限地重問，不能放寬 hook 的預算；Task 1 先確認 `hooks/inject.js:199` 仍以 `began + SERVE_BUDGET_MS` 呼叫 `ensureServe`。
- agent-end 的同時寫入可能因原始碼掉資料：`lib/agentends.js:39` 的 `LOCK_MS = 3000` 會把停住超過 3 秒的鎖持有者當成過期清掉，`lib/registry.js:340-355` 的 `renameRetrying` 在 EPERM/EBUSY 重試 50 次 × 5 ms 後丟出例外 — Task 2 — 測試改不了這兩個；Task 2 讓子程序的 stderr 進失敗訊息，紅的時候分得出是哪一個。
- render 的 `--max <秒>` 旗標（預設 540，大於 0）屬於 D 組擁有的 render 腳本，D 的 render-7 也在改它 — Task 3 — 本組只當 CLI 用、不改；Task 3 第 1 步跑 `node scripts/render.js --max 0 x`，要印 `render: --max takes seconds, more than 0`，確認旗標仍在
- 給 305 測試自己的 timeout 會讓它在整套裡最多跑 23.5 分鐘 — Task 3 — 先確認 `tests/station-real-305.test.js` 仍是九個路由依序 render，數字照 `(ROUTES.length + 1) * 150000 + 60000` 算。

## 原始碼裡的原因（只記錄，不在本組修）

| 測試 | 原因 | 位置 |
|---|---|---|
| inject「writes no page and names the recorded url」 | hook 起得晚時探測只剩 250 ms 下限，負載下的站回不及就算 busy | `lib/serve.js:153`、`lib/serve.js:175`、`hooks/inject.js:51` |
| agent-end「stops landing at the same moment are all kept」 | 鎖持有者停住超過 3000 ms 就被別人當過期清掉，兩個寫者重疊會掉一筆 | `lib/agentends.js:39-41` |
| 同上 | 原子寫入的 rename 在 Windows 上 EPERM/EBUSY 只重試 250 ms，之後整個 `markEnded` 丟例外 | `lib/registry.js:340-355` |

land 時依這張表各開一條 TODO（本組不擁有 `docs/90-agent/todo/`）。

## Task 1: inject — 站的回應不再在探測窗口裡載入 lib/station.js，busy 有上限地重問

取代的計時：`fakeStation` 每個 `/station/health` 請求都呼叫 `serve.diskFingerprint(PLUGIN)`，第一次呼叫會在 hook 的探測窗口（最多 1000 ms，最少 250 ms）裡同步 `require('./station.js')`（`lib/serve.js:68`，它再載入十幾個 lib）。負載下這一次載入就超過窗口，hook 讀成 busy。改成在 `listen` 之前先算一次把模組載好；並在這個測試裡，只在回答是 busy 時重跑 hook，最多三次。`runAsync` 的子程序上限從 10000 拉到 30000 ms，負載下 node 起 hook 本身就可能吃掉幾秒。

**Files:**
- Modify: `tests/inject.test.js` — `runAsync` 的 timeout、`fakeStation` 先暖機、「writes no page and names the recorded url」測試重問 busy
- Read: `lib/serve.js` — `diskFingerprint`（:59）、`health`（:102）、`PROBE_FLOOR_MS`（:153）、`ensureServe`（:169）
- Read: `hooks/inject.js` — `SERVE_BUDGET_MS`（:51）與 `ensureServe` 的呼叫（:199）

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 程式碼都在計畫裡，照抄加跑測試。

1. 重現（看它紅）。在 repo 根目錄同時跑八份這個檔，數 `not ok`：

   ```sh
   cd F:/ymlab/fankeel
   for i in 1 2 3 4 5 6 7 8; do node --test --require ./tests/subprocess-timeout.js --test-name-pattern="station running writes no page" tests/inject.test.js > /tmp/inj-$i.tap 2>&1 & done; wait
   grep -l "^not ok" /tmp/inj-*.tap | wc -l
   ```

   紅的那幾份訊息應是 `no running station line in:`，後面跟著 `(serve is busy loading`。沒有紅也照做下一步：這一步是記錄，不是門檻。

2. 在 `tests/inject.test.js`，`runAsync` 裡把 `timeout: 10000` 那一行換成：

   ```js
    const child = execFile(process.execPath, [HOOK], { env: e, encoding: 'utf8', timeout: 30000 },
   ```

3. 在 `tests/inject.test.js`，把整個 `function fakeStation(cfg, opts) { … }` 換成下面這段（只多了暖機那兩行與它的註解）：

   ```js
function fakeStation(cfg, opts) {
  let hits = 0;
  let first = null;
  // The first diskFingerprint call requires lib/station.js and the dozen libs
  // behind it. Paid inside a request it lands inside the hook's probe window
  // (1000 ms, as little as 250 on a slow start), and a loaded machine reads
  // this station as busy. Paid here, every answer is a stat and a JSON.
  serve.diskFingerprint(PLUGIN);
  const server = http.createServer((req, res) => {
    if (req.url !== '/station/health') { res.writeHead(404); res.end(); return; }
    hits += 1;
    if (first === null) first = Date.now();
    if (opts && opts.hang) return;
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ station: true, pid: process.pid, started: new Date().toISOString(), fingerprint: serve.diskFingerprint(PLUGIN) }));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const url = 'http://127.0.0.1:' + server.address().port + '/';
      fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
      fs.writeFileSync(path.join(cfg, 'fankeel', 'serve.json'),
        JSON.stringify({ pid: process.pid, port: server.address().port, url, started: new Date().toISOString() }) + '\n');
      resolve({ url, hits: () => hits, first: () => first, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) });
    });
  });
}
   ```

4. 在 `tests/inject.test.js`，把 `test('a /fankeel prompt with a station running writes no page and names the recorded url', …)` 整個換成：

   ```js
test('a /fankeel prompt with a station running writes no page and names the recorded url', async () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  const st = await fakeStation(cfg);
  try {
    // A hook that starts late on a loaded machine gets only the probe's 250 ms
    // floor (lib/serve.js PROBE_FLOOR_MS) and reads this station as busy. That
    // budget is the hook's, not this test's: ask again while the answer is
    // busy, three times at most, and say so if it never answered.
    let text = '';
    for (let i = 0; i < 3; i++) {
      text = context(await runAsync({ session_id: MINE, cwd: root, prompt: '/fankeel' }, cfg));
      if (!/^station: \S+ \(serve is busy loading/m.test(text)) break;
    }
    const recorded = JSON.parse(fs.readFileSync(path.join(cfg, 'fankeel', 'serve.json'), 'utf8')).url;
    const line = text.match(/^station: (\S+) \(serve was running\)\.$/m);
    assert.ok(line, 'no running station line after 3 asks (busy every time means the probe window, lib/serve.js:175) in: ' + text);
    assert.equal(line[1], recorded, 'the line names a url serve.json does not');
    assert.doesNotMatch(text, /^station: .*stale, /m, 'the line carries counts only write() can give');
    assert.equal(fs.existsSync(path.join(cfg, 'fankeel', 'station', 'station-data.js')), false, 'the hook wrote the page anyway');
    assert.equal(fs.existsSync(path.join(cfg, 'fankeel', 'index.html')), false, 'the hook wrote the file:// page anyway');
  } finally {
    stopStarted(cfg);
    await st.close();
  }
});
   ```

5. 跑自己的檔，全綠：

   ```sh
   cd F:/ymlab/fankeel
   node --test --require ./tests/subprocess-timeout.js tests/inject.test.js
   ```

   再跑一次第 1 步的八份並行，`not ok` 的份數應是 0。

6. Commit：`test(flaky-9): inject station probe no longer loads lib/station.js inside the probe window`。

## Task 2: agent-end — 八個子程序用檔案柵欄同時起跑，失敗時說出 stderr

取代的計時：`const go = Date.now() + 400` 假設八個 `node -e` 在 400 ms 內都起好。負載下一個 node 起來就超過 400 ms，「同一刻」根本沒發生，而晚起的子程序在別人持鎖時才進來，碰上 `LOCK_MS` 3000 的過期判定。改成檔案柵欄：每個子程序載好 `lib/agentends.js` 後寫一個 ready 檔，再每 2 ms 輪詢 `go` 檔；父程序看到八個 ready 檔才寫 `go`。兩邊都有 60 秒上限。子程序的 stderr 改成收進失敗訊息（原本 `stdio: 'inherit'` 會把堆疊寫進測試輸出、訊息只剩 exit code）。

**Files:**
- Modify: `tests/agent-end.test.js` — 「stops landing at the same moment are all kept」整個測試
- Read: `lib/agentends.js` — `markEnded`、`LOCK_MS`（:39）、`locked`（:40）
- Read: `lib/suitelock.js` — `acquire` 的過期判定（:54-60、:147-172）
- Read: `lib/registry.js` — `renameRetrying`、`writeAtomic`（:340-363）

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 程式碼都在計畫裡，照抄加跑測試。

1. 重現：同時跑六份這個測試，數 `not ok`：

   ```sh
   cd F:/ymlab/fankeel
   for i in 1 2 3 4 5 6; do node --test --require ./tests/subprocess-timeout.js --test-name-pattern="same moment" tests/agent-end.test.js > /tmp/ae-$i.tap 2>&1 & done; wait
   grep -l "^not ok" /tmp/ae-*.tap | wc -l
   ```

   記下紅的訊息（`p3 exited 1` 或少了某個 id）。沒有紅也照做下一步。

2. 在 `tests/agent-end.test.js`，把 `test('stops landing at the same moment are all kept', …)` 整個換成：

   ```js
test('stops landing at the same moment are all kept', async () => {
  const root = project(true);
  const lib = path.join(__dirname, '..', 'lib', 'agentends.js');
  const gate = mkTmp('fankeel-agent-end-gate-');
  const go = path.join(gate, 'go');
  const ids = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];
  // A fence, not a clock: each child loads the lib, says it is ready, then
  // polls for `go`. A start time 400 ms ahead was missed by every child a
  // loaded machine took longer than that to start, and the stops no longer
  // landed together. Both sides give up after 60 s.
  const code = (id) => [
    'const fs=require("node:fs");',
    'const a=require(' + JSON.stringify(lib) + ');',
    'fs.writeFileSync(' + JSON.stringify(path.join(gate, id)) + ',"");',
    'const t=Date.now()+60000;',
    'while(!fs.existsSync(' + JSON.stringify(go) + ')){if(Date.now()>t)process.exit(3);Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,2);}',
    'a.markEnded(' + JSON.stringify(root) + ',' + JSON.stringify(SESSION) + ',' + JSON.stringify(id) + ',Date.now());',
  ].join('');
  const exited = new Set();
  // stderr is kept for the message: a throw out of markEnded (a rename
  // lib/registry.js gave up on) and a stop the lock let slip (LOCK_MS in
  // lib/agentends.js) are different causes, and only this tells them apart.
  const runs = ids.map((id) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['-e', code(id)], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    let err = '';
    child.stderr.on('data', (d) => { err += d; });
    child.on('close', (c) => {
      exited.add(id);
      if (c === 0) resolve(); else reject(new Error(id + ' exited ' + c + ': ' + err.trim()));
    });
  }));
  runs.forEach((p) => p.catch(() => {}));
  const until = Date.now() + 60000;
  while (!ids.every((id) => fs.existsSync(path.join(gate, id)))) {
    if (exited.size || Date.now() > until) break;
    await new Promise((r) => setTimeout(r, 20));
  }
  fs.writeFileSync(go, '');
  await Promise.all(runs);
  assert.deepEqual(Object.keys(readEnds(root, SESSION)).sort(), ids, 'a stop was dropped: the lock let two writers overlap (lib/agentends.js LOCK_MS)');
});
   ```

   `spawn` 與 `mkTmp` 檔頭已經引入（:10、:11），不用加。

3. 跑自己的檔，全綠：

   ```sh
   cd F:/ymlab/fankeel
   node --test --require ./tests/subprocess-timeout.js tests/agent-end.test.js
   ```

   再跑一次第 1 步的六份並行。仍有紅時，訊息現在會帶子程序的 stderr 或「a stop was dropped」，把它原文貼進回報，那是「原始碼裡的原因」表的證據，不要改 `lib/`。

4. Commit：`test(flaky-9): agent-end stops meet at a file fence instead of a 400 ms clock`。

## Task 3: station 瀏覽器測試 — flow 1 與畫頁上限、305 有自己的總上限

取代的計時有三個：

- flow 1：`served(Date.now() + 90e3)` 讓 gate 90 秒後過期，第一步 `within: 15000` 等 React 頁面畫出來，最後 `{ wait: 7000 }` 假設 5 秒的 HOLD_MS 加 POST 在 7 秒內完成，接著 `readFileSync` 一次讀答案檔。負載下 headless 瀏覽器載入 React 包就能超過 15 秒，POST 也可能在瀏覽器關掉之後才出去。改成：gate 300 秒後過期、畫頁等到 `lib/act.js` 允許的最大 30000、最後的等待拉到 20000（HOLD_MS 的四倍），之後以 100 ms 輪詢讀答案檔，上限 10 秒。
- flow 2：`9a3a33446` 已刪掉，它在 0.236.0 時紅的原因是與 flow 3 共用的「頁面畫出來」等待（舊的 `within: 8000`，現在 `DRAWN` 的 15000）；把 `DRAWN` 拉到 30000。
- 305：九個路由依序 `spawnSync` render，每個 120 秒，全部擠在預設的 300 秒測試上限裡；負載下一個 render 超過 33 秒整個測試就逾時，訊息還說不出是哪個路由。改成：測試自帶 `timeout: (ROUTES.length + 1) * 150000 + 60000`，每個 render 加 `--max 120`（render 自己先停，訊息說得出原因），`spawnSync` 上限 150000，被殺時訊息寫出路由與毫秒。

**Files:**
- Modify: `tests/station-flow-expect.test.js` — flow 1 的步驟與答案檔輪詢、`DRAWN` 的上限
- Modify: `tests/station-real-305.test.js` — 測試自帶 timeout、render 的 `--max` 與 kill 上限
- Read: `tests/helpers/station-flow.js` — `fixture`、`drive`（120 秒 kill，:44）
- Read: `lib/act.js` — `wait` 與 `within` 的 30000 上限（:30、:42）
- Read: `tests/fixtures/start-fixture.js` — `startFixture` 的 60 秒上限
- Read: `scripts/render.js` — `--max <s>` 旗標（索引 `## 共用介面` 的 `render.js --max <s>` 列，D 組擁有），只當 CLI 跑，不改

**Interfaces:**
- Consumes: `node scripts/render.js <url> --max <s>`（D 組，索引 `## 共用介面`）——秒數大於 0，`--max 0` 被拒並印 `render: --max takes seconds, more than 0`
- Produces: none

**Dispatch:** implementer, sonnet — 程式碼都在計畫裡，照抄加跑測試。

1. 確認 render 的 `--max` 旗標仍在（Risks 那一條）：

   ```sh
   cd F:/ymlab/fankeel
   node scripts/render.js --max 0 x; echo "exit $?"
   ```

   應印 `render: --max takes seconds, more than 0` 且 exit 不是 0。印的不是這句（旗標改名或被拿掉）就停下回報，不往下改 305 測試。

2. 確認 flow 2 已不在：

   ```sh
   cd F:/ymlab/fankeel
   git show 9a3a33446 -- tests/station-flow-expect.test.js | grep -n "flow 2"
   ```

   應看到 `-test('flow 2: …` 被刪、`+// flow 2 (hand the gate to the terminal) has no control in the React station`。

3. 在 `tests/station-flow-expect.test.js`，`served` 之後加答案檔的輪詢：

   ```js
// The answer file, polled: the POST leaves the page HOLD_MS (5000) after the
// click, and on a loaded machine it can land after the step list is over.
async function answered(file, ms) {
    const until = Date.now() + ms;
    for (;;) {
        try {
            return fs.readFileSync(file, 'utf8');
        } catch (e) {
            if (e.code !== 'ENOENT' || Date.now() > until) throw e;
        }
        await new Promise((r) => setTimeout(r, 100));
    }
}
   ```

4. 在 `tests/station-flow-expect.test.js`，把 flow 1 整個測試換成：

   ```js
test('flow 1: pressing an option of the held gate writes the answer the hook is waiting for @slow', { skip }, () => served(Date.now() + 300e3, async (s, f) => {
    // The first option is preselected; the send button holds the answer HOLD_MS
    // (5000) before POST /answer; the card's body text changes after the POST, but its heading stays.
    // Bounds, not guesses: the React bundle can take most of lib/act.js's 30 s
    // cap to paint on a loaded machine, the browser stays four holds past the
    // heading so the POST goes out before it closes, and the gate outlives all of it.
    const r = await drive(gateUrl(s, f), [
        { expect: 'input[name="q0"][value="進 verify"]', within: 30000 },
        { click: '[data-action="answer"]' },
        { expect: '[data-block="gate-card"]', text: '已送出', within: 20000 },
        { expect: '[data-block="gate-card"]', text: '已送出「進 verify」', within: 30000 },
        { wait: 20000 },
    ], tmp('fankeel-flow1-'));
    assert.equal(r.status, 0, r.stderr);
    const text = await answered(answerPath(f.r1, f.data, 'build'), 10000);
    assert.ok(text.includes('進 verify'), text);
}));
   ```

5. 在 `tests/station-flow-expect.test.js`，`DRAWN` 那一行換成（註解第一行之前加一句 flow 2 的來由）：

   ```js
// flaky-9 named flow 2 too, before 9a3a33446 removed it; what it shared with
// flow 3 is this wait for the first paint, now at lib/act.js's 30 s cap.
const DRAWN = [{ expect: '[data-block="gate-card"]', within: 30000 }, { wait: 3500 }];
   ```

6. 在 `tests/station-real-305.test.js`，把 `test('no page of a real station scrolls sideways at 305px @slow', …)` 整個換成：

   ```js
// Nine renders one after another under the suite's 300 s default ran out of
// test before they ran out of routes once a loaded machine made one take more
// than 33 s. Each render now stops itself at --max 120 and is killed at
// PER_RENDER_MS, and the test's own bound is the sum of those.
const PER_RENDER_MS = 150000;
const RENDERS = ROUTES.length + 1;

test('no page of a real station scrolls sideways at 305px @slow', { skip, timeout: RENDERS * PER_RENDER_MS + 60000 }, async () => {
    const { child, port } = await startFixture('focus-station.js');
    try {
        const bad = [];
        // The fixture's scratch project has a random root, so its page route is read from the served data.
        const data = await (await fetch('http://127.0.0.1:' + port + '/station/station-data.js')).text();
        const root = /"projects":\[\{"root":("(?:[^"\\]|\\.)*")/.exec(data);
        assert.ok(root, 'the fixture station lists no project');
        for (const route of ROUTES.concat('p/' + encodeURIComponent(JSON.parse(root[1])))) {
            const out = tmp('fankeel-r305-');
            const began = Date.now();
            const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'render.js'), 'http://127.0.0.1:' + port + '/#/' + route, '--layout', '--a11y', '--viewport', '305,900', '--max', '120', '--out', out],
                { encoding: 'utf8', windowsHide: true, timeout: PER_RENDER_MS });
            const killed = r.status === null ? ' (killed after ' + (Date.now() - began) + ' ms)' : '';
            assert.equal(r.status, 0, '#/' + route + killed + ': ' + r.stderr + r.stdout);
            const layout = JSON.parse(fs.readFileSync(path.join(out, 'render.layout.json'), 'utf8'));
            if (layout.overflow.length) bad.push('#/' + route + ' overflows: ' + layout.overflow.join(', '));
            const a11y = JSON.parse(fs.readFileSync(path.join(out, 'render.a11y.json'), 'utf8'));
            for (const e of a11y.errors) if (e.check === 'reflow') bad.push('#/' + route + ' a11y reflow: ' + e.detail);
        }
        assert.deepEqual(bad, []);
    } finally {
        child.kill();
    }
});
   ```

7. 跑兩個檔（要 `FANKEEL_BROWSER` 指到 chrome.exe 完整路徑；沒設會 skip，skip 不算過，回報要說）：

   ```sh
   cd F:/ymlab/fankeel
   node --test --require ./tests/subprocess-timeout.js tests/station-flow-expect.test.js tests/station-real-305.test.js
   ```

   兩檔全綠，且輸出裡 flow 1、flow 3、305 三個測試都是 `ok` 而非 `# SKIP`。

8. Commit：`test(flaky-9): station flows and the 305 sweep wait on bounds sized for a loaded machine`。

## Coverage

| promise | task |
|---|---|
| tests/inject.test.js「a /fankeel prompt with a station running writes no page and names the recorded url」 | Task 1 |
| tests/station-flow-expect.test.js flow 1（@slow） | Task 3 |
| tests/station-flow-expect.test.js flow 2（@slow） | Task 3 — 已由 `9a3a33446` 刪除，共用的畫頁等待 `DRAWN` 在 Task 3 第 5 步 |
| tests/agent-end.test.js「stops landing at the same moment are all kept」 | Task 2 |
| 「no page of a real station scrolls sideways at 305px」（@slow） | Task 3 |
| 上列每一項找到原因並修掉 | Task 1、Task 2、Task 3；原因在原始碼的見「原始碼裡的原因」表，land 時開 TODO |
| 整套在 workers 4 以上連跑三次都不再出現這幾個名稱 | struck — 整套連跑是 verify 的事，實作者只跑自己的檔（Global Constraints 最後一條） |
