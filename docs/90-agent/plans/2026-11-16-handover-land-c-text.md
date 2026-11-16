---
status: design-intent
last_verified: 2026-11-16
---

# 交棒任務在 profile 下自己走完 land — C 組：說明文字與決策頁 Implementation Plan

**Goal:** 讓 hook、注入規則、`task.js` 說明、land skill 與決策頁說的話，和 A、B 兩組改完的行為一致：人開過口時不再說「人不在」，land 的合併照 `land.integration`，合併後由 `land.js release` 測、放鎖，並記下「人當下的話 > profile > 交棒預答 > hook 預設」與兩個例外。
**Architecture:** 只改文字與一頁新的決策紀錄，不改任何判斷。`hooks/wrap-up.js`、`hooks/gate.js` 各加一個小函式比較 `spokeAt` 與 `handoverAt`，只換拒絕的開頭句；`lib/stages.js` 的 `PREANSWER_HOLD`、`AWAY_RULE` 與 `scripts/task.js` 的 usage 改一句；land SKILL.md 改 worktree 順序並加 `**Handed over.**` 段；決策頁引用 `## 共用介面` 的形狀，不引用 B 會變動的行號。
**Tech Stack:** Node.js `>=22.13`（`package.json` engines），`node:test`，沒有任何依賴套件。
**Spec:** [../../../.fankeel/build/task-20261116T080406/design.md](../../../.fankeel/build/task-20261116T080406/design.md)
**Planned at:** 5f8b4397f

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`，也沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md:8-10`。`node F:/ymlab/fankeel-dist/scripts/map.js` 在 HEAD 5f8b4397f 產生 `.fankeel/map.md`：決策頁歸 `docs/03-decisions`（role decision），索引是 `docs/README.md`，plan 歸 `docs/90-agent/plans`。
- 不加依賴：`package.json` 沒有 `dependencies`／`devDependencies`，engines `node >=22.13`。
- 全套測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（`package.json` 的 `test`）；快速層是 `test:fast`，多 `--test-skip-pattern=@slow`。implementer 只跑自己的測試檔：`node --test tests/<檔名>.test.js`。
- 每個 hook 在每條路徑都 exit 0，包括自己出錯時（`CONTRIBUTING.md` 的 Hooks 列，`hooks/wrap-up.js:17-18`）。
- `lib/` 不 require `scripts/` 或 `hooks/`，只能反過來（`CONTRIBUTING.md` 的 Core logic 列）。
- 新測試檔要先 `git add`，`tests/source.test.js` 才看得到（`CONTRIBUTING.md` 的 Tests 列）。
- 縮排照檔案現有的：`hooks/`、`lib/`、`scripts/` 與新測試檔用 4 個空白。
- commit 標題 `type: what changed, under 60 characters`（`tests/skills.test.js:915` 釘的 land skill 規則）；升版不在任何一組，land 時在 main 合併後做（索引 :35）。
- land skill 的位元組上限：`tests/skill-size.test.js:21` 的 `'fankeel-land': 30600`，現在 30503 bytes；照 Task 2 的文字改完量得 32069 bytes。
- land skill 已被釘住、必須留著的句子：`tests/worktree-land-order.test.js:27-31`（`merge: main into fk/<id8> before landing`…`no script checks it.`、`No active entry for this session`、`task.js land` reads the worktree's suite record…、frontmatter `last_verified: 2026-11-16`）；`:56-63` 的 `**Merge:**` 段不動。
- 「人不在」的舊說法在沒有較晚 `spokeAt` 時仍被釘住：`tests/wrap-up-away.test.js:50`（`The user is away \(the plan-gate handover\), so do not ask them`）、`:62`（`` The user is away \(`task\.js away`\) ``）、`tests/away-stops.test.js:72`（`the user is away \(the plan-gate handover\), so this question is not asked`）。
- `lib/stages.js` 已被釘住的句子：`tests/stages-preanswer.test.js:82`（`denied and queued`）、`:85`（``after the plan-gate handover or `task\.js away` they are denied and queued for the 收工清單``）、`:86`、`:93`（``a path the handover question listed under `Delete:` runs; any other delete is still queued``）；`tests/away-sim.test.js:181-187`（`anything else is refused by hooks/gate.js`、`task.js note "later: `、`a file a neighbour claims`、`any other question is refused rather than left waiting`）。
- 決策頁規則（`lib/plain.js`）：frontmatter `status: decision` 與 `last_verified`；第一段以 `一句話` 開頭（:17）；三個標題 `## 決定`、`## 為什麼`、`## 放棄了什麼`（:18）；一句最寬 160 欄，CJK 一字算兩欄（:12），code span 不算；code span 外不放 7-40 位的十六進位碼、`Task N`；不用 `值得注意的是` 一類開頭。另過 `scripts/docs-check.js` 的 `checkFile(ROOT, rel, 'decision')`。
- `docs/03-decisions/2026-11-11-plan-handover.md` 的 frontmatter 仍是 `last_verified: 2026-11-11`（`tests/plan-handover-decision.test.js:18` 釘住），`docs/README.md` 仍恰好提到它兩次（:49）。
- `scripts/task.js` 有 2208 行，超過 `READ_CAP` 1500，所以 Modify 寫成行範圍。

## Risks

- A 組印出的字和 `## 共用介面` 不同 — Task 2、Task 3 — 動手前若 A 已合進這個分支，先 `grep -n "released land.lock\|not cleaning while away\|then run the same land.js merge again\|proved: " scripts/land.js`；字不同就停下回報索引有誤，不自己改引文。
- `tests/skill-size.test.js` 與 `docs/README.md` 已在索引 C 列的 `owns` — Task 2、Task 3 — 兩個都是這兩個任務過全套 suite 必改的檔（land skill 長到 32069 bytes 超過 30600；新決策頁要進索引）；已定案，不需再改索引。
- `docs/01-guide/development.md:410-416` 仍寫舊的合併後順序（在 main 跑 npm test、「records nothing」）— Task 2 — 那頁屬索引 `D guide` 列，由 D 組在 C 之後照 Task 2 的新順序改寫；本組不動它，也不列進 Files。
- B 組改 `lib/guard.js` 後行號會動 — Task 3 — 決策頁只寫檔名與函式名（`landAllows`、`PROFILE_KEY`），不寫 `lib/guard.js:<行>`。
- `checkFile` 對決策頁裡的路徑做存在檢查 — Task 3 — 頁裡只用已追蹤的路徑（`hooks/wrap-up.js`、`hooks/gate.js`、`lib/guard.js`、`scripts/version.js`、`scripts/suite.js`）；`.fankeel/land.lock` 這類沒追蹤的路徑不寫進決策頁。
- `hooks/gate.js` 的拒絕開頭改了以後，別的測試釘的是沒有 `spokeAt` 的情境 — Task 1 — 先跑 `node --test tests/away-stops.test.js tests/wrap-up-away.test.js tests/stages-preanswer.test.js tests/away-sim.test.js` 確認原本是綠的，改完再跑一次。

## Task 1: 人開過口後，hook 與注入規則照實說

wrap-up 與 gate 在 `spokeAt` 晚於 `handoverAt` 時不說「The user is away」，改說交棒仍在、照 (Recommended) 走；`lib/stages.js` 的 `PREANSWER_HOLD` 與 `AWAY_RULE` 說 land 的合併照 `land.integration`。

**Files:**
- Modify: `hooks/wrap-up.js` — 新函式 `spokeSinceHandover`，`:54-60` 的拒絕依它換開頭句
- Modify: `hooks/gate.js:287-305` — 新函式 `spokeSinceHandover`，`awayMiss`（`:293-296`）的 `head` 依它換
- Modify: `lib/stages.js:674-683` — `PREANSWER_HOLD`（:676）的 land 合併那句、`AWAY_RULE`（:680）的 merge
- Read: `hooks/inject.js` — :414 寫 `spokeAt = Date.now()`（數字，毫秒）
- Read: `lib/stop.js` — :112-121 `inHandover` 用同一個比較（`spokeAt >= since`）
- Read: `lib/registry.js` — `handedOver(data)`，`hooks/wrap-up.js:34`、`hooks/gate.js:295` 已在用
- Read: `tests/wrap-up-away.test.js` — 夾具寫法，:50、:62 釘的舊句
- Read: `tests/away-stops.test.js` — gate 夾具寫法（:24-42），:72 釘的舊句
- Read: `tests/stages-preanswer.test.js` — :77-96 釘的句子
- Read: `tests/away-sim.test.js` — :179-188 釘的句子
- Test: `tests/wrap-up-spoke.test.js`

**Interfaces:**
- Consumes: `lib/guard.js` 既有的 `awayInForce(data) → boolean`（兩個 hook 已 import，行為不變）
- Produces: none（`spokeSinceHandover(mine) → boolean` 是各 hook 內部函式，不匯出）

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:494)

1. Write the failing test. 在 `tests/wrap-up-spoke.test.js` 寫：

```js
'use strict';
// docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §5 item 8:
// after the plan-gate handover a user who has spoken since (spokeAt, written
// by hooks/inject.js:414) is not "away" — but handoverAt still holds, so the
// refusal says the handover is in force and the (Recommended) option is
// taken. With no later spokeAt the wording stays the one
// tests/wrap-up-away.test.js and tests/away-stops.test.js pin. The injected
// pre-answer and away rules say land's merge follows land.integration.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000f8';
const AT = '2026-11-13T03:00:00.000Z';
const PRE = { answers: { build: 'Recommended', verify: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const LATER = Date.parse(AT) + 60 * 1000;
const EARLIER = Date.parse(AT) - 60 * 1000;
const DECISION = { recap: 'done', ask: 'Which fix first?', actions: [{ label: 'Fix 1' }] };
const ROUTE = ['plan', 'build', 'verify', 'land'];

function seed(over) {
    const root = tmp('fankeel-wrap-up-spoke-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', claims: [], stage: 'build', route: ROUTE, active: true,
        started: '2026-10-23T00:00:00.000Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    return root;
}

function hook(file, root, tool, input) {
    const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', file)], {
        input: JSON.stringify({ session_id: SID, cwd: root, hook_event_name: 'PreToolUse', tool_name: tool, tool_input: input }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
    }).trim();
    return out ? JSON.parse(out).hookSpecificOutput : null;
}
const wrapUp = (root) => hook('wrap-up.js', root, 'mcp__ccd_turn__wrap_up', DECISION);
const ask = (root) => hook('gate.js', root, 'AskUserQuestion', {
    questions: [{ question: '用哪個 port？', header: 'port', multiSelect: false, options: [{ label: '3000', description: 'd' }, { label: '8080', description: 'd' }] }],
});

test('wrap-up: a user who spoke after the handover is not called away; the handover is in force', () => {
    const out = wrapUp(seed({ handoverAt: AT, preanswer: PRE, spokeAt: LATER }));
    assert.equal(out.permissionDecision, 'deny');
    const reason = out.permissionDecisionReason;
    assert.doesNotMatch(reason, /The user is away/);
    assert.match(reason, /The plan-gate handover is in force — the user has spoken since, and only a new task or `task\.js down` lifts it/);
    assert.match(reason, /\(Recommended\)/);
    assert.match(reason, /note "later: <the question> → <the option taken>" --session aaaaaaaa-0000-4000-8000-0000000000f8/);
    assert.doesNotMatch(reason, /Put the question to the user/);
});

test('wrap-up: a spokeAt from before the handover keeps the away wording', () => {
    const out = wrapUp(seed({ handoverAt: AT, preanswer: PRE, spokeAt: EARLIER }));
    assert.match(out.permissionDecisionReason, /The user is away \(the plan-gate handover\), so do not ask them/);
});

test('gate: a question refused after the user spoke says the handover is in force, not that they are away', () => {
    const out = ask(seed({ handoverAt: AT, preanswer: PRE, spokeAt: LATER }));
    assert.equal(out.permissionDecision, 'deny');
    const reason = out.permissionDecisionReason;
    assert.doesNotMatch(reason, /the user is away/);
    assert.match(reason, /^fankeel: the plan-gate handover is in force — the user has spoken since, and only a new task or `task\.js down` lifts it — so this question is not asked\. /);
    assert.match(reason, /note "later: /);
});

test('gate: with no later spokeAt the refusal is the away one', () => {
    const out = ask(seed({ handoverAt: AT, preanswer: PRE, spokeAt: EARLIER }));
    assert.match(out.permissionDecisionReason, /the user is away \(the plan-gate handover\), so this question is not asked/);
});

test('the pre-answer and away rules say land\'s merge follows land.integration', () => {
    const { preanswerRule, awayRule } = require('../lib/stages.js');
    const hold = preanswerRule({ stage: 'build', route: ROUTE, preanswer: { answers: { build: 'Recommended' } } });
    assert.doesNotMatch(hold, /Git push, deletions, land's merge/);
    assert.match(hold, /Land's merge follows the profile's `land\.integration`: `merge` lets `land\.js merge` and `git merge main` into the branch run at land/);
    assert.match(hold, /this task's own `land\.js clean --session <id>` once it proves the merge is in main/);
    assert.match(hold, /after the plan-gate handover or `task\.js away` they are denied and queued for the 收工清單/);
    const away = awayRule('task.js', 's1');
    assert.match(away, /merge \(except `land\.js merge` and `git merge main` at land under `land\.integration: merge`\)/);
    assert.match(away, /denied and queued/);
});
```

2. Run it and watch it fail:

```
node --test tests/wrap-up-spoke.test.js
```

預期：第一、三、五條紅（訊息仍是 `The user is away`／`the user is away`，`PREANSWER_HOLD` 仍是 `Git push, deletions, land's merge`）；第二、四條綠。

3. Write the minimal implementation. 在 `hooks/wrap-up.js`，`awayWhy` 之後（:37 之後）加：

```js
// handover-profile-priority §5 item 8: a user who spoke after the handover
// (spokeAt, hooks/inject.js) is not away, yet handoverAt still holds — only a
// new task or `task.js down` clears it (docs/03-decisions/2026-11-11-plan-handover.md)
// — so the words change and the rule does not.
function spokeSinceHandover(mine) {
    const at = Date.parse(mine && mine.handoverAt);
    return Number.isFinite(at) && Number.isFinite(mine.spokeAt) && mine.spokeAt > at;
}
```

同一個檔 `hooks/wrap-up.js`，把 `main` 裡 `if (why) {` 那一段（:54-60）換成：

```js
    if (why) {
        const lead = why === 'the plan-gate handover' && spokeSinceHandover(mine)
            ? 'The plan-gate handover is in force — the user has spoken since, and only a new task or `task.js down` lifts it — so do not ask with AskUserQuestion or anywhere else: '
            : 'The user is away (' + why + '), so do not ask them, with AskUserQuestion or anywhere else: ';
        refuse(HEAD + lead + 'take the option you would recommend — the one you would mark (Recommended) — run `node ' + TASK_SCRIPT
            + ' note "later: <the question> → <the option taken>" --session ' + payload.session_id
            + '` so it is on the 收工清單, carry on, and call wrap_up again with the recap alone.', 'away-wrap-up');
        return;
    }
```

在 `hooks/gate.js`，把 `const TASK_SCRIPT = …` 之後的 `awayMiss` 開頭（:293-296，到 `const head = …;` 為止）換成：

```js
// handover-profile-priority §5 item 8: after the handover a user who has
// spoken (spokeAt, hooks/inject.js) is not away, yet handoverAt still holds —
// only a new task or `task.js down` clears it — so the words change and the
// rule does not.
function spokeSinceHandover(mine) {
    const at = Date.parse(mine && mine.handoverAt);
    return Number.isFinite(at) && Number.isFinite(mine.spokeAt) && mine.spokeAt > at;
}
function awayMiss(mine, questions, file, sessionId) {
    if (!awayInForce(mine)) return null;
    const handed = registry.handedOver(mine);
    const why = handed ? 'the plan-gate handover' : '`task.js away`';
    const head = handed && spokeSinceHandover(mine)
        ? 'fankeel: the plan-gate handover is in force — the user has spoken since, and only a new task or `task.js down` lifts it — so this question is not asked. '
        : 'fankeel: the user is away (' + why + '), so this question is not asked — nobody would answer it. ';
```

`awayMiss` 其餘（`if (isGate(…`起）不動。

在 `lib/stages.js`，把 :676 的 `PREANSWER_HOLD` 整行換成：

```js
const PREANSWER_HOLD = 'Pre-answered: this gate takes {{TAKES}} (task.js preanswer). Write the report and the gate as always, `(Recommended)` on exactly one option; hooks/gate.js answers it only when the gate asked is the report\'s `json gate` block — after the plan-gate handover or `task.js away` any other gate is refused, otherwise the user is asked, as with no option, or more than one, marked `(Recommended)`. Git push, deletions, launching programs (Start-Process, start, COM, Office) and edits to a file a neighbour claims: after the plan-gate handover or `task.js away` they are denied and queued for the 收工清單 (a path the handover question listed under `Delete:` runs; any other delete is still queued) — skip them and carry on; otherwise they stop at a permission prompt. Land\'s merge follows the profile\'s `land.integration`: `merge` lets `land.js merge` and `git merge main` into the branch run at land, and, after the handover or `task.js away`, this task\'s own `land.js clean --session <id>` once it proves the merge is in main; no answer, or another one, and the merge is queued like the rest. A means the spec and plan do not name — a new tool, a new file type — is not used: ask with AskUserQuestion mid-stage; after the handover or `task.js away` a single question with exactly one `(Recommended)` option is answered with it, and anything else is refused by hooks/gate.js — take the option you would recommend, record it with `task.js note "later: <the question> → <the option taken>"` for the 收工清單, and carry on. Under a stage agent, put this paragraph in its prompt.';
```

同一個檔 `lib/stages.js`，把 :680 的 `AWAY_RULE` 整行換成：

```js
const AWAY_RULE = 'When the user says they are leaving, run `node {{TASK}} away --session {{SESSION}}` — every gate on the route, and every single-choice question with exactly one (Recommended) option, takes that option; any other question is refused rather than left waiting; push, deletions, merge (except `land.js merge` and `git merge main` at land under `land.integration: merge`), launches and edits to a file a neighbour claims are denied and queued for the list shown when they are back (a path the handover question listed under `Delete:` runs; any other delete is still queued). Never write that a gate passed, and never answer a gate yourself — hooks/gate.js does.';
```

4. Run it and watch it pass, then the files that pin the old wording:

```
node --test tests/wrap-up-spoke.test.js
node --test tests/wrap-up-away.test.js tests/wrap-up.test.js tests/away-stops.test.js tests/stages-preanswer.test.js tests/away-sim.test.js
```

5. Commit:

```
git add tests/wrap-up-spoke.test.js hooks/wrap-up.js hooks/gate.js lib/stages.js
git commit -m "fix: handover wording once the user has spoken"
```

## Task 2: task.js 說明與 land skill 的交棒段、合併後順序

`scripts/task.js` 的 usage 不再說「land's merge … still ask」「hard stops still ask」；land skill 的 worktree 順序改成 merge → `version.js` → `task.js land` → `land.js release` → `land.js clean`，合併後的檢查是 `land.js release`（`leaves no suite record` 那句拿掉），並新增 `**Handed over.**` 段。

**Files:**
- Modify: `scripts/task.js:2154-2158` — USAGE 裡 `preanswer` 與 `away` 兩項的說明
- Modify: `skills/fankeel-land/SKILL.md` — :436 的順序、:441 的合併後檢查、:446 之後的新段落
- Modify: `tests/skill-size.test.js` — :21 `'fankeel-land'` 上限 30600 → 32100
- Read: `tests/worktree-land-order.test.js` — :27-31、:56-63 釘住的句子
- Read: `docs/90-agent/plans/2026-11-16-handover-land-index.md` — `## 共用介面` 的四列 A 組形狀
- Test: `tests/land-skill-handover.test.js`

**Interfaces:**
- Consumes: `land.js release`（綠：`land.js: released land.lock — suite green at <sha8> in <main>`；紅：`land.js: suite red at <sha8> in <main> — land.lock kept; fix it on main, or task.js stuck`）；land-log `test` 行；land 鎖的等待行（`… holds .fankeel/land.lock — wait: node <plugin>/scripts/wait.js --for <持有者 id8> --session <id>, then run the same land.js merge again`）；clean 交棒中的拒絕與自證行（`land.js: not cleaning while away — <項>`、`proved: <branch> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`）— 全部來自 A 組，只引用文字
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:494)

1. Write the failing test. 在 `tests/land-skill-handover.test.js` 寫：

```js
'use strict';
// docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §5 item 7
// and §3: the land skill carries a handover paragraph with the wait line, the
// clean refusal and the proof line, and the worktree order is land.js merge →
// version.js → task.js land → land.js release → land.js clean.
// 2026-11-16-handover-cleanup-lookback.md §3 改動 3: the post-merge check
// leaves a record — through land.js release's land-log `test` line, since
// scripts/suite.js refuses --tree for an entry with its own worktree.
// task.js's usage says land's merge follows land.integration.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SKILL = 'skills/fankeel-land/SKILL.md';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const flat = (rel) => read(rel).replace(/\s+/g, ' ');

test('the land skill has a handover paragraph: the wait line, the clean refusal, the proof, no push', () => {
    const para = read(SKILL).split(/\r?\n\r?\n/).find((p) => p.startsWith('**Handed over.**'));
    assert.ok(para, 'the **Handed over.** paragraph');
    const t = para.replace(/\s+/g, ' ');
    for (const w of [
        '`land.integration: merge`',
        'wait: node <plugin>/scripts/wait.js --for <holder id8> --session <id>, then run the same land.js merge again',
        '`land.js: not cleaning while away — <item>`',
        '`merge not done`', '`<branch> is not in <base>`', '`no green test line on <main> after the merge`', '`<worktree> has uncommitted files`',
        '`proved: <branch> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`',
        '收工清單', '`task.js stuck "<why>" --run "<the land.js merge line>"`', '`task.js down`', 'do not push',
    ]) assert.ok(t.includes(w), w);
});

test('the worktree order is land.js merge, version.js, task.js land, land.js release, land.js clean', () => {
    const t = flat(SKILL);
    let at = t.indexOf('One order:');
    assert.ok(at >= 0, 'the One order: sentence');
    for (const s of ['land.js merge --session <id>', '(`version.js`)', 'then `task.js land`', 'land.js release --session <id>', 'then `land.js clean`']) {
        const i = t.indexOf(s, at);
        assert.ok(i > at, s + ' comes after the step before it');
        at = i;
    }
});

test('the post-merge check is land.js release, and the npm test that left no record is gone', () => {
    const t = flat(SKILL);
    assert.doesNotMatch(t, /leaves no suite record/);
    assert.doesNotMatch(t, /then `npm test` on main/);
    assert.doesNotMatch(t, /suite\.js --session <id> --tree/);
    assert.match(t, /Then run `node <plugin>\/scripts\/land\.js release --session <id>` as the post-merge check/);
    assert.match(t, /`land\.js: released land\.lock — suite green at <sha8> in <main>`/);
    assert.match(t, /`land\.js: suite red at <sha8> in <main> — land\.lock kept; fix it on main, or task\.js stuck`/);
});

test('task.js usage says land\'s merge follows land.integration, not that every hard stop still asks', () => {
    const src = read('scripts/task.js');
    const from = src.indexOf('const USAGE = [');
    const usage = src.slice(from, src.indexOf('];', from));
    assert.ok(from >= 0 && usage.length > 100, 'the USAGE block');
    assert.doesNotMatch(usage, /hard stops still ask/);
    assert.doesNotMatch(usage, /land\\'s merge and/);
    assert.match(usage, /land\\'s merge follows profile land\.integration/);
    assert.match(usage, /except land\\'s merge under land\.integration merge/);
});
```

2. Run it and watch it fail:

```
node --test tests/land-skill-handover.test.js
```

預期：四條全紅。

3. Write the minimal implementation. 在 `scripts/task.js`，把 :2154-2158 這五行換成下面七行：

```js
    '  preanswer <stage>[=暫停]...       these later gates take their (Recommended) option, or pause;',
    '                                    none marked is asked; push, deletions and launching programs',
    '                                    still ask; land\'s merge follows profile land.integration',
    '  away [<stage>[=暫停]...]          leaving: every gate on the route takes its',
    '                                    (Recommended) option, or the stages given; hard stops are queued,',
    '                                    except land\'s merge under land.integration merge and the task\'s',
    '                                    own land.js clean once it proves the merge',
```

在 `skills/fankeel-land/SKILL.md` 的 `**A task with its own worktree.**` 段，:436 的這一句：

```text
then step 2a on main if a release, then `task.js land`, then `npm test` on main, then `land.js clean`.
```

換成 `skills/fankeel-land/SKILL.md` 裡的：

```md
then step 2a on main if a release (`version.js`), then `task.js land`, then `node <plugin>/scripts/land.js release --session <id>` on main, then `land.js clean`.
```

同一段 `skills/fankeel-land/SKILL.md` :441-442，從 `Then run` 到下一行開頭 `green run` 之前的這段：

```text
Then run `npm test` once in the main checkout as the post-merge check; it leaves no suite record and takes no machine lock, so start it when no `suite: waiting` or other suite is running here; only when that is
```

換成下面這段，寫進 `skills/fankeel-land/SKILL.md`（下一行以 `green run` 開頭的那句不動）：

```md
Then run `node <plugin>/scripts/land.js release --session <id>` as the post-merge check: it runs the suite in the main checkout, writes a `test` line to the land-log, and green prints `land.js: released land.lock — suite green at <sha8> in <main>` and lets `.fankeel/land.lock` go; red prints `land.js: suite red at <sha8> in <main> — land.lock kept; fix it on main, or task.js stuck`. Only when it is
```

`skills/fankeel-land/SKILL.md` 同一段最後一句是 `long as the task's record is active.`（:446）。
在它之後空一行、`**Agent branches.**` 之前，插入下面這一段，
前後各空一行，寫進 `skills/fankeel-land/SKILL.md`：

```md
**Handed over.** After the plan-gate handover or `task.js away`, land runs the
same order with nobody to ask. Under `land.integration: merge` the guard lets
`land.js merge` and `git merge main` into the branch through at land; under any
other value, or none, the merge is queued for the 收工清單: run
`task.js stuck "<why>" --run "<the land.js merge line>"` and end the turn. A
neighbour holding the lock prints `land.js: <holder id8> (<task>, <stage>) holds .fankeel/land.lock — wait: node <plugin>/scripts/wait.js --for <holder id8> --session <id>, then run the same land.js merge again`;
do exactly that, as often as it says. `land.js clean --session <id>` on this
task's own worktree runs once it proves the land, and prints
`proved: <branch> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`.
Short of that it prints `land.js: not cleaning while away — <item>` —
`merge not done`, `<branch> is not in <base>`,
`no green test line on <main> after the merge` or
`<worktree> has uncommitted files` — and is queued: the worktree and branch
stay, and it is not retried. Other deletes stay queued; do not push. Never tell
the user that a word from them lets the land go on: speaking does not lift the
handover, only a new task or `task.js down` does.
```

frontmatter 的 `last_verified: 2026-11-16` 不動（`tests/worktree-land-order.test.js:31` 釘住）。

在 `tests/skill-size.test.js` :21，把 `'fankeel-land': 30600,` 改成 `'fankeel-land': 32100,`，並在那行註解最後的 `(11-16 neighbour-notify)` 之後接上：

```js
, then the **Handed over.** paragraph and land.js release in the worktree order (11-16 handover-land)
```

（接在同一行註解裡，不另起一行；照上面的文字改完 SKILL.md 量得 32069 bytes。）

4. Run it and watch it pass, then the files that pin the skill and the usage:

```
node --test tests/land-skill-handover.test.js
node --test tests/worktree-land-order.test.js tests/skill-size.test.js tests/skills.test.js tests/stages.test.js tests/task.test.js tests/skills-refs.test.js
```

5. Commit:

```
git add tests/land-skill-handover.test.js scripts/task.js skills/fankeel-land/SKILL.md tests/skill-size.test.js
git commit -m "docs: land skill handover paragraph and land.js release"
```

## Task 3: 決策頁——人當下的話 > profile > 交棒預答 > hook 預設

新決策頁記下順序與交棒硬停恰好兩個例外；`docs/03-decisions/2026-11-11-plan-handover.md` 在硬停那條（:25）下補一行例外並連過去，不推翻 :22；`docs/README.md` 兩處索引。

**Files:**
- Modify: `docs/03-decisions/2026-11-16-handover-profile-order.md` — 新檔
- Modify: `docs/03-decisions/2026-11-11-plan-handover.md` — :25 之後加一行例外
- Modify: `docs/README.md` — :348 之後一列表格、:815 之後一行清單
- Read: `scripts/suite.js` — :533 對有 worktree 的 entry 拒絕 `--tree`，決策頁「放棄了什麼」引用它
- Read: `lib/plain.js` — `proseFindings` 的決策頁規則（:12、:17-18、:136-184）
- Read: `scripts/docs-check.js` — `checkFile`（:605）
- Read: `tests/plan-handover-decision.test.js` — 舊頁被釘住的 frontmatter 與索引次數
- Read: `docs/90-agent/judgements/2026-11-16-handover-land-stall.md` — 來由之一
- Read: `docs/90-agent/judgements/2026-11-16-handover-profile-priority.md` — 順序（:29）、§2、§3、人類的回答第二題
- Read: `docs/90-agent/judgements/2026-11-16-handover-cleanup-lookback.md` — §3、§5、§6
- Read: `docs/90-agent/plans/2026-11-16-handover-land-index.md` — `## 共用介面`
- Test: `tests/decision-handover-order.test.js`

**Interfaces:**
- Consumes: `landAllows(kind, data, extra)`、`PROFILE_KEY`、`lib/guard.js`（B 組，只寫名字不寫行號）；`land.js release`、land 鎖的等待行、clean 交棒中的拒絕與自證行、land-log `test` 行（A 組，引用文字）
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:494)

1. Write the failing test. 在 `tests/decision-handover-order.test.js` 寫：

```js
'use strict';
// docs/03-decisions/2026-11-16-handover-profile-order.md: the order 人當下的話
// > profile > 交棒預答 > hook 預設, exactly two exceptions to the handover's
// hard stops (land's merge under land.integration: merge, and the task's own
// proven worktree clean), linked from the hard-stop line of
// 2026-11-11-plan-handover.md, whose :22 (handoverAt is not cleared by the
// user's next words) stands. Sources: the three 2026-11-16 handover judgements.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { proseFindings } = require('../lib/plain.js');
const { checkFile } = require('../scripts/docs-check.js');

const ROOT = path.join(__dirname, '..');
const REL = 'docs/03-decisions/2026-11-16-handover-profile-order.md';
const OLD = 'docs/03-decisions/2026-11-11-plan-handover.md';
const ORDER = '人當下的話 > profile > 交棒預答 > hook 預設';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const lines = (rel) => read(rel).split(/\r?\n/);

test('the page is a decision: frontmatter, one sentence, the three headings', () => {
    const text = read(REL);
    assert.match(text, /^---\r?\nstatus: decision\r?\nlast_verified: 2026-11-16\r?\n---/);
    assert.match(text, /\n一句話：/);
    for (const h of ['## 決定', '## 為什麼', '## 放棄了什麼']) assert.ok(text.includes('\n' + h + '\n'), h);
});

test('the one sentence and the first decision give the order, in that order', () => {
    const one = lines(REL).find((l) => l.startsWith('一句話：'));
    assert.ok(one.includes(ORDER), 'the order in the one sentence');
    assert.ok(one.includes('例外只有兩個'), 'two exceptions, said in the one sentence');
    const first = lines(REL).find((l) => l.startsWith('- 順序：'));
    assert.equal(first, '- 順序：' + ORDER + '。');
});

test('exactly two exceptions, each with its bounds', () => {
    const text = read(REL);
    const marks = new Set(lines(REL).filter((l) => /^- 例外/.test(l)).map((l) => l.slice(2, 5)));
    assert.deepEqual([...marks].sort(), ['例外一', '例外二']);
    for (const w of [
        '`land.integration: merge`', '`node <路徑>/land.js merge …`', '`git [-C <dir>] merge … main|master`',
        "`landAllows('merge', data, extra)`", '`git merge fk/…`', '`gh pr merge`',
        "`landAllows('delete', data, extra)`", '`land.js clean --session <id>`', '`--root`',
        '`land.js: not cleaning while away — <項>`',
        '`proved: <branch> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`',
        '`land.js release --session <id>`', '`wait.js --for <持有者 id8>`', '`PROFILE_KEY`', '`spokeAt`', '`task.js down`',
    ]) assert.ok(text.includes(w), w);
});

test('it links the page it amends and the three judgements', () => {
    const text = read(REL);
    for (const page of [
        '2026-11-11-plan-handover.md',
        '../90-agent/judgements/2026-11-16-handover-land-stall.md',
        '../90-agent/judgements/2026-11-16-handover-profile-priority.md',
        '../90-agent/judgements/2026-11-16-handover-cleanup-lookback.md',
    ]) assert.ok(text.includes('](' + page + ')'), page);
});

test('plan-handover.md links back from right under its hard-stop line, and its :22 stands', () => {
    const old = lines(OLD);
    const stop = old.findIndex((l) => l.startsWith('- 硬停：'));
    const ex = old.findIndex((l) => l.includes('](2026-11-16-handover-profile-order.md)'));
    assert.ok(stop >= 0 && ex >= 0, 'both lines');
    assert.equal(ex, stop + 1, 'the exception sits right under the hard-stop line');
    assert.ok(old[ex].startsWith('- 例外（11-16）：'), old[ex]);
    assert.ok(old[stop].includes('五類一律 `deny`'), 'the hard-stop line itself is unchanged');
    assert.ok(old.some((l) => l.startsWith('- `handoverAt` 不因使用者下一句話而清')), 'the :22 line is not overturned');
    assert.match(read(OLD), /^---\r?\nstatus: decision\r?\nlast_verified: 2026-11-11\r?\n---/);
});

test('both pages pass the plain-language rules and docs-check', () => {
    for (const rel of [REL, OLD]) {
        assert.deepEqual(proseFindings(rel, read(rel), 'decision', 'human'), [], rel);
        assert.deepEqual(checkFile(ROOT, rel, 'decision'), [], rel);
    }
});

test('the index names the new page twice', () => {
    const index = read('docs/README.md');
    assert.equal((index.match(/03-decisions\/2026-11-16-handover-profile-order\.md/g) || []).length, 2);
    assert.equal((index.match(/03-decisions\/2026-11-11-plan-handover\.md/g) || []).length, 2);
});
```

2. Run it and watch it fail:

```
node --test tests/decision-handover-order.test.js
```

預期：除了沒有讀新頁的幾個斷言外全紅（新頁不存在時 `read` 丟 ENOENT）。

3. Write the minimal implementation. 新建 `docs/03-decisions/2026-11-16-handover-profile-order.md`，全文：

```md
---
status: decision
last_verified: 2026-11-16
---

# 交棒中誰的話先算：人當下的話、profile、交棒預答、hook 預設（11-16）

一句話：交棒之後，答案照這個順序取：人當下的話 > profile > 交棒預答 > hook 預設；hook 只照著做，不自己決定。交棒的硬停仍一律排隊，例外只有兩個：`land.integration: merge` 下 land 的合併，以及任務自己證明過的 worktree 清理。

這頁修訂 [plan 關卡交棒（11-11）](2026-11-11-plan-handover.md) 的硬停那一條：「五類一律 deny」多了上面兩個例外。同一頁「`handoverAt` 不因使用者下一句話而清」那一條不變。

來由是同一天的三份判決：[交棒任務停在 land](../90-agent/judgements/2026-11-16-handover-land-stall.md)、[交棒與 profile 誰先](../90-agent/judgements/2026-11-16-handover-profile-priority.md)、[交棒中的清理與回頭查](../90-agent/judgements/2026-11-16-handover-cleanup-lookback.md)。

## 決定

- 順序：人當下的話 > profile > 交棒預答 > hook 預設。
- 人當下的話：使用者在對話裡親口說的，session 照做。開口不會清掉 `handoverAt`，硬停也不因此放行；解除交棒要開新 task 或 `task.js down`。
- 人開過口時，hook 不再說人不在：`spokeAt` 晚於 `handoverAt` 時，`hooks/wrap-up.js` 與 `hooks/gate.js` 的拒絕改說交棒仍在，照 `(Recommended)` 那一項走。
- profile：guard 每次讀現在的 profile，不用交棒當下凍結的那份，所以交棒後改 profile 立刻生效。
- 不能改設定放行自己：交棒中 `task.js profile set land.integration merge` 判成 `rules` 硬停，因為 `lib/guard.js` 的 `PROFILE_KEY` 多認 `land.integration` 與 `land.push`。
- 例外一，land 的合併：profile 的 `land.integration` 是 `merge`、而且 stage 是 land 時，guard 放行 `node <路徑>/land.js merge …` 與 `git [-C <dir>] merge … main|master`。
- 例外一的界線：`landAllows('merge', data, extra)` 只回這兩條；`git merge fk/…` 直接併進主線、`gh pr merge` 照樣排隊。
- 例外二，任務自己的清理：交棒中、`land.integration` 是 `merge`、`task.js land` 記的是 merge、任務有 worktree 時，放行本 session 的 `land.js clean --session <id>`。
- 例外二的界線：`landAllows('delete', data, extra)` 要整段就是這一行；別人的 id、多一個 `--root`、後面接別的指令都不符合。
- clean 動手前自證四件事：合併已完成、分支在主線裡、合併後主線上有綠的 `test` 行、worktree 沒有未提交的檔。
- 自證不過就不動手：印 `land.js: not cleaning while away — <項>`，排進收工清單，worktree 與分支都留著。
- 自證過了照常清除，多印一行回頭查的路：`proved: <branch> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`。
- land 鎖蓋到測完：`scripts/version.js` 升版時不再放鎖。`land.js release --session <id>` 在主 checkout 測綠才放鎖，同時寫 land-log 的 `test` 行。
- 被鎖的任務照印出的那行等：跑 `wait.js --for <持有者 id8>`，之後重跑同一條 `land.js merge`。
- 其餘照 11-11：push、別的刪檔、launch、改規則一律排隊。`land.push` 這次不動。

## 為什麼

- profile 是使用者自己寫下的答案，交棒預答是 plan 關卡一次推給後面各站的。兩者衝突時，人寫的那個比較接近人的意思。
- 原本三層各說各的：profile 說併，預答說還要問，guard 擋下。交棒任務因此停在 land，等一個不在的人。
- 只放行 `land.js merge`：它自己拿鎖、檢查主 checkout，衝突時會中止，主線不動。
- 清理可以自己做：合併 commit 帶任務的 trailer，`git log <merge8>^1..<merge8>^2` 看得回分支上的每個 commit。
- 有未提交的檔時 `git worktree remove` 會拒絕；只有被忽略的檔隨 worktree 消失，使用者已同意這點。
- 鎖原本在升版時就放，只蓋到併完，沒蓋到測完；不升版的專案要等 60 分鐘。
- 人開口不清 `handoverAt`：使用者在交棒與 profile 誰先那份判決的第二題，選了交棒到任務結束才解除。

## 放棄了什麼

- 交棒當下把 profile 存進預答：交棒後改 profile 不會生效，順序也變成預答在前。
- 人在 land 站開口就清掉 `handoverAt`：使用者選了維持現狀。
- 在 main 打 tag、把分支改成 tag、打包未提交的檔：合併 commit 已經是回頭查的錨點。
- 只清 worktree、留下分支：之後沒有任何東西會去清那個分支。
- 合併後用 `suite.js --tree <main>` 留紀錄：對有 worktree 的任務，`scripts/suite.js` 拒絕 `--tree`，所以改由 `land.js release` 寫 land-log 的 `test` 行。
```

在 `docs/03-decisions/2026-11-11-plan-handover.md`，:25（以 `- 硬停：` 開頭那行）之後、:26（`- 收工清單在`）之前，插入一行；frontmatter 的 `last_verified: 2026-11-11` 與 :22 都不動：

```md
- 例外（11-16）：`land.integration: merge` 下 land 的合併，以及任務自己證明過的 worktree 清理，交棒中不排隊，見 [交棒中誰的話先算](2026-11-16-handover-profile-order.md)。其餘照上一條。
```

在 `docs/README.md`，:348（`| 記下 session 真正在用的帳號（11-16）` 那一列）之後插入一列：

```md
| 交棒中誰的話先算（11-16）定了什麼：人當下的話 > profile > 交棒預答 > hook 預設，交棒硬停的例外只有 land.integration: merge 下的合併與任務自證過的 worktree 清理，land 鎖到 land.js release 才放；修訂 11-11；放棄了什麼 | [decisions/2026-11-16-handover-profile-order.md](03-decisions/2026-11-16-handover-profile-order.md) — *decision* |
```

同一個檔 `docs/README.md`，:815（`- [任務交件聯鎖（11-16）` 那一行）之後插入：

```md
- [交棒中誰的話先算（11-16）：人當下的話 > profile > 交棒預答 > hook 預設，硬停只放行 land.integration: merge 的合併與自證過的清理](03-decisions/2026-11-16-handover-profile-order.md)
```

4. Run it and watch it pass, then the old page's own test:

```
node --test tests/decision-handover-order.test.js
node --test tests/plan-handover-decision.test.js tests/docs-audit-readme.test.js
```

`checkFile` 若列出某個路徑，改寫那一句讓它只引用已追蹤的檔，不加 `.fankeel/` 底下的路徑。

5. Commit:

```
git add tests/decision-handover-order.test.js docs/03-decisions/2026-11-16-handover-profile-order.md docs/03-decisions/2026-11-11-plan-handover.md docs/README.md
git commit -m "docs: handover order decision and its two exceptions"
```

## Coverage

| promise | task |
|---|---|
| hooks/wrap-up.js, hooks/gate.js — `spokeAt` 晚於 `handoverAt` 時不說 "The user is away"，改說交棒中照 Recommended 走 | Task 1 |
| scripts/task.js, lib/stages.js — 說明文字：land 的合併照 `land.integration` | Task 2（`scripts/task.js:2154-2158`）、Task 1（`lib/stages.js` 的 `PREANSWER_HOLD`、`AWAY_RULE`；移到 Task 1 是因為 Task 2 已有三個 Modify，`FILE_CAP` 3） |
| skills/fankeel-land/SKILL.md — 交棒段落；合併後測試改 `suite.js --session <id> --tree <main>`；merge→升版→`task.js land`→suite→`release`→clean 的順序 | Task 2；`suite.js --tree <main>` 那半句 struck — `scripts/suite.js:533` 對有 worktree 的 entry 拒絕 `--tree`，合併後檢查改由 `land.js release` 寫 land-log `test` 行（索引 :13），順序成為 merge → `version.js` → `task.js land` → `land.js release` → `land.js clean` |
| docs/03-decisions/2026-11-16-handover-profile-order.md（新）+ plan-handover.md:25 例外 — 記下順序與兩個例外 | Task 3 |
| against the map: docs/03-decisions/2026-11-11-plan-handover.md（補例外，不推翻 :22） | Task 3 |
| profile-priority §2「說明文字要跟著改」：`scripts/task.js` 與 `lib/stages.js` 補「land 的合併照 profile 的 `land.integration`；沒寫或不是 merge 才排隊」 | Task 1、Task 2 |
| profile-priority §2：`plan-handover.md:25` 補例外，並寫一頁新的 decision 記下「人 > profile > 預答 > hook」 | Task 3 |
| profile-priority §3：`SKILL.md:436` 一帶寫明合併、升版、`task.js land`、測、放鎖、清的順序 | Task 2 |
| profile-priority §4 第 3 列：wrap-up 在人開口後仍說「The user is away」 | Task 1 |
| profile-priority §4 第 4 列：land SKILL.md 的交棒段落——順序、被鎖時怎麼等、清理與刪檔排隊不重試、不推、不承諾「說一句就繼續」 | Task 2 |
| profile-priority §5 第 7 條：`SKILL.md` 期望找得到交棒段落與 `wait.js --for` | Task 2 |
| profile-priority §5 第 8 條：紀錄有 `handoverAt` 與較晚的 `spokeAt` 時，wrap-up 的拒絕文字不含「The user is away」 | Task 1 |
| cleanup-lookback §3 改動 3：`SKILL.md:441` 合併後檢查留下紀錄；交棒中 clean 拒絕時兩者留著、那一行已在收工清單 | Task 2（紀錄由 `land.js release` 寫 land-log `test` 行，不走 `suite.js --tree`） |
| cleanup-lookback §4 skill 文字：合併後檢查要出現 `suite.js` 與 `--tree` | struck — `suite.js --tree` 對有 worktree 的 entry 被拒（`scripts/suite.js:533`）；Task 2 的測試改釘 `land.js release` 與拿掉 `leaves no suite record` |
| cleanup-lookback §6：`SKILL.md:441-444` 是綠了就 clean，交棒任務照 skill 做會撞上 guard；「clean 在交棒中仍 deny」改寫成自證的那組對照 | Task 2（交棒段寫自證不過時排隊不重試）、Task 3（例外二與其界線） |
