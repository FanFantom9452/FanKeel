---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# TODO 全表盤點 group C guard Implementation Plan

**Goal:** guard.js alone refuses the tool call when it fails (guard-22), and the design-skill / implementer 「不必新建、用現有的」 pair is recorded as a deliberate repeat (dedup-1).
**Architecture:** `"onFailure": "block"` goes on the three `hooks/guard.js` entries under `PreToolUse` in `.claude-plugin/plugin.json` and nowhere else; a new test pins both halves, and `docs/90-agent/reference/enforcement.md` gets a section saying so. The dedup pair is written through the existing `memory-check.js --judged` CLI, which calls `judgeRule` (`scripts/memory-check.js:229`) and appends to `.fankeel/audit.json` `judged`.
**Tech Stack:** Node >=22.13 (`package.json:7-9`), `node:test`, no dependencies; Claude Code 2.1.332 on this machine (`claude --version`).
**Spec:** [survey.md](../records/task-20261126T144538/survey.md)
**Planned at:** cf4e5fd27

Index: [2026-11-26-todo-patrol-index.md](2026-11-26-todo-patrol-index.md), row C guard. User answers carried (survey-answer.md and the index): 「guard 當掉 → 只有 guard 擋下」 (guard-22), 「規則去重 → 標為刻意保留」 (dedup-1).

Checked before writing, at cf4e5fd27:
- `onFailure: "block"` for command and HTTP hooks was added in Claude Code **2.1.295** (`~/.claude/cache/changelog.md:3250`: "Added `onFailure: "block"` for command and HTTP hooks: a hook that can't start, times out, or exits with an unexpected code blocks the action instead of letting it through"); 2.1.317 added it for Agent SDK callbacks (:2069), 2.1.328 for `mcp_tool` hooks (:575), and 2.1.329 made Code Mode honour it (:546).
- plugin.json accepts it: a scratch copy of `.claude-plugin/plugin.json` with `"onFailure": "block"` on the three guard.js entries passed `claude plugin validate .` (2.1.332, "Validation passed with warnings", the warnings being the README/licence and hooks-module notes the real tree already gets); the same copy with `"onFailure": "bogus"` failed with `Invalid command hook (onFailure: Invalid option: expected one of "continue"|"block")` on `hooks.PreToolUse.0`, `.2` and `.3`. So the manifest schema knows the key and both values.
- `node scripts/memory-check.js --rules` prints `20 pairs at or above it, 19 judged earlier:` and one open pair, `284f688613 0.67 skills/fankeel-design/SKILL.md:72 × agents/fankeel-implementer.md:58`.

## Global Constraints

- Node `>=22.13` (`package.json:8`); `"private": true` and no `dependencies` — add none.
- Tests run as `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"` (`package.json:11`); a dispatched implementer runs only its own test file.
- Test files: `'use strict';`, `node:test`, `node:assert/strict`, two-space indent, a header comment naming what is pinned (`tests/stop-failure.test.js:1-11`).
- `.claude-plugin/plugin.json` is two-space JSON; every hook keeps `type`, `command`, `timeout`, `statusMessage` as they are — only a key is added.
- `tests/enforcement.test.js:16` reads every `| ` row whose first cell matches `/^[a-z]+\.(\d+|when\.\S+)$/` as a rule key; a new table on `enforcement.md` must not start a row with such a cell, or it fails as `is not a rule any more` (:52-54).
- `.fankeel/audit.json` `judged` entries are `{key, a, b, why, date}` written by `judgeRule` only (`scripts/memory-check.js:235`); an existing `why` is English and opens `deliberate:` (`.fankeel/audit.json:94`). Do not hand-edit the file.
- Each task closes its TODO entry through `record.js write` at land, not by editing `docs/90-agent/todo/guard-22.md` or `dedup-1.md` (index, line 54).
- Release on every change: the land bumps the patch with `scripts/version.js` from this repo (memory), not in these tasks.

## Risks

- A CLI older than 2.1.295 meeting `onFailure` in plugin.json: not checked — no older CLI is installed here; the schema may refuse the whole hook entry as 2.1.332 refuses a bad value — Task 1 — the plugin declares no minimum version (TODO plugin-2, Watch), so Task 1's enforcement.md section states 2.1.295 as the floor for this behaviour and says older is not checked.
- A guard.js bug or a 5 s timeout under load now refuses every Edit, Write, NotebookEdit, Bash, PowerShell, Agent and Task call in the session — Task 1 — this is the trade-off the user chose (guard-22 :9); Task 1 writes it into enforcement.md so the cost is on record, and runs `node --test tests/guard.test.js` to confirm guard.js itself is green before the key goes on.
- The pair key moving before Task 2 runs (another group editing skills/fankeel-design/SKILL.md or agents/fankeel-implementer.md changes the paragraph text and so `pairKey`) — Task 2 — it runs `--rules` first and uses the key that command prints for the design × implementer pair; no group in the index owns either file.

## Task 1: guard.js refuses when it fails, and nothing else does

**Files:**
- Modify: `.claude-plugin/plugin.json` — `"onFailure": "block"` on the three `hooks/guard.js` hooks under `PreToolUse` (lines 141-145, 163-167, 174-178)
- Modify: `docs/90-agent/reference/enforcement.md` — new `## 守門 hook 當掉時` section after `## 任務交件聯鎖`; `last_verified` to 2026-11-26; `.claude-plugin/plugin.json` added to `source_of_truth`
- Read: `tests/stop-failure.test.js` — the manifest-reading pattern (:77-81)
- Read: `tests/enforcement.test.js` — the `KEY` regex the new table must not match (:16)
- Read: `docs/90-agent/todo/guard-22.md` — completion condition (:10)
- Test: `tests/guard-onfailure.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

   In `tests/guard-onfailure.test.js`, write:

   ```js
   'use strict';

   // guard-22: only hooks/guard.js refuses the tool call when it fails —
   // its three PreToolUse entries in .claude-plugin/plugin.json carry
   // "onFailure": "block", and no other hook sets onFailure at all
   // (user's answer at the 2026-11-26 patrol gate: 只有 guard 擋下).
   // docs/90-agent/reference/enforcement.md, ## 守門 hook 當掉時, says so.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const ROOT = path.join(__dirname, '..');
   const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));

   function entries() {
     const out = [];
     for (const [event, groups] of Object.entries(manifest.hooks)) {
       for (const g of groups) {
         for (const h of g.hooks) out.push({ event, matcher: g.matcher || '', hook: h });
       }
     }
     return out;
   }

   const isGuard = (e) => String(e.hook.command).includes('hooks/guard.js');

   test('every guard.js entry in plugin.json blocks on failure', () => {
     const guard = entries().filter(isGuard);
     assert.deepEqual(guard.map((e) => e.event + ' ' + e.matcher), [
       'PreToolUse Edit|Write|NotebookEdit',
       'PreToolUse Bash|PowerShell',
       'PreToolUse Agent|Task',
     ]);
     for (const e of guard) assert.equal(e.hook.onFailure, 'block', e.matcher + ': guard.js has no "onFailure": "block"');
   });

   test('no other hook sets onFailure', () => {
     const others = entries().filter((e) => !isGuard(e) && Object.hasOwn(e.hook, 'onFailure'));
     assert.deepEqual(others.map((e) => e.event + ' ' + e.hook.command), []);
   });

   test('enforcement.md records the decision', () => {
     const page = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'enforcement.md'), 'utf8');
     const at = page.indexOf('## 守門 hook 當掉時');
     assert.ok(at >= 0, 'enforcement.md has no ## 守門 hook 當掉時 section');
     const section = page.slice(at);
     for (const word of ['hooks/guard.js', '"onFailure": "block"', '2.1.295', 'tests/guard-onfailure.test.js']) {
       assert.ok(section.includes(word), 'the section does not name ' + word);
     }
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/guard-onfailure.test.js
   ```

   Expected: the first test fails on `Edit|Write|NotebookEdit: guard.js has no "onFailure": "block"`, the third on `enforcement.md has no ## 守門 hook 當掉時 section`; the second passes.

3. Confirm guard.js itself is green before it can block every call.

   ```
   node --test tests/guard.test.js
   ```

   Expected: all pass. If any fails, stop and report — a failing guard under `block` refuses the whole session's writes.

4. Add the key to the three guard.js hooks.

   In `.claude-plugin/plugin.json`, the `PreToolUse` hook at lines 141-145 (matcher `Edit|Write|NotebookEdit`) becomes:

   ```json
             {
               "type": "command",
               "command": "node \"${CLAUDE_PLUGIN_ROOT}/hooks/guard.js\"",
               "timeout": 5,
               "onFailure": "block",
               "statusMessage": "Checking the fankeel scope guard..."
             }
   ```

   In `.claude-plugin/plugin.json`, the hook at lines 163-167 (matcher `Bash|PowerShell`) becomes:

   ```json
             {
               "type": "command",
               "command": "node \"${CLAUDE_PLUGIN_ROOT}/hooks/guard.js\"",
               "timeout": 5,
               "onFailure": "block",
               "statusMessage": "Checking whether a read-only agent is about to write..."
             }
   ```

   In `.claude-plugin/plugin.json`, the hook at lines 174-178 (matcher `Agent|Task`) becomes:

   ```json
             {
               "type": "command",
               "command": "node \"${CLAUDE_PLUGIN_ROOT}/hooks/guard.js\"",
               "timeout": 5,
               "onFailure": "block",
               "statusMessage": "Checking whether this stage has a stage agent..."
             }
   ```

   Touch no other hook: gate.js, title.js, dispatch-gate.js, relay-cap.js, wake-gate.js, wrap-up.js and budget.js keep the default.

5. Write the decision into enforcement.md.

   In `docs/90-agent/reference/enforcement.md`, change the frontmatter line `last_verified: 2026-11-13` to `last_verified: 2026-11-26`, and append `, .claude-plugin/plugin.json` to the end of the `source_of_truth:` line.

   In `docs/90-agent/reference/enforcement.md`, append after the last row of the `## 任務交件聯鎖` table (the `| verify | ...` row), a blank line, then:

   ```md
   ## 守門 hook 當掉時

   What a hook in `.claude-plugin/plugin.json` does to the tool call when the hook itself fails — cannot start, runs past its `timeout`, or exits with a code it has no meaning for. Decided 2026-11-26 (TODO guard-22, the user's answer: 只有 guard 擋下). `tests/guard-onfailure.test.js` fails when a guard.js entry loses the key or any other hook gains one.

   | hook | onFailure | when it fails | why |
   |---|---|---|---|
   | `hooks/guard.js`, its three `PreToolUse` entries (`Edit\|Write\|NotebookEdit`, `Bash\|PowerShell`, `Agent\|Task`) | `"onFailure": "block"` | the tool call is refused, in Code Mode and outside it | guard.js is what keeps writes in scope, read-only agents from writing and stage agents in their lane; a guard that fails open is no guard. The cost, accepted: a guard.js bug, or a 5-second timeout on a loaded machine, refuses every Edit, Write, NotebookEdit, Bash, PowerShell, Agent and Task call in the session until it is fixed. |
   | every other hook | not set | the default: the call goes on to the permission check; in Code Mode a timeout refuses and any other failure goes on | they record, brief, restate or count; none of them is the only thing standing between a call and a breach, and `hooks/stop.js` keeps its exit 0 on every path. |

   `onFailure: "block"` on a command hook is Claude Code 2.1.295 and later (changelog: "Added `onFailure: "block"` for command and HTTP hooks"); 2.1.329 made Code Mode follow it. `claude plugin validate` on 2.1.332 accepts `"continue"` and `"block"` and refuses any other value. Not checked: what a CLI older than 2.1.295 does with the key — the plugin declares no minimum version (TODO plugin-2).
   ```

6. Run the test and watch it pass, then the neighbours that read the same files.

   ```
   node --test tests/guard-onfailure.test.js tests/enforcement.test.js tests/stop-failure.test.js
   ```

   Expected: all pass.

7. Validate the manifest with the CLI. Clear the child-session marker first (memory: a terminal inheriting `CLAUDE_CODE_CHILD_SESSION` leaves no transcript).

   ```
   env -u CLAUDE_CODE_CHILD_SESSION claude plugin validate .
   ```

   Expected: last line `✔ Validation passed with warnings` (or `passed`); no line naming `onFailure`.

8. Commit.

   ```
   git add .claude-plugin/plugin.json docs/90-agent/reference/enforcement.md tests/guard-onfailure.test.js
   git commit -m "fix: guard.js alone blocks the tool call when it fails (guard-22)"
   ```

## Task 2: record the design / implementer ladder pair as a deliberate repeat

**Files:**
- Modify: `.fankeel/audit.json` — one entry appended to `judged`, through `memory-check.js --judged`
- Read: `scripts/memory-check.js` — `judgeRule` (:229-239) and the `--judged`/`--why` CLI (:411-443), unchanged
- Read: `skills/fankeel-design/SKILL.md` — the ladder at :70-75
- Read: `agents/fankeel-implementer.md` — the ladder at :56-60
- Read: `docs/90-agent/todo/dedup-1.md` — the 2026-11-26 note naming pair 284f688613 (:46)

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the commands; a CLI call plus its check.

1. Run the check that shows the pair open (this is the failing state).

   ```
   node scripts/memory-check.js --rules
   ```

   Expected, among its lines: `20 pairs at or above it, 19 judged earlier:` and `  284f688613 0.67 skills/fankeel-design/SKILL.md:72 × agents/fankeel-implementer.md:58`. If the key printed for the `skills/fankeel-design/SKILL.md × agents/fankeel-implementer.md` pair differs, use that key in step 2; if no such pair is listed, stop and report.

2. Record it as judged, with the reason the user chose (標為刻意保留: different readers).

   ```
   node scripts/memory-check.js --judged 284f688613 --why "deliberate: different readers — skills/fankeel-design/SKILL.md:70-75 is the ladder the design stage climbs before it adds anything to a design; agents/fankeel-implementer.md:56-60 is the same ladder for the implementer, who reads only its own agent file and brief and never the design skill; the user chose 標為刻意保留 at the 2026-11-26 patrol gate (dedup-1)"
   ```

   Expected: `judged: 284f688613`, exit 0.

3. Run the check again and watch it pass.

   ```
   node scripts/memory-check.js --rules
   ```

   Expected: `20 pairs at or above it, 20 judged earlier:` followed by `  none`.

4. Confirm the entry's shape.

   ```
   node -e "const j=require('./.fankeel/audit.json').judged.find((e)=>e.key==='284f688613');console.log(j.a,j.b,j.date,j.why.startsWith('deliberate:'))"
   ```

   Expected: `skills/fankeel-design/SKILL.md:72 agents/fankeel-implementer.md:58 2026-11-26 true` (the date is the day it runs).

5. Commit.

   ```
   git add .fankeel/audit.json
   git commit -m "docs: dedup-1 design/implementer ladder pair judged deliberate"
   ```

## Coverage

| promise | task |
|---|---|
| guard-22 guard｜當掉時放行還是擋下 — grep 不到 onFailure，沒有 hook 設過；使用者選「只有 guard 擋下」：只在 .claude-plugin/plugin.json 的三處 guard.js（:142、:164、:175）設 onFailure: block，並加測試釘住 — do now | Task 1 |
| guard-22 完成條件：決定寫進 docs/90-agent/reference/enforcement.md，plugin.json 照決定設；若設 block，tests 有一條確認 plugin.json 裡 guard 的項目帶 onFailure | Task 1 |
| guard-22 :13 command hook 的 `onFailure` 是哪一版加的……動手前先查 | checked before writing: 2.1.295 (changelog :3250), validated on 2.1.332; Task 1 step 5 records it |
| dedup-1 規則文字去重｜只比整份記憶檔 — scripts/memory-check.js:221 已有 `--rules`；使用者選「標為刻意保留」，用 memory-check.js 的 judgeRule（:229）把 design skill 與 implementer 那一對段落寫進 .fankeel/audit.json 的 judged，理由是兩邊讀者不同，然後關掉條目 — do now | Task 2; the entry's first 完成條件 clause (`--rules --root F:/ymlab/fankeel-dist` lists the Class/Route pair) can only run after land's release refreshes fankeel-dist, so land runs it after the release and closes dedup-1 through `record.js write` only if it passes; otherwise dedup-1 stays open with one dated line |
