---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 D stages Implementation Plan

**Goal:** 三條 TODO 照 survey 的選擇落地：交棒說法改成符合現在的行為（handover-hands-1）、有延後步驟時 land 不歸檔、由那一步的 TODO 歸檔（archive-plan-1，規則文字與 fankeel-land skill 兩處）、閒置超過 5 分鐘的 agent 改派新的並給交接檔路徑（cache-1）；加上 index `## 共用介面` 的一句：每一站的規則告訴 session，途中碰到的問題寫進報告的 `found:` 區塊。
**Architecture:** 前兩條只改 `lib/stages.js` 的規則文字（`HANDOVER_ASK` 與 land 的 `when` 條目）與 `skills/fankeel-land/SKILL.md:193-195`，各配一個讀 `preanswerRule`／`rulesFor`／skill 文字的測試。`found:` 那句放在兩個沒有每回合上限的地方：自己跑的站經 `gateReportRule` 在站開頭印一次（`scripts/task.js:863`），受控站經 `rulesFor` 只在 `controlling` 時進 brain 的 brief（`lib/render.js:801`）；不進 ALWAYS 也不進各站 `rules`，因為每回合注入量下來 survey 只剩 11 字、land 在 Task 2 後只剩 8 字。第三條在 `scripts/await.js` 加 `--resume <agent id>` 模式，gate 的 handoff 行尾加一行 `resume:`；主控規則本身（`controlRules`）不動，因為 build renderResume 在 2400 上限下只剩 16 字，且 `tests/stages.test.js:990` 逐字釘住 `Any other answer` 那行。
**Tech Stack:** Node >=22.13（`package.json` engines），`node:test` + `node:assert/strict`，無新依賴。
**Spec:** [../../../.fankeel/build/task-20261117T232931/design.md](../../../.fankeel/build/task-20261117T232931/design.md)
**Planned at:** 06785d682

spec sections（index 的 D 列與 `## 共用介面` 的 `fankeel-todo-writer` 列）：`docs/90-agent/todo/handover-hands-1.md`、`archive-plan-1.md`、`cache-1.md`、`todo-10.md`，與 `docs/90-agent/records/task-20261117T232931/survey.md` 第 31、32、37、40 行的選擇；`found:` 區塊的形狀照 A 組計畫（`2026-11-18-todo-patrol-a-task.md` Task 2：一行 `found:`，其下每個問題一條 `- ` 項目，項目裡要有 TODO id，`task.js stage` 遇到沒有 id 的項目就不換站）。

## Global Constraints

- 只改本組 owns：`lib/stages.js`、`scripts/await.js`、`skills/fankeel-land/SKILL.md`（只動 :193-195）、`skills/registry.json`（只用 `node scripts/stage-registry.js` 重產，不手改）、`tests/stages-handover-hands.test.js`、`tests/stages-archive-deferred.test.js`、`tests/await-idle-fresh.test.js`。`hooks/gate.js`、`scripts/sessions.js`、`tests/sessions-intercepts.test.js`、`lib/handoff.js` 鄰居 session 正在改，只能讀（index 第 13 行）。
- 不改 `docs/90-agent/reference/registry.md`、`subagents.md`；行號漂移由 F 組照 `node scripts/docs-check.js` 的 `moved` 行改（index `## 共用介面`）。
- 縮排 4 格、`'use strict';` 開頭、單引號，照 `lib/stages.js`／`scripts/await.js` 現有寫法；新測試檔照 `tests/await-parked.test.js` 的 fixture 樣式。
- 每回合注入上限：`tests/render.test.js:581` survey `< 2660`、land `< 2670`、其餘 `< 2640`（以 59 字的參考 root 量，profile 不設 `stage.agents`）。06785d682 量得 survey 2648、design 2576、plan 2573、build 2613、verify 2523、audit 2617、land 2612。
- 受控區塊上限：`tests/render.test.js:825` 與 `tests/stage-model-key.test.js:71` 每站 `< 2400`；06785d682 時 build renderResume 2384。受控區塊來自 `controlRules`，不含 ALWAYS 也不含各站 `rules`。
- 站的位元組預算：`tests/stages.test.js:1266` 與 `tests/stage-registry.test.js:32` 要 `prompt_bytes <= prompt_byte_budget`；`prompt_bytes` 是 `lib/stage-registry.js:30` 三種 `land.archivePlan`（含 `cited`）裡最大的那次 render，所以 `when` 條目**會**算進去。06785d682 時 land 是 2850／2850（`lib/stages.js:416`）。
- `skills/registry.json` 是 `buildRegistry` 產生的檔，`tests/stage-registry.test.js:21` 比對它；它在本組 owns（index D 列）：Task 2 改了 land 的 budget 與 `when` 後用 `node scripts/stage-registry.js` 重產、一起提交，從不手改；land 合併後主控在 main 再跑一次。
- skill 大小上限：`tests/skill-size.test.js:21` 的 `fankeel-land` 是 33400 位元組，06785d682 時 33309，只剩 91。
- brief 上限：`BRIEF_MAX` 9500（`lib/render.js:881`）；06785d682 時 `stage.agents` 全開、`model.lang` 設定下 brain brief 最大的是 build 8429。
- 釘住的字串不能動：`archived; the profile said so, no question`（`tests/archive-cited.test.js:90`、`tests/brief.test.js:405`）、`then is archived, after asking`（`tests/archive-cited.test.js:92`、`tests/stages.test.js:233`）、`A plan that chose an approach leaves a decision record behind, others a report`（`tests/stages.test.js:1250`）、`promote list goes in the gate`（`tests/archive-cited.test.js:95`）；handover 四個標籤的順序（`tests/stages-preanswer.test.js:24`）；`晚點做，記到收工清單 (Recommended)` 這個標籤（`tests/enforcement-handover.test.js:36`）；`^Before the gate, Write this stage's report to`（`tests/gate-report.test.js:88`、`:104`）；受控 design 的規則不含 `mockup`（`tests/stages.test.js:776`）；`rulesFor(undefined, null, {})` 等於 ALWAYS（`tests/stages.test.js:208`）。
- await 的 handoff 第一行不能變：`tests/await.test.js:256`、`:269` 比的是第一行結尾，`:559` 比第一行以 `PAGE_OPEN` 結尾；新增的字只能另起一行接在整段最後。
- `stalled` 那行的釘點：`tests/await-stalled.test.js:89` 比開頭 `^stalled a3f9c2 — it launched ac350022849c5b060 and`，`:127` 要有 `SendMessage`、`:128` 要有 `stop it`；失敗檔的 `next:`（`scripts/await.js:167-168`，`tests/await-stalled.test.js:94`、`:153`、`:157` 比對）不動。
- implementer 只跑自己的測試檔與本 task 寫明的相鄰測試；全套由主控在 group 提交前跑 `node scripts/suite.js --fast`。
- commit 訊息照 repo 慣例（`fix:`／`feat:` + 一行），結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`；不 push、不升版（升版在 land 時於 main 做，index 第 38 行）。

## Risks

- `found:` 那句若放進 ALWAYS 或各站 `rules`，每回合注入就超過 `tests/render.test.js:581`（survey 只剩 11 字、land 在 Task 2 後剩 8 字，那句 227 字）— Task 1 — 只放進 `gateReportRule`（站開頭一次）與 `controlling` 時的 `rulesFor`（brain brief）；步驟 6 量一次每回合注入，數字必須與上面 Global Constraints 的 06785d682 一致。
- 受控站的 brain brief 多 228 字後超過 `BRIEF_MAX` — Task 1 — build 8429 + 228 = 8657，離 9500 還有 843；`fit` 先砍 context 事實。`tests/brief*.test.js` 若有一條紅了，把 `FOUND_RULE` 換成備用短句 `Problems met go under \`found:\` in the report, one \`- \` item each with its TODO id; \`task.js stage\` refuses one with none.`（121 字）；測試只比對兩句都有的片段，不用跟著改。
- `rulesFor` 在受控站但沒有 root 時（`controlBlock` 回 null）會把那句帶進每回合注入 — Task 1 — 06785d682 所有量上限的測試在受控時都帶 root `/r`，讀 `lib/render.js:146-150` 確認；不會進量測。
- land `when` 加 49 字後 `prompt_bytes` 2899 超過 2850 的 budget — Task 2 — budget 改 2900（`lib/stages.js:416`，本組擁有），並寫明為何加；用備用尾巴時是 2893。
- land `when` 加長後超過 `tests/render.test.js:581` 的 2670 — Task 2 — 先跑 `node --test --test-name-pattern="readable preamble" tests/render.test.js` 看 land 那行；改完再跑一次，若 ≥ 2670，把尾巴換成備用的 `, bar a deferred step: its TODO archives it`（短 6 字），兩個 `when` 與測試的 regex 跟著換。
- `skills/fankeel-land/SKILL.md` 只剩 91 位元組 — Task 2 — 改寫把 :194 已在 :202-203 說過的 `(\`cited\`: deleted if nothing cites it)` 拿掉來付新的那句，淨增 88，剩 3；步驟 7 跑 `tests/skill-size.test.js` 確認。
- Task 2 改了 land 的 `prompt_bytes` 與 budget，`skills/registry.json` 不重產就讓 `tests/stage-registry.test.js:21` 紅 — Task 2 — 步驟 8 一律跑 `node scripts/stage-registry.js`，把 `skills/registry.json` 跟本 task 另兩個檔一起提交，再跑 `tests/stage-registry.test.js` 確認綠。
- `stalled` 時用 `--resume`，沒有使用者的答覆檔、也可能還沒有報告 — Task 3 — `resumeVerdict` 只在答覆檔存在時點名它，報告不存在時寫 `none written yet`（照 `parked` 那行）；`stalled` 那行叫主控在 `fresh` 時另把 commits 與 worktrees 放進新 agent 的 prompt。
- `--resume` 的 `fresh` 清掉 inflight 標記後，主控派新 brain 時 `hooks/guard.js` 另有擋法 — Task 3 — 先讀 `hooks/guard.js:55-65` 的 `AWAIT_CMD`／`awaitAgent`，確認 `await.js --resume … --session …` 只在已有一個活著的 await 等同一個 agent 時才被擋（gate 問出去時前一個 await 已經結束）。
- 新加的 `resume:` 行讓某個 await 測試比整段輸出失敗 — Task 3 — 改完跑 `node --test tests/await*.test.js`，不只跑新檔。
- `answerPath(root, data, 'plan')` 在 lap 1 的檔名不是 `plan-answer.md` — Task 3 — 先讀 `lib/handoff.js:148-168` 的 `fileFor`：lap 1 沒有數字、後綴 `-answer.md`，所以是 `<task dir>/plan-answer.md`。

## Task 1: 站開頭的規則：交棒說法寫明親手做的步驟不會等人，報告帶 found: 區塊

**Files:**
- Modify: `lib/stages.js` — `HANDOVER_ASK`（:689）插一句；`function rulesFor` 正上方（:628）新增 `FOUND_RULE`；`rulesFor` 的 `const all = …`（:641）在受控站帶 `FOUND_RULE`；`gateReportRule` 的 `return`（:655）接上 `FOUND_RULE`
- Read: `skills/fankeel-build/SKILL.md` — :195 `晚點做，記到收工清單 (Recommended)` 的原標籤，引用要一字不差
- Read: `scripts/task.js` — :856-870 `openingLines` 在站開頭印 `gateReportRule` 與 `preanswerRule` 的回傳，不改
- Read: `lib/render.js` — :146-150 `controlBlock`（沒有 root 就回 null）、:801 brain brief 經 `rulesLines` 帶 `rulesFor`，不改
- Read: `docs/90-agent/plans/2026-11-18-todo-patrol-a-task.md` — Task 2 的 `foundItems` 與 `foundRefusal`：`found:` 區塊的形狀與拒絕訊息
- Read: `tests/stages-preanswer.test.js` — :21-32 現有的 `preanswerRule` 呼叫方式
- Read: `tests/gate-report.test.js` — :86-104 `gateReportRule` 的呼叫方式與釘住的開頭
- Test: `tests/stages-handover-hands.test.js`

**Interfaces:**
- Consumes: `fankeel-todo-writer` agent（index `## 共用介面`，A 組產出）——規則以 `fankeel:fankeel-todo-writer` 稱呼它；A 組 `task.js stage` 讀報告的 `found:` 區塊、項目沒有 TODO id 就拒絕換站
- Produces: none（`preanswerRule(data) → string | null`、`gateReportRule(stage, values, file) → string | null`、`rulesFor(stage, subs, values) → string[]` 簽名不變，只有回傳文字多一句；受控站的 `rulesFor` 在 ALWAYS 之後多一條）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

survey 的選擇是只改說法（`survey.md:37`）：交棒後 build 的 hands 題由交棒代答「晚點做」，任務照常收工，所以規則要叫 plan 的報告這樣說，不再寫「build 會停在 Task N 前等你」。這段規則經 `scripts/task.js:869` 在 plan 站（無 plan 的路線則 design 站）開頭印出。

`found:` 那句是 index `## 共用介面` 給 D 的一句（todo-10，`survey.md:40`）。06785d682 量得每回合注入 survey 2648／2660、land 2612／2670（Task 2 加 49 後剩 8），而那句 227 字，ALWAYS 或各站 `rules` 都放不下。所以照 `GATE_REPORT_RULE` 已經走的路：自己跑的站在開頭印一次（`openingLines`），壓縮後丟掉這一行時，A 組的 `task.js stage` 拒絕仍擋得住，就像 hooks/gate.js 擋沒有報告的 gate；受控站的 brain 不經 `openingLines`，所以 `rulesFor` 只在 `controlling` 時把它排在 ALWAYS 之後，經 `lib/render.js:801` 進 brain brief（上限 9500，最大的 build 8429）。

1. Write the failing test. In `tests/stages-handover-hands.test.js`:

```js
'use strict';

// handover-hands-1 (survey 2026-11-18, 只改說法): after the plan-gate
// handover a `Dispatch: user` task's question takes 晚點做, so build never
// stops before it. The handover rule says so, so the plan report and the
// handover option stop promising that build waits for the user.
//
// todo-10 (survey 2026-11-18, index 共用介面): every stage's rules say a
// problem met on the way goes in the report's `found:` block — said once at
// stage entry beside the report path for a stage the session runs, and in
// the brain's rules for a controlled one; never in the per-prompt block,
// which sits at tests/render.test.js's cap.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerRule, gateReportRule, rulesFor, ALWAYS } = require('../lib/stages.js');

const FULL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const NO_PLAN = ['survey', 'design', 'build', 'verify', 'land'];

test('the handover rule says a hands task is deferred and the task still lands', () => {
    for (const data of [{ stage: 'plan', route: FULL }, { stage: 'design', route: NO_PLAN }]) {
        const rule = preanswerRule(data);
        assert.ok(rule.includes('A `Dispatch: user` task is never waited for'), rule);
        assert.ok(rule.includes('its question takes `晚點做，記到收工清單 (Recommended)`'), rule);
        assert.ok(rule.includes('a 收工清單 item and a TODO entry, and the task still lands'), rule);
        assert.ok(rule.includes('never, in the report or an option, that build stops or waits for the user before it'), rule);
    }
});

test('the hands sentence sits after the queue sentence and before the Delete: one', () => {
    const rule = preanswerRule({ stage: 'plan', route: FULL });
    const queued = rule.indexOf('are queued for the 收工清單.');
    const hands = rule.indexOf('A `Dispatch: user` task');
    const deletes = rule.indexOf('Option one\'s description lists every `Delete:` path');
    assert.ok(queued > 0 && hands > queued && deletes > hands, rule);
});

// Matched by the pieces both FOUND_RULE and its short fallback carry, so the
// fallback (Risks) needs no edit here.
function saysFound(text, label) {
    assert.match(text, /`found:`/, label);
    assert.match(text, /one `- ` item each/, label);
    assert.match(text, /TODO id/, label);
    assert.match(text, /`task\.js stage` refuses/, label);
}

test('every stage the session runs itself hears the found: rule at entry, after the report path', () => {
    for (const stage of FULL) {
        const rule = gateReportRule(stage, { 'stage.agents': [] }, '.fankeel/build/task-x/' + stage + '.md');
        assert.match(rule, /^Before the gate, Write this stage's report to `\.fankeel\/build\/task-x\//, stage);
        saysFound(rule, stage);
        assert.ok(rule.indexOf('`found:`') > rule.indexOf('refuses a gate with no report there.'), stage);
    }
});

test('every controlled stage\'s brain gets the found: rule right after ALWAYS', () => {
    for (const stage of FULL) {
        const rules = rulesFor(stage, null, { 'stage.agents': FULL });
        assert.deepEqual(rules.slice(0, ALWAYS.length), ALWAYS, stage);
        saysFound(rules[ALWAYS.length], stage);
    }
});

test('the per-prompt rules of a stage the session runs carry no found: rule — that block sits at its cap', () => {
    for (const stage of FULL) {
        for (const values of [{}, { 'stage.agents': [] }]) {
            assert.doesNotMatch(rulesFor(stage, null, values).join('\n'), /`found:`/, stage);
        }
    }
});
```

2. Run it and watch it fail.

```
node --test tests/stages-handover-hands.test.js
```

3. Write the handover sentence. In `lib/stages.js`, replace the whole `const HANDOVER_ASK = …` line (:689) with:

```js
const HANDOVER_ASK = 'This gate is the handover. Its options, in this order: `{{HANDOVER}}`, `{{EACH}}`, `{{STAY}}`, `{{PAUSE}}`. Option one hands the wheel over: every later gate and in-stage question takes its (Recommended) option, a question it cannot take is refused rather than left waiting, and push, deletions option one does not list, merge (unless `land.integration` is `merge`), launches, rule edits and edits to a file a neighbour claims are queued for the 收工清單. A `Dispatch: user` task is never waited for: its question takes `晚點做，記到收工清單 (Recommended)`, it becomes a 收工清單 item and a TODO entry, and the task still lands — the report says so, and never, in the report or an option, that build stops or waits for the user before it. Option one\'s description lists every `Delete:` path in the plan — the deletions the user approves with it, which then run unqueued; it may run past the 100-character cap to do so — or says 不刪任何檔 when the plan has none; hooks/gate.js refuses the gate while a `Delete:` path is missing from it. No other question about it.' + ANSWERED_BY;
```

   and in `lib/stages.js`, add one comment line directly above it:

```js
// handover-hands-1 (survey 2026-11-18): the wording follows the behaviour — a hands task is deferred, not waited for.
```

4. Write the found: rule. In `lib/stages.js`, directly above `function rulesFor(stage, subs, values) {` (:628), add:

```js
// todo-10 (survey 2026-11-18): a problem met mid-stage went into a report with
// a promise to file it at land, and task-20261116T202620 lost five that way.
// The report now ends with a `found:` block whose items each name a TODO id;
// `task.js stage` refuses to leave while one names none (scripts/record.js
// foundGaps). Said where no per-prompt cap reaches: once at entry beside the
// report path (gateReportRule) for a stage the session runs, and in rulesFor
// only when the stage is controlled, which is the brain's brief. The
// per-prompt block had 11 characters left at survey and 8 at land (06785d682).
const FOUND_RULE = 'A problem met on the way goes under a `found:` line in your report, one `- ` item each, ending in the TODO id it was filed as (`fankeel:fankeel-todo-writer` files one); `task.js stage` refuses to leave while an item names none.';
```

   In `lib/stages.js`, in `rulesFor`, replace the line `const all = ALWAYS.concat(on(ALWAYS_WHEN), found ? found.rules.concat(on(found.when), toBuild) : []);` (:641) with:

```js
    const all = ALWAYS.concat(on(ALWAYS_WHEN), found && controlling(found.name, v) ? [FOUND_RULE] : [], found ? found.rules.concat(on(found.when), toBuild) : []);
```

   In `lib/stages.js`, in `gateReportRule`, replace `return GATE_REPORT_RULE.split('{{HANDOFF}}').join(file);` (:655) with:

```js
    return (GATE_REPORT_RULE + ' ' + FOUND_RULE).split('{{HANDOFF}}').join(file);
```

5. Run it and watch it pass, with its neighbours.

```
node --test tests/stages-handover-hands.test.js tests/stages-preanswer.test.js tests/enforcement-handover.test.js tests/plan-handover-decision.test.js tests/gate-report.test.js tests/stages.test.js
```

6. Check the caps the found: rule must not reach, and the brief it does.

```
node --test --test-name-pattern="readable preamble|2,400-character cap" tests/render.test.js
node --test tests/stage-model-key.test.js tests/brief.test.js tests/brief-commit-rule.test.js tests/brief-task-cut.test.js tests/plugin-path.test.js
```

   The `readable preamble` lines must read what Global Constraints lists for 06785d682 (survey 2648 … land 2612): a change there means `FOUND_RULE` reached the per-prompt block. A red brief test: use the Risks fallback for `FOUND_RULE`.

7. Commit: `fix: handover says hands steps are deferred; stage entry asks for found:`.

## Task 2: 有延後步驟時 land 不歸檔，交給那一步的 TODO

**Files:**
- Modify: `lib/stages.js` — land 的 `budget`（:416）2850 → 2900；`when` 條目（:418 `land.archivePlan=true`、:420 `land.archivePlan=cited`）各加同一條例外尾巴；:419 不動
- Modify: `skills/fankeel-land/SKILL.md:193-195` — 有 `later: Task` 步驟的計畫不歸檔，那一步的 TODO 的完成條件帶 `archive.js`
- Modify: `skills/registry.json` — 產生的檔，只用 `node scripts/stage-registry.js` 重產（land 的 `prompt_bytes` 2850 → 2899、`prompt_byte_budget` 2900），不手改
- Read: `scripts/stage-registry.js` — 重產 `skills/registry.json` 的指令
- Read: `tests/archive-cited.test.js` — :86-97 釘住的三組字串
- Read: `tests/render.test.js` — :561-581 land 注入的 2670 上限與量法
- Read: `lib/stage-registry.js` — :30 `PROFILES`（含 `cited`）與 :55 `promptBytes`
- Read: `tests/skill-size.test.js` — :21 `fankeel-land` 33400
- Read: `scripts/task.js` — :898 hands 題「晚點做」寫出的 `later: Task <n> — <what>` note
- Test: `tests/stages-archive-deferred.test.js`

**Interfaces:**
- Consumes: none
- Produces: none（`rulesFor(stage, subs, values) → string[]` 不變）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

survey 的選擇：有延後的親手做步驟就不歸檔（`survey.md:31`），歸檔交給追蹤那一步的 TODO。`!land.archivePlan` 那條本來就會問，不加例外。`lib/stages.js` 放短句；較長的說法（哪種 note 算延後、TODO 要多帶什麼）放 `skills/fankeel-land/SKILL.md`，該 skill 只剩 91 位元組，所以拿掉 :194 那個 :202-203 已經講過的 `cited` 括號來付。延後步驟的記號是 `task.js note "later: Task <n> — <what>"`（`scripts/task.js:898`）；只寫 `later:` 不夠，因為預答也寫 `later: <the question> → …`（`lib/stages.js:690`）。

1. Measure the land block before touching it.

```
node --test --test-name-pattern="readable preamble" tests/render.test.js
```

   The `land` diagnostic line read 2612 at 06785d682; write down what it reads now.

2. Write the failing test. In `tests/stages-archive-deferred.test.js`:

```js
'use strict';

// archive-plan-1 (survey 2026-11-18): with land.archivePlan true or cited, a
// plan whose hands step was deferred to the 收工清單 is not archived at land;
// the TODO tracking that step archives it once the step is done. Asking
// (`land.archivePlan` unset or false) already puts the user in the loop.
// The land skill says the same at its archive step.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { rulesFor } = require('../lib/stages.js');
const { buildRegistry } = require('../lib/stage-registry.js');

const ROOT = path.join(__dirname, '..');
const land = (values) => rulesFor('land', null, values).join('\n');
const TAIL = /, unless a step is deferred: its TODO archives it/;

test('archivePlan true and cited both keep a plan with a deferred step and hand its archiving to that step\'s TODO', () => {
    for (const value of [true, 'cited']) assert.match(land({ 'land.archivePlan': value }), TAIL, String(value));
});

test('the exception rides the existing wording rather than replacing it', () => {
    assert.match(land({ 'land.archivePlan': true }), /archived; the profile said so, no question, unless a step is deferred: its TODO archives it\./);
    assert.match(land({ 'land.archivePlan': 'cited' }), /no question, unless a step is deferred: its TODO archives it; its promote list goes in the gate\./);
});

test('the asking rule carries no exception: the user is asked either way', () => {
    assert.doesNotMatch(land({}), TAIL);
    assert.doesNotMatch(land({ 'land.archivePlan': false }), TAIL);
});

test('land stays inside its byte budget with the tail, cited included', () => {
    const stage = buildRegistry(ROOT).stages.find((s) => s.name === 'land');
    assert.ok(stage.prompt_bytes <= stage.prompt_byte_budget, stage.prompt_bytes + ' of ' + stage.prompt_byte_budget);
});

test('the land skill keeps a plan with a later: Task step and puts its archive.js line in that step\'s TODO', () => {
    const skill = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-land', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    assert.ok(skill.includes('Either way the plan is then archived: no question when `land.archivePlan` is `true` or `cited`, **after asking** otherwise.'), 'the archive sentence');
    assert.ok(skill.includes('A plan with a `later: Task` step stays unarchived, and that step\'s TODO gains the `archive.js` line below in its 完成條件.'), 'the deferred-step exception');
    assert.ok(skill.includes('An unarchived plan gets read as current.'), 'the reason stays');
});
```

3. Run it and watch it fail.

```
node --test tests/stages-archive-deferred.test.js
```

4. Write the rule text. In `lib/stages.js`, replace the two `when` lines for `land.archivePlan=true` (:418) and `land.archivePlan=cited` (:420) with these, and put the comment line directly above the first:

```js
            // archive-plan-1 (survey 2026-11-18): a deferred hands step keeps the plan current; its TODO archives it. land sits 58 under tests/render.test.js's 2670, so the long form lives in skills/fankeel-land.
            { when: 'land.archivePlan=true', text: 'A plan that chose an approach leaves a decision record behind, others a report; archived; the profile said so, no question, unless a step is deferred: its TODO archives it.' },
```

   In `lib/stages.js`, the cited line:

```js
            { when: 'land.archivePlan=cited', text: 'A plan that chose an approach leaves a decision record behind, others a report; then `archive.js --cited` on the plan and its design, no question, unless a step is deferred: its TODO archives it; its promote list goes in the gate.' },
```

5. Pay for it in land's budget. In `lib/stages.js`, replace land's `budget: 2850,` (:416) with:

```js
        budget: 2900, // raised by archive-plan-1's deferred-step tail (11-18 todo patrol): land.archivePlan=cited measured 2850 of 2850 before it, 2899 after
```

6. Write the skill sentence. In `skills/fankeel-land/SKILL.md`, replace lines 193-195:

```
Either way the plan is then archived: no question when `land.archivePlan` is
`true` or `cited` (`cited`: deleted if nothing cites it), **after asking**
otherwise. An unarchived plan gets read as current.
```

   In `skills/fankeel-land/SKILL.md`, the new lines 193-196:

```md
Either way the plan is then archived: no question when `land.archivePlan` is
`true` or `cited`, **after asking** otherwise. A plan with a `later: Task`
step stays unarchived, and that step's TODO gains the `archive.js` line below
in its 完成條件. An unarchived plan gets read as current.
```

7. Run it and watch it pass, then the pinned and capped neighbours.

```
node --test tests/stages-archive-deferred.test.js tests/archive-cited.test.js tests/brief.test.js tests/stages.test.js tests/skill-size.test.js tests/skills.test.js
node --test --test-name-pattern="readable preamble" tests/render.test.js
```

   The `land` line must read under 2670 (2612 + 49 = 2661 expected). At 2670 or over, use the Risks fallback tail in both `when` lines and both regexes in the test file. `tests/skill-size.test.js` must pass with 3 bytes to spare (33397 of 33400).

8. Regenerate the registry. land's `prompt_bytes` and budget changed, so `tests/stage-registry.test.js:21` is red until `skills/registry.json` is rebuilt. Run both, always:

```
node scripts/stage-registry.js
node --test tests/stage-registry.test.js
```

   Add `skills/registry.json` to this commit with `lib/stages.js` and `skills/fankeel-land/SKILL.md`; never edit it by hand.

9. Commit `lib/stages.js`, `skills/fankeel-land/SKILL.md`, `skills/registry.json` and `tests/stages-archive-deferred.test.js`: `fix: land keeps a plan with a deferred step; its TODO archives it`.

## Task 3: 閒置超過 5 分鐘的 agent 改派新的

**Files:**
- Modify: `scripts/await.js` — `--resume <agent id>` 模式（`resumeVerdict`）、handoff 輸出尾端的 `resume:` 行（`resumeLine`）、`USAGE` 與 `parseArgs`、`lineFor` 的 `stalled` 行（:205-208）改成先跑 `--resume`
- Read: `tests/await-stalled.test.js` — :85-94、:122-129、:149-160 對 `stalled` 行與失敗檔 `next:` 的比對
- Read: `lib/handoff.js` — `handoffPath`、`answerPath`、`fileFor`（:148-168）與 `withCheckout`，只呼叫不改
- Read: `lib/registry.js` — `clearInflight`（:1374）、`readSession`、`inflights`
- Read: `lib/render.js` — TODO 原本點名的主控規則所在；本 task 不改它，理由見下
- Read: `lib/detail.js` — `transcriptOf`（:842）
- Read: `lib/usage.js` — `sessionDirOf`（:181）
- Read: `hooks/guard.js` — :55-65 `AWAIT_CMD`／`awaitAgent`，確認 `--resume` 不被當成第二個 await 擋掉
- Read: `tests/await-parked.test.js` — :31-55 transcript fixture 的擺法
- Test: `tests/await-idle-fresh.test.js`

**Interfaces:**
- Consumes: `handoffPath(root, data, stage)`、`answerPath(root, data, stage)`（`lib/handoff.js`），`registry.clearInflight(root, sessionId, agentId)`，`transcriptOf(configDir, sessionId)`，`sessionDirOf(transcriptPath)`
- Produces: `node scripts/await.js --resume <agent id> --session <id> [--root <dir>]` 印一行：`send <id> — idle <n>s, inside the 5-minute cache: SendMessage it as your rules say.`、`send <id> — its transcript is not on disk, so how long it has idled is unknown: SendMessage it as your rules say.`，或 `fresh <id> — idle <n>s, past the 5-minute cache: … dispatch a fresh \`fankeel:fankeel-brain\`, prompt \`<stage>\` plus \`Your last report: <handoff | none written yet>.[ The user's answer is in <answer>.]\`, then run await as your rules say.`（答覆檔存在才有方括號那段）；`stalled` 行改說先跑 `--resume`；`module.exports` 加 `resumeVerdict`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

survey 的選擇：閒置超過 5 分鐘就改派新的 agent 並給交接檔路徑（`survey.md:32`）。TODO 寫的是改 `lib/render.js` 主控規則，但受控區塊在上限邊緣、`Any other answer` 那行被逐字釘住，所以改由 await.js 的 handoff 行告訴主控：gate 之後要 SendMessage 這個 agent 前，先跑 `--resume`。gate 問出去時 hooks/gate.js 已清掉標記，所以 `--resume` 直接收 agent id，不讀 inflight。`stalled` 那行（:205-208）本來叫主控直接 SendMessage 一次，那個 agent 已經安靜好幾分鐘，是同一個快取問題，所以也改成先跑 `--resume`：`send` 照舊 SendMessage 一次，`fresh` 就停掉它、派新的，prompt 另帶 commits 與 worktrees。subagent／背景 shell 回來後的續派不經 await.js 的任何一行，留給 land 時新開的 TODO（Coverage）。

1. Write the failing test. In `tests/await-idle-fresh.test.js`:

```js
'use strict';

// cache-1 (survey 2026-11-18): an agent idle past five minutes is not resumed
// by SendMessage — the prompt cache has expired, and the resume writes its
// whole context into it again (bae6cf91: ten agents, up to 2.7 times over).
// `await.js --resume <id>` says `send` inside the five minutes and `fresh`
// past them, and a gate's handoff line says to run it before resuming.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { main: awaitMain, lineFor } = require('../scripts/await.js');
const registry = require('../lib/registry.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000c1';
const AGENT = 'a7c1e0';
const MARK = { stage: 'plan', at: 1, agentId: AGENT };

let n = 0;
function session({ idleMs, inflight = MARK } = {}) {
    const slug = 'F--c' + (++n);
    const root = tmp('fankeel-await-fresh-root-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({ active: true, stage: 'plan', started: '2026-11-18T10:00:00.000Z',
        moves: [['plan', 1]], ...(inflight ? { inflight } : {}) }));
    const config = tmp('fankeel-await-fresh-config-');
    const project = path.join(config, 'projects', slug);
    fs.mkdirSync(path.join(project, SID, 'subagents'), { recursive: true });
    fs.writeFileSync(path.join(project, SID + '.jsonl'), 'x\n');
    if (idleMs !== undefined) {
        const own = path.join(project, SID, 'subagents', 'agent-' + AGENT + '.jsonl');
        fs.writeFileSync(own, JSON.stringify({ type: 'user', message: { content: 'plan' } }) + '\n');
        const t = (Date.now() - idleMs) / 1000;
        fs.utimesSync(own, t, t);
    }
    return { root, env: { CLAUDE_CONFIG_DIR: config }, task: path.join(root, '.fankeel', 'build', 'task-20261118T100000').replace(/\\/g, '/') };
}
const marked = (g) => registry.inflights(registry.readSession(g.root, SID)).some((m) => m.agentId === AGENT);

test('inside five minutes --resume says send and leaves the mark', async () => {
    const g = session({ idleMs: 60 * 1000 });
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.equal(out.code, undefined);
    assert.match(out.text, /^send a7c1e0 — idle \d+s, inside the 5-minute cache: SendMessage it as your rules say\.$/, out.text);
    assert.ok(marked(g), 'a resumed agent keeps its mark');
});

test('past five minutes --resume says fresh, names the report and the answer, and clears the mark', async () => {
    const g = session({ idleMs: 10 * 60 * 1000 });
    fs.mkdirSync(g.task, { recursive: true });
    fs.writeFileSync(path.join(g.task, 'plan.md'), 'report\n');
    fs.writeFileSync(path.join(g.task, 'plan-answer.md'), 'answer\n');
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.match(out.text, /^fresh a7c1e0 — idle \d+s, past the 5-minute cache: /, out.text);
    assert.ok(out.text.includes('Do not SendMessage it; dispatch a fresh `fankeel:fankeel-brain`, prompt `plan` plus `Your last report: ' + g.task + '/plan.md. The user\'s answer is in ' + g.task + '/plan-answer.md.`'), out.text);
    assert.ok(!marked(g), 'the idle agent\'s mark is gone, so the controller may dispatch another');
});

test('past five minutes with no report and no answer on disk, fresh says none written yet and names no answer', async () => {
    const g = session({ idleMs: 10 * 60 * 1000 });
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.ok(out.text.includes('prompt `plan` plus `Your last report: none written yet.`, then run await as your rules say.'), out.text);
    assert.doesNotMatch(out.text, /answer is in/);
});

test('the stalled line has the controller run --resume before its one SendMessage', () => {
    const text = lineFor('stalled', { agentId: 'abrain', session: SID, waiting: ['ac35'], worktrees: ['F:/r/.claude/worktrees/agent-ac35'], idleMs: 180000 });
    assert.match(text, /^stalled abrain — it launched ac35 and says it waits, but nothing was written for 3 minutes\. Run `node .*\/scripts\/await\.js --resume abrain --session aaaaaaaa-0000-4000-8000-0000000000c1` first: on `send`, SendMessage it once to resume and run await again; on `fresh`, stop it and dispatch the fresh one it names, its prompt also listing the commits since this stage began and the uncommitted worktrees below;/, text);
    assert.match(text, / stalled a second time: stop it and dispatch a fresh one whose prompt lists the commits since this stage began and the uncommitted worktrees: F:\/r\/\.claude\/worktrees\/agent-ac35\.$/, text);
});

test('an agent with no transcript on disk is resumed as before', async () => {
    const g = session({});
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.equal(out.text, 'send a7c1e0 — its transcript is not on disk, so how long it has idled is unknown: SendMessage it as your rules say.');
});

test('a gate handoff ends with the resume line naming the agent; its first line is unchanged', async () => {
    const g = session({ idleMs: 1000 });
    fs.mkdirSync(g.task, { recursive: true });
    fs.writeFileSync(path.join(g.task, 'plan.md'), 'report\n');
    const out = await awaitMain(['--session', SID, '--root', g.root, '--timeout', '2'], g.env);
    const lines = out.text.split('\n');
    assert.match(lines[0], /^handoff .*\/plan\.md — print this path and ask its gate/, out.text);
    assert.match(lines[lines.length - 1], /^resume: before any SendMessage to a7c1e0 after this gate, run `node .*\/scripts\/await\.js --resume a7c1e0 --session aaaaaaaa-0000-4000-8000-0000000000c1` and do what its line says\.$/, out.text);
});

test('a handoff with no agent to name has no resume line', async () => {
    const g = session({ inflight: null });
    fs.mkdirSync(g.task, { recursive: true });
    fs.writeFileSync(path.join(g.task, 'plan.md'), 'report\n');
    const out = await awaitMain(['--session', SID, '--root', g.root, '--timeout', '2'], g.env);
    assert.match(out.text, /^handoff /, out.text);
    assert.doesNotMatch(out.text, /\nresume: /);
});

test('--resume with no such session exits 1', async () => {
    const g = session({});
    const out = await awaitMain(['--resume', AGENT, '--session', 'bbbbbbbb-0000-4000-8000-000000000000', '--root', g.root], g.env);
    assert.equal(out.code, 1);
    assert.match(out.text, /^await\.js: no session bbbbbbbb/);
});
```

2. Run it and watch it fail.

```
node --test tests/await-idle-fresh.test.js
```

3. Write the minimal implementation, in `scripts/await.js`.

   In `scripts/await.js`, add `handoffPath` to the `lib/handoff.js` require (line 26), so it reads:

```js
const { answerPath, handoffPath, awaitHandoff, newestCommit, launched, waiterOf, handedBack, wokenAndStopped, workflowOf, readGate, withCheckout, markFiles } = require('../lib/handoff.js');
```

   In `scripts/await.js`, replace `USAGE` and `COMMIT_SCRIPT` (lines 36-37) with:

```js
const USAGE = 'await.js: usage: await.js --session <id> [--root <dir>] [--since <file>] [--idle <seconds>] [--timeout <seconds>] [--park <seconds>] [--agent <id>] | await.js --resume <agent id> --session <id> [--root <dir>]';
const COMMIT_SCRIPT = path.join(__dirname, 'commit.js').replace(/\\/g, '/');
const AWAIT_SCRIPT = path.join(__dirname, 'await.js').replace(/\\/g, '/');
// cache-1 (survey 2026-11-18): the prompt cache lives five minutes. A
// SendMessage to an agent idle longer writes its whole context into the
// cache again — bae6cf91 had ten agents do it, up to 2.7 times over — so past
// this a fresh dispatch with the handoff path is the cheaper resume.
const FRESH_AFTER_MS = 5 * 60 * 1000;
```

   In `scripts/await.js`, in `parseArgs`, replace the `options:` line (line 55) with:

```js
            options: { session: { type: 'string' }, root: { type: 'string' }, since: { type: 'string' }, agent: { type: 'string' }, idle: { type: 'string' }, timeout: { type: 'string' }, park: { type: 'string' }, resume: { type: 'string' } },
```

   In `scripts/await.js`, directly above `function main(argv, env) {`, add:

```js
// cache-1: `--resume <id>`, run by the controller before it SendMessages an
// agent a gate's answer. The agent's own transcript is its last sign of life;
// the mark is not read, because hooks/gate.js clears it once the gate is
// asked. Inside FRESH_AFTER_MS: `send`. Past it: `fresh`, the mark cleared so
// the controller's rules let it dispatch another, and the line names the
// last report and the answer file the fresh brain is to read.
function resumeVerdict(opts, env, now = Date.now()) {
    const root = opts.root ? registry.resolveRoot(opts.root) : registry.rootFor({ cwd: process.cwd() });
    const data = withCheckout(root, registry.readSession(root, opts.session), registry.launchRoot());
    if (!data) return { text: 'await.js: no session ' + opts.session + ' under ' + root, code: 1 };
    const id = opts.resume;
    const dir = sessionDirOf(transcriptOf(data.configDir || configDirOf(env), opts.session));
    let last = null;
    if (dir) {
        try { last = fs.statSync(path.join(dir, 'subagents', 'agent-' + id + '.jsonl')).mtimeMs; } catch (e) { /* not on disk */ }
    }
    if (last === null) return { text: 'send ' + id + ' — its transcript is not on disk, so how long it has idled is unknown: SendMessage it as your rules say.' };
    const idle = Math.max(0, Math.round((now - last) / 1000));
    if (now - last < FRESH_AFTER_MS) return { text: 'send ' + id + ' — idle ' + idle + 's, inside the 5-minute cache: SendMessage it as your rules say.' };
    registry.clearInflight(root, opts.session, id);
    const posix = (p) => String(p).replace(/\\/g, '/');
    // A stalled agent (lineFor) has no gate answer and may have no report yet.
    const report = handoffPath(root, data, data.stage);
    const answer = answerPath(root, data, data.stage);
    return {
        text: 'fresh ' + id + ' — idle ' + idle + 's, past the 5-minute cache: a SendMessage would write its whole context into the cache again.'
            + ' Do not SendMessage it; dispatch a fresh `fankeel:fankeel-brain`, prompt `' + data.stage + '` plus `Your last report: '
            + (fs.existsSync(report) ? posix(report) : 'none written yet') + '.'
            + (fs.existsSync(answer) ? ' The user\'s answer is in ' + posix(answer) + '.' : '') + '`, then run await as your rules say.',
    };
}

// cache-1: the gate's answer may come long after this line, so the line says
// now how that agent is to be resumed then. A group brain's report or a
// workflow hand-over asks no gate; an agent nobody can name gets nothing.
function resumeLine(o) {
    if (!o.agentId || Number.isInteger(o.group) || workflowOf(o.handoff)) return '';
    return '\nresume: before any SendMessage to ' + o.agentId + ' after this gate, run `node ' + AWAIT_SCRIPT + ' --resume ' + o.agentId + ' --session ' + o.session + '` and do what its line says.';
}

```

   In `scripts/await.js`, in `lineFor`, replace the `stalled` return (lines 205-208) with:

```js
    if (state === 'stalled') return tag + 'stalled ' + (o.agentId || '?') + ' — it launched ' + (o.waiting || []).join(', ')
        + ' and says it waits, but nothing was written for ' + Math.round(o.idleMs / 60000) + ' minutes.'
        // cache-1: the agent has been quiet for minutes, so the same cache question as a gate's answer.
        + ' Run `node ' + AWAIT_SCRIPT + ' --resume ' + (o.agentId || '?') + ' --session ' + o.session + '` first: on `send`, SendMessage it once to resume and run await again;'
        + ' on `fresh`, stop it and dispatch the fresh one it names, its prompt also listing the commits since this stage began and the uncommitted worktrees below;'
        + ' stalled a second time: stop it and dispatch a fresh one whose prompt lists the commits since this stage began and the uncommitted worktrees: '
        + ((o.worktrees || []).join(', ') || 'none') + '.';
```

   In `scripts/await.js`, in `main`, directly after `if (!opts) return Promise.resolve({ text: USAGE, code: 2 });`, add:

```js
    if (opts.resume) return Promise.resolve(resumeVerdict(opts, env || process.env));
```

   In `scripts/await.js`, in `main`, replace the final handoff return (the `Promise.all([questionsLine(o), pageLine(o)])` block) with:

```js
        return Promise.all([questionsLine(o), pageLine(o)]).then(([questions, page]) => ({
            text: line + (questions.startsWith('\nquestions: ') ? QUESTIONS_SAID : '') + (page ? PAGE_OPEN : '') + page + questions + resumeLine(o),
        }));
```

   In `scripts/await.js`, replace the `module.exports` line with:

```js
module.exports = { main, already, questionsLine, lineFor, resumeVerdict };
```

4. Run it and watch it pass, then every await test.

```
node --test tests/await-idle-fresh.test.js
node --test tests/await*.test.js
```

5. Commit: `feat: await --resume dispatches fresh past the 5-minute cache`.

## Coverage

| promise | task |
|---|---|
| handover-hands-1：所選做法寫進 lib/stages.js 的交棒文字（與 plan 站對使用者的說明）；survey 選 (a) 只改說法 | Task 1 |
| handover-hands-1 (b) 的 hooks/gate.js 測試 | struck — survey 選 (a)，(b) 不做；hooks/gate.js 也是鄰居正在改的檔 |
| index 共用介面 `fankeel-todo-writer` 列：D 在 lib/stages.js 的各站規則加一句「碰到問題寫進報告的 `found:` 區塊」 | Task 1 |
| archive-plan-1：規則文字（lib/stages.js 的 land when 條目）寫明有延後步驟就不歸檔 | Task 2 |
| archive-plan-1：fankeel-land skill 寫明同一做法、TODO 含歸檔條件（:193-195） | Task 2 |
| archive-plan-1：有測試顯示有延後步驟時 land 不歸檔 | Task 2（規則與 skill 文字；擋下 `archive.js` 的行為不在本組，見 notes） |
| cache-1：續派前看閒置時間，過 5 分鐘就新派並給 handoff 路徑（scripts/await.js） | Task 3 |
| cache-1：`stalled` 行（scripts/await.js:205-208）不再直接叫主控 SendMessage，先跑 `--resume` | Task 3 |
| cache-1：subagent／背景 shell 回來後的閒置續派，與 lib/render.js 主控規則 | struck — land 時新開一條 TODO 追蹤（量到的重寫 5/7、3/7 出在這兩條路；主控區塊在 2400 上限邊緣、`Any other answer` 被 `tests/stages.test.js:990` 逐字釘住）；見 notes |
| cache-1 完成條件：conversation.js --rewrites 在改後的 session 上，等使用者答關卡造成的重寫為 0 | struck — 只能在改後的真實 session 上量，build 內無法驗；見 notes |
| design.md §1–§3 與 Approach 的 Pane／spend 各列 | struck — H、I 組的範圍，不在 D 列 |
