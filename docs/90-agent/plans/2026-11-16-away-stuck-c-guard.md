---
status: design-intent
last_verified: 2026-11-16
---

# 交棒後卡住要大聲說 C 組：guard 放行清單 Implementation Plan

**Goal:** 交棒中，`preanswer.deletes` 上的路徑刪除放行、其餘照舊排隊；排隊理由的兩段文字結尾多一句 `task.js stuck` 出口。
**Architecture:** `lib/guard.js` 新增 `deleteAllows(data)`，把 `preanswer.deletes` 每條路徑轉成一個「整個片段」的 regex，`preanswerHit` 的 delete 分支把它們併進 `own.allow.delete` 交給現成的 `allowCovers`。`stopReason` 的 leavingAt 與 handoverAt 兩段結尾加上一個常數句子 `STUCK_EXIT`。不讀也不呼叫 B 組的程式碼，`preanswer.deletes` 只當資料欄位讀。
**Tech Stack:** Node >=22.13, `node:test`, `node:assert/strict`；無相依套件。
**Spec:** [2026-11-16-away-stuck-design.md](2026-11-16-away-stuck-design.md)
**Planned at:** f0d5061e9

## Global Constraints

- Node `>=22.13`（`package.json` `engines.node`）；不得新增任何相依套件（CONTRIBUTING.md Behavior 等級：no new dependency）。
- `lib/` 永不 require `scripts/` 或 `hooks/`。
- 每個 export 的名字都要有 importer（CONTRIBUTING.md:24）——本組不新增 export，`deleteAllows` 與 `STUCK_EXIT` 留在模組內，測試經由已匯出的 `preanswerHit`、`preanswerStop`、`preanswerFileStop` 驗證。
- 測試用 `node --test`（`package.json` `scripts.test`）；實作者只跑自己的測試檔：`node --test tests/guard-preanswer.test.js`。
- 每個檔案開頭 `'use strict';`，4 空白縮排。
- `stopReason` 新增的句子逐字等於 index `## 共用介面` 的「`stopReason` 的 stuck 出口」一列，含字面上的 `<plugin>`、`<this step>`、`<the command>`、`<id>`——F、H 組照這段文字比對。
- `preanswer.deletes`（B 組產出）：`string[]`，相對 repo 根、正斜線；欄位不存在等同 `[]`。本組只讀，不寫。

## Risks

- 設計寫「路徑前後必須是引號、空白或行尾」；本計畫改成整個片段錨定（一個刪除程式、旗標、那一條路徑、之後沒有別的），否則 `rm src/old.js src/other.js` 這一個片段會因為含有清單路徑而整段放行 — Task 1 — 先確認 `allowCovers`（`lib/guard.js:871-876`）是以片段為單位比對（`allows.some((re) => re.test(s))`），錨定 regex 才擋得住第二條路徑。
- `text` 在沒有 shell wrapper 時是 `maskQuoted(plain, "''")`（`lib/guard.js:887`、`:375-379`），引號內的路徑被換成 `''`，所以 `rm "src/old.js"` 對不上清單而照舊排隊 — Task 1 — 這是安全方向的漏放，不修；測試只用不加引號的寫法。
- 絕對路徑（`rm F:/repo/src/old.js`）、`git -C <dir> rm` 對不上清單而照舊排隊 — Task 1 — 同上，屬安全方向，不修。
- 清單若列了 `.fankeel/` 或 `.git/` 底下的路徑，放行會讓模型刪掉 session 紀錄（連同 preanswer 本身）或 git 內部檔 — Task 1 — `deleteAllows` 一律跳過這兩個前綴，測試釘住。
- 現有測試沒有斷言 `stopReason` 的結尾文字：`grep 'Skip this step' tests/` 只命中 `tests/fixtures/planindex/2026-11-11-plan-handover-a-core.md`，那是舊計畫的 fixture 文字、不和原始碼比對，不改 — Task 2 — 實作前再 grep 一次 `in your handoff`、`Skip this step` 於 `tests/*.test.js`，有新命中就把它併進本 task 的 Test。

## Task 1: guard 放行 `preanswer.deletes` 上的路徑

**Files:**
- Modify: `lib/guard.js` — 在 `allowCovers`（:871）之後新增 `DELETE_PROGRAM`、`LISTED_PATH`、`NEVER_LISTED`、`deleteAllows(data)`；`preanswerHit`（:883-902）裡 `stops.find` callback 的最後一行（:900 `return !allowCovers(stop, text, own.allow[s]);`）改為把 `deleteAllows(data)` 併進 delete 的 allows
- Read: `lib/registry.js` — `preanswerOf(data)`（:849-852），guard.js 已 require
- Read: `lib/preanswer-rules.js` — `compile(list)` 回 `{ allow: { delete: RegExp[] , … }, stop: … }`（:44-49）
- Test: `tests/guard-preanswer.test.js`

**Interfaces:**
- Consumes: `preanswer.deletes`（B 組，資料欄位：`data.preanswer.deletes: string[]`，不存在等同 `[]`）；同檔的 `awayInForce(data)`（:931）、`noClimb(p)`（:657）、`named(rest)`（:659）、`allowCovers(stop, text, allows)`（:871）；`handoverAt`（index 共用介面列 C 為產出者，但它是 `registry.handover` 寫入的現有欄位）——`deleteAllows` 只經由 `awayInForce(data)` 讀它，不直接讀也不寫
- Produces: none（`deleteAllows` 不匯出；行為經由 `preanswerHit` 可見）

**Dispatch:** implementer, opus

1. Write the failing test. 在 `tests/guard-preanswer.test.js` 檔尾加入：

In `tests/guard-preanswer.test.js`, at the end of the file, add:

```js
// docs/90-agent/plans/2026-11-16-away-stuck-design.md §3: after the handover the
// deletions the user approved (preanswer.deletes) run; any other one stays queued.
const HANDED = '2026-11-16T00:00:00.000Z';
function handed(deletes) {
    return { handoverAt: HANDED, preanswer: Object.assign({}, PRE.preanswer, { deletes }) };
}

test('after the handover a listed deletion runs and an unlisted one stays queued', () => {
    const { preanswerHit } = require('../lib/guard.js');
    const data = handed(['src/old.js']);
    assert.equal(preanswerHit(data, 'rm src/old.js'), null);
    assert.equal(preanswerHit(data, 'rm -f ./src/old.js'), null);
    assert.equal(preanswerHit(data, 'git rm src/old.js'), null);
    assert.equal(preanswerHit(data, 'Remove-Item -Force src/old.js'), null);
    assert.equal(preanswerHit(data, 'rm src/other.js'), 'delete');
    assert.equal(preanswerHit(data, 'rm -rf src'), 'delete');
    assert.equal(preanswerHit(data, 'rm src/*.js'), 'delete');
    assert.equal(preanswerHit(data, 'rm src/old.js.bak'), 'delete');
    assert.equal(preanswerHit(data, 'rm src/old.js src/other.js'), 'delete');
    assert.equal(preanswerHit(data, 'rm src/old.js && rm src/other.js'), 'delete');
    assert.equal(preanswerHit(data, 'rm src/old.js && git push origin main'), 'push');
});

test('a listed directory covers itself and nothing under it', () => {
    const { preanswerHit } = require('../lib/guard.js');
    const data = handed(['src']);
    assert.equal(preanswerHit(data, 'rm -rf src'), null);
    assert.equal(preanswerHit(data, 'rm src/old.js'), 'delete');
});

test('the list is read only while handed over, and a bad entry excuses nothing', () => {
    const { preanswerHit } = require('../lib/guard.js');
    const bare = { preanswer: Object.assign({}, PRE.preanswer, { deletes: ['src/old.js'] }) };
    assert.equal(preanswerHit(bare, 'rm src/old.js'), 'delete');
    assert.equal(preanswerHit({ handoverAt: HANDED, preanswer: PRE.preanswer }, 'rm src/old.js'), 'delete');
    assert.equal(preanswerHit(handed('src/old.js'), 'rm src/old.js'), 'delete');
    const bad = handed(['src/*.js', '../x.js', '/etc/x', '', 7, '.fankeel/sessions/' + MINE + '.json', '.git/index.lock']);
    assert.equal(preanswerHit(bad, 'rm src/*.js'), 'delete');
    assert.equal(preanswerHit(bad, 'rm ../x.js'), 'delete');
    assert.equal(preanswerHit(bad, 'rm /etc/x'), 'delete');
    assert.equal(preanswerHit(bad, 'rm .fankeel/sessions/' + MINE + '.json'), 'delete');
    assert.equal(preanswerHit(bad, 'rm .git/index.lock'), 'delete');
});

test('a stop rule for delete still beats the list', () => {
    const { preanswerHit } = require('../lib/guard.js');
    assert.equal(preanswerHit(handed(['src/old.js']), 'rm src/old.js', undefined, ['stop delete old\\.js']), 'delete');
});

test('preanswer.deletes sits in the session record the rules stop protects', () => {
    const { preanswerFileStop, HANDOVER_PREFIX } = require('../lib/guard.js');
    const why = preanswerFileStop(handed(['src/old.js']), path.join('.fankeel', 'sessions', MINE + '.json'));
    assert.ok(why && why.startsWith(HANDOVER_PREFIX), why);
    assert.match(why, /`rules`/);
});

test('through the hook, a listed deletion is not queued and an unlisted one is', () => {
    const root = seed(handed(['src/old.js']));
    const listed = shell(root, 'rm src/old.js').hookSpecificOutput || {};
    assert.notEqual(listed.permissionDecision, 'deny');
    const record = () => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
    assert.equal(registry.stoppedOf(record()).length, 0);
    const other = shell(root, 'rm src/other.js').hookSpecificOutput;
    assert.equal(other.permissionDecision, 'deny');
    assert.equal(registry.stoppedOf(record()).slice(-1)[0].kind, 'delete');
});
```

2. Run it and watch it fail.

```
node --test tests/guard-preanswer.test.js
```

Expected: the first, second and last new tests fail (`rm src/old.js` returns `'delete'`, the hook denies it); the other three pass already and pin what must not change.

3. Write the minimal implementation. In `lib/guard.js`, directly after `allowCovers` (ends at :876), add:

In `lib/guard.js`, after `function allowCovers`, add:

```js
// docs/90-agent/plans/2026-11-16-away-stuck-design.md §3: the deletions the user
// approved at the handover gate (preanswer.deletes, stored by registry.handover).
// Each path is one allow for a whole segment — one delete program, its flags,
// that path and nothing after it — so `src` never covers `src/old.js` (nor the
// reverse), a second path in the same rm is not carried along, and a glob or a
// recursive delete of a parent matches no entry and stays queued. Read only
// while awayInForce; .fankeel/ and .git/ are never listed, since deleting the
// session record would delete the pre-answer itself.
const DELETE_PROGRAM = String.raw`(?:git\s+rm|rm|rmdir|del|Remove-Item)`;
const LISTED_PATH = /^[A-Za-z0-9._\/-]+$/;
const NEVER_LISTED = /^\.(?:fankeel|git)(?:\/|$)/i;
function deleteAllows(data) {
    const pre = preanswerOf(data);
    if (!pre || !Array.isArray(pre.deletes) || !awayInForce(data)) return [];
    const out = [];
    for (const raw of pre.deletes) {
        if (typeof raw !== 'string') continue;
        const p = raw.trim().replace(/\\/g, '/').replace(/^(?:\.\/)+/, '');
        if (!p || !LISTED_PATH.test(p) || p.startsWith('/') || !noClimb(p) || !named(p) || NEVER_LISTED.test(p)) continue;
        const body = p.split('/').filter(Boolean)
            .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            .join(String.raw`[\\/]+`);
        out.push(new RegExp(String.raw`^\s*` + DELETE_PROGRAM + String.raw`(?:\s+-{1,2}[A-Za-z]+)*\s+(['"]?)(?:\.[\\/])?`
            + body + String.raw`[\\/]?\1\s*$`, 'i'));
    }
    return out;
}
```

Then in `lib/guard.js`, in `preanswerHit`, replace the last line of the `stops.find` callback:

In `lib/guard.js`, in `preanswerHit`, replace `return !allowCovers(stop, text, own.allow[s]);` with:

```js
        const allows = s === 'delete' ? own.allow.delete.concat(deleteAllows(data)) : own.allow[s];
        return !allowCovers(stop, text, allows);
```

4. Run it and watch it pass.

```
node --test tests/guard-preanswer.test.js
```

Expected: every test in the file passes, the nine that were there before included.

5. Commit: `lib/guard.js`, `tests/guard-preanswer.test.js` — `feat: guard runs the deletions approved at the handover`.

## Task 2: 排隊理由結尾的 stuck 出口

**Files:**
- Modify: `lib/guard.js` — 在 `stopReason`（:910）之前新增常數 `STUCK_EXIT`，leavingAt 與 handoverAt 兩段結尾接上它
- Test: `tests/guard-preanswer.test.js`

**Interfaces:**
- Consumes: none
- Produces: `stopReason` 的 stuck 出口——`lib/guard.js` `stopReason(data, hit)` 在 `leavingAt` 與 `handoverAt` 兩段的結尾多一句（前面一個空白）：`If every remaining step needs this one, run \`node <plugin>/scripts/task.js stuck "<this step>" --run "<the command>" --session <id>\` and end the turn.`；`STOP_PREFIX` 那段（人在時的 ask）不變。F、H 組讀它。

**Dispatch:** implementer, opus

1. Write the failing test. In `tests/guard-preanswer.test.js`, at the end of the file, add:

In `tests/guard-preanswer.test.js`, after the tests Task 1 added, add:

```js
// docs/90-agent/plans/2026-11-16-away-stuck-index.md 共用介面, `stopReason` 的 stuck 出口:
// the queued reasons end with the one way out; the ask a present user sees does not.
const STUCK_SENTENCE = 'If every remaining step needs this one, run `node <plugin>/scripts/task.js stuck "<this step>" '
    + '--run "<the command>" --session <id>` and end the turn.';

test('the away and handover reasons end with the stuck exit, and the ask does not', () => {
    const { QUEUE_PREFIX, HANDOVER_PREFIX, STOP_PREFIX, preanswerFileStop } = require('../lib/guard.js');
    const away = preanswerStop({ preanswer: PRE.preanswer, leavingAt: 1 }, 'git push origin main');
    assert.ok(away.startsWith(QUEUE_PREFIX), away);
    assert.ok(away.endsWith('in your handoff. ' + STUCK_SENTENCE), away);
    const after = preanswerStop({ preanswer: PRE.preanswer, handoverAt: '2026-11-16T00:00:00.000Z' }, 'git push origin main');
    assert.ok(after.startsWith(HANDOVER_PREFIX), after);
    assert.ok(after.endsWith('in your handoff. ' + STUCK_SENTENCE), after);
    const file = preanswerFileStop({ preanswer: PRE.preanswer, handoverAt: '2026-11-16T00:00:00.000Z' }, '.fankeel/profile.json');
    assert.ok(file.endsWith(STUCK_SENTENCE), file);
    const ask = preanswerStop(PRE, 'git push origin main');
    assert.ok(ask.startsWith(STOP_PREFIX), ask);
    assert.ok(!ask.includes('task.js stuck'), ask);
});

test('the hook\'s queued deny carries the stuck exit', () => {
    const root = seed({ handoverAt: '2026-11-16T00:00:00.000Z', preanswer: PRE.preanswer });
    const out = shell(root, 'git push origin main').hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.includes(STUCK_SENTENCE), out.permissionDecisionReason);
});
```

2. Run it and watch it fail.

```
node --test tests/guard-preanswer.test.js
```

Expected: both new tests fail on `endsWith` / `includes(STUCK_SENTENCE)`.

3. Write the minimal implementation. In `lib/guard.js`, replace `stopReason` (:909-923) whole with:

In `lib/guard.js`, replace the comment line above `function stopReason` and the function itself with:

```js
// docs/90-agent/plans/2026-11-16-away-stuck-design.md §5: when nothing left can
// run without the refused step, the model records it (`task.js stuck`) and ends
// the turn rather than stopping silently. These words are the interface the
// index 2026-11-16-away-stuck-index.md fixes; hooks/stop.js and the docs quote them.
const STUCK_EXIT = 'If every remaining step needs this one, run `node <plugin>/scripts/task.js stuck "<this step>" '
    + '--run "<the command>" --session <id>` and end the turn.';

// The words a hard stop of kind `hit` answers with: queued while the user is away or after the handover, an ask otherwise.
function stopReason(data, hit) {
    if (Number.isFinite(data && data.leavingAt)) {
        return QUEUE_PREFIX + ' — `' + hit + '` (' + HARD_STOPS[hit].says + ') did not run; it is on the list the user '
            + 'is shown when they are back. Skip this step, carry on with the work that does not need it, and name it '
            + 'under 還剩什麼 in your handoff. ' + STUCK_EXIT;
    }
    if (data && typeof data.handoverAt === 'string' && data.handoverAt) {
        return HANDOVER_PREFIX + ' — `' + hit + '` (' + HARD_STOPS[hit].says + ') did not run; it is on the 收工清單 '
            + 'written before land\'s gate. Skip this step, carry on with the work that does not need it, and name it '
            + 'under 還剩什麼 in your handoff. ' + STUCK_EXIT;
    }
    return STOP_PREFIX + ' (task.js preanswer), so `' + hit + '` waits for a person — '
        + HARD_STOPS[hit].says + '. Approve it if you are here; if not, it waits until you are.';
}
```

4. Run it and watch it pass, then check no other test pins the old ending:

```
node --test tests/guard-preanswer.test.js
```

```
git grep -n -e "in your handoff" -e "Skip this step" -- "tests/*.test.js"
```

Expected: every test in the file passes; the grep prints nothing (at f0d5061e9 the only hit is the fixture `tests/fixtures/planindex/2026-11-11-plan-handover-a-core.md`, which is not compared with source). A hit in a `*.test.js` that asserts the full reason goes into this task: update its expected text to end with `' ' + STUCK_SENTENCE` and run that file too.

5. Commit: `lib/guard.js`, `tests/guard-preanswer.test.js` — `feat: queued stops name the task.js stuck way out`.

## Coverage

| promise | task |
|---|---|
| `preanswerHit`（`lib/guard.js:883`）的 `delete` 分支：把 `preanswer.deletes` 每條路徑轉成一個 regex | Task 1 |
| `preanswer.deletes` 本身屬於 `rules` 硬停的保護範圍（改 session 紀錄，`lib/guard.js:891-895`），交棒後模型改不了。 | Task 1（測試釘住 `preanswerFileStop`，另外 `deleteAllows` 不收 `.fankeel/`、`.git/`） |
| `lib/guard.js` `stopReason`（`:910-921`）交棒與離開兩段文字加一句：剩下的工作都需要這一步時 | Task 2 |
| `tests/guard-preanswer.test.js`：交棒中、`preanswer.deletes: ['src/old.js']`，`rm src/old.js` 放行；`rm src/other.js`、`rm -rf src`、`rm src/*.js` 照舊排隊。 | Task 1 |
