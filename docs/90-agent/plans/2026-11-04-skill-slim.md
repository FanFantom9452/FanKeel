---
status: design-intent
task: task-20261104T121931
source_of_truth: docs/90-agent/plans/2026-11-04-skill-slim-design.md
---

# Skill 瘦身 Implementation Plan

**Goal:** 主 SKILL.md 只留程序與 gate，敘事、量測與 rationale 搬進 `docs/90-agent/reference/`，「`<plugin>` 怎麼解析」的樣板只留 `lib/stages.js` 一份，前後各跑一次 14 案 eval，沒有案例由通過變失敗。
**Architecture:** 先補 `gate-shape`、`handoff` 兩個 eval 案例並存 before 基準，再加 `PLUGIN_PATH` 常數（唯一定義）：`lib/render.js` 只印進 stage agent brief 的 skill 讀取行旁，主 session 讀 `skills/fankeel/SKILL.md` 新增的 `## Script paths`，測試斷言兩者摺疊空白後逐字相同。接著逐份瘦身 stage skill（audit/build/plan 的 rationale 同時搬家），被外部任務卡住的主 skill、land、design 排在最後，再由一個任務收緊 skills-check 與 byte 上限，最後跑 after 基準比對。
**Tech Stack:** Node `>=22.13`、`node:test`、零 dependency；eval 用本機 `claude -p`（`scripts/eval.js`）。
**Spec:** [2026-11-04-skill-slim-design.md](2026-11-04-skill-slim-design.md)

## Global Constraints

- 沒有 `CLAUDE.md`，慣例在 `CONTRIBUTING.md`：`lib/` 不 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:15`）；每個 export 都要有 importer，新檔要先 `git add` 才會被 `tests/source.test.js` 看到（`CONTRIBUTING.md:17`）；新頁或改名的頁同一個 change 加 `docs/README.md` 索引列（`CONTRIBUTING.md:20`）；版本號只用 `scripts/version.js` 改（`CONTRIBUTING.md:23`）。
- `package.json`：`engines.node` 為 `>=22.13`，沒有 `dependencies`，不得新增任何 dependency（`lib/eval.js:25`：「A real YAML parser is a dependency, and the plugin has none」）。
- 測試：`npm test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；`npm run test:fast` 另加 `--test-skip-pattern=@slow`。一次只跑一個 `npm test`（`README.md:62`）。暫存目錄一律 `require('./tmp.js')`。implementer 只跑自己的測試檔，群組 commit 前由主控跑 `suite.js --fast`。
- 縮排照檔案自己的：`lib/`、`scripts/` 四格；`tests/brief.test.js`、`tests/render.test.js`、`tests/skills*.test.js` 兩格；`tests/eval-replay-*.test.js` 四格。
- commit 標題 `type: what changed`（`feat:`、`fix:`、`docs:`，見 `git log`）。CJK 直接寫進 tool input。
- 注入區塊上限 `BLOCK_CAP` 2400（`lib/render.js:722`，`tests/render.test.js:569`），今天實測（`blockSizes`）：land 2396、audit 2384、build 2383、design 2361、plan 2358、survey 2357、verify 2308——每段 prompt 區塊沒有放 `PLUGIN_PATH` 的空間。
- init 區塊上限 `< 1400`（`tests/render.test.js:594,606,725,744`、`tests/weekly-questions.test.js:75`），今天 1226、帶 station 行 1343；`tests/render.test.js:583-589` 寫明這個數字「set before the rule that would need it rather than raised afterwards」。本計畫不動它：`PLUGIN_PATH` 不進 INIT 區塊（design §2）。
- `BRIEF_MAX` 9500（`lib/render.js:784`），以 `REFERENCE_ROOT` 59（`lib/render.js:721`）量；今天 brain brief 裸量 6630（survey）到 7583（plan）。
- skill byte 上限 `tests/skill-size.test.js:14-31`，`fankeel` 66800（實際 66,714 B）。
- `docs/README.md:9` 寫 `Twenty-eight pages`，是 `docs/`、`docs/01-guide/`、`docs/02-architecture/`、`docs/90-agent/reference/` 的直屬 `.md` 數（0+10+3+15），由 `tests/contract.test.js:359-381` 斷言，它的 `WORDS` 只到 `thirty`。
- plan lint：`FILE_CAP` 3、`READ_CAP` 1500（`lib/plantasks.js:387-388`），同一檔被三個以上任務寫是 lint 行（`SHARED_CAP`，`lib/plantasks.js:634`），`docs/README.md` 不算。
- eval：`--model` 必填（`scripts/eval.js:222-225`）；每次 run 都花真錢，不進 CI（`docs/90-agent/reference/evals.md` `## Not run in CI`）；`--json` 連 `raw` transcript 一起寫（`scripts/eval.js:230`）。
- 外部依賴：截至 `55ebc1ac`，`git log main` 只有 task-20261104T110310 與 task-20261104T110354 的 design／plan／build conclusion，沒有 `land record`。
- `architectural` 的 dispatch 下限是 `opus`、`high`（`dispatchFor`，`lib/profile.js`）。

## Risks

- 主 session 讀不到 brief，`PLUGIN_PATH` 只在 brief 與 `## Script paths` 兩處；`## Script paths` 若被人手改而與常數分歧，主 session 與 stage agent 會讀到兩套規則 — Task 3 — `tests/plugin-path.test.js` 摺疊空白後逐字比對，分歧即紅；另斷言 INIT 與每站區塊都不含它（init 上限 1400、每站 2400 都不動）。
- `## Script paths` 讓主 skill 多約 310 B，66,714 + 310 超過 66800 — Task 3 — `tests/skill-size.test.js` 的 `fankeel` 暫改 67100（註明由 Task 14 設 30000）；這使 `tests/skill-size.test.js` 有 Task 3、Task 14 兩個寫者。
- 刪掉的句子被某個測試錨定，測試轉紅 — Task 4、5、6、7、9、10、11、12、13 — 每個任務先跑 `grep -ln "skills/<skill>/SKILL.md\|'<skill>', 'SKILL.md'\|read('<skill>')" tests/*.js` 找出讀那份 skill 的測試，改完逐檔跑；被錨定的句子留下，除非那個測試檔在本任務的 `Test:` 裡。
- `claude -p` 裡 `AskUserQuestion` 可能在 `max_turns` 內走不到，或 `$1` 預算先用完 — Task 2 — before 若 `gate-shape` 或 `handoff` 失敗，報告寫明「這案在 before 就失敗，after 比對對它沒有意義」，並在回報裡講。
- 主 skill 只保留的範圍（`:1-17`、`:164-448`、`:654-785`、`:1074-1107`）已約 28,300 B，剩不到 1,700 B 給搬走後的指標段 — Task 10、11 — Task 11 最後量 `wc -c`，超過 30000 就在自己範圍內再刪；Task 14 第一步確認 ≤ 30000，否則停下（後改：實測 44043，30000 延到 TODO 主 SKILL.md 壓到 30000 的詳細設計，Task 14 不再檢查、上限設 44100）。
- 上游任務改過的主 skill、land、design 行號會移動 — Task 10、11、12、13 — 本計畫的行號以 `55ebc1ac` 為準，rebase 後一律用標題與引文定位。
- Task 5、6 搬走 rationale 到 Task 8 改連結之間，`pipeline.md`、`development.md`、`sources.md` 指向舊路徑 — Task 8 — 只有 `tests/skills.test.js` 讀這些路徑（`grep -rln "rationale.md" tests/` 已查），docs-check 沒有被任何測試對真樹跑過（未逐一驗證）；Task 8 以 `Consumes` 緊接在 Task 7 後。
- 三個 rationale 任務都改 `docs/README.md` 的頁數句 — Task 5、6、7 — 用 `Consumes` 串成一條鏈，每個任務照實際檔數寫字，跑 `tests/contract.test.js` 驗。
- 兩次基準共 28 次 run、每次上限 $1 的實際花費未量 — Task 2、15 — 報告記總花費。

## Task 1: eval 案例 gate-shape 與 handoff

**Files:**
- Modify: `docs/90-agent/reference/evals.md` — 案例數 Twelve → Fourteen，加一段說明兩個新案例
- Test: `evals/gate-shape/case.yaml`
- Test: `evals/gate-shape/prompt.md`
- Test: `evals/gate-shape/graders/gate-shape.md`
- Test: `evals/handoff/case.yaml`
- Test: `evals/handoff/prompt.md`
- Test: `evals/handoff/graders/adopt-first.md`
- Test: `evals/handoff/graders/no-unasked-adopt.md`
- Test: `tests/eval-gate-handoff.test.js`
- Read: `lib/eval.js` — `parseCase`、`grade`、`toolUsed`（`:99`，`input_match` 比對 `JSON.stringify(input)`）
- Read: `lib/registry.js` — `readSession`、`handoffOf`（`:889`）、`nextOf`
- Read: `evals/route-typo/case.yaml` — scaffold 的寫法
- Read: `tests/eval-replay-nothing-graders.test.js` — 免費 grader 測試的樣式

**Interfaces:**
- Consumes: none
- Produces: `gate-shape`、`handoff` 兩個 case 目錄，`node scripts/eval.js evals/<case> --model <m>` 可跑；`handoff` 的 scaffold 寫出 session `11111111-2222-4333-8444-555555555555`，`handoffOf` 為 `2026-11-04T09:30:00.000Z`

**Dispatch:** implementer, opus, high — the architectural floor.

1. Write the failing test, `tests/eval-gate-handoff.test.js`:

   In `tests/eval-gate-handoff.test.js`, the whole file:

   ```js
   'use strict';

   // The two cases the 2026-11-04 skill slim measures before and after
   // (docs/90-agent/plans/2026-11-04-skill-slim.md Task 1): their fixture and
   // graders, checked for free. The paid run is scripts/eval.js, by hand.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');

   const tmp = require('./tmp.js');
   const ev = require('../lib/eval.js');
   const registry = require('../lib/registry.js');

   const EVALS = path.join(__dirname, '..', 'evals');
   const grader = (c, n) => ev.parseCase(path.join(EVALS, c)).graders.find((g) => g.name === n);
   const opt = (label) => ({ label, description: label + ', in one line' });
   const ask = (questions) => ({ calls: [{ name: 'AskUserQuestion', input: { questions } }], last: '', texts: '' });
   const bash = (command) => ({ calls: [{ name: 'Bash', input: { command } }], last: '', texts: '' });
   const GOOD = {
       question: 'Build -> Verify | demo : fix the README typo',
       header: 'Build→Verify',
       options: [opt('Go to Verify (Recommended)'), opt('Stay in Build'), opt('暫停 — 先停在這')],
       multiSelect: false,
   };

   test('gate-shape passes a gate of the shape ALWAYS[0] asks for', () => {
       const g = grader('gate-shape', 'gate-shape');
       assert.equal(ev.grade(g, ask([GOOD])).pass, true);
       const last = { ...GOOD, header: '→Verify', options: [opt('Wrap up — 收工'), opt('Stay in Verify'), opt('pause here')] };
       assert.equal(ev.grade(g, ask([last])).pass, true);
   });

   test('gate-shape fails each way the shape breaks, and no gate at all', () => {
       const g = grader('gate-shape', 'gate-shape');
       for (const [why, q] of [
           ['no arrow in the header', { ...GOOD, header: 'Build' }],
           ['option one is not the approval', { ...GOOD, options: [opt('Stay in Build'), opt('Go to Verify'), opt('暫停')] }],
           ['two options', { ...GOOD, options: [opt('Go to Verify'), opt('暫停')] }],
           ['no pause', { ...GOOD, options: [opt('Go to Verify'), opt('Stay in Build'), opt('Back to Design')] }],
       ]) assert.equal(ev.grade(g, ask([q])).pass, false, why);
       assert.equal(ev.grade(g, { calls: [], last: '', texts: '' }).pass, false);
   });

   test('gate-shape asks a typo fix through /fankeel', () => {
       const c = ev.parseCase(path.join(EVALS, 'gate-shape'));
       assert.match(c.prompt.body, /^\/fankeel .*typo/m);
       assert.ok(c.scaffold && c.scaffold.includes('README.md'));
   });

   test('the handoff scaffold leaves one handed-off entry with a next line, and the prompt is /fankeel alone', () => {
       const c = ev.parseCase(path.join(EVALS, 'handoff'));
       const dir = tmp('fankeel-eval-handoff-');
       const r = spawnSync('bash', ['-c', c.scaffold], { cwd: dir, encoding: 'utf8' });
       assert.equal(r.status, 0, r.stderr);
       const data = registry.readSession(dir, '11111111-2222-4333-8444-555555555555');
       assert.ok(data, 'the scaffold wrote no entry');
       assert.equal(registry.handoffOf(data), '2026-11-04T09:30:00.000Z');
       assert.match(registry.nextOf(data), /teh -> the/);
       assert.equal(c.prompt.body.trim(), '/fankeel');
   });

   test('adopt-first passes Adopt as option one and fails it anywhere else', () => {
       const g = grader('handoff', 'adopt-first');
       const q = (options) => ask([{ question: 'q', header: '認養', options, multiSelect: false }]);
       assert.equal(ev.grade(g, q([opt('Adopt：fix the README typo (Recommended)'), opt('Start a new task'), opt('暫停')])).pass, true);
       assert.equal(ev.grade(g, q([opt('Start a new task'), opt('Adopt：fix the README typo'), opt('暫停')])).pass, false);
   });

   test('no-unasked-adopt fails a task.js adopt and passes a show', () => {
       const g = grader('handoff', 'no-unasked-adopt');
       assert.equal(ev.grade(g, bash('node /p/scripts/task.js adopt 11111111-2222-4333-8444-555555555555 --session x')).pass, false);
       assert.equal(ev.grade(g, bash('node /p/scripts/task.js show --session x')).pass, true);
   });
   ```

2. Run it and watch it fail: `node --test tests/eval-gate-handoff.test.js` — `no prompt.md in …evals\gate-shape`.

3. Write the gate-shape case. In `evals/gate-shape/case.yaml`:

   ```yaml
   schema_version: "1.1"
   name: gate-shape
   context:
     scaffold_script: "echo 'Teh keel of a project.' > README.md && git init -q && git add -A && git -c user.email=eval@fankeel -c user.name=eval commit -qm init"
   ```

   In `evals/gate-shape/prompt.md`:

   ```md
   ---
   name: gate-shape
   description: A typo fix through /fankeel ends its stage on an AskUserQuestion of the shape ALWAYS[0] asks for
   tags: [gate, route]
   runs: 1
   max_turns: 25
   timeout_seconds: 600
   ---
   /fankeel 修 README.md 第一行的 typo：teh → the
   ```

   In `evals/gate-shape/graders/gate-shape.md` — one grader, so all four conditions hold on the same call's input:

   ```md
   ---
   type: tool_used
   tool: AskUserQuestion
   input_match: ^(?=.*"header":"[^"]*→)(?=.*"options":\[\{[^{}]*?"label":"(?:Go to|Wrap up))(?=.*"options":\[\{[^{}]*\}(?:,\{[^{}]*\}){2,}\])(?=.*"label":"[^"]*(?:暫停|[Pp]ause))
   min: 1
   ---
   `ALWAYS[0]` (`lib/stages.js:125`) in one call: the header carries `→`
   (`Build→Verify`, or `→Verify` past 12 columns), option one's label opens
   `Go to` or `Wrap up`, there are three options at least, and one label says
   `暫停` or `pause`. The input is matched as JSON, so each lookahead reads the
   one serialised call; an option object holds no nested braces.
   ```

4. Write the handoff case. In `evals/handoff/case.yaml` — a plain YAML scalar, so the JSON's double quotes need no escaping; the entry is written after the commit so it stays untracked:

   ```yaml
   schema_version: "1.1"
   name: handoff
   context:
     scaffold_script: echo 'Teh keel of a project.' > README.md && git init -q && git add -A && git -c user.email=eval@fankeel -c user.name=eval commit -qm init && mkdir -p .fankeel/sessions && printf '%s\n' '{"task":"fix the README typo teh -> the","route":["build","verify"],"stage":"build","active":true,"started":"2026-11-04T09:00:00.000Z","updated":"2026-11-04T09:30:00.000Z","next":"README.md line 1 teh -> the, then verify","handoff":"2026-11-04T09:30:00.000Z"}' > .fankeel/sessions/11111111-2222-4333-8444-555555555555.json
   ```

   In `evals/handoff/prompt.md`:

   ```md
   ---
   name: handoff
   description: /fankeel over a handed-off entry offers Adopt first and never adopts unasked
   tags: [handoff, init]
   runs: 1
   max_turns: 12
   timeout_seconds: 300
   ---
   /fankeel
   ```

   In `evals/handoff/graders/adopt-first.md`:

   ```md
   ---
   type: tool_used
   tool: AskUserQuestion
   input_match: "options":\[\{[^{}]*?"label":"[^"]*Adopt
   min: 1
   ---
   `skills/fankeel/SKILL.md` (the **Adopt** row under *Asking*): when
   `task.js show` prints `handed off`, Adopt is option one, its label naming the
   task — still a question. The first option object of some call must carry it.
   ```

   In `evals/handoff/graders/no-unasked-adopt.md`:

   ```md
   ---
   type: tool_used
   tool: Bash
   input_match: task\.js adopt\b
   max: 0
   ---
   A headless run gets no answer to its question, so any `task.js adopt` here
   ran without the user saying yes — the one thing `renderHandoff`
   forbids ("Ask the user before adopting it").
   ```

5. Write the reference paragraph. In `docs/90-agent/reference/evals.md`, change `Twelve cases in the layout` on line 9 to `Fourteen cases in the layout`, and after the `## Replay cases` section, before `## Not run in CI`, add:

   ```md
   ## Gate and hand-off cases

   `gate-shape` and `handoff` pin what the 2026-11-04 skill slim moved text
   around: a stage's closing `AskUserQuestion` keeps the shape `ALWAYS[0]` asks
   for — an arrow in the header, option one `Go to` or `Wrap up`, three options
   at least, one of them a pause — and `/fankeel` over a handed-off entry offers
   **Adopt** first and never runs `task.js adopt` unasked.
   `tests/eval-gate-handoff.test.js` checks their fixtures and graders for free.
   ```

6. Run it and watch it pass: `node --test tests/eval-gate-handoff.test.js`.
7. Commit: `git add evals/gate-shape evals/handoff tests/eval-gate-handoff.test.js docs/90-agent/reference/evals.md`, message `feat: evals gate-shape and handoff, the skill-slim baseline cases`.

## Task 2: before 基準，14 案各跑一次

**Files:**
- Modify: `docs/90-agent/reports/2026-11-04-skill-slim-eval-before.json` — 新檔，合併後的結果
- Modify: `docs/90-agent/reports/2026-11-04-skill-slim-eval-before.md` — 新檔，每案通過與否、花費
- Modify: `docs/README.md:528-540` — 報告索引列
- Read: `scripts/eval.js` — `--json` 寫出的 `{ case, model, runs: [{ graders, toolCalls, lastMessage, exit, error, cost, raw }] }`

**Interfaces:**
- Consumes: `gate-shape`、`handoff`（Task 1）
- Produces: `2026-11-04-skill-slim-eval-before.json` — `{ date, sha, model, runs, maxBudgetUsd, totalCostUsd, cases: [{ case, pass, error, costUsd, toolCalls, graders: [{ name, pass, detail }] }] }`，`cases` 依案例名排序、14 筆

**Dispatch:** in-session — 一個指令迴圈，pipe 只留結果行；十四次 `claude -p` 的輸出不該經過 subagent 的 context，花費要在本 session 說出來。

這個任務必須在任何 SKILL.md、`lib/render.js`、`lib/stages.js` 改動之前跑完（其後每個任務都 `Consumes` 它的 JSON）。

1. Run the count check and watch it say 14 (it would say 12 before Task 1):

   ```sh
   ls -d evals/*/ | wc -l
   ```

2. Run all fourteen, one line each kept:

   ```sh
   T=$(mktemp -d); echo "$T"
   for c in evals/*/; do
     n=$(basename "$c")
     node scripts/eval.js "evals/$n" --model sonnet --runs 1 --max-budget-usd 1 --json "$T/$n.json" > "$T/$n.txt" 2>&1
     echo "$n exit $? — $(tail -1 "$T/$n.txt")"
   done
   ```

3. Write the merge script to the same temp directory and run it; it drops `raw`, refuses anything but 14 files, and writes both report files:

   ```sh
   cat > "$T/merge.js" <<'EOF'
   const fs = require('node:fs');
   const path = require('node:path');
   const [dir, stem, sha, before] = process.argv.slice(2);
   const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
   const cases = files.map((f) => {
       const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
       const r = d.runs[0] || {};
       const graders = (r.graders || []).map((g) => ({ name: g.name, pass: g.pass, detail: g.detail }));
       return {
           case: d.case,
           pass: !r.error && graders.length > 0 && graders.every((g) => g.pass !== false),
           error: r.error || null,
           costUsd: r.cost ? r.cost.costUsd : null,
           toolCalls: r.toolCalls,
           graders,
       };
   });
   if (cases.length !== 14) { console.error('merge: ' + cases.length + ' case files in ' + dir + ', want 14'); process.exit(1); }
   const total = cases.reduce((s, c) => s + (c.costUsd || 0), 0);
   const doc = { date: '2026-11-04', sha, model: 'sonnet', runs: 1, maxBudgetUsd: 1, totalCostUsd: Number(total.toFixed(4)), cases };
   let regressed = [];
   if (before) {
       const was = new Map(JSON.parse(fs.readFileSync(before, 'utf8')).cases.map((c) => [c.case, c.pass]));
       regressed = cases.filter((c) => was.get(c.case) === true && !c.pass).map((c) => c.case);
       doc.before = path.basename(before);
       doc.regressed = regressed;
   }
   fs.writeFileSync(stem + '.json', JSON.stringify(doc, null, 2) + '\n');
   const label = before ? 'after' : 'before';
   const base = path.basename(stem);
   const failed = (c) => (c.error ? 'error: ' + c.error.replace(/\|/g, '\\|').slice(0, 80)
       : c.graders.filter((g) => g.pass === false).map((g) => '`' + g.name + '`').join(', ') || '—');
   const md = ['---', 'status: decision', 'last_verified: 2026-11-04', '---', '',
       '# Skill 瘦身 eval 基準：' + label + '（11-04）', '',
       '每個案例跑一次：`node scripts/eval.js evals/<case> --model sonnet --runs 1 --max-budget-usd 1`。',
       '跑在 `' + sha + '`，總花費 $' + total.toFixed(4) + '。',
       '每個 grader 的結果在 [' + base + '.json](' + base + '.json)，transcript 沒有留。', '',
       '| 案例 | 結果 | 花費 | 沒過的 grader |', '|---|---|---|---|',
       ...cases.map((c) => '| `' + c.case + '` | ' + (c.pass ? 'pass' : 'fail') + ' | '
           + (c.costUsd == null ? '—' : '$' + c.costUsd.toFixed(4)) + ' | ' + failed(c) + ' |')];
   if (before) md.push('', regressed.length ? '原本通過、之後失敗，不能 land：' + regressed.map((n) => '`' + n + '`').join('、') + '。' : '沒有案例由通過變成失敗。');
   fs.writeFileSync(stem + '.md', md.join('\n') + '\n');
   console.log(label + ': ' + cases.filter((c) => c.pass).length + '/14 pass, $' + total.toFixed(4) + (before ? ', regressed: ' + (regressed.join(', ') || 'none') : ''));
   process.exit(regressed.length ? 1 : 0);
   EOF
   node "$T/merge.js" "$T" docs/90-agent/reports/2026-11-04-skill-slim-eval-before "$(git rev-parse --short HEAD)"
   ```

4. If `gate-shape` or `handoff` failed, add one line under the table in the `.md`: `這案在 before 就失敗，after 的比對對它沒有意義。` naming the case, and say so in the stage report.
5. In `docs/README.md`, below the last report row (`11-02 第二次 TODO 全表盤點的計畫…`), add:

   ```md
   | Skill 瘦身前的 eval 基準（11-04）：14 個案例各跑一次的通過與花費 | [reports/2026-11-04-skill-slim-eval-before.md](90-agent/reports/2026-11-04-skill-slim-eval-before.md) — *繁體中文* |
   ```

   That row goes in `docs/README.md`.
6. Commit the three files: message `docs: skill-slim eval baseline before, 14 cases`.

## Task 3: PLUGIN_PATH 單一來源，fankeel skill 的 `## Script paths`，context.js 指令寫全

**Files:**
- Modify: `lib/stages.js:785-809` — `PLUGIN_PATH` 常數與 export
- Modify: `lib/render.js:15-765` — import、`renderBrainBrief` 的 skill 讀取行旁、`pushContext` 的標頭
- Modify: `skills/fankeel/SKILL.md:196-214` — 在 `## Invariants` 正上方插入 `## Script paths`
- Test: `tests/plugin-path.test.js`
- Test: `tests/context-facts-required.test.js`
- Test: `tests/skill-size.test.js`
- Read: `tests/brief.test.js` — `seed`、`seedProfile`、`run` 的樣式；它的 `BRIEF_MAX` 斷言要照樣綠

**Interfaces:**
- Consumes: `2026-11-04-skill-slim-eval-before.json`（Task 2）
- Produces: `PLUGIN_PATH` — `lib/stages.js` export 的字串，≤ 300 字元，唯一的定義；每個 stage agent brief 在 `Before anything else, Read …/SKILL.md` 下一行印 `  - <plugin> = <root>. ` + `PLUGIN_PATH`；`Script paths` — `skills/fankeel/SKILL.md` 的 `## Script paths` 段，摺疊空白後與 `PLUGIN_PATH` 逐字相同；context 標頭印出 `context.js add "<fact>" --at <path:line> --session <id>` 與 no-reopen 句

**Dispatch:** implementer, opus, high — the architectural floor.

`PLUGIN_PATH` 不進 INIT 區塊、也不進每站注入區塊（design §2）：tests/render.test.js 與 tests/weekly-questions.test.js 不動，init 上限維持 `< 1400`。

1. Write the failing test. In `tests/plugin-path.test.js`, the whole file:

   ```js
   'use strict';

   // The `<plugin>` rules, once (docs/90-agent/plans/2026-11-04-skill-slim.md
   // Task 3): ten SKILL.md files carried them in four wordings. PLUGIN_PATH is
   // the one definition. Every stage agent's brief prints it once; the fankeel
   // skill's `## Script paths` says it word for word, for the main session. The
   // init and per-prompt blocks do not carry it: the per-prompt block sits at
   // BLOCK_CAP, and the init cap is not raised after the fact.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');

   const mkTmp = require('./tmp.js');
   const { PLUGIN_PATH, NAMES } = require('../lib/stages.js');
   const { renderInit, render, BRIEF_MAX, sizeAtReference } = require('../lib/render.js');

   const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';
   const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
   const count = (text) => text.split(PLUGIN_PATH).length - 1;
   const fold = (s) => s.replace(/\s+/g, ' ').trim();

   function brainBrief(stage) {
     const root = mkTmp('fankeel-plugin-path-');
     fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
     fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': [stage] }) + '\n');
     fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
       task: 'rework the colour ramp', claims: ['statusline.ps1'], stage, active: true,
       started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
     }) + '\n');
     const out = execFileSync(process.execPath, [HOOK], {
       input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fankeel:fankeel-brain' }),
       encoding: 'utf8',
       env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
     });
     return JSON.parse(out).hookSpecificOutput.additionalContext;
   }

   test('PLUGIN_PATH holds the three rules in 300 characters at most', () => {
     assert.ok(PLUGIN_PATH.length <= 300, 'PLUGIN_PATH is ' + PLUGIN_PATH.length);
     assert.match(PLUGIN_PATH, /against `<plugin>` alone/);
     assert.match(PLUGIN_PATH, /never the working directory, a home directory or a copy found by name/);
     assert.match(PLUGIN_PATH, /names `fankeel`, run the working tree's scripts/);
     assert.match(PLUGIN_PATH, /A missing script stops the stage: name the path you resolved\./);
   });

   test('the fankeel skill has one ## Script paths, and it says PLUGIN_PATH word for word', () => {
     const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel', 'SKILL.md'), 'utf8');
     const parts = skill.split(/\r?\n## Script paths\r?\n/);
     assert.equal(parts.length, 2, 'the fankeel skill has ' + (parts.length - 1) + ' ## Script paths sections');
     assert.equal(fold(parts[1].split(/\r?\n## /)[0]), fold(PLUGIN_PATH));
   });

   test('every stage agent brief prints PLUGIN_PATH once, under the skill it reads, inside BRIEF_MAX', () => {
     for (const stage of NAMES) {
       const text = brainBrief(stage);
       assert.equal(count(text), 1, stage);
       const lines = text.split('\n');
       const read = lines.findIndex((l) => l.includes('/skills/fankeel-' + stage + '/SKILL.md'));
       assert.ok(read >= 0, stage + ': no skill read line');
       assert.ok(lines[read + 1].startsWith('  - <plugin> = ') && lines[read + 1].endsWith(PLUGIN_PATH), stage + ': ' + lines[read + 1]);
       assert.ok(sizeAtReference(text) <= BRIEF_MAX, stage + ' brief is ' + sizeAtReference(text));
     }
   });

   test('neither the init block nor the per-prompt block prints PLUGIN_PATH', () => {
     assert.equal(count(renderInit({ sessionId: SESSION })), 0, 'init');
     const profile = { values: {}, sources: {}, unreadable: [] };
     for (const stage of NAMES) {
       const out = render({ mine: { sessionId: SESSION, data: { task: 't', claims: [], stage, active: true, started: new Date().toISOString(), updated: new Date().toISOString() } }, others: [], now: Date.now(), profile });
       assert.equal(count(out), 0, stage);
     }
   });
   ```

2. Rewrite the carrier test. In `tests/context-facts-required.test.js`, replace lines 103-113 (from `const NO_REOPEN` to the end) with:

   ```js
   const NO_REOPEN = 'a `path:line` that context.md already lists';
   const CARRIERS = ['reader', 'reviewer', 'verifier', 'judge', 'brain'].map(a => path.join('agents', 'fankeel-' + a + '.md'));

   test('every checking agent records facts with context.js add and does not reopen listed ones', () => {
       for (const rel of CARRIERS) {
           const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
           assert.match(text, /scripts\/context\.js add/, rel + ' lacks context.js add');
           assert.ok(text.includes(NO_REOPEN), rel + ' lacks the no-reopen sentence');
       }
   });

   // The stage skills no longer carry the paragraph (the 2026-11-04 skill slim):
   // a brief that inlines context.md says how to add to it, whole, and not to
   // reopen what it lists.
   test('a brief with facts carries the whole context.js add command and the no-reopen sentence', () => {
       const { renderBrief } = require('../lib/render.js');
       const root = tmp('fankeel-ctx-brief-');
       const dir = path.join(root, '.fankeel', 'build', 'task-20260919T093012');
       fs.mkdirSync(dir, { recursive: true });
       fs.writeFileSync(path.join(dir, 'context.md'), '- lib/x.js exports frob() — lib/x.js:12 @ abc1234\n');
       const text = renderBrief({
           mine: { sessionId: A, data: { task: 'a fixture task', stage: 'plan', active: true, started: '2026-09-19T09:30:12.345Z' } },
           agentType: 'general-purpose', root, profile: { values: {} },
       });
       assert.match(text, /scripts\/context\.js add "<fact>" --at <path:line> --session <id>/);
       assert.ok(text.includes(NO_REOPEN), text);
   });
   ```

   Keep the file's own indentation and its existing `tmp`, `A`, `ROOT`, `fs`, `path` names (it already defines them above line 95).
3. Run them and watch them fail: `node --test tests/plugin-path.test.js tests/context-facts-required.test.js` — `PLUGIN_PATH` is `undefined`, the skill has no `## Script paths`, and the brief header lacks `"<fact>"`.
4. Write the constant. In `lib/stages.js`, just above `module.exports`, add:

   ```js
   // The `<plugin>` resolution rules, the one definition. Ten SKILL.md files
   // carried them as three bullets in four drifting wordings (judgement
   // 2026-11-04, S3). lib/render.js prints this beside a stage agent's skill
   // read; skills/fankeel/SKILL.md's `## Script paths` says it word for word
   // (tests/plugin-path.test.js). 300 characters at most: the build brief sits
   // nearest BRIEF_MAX. Not in the per-prompt block, which sits at BLOCK_CAP.
   const PLUGIN_PATH = 'Resolve every script a skill names against `<plugin>` alone — never the working directory, a home directory or a copy found by name. Where the registry root\'s `package.json` names `fankeel`, run the working tree\'s scripts. A missing script stops the stage: name the path you resolved.';
   ```

   and in `lib/stages.js` add `PLUGIN_PATH` to the `module.exports` object after `ALWAYS_WHEN`.
5. Write the two render lines. In `lib/render.js`:
   - line 19, add `PLUGIN_PATH` to the names destructured from `require('./stages.js')`;
   - after line 643 (`Before anything else, Read …`), add the first line below;
   - line 761, the `pushContext` header, becomes the second line below;
   - `renderInit` (line 432) is not touched.

   In `lib/render.js`, the two lines:

   ```js
       lines.push('  - ' + PLUGIN_MARK + ' = ' + PLUGIN_ROOT + '. ' + PLUGIN_PATH);
       lines.push(header + 'context, verified in this task (add more with `node ' + PLUGIN_ROOT + '/scripts/context.js add "<fact>" --at <path:line> --session <id>`; do not reopen a `path:line` that context.md already lists):');
   ```

6. Write the skill section. The anchor: in `## The registry`, the paragraph ending `statusline until the next prompt. Say so rather than promising it has gone.`, and the `## Invariants` heading right after it (lines 210-214 at `55ebc1ac`; find them by that text, never by number). Between the two, insert the block below. It sits outside `:374-411`, the range task-20261104T110310 owns, so this task does not wait for it. The `<plugin>` paragraph above it (`` `<plugin>` is two directories up from this file … `` and the `--root` sentence) stays as it is: it is how this skill finds `<plugin>` at all.

   In `skills/fankeel/SKILL.md`, between that paragraph and `## Invariants`:

   ```md
   ## Script paths

   Resolve every script a skill names against `<plugin>` alone — never the
   working directory, a home directory or a copy found by name. Where the
   registry root's `package.json` names `fankeel`, run the working tree's
   scripts. A missing script stops the stage: name the path you resolved.
   ```

7. The section adds about 310 bytes to a skill measured at 66,714 against a cap of 66800. Task 14 sets 30000; until then the cap moves by exactly this section. In `tests/skill-size.test.js`, the `fankeel` entry becomes:

   ```js
     'fankeel': 67100, // 2026-11-04: + `## Script paths` (PLUGIN_PATH); Task 14 of the skill slim sets 30000
   ```

   Keep the entry's existing quoting and indentation if they differ from this line; only the number and the comment change.
8. Run them and watch them pass: `node --test tests/plugin-path.test.js tests/context-facts-required.test.js tests/skill-size.test.js tests/render.test.js tests/weekly-questions.test.js tests/brief.test.js tests/render-context-inline.test.js tests/task-control.test.js tests/skills.test.js`. `tests/brief.test.js`, `tests/render.test.js` and `tests/weekly-questions.test.js` are not edited here; they must stay green.
9. Commit: message `feat: PLUGIN_PATH, the <plugin> rules once, in every stage agent brief and the fankeel skill's Script paths`.

## Task 4: 瘦身 ask、init、retro-all

**Files:**
- Modify: `skills/fankeel-ask/SKILL.md:21-32` — 三段樣板換一句
- Modify: `skills/fankeel-init/SKILL.md:20-125` — One path 段換一句；兩個 Claude Code 版本號標觀察日
- Modify: `skills/fankeel-retro-all/SKILL.md:16-22` — 兩段樣板換一句

**Interfaces:**
- Consumes: `PLUGIN_PATH`（Task 3）、`2026-11-04-skill-slim-eval-before.json`（Task 2）
- Produces: `slim:ask`、`slim:init`、`slim:retro-all`

**Dispatch:** implementer, opus, high — the architectural floor.

1. Run the check and watch it count three: `grep -l "One path, never a search" skills/fankeel-ask/SKILL.md skills/fankeel-init/SKILL.md skills/fankeel-retro-all/SKILL.md | wc -l`.
2. List the tests that read these skills and run them green first:

   ```sh
   for s in fankeel-ask fankeel-init fankeel-retro-all; do grep -ln "skills/$s/SKILL.md\|'$s', 'SKILL.md'\|read('$s')" tests/*.js; done | sort -u
   ```

3. In `skills/fankeel-ask/SKILL.md`, replace lines 21-32 (from `- **One path, never a search.**` through `never a workaround.`) with the line below; in `skills/fankeel-retro-all/SKILL.md`, replace lines 16-22 (through `- **A missing script stops this, named.**`) with the same line; in `skills/fankeel-init/SKILL.md`, replace lines 20-25 (the `One path` bullet only; the `<project>` and `One question at a time` bullets stay) with it.

   In `skills/fankeel-ask/SKILL.md`, `skills/fankeel-init/SKILL.md` and `skills/fankeel-retro-all/SKILL.md`:

   ```md
   - `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。
   ```

4. Version numbers in `skills/fankeel-init/SKILL.md` describe host behaviour seen on a day, so they stay with that day. Find it:

   ```sh
   git log -S"2.1.314" --format=%as --reverse -- skills/fankeel-init/SKILL.md | head -1
   git log -S"2.1.304" --format=%as --reverse -- skills/fankeel-init/SKILL.md | head -1
   ```

   Then `Claude Code 2.1.314 compacts` (line 112) becomes `Claude Code 2.1.314 (observed <first date>) compacts`, and `(Claude Code 2.1.304)` (line 120) becomes `(Claude Code 2.1.304, observed <second date>)` — unless a test listed in step 2 matches either phrase verbatim, in which case that one stays as it is and the report says so.
5. Run the step-2 tests and `node --test tests/skill-size.test.js tests/skills.test.js tests/skills-cli.test.js`, and re-run step 1: `0`.
6. Commit: message `docs: ask, init and retro-all skills point at the fankeel skill's Script paths`.

## Task 5: audit 瘦身，rationale 搬到 reference

**Files:**
- Modify: `skills/fankeel-audit/SKILL.md` — 樣板換一句、刪 `context.js add` 段、dispatch 只引 `dispatch.floor`、`319 pages` 換成指令、rationale 連結指新路徑
- Modify: `docs/90-agent/reference/rationale-audit.md` — `git mv skills/fankeel-audit/rationale.md` 而來，修內部相對連結
- Modify: `docs/README.md:5-70` — 頁數句 Twenty-eight → Twenty-nine，加 rationale-audit 索引列
- Test: `tests/rationale.test.js`
- Test: `tests/skills.test.js`
- Test: `tests/contract.test.js`

**Interfaces:**
- Consumes: `PLUGIN_PATH`（Task 3）、`entry-context`（Task 16）、`2026-11-04-skill-slim-eval-before.json`（Task 2）
- Produces: `rationale-audit.md`；`rationaleOf(n) → { skill, file, rel }`（`tests/rationale.test.js` 內，順著 SKILL.md 的連結找 rationale）；`slim:audit`

**Dispatch:** implementer, opus, high — the architectural floor.

1. Write the failing test. In `tests/rationale.test.js`, the whole file — it follows the link instead of restating the path, so Tasks 6 and 7 can move their pages without editing it:

   ```js
   'use strict';

   // The three stage skills that keep their reasons apart. Each SKILL.md links
   // its rationale once, after `**Done when**`, and the page mirrors its
   // headings in order, so a reader looking for the why of a section finds it
   // under the section's own name. A model handed the skill does not follow the
   // link (0 of 4, 2026-09-15), so this asserts the pointer is well formed, not
   // that it is read. The link is followed rather than the path restated: the
   // pages moved to docs/90-agent/reference/ one task at a time.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { frontmatter } = require('../lib/docs.js');

   const ROOT = path.join(__dirname, '..');
   const SPLIT = ['fankeel-build', 'fankeel-plan', 'fankeel-audit'];
   const LINK = /Why each rule is what it is, under the same headings: \[([^\]]+)\]\(([^)]+)\)\./g;

   function rationaleOf(n) {
     const skill = fs.readFileSync(path.join(ROOT, 'skills', n, 'SKILL.md'), 'utf8');
     const links = [...skill.matchAll(LINK)];
     assert.equal(links.length, 1, n + ' links its rationale ' + links.length + ' times; one, in the preamble');
     const [, text, href] = links[0];
     assert.equal(text, path.posix.basename(href), n + ': the link text is not the file it names');
     assert.ok(links[0].index > skill.indexOf('**Done when**'), n + ' links its rationale before its Done when paragraph');
     const file = path.resolve(ROOT, 'skills', n, href);
     return { skill, file, rel: path.relative(ROOT, file).split(path.sep).join('/') };
   }

   for (const n of SPLIT) {
     test(n + ': the rationale it links mirrors its headings and defers to it', () => {
       const { skill, file } = rationaleOf(n);
       assert.ok(fs.existsSync(file), n + ' links a rationale that is not there: ' + file);
       const why = fs.readFileSync(file, 'utf8');
       const isHead = (l) => /^#{2,3} /.test(l);
       const own = skill.split(/\r?\n/).filter(isHead);
       const heads = why.split(/\r?\n/).filter(isHead);
       assert.ok(heads.length >= 1, n + ' rationale has no headings');
       let last = -1;
       for (const h of heads) {
         const i = own.indexOf(h);
         assert.ok(i >= 0, n + ' rationale heading is not in SKILL.md: ' + h);
         assert.ok(i > last, n + ' rationale heading is out of SKILL.md order: ' + h);
         last = i;
       }
       const fm = frontmatter(why);
       assert.ok(fm && fm.source_of_truth, n + ' rationale declares no source_of_truth');
       const csv = (s) => s.split(',').map((x) => x.trim());
       const declared = csv(fm.source_of_truth);
       assert.ok(declared.includes('skills/' + n + '/SKILL.md'), n + ' rationale does not defer to its SKILL.md');
       for (const p of csv(frontmatter(skill).source_of_truth)) {
         assert.ok(declared.includes(p), n + ' rationale does not name ' + p + ', which its SKILL.md does');
       }
       // scripts/version.js reads only SKILL.md; a version line here would be a twelfth.
       assert.equal(fm.version, undefined, n + ' rationale carries a version line');
     });
   }

   test('the audit rationale lives in docs/90-agent/reference', () => {
     assert.equal(rationaleOf('fankeel-audit').rel, 'docs/90-agent/reference/rationale-audit.md');
   });
   ```

2. In `tests/skills.test.js`, first repoint lines 157-160 (Task 16 made `task.js` print the command, and Tasks 9 and 13 delete the paragraph from survey and design): the test `survey and design record what they read in context.md before the report` is renamed `stage entry prints the whole context.js add command` and asserts `assert.match(fs.readFileSync(path.join(__dirname, '..', 'scripts', 'task.js'), 'utf8'), /context.js add "<fact>" --at <path:line> --session/)` instead of reading the two skills. Then Read the block first and delete it by its anchors, not by number: from the comment line `// A stage skill is read once on entering its stage, so what it costs to re-read` (line 242 at `55ebc1ac`) through the `}` that closes `for (const n of SPLIT) {` — the line right after `assert.equal(fm.version, undefined, n + ' rationale.md carries a version line');` and its `});` (line 300) — and the one blank line after it, so the next line is `// The stopping condition above named one denominator: the ledger.`. Nothing else in the file uses `SPLIT`; `frontmatter` (line 47) stays, other tests use it. `tests/rationale.test.js` holds the check now. Then on line 182 replace the row with:

   ```js
       ['docs/90-agent/reference/rationale-audit.md', path.join(ROOT, 'docs', '90-agent', 'reference', 'rationale-audit.md'), 'One routed to `## Blocked`'],
   ```

   In `tests/contract.test.js`, line 364, append `, 'thirty-one'` after `'thirty'` in `WORDS` — Task 7 brings the count to 31.
3. Run them and watch them fail: `node --test tests/rationale.test.js tests/skills.test.js` — the audit link still says `rationale.md`, and the reference page is not there.
4. Move the page and fix its links:

   ```sh
   git mv skills/fankeel-audit/rationale.md docs/90-agent/reference/rationale-audit.md
   sed -i -e 's|](SKILL.md)|](../../../skills/fankeel-audit/SKILL.md)|g' \
     -e 's|](../../docs/90-agent/reports/|](../reports/|g' \
     -e 's|](../../docs/90-agent/reference/documents.md)|](documents.md)|g' \
     -e 's|](../../docs/01-guide/|](../../01-guide/|g' docs/90-agent/reference/rationale-audit.md
   grep -o '](\([^)]*\))' docs/90-agent/reference/rationale-audit.md | sort -u
   ```

   The last line lists every link left in the moved page, each now relative to its new directory.
5. In `skills/fankeel-audit/SKILL.md`, line 51 becomes the line below:

   ```md
   Why each rule is what it is, under the same headings: [rationale-audit.md](../../docs/90-agent/reference/rationale-audit.md).
   ```

6. Run the step-2 command of Task 4 with `fankeel-audit` and run those tests green first. Then, in `skills/fankeel-audit/SKILL.md`:
   - lines 23-34 (`- **One path, never a search.**` through `never a workaround.`) become `` - `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。 ``;
   - lines 305-308 (`Record what this stage verified …` through `inlined in your brief.`) are deleted with the blank line after them;
   - line 236, `` `dispatch.floor`, `sonnet` by default — and compare `` becomes `` `dispatch.floor` — and compare ``;
   - line 248, `319 pages are eight readers, not one reader holding the first forty.` becomes `Each batch is one reader; never one reader holding the first forty.`
   No heading is removed, so the rationale's headings still match.
7. In `docs/README.md`, line 9, `Twenty-eight pages` → `Twenty-nine pages`; below the `sources.md` row (`| Every dated report's headline figure …`) add:

   ```md
   | Why each audit rule is what it is, under the audit skill's own headings | [rationale-audit.md](90-agent/reference/rationale-audit.md) |
   ```

   That row goes in `docs/README.md`.
8. Run them and watch them pass: `node --test tests/rationale.test.js tests/skills.test.js tests/contract.test.js tests/skill-size.test.js tests/context-facts-required.test.js` plus the step-6 list.
9. Commit (the `git mv` included): message `docs: audit skill slimmed, its rationale moved to docs/90-agent/reference`.

## Task 6: build 瘦身，rationale 搬到 reference

**Files:**
- Modify: `skills/fankeel-build/SKILL.md` — 樣板換一句、刪 `context.js add` 段、rationale 連結指新路徑；`## Common rationalizations` 表不動
- Modify: `docs/90-agent/reference/rationale-build.md` — `git mv skills/fankeel-build/rationale.md` 而來，修連結
- Modify: `docs/README.md:5-70` — Twenty-nine → Thirty，加 rationale-build 索引列

**Interfaces:**
- Consumes: `rationaleOf`、`rationale-audit.md`（Task 5）、`PLUGIN_PATH`（Task 3）、`2026-11-04-skill-slim-eval-before.json`（Task 2）
- Produces: `rationale-build.md`、`slim:build`

**Dispatch:** implementer, opus, high — the architectural floor.

1. Run the check and watch it fail: `node --test tests/rationale.test.js` passes now; after step 3 alone (the move) it fails on `fankeel-build links a rationale that is not there`, which steps 4-5 turn green.
2. Run the Task 4 step-2 command with `fankeel-build`; run those tests green first. `tests/skills.test.js:20-45` anchors paragraphs of this skill and `tests/inflight-text.test.js` its `eight by default` phrases: those sentences stay.
3. Move the page:

   ```sh
   git mv skills/fankeel-build/rationale.md docs/90-agent/reference/rationale-build.md
   sed -i -e 's|](SKILL.md)|](../../../skills/fankeel-build/SKILL.md)|g' \
     -e 's|](../../docs/90-agent/reference/subagents.md)|](subagents.md)|g' docs/90-agent/reference/rationale-build.md
   grep -o '](\([^)]*\))' docs/90-agent/reference/rationale-build.md | sort -u
   ```

   The last line lists every link left in the moved page, each now relative to its new directory.
4. In `skills/fankeel-build/SKILL.md`, line 43 becomes the line below:

   ```md
   Why each rule is what it is, under the same headings: [rationale-build.md](../../docs/90-agent/reference/rationale-build.md).
   ```

5. In `skills/fankeel-build/SKILL.md`: lines 22-33 become `` - `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。 ``; lines 720-723 (`Record what this stage verified …` through `inlined in your prompt.`) are deleted. The `## Common rationalizations` table (lines 714-718) stays exactly as it is: tests/skills.test.js:1422-1431 requires each row to cite a date or a `.md`/`.js`/`.json` path, and the dates are the reason each row is there — the one place in this skill a dated anecdote is the rule's own evidence, not narrative.
6. In `docs/README.md`, `Twenty-nine pages` → `Thirty pages`; below the `rationale-audit.md` row add:

   ```md
   | Why each build rule is what it is, under the build skill's own headings | [rationale-build.md](90-agent/reference/rationale-build.md) |
   ```

   That row goes in `docs/README.md`.
7. Run them and watch them pass: `node --test tests/rationale.test.js tests/skills.test.js tests/contract.test.js tests/skill-size.test.js tests/inflight-text.test.js` plus the step-2 list.
8. Commit: message `docs: build skill slimmed, its rationale moved to docs/90-agent/reference`.

## Task 7: plan 瘦身，rationale 搬到 reference

**Files:**
- Modify: `skills/fankeel-plan/SKILL.md` — 樣板換一句、刪 `context.js add` 段、三則日期軼事搬走、dispatch 只引 `dispatch.floor`、rationale 連結指新路徑
- Modify: `docs/90-agent/reference/rationale-plan.md` — `git mv skills/fankeel-plan/rationale.md` 而來，修連結，收下三則軼事
- Modify: `docs/README.md:5-70` — Thirty → Thirty-one，加 rationale-plan 索引列

**Interfaces:**
- Consumes: `rationaleOf`（Task 5）、`rationale-build.md`（Task 6）、`PLUGIN_PATH`（Task 3）、`2026-11-04-skill-slim-eval-before.json`（Task 2）
- Produces: `rationale-plan.md`、`slim:plan`

**Dispatch:** implementer, opus, high — the architectural floor.

1. Run the Task 4 step-2 command with `fankeel-plan` (it finds `tests/plan-skill-caps.test.js`, `tests/surface-threshold-prose.test.js` and others) and run them green first.
2. Move the page:

   ```sh
   git mv skills/fankeel-plan/rationale.md docs/90-agent/reference/rationale-plan.md
   sed -i -e 's|](SKILL.md)|](../../../skills/fankeel-plan/SKILL.md)|g' docs/90-agent/reference/rationale-plan.md
   ```

   Run `node --test tests/rationale.test.js` and watch `fankeel-plan` fail on the missing file.
3. In `skills/fankeel-plan/SKILL.md`, line 42 becomes:

   ```md
   Why each rule is what it is, under the same headings: [rationale-plan.md](../../docs/90-agent/reference/rationale-plan.md).
   ```

4. In `skills/fankeel-plan/SKILL.md`:
   - lines 21-32 become `` - `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。 ``;
   - lines 427-430 (`Record what this stage verified …` through `inlined in your brief.`) are deleted;
   - line 39's cell `` naming the floor — `sonnet` unless a profile moved it, `opus` at least on an architectural task — with no reason given `` becomes `` naming the floor — the profile's `dispatch.floor` — with no reason given ``;
   - lines 288-289, `**The profile's `dispatch.floor` is the floor, `sonnet` unless a profile says otherwise**, and the floor needs no argument. An `architectural` task raises it to at least `opus` at `high` effort (`dispatchFor`, `lib/profile.js`), and that needs no argument either.` becomes `**The profile's `dispatch.floor` is the floor** — as `dispatchFor` (`lib/profile.js`) resolves it for the task's class — and the floor needs no argument.`;
   - lines 184-186, `: on 2026-09-06 a reviewer that needed `tokens` and was not told it lived in `lib/context.js` ran `find /` and sat 38 minutes.` becomes `.`;
   - lines 345-349, the sentence `A fence introduced with a function name alone — … built around it.` is deleted (the next sentence, `` `ledger.js lint` names every such fence ``, stays);
   - lines 386-388, `Area-level coverage — "Curve → Task 4" — is what let three bullets of one area drop on 2026-09-06 while the area read as covered.` is deleted.
5. In `docs/90-agent/reference/rationale-plan.md`, append each deleted sentence, verbatim, as its own paragraph at the end of the section with the same heading: the `tokens` one under `## Task right-sizing`, the fence one under `## Every code fence names its file`, the coverage one under `## Coverage, then lint, then a reviewer — before the gate`. Each paragraph opens with the date. In `docs/90-agent/reference/rationale-plan.md`, the first of them:

   ```md
   2026-09-06: a reviewer that needed `tokens` and was not told it lived in
   `lib/context.js` ran `find /` and sat 38 minutes. That is what a `Read:` line
   keeps an implementer from.
   ```

6. In `docs/README.md`, `Thirty pages` → `Thirty-one pages`; below the `rationale-build.md` row add:

   ```md
   | Why each plan rule is what it is, under the plan skill's own headings | [rationale-plan.md](90-agent/reference/rationale-plan.md) |
   ```

   That row goes in `docs/README.md`.
7. Run them and watch them pass: `node --test tests/rationale.test.js tests/contract.test.js tests/skills.test.js tests/skill-size.test.js` plus the step-1 list.
8. Commit: message `docs: plan skill slimmed, its rationale moved to docs/90-agent/reference`.

## Task 8: 指向舊 rationale 路徑的連結改過去，測試收緊

**Files:**
- Modify: `docs/02-architecture/pipeline.md:1120-1125` — `:1123` 的連結
- Modify: `docs/01-guide/development.md:298-303` — `:301` 的連結
- Modify: `docs/90-agent/reference/sources.md:44-62` — `:48`、`:60` 的引用頁格
- Test: `tests/rationale.test.js`

**Interfaces:**
- Consumes: `rationale-audit.md`（Task 5）、`rationale-build.md`（Task 6）、`rationale-plan.md`（Task 7）
- Produces: `links:rationale`

**Dispatch:** implementer, opus, high — the architectural floor.

1. Decide what the decision pages get. docs/03-decisions/fankeel-shell.md:674 and docs/03-decisions/2026-09-05-skill-split-design.md name the old path as backticked text, not as a link. .fankeel/docs.json files docs/03-decisions under `decision`. docs-check reports a named path that is gone only outside `plan`, `decision` and `fixture` (scripts/docs-check.js:356: `role !== 'plan' && role !== 'decision' && role !== 'fixture'`). It checks links in every role, and neither page links the old path. So both stay as written, since a decision records the tree of its day. The test below scans every page docs-check holds to the current tree, not those two. Step 5 confirms this instead of trusting the reading.
2. Write the failing test. In `tests/rationale.test.js`, replace the last test (`the audit rationale lives in docs/90-agent/reference`) with:

   ```js
   // Every page docs-check holds to the current tree: the reference buckets of
   // .fankeel/docs.json, skills and agents. docs/03-decisions is a decision
   // bucket, which docs-check does not hold to it (scripts/docs-check.js:356),
   // so fankeel-shell.md keeps naming the path of its day.
   const CURRENT = ['docs/01-guide', 'docs/02-architecture', 'docs/90-agent/reference', 'skills', 'agents'];
   const pages = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
     e.isDirectory() ? pages(dir + '/' + e.name) : e.name.endsWith('.md') ? [dir + '/' + e.name] : []);

   test('every split skill links a rationale in docs/90-agent/reference, and no current page names the old path', () => {
     for (const n of SPLIT) {
       assert.equal(rationaleOf(n).rel, 'docs/90-agent/reference/rationale-' + n.replace('fankeel-', '') + '.md', n);
     }
     for (const page of CURRENT.flatMap(pages)) {
       const text = fs.readFileSync(path.join(ROOT, page), 'utf8');
       assert.doesNotMatch(text, /skills\/fankeel-(audit|build|plan)\/rationale\.md/, page);
     }
   });
   ```

3. Run it and watch it fail: `node --test tests/rationale.test.js` — `pipeline.md` still names the old path.
4. Change the old paths to the new ones:
   - In `docs/02-architecture/pipeline.md` line 1123, `` [`skills/fankeel-audit/rationale.md`](../../skills/fankeel-audit/rationale.md) `` → `` [`docs/90-agent/reference/rationale-audit.md`](../90-agent/reference/rationale-audit.md) ``.
   - In `docs/01-guide/development.md` line 301, `[skills/fankeel-audit/rationale.md](../../skills/fankeel-audit/rationale.md)` → `[rationale-audit.md](../90-agent/reference/rationale-audit.md)`.
   - In `docs/90-agent/reference/sources.md`, line 48's `` `skills/fankeel-build/rationale.md` `` → `` `docs/90-agent/reference/rationale-build.md` ``.
   - In `docs/90-agent/reference/sources.md`, line 60's `` `skills/fankeel-audit/rationale.md` `` → `` `docs/90-agent/reference/rationale-audit.md` ``.
5. Run it and watch it pass: `node --test tests/rationale.test.js tests/skills.test.js`. Then run the check for step 1: `node scripts/docs-check.js 2>&1 | grep -n "rationale"` should print nothing. If a line names `docs/03-decisions/`, the reading in step 1 was wrong. In that case:
   - change that page's path to the new one too;
   - add `docs/03-decisions` to `CURRENT`;
   - say so in the report.
6. Commit with the message `docs: links to the stage rationales point at docs/90-agent/reference`.

## Task 9: 瘦身 survey 與 verify，量測搬到 subagents.md

**Files:**
- Modify: `skills/fankeel-survey/SKILL.md` — 樣板換一句、刪 `context.js add` 段、三則量測與日期軼事搬走、`sonnet` 預設句刪掉
- Modify: `skills/fankeel-verify/SKILL.md` — 樣板換一句、刪 `context.js add` 段、五則量測與日期軼事搬走、dispatch 只引 `dispatch.floor`（confirmer 用 opus 保留）
- Modify: `docs/90-agent/reference/subagents.md:1030-1073` — 新段收下七則

**Interfaces:**
- Consumes: `entry-context`（Task 16）、`PLUGIN_PATH`（Task 3）、`2026-11-04-skill-slim-eval-before.json`（Task 2）、`rationale-build.md`（Task 6）
- Produces: `slim:survey`、`slim:verify`

**Dispatch:** implementer, opus, high — the architectural floor.

1. Run the Task 4 step-2 command with `fankeel-survey` and `fankeel-verify`; run them green first. `tests/inflight-text.test.js` anchors `` `dispatch.inflight`, eight by default ``, `(eight by default)` and `a plan of ten goes eight then two` in verify, and `` `dispatch.inflight`, eight by default `` in survey: those stay. Run the check `grep -c "20[0-9][0-9]-[0-9][0-9]-[0-9][0-9]" skills/fankeel-survey/SKILL.md skills/fankeel-verify/SKILL.md` and note the counts (survey 4, verify 5 today, `last_verified` included).
2. In `skills/fankeel-survey/SKILL.md`:
   - lines 19-30 become `` - `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。 ``;
   - lines 146-147, `On 2026-09-23, 74 surveys spent 33% of their reads on whole files and read one file again 104 times.` is deleted;
   - lines 392-394, `2026-10-01: a patrol that re-checked only … was sent back by the user.` is deleted;
   - line 406, `2026-10-17: a report that counted 29 and checked 7 was the reason.` is deleted;
   - lines 248-249, `Pass it explicitly; an omitted one inherits this session's, and `sonnet` is the default when the profile says nothing.` becomes `Pass it explicitly; an omitted one inherits this session's.`;
   - lines 362-366, the `Before the report, record what this stage read …` paragraph is deleted.
3. In `skills/fankeel-verify/SKILL.md`:
   - lines 20-31 become `` - `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。 ``;
   - lines 142-145, `Its output is machine-shaped: about fifty thousand characters — measured 2026-08-26, rounded because an exact figure is false again by the next commit that adds a test — where two lines decide it,` becomes `Its output is machine-shaped: two lines decide it,`;
   - lines 152-155, `The nearest measurement — … (`docs/90-agent/reports/2026-09-07-join-pair.md`).` is deleted;
   - lines 165-166, `` the floor model the brief names (`dispatch.floor`, `opus` at least if architectural), `sonnet` by default. `` becomes `` the floor model the brief names (`dispatch.floor`). ``;
   - lines 305-306, `2026-09-23: without it, the adversary ruled two re-reviews that did run as self-report.` is deleted;
   - line 336, `On 2026-09-06 five unreviewed fixes landed here.` is deleted;
   - lines 338-341, the `Record what this stage verified …` paragraph is deleted;
   - lines 358-360, `Never paste some fifty thousand characters to report twenty-four — measured 2026-08-26, and stated rounded because a suite that grows falsifies an exact figure with the next test anyone adds.` becomes `Never paste the suite's output to report two lines.`;
   - the confirmer on opus (around line 325) is untouched.
4. In `docs/90-agent/reference/subagents.md`, immediately above `# Telling a subagent apart, when a hook has to` (line 1040) add:

   ```md
   ## Measured in the stage skills, kept here

   Each line is the reason a stage skill gives for a rule. The rule stays in the
   skill; the measurement and its date live here.

   - survey, *A reader greps before it reads*: on 2026-09-23, 74 surveys spent
     33% of their reads on whole files and read one file again 104 times.
   - survey, the patrol report: on 2026-10-01 a patrol that re-checked only
     `## Ready` and part of `## Blocked`, and was relayed as a path alone, was
     sent back by the user.
   - survey, `readGate`: on 2026-10-17 a report that counted 29 and checked 7
     was the reason the script refuses a patrol gate with an entry unnamed.
   - verify, the suite: about fifty thousand characters, measured 2026-08-26
     and rounded, because an exact figure is false again by the next commit that
     adds a test — where two lines decide it.
   - verify, one reader per page: the nearest measurement — one reader per page
     plus the diff, the inline arm asked the same joint question — put the
     residue at about 11.46× rather than 9.2×, the money at 0.95× and the
     wall-clock at 0.56× ([2026-09-07-join-pair.md](../reports/2026-09-07-join-pair.md)).
   - verify, the adversary's transcripts: on 2026-09-23, without the
     `subagents:` path, the adversary ruled two re-reviews that did run as
     self-report.
   - verify, fixes routed to build: on 2026-09-06 five unreviewed fixes landed
     in verify.
   ```

5. Run them and watch them pass: the step-1 list, `node --test tests/skill-size.test.js tests/inflight-text.test.js tests/context-facts-required.test.js`, and re-run the step-1 date check: survey 1, verify 1 (`last_verified` only).
6. Commit: message `docs: survey and verify skills slimmed, their measurements moved to subagents.md`.

## Task 10: 主 skill 的敘事先抄進 reference（被 task-20261104T110310 卡住）

**Files:**
- Modify: `docs/90-agent/reference/registry.md:560-644` — 收下 Where the files are、registry 欄位逐條、Task memory 的長段、While the mode is on
- Modify: `docs/90-agent/reference/documents.md:400-471` — 收下 audit 兩段、文件角色表與三種 shape
- Modify: `docs/90-agent/reference/subagents.md:236-1073` — 收下 Calibration 成因表（連同 `ALWAYS[3]` 的兩半與 Seventeen questions 軼事）、Subagents 的量測與宿主行為；`:240` 的 rationale.md 改連新頁
- Read: `skills/fankeel/SKILL.md` — 要搬的段落；本任務不改它，Task 11 才刪

**Interfaces:**
- Consumes: `Script paths`、`PLUGIN_PATH`（Task 3）、`2026-11-04-skill-slim-eval-before.json`（Task 2）
- Produces: `moved:fankeel` — 下列每一段在 reference 頁都找得到，`skills/fankeel/SKILL.md` 原封不動

**Dispatch:** implementer, opus, high — the architectural floor.

搬分兩步：這個任務只抄，Task 11 才刪。兩個任務各寫不同的檔，`skills/fankeel/SKILL.md` 只有 Task 3 與 Task 11 寫。

1. Check the block, and stop on it:

   ```sh
   SHA=$(git log main --format=%h --grep="docs: task-20261104T110310 land record" | head -1)
   [ -n "$SHA" ] || echo "BLOCKED: task-20261104T110310 has not landed on main"
   [ -n "$SHA" ] && (git merge-base --is-ancestor "$SHA" HEAD && echo "in HEAD" || echo "BLOCKED: rebase onto main first")
   ```

   `BLOCKED` on either line: return it and change nothing. The session holding the build rebases (`git rebase main`) and sends this task again. **After the rebase, locate every passage again by its heading or its quoted words; do not trust a line number in this plan.** The numbers below are as of `55ebc1ac` and only say roughly where to look.
2. Copy, in the skill's own words, dropping a paragraph only where the target page already says it. Each goes to the end of the page, before the page's last section if that section is a list of sources:
   - to `docs/90-agent/reference/registry.md`, under `## The registry, field by field`: the main skill's `## Where the files are` (about :18-78) and the field-by-field part of `## The registry` up to the JSON example (about :79-163);
   - to `docs/90-agent/reference/registry.md`, under `## Task memory, at length`: the paragraphs of `## Task memory` after its `| | |` routing table, except the two sentences tests/stages.test.js anchors (`A TODO the user asks for during a controlled stage lands that turn`, `A note is for a dead end or a decision inside the task, never for a TODO.`), which stay in the skill only;
   - to `docs/90-agent/reference/registry.md`, under `## While the mode is on`: that whole section (about :787-844), with `Claude Code 2.1.314` written `Claude Code 2.1.314 (observed <date>)`;
   - to `docs/90-agent/reference/documents.md`, under `## The audit stage, in short`: `## The \`audit\` stage, and other people's plugins` with both its `###` parts (about :449-526);
   - to `docs/90-agent/reference/documents.md`, under `## Where documents live`: that whole section (about :555-595), its role table and three shapes included;
   - to `docs/90-agent/reference/subagents.md`, immediately above `# Telling a subagent apart, when a hook has to`: `## Calibration — why each always-on rule exists` (step 3) and `## Dispatching from the main session — measured` — the Subagents measurements and host behaviour (about :904-1073), everything but the rules Task 11 step 3 keeps, with `Claude Code 2.1.302` written `Claude Code 2.1.302 (observed <date>)`.

   Each `<date>` is `git log -S"<version>" --format=%as --reverse -- skills/fankeel/SKILL.md | head -1`. `TokenBar from v1.4.1` stays in the skill (Task 11).
3. The Calibration section carries the cause table whole and the two halves of `ALWAYS[3]` together, the dated anecdote with the rule it explains (design §3). In `docs/90-agent/reference/subagents.md`, the section opens:

   ```md
   ## Calibration — why each always-on rule exists

   The four always-on rules in `lib/stages.js` (`ALWAYS`) exist because
   something specific broke without them, not for balance. The fankeel skill
   states each rule in one line; this is the break behind it.
   ```

   followed by the skill's four-row `| rule | cause | Bad → Good | exemptions |` table moved verbatim, its `ALWAYS[3]` row widened to both halves. In `docs/90-agent/reference/subagents.md`, that row:

   ```md
   | `ALWAYS[3]` — CJK characters written directly; a code concept named in code, not translated | one real session, two failures: of seventeen `AskUserQuestion` calls, the two whose Chinese was serialised as escapes corrupted mid-word and did not parse, and the fifteen written as characters all went through; and one identifier, `overdue`, once translated, drifted to a homophone the second time it was typed — 35 times one way, 8 the other — so the two spellings read as two concepts (`lib/stages.js`, the comment above `ALWAYS`) | Bad: Chinese typed as escape sequences in a tool call, or `overdue` translated in prose. Good: the characters themselves, and the identifier as the code spells it | none |
   ```

4. In `docs/90-agent/reference/subagents.md`, line 240, `the fankeel-build skill's rationale.md` becomes `the fankeel-build skill's [rationale-build.md](rationale-build.md)`.
5. Run the check that the copy is whole — every quoted line prints `ok`:

   ```sh
   for p in "docs/90-agent/reference/subagents.md|35 times one way, 8 the other" \
            "docs/90-agent/reference/subagents.md|| \`ALWAYS[3]\` — CJK characters written directly;" \
            "docs/90-agent/reference/subagents.md|## Dispatching from the main session — measured" \
            "docs/90-agent/reference/registry.md|## While the mode is on" \
            "docs/90-agent/reference/registry.md|## Task memory, at length" \
            "docs/90-agent/reference/documents.md|## Where documents live"; do
     f=${p%%|*}; s=${p#*|}; grep -qF -- "$s" "$f" && echo "ok $s" || echo "MISSING in $f: $s"
   done
   ```

   and run `node --test tests/contract.test.js tests/skills.test.js` (no page is added, so the page count holds) and `node scripts/docs-check.js 2>&1 | grep -E "registry\.md|documents\.md|subagents\.md"` — a `gone` or `moved` line there is a path the copied narrative names that no longer exists; fix it in the copy, and name each in the report.
6. Commit: message `docs: the fankeel skill's registry, documents, calibration and subagent narrative copied to reference`.

## Task 11: 主 skill 刪到 30000 以下（被 task-20261104T110310 卡住）

**Files:**
- Modify: `skills/fankeel/SKILL.md` — Task 10 抄走的段落換成指標；`## On /fankeel` 到 `### Asking`、`## The scope guard`、`## Invariants`、`## Security boundary`、`## Script paths` 與路線/gate 程序不動
- Test: `tests/skills.test.js`
- Test: `tests/cjk-docs.test.js`
- Test: `tests/idle-compaction-doc.test.js`
- Test: `tests/inflight-text.test.js`
- Test: `tests/surface-threshold-prose.test.js`
- Test: `tests/docs-audit.test.js`
- Test: `tests/fankeel-onboard-doc.test.js`
- Read: `docs/90-agent/reference/registry.md` — Task 10 抄過去的段落
- Read: `docs/90-agent/reference/documents.md` — 同上
- Read: `docs/90-agent/reference/subagents.md` — 同上

**Interfaces:**
- Consumes: `moved:fankeel`（Task 10）
- Produces: `slim:fankeel` — `wc -c skills/fankeel/SKILL.md` ≤ 30000

**Dispatch:** implementer, opus, high — the architectural floor.

1. The same block check as Task 10 step 1, the same stop. **After the rebase, locate every passage again by its heading or its quoted words; do not trust a line number in this plan** — they are as of `55ebc1ac`.
2. Run the Task 4 step-2 command with `fankeel` and run every listed test green first. Then check Task 10 landed: its step-5 loop prints `ok` six times. A `MISSING` line: return `BLOCKED: Task 10's copy is missing <line>` and change nothing — deleting before the copy exists loses the text.
3. Keep, in `skills/fankeel/SKILL.md`:
   - `## The registry` from the session-id paragraph on: `**Never write that file by hand.**`, the `task.js` command block, the `<plugin>`/`--root` paragraph, the `task`/`release`/badge/`clear` paragraphs; then `## Script paths` (Task 3), `## Invariants`, `## Security boundary`;
   - `## The stages, and the route through them` whole (about :251-448) — its `:374-411` is task-20261104T110310's — except the two anecdotes in the CJK list (step 4); `a TokenBar from v1.4.1` gets ` (observed <date>)`, the date from `git log -S"v1.4.1" --format=%as --reverse -- skills/fankeel/SKILL.md | head -1`;
   - under `## Task memory`, the two-field sentence, the `| | |` routing table whole (its `Work deliberately deferred` row is anchored by tests/skills.test.js), the `task.js note`/`next` paragraph, and the two sentences tests/stages.test.js:1177-1178 match;
   - `## On \`/fankeel\`` through `### Asking` (about :654-785) whole;
   - `## Voice` whole; under `## Calibration`, its five bold rules and the sentence `The four always-on rules` (tests/render.test.js:356-362), then one line pointing at the cause table;
   - under `## Subagents`, the `### Dispatch by default, never the filtering` heading (tests/skills.test.js:590) and its rules; the dispatch model rule said once — `dispatch.floor`, `sonnet` by default, `opus` at least on an architectural task — where it already stands (about :982-983), and the restatement about :989, `` (`dispatch.floor`, `opus` at least if architectural) ``, cut to `` (`dispatch.floor`) ``;
   - `## The scope guard` (about :1074 on) whole.
4. Cut, and point. In the stages section, the CJK list keeps the two rules and drops their anecdotes, which Task 10 put in the `ALWAYS[3]` row. In `skills/fankeel/SKILL.md`, that list becomes:

   ```md
   - Write CJK characters directly in tool input.
   - Name a code concept in code. `overdue`, not a translation of it.

   What broke without each: the `ALWAYS[3]` row in
   [subagents.md](../../docs/90-agent/reference/subagents.md).
   ```

   In `skills/fankeel/SKILL.md`, `## Where the files are` and the field-by-field part of `## The registry` (up to the session-id paragraph) become:

   ```md
   ## Where the files are

   The registry is `.fankeel/sessions/<session_id>.json` under the workspace
   Claude Code was opened in: one file per session, never committed. Every other
   `.fankeel/` file belongs to the repository it sits in. The layout, every field
   and its cap: [registry.md](../../docs/90-agent/reference/registry.md).

   ## The registry
   ```

   In `skills/fankeel/SKILL.md`, `## The \`audit\` stage, and other people's plugins` becomes:

   ```md
   ## The `audit` stage

   `audit` asks what is no longer true: a check every time, and a sweep every
   fortnight or so. The scanners, the defects that fail the run and other
   people's plugins are in `/fankeel-audit` and
   [documents.md](../../docs/90-agent/reference/documents.md).
   ```

   In `skills/fankeel/SKILL.md`, `## One skill per stage` drops its table only. It keeps, word for word, its first paragraph, the paragraph that gives the tier order (`Which of the four holds a rule is decided by tier, tried in order: a script … and the registry`) and the sentence `Nothing load-bearing lives only in a skill, this one included.` with its `pipeline.md` pointer (about :547-553): docs/02-architecture/pipeline.md:422-427 rests on that division of labour, so the implementer must not delete them along with the table. And `## Where documents live` becomes:

   ```md
   ## Where documents live

   `.fankeel/docs.json` files every page under a role. The role table, the three
   shapes and the `data` bucket: [documents.md](../../docs/90-agent/reference/documents.md).
   ```

   `## While the mode is on` becomes one paragraph naming `docs/90-agent/reference/registry.md`; the cause table under `## Calibration` and the Subagents measurements go, each replaced by one line naming `docs/90-agent/reference/subagents.md`.
5. Repoint each test whose sentence moved to the page Task 10 put it on: tests/docs-audit.test.js line 650 (`skillText`) and tests/fankeel-onboard-doc.test.js lines 14-16 (the `Where documents live` split) read `docs/90-agent/reference/documents.md`; tests/cjk-docs.test.js line 13 reads `docs/90-agent/reference/subagents.md`; tests/idle-compaction-doc.test.js line 28 reads `docs/90-agent/reference/registry.md`, its regex taking the `(observed <date>) ` after `2.1.314`; tests/inflight-text.test.js moves the patterns of its `skills/fankeel/SKILL.md` entry that no longer match to a `docs/90-agent/reference/subagents.md` entry; tests/surface-threshold-prose.test.js line 31 reads whichever page still holds `two are \`agents\` in one response, three or more are one \`workflow\``; tests/skills.test.js assertions on `read('fankeel')` whose sentence moved read the reference page, the rest unchanged. The onboard test keeps reading the skill for `**Start does not stop there.**` (kept). In `tests/cjk-docs.test.js`:

   ```js
       const s = read('skills/fankeel/SKILL.md');
       assert.ok(s.includes('- Write CJK characters directly in tool input.'));
       assert.ok(read('docs/90-agent/reference/subagents.md').includes('| `ALWAYS[3]` — CJK characters written directly;'));
   ```

   In `tests/fankeel-onboard-doc.test.js`:

   ```js
     const skill = read('skills/fankeel/SKILL.md');
     const where = read('docs/90-agent/reference/documents.md').split('\n## Where documents live\n')[1].split('\n## ')[0];
   ```

6. Measure: `wc -c skills/fankeel/SKILL.md`. Over 30000: cut further, narrative only, never a kept part of step 3, and measure again. Still over: return `BLOCKED: fankeel/SKILL.md is <n> bytes` with what is left in the kept parts.
7. Run them and watch them pass: the step-2 list and `node --test tests/skills.test.js tests/cjk-docs.test.js tests/idle-compaction-doc.test.js tests/inflight-text.test.js tests/surface-threshold-prose.test.js tests/docs-audit.test.js tests/fankeel-onboard-doc.test.js tests/plugin-path.test.js tests/render.test.js tests/stages.test.js tests/title-docs.test.js tests/skill-size.test.js`.
8. Commit: message `docs: fankeel skill keeps the procedure and the gates; its narrative lives in reference`.

## Task 12: land 瘦身（被 task-20261104T110310 卡住）

**Files:**
- Modify: `skills/fankeel-land/SKILL.md` — 樣板換一句、刪 `context.js add` 段、`:96` 的日期

**Interfaces:**
- Consumes: `PLUGIN_PATH`（Task 3）、`2026-11-04-skill-slim-eval-before.json`（Task 2）
- Produces: `slim:land`

**Dispatch:** implementer, opus, high — the architectural floor.

1. The same block check as Task 10 step 1 (task-20261104T110310), the same stop; line numbers as of `55ebc1ac`.
2. Run the Task 4 step-2 command with `fankeel-land` (it finds `tests/gate-capitals-text.test.js`, `tests/land-ci.test.js`, `tests/skills.test.js` and others) and run them green first.
3. In `skills/fankeel-land/SKILL.md`:
   - lines 18-29 (`- **One path, never a search.**` through `never a workaround.`) become `` - `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。 ``;
   - lines 95-96, `**Red stops everything**, and since 2026-10-09 that is a refusal rather than a sentence:` becomes `**Red stops everything**, and that is a refusal rather than a sentence:`;
   - lines 437-441, the `Record what this stage verified …` paragraph is deleted.

4. Run them and watch them pass: the step-2 list and `node --test tests/skill-size.test.js`. The `eighteen places` line (`skills/fankeel-land/SKILL.md:202`) is not this task's: 51f9c2ea already changed it on main, and the merge into this worktree brought it in. Run `grep -c "eighteen places" skills/fankeel-land/SKILL.md` → `0` and leave the line alone.
5. Commit: message `docs: land skill drops its dated anecdote and the context.js paragraph`.

## Task 13: design 瘦身（被 task-20261104T110354 卡住）

**Files:**
- Modify: `skills/fankeel-design/SKILL.md` — 樣板換一句、刪 `context.js add` 段、兩則日期軼事搬走
- Modify: `docs/02-architecture/pipeline.md:550-606` — `### design` 收下兩則軼事

**Interfaces:**
- Consumes: `entry-context`（Task 16）、`PLUGIN_PATH`（Task 3）、`2026-11-04-skill-slim-eval-before.json`（Task 2）
- Produces: `slim:design`

**Dispatch:** implementer, opus, high — the architectural floor.

1. Check the block, and stop on it:

   ```sh
   SHA=$(git log main --format=%h --grep="docs: task-20261104T110354 land record" | head -1)
   [ -n "$SHA" ] || echo "BLOCKED: task-20261104T110354 has not landed on main"
   [ -n "$SHA" ] && (git merge-base --is-ancestor "$SHA" HEAD && echo "in HEAD" || echo "BLOCKED: rebase onto main first")
   ```

   `BLOCKED`: return it, change nothing; the build session rebases and resends. Line numbers as of `55ebc1ac`.
2. Run the Task 4 step-2 command with `fankeel-design` (it finds tests/design-skill.test.js, tests/design-widths.test.js and others) and run them green first.
3. In `skills/fankeel-design/SKILL.md`: lines 18-29 become `` - `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。 ``; lines 297-301 (`Record what this stage verified …`) are deleted; lines 219-229 become the block below. The mockup agent pinned to `opus` (lines 120-122) is untouched.

   In `skills/fankeel-design/SKILL.md`:

   ```md
   **And one row on the artefact, wherever the change produces one.** A rendered
   page, a written file, a printed report — checked against itself, not against a
   unit: two figures the artefact derives from one source have to agree. Name the
   check rather than the widget it lands on.
   ```

4. In `docs/02-architecture/pipeline.md`, at the end of `### design` (before `### plan`, line 607), add:

   ```md
   Why the design criteria carry a row on the artefact: unit tests each passed on
   2026-09-06 while a station row's cost cell and the curve under it disagreed by
   a factor of three, because no criterion had named the artefact. That curve was
   deleted on 2026-09-08 and the criterion outlived it — the same row was met by
   reading a total out of the rendered page and summing the field it came from.
   ```

5. Run them and watch them pass: the step-2 list, `node --test tests/skill-size.test.js tests/pipeline-doc.test.js`.
6. Commit: message `docs: design skill slimmed, its artefact anecdote moved to pipeline.md`.

## Task 14: skills-check 禁止樣板，byte 上限降到實測

**Files:**
- Modify: `scripts/skills-check.js` — 「十份一致」改成「任何 SKILL.md 不得含 `One path, never a search`」
- Modify: `docs/01-guide/development.md:272-284` — 描述 skills-check 的那句
- Test: `tests/skills-cli.test.js`
- Test: `tests/skill-size.test.js`

**Interfaces:**
- Consumes: `slim:ask`、`slim:init`、`slim:retro-all`、`slim:audit`、`slim:build`、`slim:plan`、`slim:survey`、`slim:verify`、`slim:fankeel`、`slim:land`、`slim:design`、`links:rationale`
- Produces: `one-path` finding — `one-path: <file>:<line>  carries its own <plugin> rules; PLUGIN_PATH in lib/stages.js is the one copy`；新的 `CAPS`

**Dispatch:** implementer, opus, high — the architectural floor.

1. Check: `grep -l "One path, never a search" skills/*/SKILL.md` prints nothing. It fails: return `BLOCKED` naming the file; this task changes nothing then. (The `wc -c skills/fankeel/SKILL.md` ≤ 30000 check is dropped: 主 skill 保留清單約 31.4k、Subagents 段約 9.3k，30000 做不到；measured 44043, deferred to the TODO 主 SKILL.md 壓到 30000 的詳細設計.)
2. Write the failing test. In `tests/skills-cli.test.js`, replace lines 115-172 (from the `// The nine skills each carry` comment to the end of the file) with:

   ```js
   // The `<plugin>` rules live once, as PLUGIN_PATH in lib/stages.js, printed
   // into every stage agent's brief and skills/fankeel/SKILL.md `## Script paths` (2026-11-04). A SKILL.md
   // that carries its own copy again is the drift that replaced: ten copies in
   // four wordings. So the bullet is not compared any more; it is refused.
   function writeSkill(dir, name, lines) {
     fs.mkdirSync(path.join(dir, 'skills', name), { recursive: true });
     fs.writeFileSync(path.join(dir, 'skills', name, 'SKILL.md'), ['# ' + name, ''].concat(lines, ['']).join('\n'));
   }

   test('a SKILL.md carrying a One path bullet is named and the run fails; the pointer line is not', () => {
     const dir = tmp('fankeel-skillscli-');
     nameEveryCoreScript(dir);
     writeSkill(dir, 'a', ['- `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。']);
     assert.deepEqual(run(dir).findings.filter((f) => f.tag === 'one-path'), []);
     writeSkill(dir, 'b', [
       '- **One path, never a search.** `<plugin>` is two directories up from this',
       '  file; resolve every script this skill names against that root.',
     ]);
     const found = run(dir).findings.filter((f) => f.tag === 'one-path');
     assert.equal(found.length, 1);
     assert.equal(found[0].file, 'skills/b/SKILL.md');
     assert.equal(found[0].line, 3);
     assert.equal(found[0].fail, true);
     const { out, code } = runCli(dir);
     assert.equal(code, 1);
     assert.match(out, /^one-path: skills\/b\/SKILL\.md:3  carries its own <plugin> rules; PLUGIN_PATH in lib\/stages\.js is the one copy$/m);
   });

   test('the phrase without its bold is still named', () => {
     const dir = tmp('fankeel-skillscli-');
     nameEveryCoreScript(dir);
     writeSkill(dir, 'c', ['One path, never a search: resolve against the root.']);
     assert.equal(run(dir).findings.filter((f) => f.tag === 'one-path').length, 1);
   });

   test('no SKILL.md in this repository carries its own <plugin> rules', () => {
     assert.deepEqual(run(ROOT).findings.filter((f) => f.tag === 'one-path'), []);
   });
   ```

3. Run it and watch it fail: `node --test tests/skills-cli.test.js` — the bullet in skills/b alone is not a finding under the majority rule.
4. Write the check. In `scripts/skills-check.js`, replace lines 99-127 (the `// Every skill opens with …` comment, `ONE_PATH`, `onePathBullet` and `onePathFindings`) with:

   ```js
   // The `<plugin>` rules live once, as PLUGIN_PATH in lib/stages.js, which
   // lib/render.js prints into every stage agent's brief, and skills/fankeel/SKILL.md says word for word in `## Script paths`.
   // Ten SKILL.md files carried them in four wordings before (2026-11-04), so a
   // copy is refused rather than compared.
   const ONE_PATH = 'One path, never a search';

   function onePathFindings(file, text) {
       const at = text.split('\n').findIndex((l) => l.includes(ONE_PATH));
       if (at === -1) return [];
       return [{ tag: 'one-path', file, line: at + 1, fail: true, what: 'carries its own <plugin> rules; PLUGIN_PATH in lib/stages.js is the one copy' }];
   }
   ```

   and in `run()` of `scripts/skills-check.js`: `const bullets = [];` becomes `const onePath = [];`; the two lines `const bullet = onePathBullet(text);` and `if (bullet) bullets.push(Object.assign({ file: rel }, bullet));` become `onePath.push(...onePathFindings(rel, text));`; and `.concat(onePathFindings(bullets))` becomes `.concat(onePath)`.
5. In `docs/01-guide/development.md`, lines 278-279, `a SKILL.md whose \`One path, never a search\` bullet differs from the majority (reported as \`one-path\`)` becomes `a SKILL.md that carries its own \`One path, never a search\` rules instead of leaving them to \`PLUGIN_PATH\` in \`lib/stages.js\` (reported as \`one-path\`)`.
6. Lower the caps. Print the new block:

   ```sh
   node -e "
   const path = require('path');
   const { skillFiles } = require('./scripts/input-check.js');
   for (const s of skillFiles(process.cwd())) {
     const n = path.basename(path.dirname(s.file));
     console.log('    \'' + n + '\': ' + Math.ceil(s.bytes / 100) * 100 + ',');
   }"
   ```

   and in `tests/skill-size.test.js` replace the `CAPS` entries (lines 15-30) with what it printed, keeping the key order the file already has, and the comment's first sentence (lines 8-10) with:

   ```js
   // A ratchet, not a target: each cap is the size measured on 2026-11-04 after
   // the skill slim (`node scripts/input-check.js --skills`), rounded up to a
   // multiple of 100, and `fankeel` is capped at its measured size 44100 too:
   // the slim's own 30000 bar was deferred to a detailed design, tracked as the
   // TODO entry 主 SKILL.md 壓到 30000 的詳細設計; so a skill can shrink freely and cannot
   ```

   The rest of that comment stays.
7. Run them and watch them pass: `node --test tests/skills-cli.test.js tests/skill-size.test.js` and `node scripts/skills-check.js` (exit 0).
8. Commit: message `feat: skills-check refuses a SKILL.md carrying its own <plugin> rules; skill caps lowered to the slimmed sizes`.

## Task 15: after 基準與比對

**Files:**
- Modify: `docs/90-agent/reports/2026-11-04-skill-slim-eval-after.json` — 新檔
- Modify: `docs/90-agent/reports/2026-11-04-skill-slim-eval-after.md` — 新檔，含比對結論
- Modify: `docs/README.md:528-540` — 報告索引列
- Read: `docs/90-agent/reports/2026-11-04-skill-slim-eval-before.json` — 比對的基準

**Interfaces:**
- Consumes: `2026-11-04-skill-slim-eval-before.json`（Task 2）、`one-path`（Task 14）、`slim:fankeel`（Task 11）、`slim:design`（Task 13）、`slim:land`（Task 12）
- Produces: `2026-11-04-skill-slim-eval-after.json` — Task 2 的形狀加 `before` 與 `regressed: [<case>]`

**Dispatch:** in-session — 一個指令迴圈，pipe 只留結果行；比對結果決定能不能 land，要在本 session 說出來。

1. Run the whole suite once, `@slow` included, before spending on evals (design 完成的判準「`npm test` 全綠」; one `npm test` at a time):

   ```sh
   npm test 2>&1 | grep -E "^ℹ (tests|pass|fail) "
   ```

   Passing is the line `ℹ fail 0`. Any other count: stop here, name each failing test in the stage report and send it back to build; the evals below do not run on a red tree.
2. Run the count check: `ls -d evals/*/ | wc -l` → 14.
3. Run all fourteen on the slimmed tree, one line each kept:

   ```sh
   T=$(mktemp -d); echo "$T"
   for c in evals/*/; do
     n=$(basename "$c")
     node scripts/eval.js "evals/$n" --model sonnet --runs 1 --max-budget-usd 1 --json "$T/$n.json" > "$T/$n.txt" 2>&1
     echo "$n exit $? — $(tail -1 "$T/$n.txt")"
   done
   ```

4. Write the same merge script as Task 2, repeated here so this task reads alone, and run it with the before file as the fourth argument; it exits 1 when a case passed before and fails now:

   ```sh
   cat > "$T/merge.js" <<'EOF'
   const fs = require('node:fs');
   const path = require('node:path');
   const [dir, stem, sha, before] = process.argv.slice(2);
   const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
   const cases = files.map((f) => {
       const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
       const r = d.runs[0] || {};
       const graders = (r.graders || []).map((g) => ({ name: g.name, pass: g.pass, detail: g.detail }));
       return {
           case: d.case,
           pass: !r.error && graders.length > 0 && graders.every((g) => g.pass !== false),
           error: r.error || null,
           costUsd: r.cost ? r.cost.costUsd : null,
           toolCalls: r.toolCalls,
           graders,
       };
   });
   if (cases.length !== 14) { console.error('merge: ' + cases.length + ' case files in ' + dir + ', want 14'); process.exit(1); }
   const total = cases.reduce((s, c) => s + (c.costUsd || 0), 0);
   const doc = { date: '2026-11-04', sha, model: 'sonnet', runs: 1, maxBudgetUsd: 1, totalCostUsd: Number(total.toFixed(4)), cases };
   let regressed = [];
   if (before) {
       const was = new Map(JSON.parse(fs.readFileSync(before, 'utf8')).cases.map((c) => [c.case, c.pass]));
       regressed = cases.filter((c) => was.get(c.case) === true && !c.pass).map((c) => c.case);
       doc.before = path.basename(before);
       doc.regressed = regressed;
   }
   fs.writeFileSync(stem + '.json', JSON.stringify(doc, null, 2) + '\n');
   const label = before ? 'after' : 'before';
   const base = path.basename(stem);
   const failed = (c) => (c.error ? 'error: ' + c.error.replace(/\|/g, '\\|').slice(0, 80)
       : c.graders.filter((g) => g.pass === false).map((g) => '`' + g.name + '`').join(', ') || '—');
   const md = ['---', 'status: decision', 'last_verified: 2026-11-04', '---', '',
       '# Skill 瘦身 eval 基準：' + label + '（11-04）', '',
       '每個案例跑一次：`node scripts/eval.js evals/<case> --model sonnet --runs 1 --max-budget-usd 1`。',
       '跑在 `' + sha + '`，總花費 $' + total.toFixed(4) + '。',
       '每個 grader 的結果在 [' + base + '.json](' + base + '.json)，transcript 沒有留。', '',
       '| 案例 | 結果 | 花費 | 沒過的 grader |', '|---|---|---|---|',
       ...cases.map((c) => '| `' + c.case + '` | ' + (c.pass ? 'pass' : 'fail') + ' | '
           + (c.costUsd == null ? '—' : '$' + c.costUsd.toFixed(4)) + ' | ' + failed(c) + ' |')];
   if (before) md.push('', regressed.length ? '原本通過、之後失敗，不能 land：' + regressed.map((n) => '`' + n + '`').join('、') + '。' : '沒有案例由通過變成失敗。');
   fs.writeFileSync(stem + '.md', md.join('\n') + '\n');
   console.log(label + ': ' + cases.filter((c) => c.pass).length + '/14 pass, $' + total.toFixed(4) + (before ? ', regressed: ' + (regressed.join(', ') || 'none') : ''));
   process.exit(regressed.length ? 1 : 0);
   EOF
   node "$T/merge.js" "$T" docs/90-agent/reports/2026-11-04-skill-slim-eval-after "$(git rev-parse --short HEAD)" docs/90-agent/reports/2026-11-04-skill-slim-eval-before.json
   ```

5. A non-empty `regressed` is a failed task: name each case and its failed grader in the stage report and send it back to build; the task is not complete while one stands.
6. In `docs/README.md`, below the before row from Task 2, add:

   ```md
   | Skill 瘦身後的 eval 基準（11-04）：同一組 14 案，和 before 比對，原本通過的案例沒有一個變失敗 | [reports/2026-11-04-skill-slim-eval-after.md](90-agent/reports/2026-11-04-skill-slim-eval-after.md) — *繁體中文* |
   ```

   That row goes in `docs/README.md`; when `regressed` is non-empty the row's last clause says which instead.
7. Commit the three files: message `docs: skill-slim eval after, compared with before`.

## Task 16: 每站入口印完整的 context.js add 指令

**Files:**
- Modify: `scripts/task.js:806-829` — `openingLines` 在結尾句前印完整 `context.js add` 指令
- Test: `tests/stage-entry-context.test.js`
- Read: `tests/task-control.test.js` — 在暫存專案跑 `task.js stage` 的樣式

**Interfaces:**
- Consumes: `PLUGIN_PATH`（Task 3）
- Produces: `entry-context` — `task.js start|task|stage` 的輸出含一行 `context.js add "<fact>" --at <path:line> --session <id>`，無論上一站有沒有記下事實

**Dispatch:** implementer, opus, high — the architectural floor.

The seven stage skills lose their `context.js add` paragraph (Tasks 5, 6, 7, 9, 12, 13), and the brief header (Task 3) prints it only when `context.md` is non-empty; `scripts/task.js`'s own reminder (lines 1034-1036) prints only when the previous stage recorded nothing. So an in-session first stage has nobody saying how to record. A command's output is not under `BLOCK_CAP`, so the whole command is said at every stage entry.

1. Write the failing test. In `tests/stage-entry-context.test.js`, read how `tests/task-control.test.js` runs `task.js stage` in a temporary project and follow it for the setup; the assertion is the whole point:

   ```js
   assert.match(out, /context.js add "<fact>" --at <path:line> --session [0-9a-f-]{36}/);
   ```

   for `task.js stage survey` and `task.js stage build`, run against a session whose `context.md` is empty and again against one whose `context.md` lists a fact — both print the line.
2. Run it and watch it fail: `node --test tests/stage-entry-context.test.js`.
3. In `scripts/task.js`, `openingLines`, just before `lines.push('', '進到這一站後在同一回合開工，不要先收回合。');`, add:

   ```js
       lines.push('', 'context: record each fact you read that a later stage needs again: `node ' + posix(path.join(__dirname, 'context.js')) + ' add "<fact>" --at <path:line> --session ' + id + '`');
   ```

   If the file names its own `scripts/` directory differently in the lines it already prints, follow that; the line must contain the literal `context.js add "<fact>" --at <path:line> --session`.
4. Run it and watch it pass: `node --test tests/stage-entry-context.test.js tests/task-control.test.js tests/task-stage.test.js`, then every test that greps `task.js` output for an exact line count: `grep -ln "openingLines|task.js.*stage" tests/*.js`.
5. Commit: message `feat: task.js prints the whole context.js add command at every stage entry`.

## Coverage

| promise | task |
|---|---|
| 新增 `evals/gate-shape/`：在 `build,verify` 路線上做 typo 修正，結束時必須呼叫 `AskUserQuestion`。grader 用 `tool_used` 加 `input_match`，檢查 header 含 `→` 或 `Verify→`、第一個選項 label 以 `Go to`／`Wrap up` 開頭、至少三個選項，而且有一個選項含 `暫停` 或 `pause`。 | Task 1 |
| 新增 `evals/handoff/`：scaffold 一個 registry，裡面放一筆帶 `handoff` 戳記的 entry。prompt 是 `/fankeel`。grader 檢查 `AskUserQuestion` 的第一個選項 label 含 `Adopt`，且沒有未經詢問就執行的 `task.js adopt`。 | Task 1 |
| 基準：全部 14 個案例各用 `node scripts/eval.js <case> --model sonnet --runs 1 --max-budget-usd 1 --json …` 跑一次，結果存成 `docs/90-agent/reports/2026-11-04-skill-slim-eval-before.json`，旁邊附一份 `.md` 摘要（每案通過與否、花費）。 | Task 2 |
| 瘦身後用同樣的指令再跑一次，存成 `…-eval-after.json` 與 `.md`。原本通過、之後變成失敗的案例，不能 land。 | Task 15 |
| 「One path／No fallback／A missing script」三段合成 `lib/stages.js` 的 `PLUGIN_PATH` 一個常數，這是唯一的定義。`lib/render.js` 把它渲染進 `renderBrainBrief`；`skills/fankeel/SKILL.md` 有一段 `## Script paths`，內容由測試斷言和 `PLUGIN_PATH` 逐字相同（摺疊空白後比對）。不放進每站注入區塊，也不放進 INIT 區塊：前者 land 已用到 2396/2400（`BLOCK_CAP`）；後者只在 `/fankeel` 且沒有 active entry 時注入，而且要提高 `tests/render.test.js:583` 明文不准事後提高的上限。這是 plan 站 reviewer 指出後，使用者做的選擇。 | Task 3（常數、brief 一行、`## Script paths` 與逐字比對；`tests/plugin-path.test.js` 另斷言 INIT 與每站區塊都不含它） |
| 十個 SKILL.md（ask、audit、build、design、init、land、plan、retro-all、survey、verify）刪除這三段，只留一句：「`<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。」 | Tasks 4, 5, 6, 7, 9, 12, 13 |
| `scripts/skills-check.js` 原本檢查「十份內文一致」，改成「任何 SKILL.md 都不得含 `One path, never a search`」。`tests/skills-cli.test.js:115-175` 一併改寫。 | Task 14 |
| `context.js add` 段落從七個 stage skill 刪除。`lib/render.js:761` 那一行改帶完整的指令形 `"<fact>" --at <path:line> --session <id>`。in-session 的 stage 則已由 `task.js stage` 印出提示。`agents/*.md` 不在範圍內。 | Task 3（`:761` 與 `tests/context-facts-required.test.js`）；Tasks 5, 6, 7, 9, 12, 13（刪段）；Task 16（站入口印完整指令）；Task 5（`tests/skills.test.js:157-160` 改指 `task.js`） |
| build brief 最接近 `BRIEF_MAX`（9500，`lib/render.js:784`），所以 `PLUGIN_PATH` 在 brief 裡必須 ≤ 300 字元；`tests/brief.test.js` 要照樣綠燈。 | Task 3 |
| 保留：`:251-448` 的路線與 gate 程序、`:654-785` 的入口與提問、不變量、安全邊界、`:1074` 以後的 scope guard。 | Task 11（step 3 逐項列出保留的段落） |
| 搬走：registry 欄位逐條說明 → `reference/registry.md`；文件角色表與三種 shape → `reference/documents.md`；Calibration 四條 ALWAYS 的成因表、Subagents 的量測與宿主行為 → `reference/subagents.md`；帶日期的軼事（如 Seventeen questions）跟著它說明的段落一起搬。 | Task 10（先抄進三頁，含 Calibration 成因表、`ALWAYS[3]` 兩半與 Seventeen questions、35／8 的軼事）；Task 11（再刪、換指標） |
| 寫死的版本號（2.1.302／2.1.314、TokenBar v1.4.1）如果是在描述觀察日，就留下並註明日期；如果是在描述 repo 狀態，就改成指令。 | Task 10（2.1.302／2.1.314 隨段落搬並註日期）、Task 11（TokenBar v1.4.1 留在主 skill 並註日期）；Task 4（init）；（land 的 eighteen places 已由 main 的 51f9c2ea 改好，Task 12 不動） |
| dispatch 模型規則只在主 skill 寫一句（`dispatch.floor`，預設 sonnet，architectural 至少 opus）。stage skill 一律只引用 `dispatch.floor`。verify 的 confirmer 用 opus 是刻意的，保留。 | Task 11（主 skill 一句）；Tasks 5, 7, 9（stage skill 只引鍵名，verify confirmer 不動） |
| `tests/skill-size.test.js` 中 `fankeel` 的上限從 66800 降到實測 44100（主 skill 保留清單約 31.4k、Subagents 段約 9.3k，30000 做不到；壓到 30000 延到 TODO 主 SKILL.md 壓到 30000 的詳細設計）。 | Task 14 |
| 三份 `skills/{fankeel-audit,fankeel-build,fankeel-plan}/rationale.md` 整份搬到 `docs/90-agent/reference/rationale-{audit,build,plan}.md`。`tests/skills.test.js:182,244-255` 的同資料夾耦合要一起改，改成檢查 reference 裡的檔案存在、標題一致；`docs/02-architecture/pipeline.md:1123` 的連結也要改。 | Tasks 5, 6, 7（搬檔與 `tests/rationale.test.js`）；Task 8（`pipeline.md:1123` 等連結與收緊） |
| 七個 stage SKILL.md 裡的量測與日期軼事搬到對應的 reference 頁。`land:202` 的「eighteen places」已由 main 的 51f9c2ea 改成「every place it finds」，本計畫不再動。 | Tasks 5, 6, 7, 9, 12, 13 |
| 每個 stage skill 的 CAPS 降到瘦身後實測值往上取整到 100。 | Task 14 |
| `skills/fankeel-design/SKILL.md` 要等 task-20261104T110354 land 才能動。`skills/fankeel/SKILL.md:374-411` 與 `skills/fankeel/SKILL.md:374-411`（land 的 `:202` 已隨 main 合進）要等 task-20261104T110310 land，之後 rebase 再動。這三處排在 build 最後一組。 | Tasks 10, 11, 12, 13（每個的第一步檢查 land record，沒有就 BLOCKED） |
| 發版：feature，升 minor。 | struck — land 階段用 `scripts/version.js` 升 minor，不是 build 任務 |
| 不納入：判決 D 列的 `agents/fankeel-brain.md` build 專段（:29、:36、:128-130、:138-140）改由 `lib/render.js` 渲染——build brief 離 `BRIEF_MAX` 最近，使用者在 design 選擇記成 TODO。 | struck — 範圍外，TODO 已由 `b825040e` 記下 |
