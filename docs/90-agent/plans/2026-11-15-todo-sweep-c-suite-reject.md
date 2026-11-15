---
status: design-intent
last_verified: 2026-11-15
---

# TODO 全表盤點 C 組：測試卡住標記與被拒紀錄 Implementation Plan

**Goal:** `scripts/suite.js` 在紅燈多半是子行程 ETIMEDOUT 時標出 machine stall 並附當下前三名行程（flaky-8），slimmer 與 retro 被使用者拒絕的提議寫進 `.fankeel/rejected.json`，下次派出時 brief 帶著它、閘門前濾掉同一條（retro-2）。
**Architecture:** Task 1 新增 `scripts/rejected.js`，照 `scripts/docs-audit.js` 的 `rejectRun`（:523）與 `rejectKey`（:513）做 add／filter／list 三個動詞，用同一個解析器認出 diff hunk 與 `needs approval:` 行，所以記下的和濾掉的永遠是同一把鍵；同時接上 slimmer 那一半（`agents/fankeel-slimmer.md` 與派它的 `skills/fankeel-init/SKILL.md` 第 7 步）。Task 2 接 retro 那一半：`agents/fankeel-retro.md`，以及派 retro 的兩個 skill——`skills/fankeel-land/SKILL.md` 匯出後那段與 `skills/fankeel-retro-all/SKILL.md` 第 2、4 步。兩條路都一樣：派出時 brief 帶 `rejected.js list` 印的 `rejected earlier` 區塊，閘門前把回傳（retro-all 是彙整報告）過 `filter`，被拒的交 `add`。Task 3 改 `scripts/suite.js`：紅燈後從 TAP 數失敗葉子裡帶 `ETIMEDOUT` 的比例，過半且至少 3 條就跑一次 `scripts/stall.js snap` 取前三名行程，寫進結果行與 suite.json 的 `stall`；它也寫 retro-2 的進度一段（文字照計畫貼上，Task 2 可能與它同時跑）。這樣切是因為 FILE_CAP（3，lib/plantasks.js:424）：retro 那一半是一個 agent 檔加兩個 skill，已滿三個 `Modify:`，retro-2 的進度只能移到 `Modify:` 只有兩個的 suite task。
**Tech Stack:** Node >=22.13（package.json `engines`），CommonJS，`node:test`，沒有任何 npm 相依。
**Spec:** [../../../.fankeel/build/task-20261115T061851/design.md](../../../.fankeel/build/task-20261115T061851/design.md)
**Planned at:** 419faee58

## Global Constraints

- 專案根目錄沒有 `CLAUDE.md`（`ls CLAUDE.md` 找不到），規矩取自 package.json、`.fankeel/map.md` 與既有測試。
- `package.json`：`"engines": { "node": ">=22.13" }`，`private: true`，沒有 `dependencies` 欄位——不加任何套件，只用 `node:` 內建模組。
- 測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（package.json `scripts.test`）。實作者只跑自己的測試檔：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/<file>.test.js`，不跑整套；整套由 parent 跑 `suite.js --fast`，三次完整整套量測（flaky-8 完成條件前半）在 verify 跑，不是任何 task。
- `tests/subprocess-timeout.js:12`：每個沒寫 `timeout` 的同步子行程預設 `120000` ms（`FANKEEL_TEST_SUBPROCESS_TIMEOUT` 可改）；這正是 ETIMEDOUT 的來源，所以 Task 3 的 `busiestNow` 自己帶 `timeout: 60000`。
- 程式風格照現有檔：`'use strict';`、`require`、scripts/ 與 lib/ 四格縮排，tests/ 兩格縮排；暫存目錄一律用 `tests/tmp.js` 的 `tmp(prefix)`（它在行程結束時刪掉）。
- `scripts/suite.js` 的匯出現為 `{ main, waitLine, browserProblem }`（:407），只能加不能改名。`lib/suite.js` 不在本組 owns，`scanLeaves`／`failedBlocks` 沒有匯出（:510），所以 Task 3 在 suite.js 內用同一條葉子規則另寫 `redBlocks`。
- `.fankeel/` 的 `.gitignore` 沒有排除 `rejected.json`（`git check-ignore` 無輸出），它和 `.fankeel/audit.json` 一樣會被 commit——這是專案的紀錄，不是這台機器的。
- `tests/agents.test.js:459-475` 與 `:490-509`、`tests/memory-rules.test.js:14-23`、`tests/retro-facets.test.js`、`tests/conversation-rewrite.test.js:97` 會比對兩個 agent 檔的原文：Task 1 與 Task 2 只加句子、只改 slimmer Return 裡 `needs approval:` 那一句，不刪也不改這些測試比對的字串（例如 `At most five hunks`、`` `refused: no session id` ``、`` the first cut, before any other, is `fat hook` ``、`` the fixer has no Bash, so a file to delete is left for the session's one `rm` ``、`` `MEMORY.md` holds at most 20 entries ``）。agent 的 frontmatter `tools`、`model`、`effort` 不動（`tests/agents.test.js:279-281` 釘住 effort）。
- `skills/fankeel-land/SKILL.md` 的 `last_verified: 2026-11-14` 被 `tests/worktree-land-order.test.js:32` 釘住，不改；`tests/stages.test.js:1095-1108` 比對 retro 段的 `subagent_type: fankeel:fankeel-retro`、`scripts/record.js session --session <id>`、`scripts/record.js retro --session <id> --transcript`、`scripts/conversation.js --bundle <path> --tools`，改寫那段時這四串原樣留著。`tests/todo-gap-wording-c.test.js:14,28` 與 `tests/todo-skill-wording-b.test.js:13,22` 以行號讀 land 第 240 行與 init 第 175-190 行，所以兩個 skill 的改動都在這些行之後（land :289-295、init :203）。init 的 `last_verified` 從 2026-11-09 改成 2026-11-15（沒有測試釘它）；兩個 skill 的 `source_of_truth` 不動。`lib/render.js:483` 的 `input:` 提示字串不改，init 第 7 步寫明那個提示派 slimmer 也走同樣三步。
- `skills/fankeel-retro-all/SKILL.md` 有兩道釘。`tests/todo-gap-wording-c.test.js:15` 與 `tests/todo-skill-wording-b.test.js:13` 以行號讀第 77 行（`todo.js new` 那行），所以 :77 之前的改動行數不變（:31-37 換成同樣七行、:73-74 換成同樣兩行），多出的一行只在 :78。`tests/skill-size.test.js:30` 的上限是 5400 bytes，現在 5397，而 `tests/skill-size.test.js` 不在本組 owns、不能抬，所以 Task 2 同時刪掉四處冗長的字句換出空間，照步驟 5 原文改完量得 5393 bytes；`source_of_truth` 因此不加 `scripts/rejected.js`（多 21 bytes 會超過），`last_verified` 從 2026-11-13 改成 2026-11-15。`tests/retro-all-facets.test.js` 比對的 `` `source local|imported` ``、`` `card <path>` ``、`` `card none` ``、`informal`、`~/.claude/projects`、`` `conversation.js --bundle `` 與 `tests/conversation-rewrite.test.js:102` 的 `rewrite-cause:` 行、`tests/skills.test.js:1167` 讀的 `往上兩層` 那行都原樣留著。
- `lib/guard.js:313` 把 `fankeel-slimmer`、`fankeel-retro` 列為唯讀 agent；它們不跑 `rejected.js`，由派它們的 session 跑。
- map.md 的歸檔：`agents/` 是 reference，`docs/90-agent/todo/` 是 todo，`docs/90-agent/plans/` 是 plan（design-intent）。TODO 條目的 frontmatter 與 `state` 不在 build 改，只在內文加一段進度；關條目是 land 的事。
- Commit 格式（skills/fankeel-land/SKILL.md:305-309）：`type: what changed`（含 type 60 字元內），空一行後每行 `- <what changed> — <module or path>`，最後一行 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 發版：feature 屬 minor bump，由 land 做，build 的 task 不改 package.json 版號。

## Risks

- `scripts/stall.js snap` 印的行格式（`snap <ISO> cpu <n>% <alert|ok> — <file>`，scripts/stall.js:51-54）若改了，`busiestNow` 找不到記錄檔 — Task 3 — 先讀 scripts/stall.js:51-54 與 lib/stall.js:141-145、:450-466 確認 `top` 欄位與行格式仍如本計畫所寫；測試用假的 `run` 釘住這個格式。
- `redBlocks` 複製了 `lib/suite.js` `scanLeaves`（:33-55）的葉子規則，兩邊日後可能分岔 — Task 3 — 先讀 lib/suite.js:27-55 對照；測試的 TAP 裡放一個父節點 `not ok 1 - g`，釘住父節點不算紅葉。
- 同一個 `---`/`+++` 標頭下多個 hunk、或 hunk 內有空白行時，解析器把範圍切錯，濾掉不該濾的 — Task 1 — 測試放兩個 hunk 在同一檔下、一個被拒一個留下，並檢查留下的那個原文完整。
- 改 slimmer Return 的 `needs approval:` 句子時誤刪測試比對的原文 — Task 1 — 先 grep `tests/agents.test.js`、`tests/memory-rules.test.js` 裡比對 `fankeel-slimmer.md` 的每條 regex，改完跑這兩個檔加 `tests/rejected.test.js`。
- 改寫 land 匯出後那段時刪掉 `tests/stages.test.js:1096-1099` 比對的命令字串，或在 :240 之前多出一行讓以行號讀的測試讀錯 — Task 2 — 換掉的七行只在 :289-295，四個命令原樣保留；改完跑 `tests/stages.test.js`、`tests/worktree-land-order.test.js`、`tests/todo-gap-wording-c.test.js`、`tests/todo-skill-wording-b.test.js`。
- retro-all 的改寫讓檔案超過 5400 bytes 或讓 :77 移位 — Task 2 — 照步驟 5 的原文逐字換（每段寫明換前換後幾行），改完跑 `tests/skill-size.test.js`、`tests/todo-gap-wording-c.test.js`、`tests/todo-skill-wording-b.test.js`、`tests/retro-all-facets.test.js`；超過時再刪字，不抬上限（上限檔不在本組 owns）。
- retro-all 的彙整報告過 `filter` 後，被濾掉的 hunk 上方那行 `recurring:` 留著卻沒有 diff — Task 2 — 接受：那行仍是證據，gate 只對留下的 hunk 問，結尾的 `rejected earlier: <n>` 告訴使用者少了幾條。

## Task 1: rejected.js — 被拒提議的紀錄、濾除與清單（retro-2）

**Files:**
- Modify: `scripts/rejected.js` — 新檔：`add`、`filter`、`list` 三個動詞與其模組函式
- Modify: `agents/fankeel-slimmer.md` — Job 加 `rejected earlier — slimmer` 區塊的讀法；Return 把 `needs approval:` 定成 `rejected.js` 認得的一行格式，加 session 的 `filter`／`add`／`list`；frontmatter `last_verified`、`source_of_truth`
- Modify: `skills/fankeel-init/SKILL.md` — 第 7 步派 slimmer 那條（:203）：brief 帶 `list`，閘門前 `filter`，被拒的交 `add`；`last_verified`
- Read: `scripts/docs-audit.js` — `rejectKey`（:513-515）、`readAudit`／`writeAudit`（:496-510）、`rejectRun`（:523-531）、sweep 裡 `offered`／`rejectedEarlier` 的計數（:550-562），照這個樣子做
- Read: `lib/registry.js` — `resolveRoot(value, from)`（:131-135）
- Read: `tests/docs-audit.test.js` — `--reject` 測試（:87-111）的寫法
- Read: `tests/tmp.js` — `tmp(prefix)`
- Read: `tests/agents.test.js` — 比對 slimmer 的 regex（:490-509），不可打破
- Read: `tests/memory-rules.test.js` — 比對 slimmer 的 regex（:14-23）
- Test: `tests/rejected.test.js`

**Interfaces:**
- Consumes: `registry.resolveRoot(value?: string) → string`（lib/registry.js:131）。
- Produces: CLI `node scripts/rejected.js add|filter|list --agent retro|slimmer [--why <text>] [--root <dir>]`——`add` 讀 stdin，印 `rejected: <n> new, <m> already recorded — <file>`，沒有任何提議時印 ``rejected: nothing recorded — the input holds no diff hunk and no `needs approval:` line`` 並 exit 2；`filter` 讀 stdin，印去掉已記錄提議後的原文，有濾掉時最後加空行與 `rejected earlier: <n>`；`list` 印 `rejected earlier — <agent>: none`，或 `rejected earlier — <agent>: <n>` 加每條一行 `- <kind> <target> — <summary> (<YYYY-MM-DD>)`；用錯印 `rejected.js add|filter|list --agent retro|slimmer [--why <text>] [--root <dir>]` 並 exit 2。模組匯出 `{ main(argv, input?, now?) → { text, code }, proposals(text) → { kind: 'edit'|'merge'|'delete'|'correct', target, text, from, to }[], reject(root, agent, text, why?, at?) → { found, added, already, file }, filter(root, agent, text) → { text, dropped }, listLines(root, agent) → string[], readRejected(root) → object, keyOf(p) → string, rejectedFile(root) → string }`。紀錄檔 `.fankeel/rejected.json`：`{ "retro": [{ kind, target, text, date, why }], "slimmer": [...] }`。slimmer 檔的約定：brief 可帶 `rejected earlier — slimmer` 區塊，`needs approval:` 一律一行一條 `needs approval: <merge|delete|correct> <path>[, <path>] — <reason>`。`tests/rejected.test.js` 內的 `flat(rel)`、`before(text, ...parts)`、`readsTheRecord(agent)` 給 Task 2 用。本組之外沒有人使用。

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural: dispatchFor floor opus, effort high (lib/profile.js:461)

1. Write the failing test.

   Create `tests/rejected.test.js`:

   ```js
   'use strict';
   // TODO retro-2: a proposal the user turned down at a gate is recorded, and the
   // same proposal is not put in front of the user again — the retro's skill edits
   // and the slimmer's cuts, merges and deletions, as docs-audit.js --reject does
   // for the audit (tests/docs-audit.test.js:87-111).
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');
   const rejected = require('../scripts/rejected.js');
   const tmp = require('./tmp.js');

   const NOW = Date.UTC(2026, 10, 15, 12, 0, 0);
   const SCRIPT = path.join(__dirname, '..', 'scripts', 'rejected.js');

   const HUNK_A = [
     'evidence: turn 12 — "you asked twice already" · facet: 鬼打牆',
     '@@ -40,3 +40,4 @@',
     ' Ask it as its own question headed `改進建議`.',
     '+Say the gate links above the question.',
     ' Then stand down.',
   ];
   const HUNK_B = [
     'evidence: turn 30 — "the suite ran twice" · facet: 其他流程',
     '@@ -90,2 +91,3 @@',
     ' Run the suite once.',
     '+Run it in the background and wait with --wait.',
   ];
   const retroReturn = (...hunks) => ['retro: abc12345 — 40 turns read, ' + hunks.length + ' hunks',
     '--- a/skills/fankeel-land/SKILL.md', '+++ b/skills/fankeel-land/SKILL.md', ...hunks.flat(), 'rewrite: none'].join('\n');
   const run = (root, args, input) => rejected.main([...args, '--root', root], input, NOW);

   test('proposals reads each hunk with its evidence line, and each needs approval: line', () => {
     const text = retroReturn(HUNK_A, HUNK_B) + '\nneeds approval: merge memory/b.md, memory/a.md — both say the suite path\nneeds approval: delete memory/c.md — - [C](c.md) — old\n';
     const got = rejected.proposals(text);
     assert.deepEqual(got.map((p) => [p.kind, p.target]), [
       ['edit', 'skills/fankeel-land/SKILL.md'], ['edit', 'skills/fankeel-land/SKILL.md'],
       ['merge', 'memory/b.md,memory/a.md'], ['delete', 'memory/c.md'],
     ]);
     assert.equal(got[0].text, '+Say the gate links above the question.');
     assert.equal(got[0].from, 3, 'the evidence line goes with its hunk');
     assert.equal(got[0].to, 7);
     assert.equal(got[1].text, '+Run it in the background and wait with --wait.');
     assert.equal(got[3].text, '- [C](c.md) — old');
   });

   test('a turned-down retro hunk is recorded once, and the next return comes without it', () => {
     const root = tmp('fankeel-rejected-');
     const file = path.join(root, '.fankeel', 'rejected.json');
     const first = run(root, ['add', '--agent', 'retro', '--why', 'gate links are a memory, not a skill'], retroReturn(HUNK_A));
     assert.equal(first.code, 0);
     assert.equal(first.text, 'rejected: 1 new, 0 already recorded — ' + file);
     assert.equal(run(root, ['add', '--agent', 'retro'], retroReturn(HUNK_A)).text, 'rejected: 0 new, 1 already recorded — ' + file);
     assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { retro: [{
       kind: 'edit', target: 'skills/fankeel-land/SKILL.md', text: '+Say the gate links above the question.',
       date: '2026-11-15', why: 'gate links are a memory, not a skill',
     }] });

     const next = run(root, ['filter', '--agent', 'retro'], retroReturn(HUNK_A, HUNK_B));
     assert.equal(next.code, 0);
     assert.doesNotMatch(next.text, /Say the gate links/, 'the rejected hunk was proposed again');
     assert.doesNotMatch(next.text, /you asked twice already/, 'its evidence line stayed behind');
     for (const l of HUNK_B) assert.ok(next.text.split('\n').includes(l), 'the other hunk lost: ' + l);
     assert.match(next.text, /^\+\+\+ b\/skills\/fankeel-land\/SKILL\.md$/m);
     assert.match(next.text, /\n\nrejected earlier: 1$/);

     // Reworded only in its spacing, it is the same proposal.
     const spaced = retroReturn(HUNK_A.map((l) => l.replace('gate links', 'gate   links')));
     const alone = run(root, ['filter', '--agent', 'retro'], spaced);
     assert.doesNotMatch(alone.text, /gate\s+links/);
     assert.doesNotMatch(alone.text, /^\+\+\+ /m, 'a file header with no hunk left under it stays');
     assert.match(alone.text, /^retro: abc12345/);
     assert.match(alone.text, /rejected earlier: 1$/);

     // Nothing recorded matches: the return goes through as it came, with no count line.
     const clean = retroReturn(HUNK_B);
     assert.equal(run(root, ['filter', '--agent', 'retro'], clean).text, clean);
   });

   test('the slimmer: a merge in either order, a deletion, and its own list apart from the retro', () => {
     const root = tmp('fankeel-rejected-');
     assert.equal(run(root, ['add', '--agent', 'slimmer'], 'needs approval: merge memory/a.md, memory/b.md — one subject\n').code, 0);
     assert.equal(run(root, ['add', '--agent', 'slimmer'], 'needs approval: delete memory/c.md — - [C](c.md) — old\n').code, 0);
     const ret = ['MEMORY.md: 900 → 700 tokens',
       'needs approval: merge memory/b.md, memory/a.md — the same subject, reworded',
       'needs approval: delete memory/c.md — - [C](c.md) — old',
       'needs approval: delete memory/d.md — - [D](d.md) — gone'].join('\n');
     const out = run(root, ['filter', '--agent', 'slimmer'], ret).text.split('\n');
     assert.deepEqual(out, ['MEMORY.md: 900 → 700 tokens', 'needs approval: delete memory/d.md — - [D](d.md) — gone', '', 'rejected earlier: 2']);
     assert.equal(run(root, ['filter', '--agent', 'retro'], ret).text, ret, 'the slimmer\'s record filtered the retro');
     assert.equal(run(root, ['list', '--agent', 'retro'], '').text, 'rejected earlier — retro: none');
   });

   test('list prints one line per turned-down proposal for the brief that sends the agent', () => {
     const root = tmp('fankeel-rejected-');
     run(root, ['add', '--agent', 'retro'], retroReturn(HUNK_A));
     run(root, ['add', '--agent', 'retro', '--why', 'kept'], 'needs approval: correct memory/x.md — says port 8080\n');
     assert.deepEqual(run(root, ['list', '--agent', 'retro'], '').text.split('\n'), [
       'rejected earlier — retro: 2',
       '- edit skills/fankeel-land/SKILL.md — +Say the gate links above the question. (2026-11-15)',
       '- correct memory/x.md — says port 8080 (2026-11-15)',
     ]);
   });

   test('refusals: no verb, an unknown agent, an unknown option, and add with nothing to record write nothing', () => {
     const root = tmp('fankeel-rejected-');
     const usage = 'rejected.js add|filter|list --agent retro|slimmer [--why <text>] [--root <dir>]';
     assert.deepEqual(run(root, ['--agent', 'retro'], ''), { text: usage, code: 2 });
     assert.deepEqual(run(root, ['add', '--agent', 'audit'], 'x'), { text: usage, code: 2 });
     assert.deepEqual(run(root, ['list', '--agent', 'retro', '--bogus'], ''), { text: usage, code: 2 });
     const none = run(root, ['add', '--agent', 'retro'], 'retro: abc — 3 turns read, 0 hunks\nclean\n');
     assert.equal(none.code, 2);
     assert.match(none.text, /^rejected: nothing recorded/);
     assert.equal(fs.existsSync(rejected.rejectedFile(root)), false, 'a refused add wrote anyway');
   });

   test('the command line reads stdin and prints the line', () => {
     const root = tmp('fankeel-rejected-');
     const r = spawnSync(process.execPath, [SCRIPT, 'add', '--agent', 'slimmer', '--root', root], { input: 'needs approval: delete memory/c.md — old\n', encoding: 'utf8', timeout: 30000 });
     assert.equal(r.status, 0, r.stderr);
     assert.match(r.stdout, /^rejected: 1 new, 0 already recorded — .*rejected\.json\n$/);
     const l = spawnSync(process.execPath, [SCRIPT, 'list', '--agent', 'slimmer', '--root', root], { encoding: 'utf8', timeout: 30000 });
     assert.match(l.stdout, /^rejected earlier — slimmer: 1\n- delete memory\/c\.md — old \(\d{4}-\d{2}-\d{2}\)\n$/);
   });

   // The agents say what their brief's rejected earlier block is and how the
   // session that sends them keeps the record; the skills that send them say
   // the three steps in order. Task 2 calls readsTheRecord('retro') and before().
   const flat = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');
   function before(text, ...parts) {
     let last = -1;
     for (const p of parts) {
       const i = text.indexOf(p, last + 1);
       assert.ok(i > last, 'missing or out of order: ' + p);
       last = i;
     }
   }
   function readsTheRecord(agent) {
     const text = flat('agents/fankeel-' + agent + '.md');
     const job = text.slice(text.indexOf('## Job'), text.indexOf('## Return'));
     const ret = text.slice(text.indexOf('## Return'), text.indexOf('## Refuse'));
     assert.ok(job.includes('`rejected earlier — ' + agent + '`'), agent + ' Job does not name its block');
     assert.ok(job.includes('`node <plugin>/scripts/rejected.js list --agent ' + agent + '`'), agent + ' Job does not say where the block comes from');
     assert.ok(ret.includes('`node <plugin>/scripts/rejected.js filter --agent ' + agent + '`'), agent + ' Return lacks the filter step');
     assert.ok(ret.includes('`node <plugin>/scripts/rejected.js add --agent ' + agent + '`'), agent + ' Return lacks the add step');
     const raw = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-' + agent + '.md'), 'utf8');
     const truth = raw.split(/\r?\n/).find((l) => l.startsWith('source_of_truth:')) || '';
     assert.ok(truth.includes('scripts/rejected.js'), agent + ' source_of_truth lacks rejected.js');
   }

   test('the slimmer reads the rejected earlier block and names the filter and add steps', () => readsTheRecord('slimmer'));

   test('the slimmer\'s needs approval: lines are the shape rejected.js records', () => {
     const text = flat('agents/fankeel-slimmer.md');
     const ret = text.slice(text.indexOf('## Return'), text.indexOf('## Refuse'));
     for (const shape of ['`needs approval: delete <path> — ', '`needs approval: merge <path>, <path> — ', '`needs approval: correct <path> — ']) {
       assert.ok(ret.includes(shape), 'Return lacks ' + shape);
     }
     const got = rejected.proposals('needs approval: delete memory/x.md — - [X](x.md) — hook\nneeds approval: merge memory/a.md, memory/b.md — one subject\nneeds approval: correct memory/y.md — says port 8080');
     assert.deepEqual(got.map((p) => [p.kind, p.target]), [['delete', 'memory/x.md'], ['merge', 'memory/a.md,memory/b.md'], ['correct', 'memory/y.md']]);
   });

   test('init step 7 sends the slimmer with the list, filters before the gate and adds what was turned down', () => {
     const text = flat('skills/fankeel-init/SKILL.md');
     const step = text.slice(text.indexOf('## 7. CLAUDE.md'), text.indexOf('## 8. Memory'));
     before(step,
       '`subagent_type: fankeel:fankeel-slimmer`',
       '`node <plugin>/scripts/rejected.js list --agent slimmer`',
       '`node <plugin>/scripts/rejected.js filter --agent slimmer`',
       '`node <plugin>/scripts/rejected.js add --agent slimmer`');
     assert.ok(step.includes('`input:` line\'s offer to slim'), 'the gate offer from the session block is not the same dispatch');
   });
   ```

2. Run it and watch it fail.

   ```
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/rejected.test.js
   ```

   Expected: `Cannot find module '../scripts/rejected.js'`.

3. Write the implementation.

   Create `scripts/rejected.js`:

   ```js
   #!/usr/bin/env node
   'use strict';
   // scripts/rejected.js: proposals a user turned down at a gate, kept so the agent
   // that made them does not put them in front of the user again (TODO retro-2) —
   // the retro's skill edits and the slimmer's cuts, merges and deletions, the way
   // scripts/docs-audit.js rejectRun keeps the audit's in .fankeel/audit.json.
   //
   //   node scripts/rejected.js add --agent retro|slimmer [--why <text>] [--root <dir>]   < the turned-down hunks or needs approval: lines
   //   node scripts/rejected.js filter --agent retro|slimmer [--root <dir>]               < the agent's return
   //   node scripts/rejected.js list --agent retro|slimmer [--root <dir>]
   //
   // add prints `rejected: <n> new, <m> already recorded — <file>`, and refuses input
   // holding no proposal with exit 2, writing nothing. filter prints its input
   // without every proposal the record holds and, when it dropped any, a last line
   // `rejected earlier: <n>`. list prints `rejected earlier — <agent>: none`, or that
   // head with `: <n>` and one `- <kind> <target> — <summary> (<date>)` line per
   // entry: the block the session puts in the brief that sends the agent.
   //
   // The record is .fankeel/rejected.json, committed like audit.json:
   //   { "retro": [{ kind, target, text, date, why }], "slimmer": [...] }
   // A proposal is one unified-diff hunk — kind `edit`, target the `+++` path, text
   // its changed lines; an `evidence:` line right above its `@@` goes with it — or one
   // `needs approval: <merge|delete|correct> <path>[, <path>] — <reason>` line, keyed
   // on its kind and paths alone, a merge's two in either order being one proposal.
   // add and filter read both through proposals(), so what is recorded and what is
   // dropped are always the same key.
   const fs = require('node:fs');
   const path = require('node:path');
   const { parseArgs } = require('node:util');
   const registry = require('../lib/registry.js');

   const AGENTS = ['retro', 'slimmer'];
   const VERBS = ['add', 'filter', 'list'];
   const USAGE = 'rejected.js add|filter|list --agent retro|slimmer [--why <text>] [--root <dir>]';
   const APPROVAL = /^needs approval: (merge|delete|correct) (.+?)(?: — (.*))?$/;
   const HUNK_LINE = /^[ +\-\\]/;
   const SUMMARY = 100;

   const rejectedFile = (root) => path.join(root, '.fankeel', 'rejected.json');
   const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

   function readRejected(root) {
       try {
           const parsed = JSON.parse(fs.readFileSync(rejectedFile(root), 'utf8'));
           return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
       } catch {
           return {};
       }
   }

   function writeRejected(root, data) {
       const file = rejectedFile(root);
       fs.mkdirSync(path.dirname(file), { recursive: true });
       fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
       return file;
   }

   // An edit is its file and its changed lines, spacing aside; the other kinds are
   // their paths, as docs-audit.js rejectKey keys a merge.
   function keyOf(p) {
       const target = p.kind === 'merge'
           ? String(p.target).split(',').map((s) => s.trim()).filter(Boolean).sort().join(',')
           : norm(p.target);
       return p.kind + '\u0000' + target + (p.kind === 'edit' ? '\u0000' + norm(p.text) : '');
   }

   // Every proposal in an agent's return, in order: { kind, target, text, from, to },
   // from and to the first and last line it covers. A hunk runs from its `@@` to the
   // last line before the next `@@`, `--- `, `diff ` or a line that is not part of a
   // hunk; blank lines inside it stay in, blank lines after it do not.
   function proposals(text) {
       const lines = String(text).split(/\r?\n/);
       const out = [];
       let file = null;
       for (let i = 0; i < lines.length; i++) {
           const line = lines[i];
           const plus = /^\+\+\+ (?:b\/)?(.+?)\s*$/.exec(line);
           if (plus && i > 0 && lines[i - 1].startsWith('--- ')) {
               file = plus[1];
               continue;
           }
           const ask = APPROVAL.exec(line.trim());
           if (ask) {
               out.push({ kind: ask[1], target: ask[2].split(',').map((s) => s.trim()).join(','), text: ask[3] || '', from: i, to: i });
               continue;
           }
           if (!line.startsWith('@@') || !file) continue;
           let to = i;
           for (let j = i + 1; j < lines.length; j++) {
               const l = lines[j];
               if (l.startsWith('@@') || l.startsWith('--- ') || l.startsWith('diff ')) break;
               if (l !== '' && !HUNK_LINE.test(l)) break;
               if (l !== '') to = j;
           }
           const changed = lines.slice(i + 1, to + 1).filter((l) => /^[+-]/.test(l));
           const from = i > 0 && lines[i - 1].startsWith('evidence:') ? i - 1 : i;
           if (changed.length) out.push({ kind: 'edit', target: file, text: changed.join('\n'), from, to });
           i = to;
       }
       return out;
   }

   const recorded = (root, agent) => {
       const list = readRejected(root)[agent];
       return (Array.isArray(list) ? list : []).filter((e) => e && typeof e.kind === 'string' && e.target);
   };

   function reject(root, agent, text, why, at = Date.now()) {
       const found = proposals(text);
       if (!found.length) return { found: 0, added: 0, already: 0, file: rejectedFile(root) };
       const data = readRejected(root);
       const list = Array.isArray(data[agent]) ? data[agent] : [];
       const have = new Set(recorded(root, agent).map(keyOf));
       let added = 0;
       for (const p of found) {
           const key = keyOf(p);
           if (have.has(key)) continue;
           have.add(key);
           list.push({ kind: p.kind, target: p.target, text: p.text, date: new Date(at).toISOString().slice(0, 10), why: why || '' });
           added++;
       }
       data[agent] = list;
       return { found: found.length, added, already: found.length - added, file: writeRejected(root, data) };
   }

   // A `--- `/`+++ ` pair left with no `@@` under it, once its hunks are gone, goes too.
   function dropBareHeaders(lines) {
       const out = [];
       for (let i = 0; i < lines.length; i++) {
           if (lines[i].startsWith('--- ') && /^\+\+\+ /.test(lines[i + 1] || '')) {
               let j = i + 2;
               while (j < lines.length && !lines[j].startsWith('@@') && !lines[j].startsWith('--- ') && !lines[j].startsWith('diff ')) j++;
               if (j >= lines.length || !lines[j].startsWith('@@')) {
                   i++;
                   continue;
               }
           }
           out.push(lines[i]);
       }
       return out;
   }

   function filter(root, agent, text) {
       const have = new Set(recorded(root, agent).map(keyOf));
       const drop = new Set();
       let dropped = 0;
       for (const p of proposals(text)) {
           if (!have.has(keyOf(p))) continue;
           dropped++;
           for (let i = p.from; i <= p.to; i++) drop.add(i);
       }
       if (!dropped) return { text: String(text), dropped: 0 };
       const kept = String(text).split(/\r?\n/).filter((_, i) => !drop.has(i));
       return { text: dropBareHeaders(kept).join('\n'), dropped };
   }

   function listLines(root, agent) {
       const list = recorded(root, agent);
       if (!list.length) return ['rejected earlier — ' + agent + ': none'];
       return ['rejected earlier — ' + agent + ': ' + list.length].concat(list.map((e) => {
           const first = String(e.text || '').split(/\r?\n/).find((l) => l.trim()) || e.why || '';
           const summary = norm(first).slice(0, SUMMARY);
           return '- ' + e.kind + ' ' + e.target + (summary ? ' — ' + summary : '') + ' (' + e.date + ')';
       }));
   }

   function readStdin() {
       try {
           return fs.readFileSync(0, 'utf8');
       } catch {
           return '';
       }
   }

   // input stands in for stdin and now for the clock, so a test needs neither.
   function main(argv, input, now = Date.now()) {
       let parsed;
       try {
           parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: { agent: { type: 'string' }, why: { type: 'string' }, root: { type: 'string' } } });
       } catch (e) {
           return { text: USAGE, code: 2 };
       }
       const { values, positionals } = parsed;
       const verb = positionals[0];
       if (!VERBS.includes(verb) || !AGENTS.includes(values.agent)) return { text: USAGE, code: 2 };
       const root = registry.resolveRoot(values.root || undefined);
       if (verb === 'list') return { text: listLines(root, values.agent).join('\n'), code: 0 };
       const text = input === undefined ? readStdin() : input;
       if (verb === 'filter') {
           const r = filter(root, values.agent, text);
           return { text: r.dropped ? r.text.replace(/\s+$/, '') + '\n\nrejected earlier: ' + r.dropped : r.text, code: 0 };
       }
       const r = reject(root, values.agent, text, values.why, now);
       if (!r.found) return { text: 'rejected: nothing recorded — the input holds no diff hunk and no `needs approval:` line', code: 2 };
       return { text: 'rejected: ' + r.added + ' new, ' + r.already + ' already recorded — ' + r.file, code: 0 };
   }

   if (require.main === module) {
       const r = main(process.argv.slice(2));
       process.stdout.write(r.text + (r.text.endsWith('\n') ? '' : '\n'));
       process.exit(r.code);
   }

   module.exports = { main, proposals, reject, filter, listLines, readRejected, keyOf, rejectedFile };
   ```

4. Write the slimmer's half.

   In `agents/fankeel-slimmer.md`, frontmatter, replace `last_verified: 2026-11-09` with `last_verified: 2026-11-15` and the `source_of_truth:` line with:

   ```md
   source_of_truth: scripts/input-check.js, scripts/rejected.js
   ```

   In `agents/fankeel-slimmer.md`, `## Job`, after the last paragraph (the one that ends `widening beyond the own project needs the user asked first.`), add a paragraph:

   ```md
   Your brief may carry a `rejected earlier — slimmer` block: what
   `node <plugin>/scripts/rejected.js list --agent slimmer` printed, one line
   per cut, merge or deletion a user turned down at an earlier gate. Propose
   none of them again — not the same hunk, not the same `merge` pair in either
   order, not the same file to delete or correct.
   ```

   In `agents/fankeel-slimmer.md`, `## Return`, replace the sentence `A cut that removes a whole memory file is listed separately under `needs approval:` with the file's path and the one line of MEMORY.md that points at it; that file is not in any diff.` (:53-56) with:

   ```md
   A cut that removes a whole memory file is listed separately under
   `needs approval:`, one line each, in the shape
   `needs approval: delete <path> — <the MEMORY.md line that points at it>`;
   a merge is `needs approval: merge <path>, <path> — <the subject they share>`
   and a stale entry the code contradicts is
   `needs approval: correct <path> — <the line that is false>`. That file is
   not in any diff.
   ```

   In `agents/fankeel-slimmer.md`, `## Return`, after the paragraph that ends `once the fixer has removed its line.` (:64), add a paragraph:

   ```md
   The session keeps a record of what the user turns down. Before the gate it
   pipes this return through
   `node <plugin>/scripts/rejected.js filter --agent slimmer`, which drops
   every hunk and `needs approval:` line the record already holds; after the
   gate it pipes each one the user turned down to
   `node <plugin>/scripts/rejected.js add --agent slimmer`. The next slimmer's
   brief carries what `rejected.js list --agent slimmer` prints.
   ```

5. Write the session's side for the slimmer.

   In `skills/fankeel-init/SKILL.md`, frontmatter, replace `last_verified: 2026-11-09` with `last_verified: 2026-11-15`; `source_of_truth` stays.

   In `skills/fankeel-init/SKILL.md`, `## 7. CLAUDE.md`, replace the bullet `- Cuts for size go to one `subagent_type: fankeel:fankeel-slimmer`, never here.` (:203) with:

   ```md
   - Cuts for size go to one `subagent_type: fankeel:fankeel-slimmer`, never here.
     Its brief carries what `node <plugin>/scripts/rejected.js list --agent slimmer`
     prints, the `rejected earlier — slimmer` block. Pipe its return through
     `node <plugin>/scripts/rejected.js filter --agent slimmer` and gate on what
     that prints; every hunk and `needs approval:` line the user turns down goes
     on stdin to `node <plugin>/scripts/rejected.js add --agent slimmer`. The
     `input:` line's offer to slim, at any stage, sends the slimmer the same way.
   ```

6. Run it and watch it pass.

   ```
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/rejected.test.js tests/agents.test.js tests/memory-rules.test.js tests/init-ci.test.js tests/init-auto-mode.test.js tests/worktree-docs.test.js tests/inflight-text.test.js tests/todo-gap-wording-c.test.js tests/todo-skill-wording-b.test.js
   ```

   Expected: all pass — nine in `tests/rejected.test.js`, and the agent and init-skill tests unchanged because no string they match was removed and init :175-190 did not move. In the first test, `HUNK_A` begins at line index 3 of `retroReturn(HUNK_A, HUNK_B)` (title, `---`, `+++`, then the evidence line) and ends at index 7, the context line before `HUNK_B`'s evidence line; if the indices differ, fix `proposals`, not the test.

7. Commit.

   ```
   git add scripts/rejected.js tests/rejected.test.js agents/fankeel-slimmer.md skills/fankeel-init/SKILL.md
   git commit -m "feat: rejected.js keeps turned-down slimmer and retro proposals" -m "- add, filter, list over .fankeel/rejected.json, keyed like docs-audit rejectKey — scripts/rejected.js
   - brief carries rejected earlier; needs approval lines in the shape rejected.js reads — agents/fankeel-slimmer.md
   - step 7 sends the slimmer with list, filters before the gate, adds what was turned down — skills/fankeel-init/SKILL.md
   - a recorded proposal is filtered from the next return; agent and skill text pinned — tests/rejected.test.js" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Task 2: retro 讀被拒紀錄，land 與 retro-all 記下被拒的 hunk（retro-2）

**Files:**
- Modify: `agents/fankeel-retro.md` — Job 加 `rejected earlier — retro` 區塊的讀法；Return 加 session 閘門前 `filter`、閘門後 `add`、下次 brief 帶 `list`；frontmatter `last_verified`、`source_of_truth`
- Modify: `skills/fankeel-land/SKILL.md` — 匯出後派 retro 那段（:289-295）：prompt 帶 `list` 印的區塊，`改進建議` 前 `filter`，被拒的 hunk 交 `add`；frontmatter 不動
- Modify: `skills/fankeel-retro-all/SKILL.md` — 第 2 步派 retro 的 prompt 帶 `list` 印的區塊；第 4 步報告先過 `filter` 再交 `record.js retro --cross` 與問，被拒的 hunk 交 `add`；四處刪字守住 5400 bytes；`last_verified`
- Read: `tests/skill-size.test.js` — retro-all 的上限 5400（:30）
- Read: `tests/todo-gap-wording-c.test.js` — retro-all :77 以行號讀（:15）
- Read: `tests/retro-all-facets.test.js` — 比對 retro-all 的字串
- Read: `scripts/rejected.js` — Task 1 的 CLI 與 `proposals()` 認得的格式
- Read: `tests/agents.test.js` — 比對 retro 的 regex（:459-475），不可打破
- Read: `tests/stages.test.js` — 比對 land 的 retro 段（:1095-1108），不可打破
- Read: `tests/worktree-land-order.test.js` — `last_verified: 2026-11-14` 被 :32 釘住
- Test: `tests/rejected.test.js`

**Interfaces:**
- Consumes: Task 1 的 `node <plugin>/scripts/rejected.js add|filter|list --agent retro` 與 `proposals()` 認得的 unified diff hunk（前一行可為 `evidence:`）；Task 1 在 `tests/rejected.test.js` 定義的 `flat`、`before`、`readsTheRecord`。
- Produces: retro agent 檔的約定——brief 可帶 `rejected earlier — retro` 區塊；land 與 retro-all 兩個 skill 寫明派 retro 時的 `list`／`filter`／`add` 三步。本組之外沒有人使用。

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural: dispatchFor floor opus, effort high (lib/profile.js:461)

1. Write the failing test.

   In `tests/rejected.test.js`, at the end of the file, add:

   ```js
   test('the retro reads the rejected earlier block and names the filter and add steps', () => readsTheRecord('retro'));

   test('land sends the retro with the list, filters before 改進建議 and adds what was turned down', () => {
     const text = flat('skills/fankeel-land/SKILL.md');
     const para = text.slice(text.indexOf('The review follows with no second question'), text.indexOf('and stand down. A land brain'));
     before(para,
       '`node <plugin>/scripts/rejected.js list --agent retro`',
       '`node <plugin>/scripts/rejected.js filter --agent retro`',
       'headed `改進建議`',
       '`node <plugin>/scripts/rejected.js add --agent retro`');
   });

   test('retro-all sends each retro with the list, filters the report before the gate and adds what was turned down', () => {
     const text = flat('skills/fankeel-retro-all/SKILL.md');
     const read = text.slice(text.indexOf('## 2. Read'), text.indexOf('## 3. Rank'));
     before(read, '`subagent_type: fankeel:fankeel-retro`', '`node <plugin>/scripts/rejected.js list --agent retro`');
     const gate = text.slice(text.indexOf('## 4. File, then the gate'), text.indexOf('## 5.'));
     before(gate,
       '`node <plugin>/scripts/rejected.js filter --agent retro`',
       '`node <plugin>/scripts/record.js retro --cross`',
       'Ask with `AskUserQuestion`',
       '`node <plugin>/scripts/rejected.js add --agent retro`');
   });
   ```

2. Run it and watch it fail.

   ```
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/rejected.test.js
   ```

   Expected: the three new tests fail (`retro Job does not name its block`, and `missing or out of order: `node <plugin>/scripts/rejected.js list --agent retro`` for land and retro-all); the nine from Task 1 pass.

3. Write the retro's half.

   In `agents/fankeel-retro.md`, frontmatter, replace `last_verified: 2026-11-13` with `last_verified: 2026-11-15` and the `source_of_truth:` line with:

   ```md
   source_of_truth: scripts/conversation.js, lib/conversation.js, lib/rewrite.js, scripts/rejected.js
   ```

   In `agents/fankeel-retro.md`, `## Job`, after the paragraph that ends `At most five hunks, the strongest first.` (:56), add a paragraph:

   ```md
   Your brief may carry a `rejected earlier — retro` block: what
   `node <plugin>/scripts/rejected.js list --agent retro` printed, one line per
   edit a user turned down at an earlier gate. Return no hunk that makes the
   change one of those lines makes to the same file, reworded or not; a
   candidate only such a hunk would fix is a `rejected:` line ending
   `— turned down earlier`.
   ```

   In `agents/fankeel-retro.md`, `## Return`, after the paragraph that ends `A `backlog:` line becomes a TODO entry only if the user asks.` (:106), add a paragraph:

   ```md
   The session keeps a record of what the user turns down. Before the gate it
   pipes this return through
   `node <plugin>/scripts/rejected.js filter --agent retro`, which drops every
   hunk the record already holds and says `rejected earlier: <n>`; after the
   gate it pipes each hunk the user turned down, with its `---`/`+++` lines, to
   `node <plugin>/scripts/rejected.js add --agent retro`. The next retro's
   brief carries what `rejected.js list --agent retro` prints.
   ```

4. Write the session's side for the retro.

   In `skills/fankeel-land/SKILL.md`, replace the seven lines from `The review follows with no second question: say one` through `goes to one `fankeel:fankeel-fixer` per file. Then` (:289-295) with:

   ```md
   The review follows with no second question: say one
   `subagent_type: fankeel:fankeel-retro`, opus, in the background, prompt
   naming `session <id>`, `bundle <path>` and `<plugin>` and carrying what
   `node <plugin>/scripts/rejected.js list --agent retro` prints, the
   `rejected earlier — retro` block. It reads
   `scripts/conversation.js --bundle <path> --tools`, returns a unified diff
   for `skills/` or `CLAUDE.md`, one `evidence:` line per hunk, and writes
   nothing. Pipe its return through
   `node <plugin>/scripts/rejected.js filter --agent retro`, which drops every
   hunk the user turned down before, and ask on what that prints, as its own
   question headed `改進建議`; an approved hunk goes to one
   `fankeel:fankeel-fixer` per file, and every hunk the user turns down, with
   its `---`/`+++` lines, goes on stdin to
   `node <plugin>/scripts/rejected.js add --agent retro`. Then
   ```

   The next line, `` `node <plugin>/scripts/record.js retro --session <id> --transcript <session>/subagents/agent-<id>.jsonl`, ``, and the rest of the paragraph stay as they are. `last_verified` stays `2026-11-14`.

5. Write retro-all's side.

   In `skills/fankeel-retro-all/SKILL.md`, frontmatter, replace `last_verified: 2026-11-13` with `last_verified: 2026-11-15`; `source_of_truth` stays (no room under the 5400-byte cap).

   In `skills/fankeel-retro-all/SKILL.md`, replace the seven lines :31-37, from `` A `retro: none` bundle gets one `subagent_type: fankeel:fankeel-retro`, `` through `` `node <plugin>/scripts/record.js retro --bundle <id8>`: the next list shows `filed`. ``, with these seven:

   ```md
   A `retro: none` bundle gets one `subagent_type: fankeel:fankeel-retro`,
   on its pinned opus, prompt `session <id8>`, `bundle <path>`, `<plugin>`, `source local|imported` as the
   list says, `card <path>` — that import's `project.md` — or `card none`,
   and what `node <plugin>/scripts/rejected.js list --agent retro`
   prints. Send at most `dispatch.inflight` in one response (eight by
   default), saying how many and on which model. Pipe each to
   `node <plugin>/scripts/record.js retro --bundle <id8>`: the next list shows `filed`.
   ```

   In `skills/fankeel-retro-all/SKILL.md`, replace the two lines :73-74, `` Pipe the report to `node <plugin>/scripts/record.js retro --cross`, which files `` and `` it as its own section of the month's records file; keep the `#x-<date>` anchor ``, with these two:

   ```md
   Pipe the report through `node <plugin>/scripts/rejected.js filter --agent retro`,
   then to `node <plugin>/scripts/record.js retro --cross`; keep the `#x-<date>` anchor
   ```

   Lines :75-77 stay as they are. In `skills/fankeel-retro-all/SKILL.md`, replace the one line :78, `applied before the answer.`, with these two:

   ```md
   applied before the answer. Pipe each turned-down hunk, `---`/`+++` too, to
   `node <plugin>/scripts/rejected.js add --agent retro`.
   ```

   Then the four cuts in `skills/fankeel-retro-all/SKILL.md` that keep the file under its cap, each one line for one line:

   ```md
   :24  `fankeel <version>`, which `record.js import` recorded.
     →  `fankeel <version>`.
   :83  a masked `project.md` the reader needs to check architecture findings. Then run
     →  a masked `project.md` for checking architecture findings. Then run
   :90  `node <plugin>/scripts/record.js import <zip>` checks every entry against its
     →  `node <plugin>/scripts/record.js import <zip>` checks each entry's
   :91  CRC and the manifest's sha256, puts the bundles in `.fankeel/bundles/` (a name
     →  CRC and sha256, puts the bundles in `.fankeel/bundles/` (a name
   :94  that returned `needs: zip`, or an older session from another computer — is asked of the
     →  that returned `needs: zip`, or an older one from another computer — is asked of the
   ```

   The file goes from 97 lines and 5397 bytes to 98 lines and 5393 bytes (measured on a copy, 2026-11-15); `todo.js new` stays on :77. Check with `node scripts/input-check.js --skills` before the run below.

6. Run it and watch it pass.

   ```
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/rejected.test.js tests/agents.test.js tests/retro-facets.test.js tests/conversation-rewrite.test.js tests/stages.test.js tests/worktree-land-order.test.js tests/memory-rules.test.js tests/version-prose.test.js tests/todo-gap-wording-c.test.js tests/todo-skill-wording-b.test.js tests/land-ci.test.js tests/stall-skill.test.js tests/shelf-docs.test.js tests/worktree-docs.test.js tests/retro-all-facets.test.js tests/skill-size.test.js
   ```

   Expected: all pass — twelve in `tests/rejected.test.js`; `tests/skill-size.test.js` sees retro-all at 5393 bytes under its 5400 cap, and `tests/todo-gap-wording-c.test.js` still finds `todo.js new` on retro-all :77; the land paragraph still holds `subagent_type: fankeel:fankeel-retro`, `scripts/conversation.js --bundle <path> --tools` and `scripts/record.js retro --session <id> --transcript` (`tests/stages.test.js:1096-1099`), and land :240 did not move.

7. Commit.

   ```
   git add agents/fankeel-retro.md skills/fankeel-land/SKILL.md skills/fankeel-retro-all/SKILL.md tests/rejected.test.js
   git commit -m "feat: land and retro-all keep turned-down retro hunks" -m "- brief carries rejected earlier; session filters before and adds after the gate — agents/fankeel-retro.md
   - retro prompt carries list, 改進建議 asks on filter, turned-down hunks go to add — skills/fankeel-land/SKILL.md
   - each retro brief carries list, the report is filtered before the gate, turned-down hunks go to add — skills/fankeel-retro-all/SKILL.md
   - retro, land and retro-all text pinned — tests/rejected.test.js" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Task 3: suite.js 認出子行程逾時成片紅（flaky-8），retro-2 進度

**Files:**
- Modify: `scripts/suite.js` — 新增 `redBlocks`、`stallOf`、`busiestNow`、`stallLine`；`main()` 紅燈時記 `stall` 並把那段接在結果行；`waitForRun()` 讀回紀錄時也印；檔頭註解與匯出
- Modify: `docs/90-agent/todo/flaky-8.md` — 內文加一段本輪做到哪
- Modify: `docs/90-agent/todo/retro-2.md` — 內文加一段本輪做到哪（Task 1、Task 2 的結果）
- Read: `scripts/stall.js` — `snap` 子指令與 `snapLine`（:49-54）印的行格式
- Read: `lib/stall.js` — 記錄的 `top` 項目形狀（:141-145）與 `snap()` 寫入的 JSON 行（:450-466）
- Read: `lib/suite.js` — `scanLeaves` 的葉子規則（:33-55）、`record()` 會把結果的每個欄位寫進 suite.json（:395-411）
- Read: `tests/suite-retry.test.js` — TAP 假資料的寫法
- Read: `tests/tmp.js` — `tmp(prefix)`
- Read: `scripts/rejected.js` — Task 1 的新檔，retro-2 進度提到的三個動詞
- Test: `tests/suite-stall.test.js`

**Interfaces:**
- Consumes: `scripts/stall.js snap --repo <dir>` 印一行 `snap <ISO> cpu <n>% <alert|ok> — <file>`，exit 0；`<file>` 的最後一行是 JSON，`top: [{ pid, ppid, name, cpu, mem, started, cmd }]`，已依 cpu 由高到低排好（lib/stall.js:147）。
- Produces: `scripts/suite.js` 匯出 `stallOf(result) → { timedOut: number, red: number } | null`、`busiestNow(tree: string, run = spawnSync) → { top: { name: string, pid: number, cpu: number, mem: number }[], file: string } | { top: [], error: string }`、`stallLine(stall, busy) → string`（無 stall 時是 `''`）；suite.json 紅燈紀錄多一個 `stall: { timedOut, red, top, error? }`。本組之外沒有人使用。retro-2 的進度一段只描述 Task 1、Task 2 已 commit 的內容，不產出介面。

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural: dispatchFor floor opus, effort high (lib/profile.js:461)

1. Write the failing test.

   Create `tests/suite-stall.test.js`:

   ```js
   'use strict';
   // flaky-8: a red run that is mostly subprocess ETIMEDOUT says machine stall
   // and names the three busiest processes at that moment.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { stallOf, stallLine, busiestNow } = require('../scripts/suite.js');
   const tmp = require('./tmp.js');

   const T = 'spawnSync git ETIMEDOUT';
   const A = 'Expected values to be strictly equal';

   // One failing leaf per error as node --test's tap reporter prints it, then
   // their parent, which is not a leaf and must not count.
   function leaf(i, error) {
     return '    not ok ' + i + ' - t' + i + '\n      ---\n      duration_ms: 120001\n      type: \'test\'\n'
       + '      location: \'x.test.js:3:1\'\n      failureType: \'testCodeFailure\'\n'
       + '      error: \'' + error + '\'\n      code: \'' + (error === T ? 'ETIMEDOUT' : 'ERR_ASSERTION') + '\'\n      ...';
   }
   function red(errors) {
     const stdout = '# Subtest: g\n' + errors.map((e, i) => leaf(i + 1, e)).join('\n')
       + '\nnot ok 1 - g\n  ---\n  type: \'suite\'\n  ...\n# pass 10\n# fail ' + errors.length + '\n';
     return { ok: false, pass: 10, fail: errors.length, failed: errors.map((e, i) => 't' + (i + 1)), stdout };
   }

   test('stallOf: ETIMEDOUT in more than half the red leaves, at least three, is a stall', () => {
     assert.deepEqual(stallOf(red([T, T, T, A])), { timedOut: 3, red: 4 });
     assert.deepEqual(stallOf(red([T, T, T])), { timedOut: 3, red: 3 });
   });

   test('stallOf: half or fewer, fewer than three, a green run or no TAP is not a stall', () => {
     assert.equal(stallOf(red([T, T, T, A, A, A])), null, 'exactly half is not a majority');
     assert.equal(stallOf(red([T, T])), null, 'two slow children are not a machine stall');
     assert.equal(stallOf(red([A, A, A])), null);
     assert.equal(stallOf({ ...red([T, T, T]), ok: true }), null);
     assert.equal(stallOf({ ok: false, stdout: '' }), null);
     assert.equal(stallOf({ ok: false }), null);
     assert.equal(stallOf(null), null);
   });

   test('stallLine names the counts and the busiest three, or why they are unknown', () => {
     const top = [{ name: 'cloud-drive-daemon.exe', pid: 4410, cpu: 41.2, mem: 1 }, { name: 'dllhost.exe', pid: 88, cpu: 12, mem: 1 }, { name: 'node.exe', pid: 9, cpu: 3.5, mem: 1 }];
     assert.equal(stallLine({ timedOut: 64, red: 70 }, { top }),
       ' — machine stall: 64 of 70 red tests hit a subprocess ETIMEDOUT; busiest now: cloud-drive-daemon.exe (pid 4410) 41.2% cpu, dllhost.exe (pid 88) 12% cpu, node.exe (pid 9) 3.5% cpu');
     assert.equal(stallLine({ timedOut: 3, red: 4 }, { top: [], error: 'stall.js snap exited 1' }),
       ' — machine stall: 3 of 4 red tests hit a subprocess ETIMEDOUT; busiest now: unknown — stall.js snap exited 1');
     // A recorded stall carries its own top, so --wait prints it from suite.json alone.
     const rec = { timedOut: 3, red: 4, top: top.slice(0, 1) };
     assert.match(stallLine(rec, rec), /busiest now: cloud-drive-daemon\.exe \(pid 4410\) 41\.2% cpu$/);
     assert.equal(stallLine(null, null), '');
   });

   test('busiestNow runs stall.js snap on the tree and reads the first three of the record it names', () => {
     const dir = tmp('fankeel-stall-');
     const file = path.join(dir, '2026-11-15.jsonl');
     const older = JSON.stringify({ at: 1, top: [{ pid: 1, name: 'old.exe', cpu: 99, mem: 1 }] });
     const rows = ['a', 'b', 'c', 'd', 'e'].map((n, i) => ({ pid: 10 + i, ppid: 1, name: n + '.exe', cpu: 50 - i * 10, mem: 1024 * (i + 1), started: null, cmd: n }));
     fs.writeFileSync(file, older + '\n' + JSON.stringify({ at: 2, top: rows }) + '\n');
     const calls = [];
     const run = (cmd, args, opts) => {
       calls.push({ cmd, args, opts });
       return { status: 0, stdout: 'snap 2026-11-15T06:00:00.000Z cpu 97% alert — ' + file + '\n' };
     };
     const got = busiestNow('F:/tree', run);
     assert.deepEqual(got.top, [
       { name: 'a.exe', pid: 10, cpu: 50, mem: 1024 },
       { name: 'b.exe', pid: 11, cpu: 40, mem: 2048 },
       { name: 'c.exe', pid: 12, cpu: 30, mem: 3072 },
     ]);
     assert.equal(got.file, file);
     assert.equal(calls.length, 1);
     assert.equal(calls[0].cmd, process.execPath);
     assert.equal(path.basename(calls[0].args[0]), 'stall.js');
     assert.deepEqual(calls[0].args.slice(1), ['snap', '--repo', 'F:/tree']);
     assert.equal(calls[0].opts.timeout, 60000);
   });

   test('busiestNow: a snap that fails or names no readable file gives no processes and why', () => {
     assert.deepEqual(busiestNow('t', () => ({ status: 1, stdout: '' })), { top: [], error: 'stall.js snap exited 1' });
     assert.deepEqual(busiestNow('t', () => ({ status: null, error: { code: 'ETIMEDOUT' } })), { top: [], error: 'stall.js snap ETIMEDOUT' });
     const gone = path.join(tmp('fankeel-stall-'), 'none.jsonl');
     assert.deepEqual(busiestNow('t', () => ({ status: 0, stdout: 'snap x cpu 1% ok — ' + gone + '\n' })), { top: [], error: 'no snapshot readable at ' + gone });
   });
   ```

2. Run it and watch it fail.

   ```
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/suite-stall.test.js
   ```

   Expected: every test fails with `TypeError: stallOf is not a function` (and the same for `stallLine`, `busiestNow`) — suite.js does not export them yet.

3. Write the implementation.

   In `scripts/suite.js`, line 71, take `spawnSync` alongside `execFileSync`:

   ```js
   const { execFileSync, spawnSync } = require('node:child_process');
   ```

   In `scripts/suite.js`, directly after `lineOf()` (ends at :115), add:

   ```js
   // flaky-8: a red run whose failing tests mostly died on a subprocess ETIMEDOUT
   // — tests/subprocess-timeout.js gives every synchronous child 120 s — is the
   // machine stalling, not the code. STALL_MIN keeps one or two slow children
   // from calling a real red a stall.
   const STALL_MIN = 3;
   const TIMED_OUT = /\bETIMEDOUT\b/;
   const STALL_SNAP_MS = 60000;
   const TOP_N = 3;

   // The failing leaves of node --test TAP, each with the yaml block under it, by
   // the leaf rule of lib/suite.js scanLeaves, which that module does not export:
   // a parent prints after its children, so a point shallower than the last is not a leaf.
   function redBlocks(text) {
       const out = [];
       let prev = -1;
       let open = null;
       for (const line of String(text).split(/\r?\n/)) {
           const point = /^(\s*)(not )?ok \d+ - (.+)$/.exec(line);
           if (point) {
               const indent = point[1].length;
               open = null;
               if (point[2] && indent >= prev && !/\s#\s*(TODO|SKIP)\b/i.test(point[3])) {
                   open = { name: point[3], body: '' };
                   out.push(open);
               }
               prev = indent;
               continue;
           }
           if (open) open.body += line + '\n';
       }
       return out;
   }

   // { timedOut, red } where ETIMEDOUT is in more than half the failing leaves and
   // in at least STALL_MIN of them, else null. A green run, a retried-green one and
   // a runner that printed no TAP are never a stall.
   function stallOf(result) {
       if (!result || result.ok === true || typeof result.stdout !== 'string' || !result.stdout) return null;
       const red = redBlocks(result.stdout);
       const timedOut = red.filter((b) => TIMED_OUT.test(b.body)).length;
       if (timedOut < STALL_MIN || timedOut * 2 <= red.length) return null;
       return { timedOut, red: red.length };
   }

   // The three busiest processes now, from one `scripts/stall.js snap` — two samples
   // 2 s apart, ranked by the cpu spent between them (lib/stall.js busiest) — read
   // back from the record file its line names. { top: [{ name, pid, cpu, mem }], file }
   // or { top: [], error }. run is spawnSync; a test hands in its own.
   function busiestNow(tree, run = spawnSync) {
       const r = run(process.execPath, [path.join(__dirname, 'stall.js'), 'snap', '--repo', tree], { encoding: 'utf8', windowsHide: true, timeout: STALL_SNAP_MS });
       if (!r || r.status !== 0) {
           const why = r && r.error ? (r.error.code || r.error.message) : 'exited ' + (r ? r.status : '?');
           return { top: [], error: 'stall.js snap ' + why };
       }
       const out = String(r.stdout || '').trim();
       const at = out.lastIndexOf(' — ');
       const file = at >= 0 ? out.slice(at + 3).trim() : '';
       let rec = null;
       try {
           const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
           rec = JSON.parse(lines[lines.length - 1]);
       } catch (e) {
           return { top: [], error: 'no snapshot readable at ' + (file || '(no path printed)') };
       }
       const top = (Array.isArray(rec.top) ? rec.top : []).slice(0, TOP_N)
           .map((p) => ({ name: String(p.name || '?'), pid: p.pid, cpu: Number(p.cpu) || 0, mem: Number(p.mem) || 0 }));
       return { top, file };
   }

   // ` — machine stall: <n> of <m> red tests hit a subprocess ETIMEDOUT; busiest now:
   // <name> (pid <pid>) <cpu>% cpu, ...`, or '' with no stall. busy is busiestNow's
   // answer or a recorded `stall`, which carries the same top and error.
   function stallLine(stall, busy) {
       if (!stall) return '';
       const b = busy || {};
       const top = Array.isArray(b.top) ? b.top : [];
       const names = top.length
           ? top.map((p) => p.name + ' (pid ' + p.pid + ') ' + p.cpu + '% cpu').join(', ')
           : 'unknown — ' + (b.error || 'no snapshot');
       return ' — machine stall: ' + stall.timedOut + ' of ' + stall.red + ' red tests hit a subprocess ETIMEDOUT; busiest now: ' + names;
   }
   ```

   In `scripts/suite.js`, in `waitForRun()`, replace the line `return { text: lineOf(rec) + failed, ok: rec.ok === true };` with:

   ```js
               return { text: lineOf(rec) + stallLine(rec.stall, rec.stall) + failed, ok: rec.ok === true };
   ```

   In `scripts/suite.js`, in `main()`, replace the two lines `if (given) result.tree = given;` and `const file = suite.record(root, data, result);` with:

   ```js
       if (given) result.tree = given;
       // flaky-8: sampled before record(), while the stall that made the run red may still be on.
       const stall = stallOf(result);
       const busy = stall ? busiestNow(tree) : null;
       if (stall) result.stall = { ...stall, top: busy.top, ...(busy.error ? { error: busy.error } : {}) };
       const file = suite.record(root, data, result);
   ```

   In `scripts/suite.js`, in `main()`'s last `return`, put the stall right after the totals — replace `lineOf(result) + many + retried` with `lineOf(result) + stallLine(stall, busy) + many + retried`, so the line reads:

   ```js
       return { text: ownerLines(root, tree, file, result, values.session, ranIn) + lineOf(result) + stallLine(stall, busy) + many + retried + noFast + tap + cov + (file ? '' : ' (not recorded: the entry has no started stamp)'), ok: result.ok };
   ```

   In `scripts/suite.js`, in the header comment, after the line `// Two or more red files still fail.` (:20), add:

   ```js
   // A red run whose failing tests are mostly a subprocess ETIMEDOUT, at least three of
   // them, is a machine stall (flaky-8): the line adds ` — machine stall: <n> of <m> red
   // tests hit a subprocess ETIMEDOUT; busiest now: <three processes>`, from one
   // scripts/stall.js snap, and suite.json keeps it under `stall` { timedOut, red, top, error? }.
   ```

   In `scripts/suite.js`, replace the last line's export with:

   ```js
   module.exports = { main, waitLine, browserProblem, stallOf, stallLine, busiestNow };
   ```

4. Run it and watch it pass.

   ```
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/suite-stall.test.js tests/suite-wait.test.js tests/suite-retry.test.js
   ```

   Expected: all pass; `suite-wait` and `suite-retry` still pass because a green or non-stall record has no `stall` and `stallLine` returns `''`.

5. Note the progress in the TODO entry.

   In `docs/90-agent/todo/flaky-8.md`, after the `完成條件：` line (the last line), add:

   ```md

   2026-11-15 task-20261115T061851：`scripts/suite.js` 紅燈時從 TAP 數失敗葉子，帶 `ETIMEDOUT` 的超過一半且至少 3 條就在結果行接上 ` — machine stall: <n> of <m> red tests hit a subprocess ETIMEDOUT; busiest now: <前三名行程>`，前三名取自一次 `scripts/stall.js snap`，suite.json 留在 `stall`（`tests/suite-stall.test.js`）。完成條件的後半由此滿足；連跑三次整套的前半在這輪 verify 量。元凶（雲端同步／防毒掃暫存目錄）還沒查。
   ```

6. Note the retro-2 progress.

   In `docs/90-agent/todo/retro-2.md`, after the `完成條件：` line (the last line), add:

   ```md

   2026-11-15 task-20261115T061851：新增 `scripts/rejected.js`（`add`／`filter`／`list --agent retro|slimmer`），被拒的 diff hunk 與 `needs approval:` 行記在 `.fankeel/rejected.json`，鍵照 `scripts/docs-audit.js` 的 `rejectKey`。派 retro 的兩條路都接上：`skills/fankeel-land/SKILL.md` 匯出後那段與 `skills/fankeel-retro-all/SKILL.md` 第 2 步，prompt 都帶 `rejected.js list --agent retro` 印的區塊；land 在 `改進建議` 前、retro-all 在彙整報告歸檔與問之前先 `filter`，被拒的 hunk 交 `add`。`skills/fankeel-init/SKILL.md` 第 7 步派 slimmer 時同樣三步；兩個 agent 檔寫明 brief 的 `rejected earlier` 區塊。`tests/rejected.test.js` 釘住被拒的同一條不再出現在下一次回傳，也釘住三個 skill 裡三步的順序。完成條件由此滿足，關條目留給 land。
   ```

   The note states what Task 1 and Task 2 build. Task 2 may still be running beside this task, so paste the note as written rather than check it against HEAD; land reads the entry again before it closes it.

7. Commit.

   ```
   git add scripts/suite.js tests/suite-stall.test.js docs/90-agent/todo/flaky-8.md docs/90-agent/todo/retro-2.md
   git commit -m "feat: suite.js names a machine stall on an ETIMEDOUT red" -m "- red run mostly subprocess ETIMEDOUT marked machine stall with top three processes — scripts/suite.js
   - stallOf, stallLine, busiestNow pinned — tests/suite-stall.test.js
   - progress note — docs/90-agent/todo/flaky-8.md
   - progress note — docs/90-agent/todo/retro-2.md" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Coverage

| promise | task |
|---|---|
| 其餘七條照 survey 報告（survey.md 的 do now）各自修，plan 分組。— flaky-8：測試｜整套 git 逾時成片紅 | Task 3 |
| 其餘七條照 survey 報告（survey.md 的 do now）各自修，plan 分組。— retro-2：slimmer、retro｜被拒會重提 | Task 1, Task 2, Task 3（進度一段） |
| scripts/suite.js — 認出 git ETIMEDOUT 成片紅（整套 git 逾時成片紅） | Task 3 |
| agents/fankeel-retro.md、scripts/docs-audit.js 鄰近 — retro 讀被拒紀錄不再重提（slimmer、retro｜被拒會重提） | Task 1（新檔 `scripts/rejected.js`，照 docs-audit.js 的 rejectRun；docs-audit.js 本身不改）, Task 2 |
| flaky-8 完成條件「連跑完整 suite 三次，沒有任何一次出現 10 條以上 ETIMEDOUT」 | struck — 量測，不是程式；索引說三次整套在 verify 跑 |
| flaky-8 完成條件「或 suite.js 的紅燈行在 ETIMEDOUT 占多數時明確寫出是機器卡住，並附上當下前三名的行程」 | Task 3 |
| retro-2 完成條件「slimmer 與 retro 被拒的提議各自寫進一份紀錄，下次派出時 brief 帶著它，有測試或檢查釘住同一條不再出現」 | Task 1（紀錄與濾除；init 第 7 步派 slimmer 時 brief 帶 `list`、閘門前 `filter`、被拒後 `add`；測試釘住）, Task 2（派 retro 的兩條路都同樣三步：land 匯出後那段、retro-all 第 2 步的 prompt 與第 4 步的報告與閘門；測試釘住）, Task 3（retro-2 進度一段） |
