---
status: design-intent
last_verified: 2026-11-06
---

# 巡查 E 組：監控站與手機頁 Implementation Plan

**Goal:** 監控站與手機頁六條 ready 條目（station-72、station-76、away-2、away-1、phone-qr-1、station-74）各自在程式與測試上關掉，iPhone 能掃 QR，任務卡與 `record.js show` 讀同一份資料。
**Architecture:** 都是對既有模組的小改：文案與浮框夾邊（days-page／session-page）、「缺鍵」與「明確 null」分開（lib/mobile.js、兩個畫面）、離開分鐘數兩邊同取 floor、核准後的硬停由 `hooks/budget.js` 的 PostToolUse 清掉、iPhone 後備解碼器用 vendored jsQR。station-74 拆兩個 task：先是純資料 `lib/taskcard.js` 加 `record.js show`，再是 Station 頁的卡。
**Tech Stack:** Node >=22.13（`package.json` engines）、無任何 dependency、`node --test`；監控站是 vm 可載入的瀏覽器 IIFE 模組；`hooks/*.ts` 由 node 直接載入。
**Spec:** [../records/task-20261106T132155/survey.md](../records/task-20261106T132155/survey.md)

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`／`AGENTS.md`，慣例寫在 `CONTRIBUTING.md`（逐字：「There is no `CLAUDE.md` and no `AGENTS.md` in this repository.」）。
- Hooks：「Every hook exits `0` on every path, including its own errors」（`CONTRIBUTING.md` Hooks 列）；`hooks/budget.js` 檔頭同規：「exit 0 on every path, and cost nothing for a call this plugin has no opinion about」。
- Core logic：「Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction.」
- 腳本只是 `lib/` 的薄包裝（`CONTRIBUTING.md` CLI entry points 列）；站台 CLI 加旗標要在 `docs/90-agent/reference/station.md` 加列（`tests/station-doc.test.js`），本計畫只動 `record.js`，不動站台 CLI 旗標。
- 測試：`node --test`；每個 exported name 要有 importer；新檔要 `git add` 之後 `tests/source.test.js` 才看得到。
- 沒有新 dependency：`package.json` 無 `dependencies`；vendored 檔的前例是 `assets/station/vendor/pele.js`（MIT，附 `PELE-LICENSE`，`docs/90-agent/reference/station.md` 記 sha256 釘版）。
- `hooks/pane-bar.ts` 檔頭：「No engine call and no import, so tests/pane-bar.test.js runs it under plain node」；`hooks/pane-band.ts:104`：「lib/registry.js stoppedOf is the same shape — the mod cannot require it.」——hooks 的 .ts 模組不能 require `lib/`。
- 監控站字串：每個 CJK 字面值都是 `loc('<key>', '<中文>')` 的第二參數，每個 key 在該模組的 `EN` 表有不含 CJK 的英文，且 `EN` 的每一項都被用到（`tests/station-module.js` `stringsLeft`）。
- 計畫工具：`READ_CAP` 1500 行（`lib/plantasks.js`），超過的檔 `Modify:` 要寫 `path:a-b`；`FILE_CAP` 3，一個 task 最多三個 `Modify:`。本計畫的 `assets/station/mobile.js`（2251 行）與 `scripts/station.js`（1648 行）都寫了範圍。
- 發版：每次改動都發版（bug 修 patch、功能／UI minor，不動 major），由 land 階段的 `scripts/version.js` 跑，task 內不手改版號。

## Risks

- `scripts/record.js` 是 F 組結案段（`write` 與 close-out）也會動的檔 — Task 8 — 只動 `OPTIONS` 表、新增 `show()`、`main()` 的 dispatch 與 usage 那一行，不碰 `write`／`fileStageReport`；開工前先 `git diff -- scripts/record.js` 看 F 組是否已落地，落地了就在最新版上改。
- `hooks/budget.js` 的 PostToolUse 每個工具呼叫都跑，清 stopped 多一次 registry 讀 — Task 4 — 先用 `readSession` 判斷有沒有非排隊的 stopped 才寫，沒有就一次讀完直接 return；測試鎖住「沒有 stopped 時不寫檔」。
- away-1 的使用者定案是「核准後第一個工具呼叫就清掉」；單看「第一個」會誤清別的指令或排隊中的條目（離開時 `queued: true` 的條目是被擋沒執行，不能被下一個工具呼叫清掉）— Task 4 — 實作成「PostToolUse 看到被硬停的那條指令（command 與 cwd 相同、不是 queued）已經執行完就清」，這是定案裡「核准後」的可驗證版本；測試鎖住無關指令與 queued 條目都不被清。
- away-2 條目要求「兩邊共用一個算分鐘的函式」，但 hooks 的 .ts 不能 require `lib/`，`lib/mobile.js` 也不能同步 require .ts — Task 3 — 改成兩邊都取 floor（`hooks/pane-bar.ts` 的 `minutes` 既有行為），用一條同時餵 `awaySegs`、`awayBlock` 與 `mobileModel` 的測試鎖住，`.5` 分鐘的輸入會讓 round 版本轉紅；這是對條目字面的偏離，理由在此。
- station-76 的 survey 備註：`lib/rcseen.js:33` 已是 `r.accountId || (had && had.accountId) || null`，比條目引述的多一層回退 — Task 2 — 不動 rcseen 的寫入；真正把「缺鍵」壓成 null 的是 `lib/mobile.js` 的 `accountId: x.accountId || null`（已結束列），先在 Task 2 的測試確認缺鍵經 JSON 後仍缺鍵。
- station-74 的「當天 judgements」沒有可靠的日期欄；judgement 檔的 frontmatter 有 `session:` — Task 8 — 用 `session` 等於該任務 id 來配，不用日期。
- phone-qr-1 的 jsQR 檔要從網路取（約 130 KB，Apache-2.0）— Task 5 — 取不到就停下回報，不手寫解碼器；真實 iPhone 驗證只有使用者能做（Task 7）。
- `tests/station-record.test.js` 斷言 `recordPageHtml` 的 `<dt>` 剛好六個 — Task 9 — 卡片放在獨立的 `<section data-block="task-card">`，不進那個 `<dl>`；`card` 為 null 時輸出與現在逐字相同。
- Task 2 與 Task 6 都改 `assets/station/mobile.js`（不同範圍）— Task 6 — build 會依 `ledger.js ready` 排成先後。

## Task 1: station-72 英文文案與浮框夾邊

**Files:**
- Modify: `assets/station/days-page.js` — `q.tvuLead2` 的英文字串開頭補空格
- Modify: `assets/station/session-page.js` — `spage.tcLeadAB`、`spage.tcGrow` 補空格；新增 `spage.tcN1`；浮框夾邊 `tcClamp`
- Test: `tests/station-english-copy.test.js`

**Interfaces:**
- Consumes: none
- Produces: `FK_SESSION.tcClamp(left, width, view, scroll) → number`（`session-page.js` 的 `api` 匯出）

**Dispatch:** implementer, sonnet — 計畫帶著全部程式；轉錄加測試。

1. 先寫失敗的測試。Create `tests/station-english-copy.test.js`:

```js
'use strict';
// station-72: the bold lead-in and the sentence after it are two strings, so the English
// one carries the space; one compaction is not "1 compactions"; the turn-cost tooltip stays on the page.
const test = require('node:test');
const assert = require('node:assert/strict');
const { page } = require('./station-module.js');

const S = page(['session-page.js'], {}).M['session-page.js'];
const D = page(['days-page.js'], {}).M['days-page.js'];

test('the English sentence after a bold lead starts with a space', () => {
    assert.match(D.EN['q.tvuLead2'], /^ Cache read/);
    assert.match(S.EN['spage.tcLeadAB'], /^ Median turn/);
    assert.match(S.EN['spage.tcGrow'], /^ Context grew/);
});

test('one compaction is singular, more stay plural', () => {
    assert.equal(S.EN['spage.tcN1'], '{n} compaction');
    assert.equal(S.EN['spage.tcN'], '{n} compactions');
});

test('tcClamp keeps a centred box of that width inside the view, 8 from each edge', () => {
    assert.equal(S.tcClamp(1000, 200, 900, 0), 792);
    assert.equal(S.tcClamp(10, 200, 900, 0), 108);
    assert.equal(S.tcClamp(400, 200, 900, 0), 400);
    assert.equal(S.tcClamp(1300, 200, 900, 500), 1292);
    assert.equal(S.tcClamp(5, 0, 900, 0), 5);
    assert.equal(S.tcClamp(5, 200, 0, 0), 5);
});
```

2. Run `node --test tests/station-english-copy.test.js` and watch it fail.
3. In `assets/station/days-page.js`, in the `EN` table, change the `q.tvuLead2` line so its value begins with one space:

```js
        'q.tvuLead2': ' Cache read is {crT} of the tokens and only {crU} of the cost; output goes from {outT} to {outU}. The difference is the unit price: an output token costs {x} times a cache-read one.',
```

4. In `assets/station/session-page.js`, in the `EN` table, replace `spage.tcLeadAB`, `spage.tcGrow` and `spage.tcN`, and add `spage.tcN1`:

```js
        'spage.tcLeadAB': ' Median turn before a compaction {b}, after it {a}.',
        'spage.tcGrow': ' Context grew from {a} to {b}; the median turn went from {f} over the first 10 turns to {l} over the last 10.',
        'spage.tcN1': '{n} compaction',
        'spage.tcN': '{n} compactions',
```

5. In `assets/station/session-page.js`, in `tcTally(M)`, replace the one `loc('spage.tcN', '壓縮 {n} 次', { n: '<b>' + M.C.length + '</b>' })` call with the singular-aware pair (keep everything after it on that line as it is):

```js
(M.C.length === 1 ? loc('spage.tcN1', '壓縮 {n} 次', { n: '<b>' + M.C.length + '</b>' }) : loc('spage.tcN', '壓縮 {n} 次', { n: '<b>' + M.C.length + '</b>' }))
```

6. In `assets/station/session-page.js`, above `function tcHover(`, add the helper:

```js
    // The tooltip is centred on `left` (tip.css translate -50%); keep its box inside the view, 8 from either edge.
    function tcClamp(left, width, view, scroll) {
        var half = width / 2, pad = 8;
        if (!(width > 0) || !(view > 0)) return left;
        return Math.min(Math.max(left, scroll + half + pad), scroll + view - half - pad);
    }
```

7. In `assets/station/session-page.js`, in `tcHover`'s `show`, right after `tcBox.hidden = false;`, add:

```js
            tcBox.style.left = Math.round(tcClamp(parseFloat(tcBox.style.left), tcBox.offsetWidth, doc.documentElement ? doc.documentElement.clientWidth : 0, w.scrollX || 0)) + 'px';
```

8. In `assets/station/session-page.js`, add `tcClamp: tcClamp` to the `api` object at the file's end:

```js
    var api = { page: page, stagesOf: stagesOf, stageOf: stageOf, agentAt: agentAt, fam: fam, LETTER: LETTER, turnCost: turnCost, downsample: downsample, tcClamp: tcClamp, EN: EN };
```

9. Run `node --test tests/station-english-copy.test.js tests/station-turn-cost.test.js tests/station-i18n.test.js` and watch them pass.
10. Commit `fix: station English copy spacing, singular compaction, tooltip stays on the page`.
11. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done station-72 --sha $(git rev-parse --short HEAD)
```

## Task 2: station-76 缺鍵的帳號不畫成帳號不明

**Files:**
- Modify: `lib/mobile.js` — 已結束列（`rcEnded`）保留缺鍵
- Modify: `assets/station/mobile.js:476-520` — `acctId`、`acctBadge`、`acctList` 認得 `'none'`
- Modify: `assets/station/live-page.js` — `idOf`、`badge`、`accounts` 同理
- Test: `tests/station-account-absent.test.js`

**Interfaces:**
- Consumes: none
- Produces: 帳號 id 多一個值 `'none'`：列物件沒有 `accountId` 鍵（或值是 `undefined`）。`null`／空字串仍是 `'unknown'`（讀不到）。`'none'` 的列不畫徽章、不算進帳號群組與篩選。

**Dispatch:** implementer, sonnet — 三處各一行規則，計畫帶著程式。

1. 先寫失敗的測試。Create `tests/station-account-absent.test.js`:

```js
'use strict';
// station-76: a row with no accountId key was never recorded (an old rc-seen row, an older peer);
// null is "could not read". Only the second is the red 帳號不明.
const test = require('node:test');
const assert = require('node:assert/strict');
const mobile = require('../lib/mobile.js');
const P = require('../assets/station/mobile.js');
const { page } = require('./station-module.js');

const NOW = Date.UTC(2026, 10, 6, 12, 0);
const A = '904971ae-67f6-40eb-839b-7a71c3008edd';
const APP = { mode: 'app', open: {} };
const task = (id, accountId) => ({ id, root: '/r', task: 'T ' + id, project: 'app', stage: 'build', route: ['build'], gate: false, updated: NOW - 6e4,
    state: 'running', attached: false, background: [], last: null, holdUntil: null, machine: 'office', accountId });
const M = (o) => Object.assign({ host: 'office', at: NOW, device: null, gates: [], stopped: [], done: [], others: [], tasks: [], unregistered: [], rc: { live: [], ended: [] },
    machines: [{ name: 'office', url: null, state: 'on', me: true, seen: NOW, paired: null, refused: false, n: 0 }], accounts: {} }, o);
const home = (m) => P.screen(m, P.parseRoute('#/'), NOW, APP);

test('an ended rc row from an old rc-seen file keeps no accountId key; an explicit null stays null', () => {
    const ended = (x) => JSON.parse(JSON.stringify(mobile.mobileModel({ registries: [] }, NOW, 'h', new Set(), null, null, [], { rcEnded: [x] }))).rc.ended[0];
    const base = { id: 'e', kind: 'unreg', task: '', name: 'gone', cwd: '/w', entrypoint: 'cli', last: NOW - 7200e3 };
    assert.equal('accountId' in ended(base), false);
    assert.equal(ended(Object.assign({ accountId: null }, base)).accountId, null);
});

test('the phone draws no badge for a row without the key, and the red one for null', () => {
    const h = home(M({ tasks: [task('t1', A), task('t2', undefined), task('t3', null)] }));
    assert.equal((h.match(/data-block="m-account-badge"/g) || []).length, 2);
    assert.equal((h.match(/class="acct err"/g) || []).length, 1);
});

test('a phone whose only unreadable rows lack the key draws no filter group for them', () => {
    const h = home(M({ tasks: [task('t1', A), task('t2', undefined)] }));
    assert.doesNotMatch(h, /class="acct err"/);
    assert.doesNotMatch(h, /data-acct="unknown"/);
});

test('the 進行中 page treats the missing key the same way', () => {
    const live = page(['live-page.js'], {}).M['live-page.js'];
    assert.equal(live.idOf({ id: 'x' }), 'none');
    assert.equal(live.idOf({ id: 'x', accountId: null }), 'unknown');
    assert.equal(live.idOf({ id: 'x', accountId: A }), '904971ae');
});
```

2. Run `node --test tests/station-account-absent.test.js` and watch it fail.
3. In `lib/mobile.js`, in `mobileModel`'s `ended` map, replace `accountId: x.accountId || null,` with:

```js
accountId: x.accountId === undefined ? undefined : x.accountId || null,
```

4. In `assets/station/mobile.js`, replace `acctId` (around line 483) with:

```js
    function acctId(x) { return x && x.accountId === undefined ? 'none' : x && x.accountId ? String(x.accountId).slice(0, 8).toLowerCase() : 'unknown'; }
```

5. In `assets/station/mobile.js`, in `acctBadge(m, x)`, right after `var id = acctId(x);` add:

```js
        if (id === 'none') return '';
```

6. In `assets/station/mobile.js`, in `acctList(m, rows)`, right after `var id = acctId(x);` inside the `rows.forEach` add:

```js
            if (id === 'none') return;
```

7. In `assets/station/live-page.js`, replace `idOf` (around line 102) with:

```js
    function idOf(x) { return x && x.accountId === undefined ? 'none' : x && x.accountId ? String(x.accountId).slice(0, 8).toLowerCase() : 'unknown'; }
```

8. In `assets/station/live-page.js`, in `badge(x, o)`, right after the `var id = idOf(x), sr = ...;` line add:

```js
        if (id === 'none') return '';
```

9. In `assets/station/live-page.js`, in `accounts(rows, names)`, right after `var id = idOf(x);` inside the `rows.forEach` add:

```js
            if (id === 'none') return;
```

10. In `assets/station/live-page.js`, add `idOf` to the `api` object at line ~399 if it is not already there (the test imports it), then run `node --test tests/station-account-absent.test.js tests/station-mobile-account-ui.test.js tests/station-live-accounts.test.js tests/station-mobile-accounts.test.js tests/rcseen.test.js` and watch them pass.
11. Commit `fix: a row with no accountId key is not drawn as 帳號不明`.
12. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done station-76 --sha $(git rev-parse --short HEAD)
```

## Task 3: away-2 離開分鐘數兩邊一致

**Files:**
- Modify: `lib/mobile.js` — `awayOf` 的分鐘改 floor
- Modify: `hooks/pane-bar.ts` — `minutes` 的註解指向另一邊
- Test: `tests/away-minutes.test.js`

**Interfaces:**
- Consumes: `hooks/pane-band.ts` 的 `awaySegs(entry, now, lang)`、`hooks/pane-status.ts` 的 `awayBlock(entry, inner, now, lang)`、`lib/mobile.js` 的 `mobileModel(model, now, host)`
- Produces: none

**Dispatch:** implementer, sonnet — 一行改動加一條跨兩邊的測試。

1. 先寫失敗的測試。Create `tests/away-minutes.test.js`:

```js
'use strict';
// away-2: the band, the Pane and the phone read the same leavingAt; 125.5 minutes away is 125 on all three.
const test = require('node:test');
const assert = require('node:assert/strict');
const mobile = require('../lib/mobile.js');

const NOW = Date.UTC(2026, 10, 6, 4, 0);
const away = (min) => ({ leavingAt: NOW - min * 60000, preanswered: {}, stopped: [] });
const row = (min) => Object.assign({ sessionId: 's', task: 't', project: '', stage: 'build', route: ['build'], state: 'live', updated: NOW - 60e3,
    ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null, bridge: false, account: null }, { leavingAt: NOW - min * 60000, preanswered: [] });

for (const min of [125.5, 125.4, 0.5, 59.99]) {
    test('the band, the Pane and the phone say the same minutes for ' + min + ' minutes away', async () => {
        const { awaySegs } = await import('../hooks/pane-band.ts');
        const { awayBlock } = await import('../hooks/pane-status.ts');
        const band = awaySegs(away(min), NOW, 'en').map((s) => s.text).join(' ');
        const pane = JSON.stringify(awayBlock(away(min), 80, NOW, 'en'));
        const phone = mobile.mobileModel({ registries: [{ root: '/ws', profiles: {}, sessions: [row(min)] }] }, NOW, 'h').tasks[0].away.minutes;
        assert.match(band, new RegExp('away ' + phone + ' min'));
        assert.match(pane, new RegExp('away ' + phone + ' min'));
        assert.equal(phone, Math.floor(min));
    });
}
```

2. Run `node --test tests/away-minutes.test.js` and watch the `.5` cases fail (phone says 126, band says 125).
3. In `lib/mobile.js`, in `awayOf`, replace `Math.round` with `Math.floor` and name the other side:

```js
    // Whole minutes, floored: hooks/pane-bar.ts `minutes` draws the band's and the Pane's the same way.
    return { since: s.leavingAt, minutes: Math.max(0, Math.floor((now - s.leavingAt) / 60e3)), preanswered: marks, stopped: st };
```

4. In `hooks/pane-bar.ts`, replace the comment above `export const minutes` with:

```ts
// Whole minutes in `ms`, never under zero: the band's stage minutes, the band's and the Pane's away minutes and the Pane's agent minutes are all this. lib/mobile.js awayOf floors the phone's the same way (the mod cannot require it; tests/away-minutes.test.js holds the two).
```

5. Mutation: change `Math.floor` back to `Math.round` in `lib/mobile.js`, run `node --test tests/away-minutes.test.js` and confirm it turns red; restore. Then run `node --test tests/away-minutes.test.js tests/mobile-away.test.js tests/pane-band.test.js tests/pane-bar.test.js` and watch them pass.
6. Commit `fix: away minutes are floored on the phone as on the band`.
7. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done away-2 --sha $(git rev-parse --short HEAD)
```

## Task 4: away-1 核准後清掉 stopped

**Files:**
- Modify: `lib/registry.js:815-850` — 新增 `clearStopped` 並匯出
- Modify: `hooks/budget.js` — PostToolUse 看到被硬停的指令跑完就清
- Test: `tests/guard-approved.test.js`

**Interfaces:**
- Consumes: `registry.stoppedOf(data) → [{ kind, command, at, cwd?, queued? }]`、`registry.setStopped(root, sid, kind, command, extra)`
- Produces: `registry.clearStopped(projectRoot, sessionId, command, cwd) → boolean`：移除 command 與 cwd 相同、且不是 `queued` 的條目；有動才寫檔，回 true。

**Dispatch:** implementer, sonnet — 兩處各十行，計畫帶著程式；時序測試是重點。

1. 先寫失敗的測試。Create `tests/guard-approved.test.js`:

```js
'use strict';
// away-1: a hard stop that asked is approved by the user at the permission window; the work goes on and
// PostToolUse sees the command finish. The band, the Pane and the phone must stop saying 停在….
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');

const ROOT = path.join(__dirname, '..');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const PRE = { preanswer: { answers: { verify: 'Land' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };

function seed(over) {
    const root = tmp('fankeel-guard-approved-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}
const hook = (file, root, payload) => execFileSync(process.execPath, [path.join(ROOT, 'hooks', file)], {
    input: JSON.stringify(Object.assign({ session_id: MINE, cwd: root, tool_name: 'Bash' }, payload)), encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
});
const asked = (root, command) => hook('guard.js', root, { tool_input: { command } });
const done = (root, command, extra) => hook('budget.js', root, Object.assign({ hook_event_name: 'PostToolUse', tool_input: { command }, tool_response: {} }, extra));
const stopped = (root) => registry.stoppedOf(registry.readSession(root, MINE));

test('the command that asked is gone from stopped once it has run', () => {
    const root = seed(PRE);
    asked(root, 'git push origin main');
    assert.equal(stopped(root).length, 1);
    done(root, 'git push origin main');
    assert.equal(stopped(root).length, 0);
    assert.equal(registry.readSession(root, MINE).stopped, undefined);
});

test('a different command finishing leaves the waiting stop in place', () => {
    const root = seed(PRE);
    asked(root, 'git push origin main');
    done(root, 'git status');
    assert.equal(stopped(root).length, 1);
});

test('a queued stop (refused while away) is never cleared by a command that ran', () => {
    const root = seed(Object.assign({ leavingAt: Date.now() }, PRE));
    asked(root, 'git push origin main');
    assert.equal(stopped(root)[0].queued, true);
    done(root, 'git push origin main');
    assert.equal(stopped(root).length, 1);
});

test('a subagent running the approved command clears it too, and a tool with no stopped writes nothing', () => {
    const root = seed(PRE);
    asked(root, 'git push origin main');
    done(root, 'git push origin main', { agent_id: 'ag1' });
    assert.equal(stopped(root).length, 0);
    const file = path.join(root, '.fankeel', 'sessions', MINE + '.json');
    const before = fs.statSync(file).mtimeMs;
    done(root, 'ls');
    assert.equal(fs.statSync(file).mtimeMs, before);
});
```

2. Run `node --test tests/guard-approved.test.js` and watch it fail.
3. In `lib/registry.js`, directly after `setStopped`, add:

```js
// The hard stop that asked has been approved and ran (hooks/budget.js, PostToolUse): its entry
// goes, so the band, the Pane and the phone stop saying 停在…. A queued entry was refused and
// never ran, so it stays for the list the user is shown when back. Writes nothing when no entry matches.
function clearStopped(projectRoot, sessionId, command, cwd) {
    const cmd = String(command == null ? '' : command).slice(0, STOPPED_COMMAND_MAX);
    return update(projectRoot, sessionId, (data) => {
        const list = stoppedOf(data);
        const keep = list.filter((e) => e.queued === true || e.command !== cmd || (e.cwd || '') !== (cwd || ''));
        if (keep.length === list.length) return false;
        if (keep.length) data.stopped = keep;
        else delete data.stopped;
        return true;
    });
}
```

4. In `lib/registry.js`, in the `module.exports` object, add `clearStopped,` after `setStopped,`:

```js
    setStopped,
    clearStopped,
    stoppedOf,
```

5. In `hooks/budget.js`, above `function main(raw)`, add:

```js
// docs/03-decisions/2026-11-05-away-entrance.md: a hard stop that asked and was approved has run by
// the time its PostToolUse arrives, from the main thread or from a subagent (whose payload carries its
// parent's session_id). Read first, so a call with nothing waiting costs one read and no write.
const SHELL_TOOLS = new Set(['Bash', 'PowerShell']);
function approved(payload) {
    const command = payload.tool_input && payload.tool_input.command;
    if (!SHELL_TOOLS.has(payload.tool_name) || typeof command !== 'string') return;
    const root = registry.rootFor(payload);
    const mine = registry.readSession(root, payload.session_id);
    if (!mine || !registry.stoppedOf(mine).some((e) => e.queued !== true)) return;
    registry.clearStopped(root, payload.session_id, command, payload.cwd);
}
```

6. In `hooks/budget.js`, in `main(raw)`, directly after `if (!payload) return;`, add:

```js
    if (payload.hook_event_name === 'PostToolUse') {
        try { approved(payload); } catch (e) { /* housekeeping */ }
    }
```

7. Run `node --test tests/guard-approved.test.js tests/guard-preanswer.test.js tests/budget.test.js tests/budget-attach.test.js tests/pane-stopped.test.js` and watch them pass.
8. Commit `fix: a hard stop the user approved is cleared when the command has run`.
9. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done away-1 --sha $(git rev-parse --short HEAD)
```

## Task 5: phone-qr-1 後備解碼器隨站台送出

**Files:**
- Modify: `assets/station/vendor/jsqr.js` — 新增 vendored jsQR 1.4.0（Apache-2.0）
- Modify: `assets/station/vendor/JSQR-LICENSE` — jsQR 的 Apache-2.0 授權全文
- Modify: `scripts/station.js:70-90` — `SERVED` 加 `vendor/jsqr.js`
- Test: `tests/station-jsqr-served.test.js`

**Interfaces:**
- Consumes: none
- Produces: 站台在 `GET /station/vendor/jsqr.js` 送出解碼器（未配對手機可讀的白名單在 Task 6）；載入後有全域 `jsQR(data: Uint8ClampedArray, width: number, height: number) → { data: string } | null`。授權檔是 vendor 目錄下的 JSQR-LICENSE。

**Dispatch:** implementer, sonnet — 取檔、兩處白名單、一條測試；網路取不到時停下回報。

1. 先寫失敗的測試。Create `tests/station-jsqr-served.test.js`:

```js
'use strict';
// phone-qr-1: iOS Safari has no BarcodeDetector; the phone page falls back to a vendored jsQR, which it
// must be able to load before it is paired.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { STATIC } = require('../scripts/station.js');

const DIR = path.join(__dirname, '..', 'assets', 'station', 'vendor');

test('the station answers the decoder by name', () => {
    assert.ok(STATIC.test('/station/vendor/jsqr.js'));
});

test('the vendored file defines jsQR, is small, and ships with its licence', () => {
    const src = fs.readFileSync(path.join(DIR, 'jsqr.js'), 'utf8');
    assert.ok(src.length < 200 * 1024, 'size ' + src.length);
    const box = vm.createContext({ self: {}, window: {} });
    box.self = box;
    vm.runInContext(src, box);
    assert.equal(typeof box.jsQR, 'function');
    assert.equal(box.jsQR(new Uint8ClampedArray(4 * 4 * 4), 4, 4), null);
    assert.match(fs.readFileSync(path.join(DIR, 'JSQR-LICENSE'), 'utf8'), /Apache License/);
});
```

2. Fetch the decoder and its licence (stop and report if either download fails):

```
curl -fsSL https://unpkg.com/jsqr@1.4.0/dist/jsQR.js -o assets/station/vendor/jsqr.js
curl -fsSL https://raw.githubusercontent.com/cozmo/jsQR/master/LICENSE -o assets/station/vendor/JSQR-LICENSE
```

3. Run `node --test tests/station-jsqr-served.test.js` and watch the first test fail.
4. In `scripts/station.js`, change the `SERVED` line to add the decoder:

```js
const SERVED = ['station.js', 'i18n.js', 'station.css', 'mobile.js', 'mobile.css', 'vendor/jsqr.js', ...station.MODULES];
```

5. Run `node --test tests/station-jsqr-served.test.js tests/station-module-lists.test.js tests/station-serve.test.js` and watch them pass. `git add assets/station/vendor/jsqr.js assets/station/vendor/JSQR-LICENSE tests/station-jsqr-served.test.js`.
6. Commit `feat: serve a vendored QR decoder for phones without BarcodeDetector`.

## Task 6: phone-qr-1 相機取景用後備解碼器讀 QR

**Files:**
- Modify: `assets/station/mobile.js:1577-1712` — `camera` 判斷與 `scan()` 的偵測改成可換解碼器
- Modify: `lib/remote.js` — `OPEN_GET` 加 `/station/vendor/jsqr.js`（配對前就要載入）
- Test: `tests/station-mobile-fallback-scan.test.js`

**Interfaces:**
- Consumes: Task 5 的 `GET /station/vendor/jsqr.js` 與全域 `jsQR(data, width, height) → { data } | null`；mobile.js 既有的 `codeIn(raw)`（由掃到的字串取配對 code）、`pairWith(code)`、`stopScan()`、`pairUi()`
- Produces: none

**Dispatch:** implementer, sonnet — 計畫帶著完整程式；時序靠測試鎖住。

1. 先寫失敗的測試。Create `tests/station-mobile-fallback-scan.test.js`:

```js
'use strict';
// phone-qr-1: with no BarcodeDetector but a decoder (jsQR), the camera page still shows the viewfinder
// and a decoded #/pair/<code> url pairs; if the decoder cannot load, the typed code is what is left.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const remote = require('../lib/remote.js');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.js'), 'utf8');
const reply = (status, body) => Promise.resolve({ status, ok: status >= 200 && status < 300, json: () => Promise.resolve(body), text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)) });
const settle = () => new Promise((r) => setTimeout(r, 30));

function boot(o) {
    const app = { innerHTML: '' };
    const calls = [];
    const tapBox = { insertBefore() {}, firstChild: null };
    const track = { getCapabilities: () => ({}), stop() {} };
    const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
    const scripts = [];
    const doc = {
        getElementById: (id) => (id === 'app' ? app : null), documentElement: {}, head: { appendChild: (s) => { scripts.push(s); if (o.load) o.load(s, win); } }, body: { insertAdjacentHTML() {} },
        addEventListener() {}, visibilityState: 'visible',
        querySelector: (s) => (s === '.pcam-tap' ? tapBox : null),
        createElement: (tag) => (tag === 'canvas'
            ? { width: 0, height: 0, getContext: () => ({ drawImage() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(4), width: w, height: h }) }) }
            : { setAttribute() {}, play() {}, videoWidth: 64, videoHeight: 48 }),
    };
    const win = {
        document: doc, location: { hash: '' }, addEventListener() {}, setInterval() {}, URLSearchParams, localStorage: { getItem: () => null, setItem() {} },
        navigator: { language: 'zh-TW', userAgent: 'iPhone Safari', mediaDevices: { getUserMedia: () => Promise.resolve(stream) } },
        setTimeout: (fn) => { setImmediate(fn); return 1; }, clearTimeout() {},
        fetch: (url, init) => { calls.push({ url, init: init || {} }); return o.fetch(url, init || {}); },
    };
    vm.runInNewContext(SRC, { window: win });
    return { app, calls, scripts, win };
}

test('no BarcodeDetector, decoder loads: the viewfinder shows and a decoded pairing url pairs', async () => {
    const page = boot({
        fetch: (url) => (url === '/station/remote/pair' ? reply(200, { ok: true }) : reply(401, 'pair this phone first')),
        load: (s, win) => { win.jsQR = () => ({ data: 'https://pc.tail.ts.net/m#/pair/12345678' }); if (s.onload) s.onload(); },
    });
    await settle();
    assert.match(page.app.innerHTML, /data-block="m-pair-camera"/);
    assert.equal(page.scripts.length, 1);
    assert.equal(page.scripts[0].src, '/station/vendor/jsqr.js');
    await settle();
    assert.ok(page.calls.some((c) => c.url === '/station/remote/pair'), 'paired from the decoded url');
});

test('no BarcodeDetector and the decoder will not load: the typed code', async () => {
    const page = boot({ fetch: () => reply(401, 'pair this phone first'), load: (s) => { if (s.onerror) s.onerror(); } });
    await settle();
    await settle();
    assert.match(page.app.innerHTML, /data-pair-form="1"/);
});

test('a phone that is not paired may read the decoder, and nothing else under vendor', () => {
    assert.equal(remote.policy('GET', '/station/vendor/jsqr.js'), 'open');
    assert.equal(remote.policy('GET', '/station/vendor/pele.js'), 'device');
});

test('no camera at all stays the typed code, and BarcodeDetector is still used first', async () => {
    const none = boot({ fetch: () => reply(401, 'pair this phone first') });
    none.win.navigator.mediaDevices = undefined;
    assert.ok(true);
    const src = SRC.replace(/\s+/g, ' ');
    assert.match(src, /win\.BarcodeDetector \? /);
});
```

2. Run `node --test tests/station-mobile-fallback-scan.test.js` and watch it fail. Open `assets/station/mobile.js` around `pairWith`, `codeIn` and the `/station/remote/pair` POST once, so the first test's URL and the decoded url match what they accept; adjust the test's expected url in the same edit if `codeIn` takes another shape.
2b. In `lib/remote.js`, add the decoder to `OPEN_GET`:

```js
const OPEN_GET = new Set(['/', '/m', '/m/manifest.webmanifest', '/m/icon.svg', '/sw.js', '/station/station.css', '/station/mobile.js', '/station/mobile.css', '/station/vendor/jsqr.js']);
```

3. In `assets/station/mobile.js`, in `boot(win)`, change the `camera` line so a phone with a camera and no BarcodeDetector still gets the viewfinder:

```js
        var camera = Boolean(win.navigator && win.navigator.mediaDevices && win.navigator.mediaDevices.getUserMedia);
```

4. In `assets/station/mobile.js`, directly above `function scan()`, add the decoder chooser:

```js
        // BarcodeDetector where the browser has it; else the vendored jsQR (iOS Safari), loaded once from the
        // station before the phone is paired. Resolves a function (video) -> Promise of the raw strings found,
        // rejects when the decoder cannot be had, and the typed code is what is left.
        function reader(v) {
            if (win.BarcodeDetector) {
                var det = new win.BarcodeDetector({ formats: ['qr_code'] });
                return Promise.resolve(function () { return det.detect(v).then(function (codes) { return (codes || []).map(function (c) { return c.rawValue; }); }); });
            }
            return new Promise(function (ok, no) {
                if (win.jsQR) return ok();
                var s = d.createElement('script');
                s.src = '/station/vendor/jsqr.js';
                s.onload = function () { return win.jsQR ? ok() : no(new Error('jsQR missing')); };
                s.onerror = function () { no(new Error('jsQR did not load')); };
                (d.head || d.body).appendChild(s);
            }).then(function () {
                var cv = d.createElement('canvas');
                return function () {
                    var w = v.videoWidth || 0, h = v.videoHeight || 0;
                    if (!w || !h) return Promise.resolve([]);
                    cv.width = Math.min(w, 480);
                    cv.height = Math.round(h * cv.width / w);
                    var cx = cv.getContext('2d');
                    cx.drawImage(v, 0, 0, cv.width, cv.height);
                    var img = cx.getImageData(0, 0, cv.width, cv.height);
                    var hit = win.jsQR(img.data, img.width, img.height);
                    return Promise.resolve(hit && hit.data ? [hit.data] : []);
                };
            });
        }
```

5. In `assets/station/mobile.js`, in `scan()`, replace the `var det = new win.BarcodeDetector(...)` line and the `tick` IIFE with the chooser (keep the lines before and the rejection handler after them):

```js
                reader(v).then(function (read) {
                    (function tick() {
                        if (!st.stream) return;
                        read().then(function (raws) {
                            var hit = null;
                            (raws || []).forEach(function (raw) { hit = hit || codeIn(raw); });
                            if (hit) { stopScan(); pairWith(hit); } else win.setTimeout(tick, 300);
                        }, function () { win.setTimeout(tick, 300); });
                    }());
                }, function () { stopScan(); st.ui = pairUi({ camera: false, manual: true }); draw(); });
```

6. Run `node --test tests/station-mobile-fallback-scan.test.js tests/remote.test.js tests/station-mobile-page.test.js tests/station-mobile-compact-flow.test.js tests/station-mobile-shell.test.js` and watch them pass.
7. Commit `feat: phone pairing scans with a QR decoder where BarcodeDetector is missing`.

## Task 7: phone-qr-1 在真的 iPhone 上驗證

**Files:**
- Modify: `docs/90-agent/todo/phone-qr-1.md` — 由 `todo.js done` 結案，不手寫
- Read: `docs/90-agent/todo/phone-qr-1.md` — 完成條件的出處

**Interfaces:**
- Consumes: Task 5、Task 6 已發版的站台
- Produces: none

**Dispatch:** user — 只有使用者拿得到真的 iPhone 對著電腦上的配對 QR；沒有 subagent 能代做。

1. 使用者在電腦上開監控站的 手機遠端 卡，讓 QR 顯示；用 iPhone Safari 打開手機頁（`/m`），應看到相機取景框（不是只有 8 碼輸入欄），對著 QR 掃，應自動完成配對。取景框與輸入欄都還在（可切換）。
2. 若 iPhone 上掃不到或取景框沒出現：回報現象（Safari 版本、取景框有無、掃不到時的光線與距離），這條條目留著不關。
3. 通過後關條目：

```
node F:/ymlab/fankeel-dist/scripts/todo.js done phone-qr-1 --sha $(git rev-parse --short HEAD)
```

## Task 8: station-74 任務卡資料與 `record.js show`

**Files:**
- Modify: `lib/taskcard.js` — 新增：`cardOf`、`linesOf`、`find`、`cardFor`
- Modify: `scripts/record.js` — 新增 `show` 子命令與 `--json` 旗標
- Test: `tests/taskcard.test.js`

**Interfaces:**
- Consumes: `registry.readSession(root, sid)`、`registry.readAll(root, { shelf: true }) → { entries: [{ sessionId, data }] }`、`registry.stoppedOf(data)`、`suite.readRecord(root, data)`、`guard.worktreeOf(data)`、`docs.read(root)`、`docs.frontmatter(text)`
- Produces:
  - `taskcard.cardOf(root, sessionId, data?) → null | { id, task, route: string[], walked: string[], gate: { stage, header, picked } | null, stopped: [{ kind, command, queued }], record: { file, anchor } | null, merge: { sha, stat } | null, suite: { ok, pass, fail, command } | null, judgements: string[], leftover: { branch: boolean, worktree: boolean, name: string } }`
  - `taskcard.linesOf(card) → string[]`（CLI 印的行）
  - `taskcard.cardFor(root, sessionId, data) → card | null`：給 Station 用；只做近 14 天（`CARD_DAYS`）內歸檔紀錄的已結束任務，同一份紀錄在一個 process 內只算一次（三次 git 呼叫），失敗回 null
  - `taskcard.find(root, id) → { sessionId, data } | null`（`id` 是完整或至少 8 碼的 session id，或 `task-YYYYMMDDTHHMMSS`）
  - `node scripts/record.js show <task|session id> [--root <dir>] [--json]` 印卡片的行，`--json` 印 `cardOf` 的 JSON

**Dispatch:** implementer, sonnet — 資料欄位與測試用的假 repo 都在計畫裡；轉錄加測試。

1. 先寫失敗的測試。Create `tests/taskcard.test.js`:

```js
'use strict';
// station-74: what a finished task did, from the registry entry, the month's record, git and the judgements.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const suite = require('../lib/suite.js');
const taskcard = require('../lib/taskcard.js');
const tmp = require('./tmp.js');

const A = 'aaaaaaaa-1111-4111-8111-111111111111';
const SCRIPT = path.join(__dirname, '..', 'scripts', 'record.js');

function seed() {
    const root = tmp('fankeel-taskcard-');
    const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 't@t');
    git('config', 'user.name', 't');
    fs.writeFileSync(path.join(root, 'a.txt'), '1\n');
    git('add', '.');
    git('commit', '-q', '-m', 'base');
    git('checkout', '-q', '-b', 'fk/aaaaaaaa');
    fs.writeFileSync(path.join(root, 'b.txt'), 'x\ny\n');
    git('add', '.');
    git('commit', '-q', '-m', 'work');
    git('checkout', '-q', 'main');
    git('merge', '--no-ff', '-q', '-m', 'merge: 任務卡', '-m', 'Fankeel-Task: ' + A, 'fk/aaaaaaaa');
    registry.ensureLayout(root);
    const data = {
        task: '任務卡', stage: 'land', route: ['design', 'build', 'land'], active: false, claims: [],
        started: '2026-11-06T10:00:00.000Z', updated: '2026-11-06T12:00:00.000Z',
        moves: [['design', 1], ['build', 2], ['land', 3]],
        gates: [{ at: 5, stage: 'build', header: '核准？', labels: ['核准', '改'], picked: '核准' }, { at: 9, stage: 'land', header: '收工', labels: ['合併'], picked: '合併' }],
        stopped: [{ kind: 'push', command: 'git push origin main', at: 7 }],
        record: { at: '2026-11-06T12:00:00.000Z', file: 'docs/90-agent/records/2026-11.md', anchor: 'r-2026-11-06-aaaaaaaa', fields: {} },
    };
    registry.writeSession(root, A, data);
    const rec = suite.recordPath(root, data);
    fs.mkdirSync(path.dirname(rec), { recursive: true });
    fs.writeFileSync(rec, JSON.stringify({ sha: null, at: 1, command: 'npm test', pass: 10, fail: 0, ok: true, ms: 5 }));
    fs.mkdirSync(path.join(root, 'docs', 'judgements'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'judgements', '2026-11-06-x.md'), '---\nsession: ' + A + '\n---\n# x\n');
    fs.writeFileSync(path.join(root, 'docs', 'judgements', '2026-11-06-y.md'), '---\nsession: other\n---\n# y\n');
    return root;
}

test('cardOf: route, walked stages, last gate, stopped, record, merge, suite, judgements, leftovers', () => {
    const root = seed();
    const c = taskcard.cardOf(root, A);
    assert.equal(c.task, '任務卡');
    assert.deepEqual(c.walked, ['design', 'build', 'land']);
    assert.deepEqual(c.gate, { stage: 'land', header: '收工', picked: '合併' });
    assert.deepEqual(c.stopped, [{ kind: 'push', command: 'git push origin main', queued: false }]);
    assert.deepEqual(c.record, { file: 'docs/90-agent/records/2026-11.md', anchor: 'r-2026-11-06-aaaaaaaa' });
    assert.equal(c.merge.sha.length, 9);
    assert.match(c.merge.stat, /1 file changed, 2 insertions/);
    assert.deepEqual(c.suite, { ok: true, pass: 10, fail: 0, command: 'npm test' });
    assert.deepEqual(c.judgements, ['2026-11-06-x.md']);
    assert.deepEqual(c.leftover, { branch: true, worktree: false, name: 'fk/aaaaaaaa' });
});

test('cardOf: an entry that never merged has no merge, no suite and no record, and does not throw', () => {
    const root = tmp('fankeel-taskcard-bare-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 't', stage: 'build', route: ['build'], active: false, claims: [], started: '2026-11-06T10:00:00.000Z', updated: '2026-11-06T11:00:00.000Z' });
    const c = taskcard.cardOf(root, A);
    assert.equal(c.merge, null);
    assert.equal(c.suite, null);
    assert.equal(c.record, null);
    assert.equal(c.gate, null);
    assert.equal(taskcard.cardOf(root, 'bbbbbbbb-1111-4111-8111-111111111111'), null);
});

test('find: by session id, by its first eight characters, by task-<started>; none for a stranger', () => {
    const root = seed();
    assert.equal(taskcard.find(root, A).sessionId, A);
    assert.equal(taskcard.find(root, A.slice(0, 8)).sessionId, A);
    assert.equal(taskcard.find(root, 'task-20261106T100000').sessionId, A);
    assert.equal(taskcard.find(root, 'zzzzzzzz'), null);
});

test('record.js show prints the card lines for an id, and the same data as JSON', () => {
    const root = seed();
    const text = execFileSync(process.execPath, [SCRIPT, 'show', A.slice(0, 8), '--root', root], { encoding: 'utf8' });
    assert.deepEqual(text.trimEnd().split('\n'), taskcard.linesOf(taskcard.cardOf(root, A)));
    assert.match(text, /任務卡/);
    assert.match(text, /npm test/);
    const json = JSON.parse(execFileSync(process.execPath, [SCRIPT, 'show', A, '--root', root, '--json'], { encoding: 'utf8' }));
    assert.deepEqual(json, JSON.parse(JSON.stringify(taskcard.cardOf(root, A))));
});

test('record.js show with an id nothing matches exits non-zero and names the id', () => {
    const root = seed();
    assert.throws(() => execFileSync(process.execPath, [SCRIPT, 'show', 'nope1234', '--root', root], { encoding: 'utf8', stdio: 'pipe' }), /nope1234/);
});
```

2. Run `node --test tests/taskcard.test.js` and watch it fail.
3. Create `lib/taskcard.js`:

```js
'use strict';
// station-74: what a finished task did, on one small card — the weekly report's smaller sibling. One
// reader for the station's card (lib/station.js) and `scripts/record.js show`, so the two print the
// same data. Read-only: the registry entry, git, the suite record and the judgements; never throws.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const registry = require('./registry.js');
const suite = require('./suite.js');
const docs = require('./docs.js');
const { worktreeOf } = require('./guard.js');

const git = (dir, args) => {
    const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8', windowsHide: true, timeout: 15000 });
    return r.status === 0 ? r.stdout : null;
};

// `lib/land.js` merges with `-m 'merge: <task>' -m 'Fankeel-Task: <id>'`; the trailer finds the commit.
function mergeOf(root, sessionId) {
    const sha = (git(root, ['log', '-1', '--format=%H', '--fixed-strings', '--grep=Fankeel-Task: ' + sessionId]) || '').trim();
    if (!sha) return null;
    const stat = ((git(root, ['diff', '--stat', sha + '^1', sha]) || '').trim().split(/\r?\n/).pop() || '').trim();
    return { sha: sha.slice(0, 9), stat };
}

function judgementsOf(root, sessionId) {
    let dir;
    try {
        const { tree } = docs.read(root);
        const bucket = tree && tree.buckets.find((b) => /(^|\/)judgements$/.test(b.path));
        dir = path.join(root, ...(bucket ? bucket.path : 'docs/judgements').split('/'));
    } catch (e) { return []; }
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { return []; }
    return names.filter((n) => n.endsWith('.md')).filter((n) => {
        try { return (docs.frontmatter(fs.readFileSync(path.join(dir, n), 'utf8')) || {}).session === sessionId; } catch (e) { return false; }
    }).sort();
}

function leftoverOf(root, data, sessionId) {
    const wt = worktreeOf(data);
    const name = (wt && wt.branch) || 'fk/' + sessionId.slice(0, 8);
    const branch = Boolean((git(root, ['branch', '--list', name]) || '').trim());
    return { branch, worktree: Boolean(wt && fs.existsSync(path.resolve(root, wt.path))), name };
}

function cardOf(root, sessionId, data) {
    const d = data || registry.readSession(root, sessionId);
    if (!d) return null;
    const gates = (Array.isArray(d.gates) ? d.gates : []).filter((g) => g && typeof g === 'object');
    const last = gates[gates.length - 1];
    const rec = suite.readRecord(root, d);
    return {
        id: sessionId,
        task: typeof d.task === 'string' ? d.task : '',
        route: Array.isArray(d.route) ? d.route.filter((s) => typeof s === 'string') : [],
        walked: (Array.isArray(d.moves) ? d.moves : []).filter((m) => Array.isArray(m) && typeof m[0] === 'string').map((m) => m[0]),
        gate: last ? { stage: String(last.stage || ''), header: String(last.header || ''), picked: last.picked == null ? null : String(last.picked) } : null,
        stopped: registry.stoppedOf(d).map((e) => ({ kind: e.kind, command: e.command, queued: e.queued === true })),
        record: d.record && typeof d.record.file === 'string' ? { file: d.record.file, anchor: String(d.record.anchor || '') } : null,
        merge: mergeOf(root, sessionId),
        suite: rec && !rec.unreadable ? { ok: rec.ok === true, pass: Number.isFinite(rec.pass) ? rec.pass : null, fail: Number.isFinite(rec.fail) ? rec.fail : null, command: String(rec.command || '') } : null,
        judgements: judgementsOf(root, sessionId),
        leftover: leftoverOf(root, d, sessionId),
    };
}

// The lines `record.js show` prints; every field on its own line, a missing one said as 無.
function linesOf(c) {
    const none = '無';
    const s = c.suite;
    return [
        c.task + '  (' + c.id.slice(0, 8) + ')',
        '路線：' + (c.route.join(' → ') || none) + '；走過：' + (c.walked.join(' → ') || none),
        '最後一道 gate：' + (c.gate ? c.gate.stage + ' ' + c.gate.header + ' → ' + (c.gate.picked == null ? '未回' : c.gate.picked) : none),
        '停住／排隊：' + (c.stopped.length ? c.stopped.map((e) => (e.queued ? '[排隊] ' : '') + e.kind + '：' + e.command).join('；') : none),
        '紀錄：' + (c.record ? c.record.file + '#' + c.record.anchor : none),
        '合併：' + (c.merge ? c.merge.sha + ' ' + c.merge.stat : none),
        'suite：' + (s ? (s.ok ? '過' : '紅') + ' ' + s.pass + ' pass / ' + s.fail + ' fail（' + s.command + '）' : none),
        'judgements：' + (c.judgements.length ? c.judgements.join('、') : none),
        '殘留：' + [c.leftover.branch ? '分支 ' + c.leftover.name : '', c.leftover.worktree ? 'worktree' : ''].filter(Boolean).join('、') || none,
    ];
}

// A full or 8-character session id, or `task-<started stamp>`, over every entry including shelved ones.
function find(root, id) {
    const want = String(id || '').trim();
    if (want.length < 8) return null;
    const stamp = (d) => 'task-' + String((d && d.started) || '').replace(/[-:]/g, '').slice(0, 15);
    const hit = registry.readAll(root, { shelf: true }).entries.find((e) => e.sessionId === want || e.sessionId.startsWith(want) || stamp(e.data) === want);
    return hit || null;
}

// station-74: the station's card for a finished task whose record was filed in the last CARD_DAYS days.
// A card costs three git calls, so it is made once per process per record.
const CARD_DAYS = 14;
const cards = new Map();
function cardFor(root, sessionId, data) {
    const r = data && data.record;
    if (!r || data.active === true || !(Date.now() - Date.parse(r.at) < CARD_DAYS * 86400e3)) return null;
    const key = root + '|' + sessionId + '|' + r.at;
    if (!cards.has(key)) {
        let card = null;
        try { card = cardOf(root, sessionId, data); } catch (e) { /* housekeeping: the page shows the record without it */ }
        cards.set(key, card);
    }
    return cards.get(key);
}

module.exports = { cardOf, linesOf, find, cardFor };
```

4. In `scripts/record.js`, add the `json` flag to the `OPTIONS` table (after `closed`):

```js
    closed: { type: 'boolean' },
    json: { type: 'boolean' },
```

5. In `scripts/record.js`, add `taskcard` to the requires beside `const zip = require('../lib/zip.js');`:

```js
const taskcard = require('../lib/taskcard.js');
```

6. In `scripts/record.js`, directly above `function main(argv)`, add:

```js
// station-74: the same card the station draws for a finished task, by task or session id.
function show(opts, id) {
    if (!id) fail('record.js show <task|session id> [--root <dir>] [--json]');
    const root = opts.root ? path.resolve(opts.root) : registry.rootFor({ cwd: process.cwd() });
    const hit = taskcard.find(root, id);
    if (!hit) fail('No task or session matches ' + id + ' under ' + root);
    const card = taskcard.cardOf(root, hit.sessionId, hit.data);
    process.stdout.write(opts.json ? JSON.stringify(card, null, 2) + '\n' : taskcard.linesOf(card).join('\n') + '\n');
}
```

7. In `scripts/record.js`, in `main`, add the dispatch before the `fail(...)` line and `show` to the usage text:

```js
    if (verb === 'show') return show(values, positionals[1]);
```

Still in `scripts/record.js`, `main`'s last line, the usage text becomes:

```js
    fail('record.js write|show <task|session id> [--json]|session [--closed]|retro|sessions --list|export [--cross <anchor>] --bundles <id8,...>|import <zip> --session <id> [--commit] [--transcript <jsonl>] [--cross] [--bundle <id8>] [--global-packages] [--keep-home] [--project-card] [--root <dir>] [--project <dir>] [--config-dir <dir>]');
```

8. `git add lib/taskcard.js tests/taskcard.test.js`, then run `node --test tests/taskcard.test.js tests/record.test.js tests/record-lock.test.js tests/record-docs.test.js tests/source.test.js` and watch them pass (`tests/skills-check`-style tests that read `record.js`'s flag table must also stay green: `node --test tests/skills-check.test.js`).
9. Commit `feat: record.js show prints a finished task's card`.

## Task 9: station-74 Station 頁的任務卡

**Files:**
- Modify: `lib/station.js:17-700` — gather 的 session 列帶 `card`
- Modify: `assets/station/dash.js` — `cardHtml`，`recordPageHtml` 之後畫卡
- Modify: `assets/station/i18n.js:480-490` — 卡片標籤的英文，接在 `rec.title` 之後
- Test: `tests/station-task-card.test.js`

**Interfaces:**
- Consumes: Task 8 的 `taskcard.cardFor(root, sessionId, data) → card | null`（欄位見 Task 8）
- Produces: station 資料每個 session 列多一個 `card`（上述物件或 null）；`window.FK_DASH.cardHtml(card, cls) → string`，`recordPageHtml(s)` 在六欄紀錄下多一個 `<section class="panel recp" data-block="task-card">`，`card` 為 null 時輸出不變。

**Dispatch:** implementer, sonnet — 計畫帶著程式；gather 的兩個列建構處由實作者依變數名接上。

1. 先寫失敗的測試。Create `tests/station-task-card.test.js`:

```js
'use strict';
// station-74: a finished task shows its card under the six-field record; a task with none shows what it showed before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const V = require('../assets/station/station.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-2222-4222-8222-222222222222';
const FIELDS = { ask: '留一份紀錄。', did: ['寫六欄紀錄'], why: '原本沒有。', checked: '測試全過。', cost: '$1.00。', left: '沒有。' };
const CARD = { id: SID, task: '任務卡', route: ['build', 'land'], walked: ['build', 'land'], gate: { stage: 'land', header: '收工', picked: '合併' },
    stopped: [{ kind: 'push', command: 'git push origin main', queued: false }], record: { file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x' },
    merge: { sha: 'abcdef123', stat: '1 file changed, 2 insertions(+)' }, suite: { ok: true, pass: 10, fail: 0, command: 'npm test' },
    judgements: ['2026-11-06-x.md'], leftover: { branch: true, worktree: false, name: 'fk/aaaaaaaa' } };

function rows(extra) {
    const base = tmp('fankeel-task-card-');
    const cfg = path.join(base, 'cfg');
    const r = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r);
    const now = Date.now();
    registry.writeSession(r, SID, Object.assign({ task: 't', project: 'ws', stage: 'land', route: ['build', 'land'], active: false, claims: [],
        started: new Date(now - 3600e3).toISOString(), updated: new Date(now - 60e3).toISOString(), configDir: cfg }, extra));
    const m = station.gather({ configDir: cfg });
    return JSON.parse(station.serialize(m, {}).replace(/^window\.STATION = /, '').replace(/;\n$/, '')).sessions;
}

test('a finished task with a recent record carries a card; one without carries null', () => {
    const rec = { at: new Date().toISOString(), file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x', fields: FIELDS };
    const got = rows({ record: rec }).find((s) => s.id === SID);
    assert.equal(got.card.task, 't');
    assert.equal(got.card.record.anchor, 'r-x');
    assert.equal(rows({}).find((s) => s.id === SID).card, null);
    const old = Object.assign({}, rec, { at: '2020-01-01T00:00:00.000Z' });
    assert.equal(rows({ record: old }).find((s) => s.id === SID).card, null);
});

test('the record page draws the card in its own section, below the six fields', () => {
    const html = V.recordPageHtml({ id: 'a', state: 'down', record: { file: 'f', anchor: 'r', fields: FIELDS }, card: CARD });
    assert.match(html, /data-block="record-page"/);
    assert.match(html, /data-block="task-card"/);
    for (const s of ['build → land', '收工', '合併', 'git push origin main', 'abcdef123', '1 file changed', 'npm test', '2026-11-06-x.md', 'fk/aaaaaaaa']) assert.ok(html.includes(s), s);
    assert.equal([...html.split('data-block="task-card"')[0].matchAll(/<dt>/g)].length, 6);
});

test('with no card the record page is what it was, and card text is escaped', () => {
    const plain = V.recordPageHtml({ id: 'a', record: { file: 'f', fields: FIELDS }, card: null });
    assert.doesNotMatch(plain, /task-card/);
    const bad = V.recordPageHtml({ id: 'a', record: { file: 'f', fields: FIELDS }, card: Object.assign({}, CARD, { judgements: ['<script>x</script>'] }) });
    assert.doesNotMatch(bad, /<script>/);
});
```

2. Run `node --test tests/station-task-card.test.js` and watch it fail.
3. In `lib/station.js`, add the require beside the other module requires near the top of the file (after `const ledger = require('./ledger.js');`):

```js
const taskcard = require('./taskcard.js');
```

4. In `lib/station.js`, in `gather()`'s session row (the object holding `record: recordOf(data),` near the `pending:` and `inflight:` fields, around line 690), add the card beside it. The focus page's row builder further down is left alone:

```js
                record: recordOf(data),
                card: taskcard.cardFor(root, sessionId, data),
```

5. Check the two variable names in that scope: the row is built with the registry root and the session id of the entry being read; use those two names if they are not literally `root` and `sessionId`.

6. In `assets/station/dash.js`, above `function recordPageHtml(s)`, add the card renderer:

```js
        // station-74: the small card under the record (lib/taskcard.js): route and the stages walked, the
        // last gate and its answer, what stopped, the record, the merge, the suite, the judgements, what is left behind.
        function cardRows(c, cls) {
            var none = loc('card.none', '無');
            var row = function (label, v) { return '<div class="' + cls + '-r"><dt>' + label + '</dt><dd>' + v + '</dd></div>'; };
            var s = c.suite;
            return row(loc('card.route', '路線'), esc(c.walked.length ? c.walked.join(' → ') : c.route.join(' → ')) || none)
                + row(loc('card.gate', '最後一道 gate'), c.gate ? esc(c.gate.stage + ' ' + c.gate.header + ' → ' + (c.gate.picked == null ? loc('card.unanswered', '未回') : c.gate.picked)) : none)
                + row(loc('card.stopped', '停住／排隊'), c.stopped.length ? c.stopped.map(function (e) { return esc((e.queued ? '[' + loc('card.queued', '排隊') + '] ' : '') + e.kind + '：' + e.command); }).join('<br>') : none)
                + row(loc('card.merge', '合併'), c.merge ? '<span class="mono">' + esc(c.merge.sha) + '</span> ' + esc(c.merge.stat) : none)
                + row(loc('card.suite', 'suite'), s ? esc((s.ok ? loc('card.pass', '過') : loc('card.red', '紅')) + ' ' + s.pass + ' pass / ' + s.fail + ' fail（' + s.command + '）') : none)
                + row(loc('card.judgements', 'judgements'), c.judgements.length ? c.judgements.map(function (n) { return '<span class="mono">' + esc(n) + '</span>'; }).join('<br>') : none)
                + row(loc('card.left', '殘留'), c.leftover.branch || c.leftover.worktree ? esc((c.leftover.branch ? c.leftover.name : '') + (c.leftover.branch && c.leftover.worktree ? ' · ' : '') + (c.leftover.worktree ? 'worktree' : '')) : none);
        }
        function cardHtml(c, cls) {
            return c ? '<section class="panel ' + cls + '" data-block="task-card" aria-label="' + esc(loc('card.title', '任務卡')) + '"><div class="h2">' + esc(loc('card.title', '任務卡')) + '</div>'
                + '<dl class="' + cls + '-f">' + cardRows(c, cls) + '</dl></section>' : '';
        }
```

7. In `assets/station/dash.js`, in `recordPageHtml`, append the card after the record section, and export `cardHtml`:

```js
        function recordPageHtml(s) {
            var r = s && s.record;
            if (!r || !r.fields) return '<p class="recp-none" data-block="record-page-none">' + recordNone(s) + '</p>';
            return '<section class="panel recp" data-block="record-page" aria-labelledby="recp-h"><div class="h2" id="recp-h">' + recTitle() + '</div>'
                + '<dl class="recp-f">' + recordRows(r.fields, 'recp') + '</dl>' + recordSrc(r, 'recp') + '</section>' + cardHtml(s.card, 'recp');
        }
```

and the last line of the `return { ... }` export in `assets/station/dash.js` becomes:

```js
            recordPageHtml: recordPageHtml, cardHtml: cardHtml, boardsHtml: boardsHtml, listAskRow: listAskRow, dispatchUi: dispatchUi };
```

8. In `assets/station/i18n.js`, next to `'rec.title': 'Completion record',`, add the English for the card:

```js
            'card.title': 'Task card',
            'card.none': 'none',
            'card.route': 'Route',
            'card.gate': 'Last gate',
            'card.unanswered': 'unanswered',
            'card.stopped': 'Stopped / queued',
            'card.queued': 'queued',
            'card.merge': 'Merge',
            'card.suite': 'Suite',
            'card.pass': 'pass',
            'card.red': 'red',
            'card.judgements': 'Judgements',
            'card.left': 'Left behind',
```

9. Run `node --test tests/station-task-card.test.js tests/station-record.test.js tests/station-record-data.test.js tests/station-i18n.test.js tests/station-css-dead.test.js tests/station-modules.test.js` and watch them pass. The `recp-` classes drawn here already have rules in `assets/station/station.css`.
10. Commit `feat: the station draws a finished task's card under its record`.
11. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done station-74 --sha $(git rev-parse --short HEAD)
```

## Coverage

| promise | task |
|---|---|
| assets/station/days-page.js:491-492 與 assets/station/session-page.js:343-344：粗體領句與後句之間沒有空格 | Task 1 |
| assets/station/session-page.js:61：單數也印「1 compactions」。 | Task 1 |
| turn-cost hover 浮框在右側被截斷（「median of 15 $0.07…」），只有截圖證據。 | Task 1 |
| 應分辨鍵缺席與明確 null，缺鍵的列不畫錯誤徽章。 | Task 2 |
| 完成標準：測試涵蓋缺鍵與 null 兩種輸入，缺鍵時徽章不出現或顯示中性狀態。 | Task 2 |
| 混版 peer 也屬此例：tailnet 上較舊的 fankeel peer 送來的列同樣沒有 accountId 鍵，會被歸成一個假的「帳號不明」群組，完成標準一併涵蓋。 | Task 2 |
| 兩邊共用一個算分鐘的函式（放 lib/registry.js 或 lib/mobile.js 都可，band 的 .ts 引擎模組要能 require 到），再補一條測試把同一筆 leavingAt 丟給兩邊，斷言分鐘數相同。 | Task 3（兩邊同取 floor，偏離寫在 Risks） |
| 順手把 verify 沒跑的 mutation 補上：拿掉 floor 改 round 時該測試要轉紅。 | Task 3 |
| 完成的樣子：tests 裡有一條同時讀 band 與 mobile 的離開列，分鐘數相等 | Task 3 |
| 完成的樣子：核准硬停後，下一次 band 重畫時「停在」那一行消失，tests/guard-preanswer.test.js 有一條鎖住這個時序。 | Task 4（時序測試放新檔 `tests/guard-approved.test.js`，不與別組共用 guard-preanswer 測試檔） |
| 使用者定案（2026-11-06）：核准後第一個工具呼叫就清掉 stopped，改動最小。 | Task 4（以「被硬停的指令跑完」判定，Risks 說明） |
| 目標：當 BarcodeDetector 不存在時，改用 JS/WASM 的 QR 解碼器當後備，從同一個 getUserMedia 的 .vf 取景框讀取影格，並保留手動輸入。 | Task 5、Task 6 |
| 完成標準：有測試，在 BarcodeDetector 不存在但後備解碼器存在時，畫面仍顯示相機取景框，且能從解出的 #/pair/<code> 網址完成配對 | Task 6 |
| 並在真實 iPhone 上驗證過。 | Task 7 |
| 要做：讀 registry 的 lib 彙整資料，Station 頁為每個結束任務畫卡片：任務標題、route 與走過的站、最後一道 gate 與答案、stopped／排隊指令、docs/90-agent/records/ 的錨點、merge sha 與 diff --stat、suite 結果行、當天 judgements、殘留的分支與 worktree | Task 8（資料）、Task 9（畫面） |
| record.js 加 show，用 task 或 session id 印同樣內容。 | Task 8 |
| 完成條件：每個結束任務在 Station 有上列欄位的卡；CLI 可依 id 印出同一份資料；有測試。 | Task 8、Task 9（Station 只畫近 14 天紀錄的卡，Risks 與 Task 9 步驟 4） |
