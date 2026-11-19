---
status: design-intent
task: task-20261119T094337
---

# design 畫面入口關卡 — C profile Implementation Plan

**Goal:** `design.mockup: auto` 與 `design.phone` 兩個鍵的規則子句與說明改成新語意：auto 照樣送關卡 A、只省掉之後的追問並自動開頁面；`design.phone` 只決定關卡 A 題 2 的建議項。
**Architecture:** `lib/profile.js` 的 `mockupClause` auto 頭換成不含 `unasked` 的短句（同時把 auto 的 design 規則區塊拉回 `BLOCK_CAP` 以下），`KEYS` 的兩個 `desc` 改寫，`docs/01-guide/profile.md` 由 `scripts/profile-table.js` 重生成；`docs/90-agent/reference/profile-keys.md` 的 `design.phone` 列改引 D 組 SKILL.md 手機句的行號（grep 求得）。`lib/stages.js` 不動（spec §10）。
**Tech Stack:** Node >=22.13（`package.json` `engines`），`node:test`，無新依賴。
**Spec:** [2026-11-19-design-entry-gate-design.md](2026-11-19-design-entry-gate-design.md)
**Planned at:** e2d4bfa37

## Global Constraints

- 測試：`node --test` 跑單檔，例如 `node --test tests/profile.test.js`；全套 `npm test`，fast 為 `npm run test:fast`（`package.json` scripts）。實作者只跑自己的測試檔。
- 縮排：`lib/profile.js` 與 `tests/profile*.test.js` 四個空格；`tests/stages.test.js`、`tests/render.test.js` 兩個空格（不改它們）。
- `BLOCK_CAP = 2640`（`lib/render.js:814`）；`tests/render.test.js:970` 以 `size < BLOCK_CAP` 量 bounded design + `design.mockup: opus`。2026-11-19 在 e2d4bfa37 實測（`sizeAtReference`，render.test.js 的 entry 形狀）：bounded design `opus` 2636、`auto` 2662（已超過）；architectural `opus` 2611、`auto` 2637。舊 auto 頭 74 字元；新頭 `after gate A, then \`tune.js serve\` opened; ` 43 字元 → bounded auto 2631。
- `mockupClause` 永不回空字串（`lib/profile.js:846-848` 註解：`substitute` 跳過 falsy 值會留下原 token）；unset 分支字句不動，`tests/profile.test.js:148-153`、`:619`、`tests/stages.test.js:783` 釘著它。
- `docs/01-guide/profile.md` 表格區段必須等於 `node scripts/profile-table.js` 的輸出（`tests/profile-table.test.js:13-18`）；只能重生成，不手改表格。
- `KEYS[...].desc` 單行、不含 `|`（`tests/profile-design-phone.test.js:20`）。
- `profile-keys.md` 每個 KEYS 鍵一列，每列 `path:line` 引用的檔仍以 `` ` ``、`'` 或 `"` 包著鍵名、行號不超出檔尾（`tests/hook-reads-profile.test.js:22`、`:36-41`、`:50-62`）；判決以 `一致` 開頭（`:68`）；`design.skill` 列須以 `一致` 開頭並含 `` `tests/design-skill-inject.test.js` ``（`:81-84`）。
- 不加新 profile 鍵（spec §7）；`lib/stages.js` 不改（spec §10）。
- 共用介面：只用 index `## 共用介面` 的「SKILL.md 手機句位置」（D 產出：SKILL.md 中含 `關卡 A 題 2` 的那一行，以 grep 求行號）與 `scripts/design-traits.js --phone`（B 產出）。
- commit 照 `node scripts/commit.js`；版本 bump 在 main 合併後由 session 做（記憶：fk/ worktree 任務 merge 後 bump），本組不碰 `package.json` 版本。

## Risks

- D 的手機句沒有用 backtick 包 `design.phone` — Task 2 — Step 1 的 grep 同時印該行；不含 `` `design.phone` `` 時 `hook-reads-profile` 的 needle 會失敗，停下回報 D，不改 SKILL.md。
- B 之後 `lib/designtraits.js` 是否還寫著 `'design.phone'` 未知（B 的 plan 尚未寫成） — Task 2 — Step 1 grep `lib/designtraits.js`：還在就加引那一行，不在就只引 SKILL.md。
- 其他並行任務若改了 design 規則列，auto 區塊的 9 字元餘裕可能不夠 — Task 1 — Step 2 新測試會印實測大小；失敗時不改 `lib/stages.js`，回報實測數字。
- `station-ui/src/lib/profile-setup.ts:58` 精靈選項仍寫「不問就畫」，不在任何組的 owns — 不擋本組，記在 notes 檔。

## Task 1: auto 子句不再說 unasked，auto 區塊回到上限內

**Files:**
- Modify: `lib/profile.js` — `mockupClause` 的 auto 頭與上方註解（:846-855）；`KEYS['design.mockup'].desc`（:44）
- Modify: `docs/01-guide/profile.md` — 重生成表格（:45 那列跟著變）
- Read: `lib/render.js` — `render`、`sizeAtReference`、`BLOCK_CAP`（:814-818），不改
- Read: `scripts/profile-table.js` — 重生成指令，不改
- Test: `tests/profile.test.js`

**Interfaces:**
- Consumes: `render({ mine, others, now, profile }) → string`、`sizeAtReference(out) → number`、`BLOCK_CAP`（`lib/render.js`，既有）
- Produces: `mockupClause({ 'design.mockup': 'auto' }) → 'after gate A, then \`tune.js serve\` opened; under \`.fankeel/build/\`, path on \`spec:\`.'`

**Dispatch:** implementer, opus, high — the floor an architectural task resolves to (`dispatchFor`, `lib/profile.js`); the plan carries the code.

1. Write the failing test. In `tests/profile.test.js`, replace the whole test at :614-620 (`'the mockup clause names every listed skill, and auto says it draws unasked and opens the page'`) with:

```js
// docs/90-agent/plans/2026-11-19-design-entry-gate-design.md §7: auto still
// asks gate A; it only skips the questions after it and opens the page.
test('the mockup clause names every listed skill, and auto still goes through gate A before it opens the page', () => {
    assert.equal(profile.mockupClause({ 'design.skill': ['frontend-design:frontend-design', 'impeccable:impeccable'] }),
        'naming `frontend-design:frontend-design`, `impeccable:impeccable`, under `.fankeel/build/`, path on `spec:`.');
    assert.equal(profile.mockupClause({ 'design.mockup': 'auto' }),
        'after gate A, then `tune.js serve` opened; under `.fankeel/build/`, path on `spec:`.');
    assert.equal(profile.mockupClause({ 'design.mockup': 'auto', 'design.skill': ['impeccable:impeccable'] }),
        'after gate A, then `tune.js serve` opened; naming `impeccable:impeccable`, under `.fankeel/build/`, path on `spec:`.');
    for (const values of [{ 'design.mockup': 'auto' }, { 'design.mockup': 'auto', 'design.skill': ['impeccable:impeccable'] }]) {
        assert.equal(/unasked/.test(profile.mockupClause(values)), false, 'auto no longer skips the entry gate');
    }
    assert.equal(profile.mockupClause({}), 'under `.fankeel/build/`, path on `spec:` — the gate approves the page, not the paragraph.');
    assert.doesNotMatch(profile.KEYS['design.mockup'].desc, /不問就畫/);
    assert.match(profile.KEYS['design.mockup'].desc, /關卡 A/);
});

// Same spec, Success criteria 3. Measured at e2d4bfa37: bounded design with
// auto was 2662, over BLOCK_CAP; the shorter head brings it to 2631.
test('a design block with design.mockup auto has no unasked and stays under BLOCK_CAP, bounded and architectural', () => {
    const { render, sizeAtReference, BLOCK_CAP } = require('../lib/render.js');
    const NOW = Date.parse('2026-08-21T12:00:00.000Z');
    const ago = (ms) => new Date(NOW - ms).toISOString();
    const values = { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': true, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': 'auto' };
    const routes = {
        bounded: ['survey', 'design', 'build', 'verify', 'land'],
        architectural: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'],
    };
    for (const [cls, route] of Object.entries(routes)) {
        const mine = { sessionId: 'aaaaaaaa-0000-4000-8000-000000000001', data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage: 'design', class: cls, route, active: true, started: ago(2 * 3600e3), updated: ago(60e3) } };
        const out = render({ mine, others: [], now: NOW, profile: { values, sources: {}, unreadable: [] } });
        assert.ok(out.includes(profile.mockupClause(values)), cls + ': the auto clause is in the block being measured');
        assert.equal(/unasked/.test(out), false, cls + ': the design block still says unasked');
        const size = sizeAtReference(out);
        assert.ok(size < BLOCK_CAP, cls + ' design block with design.mockup auto is ' + size + ' chars, cap ' + BLOCK_CAP);
    }
});
```

2. Run it and watch it fail:

```
node --test tests/profile.test.js
```

Expected: both new tests fail — the clause still reads `front-end work only, unasked, …`, the desc still says `不問就畫`, and bounded measures 2662.

3. Write the implementation. In `lib/profile.js`, replace the comment and the `head` line of `mockupClause` (:846-855) so the function reads:

```js
// The clause `design.mockup`'s `when` rule fills with a token. Never falsy —
// `substitute` skips a falsy value and would ship the raw token — so the
// unset branch is spelled out in full, byte-for-byte what the rule read
// before `design.skill` existed. `auto` leads with what it changes: gate A
// is still asked (docs/90-agent/plans/2026-11-19-design-entry-gate-design.md
// §7), nothing after it, and the tune page opened once drawn. 43 characters:
// the old 74-character head put a bounded design block at 2662 of 2640.
function mockupClause(values) {
    const raw = values && values['design.skill'];
    const skills = Array.isArray(raw) ? raw : raw ? [raw] : [];
    const auto = Boolean(values) && values['design.mockup'] === 'auto';
    const head = auto ? 'after gate A, then `tune.js serve` opened; ' : '';
```

(the three `return` lines below it stay as they are.)

4. In `lib/profile.js`, replace the `'design.mockup'` entry of `KEYS` (:44) with:

```js
    'design.mockup': { values: ['false', 'auto', 'sonnet', 'opus', 'fable'], builtin: false, desc: '有前端的專案，design 站先做頁面時用哪個模型；auto 一樣先問關卡 A，答完不再多問、畫完開頁面；false 不問也不畫' },
```

5. Regenerate the guide table:

```
node scripts/profile-table.js
```

Expected: `docs/01-guide/profile.md written.`; `git diff docs/01-guide/profile.md` shows only the `design.mockup` row changed.

6. Run it and watch it pass:

```
node --test tests/profile.test.js tests/profile-table.test.js
```

Expected: all pass; the second new test reports no size failure.

7. Commit `lib/profile.js`, `docs/01-guide/profile.md`, `tests/profile.test.js` through `node scripts/commit.js`, message `fix: design.mockup auto still asks gate A`.

## Task 2: design.phone 只決定題 2 的建議項，profile-keys 改引 SKILL.md 手機句

**Files:**
- Modify: `lib/profile.js` — `KEYS['design.phone'].desc`（:46）
- Modify: `docs/01-guide/profile.md` — 重生成表格（:47 那列跟著變）
- Modify: `docs/90-agent/reference/profile-keys.md` — `design.phone` 列（:30）與 `design.mockup` 列第三欄（:28）
- Read: `skills/fankeel-design/SKILL.md` — D 組寫的含 `關卡 A 題 2` 那一行，只 grep 行號，不改
- Read: `lib/designtraits.js` — B 組完成後是否還寫著 `'design.phone'`，不改
- Read: `scripts/profile-table.js` — 重生成指令，不改
- Read: `tests/design-traits-phone.test.js` — B 組改寫後的證明測試，只在判決欄引用，不改
- Test: `tests/profile-design-phone.test.js`

**Interfaces:**
- Consumes: SKILL.md 手機句位置（index `## 共用介面`，D 產出：SKILL.md 中含 `關卡 A 題 2` 的那一行）；`scripts/design-traits.js --phone`（B 產出，只寫進 profile-keys 的判決文字）。以及 `mockupClause({ 'design.mockup': 'auto' }) → 'after gate A, then \`tune.js serve\` opened; under \`.fankeel/build/\`, path on \`spec:\`.'`（Task 1 產出；step 8 跑的 `tests/profile.test.js` 斷言它，且兩個 task 都改 `lib/profile.js` :44/:46 與 `docs/01-guide/profile.md` :45/:47，只隔一行，必須在 Task 1 commit 後才開始）
- Produces: none

**Dispatch:** implementer, opus, high — the floor an architectural task resolves to (`dispatchFor`, `lib/profile.js`); one line number comes from a grep.

1. Find the two line numbers this task cites:

```
grep -n "關卡 A 題 2" skills/fankeel-design/SKILL.md
grep -n "'design.phone'" lib/designtraits.js
```

The first must print exactly one line, and that line must contain `` `design.phone` `` (backticked) — otherwise stop and report to the session: D's sentence does not match the index's `## 共用介面`. Call its number `L`. The second prints the designtraits line if B left one (call it `T`); empty output means designtraits no longer reads the key.

2. Write the failing test. In `tests/profile-design-phone.test.js`, replace lines 1-3 (the header comment) with:

```js
'use strict';
// judgement 2026-11-19-patrol-user-feedback, 第 4 條, then
// docs/90-agent/plans/2026-11-19-design-entry-gate-design.md §7: design.phone
// no longer makes the phone question go away; it only picks which option of
// gate A question 2 comes first.
```

then, in `tests/profile-design-phone.test.js`, rename the first test's title from `'design.phone is true or false, and unset by default so design asks once'` to `'design.phone is true or false, and unset by default'`, and append at the end of `tests/profile-design-phone.test.js`:

```js
test('design.phone only picks gate A question 2\'s recommended option, and never says the question is skipped', () => {
    const desc = profile.KEYS['design.phone'].desc;
    assert.match(desc, /關卡 A 題 2/);
    assert.match(desc, /建議項/);
    assert.doesNotMatch(desc, /寫回|問一次/);
});

test('profile-keys.md cites the SKILL.md line that holds the 關卡 A 題 2 sentence', () => {
    const ROOT = path.join(__dirname, '..');
    const skill = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8').split(/\r?\n/);
    const hits = skill.map((l, i) => (l.includes('關卡 A 題 2') ? i + 1 : 0)).filter(Boolean);
    assert.equal(hits.length, 1, 'SKILL.md holds the 關卡 A 題 2 sentence once: ' + hits.join(', '));
    const page = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'profile-keys.md'), 'utf8');
    const row = page.split(/\r?\n/).find((l) => l.startsWith('| `design.phone` |'));
    assert.ok(row, 'profile-keys.md has no design.phone row');
    assert.ok(row.includes('`skills/fankeel-design/SKILL.md:' + hits[0] + '`'), 'the row cites SKILL.md:' + hits[0] + ': ' + row);
    assert.doesNotMatch(row, /問一次並寫回/);
});
```

3. Run it and watch it fail:

```
node --test tests/profile-design-phone.test.js
```

Expected: the two new tests fail — the desc still says `未設時 … 問一次`, the row still cites `SKILL.md:180`.

4. Write the implementation. In `lib/profile.js`, replace the `'design.phone'` entry of `KEYS` (:46) with:

```js
    'design.phone': { values: ['true', 'false'], builtin: null, desc: '只決定 design 關卡 A 題 2（手機版）哪一項排第一：true 時「加畫手機版」，false 或未設時「只畫桌面」；手機題每件前端工作照樣問' },
```

5. Regenerate the guide table:

```
node scripts/profile-table.js
```

Expected: `docs/01-guide/profile.md written.`; the diff touches only the `design.phone` row.

6. In `docs/90-agent/reference/profile-keys.md`, replace the `design.phone` row (:30). When step 1 printed no designtraits line, write this row with `L` replaced by the number step 1 printed (a `text` fence because the two numbers are filled in by hand):

```text
| `design.phone` | `skills/fankeel-design/SKILL.md:L` | design 關卡 A 題 2（手機版）哪一項排第一：true 時「加畫手機版」，false 或未設時「只畫桌面」；手機題每件前端工作照樣問 | 一致：只由 design 讀，skill 文字照 `task.js profile show` 讀它定建議項；mobile-web 由關卡 A 的答案經 `design-traits.js --phone` 載入，`lib/designtraits.js` 不再看這個鍵；沒有 hook 該讀它（`tests/design-traits-phone.test.js`、`tests/profile-design-phone.test.js` 證明） |
```

When step 1 printed a designtraits line `T`, write this one instead, `L` and `T` replaced:

```text
| `design.phone` | `lib/designtraits.js:T`、`skills/fankeel-design/SKILL.md:L` | design 關卡 A 題 2（手機版）哪一項排第一：true 時「加畫手機版」，false 或未設時「只畫桌面」；手機題每件前端工作照樣問 | 一致：只由 design 讀，skill 文字照 `task.js profile show` 讀它定建議項；mobile-web 由關卡 A 的答案經 `design-traits.js --phone` 載入；沒有 hook 該讀它（`tests/design-traits-phone.test.js`、`tests/profile-design-phone.test.js` 證明） |
```

Every other row of that table stays as it is.

7. In `docs/90-agent/reference/profile-keys.md`, replace the `design.mockup` row (:28) — the cited lines stay, only the third cell grows:

```md
| `design.mockup` | `lib/stages.js:269`、`lib/stages.js:626` | design 規則的 mockup 句；`auto` 照樣送關卡 A，只省掉之後的追問並在畫完開頁面（`mockupClause`） | 一致 |
```

8. Run it and watch it pass:

```
node --test tests/profile-design-phone.test.js tests/hook-reads-profile.test.js tests/profile-table.test.js tests/profile.test.js
```

Expected: all pass. A `hook-reads-profile` failure naming `design.phone` means a cited file no longer names the key — re-run step 1 and pick the matching row.

9. Commit `lib/profile.js`, `docs/01-guide/profile.md`, `docs/90-agent/reference/profile-keys.md`, `tests/profile-design-phone.test.js` through `node scripts/commit.js`, message `docs: design.phone only picks the phone question's recommendation`.

## Coverage

| promise | task |
|---|---|
| `design.mockup: auto`：關卡照問；只保留「答完不再多問、畫完自動開頁面」。`lib/profile.js` `mockupClause` 的 auto 子句拿掉 `unasked`；`:44` 說明改寫。 | Task 1 |
| `design.phone`：不再讓手機題消失，只決定題 2 哪一項排第一；`:46` 說明改寫。 | Task 2 |
| 不加新的 profile 鍵。 | Task 1, Task 2 — neither adds a `KEYS` entry; `tests/hook-reads-profile.test.js:47` counts rows against keys |
| 測試：`design.mockup: auto` 的規則子句沒有 `unasked`；design 規則區塊不超過 2640。 | Task 1 |
| 跟著改：`docs/01-guide/design.md:85,:101`、`docs/01-guide/profile.md:45,:47`、`docs/02-architecture/pipeline.md:726-760`。 | Task 1 and Task 2 for `docs/01-guide/profile.md:45,:47`; the design.md and pipeline.md parts are group F |
| 不改 `lib/stages.js` 的規則列（區塊約 2636/2640）。 | Task 1 — `lib/stages.js` is not in any Files block; the auto head shrinks from 74 to 43 characters instead |
