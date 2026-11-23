---
status: design-intent
task: task-20261121T160736
---

# 手機「讀取中…」止血 Implementation Plan

**Goal:** 手機透過 Tailscale 開 /m 時，`/station/station-data.js` 抓得完；抓不完時畫面說出原因，而不是一直停在「讀取中…」。
**Architecture:** serve 在請求帶 `Accept-Encoding: gzip` 時把 station-data.js 壓過再送（node:zlib，非同步、最快的壓縮等級）。v2 的 `readOnce` 加 20 秒 timeout，到時間就 abort，回 `{ ok: false, status: 0 }`，讓 `step()` 寫出錯誤。`useStation` 用 `guarded()` 包住 tick，前一次還沒回來就不發新的。最後用 `npm --prefix station-ui run build` 重建 `assets/station-v2/`，交給 B 組拍照。
**Tech Stack:** Node >=22.13（`package.json:8`），`node:test`、`node:zlib`、`node:http`；station-ui 用 React 19.3.1、Vite 8.3.8、TypeScript 7.0.2（`station-ui/package.json`）。
**Spec:** [2026-11-22-todo-patrol-4-index.md](2026-11-22-todo-patrol-4-index.md)
**Planned at:** 0052474a8

這份計畫依據的 spec 是 index 裡的「讀取中」bug 段落和它的三條原因，再加上 survey（`../records/task-20261121T160736/survey.md`）的「station 新 bundle｜沒重拍」那一條。這一組只重建 bundle，不拍照，拍照是 B 組的事。「讀取中」這個 bug 沒有對應的 TODO 條目，所以這兩個 task 都不跑 `todo.js done`。station-ui-12 由 B 組拍完照後關掉。

## Global Constraints

- 不加任何依賴。根目錄的 `package.json` 沒有 `dependencies`，gzip 只用內建的 `node:zlib`。station-ui 的 devDependencies 版本都釘死（`station-ui/package.json:11-44`），這次一個都不動。
- `engines.node` 是 `>=22.13`（`package.json:8`），`AbortController`、`fetch`、`Buffer.equals` 都可以直接用。
- `tests/` 和 `scripts/` 的檔案開頭寫 `'use strict';`，縮排 4 格，用 `node:test` 和 `node:assert/strict`（見 `tests/station-v2-serve.test.js:1-13`）。`station-ui/src/**` 縮排 2 格，註解寫中文（見 `station-ui/src/lib/poll.js`）。
- `POLL_MS` 必須維持 3000（`tests/station-v2-poll.test.js:14`），`START` 必須維持 `{ data: null, readAt: null, error: null, loading: true }`（`:15`）。
- `assets/station-v2/app.js` 不能超過 841,854 bytes，也就是 801,766 再加 5%（`tests/station-bundle-size.test.js:18-30`）。app.js 裡不能出現 CodeMirror 的類名（`:32-37`）。
- `assets/station-v2/` 是 `station-ui/` 建出來並 commit 的產物（`.fankeel/map.md:88`），只用 `npm --prefix station-ui run build` 產生，不手改。
- 共用介面「gzip 的 `/station/station-data.js`」：請求帶 `Accept-Encoding` 而且含 `gzip` 時，回應加上 `content-encoding: gzip` 和 `vary: accept-encoding`，解壓後和不壓的回應逐位元組相同。沒帶時回應照舊，不加任何 header。
- 這是共用的 checkout：另一個 session（mobile-station）在自己的分支上重做 /m。`station-ui/src/components/Mobile*` 一律不碰，也不加進 commit。
- 工作樹裡有別人還沒提交的改動，例如 `.fankeel/profile.json` 和 evidence 檔。commit 只 `git add` 本 task 列出的路徑，不用 `git add -A` 或 `-u`。
- 版本號由 land 去 bump（bug fix 升 patch），這兩個 task 都不改 `package.json` 或 plugin manifest 的版本。

## Risks

- 兩次請求的 station-data.js 可能因為 model 重新 gather 而不同，「逐位元組相同」的斷言就會偶發紅。這會影響 Task 1。Task 1 的測試把 `memoMs: 60e3` 傳給 `serve()`，讓 `sharedModel()` 在兩次請求之間沿用同一份 model（`scripts/station.js:553`、`:566`）。`serialize` 的時間取自 `model.generatedAt`（`lib/station.js:1234`），所以同一份 model 序列化出來的結果是固定的。
- 11 MB 用同步 gzip 會卡住 event loop 幾百毫秒。這會影響 Task 1。所以改用非同步的 `zlib.gzip`，等級設 `Z_BEST_SPEED`。壓縮失敗時退回不壓的回應，不讓請求掛掉。
- 共用 checkout 裡如果有鄰居對 `station-ui/src/**` 還沒提交的改動，`npm run build` 會把它一起建進 bundle。這會影響 Task 2。Task 2 在 build 之前先跑 `git status --porcelain station-ui/src`，只能看到 `App.tsx` 和 `lib/poll.js`；看到別的檔就停下來回報，不要 build。
- 加了 `signal` 之後，既有的斷言 `asked.opts` 會和 `{ cache: 'no-store' }` 對不上（`tests/station-v2-poll.test.js:45`）。這會影響 Task 2，Task 2 的 Step 1 會把這條斷言改寫。

## Task 1: station-data.js 依 Accept-Encoding 回 gzip

**Files:**
- Modify: `scripts/station.js:749-759` — `/station/station-data.js` 這條路由先序列化一次，請求帶 gzip 時壓縮後再送，並加上 `content-encoding` 和 `vary`
- Read: `tests/station-v2-serve.test.js` — 照抄 `fixture()` 和 `served()` 的寫法
- Read: `tests/tmp.js` — `tmp(prefix)` 會開一個暫存目錄
- Read: `lib/registry.js` — `ensureLayout`、`writeSession`
- Test: `tests/station-data-gzip.test.js`

**Interfaces:**
- Consumes: `serve({ configDir, port, idleMs, memoMs, open }) → Promise<{ url, close }>`（`scripts/station.js`）
- Produces: `GET /station/station-data.js`。帶 `Accept-Encoding: …gzip…` 時回 `200`，header 有 `content-type: text/javascript; charset=utf-8`、`content-encoding: gzip`、`vary: accept-encoding`、`cache-control: no-store`，body 是 gzip。沒帶 gzip 時回應和改動前一樣。

**Dispatch:** implementer, sonnet — 計畫裡已經寫好全部程式碼，照抄再加測試。

1. 寫一個會失敗的測試。新建 `tests/station-data-gzip.test.js`：

In `tests/station-data-gzip.test.js`, the whole file:

```js
'use strict';
// index 共用介面「gzip 的 /station/station-data.js」：帶 Accept-Encoding 且含 gzip 時回
// content-encoding: gzip 與 vary: accept-encoding，解壓後與不壓的回應逐位元組相同；不帶時照舊。
// 手機經 Tailscale 抓 11 MB 的原文抓不完，畫面停在「讀取中…」（docs/90-agent/plans/2026-11-22-todo-patrol-4-index.md）。
// fixture() 與 served() 照抄 tests/station-v2-serve.test.js；memoMs 拉長，兩次請求讀同一份 model。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const zlib = require('node:zlib');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const ID = 'aaaaaaaa-6666-4666-8666-666666666666';
const DATA = 'station/station-data.js';

function fixture() {
    const base = tmp('fankeel-station-gzip-');
    const cfg = path.join(base, 'cfg');
    const ws = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(ws);
    const at = new Date().toISOString();
    registry.writeSession(ws, ID, { task: 'gzip', stage: 'build', route: ['survey', 'build'], active: true, claims: [], started: at, updated: at, configDir: cfg });
    // Seeded so the server never runs its once-only auto-scan of this machine's drives.
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(ws)]: at }, null, 2) + '\n');
    return { cfg, ws };
}

// The body as raw bytes: a gzip answer is not utf8 until it is unzipped. node:http sends no
// Accept-Encoding of its own, so `headers` is the whole of what the server sees.
const raw = (url, headers) => new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'GET', agent: false, headers }, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
});

async function served(fn) {
    const f = fixture();
    const { serve } = require('../scripts/station.js');
    const prev = process.cwd();
    let s = null;
    try {
        process.chdir(f.ws);
        s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, memoMs: 60e3, open: false });
        await fn((p, headers = {}) => raw(s.url + p, headers));
    } finally {
        if (s) s.close();
        process.chdir(prev);
    }
}

test('asked with Accept-Encoding: gzip, station-data.js answers gzip that unzips to the plain answer byte for byte', () => served(async (get) => {
    const plain = await get(DATA);
    const zipped = await get(DATA, { 'accept-encoding': 'gzip, deflate, br' });
    assert.equal(plain.status, 200);
    assert.equal(zipped.status, 200);
    assert.equal(zipped.headers['content-encoding'], 'gzip');
    assert.equal(zipped.headers.vary, 'accept-encoding');
    assert.match(zipped.headers['content-type'], /^text\/javascript; charset=utf-8$/);
    assert.equal(zipped.headers['cache-control'], 'no-store');
    const unzipped = zlib.gunzipSync(zipped.body);
    assert.ok(unzipped.equals(plain.body), 'unzipped ' + unzipped.length + ' bytes, plain ' + plain.body.length);
    assert.ok(plain.body.toString('utf8').includes('window.STATION'));
    assert.ok(zipped.body.length < plain.body.length, 'gzip ' + zipped.body.length + ' is not smaller than ' + plain.body.length);
}));

test('with no Accept-Encoding, station-data.js answers as before: no content-encoding, no vary', () => served(async (get) => {
    const r = await get(DATA);
    assert.equal(r.status, 200);
    assert.equal(r.headers['content-encoding'], undefined);
    assert.equal(r.headers.vary, undefined);
    assert.equal(r.headers['cache-control'], 'no-store');
    assert.ok(r.body.toString('utf8').includes('window.STATION'));
}));

test('an Accept-Encoding without gzip is answered plain', () => served(async (get) => {
    const r = await get(DATA, { 'accept-encoding': 'br, deflate' });
    assert.equal(r.status, 200);
    assert.equal(r.headers['content-encoding'], undefined);
    assert.ok(r.body.toString('utf8').includes('window.STATION'));
}));
```

2. 跑一次，確認它失敗。第一個測試應該在 `content-encoding` 那行紅，因為現在拿到的是 `undefined`，不是 `'gzip'`：

```
node --test tests/station-data-gzip.test.js
```

3. 寫最小的實作。把 `scripts/station.js:749-759` 整段換成下面這段，只改 `/station/station-data.js` 這條路由：

In `scripts/station.js`, replace the `/station/station-data.js` route (lines 749-759) with:

```js
        if (req.method === 'GET' && url.pathname === '/station/station-data.js') {
            // Per request, which is what keeps the header's promise that a
            // served page re-reads the registries on every load. `?cleared=N`
            // is what `/clear-stale` redirects with, and the only thing this
            // server takes from a query string: digits only, because anything
            // else is somebody's typing and the page says nothing rather than
            // echoing it into a script.
            const said = url.searchParams.get('cleared');
            const cleared = said !== null && /^\d+$/.test(said) ? Number(said) : undefined;
            const body = station.serialize(sharedModel(), { serve: true, nonce, plugin: PLUGIN, cleared });
            const type = 'text/javascript; charset=utf-8';
            // The answer runs to 11 MB, which a phone through Tailscale never finished reading
            // before the next poll began (docs/90-agent/plans/2026-11-22-todo-patrol-4-index.md,
            // 「讀取中」). A browser that says gzip gets it gzipped: async and at the fastest
            // level, so a 3 s poll does not hold the event loop; a failed zip answers plain.
            // With no gzip asked the answer is what it always was.
            if (/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))) {
                const zlib = require('node:zlib');
                try {
                    const zipped = await new Promise((resolve, reject) => zlib.gzip(body, { level: zlib.constants.Z_BEST_SPEED }, (e, out) => (e ? reject(e) : resolve(out))));
                    return send(200, type, zipped, Object.assign({ 'content-encoding': 'gzip', vary: 'accept-encoding' }, noStore));
                } catch (e) {
                    return send(200, type, body, noStore);
                }
            }
            return send(200, type, body, noStore);
        }
```

4. 再跑一次，這次要全綠。也跑一次既有的 serve 測試，確認沒有弄壞：

```
node --test tests/station-data-gzip.test.js tests/station-v2-serve.test.js
```

5. Commit：

```
git add scripts/station.js tests/station-data-gzip.test.js
git commit -m "station: gzip station-data.js when the browser asks for it" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: 輪詢加 in-flight guard 和 20 秒 timeout，然後重建 bundle

**Files:**
- Modify: `station-ui/src/lib/poll.js` — 新增 `READ_MS` 和 `guarded()`；`readOnce` 加上第三個參數 `ms`、AbortController 和 timeout
- Modify: `station-ui/src/App.tsx` — `useStation` 的 tick 改用 `guarded()` 包起來
- Modify: `assets/station-v2/app.js` — 用 `npm --prefix station-ui run build` 重建，不手改。這兩個檔只會打包進 app.js；editor.js、review.js、app.css、review.css、index.html 應該建出來不變，有變的話一併 commit，並在回報裡寫出來
- Read: `tests/station-bundle-size.test.js` — app.js 的上限 841,854 bytes
- Read: `tests/station-v2-bundle.test.js` — 建好的 bundle 要符合的形狀
- Test: `tests/station-v2-poll.test.js`

**Interfaces:**
- Consumes: none
- Produces: `READ_MS = 20000`；`readOnce(fetchImpl, url = '/station/station-data.js', ms = READ_MS) → Promise<{ ok: true, text: string } | { ok: false, status: number }>`，超過 `ms` 就 abort，回 `{ ok: false, status: 0 }`；`guarded(run: () => Promise<unknown>) → () => Promise<boolean>`，前一次還沒結束時回 `false`，不呼叫 `run`；`assets/station-v2/`（共用介面，B 組會拿去用）

**Dispatch:** implementer, sonnet — 計畫裡已經寫好全部程式碼；build 和大小測試是照順序執行的指令。

1. 寫會失敗的測試。在 `tests/station-v2-poll.test.js` 裡，把 `readOnce turns what fetch does into what step reads` 這個測試（`:40-48`）整段換成下面這段，再把兩個新測試加在它後面：

In `tests/station-v2-poll.test.js`, replace the `readOnce turns what fetch does…` test and append two tests after it:

```js
test('readOnce turns what fetch does into what step reads', async () => {
    const P = await load();
    let asked = null;
    const ok = await P.readOnce(async (url, opts) => { asked = { url, opts }; return { ok: true, status: 200, text: async () => TEXT }; });
    assert.deepEqual(ok, { ok: true, text: TEXT });
    assert.equal(asked.url, '/station/station-data.js');
    assert.equal(asked.opts.cache, 'no-store');
    assert.ok(asked.opts.signal instanceof AbortSignal, 'readOnce passes fetch a signal it can abort');
    assert.deepEqual(await P.readOnce(async () => ({ ok: false, status: 404 })), { ok: false, status: 404 });
    assert.deepEqual(await P.readOnce(async () => { throw new TypeError('Failed to fetch'); }), { ok: false, status: 0 });
});

// index「讀取中」：readOnce 沒有 timeout，手機抓不完時 step() 一直沒被呼叫，畫面停在 START。
test('readOnce gives up after READ_MS (20 s), aborts the fetch, and step then says why', async () => {
    const P = await load();
    assert.equal(P.READ_MS, 20000);
    let signal = null;
    // 一個永遠不回的 fetch：不理 abort，所以這裡驗的是 readOnce 自己的計時，不靠 fetch 配合。
    const hung = (url, opts) => { signal = opts.signal; return new Promise(() => {}); };
    const t0 = Date.now();
    const r = await P.readOnce(hung, undefined, 30);
    assert.deepEqual(r, { ok: false, status: 0 });
    assert.ok(Date.now() - t0 < 2000, 'readOnce waited ' + (Date.now() - t0) + ' ms past a 30 ms timeout');
    assert.equal(signal.aborted, true, 'the fetch was not aborted');
    const s = P.step(P.START, r, 5000);
    assert.equal(s.loading, false);
    assert.match(s.error.why, /連不上 station serve/);
    // body 讀到一半卡住也算：text() 不回時同樣在時間到時放手。
    const slowBody = async () => ({ ok: true, status: 200, text: () => new Promise(() => {}) });
    assert.deepEqual(await P.readOnce(slowBody, undefined, 30), { ok: false, status: 0 });
});

// index「讀取中」：useStation 每 3 秒照發，前一次還沒回也發；guarded 讓還在跑時的下一拍直接跳過。
test('guarded skips a call while the last one is still out, and runs again once it is done', async () => {
    const P = await load();
    let runs = 0;
    let finish = null;
    const tick = P.guarded(() => { runs++; return new Promise((r) => { finish = r; }); });
    const first = tick();
    assert.equal(await tick(), false, 'a second tick started while the first was out');
    assert.equal(runs, 1);
    finish();
    assert.equal(await first, true);
    const again = tick();
    assert.equal(runs, 2);
    finish();
    assert.equal(await again, true);
    const boom = P.guarded(async () => { throw new Error('x'); });
    await assert.rejects(boom(), /x/);
    await assert.rejects(boom(), /x/, 'a run that threw left the guard shut');
});
```

2. 跑一次，確認它失敗。`asked.opts.signal` 現在是 `undefined`，`P.READ_MS` 和 `P.guarded` 都還不存在：

```
node --test tests/station-v2-poll.test.js
```

3. 寫最小的實作。在 `station-ui/src/lib/poll.js` 裡，把 `readOnce`（`:29-38`）整段換成下面這段：

In `station-ui/src/lib/poll.js`, replace `readOnce` with:

```js
/** 一次讀取最多等這麼久；手機經 Tailscale 抓不完時，時間到就放手，讓 step() 說出原因。 */
export const READ_MS = 20000;

/** fetch → step 讀的結果。超過 ms 就 abort 並回 { ok: false, status: 0 }；body 讀到一半卡住也算在內。 */
export async function readOnce(fetchImpl, url = '/station/station-data.js', ms = READ_MS) {
  const ctrl = new AbortController();
  let timer;
  const late = new Promise((resolve) => {
    timer = setTimeout(() => {
      ctrl.abort();
      resolve({ ok: false, status: 0 });
    }, ms);
  });
  const read = (async () => {
    try {
      const r = await fetchImpl(url, { cache: 'no-store', signal: ctrl.signal });
      if (!r.ok) return { ok: false, status: r.status };
      return { ok: true, text: await r.text() };
    } catch {
      return { ok: false, status: 0 };
    }
  })();
  try {
    return await Promise.race([read, late]);
  } finally {
    clearTimeout(timer);
  }
}

/** 包住一個非同步動作：前一次還沒結束就不再開始，回 false；跑完回 true，丟出的錯照樣丟出，鎖照樣打開。 */
export function guarded(run) {
  let busy = false;
  return async () => {
    if (busy) return false;
    busy = true;
    try {
      await run();
    } finally {
      busy = false;
    }
    return true;
  };
}
```

4. 在 `station-ui/src/App.tsx` 裡，先把第 22 行的 import 改掉：

In `station-ui/src/App.tsx`, line 22:

```tsx
import { POLL_MS, START, guarded, loadOf, readOnce, step } from '@/lib/poll.js';
```

5. 再把同一個檔的 `useStation`（`:63-80`）整段換成下面這段：

In `station-ui/src/App.tsx`, replace `useStation` with:

```tsx
function useStation() {
  const [state, setState] = useState(START);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let alive = true;
    // 前一次還沒回來就跳過這一拍：手機上一次讀超過 3 秒時，疊起來的請求會互相拖住，一次都讀不完。
    const tick = guarded(async () => {
      const result = await readOnce((url: string, opts: RequestInit) => fetch(url, opts));
      if (alive) setState((prev) => step(prev, result, Date.now()));
    });
    void tick();
    const timer = setInterval(tick, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [round]);
  return [state, () => setRound((n) => n + 1)] as const;
}
```

6. 跑測試，這次要全綠：

```
node --test tests/station-v2-poll.test.js
```

7. 重建 bundle。先確認 `station-ui/src` 底下只有這個 task 的兩個檔有改動。`git status --porcelain station-ui/src` 只能印出 `App.tsx` 和 `lib/poll.js` 兩行，看到其他檔就停下來回報，不要 build。確認沒問題後，再跑型別檢查和 build：

```
git status --porcelain station-ui/src
npm --prefix station-ui run check
npm --prefix station-ui run build
```

8. 跑 bundle 的大小和形狀測試，再跑一次 serve 測試。app.js 要在 841,854 bytes 以下，`@slow` 的瀏覽器測試跳過：

```
node --test --test-skip-pattern=@slow tests/station-bundle-size.test.js tests/station-v2-bundle.test.js tests/station-v2-serve.test.js tests/station-v2-poll.test.js
```

9. Commit。只加這個 task 的路徑，`Mobile*` 不加：

```
git status --porcelain assets/station-v2
git add station-ui/src/lib/poll.js station-ui/src/App.tsx tests/station-v2-poll.test.js assets/station-v2
git commit -m "station-ui: poll skips a tick while one is out and gives up after 20 s; rebuild station-v2" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| 手機的 session 頁要等 App 輪詢 `/station/station-data.js`（`station-ui/src/components/Mobile.tsx:431`）。 | struck — 根本的修法（/m 不讀 station-data.js）留給手機版重做的 session；這一組只讓這份資料抓得到（Task 1、Task 2） |
| 那份回應有 11,136,670 bytes，在 loopback 上要 2.9 秒才回完。`send` 原樣送出，沒有 gzip | Task 1 |
| `readOnce` 沒有 timeout（`station-ui/src/lib/poll.js:33`）。`useStation` 每 3 秒就發一次新的請求，前一次還沒回來也照發 | Task 2 |
| A 組做止血，讓資料抓得到、抓不到時會說：gzip、in-flight guard 與 timeout。 | Task 1, Task 2 |
| station-ui-12 station 新 bundle｜沒重拍 — bundle 在 12b2d2da7 重建過，但 28888 的重拍沒做 | Task 2 (rebuild only; B shoots and closes station-ui-12) |
