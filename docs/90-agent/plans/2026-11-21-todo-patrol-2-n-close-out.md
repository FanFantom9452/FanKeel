---
status: design-intent
task: task-20261121T050038
---

# TODO 全表盤點（第二輪）N：收尾關檔 Implementation Plan

**Goal:** 改掉兩處講舊頁名的字、用一個路由測試鎖住手機經 peer 回答 gate，然後關掉四條已經做完的 TODO（station-111、station-ui-14、station-ui-15、prose-1）；station-115 只改兩處，剩 `review.ts:84` 不歸本組，所以條目縮小、不關。station-ui-17 與 pane-21 放不進三個 task 的 `FILE_CAP`，由 index 排進收工清單。
**Architecture:** Task 1 只改 `lib/station.js` 一段註解與 `phoneWhy.ts` 一句話，新增 `phoneWhy.test.ts` 鎖住新字。Task 2 不改程式，只新增 `tests/peers-forward-gate.test.js`，從 `serve()` 的 `/station/peer/<machine>/answer` 路由打進去，證明 gate 的回答會轉到那台電腦，再順手 grep 驗證並關掉程式早已改好的 station-ui-14、station-ui-15。Task 3 把判決檔補上你選的結果，只把 `.fankeel/profile.json` 的 `"prose.style": "custom"` 這一行送進 index，再關 prose-1。
**Tech Stack:** Node >=22.13 的 `node:test`（`package.json:7-8`）；station-ui：TypeScript 7.0.2、vitest 5.1.0（`station-ui/package.json:40,43`）；git 的 `apply --cached`。
**Spec:** [survey.md](../records/task-20261121T050038/survey.md)
**Planned at:** b744ce450

## Global Constraints

- 只改本組 owns 欄的檔（`lib/station.js`、`station-ui/src/lib/phoneWhy.ts`、`station-ui/src/lib/phoneWhy.test.ts`、`tests/peers-forward-gate.test.js`、`docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md`、`.fankeel/profile.json`）與 `docs/90-agent/todo/` 下的條目檔。
- 隔壁 session fa35a5b7 鎖住 `scripts/tune.js`、`tests/tune-queue-page.test.js`、`.fankeel/build/task-20261121T003957/`：不改、不 commit（index 第 20 行）。
- 不重建 `assets/station-v2/`：那是 F 組的事（index `## 共用介面` 的 `assets/station-v2/` 列）。Task 1 改的 `phoneWhy.ts` 由 F 在 D、I、N 之後重建進 bundle。
- `lib/station.js:1182` 只改註解，不改程式（index `## 共用介面` 的 `lib/station.js` 列）。`lib/station.js` 有 1616 行，超過 `READ_CAP` 1500，所以 Modify 寫行範圍。
- `.fankeel/profile.json` 只送 `"prose.style": "custom"` 這一行進 index；工作樹上 `stage.agents`、`dispatch.workflow`、`branch.limit` 的改動不屬於這次，不 commit（index `## 共用介面` 的 `.fankeel/profile.json` 列）。絕不用 `git add .fankeel/profile.json` 或 `git commit -- .fankeel/profile.json`：兩者都會把整個工作樹版本送進去。
- 共用 checkout：commit 前一律跑 `git diff --cached --name-only`，只能出現本 task 列的檔；多了別人的檔就停下來回報，不 `git reset`、不 `git stash`。
- 根測試：`node --test tests/<檔>.test.js`；station-ui 測試：`npm --prefix station-ui test -- src/lib/<檔>.test.ts`。派出去的實作者只跑自己 task 的測試檔，不跑整套。
- 每個 station-ui 原始檔第一行是 `// station-ui/src/<路徑> — <用途>` 的中文註解；畫面字與註解都是繁體中文。根目錄測試檔開頭是 `'use strict';` 加一段說明它鎖什麼的英文註解（`tests/peers-forward-files.test.js:1-4`）。
- 關 TODO：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>`；`--sha` 必填（`lib/todo.js:582`），`--record` 要配 `--commits`（`scripts/todo.js:59`）。`done` 只把條目檔的 state 改成 done、補 `done.*` 欄位，不刪檔（`lib/todo.js:561-595`）。
- commit 訊息要符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 答覆是使用者在 survey 關卡選的，寫進檔裡時用「你選了」。

## Risks

- `station-115` 的完成條件要 grep 三個檔，其中 `station-ui/src/lib/review.ts:84` 仍寫「舊 Sessions 比較」，survey 說它「已沒有」是錯的；而 `review.ts` 不在任何一組的 owns — Task 1 — Task 1 最後 grep 一次：`review.ts` 還有舊字就不關 station-115，只把條目的「要做成」縮成剩下的 `review.ts:84`（寫在 notes，請握 plan 的 session 決定要不要把 `review.ts` 加進 N 的 owns）。
- `phoneWhy.ts` 的新句叫人到「工作」頁按「仍然清掉」；這顆鈕在 `station-ui/src/components/Work.tsx:144-152`（`ForceClear`），D 組同時在改 `Work.tsx` — Task 1 — 動手前先 `grep -n "仍然清掉" station-ui/src/components/Work.tsx`，找不到就停下來回報，不寫一句指向不存在的鈕的話。
- `lib/station.js` 新註解指向 `station-ui/src/components/Now.tsx` 的 `tallyOf`（`Now.tsx:125-126` 讀 `series.landed[n - 1]`），D 組也改 `Now.tsx` — Task 1 — 動手前 `grep -n "export function tallyOf" station-ui/src/components/Now.tsx`，名字變了就照新名字寫。
- Task 2 的測試鎖的是已經在的行為，寫完就是綠的，看不到紅 — Task 2 — 用「把 `'/answer'` 暫時從 `lib/peers.js` 的 `FORWARD.POST` 拿掉會紅」來說明它鎖住什麼，但 `lib/peers.js` 不歸本組，不真的去改它。
- 從 tailnet 沒帶手機 cookie 的 POST，伺服器回 401 還是 403 沒實跑過（GET 是 401，`tests/station-unreg-route.test.js:106-112`）— Task 2 — 該斷言接受 401 或 403，重點是 `calls.length === 0`。
- `.fankeel/profile.json` 的 index 版本若在動手前已被別人改過（`git diff --cached .fankeel/profile.json` 不是空的），手寫的 patch 會對不上 — Task 3 — 先檢查 index 與 HEAD 一致，不一致就停下來回報。
- station-ui-17 與 pane-21 也只差關檔，但每個 task 最多 3 個 `Modify:`（`FILE_CAP`），三個 task 已經排滿 — none of this group's tasks — 不排進來；notes 建議 station-ui-17 由 F 組 Task 3（重拍截圖就是它的完成條件）關、pane-21 由 G 組 Task 3（封存 l-bundle 是它的完成條件）關。

## Task 1: 註解與停止訊息改講現在的頁名（station-115）

**Files:**
- Modify: `lib/station.js:1180-1185` — `seriesOf` 上面那段註解，`station-ui Projects.tsx rowsOf` 改成實際的計算規則與讀它的 `Now.tsx tallyOf`
- Modify: `station-ui/src/lib/phoneWhy.ts` — 第 23 行「到 Sessions 清掉」改成到「工作」頁按「仍然清掉」
- Modify: `docs/90-agent/todo/station-115.md` — 關檔，或在 `review.ts` 還有舊字時把「要做成」縮成剩下的那一處
- Test: `station-ui/src/lib/phoneWhy.test.ts`
- Read: `station-ui/src/components/Work.tsx` — `ForceClear` 的「仍然清掉」鈕（:144-152）
- Read: `station-ui/src/components/Now.tsx` — `tallyOf` 讀 `series.landed` 的最後一天（:125-126）、:214 的「仍然清掉在工作頁」註解
- Read: `station-ui/src/lib/review.ts` — :84 的「舊 Sessions 比較」，只 grep，不改

**Interfaces:**
- Consumes: none
- Produces: `stopWhy(status: number, reason: string): string` 的簽名不變，只改 `/ended but its entry could not be marked stopped$/` 那一支回的字

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 確認兩個被指向的名字還在：

```sh
cd F:/ymlab/fankeel
grep -n "仍然清掉" station-ui/src/components/Work.tsx
grep -n "export function tallyOf" station-ui/src/components/Now.tsx
```

兩行都要有輸出。任何一行沒有，就停下來回報，不往下做。

2. Write the failing test。新檔 `station-ui/src/lib/phoneWhy.test.ts`：

In `station-ui/src/lib/phoneWhy.test.ts`, the whole file:

```ts
// station-ui/src/lib/phoneWhy.test.ts — 停止與送訊息被拒時的那句話，叫人去的是四頁外殼裡真的有的頁與鈕（station-115）。
import { describe, expect, it } from 'vitest';
import { sayRefusal, stopWhy } from './phoneWhy';

const STOP: [number, string][] = [
  [409, 'no such session on this page'], [409, 'that session is not running: no live process'], [409, 'that process is the station itself'],
  [409, 'could not end process 4242'], [500, 'process 4242 ended but its entry could not be marked stopped'],
  [403, 'wrong nonce'], [0, 'network'], [418, 'something new'],
];
const SAY: [number, string][] = [
  [409, 'the message is empty'], [409, 'the phone has not attached this session'], [409, 'a message is already waiting for this turn to end'],
  [404, 'no such session'], [413, 'a message is at most 4000 characters'], [0, ''],
];

describe('phoneWhy', () => {
  it('a stop whose entry could not be marked stopped sends you to 工作 and its 仍然清掉, not the old Sessions page', () => {
    expect(stopWhy(500, 'process 4242 ended but its entry could not be marked stopped'))
      .toBe('程序已經停了，但紀錄沒改成已停止，頁面可能還顯示在跑。重新整理；還在的話到 station 的「工作」頁選它，按「仍然清掉」。');
  });
  it('no stop or say reason names a page the shell no longer has', () => {
    for (const [status, why] of STOP) expect(stopWhy(status, why)).not.toMatch(/Sessions|Projects/);
    for (const [status, why] of SAY) expect(sayRefusal(status, why)).not.toMatch(/Sessions|Projects/);
  });
});
```

3. 跑它，看它紅（第一個 `it` 紅，因為現在的字還是「到 Sessions 清掉」；第二個 `it` 也紅）：

```sh
npm --prefix F:/ymlab/fankeel/station-ui test -- src/lib/phoneWhy.test.ts
```

4. Write the minimal implementation。

In `station-ui/src/lib/phoneWhy.ts`, replace line 23 (the `marked stopped$` branch of `stopWhy`) with:

```ts
  if (/ended but its entry could not be marked stopped$/.test(reason)) return '程序已經停了，但紀錄沒改成已停止，頁面可能還顯示在跑。重新整理；還在的話到 station 的「工作」頁選它，按「仍然清掉」。';
```

5. Write the comment。

In `lib/station.js`, replace lines 1180-1185 (the comment above `const SERIES_DAYS = 14;`) with:

```js
// design §0, the KPI tiles' sparklines: the last SERIES_DAYS local days, oldest
// first. `landed` counts a session ended at land (stage 'land', state 'down') on
// the day it last updated; station-ui/src/components/Now.tsx tallyOf reads its
// last day as today's landings. `usd` adds every session's spend rows
// (`detail.days`, or keptDays for an older cache) by their own day, `sessions`
// counts the sessions started that day. `sessions` is flatten's, so a hidden
// project is already out.
```

6. 跑測試，看它綠（`stopWhy` 在 `station-ui/src/components/` 的另一個測試只斷言回的字是中文、不含英文原文，不斷言這一句的全文，所以不用跑它）：

```sh
npm --prefix F:/ymlab/fankeel/station-ui test -- src/lib/phoneWhy.test.ts
node -e "require('F:/ymlab/fankeel/lib/station.js')"
```

7. Commit：

```sh
cd F:/ymlab/fankeel
git add lib/station.js station-ui/src/lib/phoneWhy.ts station-ui/src/lib/phoneWhy.test.ts
git diff --cached --name-only
git commit -m "fix: 停止訊息與 seriesOf 註解改講現在的頁名 (station-115)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git log -1 --format=%h
```

`git diff --cached --name-only` 只能印出這三個檔。記下最後印的 sha，下一步用。

8. 驗證完成條件：

```sh
cd F:/ymlab/fankeel
grep -n "Sessions.tsx\|Projects.tsx\|到 Sessions\|舊 Sessions" lib/station.js station-ui/src/lib/review.ts station-ui/src/lib/phoneWhy.ts lib/serve.js
```

- 沒有任何輸出：關檔，`<sha>` 是第 7 步的 sha：

```sh
cd F:/ymlab/fankeel
node F:/ymlab/fankeel-dist/scripts/todo.js done station-115 --sha <sha> --record "lib/station.js 的 seriesOf 註解改成寫出落地怎麼算、由 Now.tsx 的 tallyOf 讀；手機與桌機的停止訊息改叫人到「工作」頁按「仍然清掉」，phoneWhy.test.ts 鎖住這句。" --commits <sha>
```

- 只剩 `station-ui/src/lib/review.ts:84` 一行（`review.ts` 不歸本組，這是預期的結果）：不關檔。

In `docs/90-agent/todo/station-115.md`, replace the line that starts with `要做成：` with:

```md
要做成：`lib/station.js` 的 seriesOf 註解與 `station-ui/src/lib/phoneWhy.ts` 的停止訊息已在 <sha> 改好（TODO 全表盤點第二輪 N 組）；剩 `station-ui/src/lib/review.ts:84` 的「舊 Sessions 比較」，改成說它比的是哪一頁的並排，或拿掉「舊 Sessions」幾個字。
```

（`<sha>` 換成第 7 步的 sha。）

9. Commit 條目檔：

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/todo/station-115.md
git diff --cached --name-only
git commit -m "docs: station-115 條目跟上 N 組 task 1" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: 鎖住手機經 peer 路由回答 gate（station-111），關 station-ui-14、station-ui-15

**Files:**
- Modify: `docs/90-agent/todo/station-111.md` — `todo.js done` 關檔
- Modify: `docs/90-agent/todo/station-ui-14.md` — 先 `git add`（還沒進 git），再關檔
- Modify: `docs/90-agent/todo/station-ui-15.md` — 關檔
- Test: `tests/peers-forward-gate.test.js`
- Read: `tests/station-unreg-route.test.js` — `fakeTailscale`、`fixture`、`request`、`tailnet`、`booted` 的寫法（:21-72），本檔照抄需要的部分
- Read: `tests/peers-forward-files.test.js` — :63-71 已在 `lib/peers.js forward` 這一層鎖住 `POST /answer`；本 task 補的是伺服器路由這一層
- Read: `lib/peers.js` — `FORWARD`（:170-174）與 `forward`（:179-）
- Read: `scripts/station.js` — peer 路由（:1262-1290）：`peerHit` 的正規式、`!device` 回 403、POST 讀整個 body、`peers.forward(..., opts.peerSend)`
- Read: `lib/profile.js` — `profile.write(file, key, value)`、`profile.machineFile(cfg)`；PROFILE_TABLE 不再有 `ui.landing` 列
- Read: `lib/remote.js` — `remote.pair(cfg, code, name, now)`、`remote.newCode(cfg, now)`
- Read: `station-ui/src/components/MobileSession.test.tsx` — :630 的測試已證手機 peer session 畫出停止與檔案控制、gate 經 `/station/peer/<machine>/` 回答
- Read: `station-ui/src/lib/profile-setup.ts` — 不再有「不問就畫」
- Read: `assets/station-v2/app.js` — 不再有「不問就畫」
- Read: `station-ui/src/lib/layout.ts` — 不再有 `ui.landing`
- Read: `docs/01-guide/profile.md` — 不再提 `ui.landing`

**Interfaces:**
- Consumes: `serve(opts)` from `scripts/station.js`，`opts.peerSend: async ({ url, method, headers, body }) => { status, headers, body: Buffer }`
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 先確認現有測試已涵蓋停止、改動檔與 gate 回答在 forward 這一層、以及畫面這一層：

```sh
cd F:/ymlab/fankeel
grep -n "POST /station/stop\|changed-files\|POST /answer" tests/peers-forward-files.test.js
grep -n "stop and files are drawn" station-ui/src/components/MobileSession.test.tsx
```

前一行要印出三個測試名，後一行要印出一行。

2. Write the test。

In `tests/peers-forward-gate.test.js`, the whole file:

```js
'use strict';
// station-111, through the server: a paired phone answering a gate on a session that runs on
// another computer posts to /station/peer/<machine>/answer, and this station passes it on with its
// own token for that computer (lib/peers.js FORWARD has '/answer'). The full report page
// /f/<id>/gate is not passed on: the phone shows no link to it for a peer session.
// `tailscaleRun` and `peerSend` are fakes: no test reaches the real tailscale or the network.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const profile = require('../lib/profile.js');
const remote = require('../lib/remote.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const NAME = 'me.t.ts.net';
const LAB = 'lab.t.ts.net';
const TOKEN = 'T'.repeat(43);
function fakeTailscale() {
    let config = {};
    return (args) => {
        if (args[0] === 'status') return { status: 0, stdout: JSON.stringify({ BackendState: 'Running', Self: { DNSName: NAME + '.' } }), stderr: '' };
        if (args[0] === 'serve' && args[1] === 'status') return { status: 0, stdout: JSON.stringify(config), stderr: '' };
        if (args[0] === 'serve' && args[1] === '--bg') {
            config = { TCP: { 443: { HTTPS: true } }, Web: { [NAME + ':443']: { Handlers: { '/': { Proxy: 'http://127.0.0.1:' + args[2] } } } } };
            return { status: 0, stdout: '', stderr: '' };
        }
        return { status: 1, stdout: '', stderr: 'unexpected: ' + args.join(' ') };
    };
}
function fixture() {
    const base = tmp('fankeel-peers-gate-');
    const cfg = path.join(base, 'cfg');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    assert.equal(profile.write(profile.machineFile(cfg), 'station.remote', 'true').ok, true);
    fs.writeFileSync(path.join(cfg, 'fankeel', 'peers.json'), JSON.stringify({ peers: [{ dnsName: LAB, name: 'lab', token: TOKEN, paired: 1, seen: null, last: null }] }));
    const now = Date.now();
    const phone = remote.pair(cfg, remote.newCode(cfg, now).value, 'S24', now);
    return { base, cfg, cookie: 'fk_device=' + phone.token };
}
const request = (port, p, o) => new Promise((resolve, reject) => {
    const opts = o || {};
    const req = http.request({ hostname: '127.0.0.1', port, path: p, method: opts.method || 'GET', headers: opts.headers || {} }, (res) => {
        let t = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { t += c; });
        res.on('end', () => resolve({ status: res.statusCode, text: t }));
    });
    req.on('error', reject);
    req.end(opts.body);
});
const tailnet = (f, post) => Object.assign({ host: NAME, cookie: f.cookie }, post ? { origin: 'https://' + NAME, 'content-type': 'application/x-www-form-urlencoded' } : {});
const was = process.cwd();
test.after(() => process.chdir(was));
async function booted(peerSend, fn) {
    const f = fixture();
    process.chdir(f.base);
    const s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false, tailscaleRun: fakeTailscale(), probeGet: async () => ({ status: 404 }), peerSend });
    try { await fn(Number(new URL(s.url).port), f); } finally { s.close(); }
}
const ANSWER = 'id=s9&root=F%3A%5Cymlab%5Clab&answers=%7B%22q%22%3A%22Go%22%7D';

test('peer route: a gate answer from the phone goes to that computer\'s /answer with this station\'s token, and its reply comes back', async () => {
    const calls = [];
    await booted(async (o) => { calls.push(o); return { status: 201, headers: { 'content-type': 'text/plain; charset=utf-8' }, body: Buffer.from('answered\n') }; }, async (port, f) => {
        const r = await request(port, '/station/peer/lab/answer', { method: 'POST', headers: tailnet(f, true), body: ANSWER });
        assert.deepEqual([r.status, r.text], [201, 'answered\n']);
        assert.equal(calls.length, 1);
        assert.equal(calls[0].method, 'POST');
        assert.equal(calls[0].url, 'https://' + LAB + '/answer');
        assert.equal(calls[0].headers.cookie, 'fk_device=' + TOKEN, 'never the phone\'s own cookie');
        assert.equal(calls[0].headers.origin, 'https://' + LAB);
        assert.equal(String(calls[0].body), ANSWER);
    });
});

test('peer route: that computer refusing the answer hands its own status and reason back to the phone', async () => {
    await booted(async () => ({ status: 409, headers: { 'content-type': 'text/plain; charset=utf-8' }, body: Buffer.from('that gate was already answered\n') }), async (port, f) => {
        const r = await request(port, '/station/peer/lab/answer', { method: 'POST', headers: tailnet(f, true), body: ANSWER });
        assert.deepEqual([r.status, r.text], [409, 'that gate was already answered\n']);
    });
});

test('peer route: the full report page /f/<id>/gate stays on that computer, and an answer without a paired phone is never passed on', async () => {
    const calls = [];
    await booted(async (o) => { calls.push(o); return { status: 200, headers: {}, body: Buffer.from('{}') }; }, async (port, f) => {
        const page = await request(port, '/station/peer/lab/f/s9/gate', { headers: tailnet(f) });
        assert.equal(page.status, 404);
        assert.match(page.text, /not passed on to another computer/);
        const bare = await request(port, '/station/peer/lab/answer', { method: 'POST', headers: { host: NAME, origin: 'https://' + NAME, 'content-type': 'application/x-www-form-urlencoded' }, body: ANSWER });
        assert.ok([401, 403].includes(bare.status), 'got ' + bare.status);
        assert.equal(calls.length, 0);
    });
});
```

3. 跑它。這三個測試鎖的是已經做好的行為（f34a2fdc8），寫完就該綠；它鎖住的是：哪天有人把 `'/answer'` 從 `lib/peers.js` 的 `FORWARD.POST` 拿掉，第一個測試就紅。不要為了看紅去改 `lib/peers.js`（不歸本組）。

```sh
node --test F:/ymlab/fankeel/tests/peers-forward-gate.test.js
```

紅了的話：第一個測試紅，讀 `scripts/station.js:1262-1290` 與 `lib/peers.js:179-` 看 POST 在哪一步被擋，回報原因，不改程式；第三個測試的 `page.status` 不是 404，讀 `peerHit` 的正規式（`scripts/station.js:1265`）回報實際的路徑比對。

4. Commit：

```sh
cd F:/ymlab/fankeel
git add tests/peers-forward-gate.test.js
git diff --cached --name-only
git commit -m "test: 手機經 peer 路由回答別台電腦的 gate (station-111)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git log -1 --format=%h
```

5. 關檔並 commit 條目，`<sha>` 是第 4 步印的 sha：

```sh
cd F:/ymlab/fankeel
node F:/ymlab/fankeel-dist/scripts/todo.js done station-111 --sha <sha> --record "手機上別台電腦的 session 能停、能看改過的檔、能回答 gate：f34a2fdc8 做停止與改動檔的轉送，5ca14c6a9 補畫面的三個狀態，<sha> 補 gate 回答經 /station/peer 路由轉送的測試。完整報告頁 /f/<id>/gate 仍只在那台電腦上看。" --commits f34a2fdc8,5ca14c6a9,<sha>
git add docs/90-agent/todo/station-111.md
git diff --cached --name-only
git commit -m "docs: 關 station-111" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

6. 驗證 station-ui-14、station-ui-15 的完成條件：

```sh
cd F:/ymlab/fankeel
grep -c "不問就畫" station-ui/src/lib/profile-setup.ts assets/station-v2/app.js
grep -n "ui.landing" station-ui/src/lib/layout.ts lib/profile.js docs/01-guide/profile.md
git log --oneline -1 3fe1aec91 && git log --oneline -1 3b15f0f2f
```

要看到：第一行兩個檔都是 `:0`；第二行沒有輸出；兩個 sha 都存在。任一條不成立，那一條不關，回報差什麼。

7. 把還沒進 git 的 station-ui-14 先加進去，再關兩條、commit：

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/todo/station-ui-14.md
node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-14 --sha 3fe1aec91 --record "設定頁 mockup auto 的說明改成照樣問關卡 A、畫完自動開頁面；profile-setup.ts 與 app.js 都找不到「不問就畫」。" --commits 3fe1aec91
node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-15 --sha 3b15f0f2f --record "ui.landing 這個鍵連同 profile.js 的表列一起刪了，profile.md 不再提它，不用再選要不要讀它。" --commits 3b15f0f2f
git add docs/90-agent/todo/station-ui-14.md docs/90-agent/todo/station-ui-15.md
git diff --cached --name-only
git commit -m "docs: 關 station-ui-14、station-ui-15" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

兩個 `done` 都要印出 `fankeel todo: closed docs/90-agent/todo/<id>.md`；`git diff --cached --name-only` 只能印出這兩個檔。

## Task 3: 報告寫法留著 custom，prose.style 只送一行（prose-1）

**Files:**
- Modify: `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` — 末尾加「試用後的去留」一節
- Modify: `.fankeel/profile.json` — 只在 index 裡加 `"prose.style": "custom"`；工作樹的檔不動
- Modify: `docs/90-agent/todo/prose-1.md` — 關檔
- Read: `.fankeel/prose.md` — 內容是判決第六節的候選草稿
- Read: `docs/90-agent/records/task-20261121T050038/survey-answer.md` — 你在 survey 關卡選的答覆

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** in-session — 要在別人留著未提交改動的 `.fankeel/profile.json` 上只送一行進 index，又要照你在 survey 關卡的答覆寫判決；握著答覆與共用 checkout 狀況的 session 做，比交給一個看不到工作樹來歷的實作者穩。

1. 驗證 prose-1 的完成條件（設定已是 custom、草稿是候選那份）：

```sh
cd F:/ymlab/fankeel
node F:/ymlab/fankeel-dist/scripts/task.js profile show | grep "prose.style"
head -3 .fankeel/prose.md
```

第一行要印出 `custom`；第二段的開頭要是「先講結論」。

2. Write the judgement。

In `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md`, append at the end of the file (after the 「並排比較的挑選」 section, one blank line between):

```md
## 試用後的去留

decided: 2026-11-21（task-20261121T050038 的 survey）
你選了 留著 custom。
- 試用：`prose.style` 改成 custom 之後跑完三個任務（task-20261119T031644、task-20261119T094337、task-20261120T223132），比條目要的兩個多一個。
- 你的回答記在 `docs/90-agent/records/task-20261121T050038/survey-answer.md`。
- 做了什麼：`.fankeel/profile.json` 裡 `"prose.style": "custom"` 這一行提交進 git；同一個檔在工作樹上還有 `stage.agents` 等別的改動，不屬於這次，沒有一起提交。`.fankeel/prose.md` 仍是第六節的 145 字草稿。
- 之後：想換回預設，跑 `node scripts/task.js profile set prose.style writer`。
```

3. 只把 `prose.style` 那一行送進 index。先確認 index 與 HEAD 一致、HEAD 的結尾和下面 patch 的上下文一樣：

```sh
cd F:/ymlab/fankeel
git diff --cached --stat -- .fankeel/profile.json
git show HEAD:.fankeel/profile.json | tail -3
```

第一行要沒有輸出；第二段要正好是 `"sensitive.mode": "warn",`、`"init.skip": false`、`}` 三行。不是的話停下來，照 `git show HEAD:.fankeel/profile.json` 的實際結尾重寫下面 patch 的上下文行。

寫 patch 進 scratch 再 `git apply --cached`（只改 index，工作樹的 `.fankeel/profile.json` 一個字都不動）：

```sh
cd F:/ymlab/fankeel
mkdir -p .fankeel/build/task-20261121T050038/scratch
cat > .fankeel/build/task-20261121T050038/scratch/prose-style.patch <<'EOF'
diff --git a/.fankeel/profile.json b/.fankeel/profile.json
--- a/.fankeel/profile.json
+++ b/.fankeel/profile.json
@@ -25,3 +25,4 @@
   "sensitive.mode": "warn",
-  "init.skip": false
+  "init.skip": false,
+  "prose.style": "custom"
 }
EOF
git apply --cached --check .fankeel/build/task-20261121T050038/scratch/prose-style.patch
git apply --cached .fankeel/build/task-20261121T050038/scratch/prose-style.patch
git diff --cached -- .fankeel/profile.json
git show :.fankeel/profile.json | node -e "const j=JSON.parse(require('fs').readFileSync(0,'utf8'));console.log(j['prose.style'], JSON.stringify(j['stage.agents']))"
```

`git diff --cached` 只能有 `-  "init.skip": false`、`+  "init.skip": false,`、`+  "prose.style": "custom"` 三行改動；最後一行要印出 `custom ["survey","plan","build","verify","audit"]`（index 裡的 `stage.agents` 仍是 HEAD 的五個）。`git diff -- .fankeel/profile.json` 之後仍會列出工作樹的 `stage.agents` 等改動，那是對的。

4. Commit 判決與這一行：

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md
git diff --cached --name-only
git commit -m "docs: 報告寫法試用完留著 custom，prose.style 進 git (prose-1)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git log -1 --format=%h
```

`git diff --cached --name-only` 只能印出 `.fankeel/profile.json` 與判決檔兩行；不能用 `git commit -a` 或 `git commit -- <path>`。記下印的 sha 為 `<prose>`。

5. 關 prose-1 並 commit 條目（`<prose>` 是第 4 步記下的 sha）：

```sh
cd F:/ymlab/fankeel
node F:/ymlab/fankeel-dist/scripts/todo.js done prose-1 --sha <prose> --record "你選了留著 custom：試用跑完三個任務，結果補在判決檔末尾，prose.style=custom 這一行進了 git。" --commits <prose>
git add docs/90-agent/todo/prose-1.md
git diff --cached --name-only
git commit -m "docs: 關 prose-1" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`done` 要印出 `fankeel todo: closed docs/90-agent/todo/prose-1.md`；`git diff --cached --name-only` 只能印出這一個檔。

## Coverage

| promise | task |
|---|---|
| station-115 station 註解｜講舊頁名 — lib/station.js:1182 仍寫 Projects.tsx，station-ui/src/lib/phoneWhy.ts:23 仍寫「到 Sessions」 | Task 1（review.ts:84 不歸本組，見 notes） |
| station-111 手機 peer｜停不了看不到檔 — f34a2fdc8、5ca14c6a9 已做 peer 停止與變更檔 | Task 2 |
| unknown: station-111 的 gate 轉送有沒有測試鎖住，要在 build 時確認 | Task 2 |
| station-ui-14 mockup auto｜說明會變錯 — 3fe1aec91 已改，src 與 app.js 都找不到「不問就畫」 | Task 2 |
| station-ui-15 `ui.landing`｜存了但沒人讀 — 3b15f0f2f 已刪掉這個鍵 | Task 2 |
| station-ui-17 檔案頁語法色｜深色看不清 — FileViewer.tsx:64 已有深淺兩套色 | struck — 三個 task 的 `FILE_CAP` 排滿；notes 建議 F 組 Task 3 重拍後關 |
| pane-21 Pane｜Desktop 實機沒點過 — 前四點已修，第 5 點要在 Desktop 實機點 | struck — 三個 task 的 `FILE_CAP` 排滿；notes 建議 G 組 Task 3 封存 l-bundle 時關（你選了：六個 tab 已測過） |
| prose-1 報告寫法｜乙版試用兩個任務 — 改成 custom 之後已跑完三個任務 | Task 3 |
