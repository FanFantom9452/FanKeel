---
status: design-intent
last_verified: 2026-11-16
---

# 回來先看到 Implementation Plan

**Goal:** 使用者回來開口的那一刻，注入的第一行說出交棒中卡在哪、要他打哪一行，而 Pane 與手機在只有 `handoverAt` 時也顯示「離開中」，並多一行未看過的卡住。
**Architecture:** `hooks/inject.js` 在真的開口的 prompt（不是 `<task-notification>`、不是 `（手機）`）寫 `data.spokeAt`，有未看過的 stuck 時把 `fankeel: 你不在時卡在：<why>；要你跑：<run>` 放在注入最前面，輸出後呼叫 `registry.markStuckSeen`。Pane 的 mod 不能 require `lib/`，所以 `hooks/pane-status.ts` 自己照 `registry.unseenStuck` 的讀法寫一份 `unseenStuck` 與 `awaySince`，`hooks/pane.ts` 的 `paneRecord` 改用 `awaySince`。手機端由 `lib/station.js` 新的 `awayFieldsOf(data)` 把 `handoverAt` 轉成毫秒、把未看過的 stuck 放上 row，`lib/mobile.js` `awayOf` 讀它，`assets/station/mobile.js` 在現有 away 區塊多一個 `sm-away` 段落。
**Tech Stack:** Node >=22.13，無依賴；`node --test`；Pane 的 `.ts` 由測試以 `import()` 直接載入。
**Spec:** [2026-11-16-away-stuck-design.md](2026-11-16-away-stuck-design.md)
**Planned at:** f0d5061e9

## Global Constraints

- Node `>=22.13`（`package.json` `engines.node`），`private: true`、沒有 `dependencies`：不得新增任何依賴。
- 測試用 `node --test`（`package.json` `scripts.test`：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`）。dispatch 出去的 implementer 只跑自己的測試檔。
- `lib/` 從不 require `scripts/` 或 `hooks/`，只有反方向（CONTRIBUTING.md「Core logic」列）。本組 `lib/station.js`、`lib/mobile.js` 只 require `lib/registry.js`。
- 每個 hook 在每條路徑都 exit 0，包含自己的錯誤（CONTRIBUTING.md「Hooks」列）：`hooks/inject.js` 新加的讀寫全部包在 `try { } catch (e) { /* housekeeping */ }` 裡，失敗只少那一行，注入照出。
- 不得手改 `station.js serve` 寫出的檔（`lib/station.js` 的 `EMITTED` 清單，CONTRIBUTING.md「Generated station output」列）；本組只改 `gather()` 產生的 row，不碰任何 emitted 檔。
- 每個匯出的名字都要有 importer（CONTRIBUTING.md「Tests」列）：新匯出的 `awayFieldsOf`、`awaySince`、`unseenStuck` 由本組測試 import。新測試檔要先 `git add` 才看得到（`tests/source.test.js`）。
- `.js` 檔 `'use strict'`、4 格縮排；`hooks/*.ts` 沿用現有寫法：2 格縮排、不加分號。
- 不新增畫面或版面：Pane 在現有 `away` 區塊多一列；手機在現有 away 區塊多一個 `<p class="sm-away">`，沿用 `sm-away` 樣式，不改 `assets/station/mobile.css`。
- 不得改動既有測試斷言的形狀：`tests/mobile-model.test.js:52` 對 `away` 做 `deepEqual`（`{ since, minutes, preanswered, stopped }`），`tests/pane-state.test.js:99,109` 對 `paneRecord().away` 做 `deepEqual`（`{ since, passed, stopped }`）。所以手機的 `stuck` 只在有未看過的 stuck 時才加上，`paneRecord().away` 不加欄位。
- 讀進的介面只有 index `## 共用介面` 的 `registry.unseenStuck(data) → Array<{ at, why, run, by }>`（沒有 `seen` 欄位的項目，原順序）與 `registry.markStuckSeen(projectRoot, sessionId) → number`，B 組產出；本組產出 `data.spokeAt`（`Date.now()` 毫秒數字）。

## Risks

- `registry.unseenStuck` / `registry.markStuckSeen` 由 B 組寫進 `lib/registry.js`，本組在 B 完成後才開工 — Task 1、Task 3 — 先 `grep -n "unseenStuck\|markStuckSeen" lib/registry.js` 確認兩個名字都在 `module.exports`，不在就停下回報，不自己補。
- Pane 的新一列文字沒有 `hooks/pane-lang.ts` 的鍵可用（那個檔不屬於本組）；本計畫在 `hooks/pane-status.ts` 用本地 `STUCK_WORDS` 兩語常數 — Task 2 — 先確認 `tests/pane-lang.test.js` 沒有掃描 `pane-status.ts` 裡的字面中文（現讀只比 `STRINGS` 的鍵），若有就停下回報。
- `handoverAt` 在紀錄裡是 ISO 字串（`lib/registry.js:922`），`leavingAt` 是數字 — Task 2、Task 3 — 兩處都先 `Date.parse`，`NaN` 視同沒有。
- `tests/pane-state.test.js:103-107` 期望沒有 `leavingAt` 的紀錄 `away` 為 `null`；它的 `AWAY` 沒有 `handoverAt`，改用 `awaySince` 後仍為 `null` — Task 2 — 跑一次 `node --test tests/pane-state.test.js` 確認沒變紅。
- `esc()` 在 `assets/station/mobile.js` 可能轉義斜線 — Task 3 — 測試字串不含 `/`，避免斷言撞上轉義。

## Task 1: inject 寫 spokeAt、第一行說卡在哪

**Files:**
- Modify: `hooks/inject.js` — `notice` 之後判斷 `spoke`、組 `stuckLine`；`additionalContext` 以 `stuckLine` 開頭；輸出後寫 `spokeAt` 並 `markStuckSeen`
- Read: `lib/registry.js` — `update(projectRoot, sessionId, change)`（`:468`）、B 組的 `unseenStuck`、`markStuckSeen`
- Read: `tests/inject.test.js` — `seed`、`run`、`context` 三個 helper 的寫法（`:29-70`），照抄
- Read: `tests/tmp.js` — 暫存目錄 helper
- Test: `tests/inject-stuck.test.js`

**Interfaces:**
- Consumes: `registry.unseenStuck(data) → Array<{ at, why, run, by }>`；`registry.markStuckSeen(projectRoot, sessionId) → number`（B 組，index `## 共用介面`）
- Produces: session 紀錄的 `data.spokeAt: number`（`Date.now()` 毫秒），只在 prompt 去空白後非空、不以 `<task-notification>` 開頭（允許前導空白）、不以 `（手機）` 開頭時寫入；F 組 `lib/stop.js` 讀它

**Dispatch:** implementer, opus

1. Write the failing test. 新檔 `tests/inject-stuck.test.js`：

In `tests/inject-stuck.test.js`, the whole file:

```js
'use strict';
// away-stuck design §7: the user speaking again is a typed prompt — not a
// background task's notification, not the phone's own message. It stamps
// spokeAt, and what got stuck while they were away is the first line they read.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

process.env.FANKEEL_GIT_TIMEOUT = '30000';

const HOOK = path.join(__dirname, '..', 'hooks', 'inject.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, over) {
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    const data = Object.assign({
        task: '交棒後卡住', scope: ['a.js'], stage: 'build', active: true,
        route: ['plan', 'build', 'land'], started: ago(2 * 3600e3), updated: ago(3600e3),
        handoverAt: ago(1800e3),
    }, over);
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(data, null, 2) + '\n');
}

function run(root, prompt) {
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: root, prompt }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    return out ? JSON.parse(out).hookSpecificOutput.additionalContext : '';
}

const entry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
const STUCK = (over) => Object.assign({ at: ago(600e3), why: '刪檔不在核准清單', run: 'git clean -fd', by: 'model' }, over);

test('a typed prompt stamps spokeAt, opens on the stuck line and marks it seen', () => {
    const root = tmp('fankeel-stuck-');
    seed(root, { stuck: [STUCK()] });
    const before = Date.now();
    const text = run(root, '我回來了');
    assert.equal(text.split('\n')[0], 'fankeel: 你不在時卡在：刪檔不在核准清單；要你跑：git clean -fd');
    const e = entry(root);
    assert.equal(typeof e.spokeAt, 'number');
    assert.ok(e.spokeAt >= before, 'spokeAt is this prompt');
    assert.equal(typeof e.stuck[0].seen, 'string');
});

test('a stuck with no command says — for it', () => {
    const root = tmp('fankeel-stuck-');
    seed(root, { stuck: [STUCK({ why: '交棒中推了 3 次沒有進展', run: null, by: 'stop' })] });
    assert.equal(run(root, '繼續').split('\n')[0], 'fankeel: 你不在時卡在：交棒中推了 3 次沒有進展；要你跑：—');
});

test('two unseen stucks are two lines, oldest first; a seen one is not repeated', () => {
    const root = tmp('fankeel-stuck-');
    seed(root, { stuck: [STUCK({ why: '舊的', seen: ago(60e3) }), STUCK({ why: '第一筆' }), STUCK({ why: '第二筆', run: 'node scripts/x.js' })] });
    const lines = run(root, 'hi').split('\n');
    assert.match(lines[0], /^fankeel: 你不在時卡在：第一筆；/);
    assert.match(lines[1], /^fankeel: 你不在時卡在：第二筆；/);
    assert.ok(!lines.some((l) => l.includes('舊的')));
    assert.doesNotMatch(run(root, 'again'), /你不在時卡在/, 'marked seen on the first prompt');
});

test('a task notification stamps nothing, says nothing and marks nothing', () => {
    const root = tmp('fankeel-stuck-');
    seed(root, { stuck: [STUCK()] });
    const text = run(root, '<task-notification>\n<task-id>b1</task-id>\n</task-notification>');
    assert.doesNotMatch(text, /你不在時卡在/);
    const e = entry(root);
    assert.equal(e.spokeAt, undefined);
    assert.equal(e.stuck[0].seen, undefined);
});

test('the phone\'s own message stamps nothing and marks nothing', () => {
    const root = tmp('fankeel-stuck-');
    seed(root, { stuck: [STUCK()] });
    assert.doesNotMatch(run(root, '（手機）先這樣'), /你不在時卡在/);
    const e = entry(root);
    assert.equal(e.spokeAt, undefined);
    assert.equal(e.stuck[0].seen, undefined);
});

test('with nothing stuck a typed prompt still stamps spokeAt and adds no line', () => {
    const root = tmp('fankeel-stuck-');
    seed(root);
    assert.doesNotMatch(run(root, 'hi'), /你不在時卡在/);
    assert.equal(typeof entry(root).spokeAt, 'number');
});
```

2. Run it and watch it fail:

```
node --test tests/inject-stuck.test.js
```

預期：第一、二、三、六個測試失敗（沒有 `spokeAt`、沒有那一行）；四、五個通過。

3. Write the minimal implementation. 在 `hooks/inject.js`，`const notice = ...`（`:277`）那一行之後、`const back = ...` 之前，加：

In `hooks/inject.js`, after the `notice` line:

```js
    // away-stuck design §7: the user speaking again. A typed prompt — not a
    // background task's notification, not the phone's own message (the same
    // reading as the phone block above) — stamps spokeAt below, and what got
    // stuck while they were away is the first thing the block says, one line
    // each, oldest first. A failed read costs the lines, never the injection.
    const said = String(payload.prompt || '');
    const spoke = Boolean(said.trim()) && !notice && !said.startsWith('（手機）');
    let stuckLines = '';
    if (spoke) {
        try {
            stuckLines = registry.unseenStuck(mine)
                .map((s) => 'fankeel: 你不在時卡在：' + s.why + '；要你跑：' + (s.run || '—') + '\n')
                .join('');
        } catch (e) { /* housekeeping */ }
    }
```

4. 在 `hooks/inject.js` 的輸出（`:355-360`），`additionalContext` 改成以 `stuckLines` 開頭：

In `hooks/inject.js`, the `process.stdout.write` call:

```js
    process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
            hookEventName: 'UserPromptSubmit',
            additionalContext: stuckLines + block + (back ? '\n' + BACK : '') + (!notice && registry.gateLeftOpen(mine) ? '\n' + registry.GATE_REOPENED : '') + queued + tune + waiting,
        },
    }));
```

5. 在 `hooks/inject.js`，`registry.touch(...)` 那個 `try` 區塊（`:384-388`）之後，加一個自己的 `try`，讓 touch 失敗也不吃掉 `spokeAt`：

In `hooks/inject.js`, after the `registry.touch` try block:

```js
    // Output first: spokeAt and the seen marks are side effects of a prompt
    // already answered. lib/stop.js reads spokeAt against handoverAt and
    // leavingAt to tell a user who came back from one still away.
    if (spoke) {
        try {
            registry.update(root, sessionId, (d) => { d.spokeAt = Date.now(); });
            if (stuckLines) registry.markStuckSeen(root, sessionId);
        } catch (e) { /* housekeeping */ }
    }
```

6. Run it and watch it pass:

```
node --test tests/inject-stuck.test.js
```

7. Commit: `git add tests/inject-stuck.test.js hooks/inject.js`，訊息 `feat: inject stamps spokeAt and opens on the away stuck line`。

## Task 2: Pane 在交棒時也顯示離開中，並列出卡住

**Files:**
- Modify: `hooks/pane-status.ts` — 新增匯出 `awaySince`、`unseenStuck` 與本地 `STUCK_WORDS`；`awayBlock`（`:495-509`）改用 `awaySince`，有未看過的 stuck 時多一列
- Modify: `hooks/pane.ts:1-235` — `paneRecord`（`:219-234`）的 `since` 改用 `awaySince`；`:3` 的 import 加 `awaySince`
- Read: `hooks/pane-band.ts` — `lastStopped`、`FLAG` 的寫法
- Read: `hooks/pane-lang.ts` — `say`、`Lang`；`both` 時非 tab/fold/todo 的字回中文（`:206-209`）
- Read: `tests/pane-state.test.js` — `globalThis.h` 與 `INPUT` 的寫法（`:13-15,85`）
- Test: `tests/pane-stopped.test.js`

**Interfaces:**
- Consumes: 紀錄的 `stuck` 陣列，形狀照 index `registry.addStuck`：`{ at, why, run: string|null, by, seen? }`；`handoverAt` 為 ISO 字串、`leavingAt` 為毫秒數字
- Produces: `hooks/pane-status.ts` 匯出 `awaySince(entry: Entry): number | undefined`（`leavingAt` 有限數字優先，否則 `Date.parse(handoverAt)`，都沒有回 `undefined`）與 `unseenStuck(entry: Entry): { why: string; run: string | null }[]`（`stuck` 中沒有 `seen` 欄位、`why` 是字串的項目，原順序）

**Dispatch:** implementer, opus

1. Write the failing test. 在 `tests/pane-stopped.test.js` 檔尾加：

In `tests/pane-stopped.test.js`, append:

```js
// away-stuck design §7: a handover alone is away too, and an unseen stuck is
// one more row of the away block — the newest, with +N for the rest.
const HANDED = new Date(NOW - 30 * 60000).toISOString();
const STUCKS = [
    { at: HANDED, why: '舊的', run: null, by: 'model', seen: HANDED },
    { at: HANDED, why: '刪檔不在清單', run: 'git clean -fd', by: 'model' },
    { at: HANDED, why: '交棒中推了 3 次沒有進展', run: null, by: 'stop' },
];

test('awaySince: leavingAt first, then handoverAt, else nothing', async () => {
    const { awaySince } = await import('../hooks/pane-status.ts');
    assert.equal(awaySince({ leavingAt: NOW - 1000, handoverAt: HANDED }), NOW - 1000);
    assert.equal(awaySince({ handoverAt: HANDED }), NOW - 30 * 60000);
    assert.equal(awaySince({ handoverAt: 'not a date' }), undefined);
    assert.equal(awaySince({}), undefined);
});

test('unseenStuck: only the ones without seen, in order', async () => {
    const { unseenStuck } = await import('../hooks/pane-status.ts');
    assert.deepEqual(unseenStuck({ stuck: STUCKS }), [{ why: '刪檔不在清單', run: 'git clean -fd' }, { why: '交棒中推了 3 次沒有進展', run: null }]);
    assert.deepEqual(unseenStuck({}), []);
    assert.deepEqual(unseenStuck({ stuck: 'x' }), []);
});

test('a handover alone draws the away block, and the newest unseen stuck its own row', async () => {
    const { awayBlock } = await import('../hooks/pane-status.ts');
    const entry = { handoverAt: HANDED, preanswered: {}, stuck: STUCKS };
    const zh = awayBlock(entry, 80, NOW, 'zh').map((r) => JSON.stringify(r)).join('\n');
    assert.match(zh, /離開中 30 分/);
    assert.match(zh, /卡住：交棒中推了 3 次沒有進展 · — \+1/);
    const en = awayBlock(entry, 80, NOW, 'en').map((r) => JSON.stringify(r)).join('\n');
    assert.match(en, /stuck: 交棒中推了 3 次沒有進展 · — \+1/);
    const one = awayBlock({ handoverAt: HANDED, preanswered: {}, stuck: STUCKS.slice(0, 2) }, 80, NOW, 'zh').map((r) => JSON.stringify(r)).join('\n');
    assert.match(one, /卡住：刪檔不在清單 · git clean -fd"/);
});

test('every stuck seen, or none at all: no stuck row', async () => {
    const { awayBlock } = await import('../hooks/pane-status.ts');
    const seen = awayBlock({ handoverAt: HANDED, preanswered: {}, stuck: STUCKS.slice(0, 1) }, 80, NOW, 'zh');
    assert.ok(seen.length >= 2, 'the away block is drawn');
    assert.ok(!seen.some((r) => JSON.stringify(r).includes('卡住')));
    assert.deepEqual(awayBlock({ preanswered: {}, stuck: STUCKS }, 80, NOW, 'zh'), [], 'not away: no block at all');
});

test('paneRecord: a handover alone is an away record dated from handoverAt', async () => {
    globalThis.h = globalThis.h || ((tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() }));
    const { paneRecord } = await import('../hooks/pane.ts');
    const entry = { task: 'pane task', stage: 'build', active: true, route: ['plan', 'build', 'land'], started: HANDED, claims: [],
        handoverAt: HANDED, preanswered: {}, stuck: STUCKS };
    const rec = paneRecord({ id: 'abcdef12-0000-4000-8000-000000000001', entry, others: [], plan: null, cols: 30, room: 3, now: NOW, folded: {} }, NOW);
    assert.deepEqual(rec.away, { since: NOW - 30 * 60000, passed: [], stopped: [] });
    assert.ok(rec.rows.some((r) => r.block === 'away' && r.text.includes('卡住：')), 'the stuck row is in the record');
});
```

2. Run it and watch it fail:

```
node --test tests/pane-stopped.test.js
```

預期：新加的五個測試失敗（`awaySince`、`unseenStuck` 不存在，`handoverAt` 不畫 away）；原有兩個通過。

3. Write the minimal implementation. 在 `hooks/pane-status.ts`，`awayBlock` 的註解（`:492`）之前加：

In `hooks/pane-status.ts`, above the `awayBlock` comment:

```ts
// away-stuck design §7: away is leavingAt (the user said 要離開, a number) or
// handoverAt (option one of the handover gate, an ISO string), leavingAt first.
export function awaySince(entry: Entry): number | undefined {
  const left = entry.leavingAt
  if (typeof left === 'number' && Number.isFinite(left)) return left
  const handed = typeof entry.handoverAt === 'string' ? Date.parse(entry.handoverAt) : NaN
  return Number.isFinite(handed) ? handed : undefined
}

// lib/registry.js unseenStuck's reading, written here because the mod cannot
// require lib/: the stuck entries with no `seen`, in the order they were added.
export function unseenStuck(entry: Entry): { why: string; run: string | null }[] {
  const raw: unknown[] = Array.isArray(entry.stuck) ? entry.stuck : []
  return raw
    .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object' && !('seen' in (s as object)) && typeof (s as Record<string, unknown>).why === 'string')
    .map((s) => ({ why: String(s.why), run: typeof s.run === 'string' && s.run ? s.run : null }))
}

// The stuck row's words. hooks/pane-lang.ts is not this change's to edit, so
// the two languages sit here; `both` draws the Chinese, as pane-lang does for
// every word that is not a tab, fold or TODO state.
const STUCK_WORDS = { zh: '卡住：{w} · {r}', en: 'stuck: {w} · {r}' }
const stuckWords = (lang: Lang | undefined, w: string, r: string): string =>
  (lang === 'en' ? STUCK_WORDS.en : STUCK_WORDS.zh).replace('{w}', () => w).replace('{r}', () => r)
```

4. 在 `hooks/pane-status.ts`，`awayBlock` 整個函式（`:495-509`）換成：

In `hooks/pane-status.ts`, replace `awayBlock`:

```ts
export function awayBlock(entry: Entry, inner: number, now: number, lang?: Lang): Row[] {
  const since = awaySince(entry)
  if (since === undefined) return []
  const marks = Object.keys(record(entry.preanswered))
  const stopped = lastStopped(entry.stopped)
  const rows: Row[] = [row('away', title('away', say(lang, 'status.away', { n: mins(now - since) })))]
  // A row cut to `inner` keeps its whole text in `title`.
  const cutRow = (whole: string, rest: Partial<Seg> = {}): Seg => {
    const text = cut(whole, inner)
    return { text, ...rest, ...(text === whole ? {} : { title: whole }) }
  }
  rows.push(row('away', cutRow(`· ${say(lang, 'status.passed', { s: marks.length ? marks.join(' ') : '—' })}`, { color: GUARD })))
  if (stopped && typeof stopped.kind === 'string') rows.push(row('away', cutRow(`· ${say(lang, 'status.stopped', { k: stopped.kind, c: String(stopped.command ?? '') + (stopped.more > 0 ? ` +${stopped.more}` : '') })}`, { color: GUARD, bold: true })))
  // away-stuck design §7: the newest stuck the user has not seen, +N for the rest.
  const stuck = unseenStuck(entry)
  const last = stuck[stuck.length - 1]
  if (last) rows.push(row('away', cutRow(`· ${stuckWords(lang, last.why, last.run ?? '—')}${stuck.length > 1 ? ` +${stuck.length - 1}` : ''}`, { color: FLAG, bold: true })))
  return rows
}
```

5. 在 `hooks/pane.ts`，`:3` 的 import 改成：

In `hooks/pane.ts`, line 3:

```ts
import { statusRows, ledgerDoneIds, planTasks, TABS, awaySince } from './pane-status.ts'
```

6. 在 `hooks/pane.ts` `paneRecord`（`:222`），`since` 那一行換成（其餘不動，`away` 的形狀不加欄位，見 `tests/pane-state.test.js` 第 99、109 行）：

In `hooks/pane.ts`, inside `paneRecord`:

```ts
  // away-stuck design §7: a handover alone is away too (hooks/pane-status.ts awaySince).
  const since = entry ? awaySince(entry) : undefined
```

7. Run it and watch it pass, and the two neighbours that read the same functions stay green:

```
node --test tests/pane-stopped.test.js tests/pane-state.test.js tests/away-minutes.test.js
```

8. Commit: `git add tests/pane-stopped.test.js hooks/pane-status.ts hooks/pane.ts`，訊息 `feat: pane draws away on handoverAt and the unseen stuck row`。

## Task 3: 手機在交棒時也顯示離開中，並多一行卡住

**Files:**
- Modify: `lib/station.js:463-760` — `recordOf`（`:465-469`）之後新增 `awayFieldsOf(data)`；`gather()` row 的 `leavingAt`、`preanswered`、`stopped` 三欄（`:724-727`）換成 `...awayFieldsOf(data)`；`module.exports`（`:1513`）加 `awayFieldsOf`
- Modify: `lib/mobile.js` — `awayOf`（`:71-81`）讀 `leavingAt` 或 `handoverAt`，有未看過的 stuck 時加 `stuck`
- Modify: `assets/station/mobile.js:30-690` — 兩種語言各加 `'sc.stuck'`（`:33`、`:121`）；`card()` 的 away 區塊（`:675-678`）多一個 `<p class="sm-away">`
- Read: `lib/registry.js` — `stoppedOf`、`stoppedLine`、B 組的 `unseenStuck`
- Read: `tests/mobile-model.test.js` — `row`、`model` helper（`:12-17`）與 `:52` 的 `away` deepEqual（不得變紅）
- Test: `tests/mobile-away.test.js`

**Interfaces:**
- Consumes: `registry.unseenStuck(data) → Array<{ at, why, run, by }>`（B 組，index `## 共用介面`）
- Produces: `lib/station.js` 匯出 `awayFieldsOf(data) → { leavingAt: number|null, handoverAt: number|null, preanswered: string[], stopped: { kind, command }|null, stuck: Array<{ why: string, run: string|null }> }`；`lib/mobile.js` 的 task row `away` 在有未看過的 stuck 時多 `stuck: { why: string, run: string|null, more: number }`，沒有時不帶這個鍵

**Dispatch:** implementer, opus

1. Write the failing test. 在 `tests/mobile-away.test.js`：第 34 行的鍵清單加 `'sc.stuck'`，檔尾加三個測試。

In `tests/mobile-away.test.js`, line 34 becomes:

```js
    for (const key of ['st.away', 'sc.away', 'sc.stop', 'sc.stuck']) assert.equal((src.match(new RegExp("'" + key.replace('.', '\\.') + "':", 'g')) || []).length, 2, key);
```

In `tests/mobile-away.test.js`, append:

```js
// away-stuck design §7: a handover alone is away on the phone too, and an
// unseen stuck is one more sm-away line in the same block.
const station = require('../lib/station.js');
const mobile = require('../lib/mobile.js');
const HANDED = new Date(NOW - 40 * 60e3).toISOString();

test('awayFieldsOf: handoverAt as milliseconds, only the unseen stucks', () => {
    const got = station.awayFieldsOf({
        handoverAt: HANDED, preanswered: { 'plan→build': { label: 'Go' } },
        stuck: [{ at: HANDED, why: '舊的', run: null, by: 'model', seen: HANDED }, { at: HANDED, why: '刪檔不在清單', run: 'git clean -fd', by: 'model' }],
    });
    assert.deepEqual(got, { leavingAt: null, handoverAt: NOW - 40 * 60e3, preanswered: ['plan→build'], stopped: null, stuck: [{ why: '刪檔不在清單', run: 'git clean -fd' }] });
    assert.deepEqual(station.awayFieldsOf({}), { leavingAt: null, handoverAt: null, preanswered: [], stopped: null, stuck: [] });
});

test('a row with only handoverAt carries away, with the newest stuck and +N', () => {
    const s = {
        sessionId: 'h1', task: 't', stage: 'build', route: ['build'], state: 'live', updated: NOW - 60e3, stages: [], pending: null,
        leavingAt: null, handoverAt: NOW - 40 * 60e3, preanswered: [], stopped: null,
        stuck: [{ why: '刪檔不在清單', run: 'git clean -fd' }, { why: '推了 3 次沒有進展', run: null }],
    };
    const m = mobile.mobileModel({ registries: [{ root: '/w', profiles: {}, sessions: [s] }] }, NOW, 'h', new Set());
    assert.deepEqual(m.tasks[0].away, { since: NOW - 40 * 60e3, minutes: 40, preanswered: [], stopped: null, stuck: { why: '推了 3 次沒有進展', run: null, more: 1 } });
    const none = Object.assign({}, s, { stuck: [] });
    const m2 = mobile.mobileModel({ registries: [{ root: '/w', profiles: {}, sessions: [none] }] }, NOW, 'h', new Set());
    assert.equal('stuck' in m2.tasks[0].away, false, 'no unseen stuck: no key');
    const here = Object.assign({}, s, { handoverAt: null });
    assert.equal(mobile.mobileModel({ registries: [{ root: '/w', profiles: {}, sessions: [here] }] }, NOW, 'h', new Set()).tasks[0].away, null);
});

test('expanded, the away block has a second sm-away line saying the stuck', () => {
    const away = { since: NOW - 40 * 60e3, minutes: 40, preanswered: [], stopped: null, stuck: { why: '刪檔不在清單', run: 'git clean -fd', more: 1 } };
    const html = P.screen(home([task({ away })]), P.parseRoute('#/'), NOW, Object.assign({}, APP, { open: { 'sc:aaaaaaaa-1': true } }));
    assert.equal((html.match(/class="sm-away"/g) || []).length, 2);
    assert.match(html, /卡住：刪檔不在清單 · git clean -fd \+1/);
    const bare = P.screen(home([task({ away: Object.assign({}, away, { stuck: { why: '推了 3 次', run: null, more: 0 } }) })]), P.parseRoute('#/'), NOW, Object.assign({}, APP, { open: { 'sc:aaaaaaaa-1': true } }));
    assert.match(bare, /卡住：推了 3 次 · —</);
    const plain = P.screen(home([task()]), P.parseRoute('#/'), NOW, Object.assign({}, APP, { open: { 'sc:aaaaaaaa-1': true } }));
    assert.equal((plain.match(/class="sm-away"/g) || []).length, 1, 'no stuck: the one line as before');
});
```

2. Run it and watch it fail:

```
node --test tests/mobile-away.test.js
```

預期：鍵清單那個測試因 `sc.stuck` 為 0 次失敗；新加的三個失敗（`awayFieldsOf` 不存在、`handoverAt` 不算 away、沒有第二行）。

3. Write the minimal implementation. 在 `lib/station.js`，`recordOf`（`:465-469`）之後加：

In `lib/station.js`, after `recordOf`:

```js
// docs/03-decisions/2026-11-05-away-entrance.md and away-stuck design §7: the
// away marks the phone's row draws. handoverAt is an ISO string in the record
// and milliseconds here, so lib/mobile.js compares it as it does leavingAt;
// stuck is the unseen ones only (registry.unseenStuck), the newest last.
function awayFieldsOf(data) {
    const handed = typeof data.handoverAt === 'string' ? Date.parse(data.handoverAt) : NaN;
    const list = registry.stoppedOf(data);
    const last = list[list.length - 1];
    return {
        leavingAt: Number.isFinite(data.leavingAt) ? data.leavingAt : null,
        handoverAt: Number.isFinite(handed) ? handed : null,
        preanswered: data.preanswered && typeof data.preanswered === 'object' ? Object.keys(data.preanswered) : [],
        stopped: last ? { kind: last.kind, command: registry.stoppedLine(last.command, list.length) } : null,
        stuck: registry.unseenStuck(data).map((s) => ({ why: s.why, run: s.run || null })),
    };
}
```

4. 在 `lib/station.js` `gather()` 的 row（`:724-727`），把註解與 `leavingAt`、`preanswered`、`stopped` 三行換成：

In `lib/station.js`, inside the `gather()` row literal:

```js
                // docs/03-decisions/2026-11-05-away-entrance.md, away-stuck design §7: the away marks the phone's row draws.
                ...awayFieldsOf(data),
```

5. 在 `lib/station.js` 的 `module.exports`（`:1513`），`tuneOf` 之後加 `awayFieldsOf`：

In `lib/station.js`, the last line:

```js
module.exports = { discover, gather, render, serialize, accountQuota, serializeDetail, write, flowsText, scanRoots, readRoots, rootsPath, boardPath, rememberRoots, EMITTED, MODULES, modulesOf, hiddenPkeys, pkeyOf, unregisteredOf, parseMapCard, DETAIL_BUDGET_MS, focusOf, serializeFocus, focusShell, FOCUS_TABS, todoOf, tuneOf, awayFieldsOf };
```

6. 在 `lib/mobile.js`，`awayOf`（`:71-81`）整個換成：

In `lib/mobile.js`, replace `awayOf`:

```js
// docs/03-decisions/2026-11-05-away-entrance.md: the user said they are leaving,
// or (away-stuck design §7) handed the route over. What passed on their
// pre-answers, the hard stop that waits, and the newest stuck they have not
// seen with how many more — that key only when there is one, so a row with
// nothing stuck keeps the shape it had.
function awayOf(s, now) {
    const since = Number.isFinite(s.leavingAt) ? s.leavingAt : Number.isFinite(s.handoverAt) ? s.handoverAt : null;
    if (since === null) return null;
    const marks = Array.isArray(s.preanswered) ? s.preanswered : s.preanswered && typeof s.preanswered === 'object' ? Object.keys(s.preanswered) : [];
    const list = registry.stoppedOf(s);
    const last = list[list.length - 1];
    const st = last ? { kind: last.kind, command: registry.stoppedLine(last.command, list.length) } : null;
    // Whole minutes, floored: hooks/pane-bar.ts `minutes` draws the band's and the Pane's the same way.
    const out = { since, minutes: Math.max(0, Math.floor((now - since) / 60e3)), preanswered: marks, stopped: st };
    const open = Array.isArray(s.stuck) ? s.stuck.filter((x) => x && typeof x.why === 'string') : [];
    const newest = open[open.length - 1];
    if (newest) out.stuck = { why: newest.why, run: typeof newest.run === 'string' && newest.run ? newest.run : null, more: open.length - 1 };
    return out;
}
```

7. 在 `assets/station/mobile.js` 中文字典（`:33`），`'sc.stop': '停在 {k}：{c}',` 之後加 `'sc.stuck': '卡住：{w} · {r}',`；英文字典（`:121`），`'sc.stop': 'stopped at {k}: {c}',` 之後加 `'sc.stuck': 'stuck: {w} · {r}',`。兩行改完的樣子（只示改動的片段，行內其餘鍵不動）：

In `assets/station/mobile.js`, line 33 fragment:

```js
'sc.away': '離開 {n} 分 · 代答 {s}', 'sc.stop': '停在 {k}：{c}', 'sc.stuck': '卡住：{w} · {r}',
```

In `assets/station/mobile.js`, line 121 fragment:

```js
'sc.away': 'away {n} min · passed {s}', 'sc.stop': 'stopped at {k}: {c}', 'sc.stuck': 'stuck: {w} · {r}',
```

8. 在 `assets/station/mobile.js` `card()` 的 away 區塊（`:675-678`）換成：

In `assets/station/mobile.js`, inside `card()`:

```js
        if (x.away) {
            more.push('<p class="sm-away">' + ic('clock') + '<span>' + esc(t('sc.away', { n: x.away.minutes, s: x.away.preanswered.length ? x.away.preanswered.join(' ') : '—' }))
                + (x.away.stopped ? ' · ' + esc(t('sc.stop', { k: x.away.stopped.kind, c: x.away.stopped.command })) : '') + '</span></p>');
            // away-stuck design §7: the newest stuck the user has not seen, one more line in the same style.
            if (x.away.stuck) {
                more.push('<p class="sm-away">' + ic('clock') + '<span>' + esc(t('sc.stuck', { w: x.away.stuck.why, r: x.away.stuck.run || '—' })
                    + (x.away.stuck.more > 0 ? ' +' + x.away.stuck.more : '')) + '</span></p>');
            }
        }
```

9. Run it and watch it pass, and the model test that pins the old `away` shape stays green:

```
node --test tests/mobile-away.test.js tests/mobile-model.test.js
```

10. Commit: `git add tests/mobile-away.test.js lib/station.js lib/mobile.js assets/station/mobile.js`，訊息 `feat: phone shows away on handoverAt and the unseen stuck line`。

## Coverage

| promise | task |
|---|---|
| `hooks/inject.js`：不是 `<task-notification>` 的 prompt 把 `spokeAt = Date.now()` 寫進紀錄；有未看過的 stuck 時，注入的第一行是「fankeel: 你不在時卡在：<why>；要你跑：<run>」，然後標看過。 | Task 1 |
| Pane（`hooks/pane.ts:219-234`、`hooks/pane-status.ts:496`）與手機（`lib/mobile.js:74-80`、`lib/station.js:725`、`assets/station/mobile.js` 的 `sm-away`）的「離開中」改成 `leavingAt` 或 `handoverAt` 任一成立就顯示；有未看過的 stuck 時多一行「卡住：<why> · <run>」，沿用 `sm-away` 與 away 區塊現有樣式，不新增畫面。 | Task 2（Pane）、Task 3（手機） |
| `tests/mobile-away.test.js`、`tests/pane-stopped.test.js`：只有 `handoverAt` 的紀錄也有 away 區塊；有未看過的 stuck 時顯示那一行。 | Task 2（`tests/pane-stopped.test.js`）、Task 3（`tests/mobile-away.test.js`） |
