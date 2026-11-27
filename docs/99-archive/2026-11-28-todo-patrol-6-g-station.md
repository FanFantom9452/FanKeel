---
status: design-intent
task: task-20261127T172551
---

# TODO 全表盤點第六輪 G：v3 重啟橫幅、重建 v3 bundle、重啟後重拍 Implementation Plan

**Goal:** 開著的 /v3 分頁在 station 重啟或 plugin 檔更新後看得出自己過期（station-118），在 B 改完 `station-ui/src/v3/task/`、L 把 `blocks` 接進 v3 的任務卡之後重建 `assets/station-v3/`，並在 28888 換上新 station 之後重拍 station-ui-12、station-ui-24、station-ui-27 要的頁，照 render reviewer 的回覆關檔或另開 TODO。
**Architecture:** Task 1 讓 `/station/v3/now.json` 多帶兩個欄位：`boot`（這次 serve() 的 id，`<pid>-<12 hex>`）與 `stale`（`restarting || stale()`，磁碟上的 plugin 已和啟動時不同）；`station-ui/src/v3/now/boot.tsx` 記住頁面第一次看到的 `boot`，之後輪詢到不同的 `boot` 就是重啟、`stale: true` 就是程式已換，Shell 在頂列下畫 `RestartBanner`（`data-block="shell-restart"`），按「重新載入」重載。Task 2 先確認 L 組已把 `blocks` 接進 `lib/station-v3-card.js` 的 `cardOf` 與 `station-ui/src/v3/types.ts` 的 `Card`（`grep -n changeMapOf lib/station-v3-card.js`），再以 `npm --prefix station-ui run build -- --outDir <scratch>` 打一次（v3Bundle() 跟著寫到 scratch 的 `station-v3/`），只把三個 v3 檔拷回 `assets/station-v3/`，不碰 `assets/station-v2/`。Task 3 在 session 內：先拍 28890 fixture（跑 checkout 的程式，不必等重啟）上 station-ui-24 與 station-ui-27 的格，再等 land 的 release 與 plugin update 之後重啟 28888，拍 station-ui-12 的格與 v3-home，派 `fankeel:fankeel-render-reviewer` 判。
**Tech Stack:** Node >= 22.13（`package.json` engines）；station-ui 的 `vite` 8.3.8、`react` 19.3.1、`typescript` 7.0.2、`vitest` 5.1.0、`lucide-react` 1.72.0、`@testing-library/react` 16.3.3（`station-ui/package.json`，版本釘死）；`scripts/render.js` 走本機 Chrome。
**Spec:** [../../../.fankeel/build/task-20261127T172551/design.md](../../../.fankeel/build/task-20261127T172551/design.md)
**Planned at:** 878ba5074

這組的規格是四條 TODO 的「完成條件：」（index 的 G 列）：`docs/90-agent/todo/station-118.md:10`、`docs/90-agent/todo/station-ui-27.md:13`、`docs/90-agent/todo/station-ui-24.md:13`、`docs/90-agent/todo/station-ui-12.md:27`。design.md 的 `## 做法` 檔案表屬 A、B、D 組，不在這裡。index 的 G 列 depends on 是 A、B、L：Task 2 要在 B 的 `station-ui/src/v3/task/`（B Task 3）與 L 的接線（`lib/station-v3-card.js` 的 `changeMapOf`、`types.ts` 的 `Card.blocks?`，L 又等 B 的 `blocksFor`）都 commit 之後才做；Task 3 讀 A 改過的 `.fankeel/render.json`，Step 5 在 28888 看 L 的 card `blocks`；Task 1 不讀 A、B、L 的檔，可以先做。`blocks` 接線原本在這組的 Task 2，現在整段在 L 組的 plan（`2026-11-28-todo-patrol-6-l-card-wire.md`）。

## Global Constraints

- `assets/station-v3/` 只由 `npm --prefix station-ui run build` 產生，不手改（`CONTRIBUTING.md:26`「Never hand-edit a file `station.js serve` writes」同一個原則；index `## 共用介面` 的 station v3 bundle 列：G 重建，B 只改 `station-ui/src/v3/task/` 原始碼，不重建）。
- `assets/station-v2/` 不是這組的檔：工作樹裡它已經有別人的改動（session 開始時 `git status` 列 `M assets/station-v2/app.css`）。Task 2 的 build 寫進 scratch，再只拷三個 v3 檔；任何 commit 都不 `git add assets/station-v2`。
- v3 的 bundle 夾只放 `index.html`、`app.js`、`app.css`：`scripts/station.js:122` 的 `STATIC_V3` 只認這三個名字。
- `lib/` 是 CommonJS、`'use strict'`、4 格縮排，純函式直接測（`CONTRIBUTING.md`）；`station-ui/src/` 是 ESM TypeScript strict、2 格縮排。每個 export 都要有 importer（`tests/source.test.js`）：B 的 `Block` 由 L 組的 `types.ts` import，不是這組的事。
- 鄰居 session 正在改 `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`，這組一個都不碰（index 第 13 行）。
- `/station/v3/*` 的 200 帶 body 的弱 ETag，If-None-Match 相同回 304（`scripts/station.js:927`-`:942`，`tests/station-v3-routes.test.js:140`）；這組只往 now.json 的 body 加欄位，ETag 的算法不動。
- station-ui 的 devDependencies 版本全部釘死；這組不加、不升任何套件。根目錄 `package.json` 沒有 `"dependencies"`。
- v3 的點擊目標至少 44px：按鈕用 `min-h-11 min-w-11`（`station-ui/src/v3/Shell.tsx:34` 的 `TOOL`）；帶 `.truncate` 的元素一定要有 `title`（`station-ui/src/v3/shell.test.tsx:100`）。
- 測試的暫存資料夾一律 `require('./tmp.js')`（`tests/tmp.js:27`），不自己 `fs.mkdtempSync`。在行程內呼叫 `serve()` 的測試先 `process.chdir` 到 fixture 旁，免得 checkout 自己的 registry 混進 now.json（`tests/station-v3-routes.test.js:96`-`:106`）。
- `FANKEEL_BROWSER` 給 Chrome 的完整路徑 `C:\Program Files\Google\Chrome\Application\chrome.exe`；給 `Chrome` 這個字會退到 Edge，Edge 在這台機器 exit 0 卻不寫 PNG。`render.js` 接受並忽略 `--session`。
- 不要 `find`／`grep` 進 `station-ui/.fankeel/`：hook 會擋。
- 共用 checkout：不 `git stash`、`git checkout`、`git reset`、`git clean`；commit 前跑 `git diff --cached --name-only`，只能出現這個 task 列在 Files 的路徑，多了別人的檔就停下來回報。
- commit 訊息符合 `.fankeel/profile.json:22` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- `docs/90-agent/todo/*.md` 一律透過 `scripts/todo.js` 改，不手改：`done <id> --sha <sha> [--record <text> --commits <sha,sha>]`、`amend <id> --append <text>`、`new --label --title --description --state --body`（`scripts/todo.js:90`-`:91`）。
- 暫存檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/`（先 `mkdir -p`），不放系統 temp。shell 狀態不跨呼叫：每個用到 `$R` 的 code block 自己開頭重設 `R=`。
- 派出去的 implementer 只跑自己的測試指令；整套 `suite.js --fast` 由 build session 在 commit 一組前跑。
- 版本號（`scripts/version.js`）與 plugin update 是 land 的 release 做的事，build 不 bump 版本。

## Risks

- `stale()` 是 `diskFingerprint(PLUGIN)`（`lib/serve.js:59`，幾個 stat 加讀一次 `assets/station/index.html`），now.json 每 3 秒（`station-ui/src/v3/api.ts:7` 的 `POLL_MS`）每個分頁都會叫一次 — Task 1 — Step 3 只在 now.json 這一條路由算，其他 v3 路由不加；`tests/station-v3-budget.test.js` 有 payload 與時間的預算，Step 4 一起跑。
- 同一行程連開兩個 `serve()` 時 pid 相同、`started` 可能落在同一毫秒，只拿 pid 與時間當 `boot` 會撞 — Task 1 — `boot` 加 6 bytes 的 `crypto.randomBytes`；測試的第二案就是同一行程關掉再開。
- 先關掉的 serve() 留下的 `serve.json` 會讓第二個 serve() 去併第一個 — Task 1 — `close()` 會刪掉 record（`scripts/station.js:1942`），測試照順序先 `close()` 再開第二個。
- L 的接線還沒落地就打 bundle，出貨的任務卡讀不到 `blocks`，Task 3 Step 5 在 28888 印 `blocks missing` — Task 2 — Step 1 先 `grep -n changeMapOf lib/station-v3-card.js`、`grep -n 'blocks?: Block\[\]' station-ui/src/v3/types.ts` 並檢查 B 的 `blocksFor` 是函式，任一不符就停，不打 bundle。
- B 或 L 還沒全部 commit，bundle 少了 B 的任務卡或 L 的型別 — Task 2 — Step 1 的 `git status --porcelain lib/station-v3-card.js station-ui/src/v3 tests/station-v3-card.test.js` 要沒有輸出；Step 4 把 `station-ui/src/v3/task/*.tsx`（不含測試）裡每個 `data-block` 值都在 app.js 裡找一次，任何一個 0 就停下回報。
- build 也會重寫 v2 與延後載入的入口 — Task 2 — `--outDir` 指到 scratch，`v3Out()`（`station-ui/vite.config.ts:83`）讓 v3 跟著寫到 scratch 的 `station-v3/`；只拷三個 v3 檔，Step 3 的 `git status --porcelain assets/station-v2` 要跟 build 之前一樣。
- 28888 送的是已安裝的 plugin，plugin update 要等 land 的 release 才拿得到這次的版本（station-ui-12 上一輪就卡在這裡）— Task 3 — Step 4 先比 28888 送的 `/station-v3/app.js`、`/station-v2/app.js` 與 checkout 的位元組數；不一樣就把 Step 5 起列進收工清單，等 land 跑完 `claude plugin update fankeel@fankeel` 再做，Task 3 在那之前不標 complete。
- station-ui-24 的完成條件除了五格 ship，還要另外五條 TODO 先關（ask-4、pane-21、pane-30、station-ui-21、station-103，現在都是 `state: watch`）才能封存第五輪 — Task 3 — Step 9 只在那五條都不是 watch 時才 `done`；否則 `amend --append` 記下這次的 ship 與 ledger，條目留著。
- station-ui-24 點名的 `m-gate-sheet`、`m-session` 不在 `.fankeel/render.json` — Task 3 — Step 2 自己寫：`m-gate-sheet` 是 `m-ask`、`m-ask-multi` 兩格裡的底部抽屜（`--stress` 那輪看它），`m-session` 是 28890 的 `/m#/s/f0c05000-0000-4000-8000-000000000001`，`ready` 等 `[data-block="m-session-head"]`（`station-ui/src/components/MobileSession.tsx:551`）。
- station-ui-12 列的頁有幾列已被四頁外殼換掉（上一輪 `docs/90-agent/plans/2026-11-24-todo-patrol-5-l-bundle-shoot.md:40`-`:41` 的對應）— Task 3 — 照那張對應拍，對應寫進完成紀錄。
- 重啟 28888 時停掉的是使用者正在用的 station — Task 3 — Step 5 先等 station 自己的 stale 重啟（`scripts/station.js:500` 的 `restart`），拿 `pid-before.txt` 比，pid 沒換才停掉舊的、從新的 cache 起新的。

## Task 1: v3 的 now.json 帶 boot 與 stale，Shell 畫重啟橫幅

**Files:**
- Modify: `scripts/station.js:482-985` — `:489` 的 `fingerprint` 旁邊加 `boot`；`:952` 的 now.json 200 多帶 `boot`、`stale`
- Modify: `station-ui/src/v3/Shell.tsx` — 讀 `useBootWatch(now)`，header 底下畫 `<RestartBanner>`
- Modify: `station-ui/src/v3/now/boot.tsx` — 新檔：`Boot`、`BootState`、`bootState()`、`useBootWatch()` 與 `data-block="shell-restart"` 的 `RestartBanner`
- Test: `tests/station-v3-reload.test.js`
- Test: `station-ui/src/v3/now/boot.test.tsx`
- Read: `station-ui/src/v3/api.ts` — `usePoll`、`POLL_MS`（3000）、`resetApi()`；304 時回記住的 body
- Read: `station-ui/src/v3/shell.test.tsx` — 假 fetch 的寫法（`:19`-`:28`）
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant`、`size`
- Read: `lib/serve.js` — `diskFingerprint()`（`:59`）
- Read: `lib/registry.js` — `ensureLayout()`
- Read: `tests/tmp.js` — 暫存資料夾
- Read: `tests/station-v3-routes.test.js` — `served()` 的 chdir 與 serve() 參數（`:94`-`:112`）

Task 1 不碰 `types.ts`（L 組改其中的 `Card`）：`NowPayload` 照舊，`boot`／`stale` 用交集型別加在 Shell。伺服器欄位與頁面讀它是同一個 test cycle（node 測試證明欄位，vitest 證明頁面讀它），所以在同一個 task；狀態與橫幅放同一個新檔，`Modify:` 守在 `FILE_CAP`（3）。

**Interfaces:**
- Consumes: none
- Produces: `GET /station/v3/now.json` 的 200 body 多兩個欄位 `boot: string`（`/^\d+-[0-9a-f]{12}$/`，每次 serve() 一個）與 `stale: boolean`；`station-ui/src/v3/now/boot.tsx` 的 `type Boot = { boot?: string; stale?: boolean } | null | undefined`、`type BootState = 'same' | 'restarted' | 'stale'`、`bootState(first: string | null, now: Boot): BootState`、`useBootWatch(now: Boot): BootState`、`RestartBanner({ state, onReload }: { state: BootState; onReload?: () => void })`，畫 `[data-block="shell-restart"][data-state="restarted"|"stale"]` 與 `[data-action="reload"]`；Task 2 在 app.js 裡找 `shell-restart`

**Flows:** none
**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫會失敗的 node 測試。新檔 `tests/station-v3-reload.test.js`：

In `tests/station-v3-reload.test.js`, the whole file:

```js
'use strict';
// station-118: an open /v3 tab polls /station/v3/now.json and nothing else, so the poll is where a
// restarted station has to show. Each serve() names itself in now.json's `boot`, and `stale` says
// the plugin on disk is no longer the code this process runs (scripts/station.js, diskFingerprint).
// A tab that saw one boot and polls a station with another draws the banner (station-ui/src/v3/now/).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const CLOCK = Date.now();
const NOW = '/station/v3/now.json';

function fixture() {
    const base = tmp('fankeel-station-v3-reload-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: new Date(CLOCK).toISOString() }) + '\n');
    return { cfg, r1 };
}

const get = (port, pathname, headers) => new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: pathname, method: 'GET', headers: headers || {} }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end();
});

// serve() adds the registry above process.cwd() to its roots; the checkout's own would put its
// real sessions into now.json, so it starts beside the fixture.
async function start(fx) {
    const back = process.cwd();
    process.chdir(path.dirname(fx.cfg));
    try {
        const s = await serve({ configDir: fx.cfg, port: 0, idleMs: 60e3, memoMs: 60e3, open: false, clock: () => CLOCK });
        return { s, port: Number(new URL(s.url).port) };
    } finally {
        process.chdir(back);
    }
}

test('one station answers now.json with the same boot on every poll, stale false, and 304 for its own ETag', async () => {
    const fx = fixture();
    const { s, port } = await start(fx);
    try {
        const first = await get(port, NOW);
        assert.equal(first.status, 200, first.text);
        const body = JSON.parse(first.text);
        assert.match(body.boot, /^\d+-[0-9a-f]{12}$/);
        assert.ok(body.boot.startsWith(process.pid + '-'), 'the boot starts with the pid /station/health names');
        assert.equal(body.stale, false, 'nothing on disk moved since this serve() started');
        const again = await get(port, NOW);
        assert.equal(JSON.parse(again.text).boot, body.boot);
        const kept = await get(port, NOW, { 'if-none-match': first.headers.etag });
        assert.equal(kept.status, 304, 'inside one tick nothing moved, so the poll keeps its body');
    } finally {
        s.close();
    }
});

test('a poll that reaches the restarted station gets a 200 with another boot, even with the old ETag', async () => {
    const fx = fixture();
    const a = await start(fx);
    const before = await get(a.port, NOW);
    a.s.close();
    const b = await start(fx);
    try {
        const after = await get(b.port, NOW, { 'if-none-match': before.headers.etag });
        assert.equal(after.status, 200, 'the old ETag names the old boot, so it cannot match');
        const was = JSON.parse(before.text).boot;
        const now = JSON.parse(after.text).boot;
        assert.notEqual(now, was, 'a restart is a new boot, though the pid and the minute are the same');
        assert.equal(JSON.parse(after.text).stale, false);
    } finally {
        b.s.close();
    }
});
```

2. 跑它，看它失敗（`body.boot` 是 undefined，`assert.match` 紅）：

```bash
cd F:/ymlab/fankeel
node --test tests/station-v3-reload.test.js
```

3. 改 `scripts/station.js`。在 `scripts/station.js:489` 的 `const fingerprint = diskFingerprint(PLUGIN);` 之後加一行（`crypto` 在檔頭已經 require，`:938` 在用）：

In `scripts/station.js`, after `const fingerprint = diskFingerprint(PLUGIN);`, add:

```js
    // station-118: this serve()'s name in /station/v3/now.json. A /v3 tab polls only the JSON, so a
    // tab that remembers one boot and reads another knows the station restarted under it. The pid
    // alone repeats when one process serves twice (the tests), so six random bytes go after it.
    const boot = process.pid + '-' + crypto.randomBytes(6).toString('hex');
```

In `scripts/station.js`, replace the now.json line inside the `v3Hit` try (`:952`):

```js
                if (v3Hit[1] === 'now.json') return v3(200, require('../lib/station-v3.js').nowOf(sharedModel(), nowMs));
```

In `scripts/station.js`, with:

```js
                // station-118: `boot` and `stale` ride on now.json only, the one route every /v3 tab
                // polls; `stale` asks the disk (diskFingerprint) per poll, the same question a page
                // load asks above, so the banner and the restart page agree.
                if (v3Hit[1] === 'now.json') return v3(200, Object.assign({ boot, stale: restarting || stale() },
                    require('../lib/station-v3.js').nowOf(sharedModel(), nowMs)));
```

4. 跑 node 測試與既有的 v3 路由、預算測試，全部要綠：

```bash
cd F:/ymlab/fankeel
node --test tests/station-v3-reload.test.js tests/station-v3-routes.test.js tests/station-v3-now.test.js
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node --test tests/station-v3-budget.test.js
```

5. 寫會失敗的頁面測試。新檔 `station-ui/src/v3/now/boot.test.tsx`：

In `station-ui/src/v3/now/boot.test.tsx`, the whole file:

```tsx
// station-ui/src/v3/now/boot.test.tsx — station-118：v3 分頁輪詢打到重啟後的 station（boot 換了）或程式已換（stale），頂列下出現橫幅。
import { fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { Shell } from '../Shell';
import { bootState, RestartBanner } from './boot';

// Shell 只讀 waiting、running、recent；其餘欄位照 NowPayload 給空的。
const nowBody = (boot: string, stale = false) => ({
  at: 1, waiting: [], running: [], recent: [], counts: {}, quota: [],
  spend: { today: 0, week: 0, total30: 0, days: [] }, boot, stale,
});

// now.json 依序回 bodies 裡的每一份，用完就一直回最後一份。
function nowSequence(bodies: unknown[]) {
  let n = 0;
  const f = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (!url.startsWith('/station/v3/now.json')) return new Response('{}', { status: 200 });
    const body = bodies[Math.min(n, bodies.length - 1)];
    n += 1;
    return new Response(JSON.stringify(body), { status: 200 });
  });
  vi.stubGlobal('fetch', f);
  return f;
}
const banner = () => document.querySelector('[data-block="shell-restart"]');

beforeEach(() => {
  resetApi();
  location.hash = '#/';
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('bootState', () => {
  it('is same until a boot other than the first arrives, and stale when the disk moved', () => {
    expect(bootState(null, null)).toBe('same');
    expect(bootState('1-aaaaaaaaaaaa', { boot: '1-aaaaaaaaaaaa', stale: false })).toBe('same');
    expect(bootState('1-aaaaaaaaaaaa', { boot: '1-bbbbbbbbbbbb', stale: false })).toBe('restarted');
    expect(bootState('1-aaaaaaaaaaaa', { boot: '1-aaaaaaaaaaaa', stale: true })).toBe('stale');
    expect(bootState('1-aaaaaaaaaaaa', { boot: '1-bbbbbbbbbbbb', stale: true })).toBe('restarted');
    expect(bootState('1-aaaaaaaaaaaa', {})).toBe('same');
  });
});

describe('Shell restart banner', () => {
  it('shows no banner while every poll names the boot the page first saw', async () => {
    const f = nowSequence([nowBody('7-aaaaaaaaaaaa')]);
    render(<Shell><p>頁</p></Shell>);
    await waitFor(() => expect(f).toHaveBeenCalled());
    await waitFor(() => expect(document.querySelector('[data-count="waiting"]')?.textContent).toBe('0'));
    expect(banner()).toBeNull();
  });

  it('shows the restarted banner once a poll reaches a station with another boot', async () => {
    nowSequence([nowBody('7-aaaaaaaaaaaa'), nowBody('9-bbbbbbbbbbbb')]);
    render(<Shell><p>頁</p></Shell>);
    await waitFor(() => expect(banner()).not.toBeNull(), { timeout: 5000 });
    expect(banner()?.getAttribute('data-state')).toBe('restarted');
    expect(banner()?.getAttribute('role')).toBe('alert');
  });

  it('shows the stale banner when the station says its code changed on disk', async () => {
    nowSequence([nowBody('7-aaaaaaaaaaaa', true)]);
    render(<Shell><p>頁</p></Shell>);
    await waitFor(() => expect(banner()?.getAttribute('data-state')).toBe('stale'));
  });
});

describe('RestartBanner', () => {
  it('draws nothing for same, and a 44 px reload button that calls onReload otherwise', () => {
    const { container } = render(<RestartBanner state="same" />);
    expect(container.innerHTML).toBe('');
    const onReload = vi.fn();
    render(<RestartBanner state="restarted" onReload={onReload} />);
    const button = document.querySelector('[data-action="reload"]') as HTMLElement;
    expect(button.className).toContain('min-h-11');
    fireEvent.click(button);
    expect(onReload).toHaveBeenCalledTimes(1);
  });
});
```

6. 跑它，看它失敗（`./boot` 還不存在）：

```bash
cd F:/ymlab/fankeel
npm --prefix station-ui test -- src/v3/now/boot.test.tsx
```

7. 寫 `station-ui/src/v3/now/boot.tsx`（狀態與橫幅同一個檔）：

In `station-ui/src/v3/now/boot.tsx`, the whole file:

```tsx
// station-ui/src/v3/now/boot.tsx — station-118：now.json 的 boot（這次 serve() 的 id）與 stale（磁碟上的 plugin 換了）。
// 頁面記住第一次看到的 boot；之後的輪詢帶別的 boot 就是 station 重啟過，stale 就是程式已換、重載會重啟到新版（scripts/station.js 的 restartPage）。
// 橫幅不自動重載：關卡抽屜裡打到一半的答案不該被輪詢拿走。
import { useRef } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type Boot = { boot?: string; stale?: boolean } | null | undefined;
export type BootState = 'same' | 'restarted' | 'stale';

export function bootState(first: string | null, now: Boot): BootState {
  if (!now) return 'same';
  if (first !== null && typeof now.boot === 'string' && now.boot !== first) return 'restarted';
  if (now.stale === true) return 'stale';
  return 'same';
}

// 第一份帶 boot 的資料定下這頁的 boot；之後一直拿它比，換了就停在 restarted，直到重載。
export function useBootWatch(now: Boot): BootState {
  const first = useRef<string | null>(null);
  if (first.current === null && now && typeof now.boot === 'string') first.current = now.boot;
  return bootState(first.current, now);
}

const SAYS: Record<Exclude<BootState, 'same'>, string> = {
  restarted: 'station 重新啟動過了，這一頁還是舊 station 的程式。',
  stale: 'station 的程式在磁碟上更新了，重新載入會換上新版。',
};

export function RestartBanner({ state, onReload = () => location.reload() }: { state: BootState; onReload?: () => void }) {
  if (state === 'same') return null;
  return (
    <div role="alert" data-block="shell-restart" data-state={state} className="flex flex-wrap items-center gap-2 border-t bg-sd-warn/10 px-4 py-2 text-sm">
      <span className="min-w-0 flex-1">{SAYS[state]}</span>
      <Button variant="outline" size="sm" data-action="reload" onClick={onReload} title="重新載入這一頁" className="min-h-11 min-w-11">
        <RefreshCw aria-hidden="true" />
        重新載入
      </Button>
    </div>
  );
}
```

8. 改 `station-ui/src/v3/Shell.tsx`。在 Palette 那行 import 之後加兩行：

In `station-ui/src/v3/Shell.tsx`, after the Palette import line, add:

```tsx
import { RestartBanner, useBootWatch } from './now/boot';
import type { Boot } from './now/boot';
```

In `station-ui/src/v3/Shell.tsx`, replace `const { data: now, error: live } = usePoll<NowPayload>(NOW_PATH);` with:

```tsx
  const { data: now, error: live } = usePoll<NowPayload & NonNullable<Boot>>(NOW_PATH);
  // station-118：輪詢到別的 boot（station 重啟過）或 stale（程式已換）就在頂列下畫橫幅。
  const boot = useBootWatch(now);
```

In `station-ui/src/v3/Shell.tsx`, right after the live alert block (the one that closes with a lone )} just above the closing header tag), add:

```tsx
          <RestartBanner state={boot} />
```

9. 跑頁面測試、v3 既有測試與型別檢查，全部要綠：

```bash
cd F:/ymlab/fankeel
npm --prefix station-ui test -- src/v3
npm --prefix station-ui run check
```

10. Commit：

```bash
cd F:/ymlab/fankeel
git add scripts/station.js station-ui/src/v3/Shell.tsx station-ui/src/v3/now/boot.tsx station-ui/src/v3/now/boot.test.tsx tests/station-v3-reload.test.js
git diff --cached --name-only   # 只能印出這五個檔
git commit -F - <<'MSG'
feat(station): v3 分頁在 station 重啟或程式更新後顯示重新載入橫幅

now.json 帶 boot（每次 serve() 一個）與 stale（磁碟上的 plugin 已換）；Shell 記住第一次的 boot，輪詢到不同的 boot 或 stale 就畫 shell-restart 橫幅。station-118。

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
git log -1 --format=%h
```

## Task 2: 在 B、L 與 Task 1 之後重建 `assets/station-v3/`，關 station-118

**Files:**
- Modify: `assets/station-v3/app.js` — `npm --prefix station-ui run build` 的 v3 產物，帶進 B 的任務卡、L 的 `Card.blocks?` 與 Task 1 的橫幅
- Modify: `assets/station-v3/app.css` — 同一次 build
- Modify: `docs/90-agent/todo/station-118.md` — bundle commit 之後 `todo.js done` 關檔（:10 的完成條件由 Task 1 的兩個測試達成）
- Read: `lib/station-v3-card.js` — L 組的 `changeMapOf()` 與 `cardOf` 回傳的 `blocks`；Step 1 只 grep 它
- Read: `station-ui/src/v3/types.ts` — L 組加的 `Card.blocks?: Block[]`；Step 1 只 grep 它
- Read: `lib/taskcard.js` — B Task 2 之後的 `blocksFor`；Step 1 只檢查它是函式
- Read: `assets/station-v3/index.html` — 同一次 build 也寫它，預期逐位元組不變；變了就停下回報
- Read: `station-ui/vite.config.ts` — `v3Out()`（`:83`）、`v3Bundle()`（`:113`）：v3 寫在 v2 outDir 的旁邊
- Read: `station-ui/src/v3/task/` — B 改完並 commit 的原始碼；只讀其中 `.tsx` 的 `data-block` 值
- Read: `tests/station-v2-render-json.test.js` — render.json 的 ready／act 名字要在出貨的 bundle 裡

`blocks` 的接線（`lib/station-v3-card.js` 的 `changeMapOf`、`types.ts` 的 `blocks?`、`tests/station-v3-card.test.js` 的新案與它的 commit）是 L 組的 plan（`2026-11-28-todo-patrol-6-l-card-wire.md`）；這個 task 只在它落地之後重建 bundle、關 station-118。

**Interfaces:**
- Consumes: L 的 `lib/station-v3-card.js` 的 `blocks`（index `## 共用介面`：`/station/v3/s/<id>/card` 回應多一個 `blocks` 陣列，G 只讀）；B 的 `station-ui/src/v3/task/`（index 的 station v3 bundle 列：B 只改原始碼，不重建）；Task 1 的 `[data-block="shell-restart"]`
- Produces: index `## 共用介面` 的 `station v3 bundle assets/station-v3/app.js、app.css`；Task 3 在 28888 拍的就是它

**Flows:** none
**Dispatch:** implementer, sonnet — the plan carries the commands; check, build, copy, grep, tests, commit.

1. 確認 L 的接線與 B 的原始碼都已 commit。三行都要印出東西，`git status` 那行要沒有輸出；任何一個不符就停下回報：L 組（或 B 組）還沒落地，bundle 不能打。

```bash
cd F:/ymlab/fankeel
grep -n changeMapOf lib/station-v3-card.js
grep -n 'blocks?: Block\[\]' station-ui/src/v3/types.ts
node -e "process.exit(typeof require('./lib/taskcard.js').blocksFor === 'function' ? 0 : 1)" && echo "blocksFor ok"
git status --porcelain lib/station-v3-card.js station-ui/src/v3 tests/station-v3-card.test.js
git log -1 --format='%h %s' -- lib/station-v3-card.js station-ui/src/v3/types.ts
git log -1 --format='%h %s' -- station-ui/src/v3/task/ChangeMap.tsx
```

`grep changeMapOf` 至少要兩行（定義與 `cardOf` 裡的呼叫）；`git log` 兩行要是 L 與 B 的 commit，不是 878ba5074 之前的。

2. 記下 v2 的狀態，build 到 scratch：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-build
mkdir -p "$R"
cd F:/ymlab/fankeel
git log -3 --format='%h %s' -- station-ui/src/v3/task station-ui/src/v3/now station-ui/src/v3/types.ts
git status --porcelain assets/station-v2 > "$R/v2-before.txt"
npm --prefix station-ui run build -- --outDir "$R/station-v2" --emptyOutDir
ls "$R/station-v3"
```

`ls` 要列出 `app.css`、`app.js`、`index.html` 三個檔；少了就停下回報（`v3Entry()` 沒找到 `src/v3/main.tsx`）。

3. 只拷三個 v3 檔回 `assets/station-v3/`，確認 v2 沒被碰：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-build
cd F:/ymlab/fankeel
git cat-file -s HEAD:assets/station-v3/app.js > "$R/app-old-bytes.txt"
cp "$R/station-v3/index.html" "$R/station-v3/app.js" "$R/station-v3/app.css" assets/station-v3/
git status --porcelain assets/station-v2 | diff "$R/v2-before.txt" - && echo "v2 untouched"
git status --porcelain assets/station-v3
wc -c assets/station-v3/*
```

要印 `v2 untouched`；`assets/station-v3` 只能列 `app.js`、`app.css`。列出 `index.html` 就停下回報，由握 build 的 session 決定要不要把它加進這個 task 的 Files。

4. 驗 B、L 與 Task 1 的改動進了 app.js：`shell-restart` 與 `station-ui/src/v3/task/` 裡每個非測試 `.tsx` 的 `data-block` 值，各至少 1：

```bash
cd F:/ymlab/fankeel
printf 'shell-restart '; grep -c -- 'shell-restart' assets/station-v3/app.js
for b in $(ls station-ui/src/v3/task/*.tsx | grep -v '\.test\.' | xargs grep -ho 'data-block="[a-z0-9-]*"' | sed 's/data-block="\(.*\)"/\1/' | sort -u); do printf '%s ' "$b"; grep -c -- "\"$b\"" assets/station-v3/app.js; done
```

任何一行印 `0` 就停下回報那個名字：`shell-restart` 是 Task 1 的，其餘是 B 的（`change-map`、`block-panel` 要在裡面）。

5. 跑讀 bundle、v3 路由與 L 的 card 測試，全部要綠：

```bash
cd F:/ymlab/fankeel
node --test tests/station-v3-routes.test.js tests/station-v3-reload.test.js tests/station-v3-card.test.js tests/station-v2-render-json.test.js
npm --prefix station-ui test -- src/v3
```

6. Commit（`<old>` 是 Step 3 存進 `app-old-bytes.txt` 的數、`<new>` 是 Step 3 `wc -c` 印的 app.js 位元組數，換掉才跑）：

```bash
cd F:/ymlab/fankeel
git add assets/station-v3/app.js assets/station-v3/app.css
git diff --cached --name-only   # 只能印出這兩個檔
git commit -F - <<'MSG'
chore: 重建 station-v3 bundle，帶進第六輪 B 的任務卡與重啟橫幅

改動地圖版任務卡（B，L 讓 card 帶 blocks）、shell-restart 橫幅（G Task 1）。app.js <old> -> <new> bytes。

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
git log -1 --format=%h
```

7. 關 station-118 並 commit 條目（`<t1>` 是 Task 1 的 commit、`<bundle>` 是 Step 6 印的 commit）：

```bash
cd F:/ymlab/fankeel
node F:/ymlab/fankeel/scripts/todo.js done station-118 --sha <t1> --record "now.json 帶 boot 與 stale；tests/station-v3-reload.test.js 的第二案讓輪詢打到重啟後的 station 拿到另一個 boot，station-ui/src/v3/now/boot.test.tsx 證明 Shell 畫出 shell-restart 橫幅（restarted、stale 兩種）；<bundle> 的 v3 bundle 帶著它。" --commits <t1>,<bundle>
git add docs/90-agent/todo/station-118.md
git diff --cached --name-only   # 只能印出 station-118.md
git commit -m "docs: 關 station-118，v3 分頁重啟橫幅" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`done` 要印 `fankeel todo: closed docs/90-agent/todo/station-118.md`。

## Task 3: 重拍 28890 fixture 與重啟後的 28888，記 station-ui-12、-24、-27

完成條件與這次拍什麼：

| 條目 | 完成條件 | 拍什麼 |
|---|---|---|
| station-ui-27 | now-header 的 a11y 探針不再列出 42px input 的 tap-target 發現 | 28890 的 `#/`，1280 寬，`--a11y`（`now` 格改名 `now-header`）；`Now.css:111` 已給 `.now-chip` 44px |
| station-ui-24 | render reviewer 對 f-gate-survey、m-gate-sheet、m-ask、m-ask-multi、m-session 回 `disposition: ship`，四份 plan 的 ledger 記完成 | 28890 的 `f-gate-survey`、`m-ask`、`m-ask-multi`（抽屜就是 m-gate-sheet，`--stress` 那輪看）與新寫的 `m-session` |
| station-ui-12 | render reviewer 對每一列在新 bundle 上回 ship（或 finding 已另立 TODO），結果記在本條 | 28888 換上新版本之後：header 640／1280、about 640／1280、files-search、now-fixture（上一輪 l-bundle-shoot `:114`-`:119` 的對應） |
| station-118 | 測試中 v3 輪詢打到重啟後的 station，頁面重載或顯示橫幅 | Task 1 的 `tests/station-v3-reload.test.js` 與 `boot.test.tsx`；28888 重啟後再拍 `v3-home`，確認新頁沒有 `shell-restart` |

**Files:**
- Modify: `docs/90-agent/todo/station-ui-12.md` — `todo.js done` 關檔（:13）
- Modify: `docs/90-agent/todo/station-ui-24.md` — `todo.js amend --append`，或那幾條都關了才 `done`（:27）
- Modify: `docs/90-agent/todo/station-ui-27.md` — `todo.js done` 關檔（:13）；Step 3、8 的 `todo.js new` 會為每個 finding 新增 `docs/90-agent/todo/<id>.md`（id 由 todo.js 配發），與這三個一起在 Step 9 commit
- Read: `.fankeel/render.json` — `f-gate-survey`（:51）、`now`（:42）、`m-ask`（:64）、`m-ask-multi`（:65）、`v3-home`（:68）的格
- Read: `tests/fixtures/focus-station.js` — 28890 的起法（檔頭 `:5`）
- Read: `scripts/render.js` — `preflight`、`--config`、`--layout`、`--a11y`、`--stress`（檔頭 `:7`-`:70`）
- Read: `scripts/station.js` — `serve --detach`（`:1999`）、`restart`（`:500`）、`/station/health` 回 `pid`
- Read: `scripts/todo.js` — `done`、`amend`、`new`（`:90`-`:91`）
- Read: `scripts/ledger.js` — `show`、`complete <n> --range <a>..<b> --render <file>`（`:79`）
- Read: `agents/fankeel-render-reviewer.md` — brief 要給 ask、mockup、render 設定、design.md
- Read: `docs/90-agent/plans/2026-11-24-todo-patrol-5-l-bundle-shoot.md` — station-ui-12 列與現在頁的對應（`:114`-`:119`）、重啟 28888 的步驟（`:156`-`:195`）

**Interfaces:**
- Consumes: Task 2 的 `assets/station-v3/app.js`、`app.css`（含 `shell-restart` 與 B 的 data-block）；L 的 `lib/station-v3-card.js` 的 `blocks`（Step 5 的 card curl）；Task 1 的 `now.json` `boot`／`stale`
- Produces: none

**Flows:** none
**Dispatch:** in-session — 這個 task 要重啟使用者在 28888 的 station 並派 `fankeel:fankeel-render-reviewer`，派出去的 implementer 兩件都不能做；plugin update 又只在 land 的 release 之後才拿得到新版本。
**Blocked:** station — land

1. 起 28890 fixture（跑 checkout 的 `scripts/station.js`，送的是 checkout 的 bundle，不必等重啟），用 Bash 的 `run_in_background`：

```bash
cd F:/ymlab/fankeel
node tests/fixtures/focus-station.js
```

2. 從 `.fankeel/render.json` 取 station-ui-24、-27 要的格，加上 `m-session`，寫進 scratch 的設定，拍 layout＋a11y 一輪、stress 一輪：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-render
mkdir -p "$R"
cd F:/ymlab/fankeel
node -e "
const fs=require('fs');const rj=JSON.parse(fs.readFileSync('.fankeel/render.json','utf8'));
const pick=(n)=>{const p=rj.pages.find((x)=>x.name===n);if(!p)throw new Error('no cell '+n);return Object.assign({},p);};
const now=Object.assign(pick('now'),{name:'now-header',viewport:'1280,900'});
const sess={name:'m-session',url:'http://127.0.0.1:28890/m#/s/f0c05000-0000-4000-8000-000000000001',src:['station-ui/src/components/MobileSession.tsx','tests/fixtures/focus-station.js','assets/station-v2/**'],viewport:'412,900',ready:'[data-block=\"m-session-head\"]'};
const out={pages:[pick('f-gate-survey'),pick('m-ask'),pick('m-ask-multi'),sess,now],roles:[{name:'guest'}]};
fs.writeFileSync(process.argv[1]+'/fx.json',JSON.stringify(out,null,2)+'\n');" "$R"
node scripts/render.js preflight "$R/fx.json" --wait 30
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$R/fx.json" --layout --a11y --out "$R/fx"
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$R/fx.json" --stress --out "$R/fx-stress"
node -e "const rows=JSON.parse(require('fs').readFileSync(process.argv[1]+'/fx/index.json','utf8'));for(const r of [].concat(rows.rows||rows)){console.log(r.page||r.name,r.ok,JSON.stringify((r.a11y&&r.a11y.findings)||[]))}" "$R"
```

preflight 對 28890 要印 `up:`；有 `down:` 就照它印的 `start:` 起。index.json 五格都要 `ok: true`。最後一段印的 `now-header` 那一行，findings 裡不能有含 `42` 的 `tap-target input`；有就停下，station-ui-27 不關，把那行寫進 build 報告的 `found:`。

3. 派一個 `fankeel:fankeel-render-reviewer`（station-ui-24、-27），brief：

```text
ask: docs/90-agent/todo/station-ui-24.md 與 docs/90-agent/todo/station-ui-27.md 的完成條件——f-gate-survey、m-gate-sheet、m-ask、m-ask-multi、m-session 回 disposition: ship；now-header 的 a11y 不再列 42px input 的 tap-target。
mockup: none；這些是已出貨的頁，拍來看現在的 bundle。
render: F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-render/fx.json，shots 在 fx/（layout＋a11y）與 fx-stress/（stress）。
design: docs/90-agent/records/task-20261124T130719/design.md（m-gate-sheet：面板佔 828/900 高是現有 Vaul 高度，:91；抽屜內部捲動依設計不算缺陷）。
m-gate-sheet 不是一格：它是 m-ask、m-ask-multi 裡的底部抽屜，stress 那輪看它有沒有橫向溢出。
問，每格一行 ship 或 finding，最後一行 disposition。
```

回覆存成 `F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-render/review-fx.md`（逐字貼上）。每個 finding 用 `todo.js new` 另開一條：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-render
cd F:/ymlab/fankeel
node F:/ymlab/fankeel/scripts/todo.js new --label station-ui --title "<頁>｜<壞在哪>" --state ready --description "現在：<reviewer 看到的>。缺什麼：<哪個檔哪一處>。不補會怎樣：<使用者碰到什麼>。" --body "來源：task-20261127T172551 G 組 Task 3 重拍，$R/fx/guest/<格>.png"
```

4. 比 28888 送的兩個 bundle 與 checkout 的位元組數，把 pid 存進 `pid-before.txt`：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-render
mkdir -p "$R"
cd F:/ymlab/fankeel
echo "v3 served $(curl -s http://127.0.0.1:28888/station-v3/app.js | wc -c) checkout $(wc -c < assets/station-v3/app.js)"
echo "v2 served $(curl -s http://127.0.0.1:28888/station-v2/app.js | wc -c) checkout $(wc -c < assets/station-v2/app.js)"
curl -s http://127.0.0.1:28888/station/health | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(String(JSON.parse(s).pid)))" > "$R/pid-before.txt"
echo "pid-before $(cat "$R/pid-before.txt")"
```

兩對數字都一樣：28888 已送新 bundle，到 Step 7。不一樣：Step 5 起寫進收工清單「G Task 3：land release 的 `claude plugin update fankeel@fankeel` 之後重拍 station-ui-12 與 v3-home」，等 land 跑完 release 再接著做；Task 3 在那之前不標 complete，build 報告的 `found:` 寫四個數字。

5. （land 的 release 之後）載一次 28888 的頁，讓 station 自己發現程式改了而重啟，再拿新 pid 與 `pid-before.txt` 比：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-render
V=$(node -p "require('F:/ymlab/fankeel/.claude-plugin/plugin.json').version")
ls "$HOME/.claude/plugins/cache/fankeel/fankeel/$V/assets/station-v3/"
curl -s http://127.0.0.1:28888/v3 > /dev/null
node -e "const fs=require('fs');const before=fs.readFileSync(process.argv[1]+'/pid-before.txt','utf8').trim();const t=Date.now();(function p(){fetch('http://127.0.0.1:28888/station/health').then(r=>r.json()).then(b=>{const now=String(b.pid);if(now!==before){console.log('pid changed',before,'->',now);process.exit(0)}if(Date.now()-t<30000)setTimeout(p,500);else{console.log('pid same',now);process.exit(2)}},()=>Date.now()-t<30000?setTimeout(p,500):process.exit(1))})()" "$R"
curl -s http://127.0.0.1:28888/station-v3/app.js | wc -c
curl -s http://127.0.0.1:28888/station/v3/now.json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const b=JSON.parse(s);console.log('boot',b.boot,'stale',b.stale)})"
ID=$(curl -s http://127.0.0.1:28888/station/v3/now.json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const b=JSON.parse(s);const r=(b.recent||[])[0]||(b.running||[])[0];process.stdout.write(r?r.id:'')})")
curl -s "http://127.0.0.1:28888/station/v3/s/$ID/card" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const b=JSON.parse(s);console.log('blocks',Array.isArray(b.blocks)?b.blocks.length:'missing')})"
```

印 `pid changed`、位元組數等於 checkout 的 `assets/station-v3/app.js`、now.json 印出 `boot <pid>-<12 hex> stale false`、card 印 `blocks <數字>`（L 組的接線，0 也算）就到 Step 7。印 `pid same`（exit 2）、位元組數仍不同、`boot undefined` 或 `blocks missing`，到 Step 6。

6. 舊 station 跑的不是新 cache 的程式。停掉 `pid-before.txt` 裡的 pid，從新 cache 起一個，再比一次：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-render
OLD=$(cat "$R/pid-before.txt")
powershell -NoProfile -Command "Stop-Process -Id $OLD"
V=$(node -p "require('F:/ymlab/fankeel/.claude-plugin/plugin.json').version")
node "$HOME/.claude/plugins/cache/fankeel/fankeel/$V/scripts/station.js" serve --detach
curl -s http://127.0.0.1:28888/station/health
curl -s http://127.0.0.1:28888/station-v3/app.js | wc -c
curl -s http://127.0.0.1:28888/station-v2/app.js | wc -c
```

`/station/health` 的 pid 要不等於 `$OLD`，兩個位元組數要等於 checkout；還是不同就停下，把數字與 `/station/health` 的回覆寫進 build 報告的 `found:`，station-ui-12 不關。

7. 寫 station-ui-12 與 v3-home 的格，拍：

```sh
R=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-render
mkdir -p "$R"
cat > "$R/live.json" <<'JSON'
{
  "pages": [
    { "name": "header-640", "url": "http://127.0.0.1:28888/#/", "src": ["assets/station-v2/**"], "viewport": "640,900", "ready": "[data-block=\"shell-header\"]" },
    { "name": "header-1280", "url": "http://127.0.0.1:28888/#/", "src": ["assets/station-v2/**"], "viewport": "1280,900", "ready": "[data-block=\"now-page\"]" },
    { "name": "about-640", "url": "http://127.0.0.1:28888/#/prefs/about", "src": ["assets/station-v2/**"], "viewport": "640,900", "ready": "#about-h" },
    { "name": "about-1280", "url": "http://127.0.0.1:28888/#/prefs/about", "src": ["assets/station-v2/**"], "viewport": "1280,900", "ready": "#about-h" },
    { "name": "files-search", "url": "http://127.0.0.1:28888/#/files?path=package.json&mode=content", "src": ["assets/station-v2/**"], "ready": "#df-q", "act": [{ "type": "#df-q", "text": "render" }, { "wait": 800 }] },
    { "name": "now-fixture", "url": "http://127.0.0.1:28890/#/", "src": ["assets/station-v2/**"], "viewport": "1280,900", "ready": "[data-block=\"now-page\"]" },
    { "name": "v3-home", "url": "http://127.0.0.1:28888/v3#/", "src": ["assets/station-v3/**"], "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block=\"home-rail\"]" }
  ],
  "roles": [{ "name": "guest" }]
}
JSON
cd F:/ymlab/fankeel
node scripts/render.js preflight "$R/live.json" --wait 30
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$R/live.json" --layout --a11y --out "$R/live"
grep -c 'data-block="now-stale"' "$R/live/guest/header-1280.html" "$R/live/guest/now-fixture.html"
grep -o '<title>[^<]*</title>' "$R/live/guest/about-640.html" "$R/live/guest/about-1280.html"
grep -c 'Fankeel' "$R/live/guest/header-640.html" "$R/live/guest/about-640.html"
grep -c 'shell-restart' "$R/live/guest/v3-home.html"
```

preflight 對 28888、28890 都要印 `up:`。index.json 七格都要 `ok: true`。`now-stale` 兩個檔都是 `:0` 時，R12 的 stale 一列寫「28888 與 28890 都沒有 stale session 可拍」。`<title>` 兩行要是 `fankeel station`。`Fankeel` 計數：about-640 至少 1；header-640 照實寫（預期 0，頂列不帶這個字）。`shell-restart` 在剛重啟後新開的 v3-home 要是 `0`：新頁的第一個 boot 就是現在的 station；不是 0 就停下回報，那是 `stale` 一直為 true。

8. 派一個 `fankeel:fankeel-render-reviewer`（station-ui-12），brief：

```text
ask: docs/90-agent/todo/station-ui-12.md 的完成條件——station 新 bundle 上每一列回 ship 或 finding；另看 v3-home 在新 v3 bundle 上沒有壞、沒有 shell-restart 橫幅。
mockup: none；這些是已出貨的頁。
render: F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-render/live.json，shots 在 live/。
design: docs/90-agent/records/task-20261124T130719/design.md（這七格不在它的流程表裡，Walkthrough 寫 none）。
問，每列一行 ship 或 finding，最後一行 disposition：
1. header-640、header-1280：現在／工作／檔案／回顧與工具鈕每個點擊區至少 44×44px，沒有被截。
2. about-640、about-1280：h2「Fankeel」完整；分頁標題是 fankeel station。頂列本來就不帶 Fankeel 字樣，不算 finding。
3. files-search：#df-q 打進 render 之後列出了結果。
4. header-1280、now-fixture：有 now-stale 的那張，stale 卡寫出停了多久。
5. v3-home：shell-header、home-rail 完整；沒有 shell-restart。
6. 七格的 overflow、clipped、overlap 與 a11y findings。
```

回覆存成 `$R/review-live.md`；每個 finding 照 Step 3 的 `todo.js new` 另開一條（`--body` 的格路徑改 `$R/live/guest/<格>.png`）。

9. 記 patrol-5 四份 plan 的 ledger，關條目並 commit。只有 Step 3 的回覆是 `disposition: ship` 才記 ledger；先 `show` 看每份還沒 complete 的 task 與它記下的 BASE：

```bash
cd F:/ymlab/fankeel
for p in h-mobile h2-mobile-states j-gate-todos l-bundle-shoot; do node scripts/ledger.js --plan docs/90-agent/plans/2026-11-24-todo-patrol-5-$p.md show; done
```

每一個未完成的 task（h-mobile 3、h2-mobile-states 1、j-gate-todos 2 與 3、l-bundle-shoot 1 與 2）各跑一次，`<n>` 與 `<base>..<head>` 照 `show` 印的那一列填，`--render` 給 Step 3 的回覆：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/g-render
cd F:/ymlab/fankeel
node scripts/ledger.js --plan docs/90-agent/plans/2026-11-24-todo-patrol-5-<p>.md complete <n> --range <base>..<head> --render "$R/review-fx.md"
```

然後關條目。R27、R12、R24 照實填 reviewer 的回覆與新條目 id，角括號都換掉才跑；`<t1>` 是 Task 1 的 commit、`<bundle>` 是 Task 2 Step 6 的 commit、`<new-todo-files>` 是 `todo.js new` 印出的路徑（沒有就刪掉這個字）：

```bash
cd F:/ymlab/fankeel
R27='Now.css:111 的 .now-chip 已是 44px；28890 fixture 的 #/ 1280 寬重拍（now-header 格，--a11y）：<a11y findings 原文>。reviewer：<回覆>。'
node F:/ymlab/fankeel/scripts/todo.js done station-ui-27 --sha <t1> --record "$R27" --commits <t1>
R12='28888 換上 <版本> 的 station 後重拍（四頁外殼取代了 Projects、Sessions、Docs 頁）。44px 改看 shell-header 的 nav 與工具鈕：<回覆>。Docs 搜尋改拍檔案頁 #df-q：<回覆>。header Fankeel：頂列已不帶這個字，改拍 #/prefs/about 640／1280 寬：<回覆>。stale 卡時長：<回覆或沒有 stale session 可拍>。另開：<新條目 id 或 none>。'
node F:/ymlab/fankeel/scripts/todo.js done station-ui-12 --sha <bundle> --record "$R12" --commits <bundle>
grep -m1 '^state:' docs/90-agent/todo/ask-4.md docs/90-agent/todo/pane-21.md docs/90-agent/todo/pane-30.md docs/90-agent/todo/station-ui-21.md docs/90-agent/todo/station-103.md docs/90-agent/todo/survey-8.md
```

最後一行六個檔都不是 `state: watch`（survey-8 也要關掉），才跑 `todo.js done station-ui-24`（patrol-5 計畫封存不在這組，留給 land）；否則只追加這次的結果，條目留著：

```bash
cd F:/ymlab/fankeel
R24='2026-11-28 第六輪 G 組重拍 28890：f-gate-survey、m-ask、m-ask-multi（含 m-gate-sheet 抽屜）、m-session：<回覆>；patrol-5 的 h-mobile 3、h2-mobile-states 1、j-gate-todos 2/3、l-bundle-shoot 1/2 已記 complete（或寫哪幾個沒記與原因）。還在等：<仍是 watch 的條目 id>，封存等它們。'
node F:/ymlab/fankeel/scripts/todo.js amend station-ui-24 --append "$R24"
git add docs/90-agent/todo/station-ui-27.md docs/90-agent/todo/station-ui-12.md docs/90-agent/todo/station-ui-24.md <new-todo-files>
git diff --cached --name-only   # 只能印出這三個條目與另開的條目檔
git commit -m "docs: 關 station-ui-12、station-ui-27，station-ui-24 記重拍結果" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

每個 `done` 要印 `fankeel todo: closed docs/90-agent/todo/<id>.md`，`amend` 要印 `amended: docs/90-agent/todo/station-ui-24.md`。

## Coverage

| promise | task |
|---|---|
| station-118 完成條件：測試中 v3 輪詢打到重啟後的 station，頁面重載或顯示橫幅。 | Task 1（`tests/station-v3-reload.test.js` 第二案、`boot.test.tsx` 的 restarted 案），Task 2 Step 7 關檔；Task 3 Step 7 在重啟後的 28888 拍 v3-home 再看一次 |
| station-118 要做成：v3 JSON 回應帶 build id 或啟動時間，Shell.tsx 輪詢時比對，不同就重載或顯示橫幅。 | Task 1（now.json 的 `boot`／`stale`，`now/boot.tsx` 的 `useBootWatch` 與 `RestartBanner`） |
| station-ui-27 完成條件：now-header 的 a11y 探針不再列出 42px input 的 tap-target 發現 | Task 3（Step 2 拍 `now-header` `--a11y`，Step 9 關檔） |
| station-ui-12 完成條件：render reviewer 對上述每一列在新 bundle 上回 ship（或 finding 已另立 TODO），結果記在本條。 | Task 3（Step 4–8 重啟 28888 後重拍，Step 9 關檔）；新 v3 bundle 由 Task 2 重建 |
| station-ui-24 完成條件：render reviewer 對 f-gate-survey、m-gate-sheet、m-ask、m-ask-multi、m-session 回 `disposition: ship`，上面四份 plan 的 ledger 全部記完成 | Task 3（Step 2–3 拍與審，Step 9 記 ledger） |
| station-ui-24：「盤點 gate｜只給 md 無頁」「手機 /m 離開列｜305 寬破版」「station 新 bundle｜沒重拍」都關掉；然後在其餘五條也都關掉之後，跑 `node scripts/archive.js docs/90-agent/plans/2026-11-24-todo-patrol-5-*.md` | struck — 那六條（含 survey-8）都是 watch，這輪不關也不封存 patrol-5 計畫；Task 3 Step 9 只 `amend` 記結果，關檔與 `archive.js` 等它們都關掉後另做 |
| index 共用介面：`station-ui/src/v3/types.ts` 的 `Card` — L 在 B 之後把 `blocks?: Block[]` 加進 `Card`，並在 `lib/station-v3-card.js` 的 `cardOf` 接上 B 的 `blocksFor` | group L（`2026-11-28-todo-patrol-6-l-card-wire.md`）；這組 Task 2 Step 1 檢查它已落地，Task 3 Step 5 在重啟後的 28888 看 card 帶 `blocks` |
| index 共用介面：`lib/station-v3-card.js` 的 `blocks`（L 產出、G 使用；`lib/taskcard.js` 的 `blocks` 由 B 產出、L 使用） | group L 接線；這組 Task 2 Step 1 grep `changeMapOf`，Task 3 Step 5 的 `blocks <n>` curl 讀它 |
| index 共用介面：station v3 bundle `assets/station-v3/app.js`、`app.css`，`npm --prefix station-ui run build` 的產物，B 只改 `station-ui/src/v3/task/` 原始碼 | Task 2 |
