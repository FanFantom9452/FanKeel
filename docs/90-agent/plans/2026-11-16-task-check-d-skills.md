---
status: design-intent
last_verified: 2026-11-16
---

# 任務交件聯鎖 — D 組：build、verify 與兩個 agent 的規則 Implementation Plan

**Goal:** 把 A、B、C 組做出的 `task` 層檢查接進主控與子 agent 會讀的文字：build 在第一個 BASE 前取基準、在 lenses.js 那一步跑 `suite.js --task`、紅了退回同一個 implementer 且五輪仍紅不寫 ruling；verify 有宣告時改讀 `task` 層；implementer 交件前先跑；reviewer 判列出的跳過註解理由成不成立。
**Architecture:** 只改四份文字檔與兩個測試檔。build skill 插四段、`## Output` 加兩行與一段說明，位元組上限照量到的數調高；verify、implementer、reviewer 各插一段，verify 仍在既有上限內。新測試 `tests/skill-task-check.test.js` 釘住每一句與每條指令，指令與印出的行一字照索引 `## 共用介面`。
**Tech Stack:** Node >= 22.13（`package.json` `engines`），`node:test`，無新相依。
**Spec:** [2026-11-16-task-check-design.md](2026-11-16-task-check-design.md)
**Planned at:** fea1d00e9

本組的 spec 段落：做法 1 的 skill 部分、做法 6、7、9、10、11 的 skill 部分。用到的別組名字全部出自索引 [2026-11-16-task-check-index.md](2026-11-16-task-check-index.md) 的 `## 共用介面`：`suite.js --task-baseline`、`suite.js --task`（A 組）、`lenses.js` 的 `## Suppressions` 段（B 組）、`ledger.js complete` 的拒絕、brief 尾端的檢查清單（C 組）。

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js`（map at HEAD a42cb16ee）、`CONTRIBUTING.md`（本 repo 沒有 `CLAUDE.md`，`CONTRIBUTING.md:8` 說明約定寫在那裡）、`package.json` 與測試套件取出：

- Node `>=22.13`（`package.json` `engines.node`）；測試是 `node --test`。不新增相依（`CONTRIBUTING.md:41`）。
- 新測試檔要先 `git add` 才會被 `tests/source.test.js` 看見（`CONTRIBUTING.md:24`）。
- skill 保持薄，不把別的 skill 的規則抄進來（`CONTRIBUTING.md:23`）。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）：本組**不改**任何 frontmatter 的 `version:` 或 `last_verified:`。
- 測試檔 4 格縮排、單引號、`'use strict';` 開頭，照 `tests/skill-branch.test.js`。
- 四份要改的文字檔都是 **CRLF** 行尾（HEAD 量得：build 727 個 `\r`／728 行、verify 341／342、implementer 99／100、reviewer 316／317）。插入的行也要是 CRLF；測試以 `\r?\n` 切段。
- skill 大小上限（`tests/skill-size.test.js:17-35`，一個 skill 一個數，「量到的數往上取百」、註解寫明是哪個任務調的）：`fankeel-build` 44600（HEAD 44094 位元組），`fankeel-verify` 19500（HEAD 18809）。本組 build 加 2673 位元組（CRLF 計）→ 46767，上限調成 46800；verify 加 261 → 19070，不調。
- 釘住既有文字的測試（改動不可打破，本組只插入、不改既有句子）：
  - `tests/skills.test.js:1388-1396`：verify `## Always run: build, test and lint` 段要含 `whether or not anyone claimed`、`package.json`、`Makefile`、`none declared`。
  - `tests/skills.test.js:1399-1402`：build 的 `` `subagent_type: fankeel:fankeel-implementer` — with `effort: "<the field>"` on the call `` 與 reviewer 那句。
  - `tests/agents.test.js:336-345`：reviewer `## Never a finding` 段要含 `predates this diff`、`linter`、`style`、`eslint-disable`、`noqa`；`:347-357`：`## The project's REVIEW.md` 在 `## Never a finding` 之前。
  - `tests/skills-cli.test.js`：skill 裡出現的 `<plugin>/scripts/<x>.js --flag` 要被該 script 接受（`--task-baseline`、`--task`、`--plan`、`--n` 由 A 組加進 `scripts/suite.js`）。
- `skills/` 或 `agents/` 有改動時，close 前跑完整 fast suite（`skills/fankeel-build/SKILL.md:551`）。

## Risks

- `tests/skills-cli.test.js` 會核對 build skill 引的 `suite.js --task-baseline`、`--task`、`--n` 被 `scripts/suite.js` 接受 — Task 1 — Step 1 先 `grep` `scripts/suite.js` 有 `--task-baseline` 與 `--n`；沒有就是 A 組還沒 land，停下等，不改寫指令。
- C 組的 brief 尾端句子與 `complete` 的拒絕行若措辭和索引不同，本組引的字串就對不上 — Task 1、Task 2 — Step 1 一併 `grep` `scripts/ledger.js` 有 `Before you return, run each check below from its directory` 與 `task check: `；沒有就停下回報，不自行改寫。
- 46800 是以 HEAD 的 44094 加本計畫段落（2673 位元組，CRLF）算出，只剩 33 位元組餘裕 — Task 1 — 若別組先動了 build skill 或 Edit 把行尾寫成 LF，Step 5 量到的數會不同；以量到的數往上取百，不刪別人的段落騰位置。
- `Edit` 可能把插入的行寫成 LF — Task 1、Task 2 — 每個 implementation step 之後跑 Step 的行尾檢查指令；印出 `LF` 就跑同一處給的轉換指令。
- 沒有計畫檔的小任務，`suite.js --task` 要 `--plan` 與 `--n`，`## 共用介面` 沒有不帶計畫的形狀 — Task 1 — 本組不發明指令：skill 寫成「close 時從每條的 `dir` 跑一次 `run` 並列出」，由主控直接跑，不經 script。

## Task 1: build skill 的基準、每任務檢查、五輪例外與 Output

**Files:**
- Modify: `skills/fankeel-build/SKILL.md` — 第 1 步前插基準段；第 5 步 sensitive 段後插檢查段；第 6 步插兩段；`## Output` 加兩行與一段
- Modify: `tests/skill-size.test.js` — `CAPS['fankeel-build']` 44600 → 46800，Step 6
- Read: `tests/skills.test.js` — `:1399-1402` 釘住的 effort 句子
- Read: `tests/skills-cli.test.js` — skill 裡的旗標要被 script 接受
- Read: `scripts/suite.js` — 確認 `--task-baseline`、`--task`、`--n` 已在（A 組）
- Read: `scripts/ledger.js` — 確認 `task check: ` 拒絕行已在（C 組）
- Test: `tests/skill-task-check.test.js`

**Interfaces:**
- Consumes: `suite.js --task-baseline` — `node <plugin>/scripts/suite.js --task-baseline --plan <f> [--root <dir>] [--tree <dir>]`，最後一行 `task-check baseline: <n> entries at <sha 前 8 碼>`；沒宣告 `task` 層只印 `task-check: no task tier`（A 組）
- Consumes: `suite.js --task` — `node <plugin>/scripts/suite.js --task <base>..<sha> --plan <f> --n <n>`；印 `list <file>:<line> <rule> — <reason>`、`block …`、`起點就紅：<dir>: <run>、<baseLines> 行`，最後一行 `task-check: pass` 或 `task-check: red`，紅時再印 `tail`（結尾 `修根本原因，不要關掉檢查`）；也可能只印 `task-check: no task tier` 或 `task-check: nothing to run`（A 組）
- Consumes: `lenses.js` 的 `## Suppressions` 段 — `block <file>:<line> <kind> <rule 或 -> — <reason 或 ->`、`list <file>:<line> <rule> — <reason>`，`named` 為 `[]`（B 組）
- Consumes: `ledger.js complete` 的拒絕 — 第一行 `fankeel ledger — task check: <no run at <sha 前 8 碼> | red at <sha 前 8 碼>>`（C 組）
- Produces: none

**Dispatch:** implementer, sonnet — 段落全文在計畫裡，工作是插入、保持 CRLF、量位元組、跑測試。

1. 先確認 A、C 已 land（Risks 第一、二條），記下 build skill 的位元組數（HEAD 是 44094）：

```bash
cd F:/ymlab/fankeel && grep -c -e "--task-baseline" -e "'--n'" scripts/suite.js; grep -c -e "Before you return, run each check below from its directory" -e "task check: " scripts/ledger.js; wc -c skills/fankeel-build/SKILL.md
```

兩個計數都要大於 0。

2. Write the failing test.

In `tests/skill-task-check.test.js`, the whole file:

```js
'use strict';

// docs/90-agent/plans/2026-11-16-task-check-design.md 做法 1, 6, 7, 10 (the skill half): build takes the task
// tier's baseline before the first BASE, runs suite.js --task beside lenses.js before any reviewer, sends a red
// check back to the same implementer inside the five rounds, never rules a red check through, and a plan-less
// task is checked once at the close. The commands and printed lines are the index's ## 共用介面 shapes.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const flat = (s) => s.replace(/\s+/g, ' ');
const build = () => flat(read('skills/fankeel-build/SKILL.md'));

test('build: the task tier baseline runs once per plan, before the first BASE', () => {
    const t = build();
    assert.match(t, /\*\*The task tier's baseline comes before the first BASE\.\*\*/);
    assert.match(t, /`node <plugin>\/scripts\/suite\.js --task-baseline --plan <plan bucket>\/<file>\.md`/);
    assert.match(t, /`task-check baseline: <n> entries at <sha>`/);
    assert.match(t, /`task-check: no task tier` means the project declares none/);
    assert.ok(t.indexOf('--task-baseline') < t.indexOf('1. Record `git rev-parse HEAD` as BASE'), 'the baseline comes before step 1');
});

test('build: suite.js --task runs beside lenses.js, and its last line decides before any reviewer', () => {
    const t = build();
    assert.match(t, /\*\*The task check runs in the same step, before any reviewer\.\*\*/);
    assert.match(t, /`node <plugin>\/scripts\/suite\.js --task <BASE>\.\.<sha> --plan <file> --n <n>`/);
    assert.match(t, /`task-check: pass` sends the reviewers, the brief carrying each `list <file>:<line> <rule> — <reason>` line it printed/);
    assert.match(t, /each `起點就紅：` line goes on the gate/);
    assert.match(t, /`task-check: nothing to run` and `task-check: no task tier` send the reviewers as `pass` does./);
    assert.match(t, /`task-check: red` sends no reviewer/);
    assert.match(t, /each `grew <dir>: <run> — exit <code>, M lines (base N)` line written above it as 「任務前 N 行、現在 M 行」/);
    assert.match(t, /which ends `修根本原因，不要關掉檢查`, goes back to the same implementer as a round of step 6/);
    assert.match(t, /`<BASE>\.\.<the new sha>`, the range `complete` names/);
    assert.match(t, /so a `block` line counts from it alone/);
    const lenses = t.indexOf('run `node <plugin>/scripts/lenses.js <BASE>..<sha>`');
    const check = t.indexOf('suite.js --task <BASE>..<sha>');
    const page = t.indexOf('**A task that changes a page gets a second reviewer**');
    assert.ok(lenses > 0 && lenses < check && check < page, 'the check sits after lenses.js and before the page reviewer');
});

test('build: no task tier changes nothing for suppressions; a plan-less task is checked once at the close', () => {
    const t = build();
    assert.match(t, /No task tier: lenses\.js's `## Suppressions` lines go into the brief and nothing goes back for them\./);
    assert.match(t, /With no plan nothing is checked per row; at the close, run each `task` entry from its `dir` once and list it\./);
});

test('build step 6: a red check is one of the five rounds, and five red rounds are not a ruling', () => {
    const six = /\n6\. Fix rounds are bounded at \*\*five\*\*\.([\s\S]*?)\n7\. /.exec(read('skills/fankeel-build/SKILL.md'));
    assert.ok(six, 'step 6 is not where this test looks for it');
    const t = flat(six[1]);
    assert.match(t, /A red task check is a round of its own: its tail is the finding list, with no `## Verify` reviewer before it — a check is not a judgement\./);
    assert.match(t, /\*\*A red task check is not a ruling\.\*\*/);
    assert.match(t, /no ruling clears it and `complete` refuses it anyway \(`fankeel ledger — task check: red at <sha>`\)/);
    assert.match(t, /Leave the task open, go on with what `ledger\.js ready` still lists — the tasks that do not depend on it —/);
    assert.match(t, /put its tail under the gate's `done: <n> of <m>` line: the user decides\./);
    assert.ok(t.indexOf('mark the task complete with them named') < t.indexOf('A red task check is not a ruling'), 'the exception follows the ruling rule it excepts');
});

test('build ## Output: a task-check: line, a listed: line, and an open task\'s tail under done:', () => {
    const out = read('skills/fankeel-build/SKILL.md').split(/\r?\n## Output\r?\n/)[1];
    assert.ok(out, 'no ## Output section');
    assert.match(out, /^task-check: pass, or Task <n> red after five rounds, or none declared\r?$/m);
    assert.match(out, /^listed: <file>:<line> <rule> — <reason> and 起點就紅：<dir>: <run>、<n> 行 lines, or none\r?$/m);
    const t = flat(out);
    assert.match(t, /A task the task check left open is not in `<n>`; its tail, as `suite\.js --task` last printed it, follows the `done:` line\./);
    assert.match(t, /with no plan it carries the close's run, `<dir>: <run> — exit <code>` each\./);
});
```

3. Run it and watch it fail:

```bash
cd F:/ymlab/fankeel && git add tests/skill-task-check.test.js && node --test tests/skill-task-check.test.js
```

預期：五個 test 全紅（build skill 還沒有任何新段落）。

4. Write the minimal implementation. 六處插入，都以字串定位、不用行號；每段前後各留一個空行。

In `skills/fankeel-build/SKILL.md`, after the paragraph that ends `then asks this stage's gate.` and before the line that starts `1. Record \`git rev-parse HEAD\` as BASE`, insert:

```md
**The task tier's baseline comes before the first BASE.** Once per plan file,
before its first task's BASE, run
`node <plugin>/scripts/suite.js --task-baseline --plan <plan bucket>/<file>.md`:
it runs every entry of `.fankeel/suite.json`'s `task` tier once and records
each one's exit and line count (`task-check baseline: <n> entries at <sha>`).
`task-check: no task tier` means the project declares none, and nothing
below about the task check applies.
```

In `skills/fankeel-build/SKILL.md`, in step 5, after the paragraph that starts `Where the project's profile says \`sensitive.review\` is \`true\`` and ends `over the same range.`, and before `**A task that changes a page gets a second reviewer**`, insert (three-space indent, as the step's other paragraphs):

```md
   **The task check runs in the same step, before any reviewer.** Beside
   lenses.js, run
   `node <plugin>/scripts/suite.js --task <BASE>..<sha> --plan <file> --n <n>`.
   Its last line decides. `task-check: pass` sends the reviewers, the brief
   carrying each `list <file>:<line> <rule> — <reason>` line it printed; each
   `起點就紅：` line goes on the gate. `task-check: nothing to run` and
   `task-check: no task tier` send the reviewers as `pass` does.
   `task-check: red` sends no reviewer: the tail it printed, which ends
   `修根本原因，不要關掉檢查`, goes back to the same implementer as a round
   of step 6, each `grew <dir>: <run> — exit <code>, M lines (base N)` line
   written above it as 「任務前 N 行、現在 M 行」, and the check runs again over
   `<BASE>..<the new sha>`, the range `complete` names. It reads the task's
   Files and lenses.js does not, so a `block` line counts from it alone.
   No task tier: lenses.js's `## Suppressions` lines go into the brief and
   nothing goes back for them. With no plan nothing is checked per row; at
   the close, run each `task` entry from its `dir` once and list it.
```

In `skills/fankeel-build/SKILL.md`, in step 6, after the two lines `6. Fix rounds are bounded at **five**. A finding you overrule is a ruling, not a` / `   silence.` and before `   Before a third round`, insert:

```md
   A red task check is a round of its own: its tail is the finding list,
   with no `## Verify` reviewer before it — a check is not a judgement.
```

In `skills/fankeel-build/SKILL.md`, in step 6, after the paragraph that ends `mark the task complete` / `   with them named.` and before `   A finding that is a reference-page correction`, insert:

```md
   **A red task check is not a ruling.** When the fifth round ends with
   `task-check: red`, no ruling clears it and `complete` refuses it anyway
   (`fankeel ledger — task check: red at <sha>`). Leave the task open, go on
   with what `ledger.js ready` still lists — the tasks that do not depend on
   it — and put its tail under the gate's `done: <n> of <m>` line: the user
   decides.
```

In `skills/fankeel-build/SKILL.md`, in `## Output`, inside the fence, after the line `docs-check: clean, or <n> fixed and <n> left` and before `deferred: <heading> — <TODO entry, or omit this line>`, insert these two lines (no blank line around them):

```md
task-check: pass, or Task <n> red after five rounds, or none declared
listed: <file>:<line> <rule> — <reason> and 起點就紅：<dir>: <run>、<n> 行 lines, or none
```

In `skills/fankeel-build/SKILL.md`, at the end of the file, after the paragraph that starts `` `done:` is copied from the `done <n> of <m>` line ``, add a blank line and:

```md
A task the task check left open is not in `<n>`; its tail, as `suite.js --task` last printed it, follows the `done:` line. `listed:` copies every `list` and `起點就紅：` line the task checks printed, one per line; with no plan it carries the close's run, `<dir>: <run> — exit <code>` each.
```

Frontmatter（`version:`、`last_verified:`）不動。然後查行尾：

```bash
cd F:/ymlab/fankeel && node -e "const f='skills/fankeel-build/SKILL.md';const t=require('fs').readFileSync(f,'utf8');const bare=(t.match(/(^|[^\r])\n/g)||[]).length;console.log(f,bare?'LF '+bare:'CRLF ok')"
```

印出 `LF <n>` 時轉回 CRLF：

```bash
cd F:/ymlab/fankeel && node -e "const fs=require('fs');const f='skills/fankeel-build/SKILL.md';fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/\r?\n/g,'\r\n'))"
```

5. Run it and watch it pass, with the tests that pin this skill:

```bash
cd F:/ymlab/fankeel && node --test tests/skill-task-check.test.js tests/skills.test.js tests/skills-cli.test.js tests/build-split-plan.test.js tests/inflight-text.test.js && wc -c skills/fankeel-build/SKILL.md
```

`wc -c` 應是 46767（Risks 第三條：不同就以量到的數往上取百）。

6. The cap. In `tests/skill-size.test.js`, the `fankeel-build` line becomes:

```js
    'fankeel-build': 46800, // raised by the ## 共用介面 table in the split-plan paragraph (11-12 todo-batch C), then the TODO title and description format in the new-ask route (11-13 todo-gap), then design.md handed to the render review (11-14 todo-sweep：設計走查), then the task tier baseline, the task check step, the red-check round rules and two ## Output lines (11-16 task-check D)
```

然後跑：

```bash
cd F:/ymlab/fankeel && node --test tests/skill-size.test.js
```

7. Commit:

```bash
cd F:/ymlab/fankeel && git add skills/fankeel-build/SKILL.md tests/skill-size.test.js tests/skill-task-check.test.js && git commit -m "docs: build runs the task check before any reviewer" -m "- baseline before the first BASE; suite.js --task beside lenses.js; red goes back inside the five rounds and is never a ruling; task-check: and listed: in Output — skills/fankeel-build/SKILL.md
- cap: fankeel-build 46800 — tests/skill-size.test.js
- tests pin the paragraphs and commands — tests/skill-task-check.test.js" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: verify 讀 task 層、implementer 交件前先跑、reviewer 判跳過註解的理由

**Files:**
- Modify: `skills/fankeel-verify/SKILL.md` — `## Always run: build, test and lint` 的 `none declared` 句後插一段
- Modify: `agents/fankeel-implementer.md` — `## Before you return` 末尾加一段
- Modify: `agents/fankeel-reviewer.md` — `## Never a finding` 第一段後插一段
- Read: `tests/skills.test.js` — `:1388-1396` 釘住 Always run 段
- Read: `tests/agents.test.js` — `:336-357` 釘住 Never a finding 與 REVIEW.md 段
- Test: `tests/skill-task-check.test.js`

**Interfaces:**
- Consumes: brief 尾端的檢查清單 — `## Rules you cannot infer` 最後一行 `- Before you return, run each check below from its directory and fix what it reports at the cause — never switch the check off: ` 後接 `` `<dir>`: `<run>` `` 以 `; ` 串起（C 組）
- Consumes: `lenses.js` 的 `## Suppressions` 段 — `list <file>:<line> <rule> — <reason>`（B 組）；`suite.js --task` 印同格式的 `list …` 行（A 組）
- Consumes: Task 1 的 `tests/skill-task-check.test.js`（本 task 在檔尾追加 test，不改 Task 1 的）
- Produces: none

**Dispatch:** implementer, sonnet — 三段全文在計畫裡，工作是插入、保持 CRLF、跑測試。

1. Write the failing test. In `tests/skill-task-check.test.js`, append at the end of the file:

```js

// 做法 9 and 11, and the agent halves of 做法 2 and 5: verify reads a declared task tier as its build and lint
// rows; the implementer runs the brief's checks before it returns; the reviewer judges a listed suppression.
test('verify: a declared task tier is the build and lint rows; none declared keeps the names', () => {
    const body = read('skills/fankeel-verify/SKILL.md').split(/\r?\n## Always run: build, test and lint\r?\n/)[1].split(/\r?\n## /)[0];
    const t = flat(body);
    assert.match(t, /Where `\.fankeel\/suite\.json` declares a `task` tier, that tier is the build and lint rows instead of the names above/);
    assert.match(t, /run each entry's `run` from its `dir` and paste each output as its own row\./);
    assert.match(t, /A project that declares no `task` tier keeps the names above\./);
    assert.ok(t.indexOf('none declared') < t.indexOf('declares a `task` tier'), 'it follows the none-declared sentence');
});

test('implementer: the brief\'s checks run before the return, fixed at the cause', () => {
    const before = read('agents/fankeel-implementer.md').split(/\r?\n## Before you return\r?\n/)[1].split(/\r?\n## /)[0];
    const t = flat(before);
    assert.match(t, /ends with `Before you return, run each check below from its directory`, run each one there/);
    assert.match(t, /fix what it reports at the cause — never a disable comment, a check's config or a narrower command\./);
    assert.match(t, /a red one comes back to you as a fix round\./);
    assert.match(t, /Stop every server and background shell you started/, 'the server rule stays');
});

test('reviewer: a listed suppression\'s reason is judged, an exception inside Never a finding', () => {
    const never = read('agents/fankeel-reviewer.md').split(/\r?\n## Never a finding\r?\n/)[1].split(/\r?\n## /)[0];
    const t = flat(never);
    assert.match(t, /One exception to the silenced line: a suppression the brief lists, as `list <file>:<line> <rule> — <reason>`, is yours to judge\./);
    assert.match(t, /it is a finding at that `<file>:<line>`\./);
    assert.ok(t.indexOf('already silences') < t.indexOf('One exception to the silenced line'), 'the exception follows the silenced-line exclusion');
});
```

2. Run it and watch it fail:

```bash
cd F:/ymlab/fankeel && node --test tests/skill-task-check.test.js
```

預期：Task 1 的五個綠，新的三個紅。

3. Write the minimal implementation, each inserted with a blank line on each side.

In `skills/fankeel-verify/SKILL.md`, in `## Always run: build, test and lint`, after the paragraph that ends ``three says so in one line: `none declared`.`` and before `The test row is`, insert:

```md
Where `.fankeel/suite.json` declares a `task` tier, that tier is the build
and lint rows instead of the names above: run each entry's `run` from its
`dir` and paste each output as its own row. A project that declares no
`task` tier keeps the names above.
```

In `agents/fankeel-implementer.md`, in `## Before you return`, after the paragraph that ends `land's full suite went red on that port.` and before `## Return`, insert:

```md
Where your prefix's `## Rules you cannot infer` ends with
`Before you return, run each check below from its directory`, run each one
there and fix what it reports at the cause — never a disable comment, a
check's config or a narrower command. Build runs the same checks over your
range before any reviewer, and a red one comes back to you as a fix round.
```

In `agents/fankeel-reviewer.md`, in `## Never a finding`, after the paragraph that ends ``the Security lens ends with its three lines and `security: 0 findings.` `` and before `Three more are dismissed before they are written.`, insert:

```md
One exception to the silenced line: a suppression the brief lists, as
`list <file>:<line> <rule> — <reason>`, is yours to judge. Where its reason
does not hold — the code could meet the rule, or the reason names no
cause — it is a finding at that `<file>:<line>`.
```

Frontmatter 都不動。然後查行尾：

```bash
cd F:/ymlab/fankeel && node -e "for(const f of process.argv.slice(1)){const t=require('fs').readFileSync(f,'utf8');const bare=(t.match(/(^|[^\r])\n/g)||[]).length;console.log(f,bare?'LF '+bare:'CRLF ok')}" skills/fankeel-verify/SKILL.md agents/fankeel-implementer.md agents/fankeel-reviewer.md
```

任一印 `LF <n>` 時轉回 CRLF：

```bash
cd F:/ymlab/fankeel && node -e "const fs=require('fs');for(const f of process.argv.slice(1))fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/\r?\n/g,'\r\n'))" skills/fankeel-verify/SKILL.md agents/fankeel-implementer.md agents/fankeel-reviewer.md
```

4. Run it and watch it pass, with the tests that pin these three files:

```bash
cd F:/ymlab/fankeel && node --test tests/skill-task-check.test.js tests/skills.test.js tests/agents.test.js tests/skill-size.test.js tests/reviewer-lens.test.js tests/reviewer-filter.test.js tests/agentfile.test.js tests/kind-lens.test.js && wc -c skills/fankeel-verify/SKILL.md
```

`wc -c` 應是 19070，在 19500 之內，上限不調。

5. Commit:

```bash
cd F:/ymlab/fankeel && git add skills/fankeel-verify/SKILL.md agents/fankeel-implementer.md agents/fankeel-reviewer.md tests/skill-task-check.test.js && git commit -m "docs: verify, implementer and reviewer read the task tier" -m "- verify: a declared task tier is the build and lint rows — skills/fankeel-verify/SKILL.md
- implementer: run the brief's checks before returning — agents/fankeel-implementer.md
- reviewer: judge a listed suppression's reason — agents/fankeel-reviewer.md
- tests — tests/skill-task-check.test.js" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| **基準**：build 開始時、第一個任務記 BASE 之前（`skills/fankeel-build/SKILL.md:199`），把 `task` 層每一條跑一次，記下結束碼與輸出行數。 | Task 1（skill 部分；跑法本身是 A 組） |
| **implementer 的 brief** 尾端列出 `task` 層的指令，要它交件前自己先跑（`scripts/ledger.js` 寫 brief 尾端的地方）。 | Task 2（agent 部分；brief 那行是 C 組） |
| **每任務檢查**：parent 提交任務後、跑 `lenses.js <BASE>..<sha>` 的同一步（`SKILL.md:418`）、派 reviewer 之前，跑 `suite.js` 的新跑法，帶 `<BASE>..<sha>`： | Task 1（skill 部分；跑法是 A 組） |
| **判定**：基準綠、任務後紅 → 擋；基準紅行數沒變多 → 過，gate 上列一行「起點就紅：<條目>、N 行」 | Task 1（`起點就紅：` 上 gate、`listed:` 行、`grew` 退回寫成「任務前 N 行、現在 M 行」；判定本身是 A 組） |
| **跳過檢查註解**（只看這次 diff 新增的行，`lib/lenses.js` 同一步）：列出（不擋）的進 build gate 與 reviewer 的 brief | Task 1（gate 與 brief）、Task 2（reviewer 判理由）；分級本身是 B 組 |
| **紅或有擋級註解**：不派 reviewer。紅的那幾條的輸出尾段，加上固定一句「修根本原因，不要關掉檢查」（影片 08:56），退回同一個 implementer，算進既有的五輪（`SKILL.md:486`）。 | Task 1 |
| **五輪仍紅**：不寫 ruling 放行（`SKILL.md:500-502` 的規則不適用）。任務留成未完成，build 繼續做不依賴它的任務，build gate 的 `done: <n> of <m>` 附上紅的輸出尾段，由使用者決定。 | Task 1 |
| **`ledger.js complete`**：專案宣告了非空的 `task` 層時，沒有 `--range` 直接拒絕。 | struck — C 組；Task 1 只引它的拒絕行 |
| **verify** 的「Always run」：專案有宣告 `task` 層時改讀這一層；沒宣告的專案沿用名稱慣例。 | Task 2 |
| **沒有計畫檔的小任務**：第一版不擋，build 結束時跑一次並列出。 | Task 1 |
| **沒宣告 `task` 層的專案**：行為完全不變。 | Task 1（`task-check: no task tier` 段、`no task tier`／`nothing to run` 照 `pass` 派 reviewer、no-tier 的 Suppressions 句）、Task 2（verify 沿用名稱） |
| `skills/fankeel-build/SKILL.md` — 基準、新的一步、五輪的例外、`## Output` 多兩行 | Task 1 |
| `skills/fankeel-verify/SKILL.md` — 有宣告時讀 `task` 層 | Task 2 |
| `agents/fankeel-implementer.md`、`agents/fankeel-reviewer.md` — 交件前先跑；「不報」加例外：跳過註解的理由成不成立要判 | Task 2 |
| `lib/suite.js`、`scripts/suite.js` — `TIERS` 加 `task`；基準跑法與 `<BASE>..<sha>` 跑法 | struck — A 組 |
| `lib/lenses.js`、`scripts/lenses.js` — 新增行的跳過註解分級（擋／列） | struck — B 組 |
| `lib/ledger.js`、`scripts/ledger.js` — `complete` 新增拒絕；brief 尾端列出指令 | struck — A、C 組 |
| `docs/01-guide/development.md`、`docs/90-agent/reference/enforcement.md`、`docs/03-decisions/` 新一頁、`docs/90-agent/todo/verify-10.md` | struck — E 組 |
| Trovara `.fankeel/suite.json`（新檔） — 第一份清單 | struck — F 組 |
| 會失敗的成功條件 1–6 | struck — A、B、C 組 |
| 會失敗的成功條件 7 (a)：一個讓 `tsc -b` 出錯的任務，在 build 標不了完成，reviewer 沒被派。 | struck — F 組實地驗收；本組 Task 1 寫的「`task-check: red` sends no reviewer」是它驗的文字 |
