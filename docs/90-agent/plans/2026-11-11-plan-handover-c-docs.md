---
status: design-intent
task: task-20261111T131810
---

# plan 關卡交棒 — 決定頁與規則頁 Implementation Plan

**Goal:** Write down, as a decision page and a rule-page section, the handover group A built: the plan gate is the one point where the user hands over, the three older decision pages it revises point at it, and `enforcement.md` states the stage-change order and how handover, preanswer and away differ.
**Architecture:** Documentation only, each page held by its own new `node:test` file. Each test reads the page, asserts the frontmatter, the headings, the links and the words naming group A's fields, then runs the repository's own checkers on it — `proseFindings` (`lib/plain.js`) and `checkFile` (`scripts/docs-check.js`) — so a page that breaks the plain-language rules or carries a dead link fails here, not later at audit. Task 1 writes the new page and its index rows; Tasks 2 and 3 link to it, so they wait for it and then run side by side.
**Tech Stack:** Node `>=22.13` (`package.json` engines), `node:test` with `node:assert/strict`; no dependencies, none added.
**Spec:** [2026-11-11-plan-handover-design.md](2026-11-11-plan-handover-design.md)

## Global Constraints

Generated 2026-11-11 from `.fankeel/map.md` (HEAD 3eb564947), `CONTRIBUTING.md`, `package.json`, `.fankeel/docs.json` and the tests that read these pages. The repository has no `CLAUDE.md` or `AGENTS.md`; `CONTRIBUTING.md` stands in for them.

- Build order (index `2026-11-11-plan-handover-index.md`): this group runs after every task of group A is complete. The pages describe what A built — `handoverAt`, `gateAnswered: {stage, at}`, the guard's `fankeel: queued` deny, the four plan-gate labels — and Step 1 of each task confirms those names in the code before writing them.
- `package.json`: `"engines": { "node": ">=22.13" }`; no `dependencies` block, none may be added. `"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`. An implementer runs only its own file, `node --test tests/<its file>.test.js`; the parent runs `suite.js --fast` before committing a group.
- `CONTRIBUTING.md` Tests row: "a new file has to be staged (`git add`) before `tests/source.test.js` can see it" — every new test file is staged in its task's commit step.
- `CONTRIBUTING.md` Documentation row: "`docs/03-decisions` is decision … A new or renamed page gets its index row in the same change." The index is `docs/README.md` (`.fankeel/docs.json` `"index"`); a decision page there has one table row and one list entry (`tests/away-queue-decision.test.js:22` counts 2).
- `.fankeel/docs.json`: `docs/03-decisions` is `"role": "decision", "audience": "human"`; `docs/90-agent/reference` is `"role": "reference", "audience": "agent"`.
- `lib/plain.js:12` `MAX_SENTENCE_WIDTH = 160` (a CJK character counts two; sentences split on `。！？；|`; code spans and link targets are not counted). `lib/plain.js:16` `DECISION_RULE_FROM = '2026-10-10'`: a decision page with `last_verified` on or after it must open with `一句話：` (`OPENERS`, `lib/plain.js:17`) and carry `## 決定`, `## 為什麼`, `## 放棄了什麼` (`SHAPE`, `lib/plain.js:18`). A bare commit hex or `Task N` in the prose is a `bare-code` finding.
- `scripts/docs-check.js:267`: a decision-page line opening with `Superseded` or `已取代` is a `superseded` finding — a decision page is rewritten, never appended to. Revision notes use the shape the repository already has, `…：已由 [<date> <title>](<file>) 修訂。` (`docs/03-decisions/2026-11-03-preanswered-gate.md:10`).
- Decision frontmatter is exactly `---`, `status: decision`, `last_verified: YYYY-MM-DD`, `---` (`tests/away-decision.test.js:13`). No decision page uses a `superseded`/`revised` status for a page half of which still holds: `lib/docs.js:447` would file it as retired. 2026-10-19 keeps `status: decision`.
- `tests/away-queue-decision.test.js:14` pins `last_verified: 2026-11-06` on `2026-11-06-away-queue.md`: that page gets its revision line, and its `last_verified` stays 2026-11-06.
- `tests/away-queue-pointers.test.js:12`: `2026-11-03-preanswered-gate.md` keeps its `(2026-11-06-away-queue.md)` link.
- `tests/enforcement.test.js:16` reads every table row whose first cell matches `/^[a-z]+\.(\d+|when\.\S+)$/` as a rule row. No row in the new section may have a first cell of that shape (`plain`, `gate`, `set by` and the like are safe).
- `scripts/docs-check.js:356`: on a reference page, a backticked path whose first segment is a tracked top-level name must exist. The new enforcement section names only `lib/`, `hooks/`, `scripts/` files that exist, and `queued.sh` without its `.fankeel/build/…` directory.
- Commit messages: `docs: <what changed>` (`git log -- docs/03-decisions`: `docs: decision record for land clean closing task processes`). Commit through `node scripts/commit.js` or `git commit -F <file>` with the trailer the session gives.
- Write CJK characters directly; never `\uXXXX` escapes in a page.

## Risks

- Group A may have built a name differently from the index's interface column (for example the queued reason prefix, or in-stage answering also under `leavingAt`) — Tasks 1 and 3 — Step 1 of each greps the built code for every name the page states and corrects the page text and the test's word list to what the code says before writing.
- The new page's sentences could exceed 160 columns once edited — Task 1 — the test calls `proseFindings` on the real page; the drafts below were run through it on 2026-11-11 and returned `[]`.
- Tasks 2 and 3 link to the new page; run before Task 1 lands, `checkFile` reports a dead link — Tasks 2, 3 — both list the new page under `Read:`, which serialises them after Task 1.
- A neighbour session editing `docs/README.md` at the same time can collide on the 10-19 row — Task 1 — the step replaces that row by its whole text; if the row no longer matches, re-read it and apply the same change to the row as it now reads.

## Task 1: The 11-11 plan-handover decision page and its index rows

**Files:**
- Modify: `docs/03-decisions/2026-11-11-plan-handover.md` — new page
- Modify: `docs/README.md` — one table row and one list entry for the new page; the 10-19 table row says which half was revised
- Read: `lib/plain.js` — `proseFindings(rel, text, role, audience)`
- Read: `scripts/docs-check.js` — `checkFile(root, rel, role)`
- Read: `hooks/resume.js` — a name the page states, as group A built it
- Read: `hooks/guard.js` — a name the page states, as group A built it
- Read: `hooks/gate.js` — a name the page states, as group A built it
- Read: `scripts/task.js` — a name the page states, as group A built it
- Read: `lib/registry.js` — a name the page states, as group A built it
- Read: `lib/stages.js` — a name the page states, as group A built it
- Read: `lib/render.js` — a name the page states, as group A built it
- Read: `lib/guard.js` — a name the page states, as group A built it
- Read: `skills/fankeel-build/SKILL.md` — a name the page states, as group A built it
- Test: `tests/plan-handover-decision.test.js`

**Interfaces:**
- Consumes: `proseFindings(rel, text, role, audience) → finding[]` from `lib/plain.js`; `checkFile(root, rel, role) → finding[]` from `scripts/docs-check.js`; group A's `handoverAt`, `gateAnswered: {stage, at}`, `fankeel: queued`, and the plan-gate labels.
- Produces: the page `docs/03-decisions/2026-11-11-plan-handover.md`, which Tasks 2 and 3 link to by that file name.

**Dispatch:** implementer, opus, high

- [ ] **Step 1: Confirm the names group A built**

```sh
cd F:/ymlab/fankeel
grep -n "handoverAt" hooks/resume.js lib/registry.js lib/guard.js | head
grep -n "handedOver" hooks/guard.js hooks/gate.js lib/registry.js | head
grep -n "gateAnswered" lib/registry.js scripts/task.js | head
grep -n "fankeel: queued\|HANDOVER_PREFIX" lib/guard.js hooks/guard.js | head
grep -n "交棒，之後全部走 Recommended (Recommended)\|每站照問" lib/stages.js lib/render.js hooks/gate.js | head
grep -n "晚點做，記到收工清單" scripts/task.js skills/fankeel-build/SKILL.md | head
```

Expected: each grep prints at least one line. Where a name differs from the page text in Step 3, use the built name in the page and in the test's word list, and say so in the task report.

- [ ] **Step 2: Write the failing test**

Create `tests/plan-handover-decision.test.js`:

```js
'use strict';
// docs/03-decisions/2026-11-11-plan-handover.md exists in the decision shape,
// links the three pages it revises, names the fields the handover is built
// from, passes the plain-language rules and docs-check, and is indexed twice.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { proseFindings } = require('../lib/plain.js');
const { checkFile } = require('../scripts/docs-check.js');

const ROOT = path.join(__dirname, '..');
const REL = 'docs/03-decisions/2026-11-11-plan-handover.md';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('the decision page carries the frontmatter, one sentence and the three headings', () => {
    const text = read(REL);
    assert.match(text, /^---\r?\nstatus: decision\r?\nlast_verified: 2026-11-11\r?\n---/);
    assert.match(text, /\n一句話：/);
    for (const h of ['## 決定', '## 為什麼', '## 放棄了什麼']) assert.ok(text.includes('\n' + h + '\n'), h);
});

test('it links the three pages it revises and the rule page, and names what the handover is built from', () => {
    const text = read(REL);
    for (const page of ['2026-10-19-no-unattended-gate.md', '2026-11-03-preanswered-gate.md', '2026-11-06-away-queue.md', '../90-agent/reference/enforcement.md']) {
        assert.ok(text.includes('](' + page + ')'), page);
    }
    for (const w of [
        'handoverAt', 'leavingAt', 'gateAnswered: {stage, at}', 'registry.gateClose', 'fankeel: queued', 'queued.sh', 'task.js stage',
        'Go to Build — 交棒，之後全部走 Recommended (Recommended)', 'Go to Build — 每站照問', 'Stay in Plan', '暫停 Plan',
        '晚點做，記到收工清單 (Recommended)', '「換站順序」',
    ]) assert.ok(text.includes(w), w);
});

test('it passes the plain-language rules and docs-check', () => {
    assert.deepEqual(proseFindings(REL, read(REL), 'decision', 'human'), []);
    assert.deepEqual(checkFile(ROOT, REL, 'decision'), []);
});

test('the index names it twice and the 10-19 row says which half was revised', () => {
    const index = read('docs/README.md');
    assert.equal((index.match(/03-decisions\/2026-11-11-plan-handover\.md/g) || []).length, 2);
    const row = index.split(/\r?\n/).find((l) => l.startsWith('| ') && l.includes('(03-decisions/2026-10-19-no-unattended-gate.md)'));
    assert.ok(row, 'the 10-19 table row');
    assert.match(row, /不加代答的 profile 鍵（仍成立）/);
    assert.match(row, /11-03、11-05、11-11 修訂/);
});
```

- [ ] **Step 3: Run it and watch it fail**

```sh
cd F:/ymlab/fankeel && node --test tests/plan-handover-decision.test.js
```

Expected: FAIL — `ENOENT` on `docs/03-decisions/2026-11-11-plan-handover.md`, and the index count is 0.

- [ ] **Step 4: Write the decision page**

Create `docs/03-decisions/2026-11-11-plan-handover.md` with exactly this text (the names already corrected in Step 1 if any differed):

```md
---
status: decision
last_verified: 2026-11-11
---

# plan 關卡交棒（11-11）

一句話：plan 關卡（路線沒有 plan 時是 design 關卡）是交出方向盤的唯一一點；選了交棒，後面各站的關卡與單題的站內題都由 `hooks/gate.js` 帶 `(Recommended)` 那一項過，收不回來的動作不管人在不在都排進收工清單，換站順序由 `task.js stage` 擋。

這頁修訂三份決定：

- [2026-10-19 不讓常備答案代答 gate](2026-10-19-no-unattended-gate.md)：「宣告離開時 gate 仍問人」那半句不再成立；「不加 profile 常備答案」那半句仍成立。
- [2026-11-03 先問完、剩下自己跑](2026-11-03-preanswered-gate.md)：預答不再是 plan 關卡之後另問的一題，交棒後站內題也代答。
- [2026-11-06 人不在時硬停改排隊](2026-11-06-away-queue.md)：排隊不再只限 `leavingAt`，收工清單也不再等使用者回來才寫。

來由是判決 [攔截盤點與 plan 後全部預答](../90-agent/judgements/2026-11-11-intercept-ledger-flow.md)，以及 TODO [預答與 gate 要程式強制](../90-agent/todo/gate-29.md)、[離開後自動工作流不被誤攔截](../90-agent/todo/away-9.md)。

## 決定

- plan 關卡的選項固定四個：`Go to Build — 交棒，之後全部走 Recommended (Recommended)`、`Go to Build — 每站照問`、`Stay in Plan`、`暫停 Plan`。路線沒有 plan 時，design 關卡用同一組，`Stay in` 與 `暫停` 後面換成 Design。`lib/stages.js` 的 `PREANSWER_ASK` 與 `lib/render.js` 的關卡規則照這組寫，不再另問 header 是 `預答` 的題。
- 答交棒：`hooks/resume.js` 一次寫入路線上每一站的預答（沿用 `registry.awayAnswers`）與新欄位 `handoverAt`。答「每站照問」兩者都不寫。
- `handoverAt` 不因使用者下一句話而清，這點和 `leavingAt` 不同；開新 task 或 `down` 時清。
- 交棒後的站內題：只有一題、恰好一個選項以 `(Recommended)` 結尾時，`hooks/gate.js` 代答，並在攔截日誌記一行 `answered`。零個或多個 `(Recommended)` 照問。
- hands 題多一個選項 `晚點做，記到收工清單 (Recommended)`，選了就記一條 TODO 並列進收工清單。
- 硬停：`handoverAt` 或 `leavingAt` 有值時，push、delete、merge、launch、rules 五類一律 `deny`，記進 `stopped` 並標 `queued: true`。交棒後 reason 是 `fankeel: queued after the plan-gate handover`，離開時是 `fankeel: queued while you are away`，兩者都以 `fankeel: queued` 開頭。兩者都沒有值時照舊 `ask`。
- 收工清單在 land 關卡前寫成 `queued.sh`（沿用 `lib/queued.js`），land 的報告逐條列出。
- 換站順序：目前這站的關卡沒有作答紀錄時，`task.js stage <後面的站>` 拒絕，exit 非 0，stage 不變。作答紀錄是 `registry.gateClose` 寫的 `gateAnswered: {stage, at}`。往回（Back to）與 `down` 不受限。
- 一站結束到下一站開始的完整順序，寫在 [enforcement.md](../90-agent/reference/enforcement.md) 的「換站順序」一節。
- profile 常備答案仍不做：交棒只寫在這個 task 的紀錄上。

## 為什麼

- 現存紀錄裡，硬停問人 127 次全被核准，0 次拒絕。最久一次等了約 10 小時，那條指令只是含 `Start-Sleep` 的誤判。問人沒擋下任何事，只換來等待，所以交棒後不分在場一律排隊。
- 攔截發生時，距離上一句人類輸入的中位數是 5,222 秒。「人在但沒盯著」才是常態，而 `leavingAt` 只認宣告離開，蓋不到這種情況。
- 預答之後仍有 55 題等人，合計約 6 小時：build 關卡 14 題、verify 關卡 8 題、build 站內 16 題、land 站內 5 題。
- 14 個預答的 session 有 4 個把預答題問在 plan 關卡之前。預答題併進 plan 關卡、換站順序由程式擋，這種錯就沒有地方發生。
- 和 10-19 不矛盾的理由沿用 11-03：答案是使用者在同一個 task 的 plan 關卡看過 plan 之後親口給的，不跨 task。關卡照樣被問，報告照寫，使用者回來時每一站的報告與答案都在。

## 放棄了什麼

- 只修誤判、流程不動：預答後仍等人的 55 題與錯序換站都還在。
- 預答題留在 plan 關卡之後另問一題：問錯時機的 4 個 session，就是因為那是另一題。
- 人在場時硬停照問：127 次詢問沒有一次被拒，照問只是等待。
- 交棒後站內題照問：build 與 land 的站內題是預答後最常卡住的地方，共 21 題。
- profile 常備答案：維持 10-19 的拒絕，跨 task 的代答仍不做。

## 還沒驗的

- host 是否接受「allow 加上 answers、不顯示問題」：沿用 11-03 的未驗項，站內題代答走的是同一條路。
- stage agent 收到 `fankeel: queued` 的 deny 之後，是否繼續做別的事而不是停掉整站：沿用 11-06 的未驗項，只有 reason 文字引導。
```

- [ ] **Step 5: Write the index rows**

In `docs/README.md`, replace the whole 10-19 table row (today's line 320, starting `| 不讓常備答案代答 gate（10-19）定了什麼`) with:

```md
| 不讓常備答案代答 gate（10-19）定了什麼：不加代答的 profile 鍵（仍成立）；離開時 gate 仍問人那半句已由 11-03、11-05、11-11 修訂；放棄了什麼 | [decisions/2026-10-19-no-unattended-gate.md](03-decisions/2026-10-19-no-unattended-gate.md) — *繁體中文* |
```

In `docs/README.md`, directly below the table row of the 11-11 ask-reply and agent-spend decision (today's line 336, opening `| ask 回覆格式強制與 agent 花費顯示（11-11）`), add:

```md
| plan 關卡交棒（11-11）定了什麼：plan 關卡的選項就是交棒，之後各站關卡與單題站內題走 (Recommended)，硬停不分在場排進收工清單，task.js stage 擋錯序換站；修訂 10-19、11-03、11-06；放棄了什麼 | [decisions/2026-11-11-plan-handover.md](03-decisions/2026-11-11-plan-handover.md) — *decision* |
```

In `docs/README.md`, directly below the list entry of the 11-06 away-queue decision (today's line 786, opening `- [人不在時硬停改排隊（11-06）`), add:

```md
- [plan 關卡交棒（11-11）：選交棒之後各站走 (Recommended)，硬停一律排隊，換站順序由 task.js stage 擋](03-decisions/2026-11-11-plan-handover.md)
```

- [ ] **Step 6: Run it and watch it pass**

```sh
cd F:/ymlab/fankeel && node --test tests/plan-handover-decision.test.js tests/away-queue-decision.test.js tests/away-decision.test.js
```

Expected: PASS, every test. A `long-sentence` finding names a line: split that sentence at a `。` and run again.

- [ ] **Step 7: Commit**

```sh
cd F:/ymlab/fankeel
git add docs/03-decisions/2026-11-11-plan-handover.md docs/README.md tests/plan-handover-decision.test.js
git commit -m "docs: plan-handover decision record and its index rows"
```

## Task 2: Revision notes on the 10-19, 11-03 and 11-06 decision pages

**Files:**
- Modify: `docs/03-decisions/2026-10-19-no-unattended-gate.md` — `last_verified` 2026-11-11; a paragraph under the one sentence naming the revised half and the half that holds
- Modify: `docs/03-decisions/2026-11-03-preanswered-gate.md` — `last_verified` 2026-11-11; a revision line under the existing 11-06 one
- Modify: `docs/03-decisions/2026-11-06-away-queue.md` — a revision line under the existing revision paragraph; `last_verified` stays 2026-11-06
- Read: `docs/03-decisions/2026-11-11-plan-handover.md` — the page the notes link to (written by Task 1)
- Read: `lib/plain.js` — `proseFindings(rel, text, role, audience)`
- Read: `scripts/docs-check.js` — `checkFile(root, rel, role)`
- Read: `tests/away-queue-decision.test.js` — line 14 pins the 11-06 page's `last_verified`
- Test: `tests/plan-handover-revisions.test.js`

**Interfaces:**
- Consumes: the page `docs/03-decisions/2026-11-11-plan-handover.md` from Task 1; `proseFindings` from `lib/plain.js`; `checkFile` from `scripts/docs-check.js`.
- Produces: none

**Dispatch:** implementer, opus, high

- [ ] **Step 1: Write the failing test**

Create `tests/plan-handover-revisions.test.js`:

```js
'use strict';
// The three decisions docs/03-decisions/2026-11-11-plan-handover.md revises
// each point at it; 10-19 says which half was revised and which still holds;
// all three stay decision pages that pass the plain rules and docs-check.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { proseFindings } = require('../lib/plain.js');
const { checkFile } = require('../scripts/docs-check.js');

const ROOT = path.join(__dirname, '..');
const DIR = 'docs/03-decisions/';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

for (const page of ['2026-10-19-no-unattended-gate.md', '2026-11-03-preanswered-gate.md', '2026-11-06-away-queue.md']) {
    test(page + ' points at the 11-11 plan handover and stays a clean decision page', () => {
        const rel = DIR + page;
        const text = read(rel);
        assert.match(text, /^---\r?\nstatus: decision\r?\n/);
        assert.match(text, /\]\(2026-11-11-plan-handover\.md\) 修訂|\[2026-11-11 plan 關卡交棒\]\(2026-11-11-plan-handover\.md\)/);
        assert.deepEqual(proseFindings(rel, text, 'decision', 'human'), []);
        assert.deepEqual(checkFile(ROOT, rel, 'decision'), []);
    });
}

test('10-19 names the half that was revised, by which pages, and the half that still holds', () => {
    const text = read(DIR + '2026-10-19-no-unattended-gate.md');
    assert.match(text, /^---\r?\nstatus: decision\r?\nlast_verified: 2026-11-11\r?\n---/);
    assert.ok(text.includes('「宣告離開時 gate 仍然要問人」這半句已被修訂'));
    assert.ok(text.includes('「不加 profile 常備答案代答」這半句仍然成立'));
    for (const p of ['(2026-11-03-preanswered-gate.md)', '(2026-11-05-away-entrance.md)', '(2026-11-11-plan-handover.md)']) assert.ok(text.includes(p), p);
});

test('11-03 and 11-06 say what the handover changed in them', () => {
    const early = read(DIR + '2026-11-03-preanswered-gate.md');
    assert.match(early, /^---\r?\nstatus: decision\r?\nlast_verified: 2026-11-11\r?\n---/);
    assert.ok(early.includes('預答不再是 plan 關卡之後另問的一題'));
    assert.ok(early.includes('(2026-11-06-away-queue.md)'));
    const queue = read(DIR + '2026-11-06-away-queue.md');
    assert.ok(queue.includes('`handoverAt` 或 `leavingAt` 有值時都 deny 並排隊'));
});
```

- [ ] **Step 2: Run it and watch it fail**

```sh
cd F:/ymlab/fankeel && node --test tests/plan-handover-revisions.test.js
```

Expected: FAIL — none of the three pages contains `(2026-11-11-plan-handover.md)`.

- [ ] **Step 3: Write the 10-19 note**

In `docs/03-decisions/2026-10-19-no-unattended-gate.md`, change line 3 from `last_verified: 2026-10-19` to `last_verified: 2026-11-11`.

In `docs/03-decisions/2026-10-19-no-unattended-gate.md`, between the `一句話：` line (line 8) and the `這是 [gate-13]` paragraph, insert one blank line and this paragraph, leaving `status: decision` and every other line unchanged:

```md
「宣告離開時 gate 仍然要問人」這半句已被修訂。[2026-11-03 先問完、剩下自己跑](2026-11-03-preanswered-gate.md) 讓 plan 關卡預答後面幾站。[2026-11-05 人離開的一個入口](2026-11-05-away-entrance.md) 讓宣告離開時一次預答每一站。[2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 讓 plan 關卡本身就是交棒的那一題。「不加 profile 常備答案代答」這半句仍然成立：三份修訂的答案都只寫在一個 task 的紀錄上。
```

- [ ] **Step 4: Write the 11-03 note**

In `docs/03-decisions/2026-11-03-preanswered-gate.md`, change line 3 from `last_verified: 2026-11-04` to `last_verified: 2026-11-11`.

In `docs/03-decisions/2026-11-03-preanswered-gate.md`, after the line `人離開時硬停不再「停下等人」：已由 [2026-11-06 人不在時硬停改排隊](2026-11-06-away-queue.md) 修訂為拒絕並排隊。` (line 10), insert one blank line and:

```md
預答題的時機與範圍：已由 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂。預答不再是 plan 關卡之後另問的一題，而是 plan 關卡的選項本身；交棒後只有一題、恰好一個 `(Recommended)` 的站內題也代答；硬停在交棒後不分在場一律排隊。
```

- [ ] **Step 5: Write the 11-06 note**

In `docs/03-decisions/2026-11-06-away-queue.md`, after the paragraph opening `修訂 [2026-11-03 先問完、剩下自己跑]` (line 10), insert one blank line and the paragraph below. Leave `last_verified: 2026-11-06` as it is — `tests/away-queue-decision.test.js:14` pins it.

```md
排隊只限 `leavingAt`、收工清單等使用者回來才寫：已由 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂。`handoverAt` 或 `leavingAt` 有值時都 deny 並排隊，reason 以 `fankeel: queued` 開頭；`queued.sh` 在 land 關卡前就寫好，land 的報告逐條列出。
```

- [ ] **Step 6: Run it and watch it pass**

```sh
cd F:/ymlab/fankeel && node --test tests/plan-handover-revisions.test.js tests/away-queue-decision.test.js tests/away-queue-pointers.test.js tests/away-decision.test.js
```

Expected: PASS, every test.

- [ ] **Step 7: Commit**

```sh
cd F:/ymlab/fankeel
git add docs/03-decisions/2026-10-19-no-unattended-gate.md docs/03-decisions/2026-11-03-preanswered-gate.md docs/03-decisions/2026-11-06-away-queue.md tests/plan-handover-revisions.test.js
git commit -m "docs: 10-19, 11-03 and 11-06 decisions point at the plan handover"
```

## Task 3: The 換站順序 section of enforcement.md

**Files:**
- Modify: `docs/90-agent/reference/enforcement.md` — frontmatter `last_verified` and `source_of_truth`; a new `## 換站順序` section after the table
- Read: `docs/03-decisions/2026-11-11-plan-handover.md` — the page the section links to (written by Task 1)
- Read: `scripts/docs-check.js` — `checkFile(root, rel, role)`
- Read: `hooks/gate.js` — behaviour the section states, as group A built it
- Read: `hooks/resume.js` — behaviour the section states, as group A built it
- Read: `hooks/guard.js` — behaviour the section states, as group A built it
- Read: `scripts/task.js` — behaviour the section states, as group A built it
- Read: `lib/registry.js` — behaviour the section states, as group A built it
- Read: `tests/enforcement.test.js` — the `KEY` regex the new rows must not match
- Test: `tests/enforcement-handover.test.js`

**Interfaces:**
- Consumes: the page `docs/03-decisions/2026-11-11-plan-handover.md` from Task 1; `checkFile` from `scripts/docs-check.js`; group A's `handoverAt`, `gateAnswered: {stage, at}`, `plainUnprinted`, `fankeel: queued`, the plan-gate labels and the hands option.
- Produces: none

**Dispatch:** implementer, opus, high

- [ ] **Step 1: Confirm the behaviour the section states**

```sh
cd F:/ymlab/fankeel
grep -n "handedOver\|leavingAt" hooks/gate.js hooks/guard.js | head -20
grep -n "handoverAt\|function handedOver" lib/registry.js lib/guard.js | head
grep -n "HANDOVER_PREFIX\|QUEUE_PREFIX" lib/guard.js hooks/guard.js | head
grep -n "gateClose\|handoverAt" hooks/resume.js | head
grep -n "gateAnswered" scripts/task.js lib/registry.js | head
grep -n "300" hooks/gate.js | head
```

Expected: `hooks/gate.js` answers in-stage questions when `registry.handedOver(mine)` is true; `hooks/guard.js` queues when `mine.leavingAt` is set or `registry.handedOver(mine)` is true; `registry.handedOver` reads `handoverAt` in `lib/registry.js`; the handover deny reason is `HANDOVER_PREFIX = 'fankeel: queued after the plan-gate handover'` and the away one `fankeel: queued while you are away`; `scripts/task.js` refuses on `gateAnswered`; `plainUnprinted` waits up to 300ms. If `hooks/gate.js` also answers in-stage questions under `leavingAt`, write `answered, as for handover` in the away cell of the `in-stage and hands questions` row instead of `asked`, and say so in the task report.

- [ ] **Step 2: Write the failing test**

Create `tests/enforcement-handover.test.js`:

```js
'use strict';
// docs/90-agent/reference/enforcement.md, section 換站順序: the order from one
// stage's last message to the next stage's first, and how handover, preanswer
// and away differ (docs/03-decisions/2026-11-11-plan-handover.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { checkFile } = require('../scripts/docs-check.js');

const ROOT = path.join(__dirname, '..');
const REL = 'docs/90-agent/reference/enforcement.md';
const read = () => fs.readFileSync(path.join(ROOT, REL), 'utf8').replace(/\r\n/g, '\n');

function section() {
    const text = read();
    const at = text.indexOf('\n## 換站順序\n');
    assert.ok(at >= 0, 'no ## 換站順序 section');
    const rest = text.slice(at + 1);
    const next = rest.indexOf('\n## ', 1);
    return next < 0 ? rest : rest.slice(0, next);
}

test('the section lists plain, gate, handover, hands and stage, in that order', () => {
    const s = section();
    const steps = ['| plain |', '| gate |', '| handover |', '| hands |', '| stage |'];
    const at = steps.map((w) => s.indexOf(w));
    steps.forEach((w, i) => assert.ok(at[i] >= 0, w + ' missing'));
    for (let i = 1; i < at.length; i++) assert.ok(at[i] > at[i - 1], steps[i] + ' out of order');
    for (const w of [
        '做了什麼', '結果', '要你決定', '還沒驗過或有風險', 'gateAnswered: {stage, at}', 'registry.gateClose',
        'Go to Build — 交棒，之後全部走 Recommended (Recommended)', 'Go to Build — 每站照問', 'Stay in Plan', '暫停 Plan',
        '晚點做，記到收工清單 (Recommended)', 'task.js stage <next>',
    ]) assert.ok(s.includes(w), w);
});

test('the scope table has one column each for handover, preanswer and away', () => {
    const s = section();
    assert.ok(s.includes('\n### Handover, preanswer and away\n'));
    assert.ok(s.split('\n').some((l) => /^\|\s*\|\s*handover\s*\|\s*preanswer\s*\|\s*away\s*\|$/.test(l)), 'scope table header');
    for (const row of ['set by', 'writes', 'stage gates', 'in-stage and hands questions', 'push, delete, merge, launch, rules', 'cleared by', '`queued.sh`']) {
        const line = s.split('\n').find((l) => l.startsWith('| ' + row + ' |'));
        assert.ok(line, row + ' row');
        assert.equal(line.split('|').slice(1, -1).length, 4, row + ' has 4 cells');
    }
    for (const w of ['handoverAt', 'leavingAt', 'fankeel: queued', 'task.js preanswer', 'task.js away']) assert.ok(s.includes(w), w);
});

test('the section links the decision, names only paths on disk, and the page passes docs-check', () => {
    const s = section();
    assert.ok(s.includes('](../../03-decisions/2026-11-11-plan-handover.md)'));
    for (const m of s.matchAll(/`((?:lib|hooks|scripts)\/[^`\s]+\.js)`/g)) assert.ok(fs.existsSync(path.join(ROOT, m[1])), m[1]);
    assert.match(read(), /^---\nstatus: current\nlast_verified: 2026-11-11\n/);
    assert.deepEqual(checkFile(ROOT, REL, 'reference'), []);
});
```

- [ ] **Step 3: Run it and watch it fail**

```sh
cd F:/ymlab/fankeel && node --test tests/enforcement-handover.test.js
```

Expected: FAIL — `no ## 換站順序 section`.

- [ ] **Step 4: Update the frontmatter**

In `docs/90-agent/reference/enforcement.md`, replace lines 3-4 with:

```md
last_verified: 2026-11-11
source_of_truth: lib/stages.js, hooks/gate.js, hooks/gate-write.js, hooks/resume.js, hooks/guard.js, lib/handoff.js, lib/plain.js, lib/registry.js, lib/queued.js, scripts/gate-check.js, scripts/task.js, scripts/ledger.js, lib/plantasks.js, scripts/commit.js, scripts/land.js, lib/suite.js
```

- [ ] **Step 5: Write the section**

In `docs/90-agent/reference/enforcement.md`, after the last table row (`| land.when.land.archivePlan=cited | …`), append one blank line and:

```md
## 換站順序

The order from one stage's last message to the next stage's first, and what holds each step. Why it is this order: [2026-11-11 plan handover](../../03-decisions/2026-11-11-plan-handover.md).

| step | what happens | held by |
|---|---|---|
| plain | The four lines of the gate's `plain` — 做了什麼、結果、要你決定、還沒驗過或有風險 — printed in the same message, above the question. | `hooks/gate.js` refuses the question while the transcript does not show them (`plainUnprinted`); it reads the transcript once more, up to 300ms later, before refusing. |
| gate | The stage's gate, asked with AskUserQuestion. Once answered it is recorded as `gateAnswered: {stage, at}` by `registry.gateClose`. | `hooks/gate.js` checks the question; `hooks/resume.js` calls `registry.gateClose` when it is answered. |
| handover | On the plan gate only — the design gate where the route has no plan — and not a second question: the gate's options are `Go to Build — 交棒，之後全部走 Recommended (Recommended)`, `Go to Build — 每站照問`, `Stay in Plan`, `暫停 Plan`. The first writes a preanswer for every stage on the route and `handoverAt`; the second writes neither. | `hooks/resume.js` writes both on the first option; `hooks/gate.js` reads both Go to Build labels as the gate. |
| hands | The hands question, when a task needs the user's own hands. After a handover it carries `晚點做，記到收工清單 (Recommended)`: chosen, the task is filed as a TODO and listed in `queued.sh`. | `hooks/gate.js` answers it after a handover when exactly one option ends in `(Recommended)`. |
| stage | `task.js stage <next>` moves the task on. | `scripts/task.js` refuses a later stage while `gateAnswered.stage` is not the stage the task is at: exit non-zero, stage unchanged. Back to an earlier stage, and `down`, are not held. |

### Handover, preanswer and away

| | handover | preanswer | away |
|---|---|---|---|
| set by | the plan gate's first option | `task.js preanswer <stage>...` | `task.js away`, or the leaving question's third answer |
| writes | a preanswer for every stage on the route, and `handoverAt` | a preanswer for the stages it names | a preanswer for every stage on the route, and `leavingAt` |
| stage gates | answered with the one label the report marks `(Recommended)` | the stages it names, answered the same way | answered the same way |
| in-stage and hands questions | one question with exactly one `(Recommended)` option is answered; any other is asked | asked | asked |
| push, delete, merge, launch, rules | `deny`, queued in `stopped`, the reason opening `fankeel: queued after the plan-gate handover` | `ask`, as before | `deny` and queued, the reason opening `fankeel: queued while you are away` |
| cleared by | a new task, or `down`; not the user's next message | a new task, or `down` | the user's next message |
| `queued.sh` | written before the land gate; the land report lists each line | nothing is queued | written before the land gate, and at the user's next message |
```

- [ ] **Step 6: Run it and watch it pass**

```sh
cd F:/ymlab/fankeel && node --test tests/enforcement-handover.test.js tests/enforcement.test.js
```

Expected: PASS, both files — `tests/enforcement.test.js` still finds one row per rule and no extra rule row.

- [ ] **Step 7: Commit**

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/reference/enforcement.md tests/enforcement-handover.test.js
git commit -m "docs: enforcement.md states the stage-change order and handover, preanswer, away"
```

## Coverage

| promise | task |
|---|---|
| 規則頁：`docs/90-agent/reference/enforcement.md` 加一節「換站順序」：plain 四行 → 關卡 →（plan 關卡即交棒）→ hands 題 → `task.js stage`；寫明交棒、預答、away 三者的範圍差別。 | Task 3 |
| 決定頁：新開 `docs/03-decisions/2026-11-11-plan-handover.md`；`2026-10-19-no-unattended-gate.md` 標明「宣告離開時 gate 仍問人」那半句已被 11-03／11-05／本頁修訂、「不加 profile 常備答案」那半句仍成立；`2026-11-03-preanswered-gate.md` 與 `2026-11-06-away-queue.md` 加修訂連結。 | Task 1 (new page, index), Task 2 (10-19, 11-03, 11-06 notes) |
