---
status: design-intent
last_verified: 2026-11-16
---

# 任務交件聯鎖 — E 文件與決定紀錄 Implementation Plan

**Goal:** Write down the `task` tier for the people and agents who read the docs: how a project declares it, what each step prints and refuses, which link holds it, why it was decided this way, and what verify-10 turns into.
**Architecture:** Docs only, three tasks with no shared file. Task 1 adds a section to the user guide and rows to the enforcement reference. Task 2 writes the decision page and its two index entries in `docs/README.md`. Task 3 moves the TODO entry verify-10 from watch to ready and points it at this task. Every command and printed line quoted here comes from the index's `## 共用介面` table, which groups A and C produce.
**Tech Stack:** Markdown; the repository's own checks `scripts/docs-check.js`, `scripts/todo-check.js` and `tests/enforcement.test.js` (node --test).
**Spec:** [2026-11-16-task-check-design.md](2026-11-16-task-check-design.md)
**Planned at:** fea1d00e9

Index: [2026-11-16-task-check-index.md](2026-11-16-task-check-index.md), row E. Build order: after C has completed and the branch-management task (task-20261115T170642) has landed, in parallel with D.

## Global Constraints

- There is no `CLAUDE.md` or `AGENTS.md`; `CONTRIBUTING.md` holds the conventions (`CONTRIBUTING.md:8-11`).
- Filing: `docs/03-decisions` is the decision bucket, `docs/01-guide` reference for humans, `docs/90-agent/reference` agent-facing reference. "A new or renamed page gets its index row in the same change" (`CONTRIBUTING.md:25`) — so the decision page and its `docs/README.md` entries land in one commit (Task 2).
- TODO entries are files under `docs/90-agent/todo/`; "There is no `TODO.md` here; `todo-check` refuses one beside the folder" (`CONTRIBUTING.md:27`). This group does not create or edit `TODO.md`.
- An entry's `title` is at most 28 columns, a CJK character counting two, `對象｜狀態` with exactly one full-width ｜ (`docs/90-agent/reference/todo.md:29`). `description` holds 現在：, 缺什麼：, 不補會怎樣： once each, in that order, about 80 to 150 CJK characters (`todo.md:30`). A `ready` entry's body has a line beginning 「完成條件：」 (`todo.md:51`). An open body is at least 200 characters (`CONTRIBUTING.md:27`). An entry whose `if:` event arrives moves to `ready` and "drops its `group`, `timing` and `stamp`" (`todo.md:86-88`). `link` must not land on a plan, decision, report or archive (`todo.md:136-137`).
- `tests/enforcement.test.js` reads only table rows whose first cell matches `/^[a-z]+\.(\d+|when\.\S+)$/` (`:16`, `:38`); such a row has exactly 5 cells and every backticked path in its enforcer columns must exist on disk (`:57-68`). A row keyed for a rule `lib/stages.js` does not have fails (`:52-55`). New rows in this group therefore go in a separate table whose first cells are not of that form.
- `docs/01-guide/development.md` carries strings other tests assert — `all <n> hooks` and `The other <n> are not load-bearing` (`tests/contract.test.js:336-340`), `seventeen skills` (`tests/version-prose.test.js:24`), `### <timing>\` heading` (`tests/skills.test.js:178`), and the land-order passage (`tests/worktree-land-order.test.js:35`). Task 1 inserts a section and edits none of those passages.
- Decision pages: frontmatter `status: decision` and `last_verified`, then `# <title>（MM-DD）`, a `一句話：` paragraph, a `來由：` paragraph, `## 決定`, `## 為什麼`, `## 放棄了什麼` (`docs/03-decisions/2026-11-16-snapshot-tag.md:1-29`, `docs/03-decisions/2026-11-02-ci-tiers.md:1-33`). Decision pages and `docs/README.md` entries are in 繁體中文; `development.md` and `enforcement.md` are in English.
- `docs/README.md` names a decision page twice: a row in the decision table (`docs/README.md:345` is the newest, `| <標題>（MM-DD）定了什麼：…；放棄了什麼 | [decisions/<file>](03-decisions/<file>) — *decision* |`) and a bullet in the list (`docs/README.md:811`, `- [<標題>（MM-DD）：…](03-decisions/<file>)`).
- Commands and printed lines quoted in these docs are copied from the index's `## 共用介面` table, character for character. No other output is quoted.
- Commit subjects start `docs: ` (recent history: `a42cb16ee docs: land and fankeel skills ask by the distance`). No version bump inside this group: the release bump happens on main after the task lands.

## Risks

- The printed lines group A or C actually shipped differ from the `## 共用介面` table — Task 1 and Task 2 — first open `tests/suite-task-cli.test.js` and `tests/ledger-task-check.test.js` and confirm `task-check: pass`, `task-check: red`, `task-check: no task tier`, `task-check: nothing to run`, the per-entry `<verdict> <dir>: <run> — … (base <baseLines>)` line, the `baseline …` line and the `fankeel ledger — task check:` line appear there as the table writes them; where they differ, quote the test's string and say so in the return.
- `docs/README.md` has moved since `fea1d00e9` (the branch-management task's group B owns it and lands first) — Task 2 — find the anchor rows by their text (the snapshot-tag row in the table, the pane-tab-menu bullet in the list), not by line number; if the snapshot-tag row is absent, insert after the pane-tab-menu table row instead.
- verify-10's `if:` event did not happen word for word (the three Trovara misses were caught at verify, not after land) — Task 3 — the body says so instead of claiming the trigger fired.
- verify-10 is not linked to this session by `task.js start --todo`, so `record.js write` will not print its `todo.js done` line at land — Task 3 — out of this group's files; the return names it for the land stage.

## Task 1: User guide section and enforcement rows

**Files:**
- Modify: `docs/01-guide/development.md` — a new `## The task tier` section before `## One suite at a time`
- Modify: `docs/90-agent/reference/enforcement.md` — the `build.1` row's last cell, a new `## 任務交件聯鎖` table at the end, `source_of_truth` gains `lib/lenses.js`
- Read: `docs/90-agent/plans/2026-11-16-task-check-index.md` — the `## 共用介面` table, the only source of quoted commands and lines
- Read: `docs/90-agent/plans/2026-11-16-task-check-design.md` — 做法 1-11 and the Trovara list
- Read: `lib/suite.js` — `TASK_TIMEOUT_MS` and its `FANKEEL_TASK_TIMEOUT_MS` override, as group A wrote them
- Read: `lib/lenses.js` — the comment forms and settings files `suppressionsFor` blocks, as group B wrote them
- Read: `tests/enforcement.test.js` — the row parser this page must keep passing
- Read: `tests/suite-task-cli.test.js` — confirms the printed lines group A shipped
- Read: `tests/ledger-task-check.test.js` — confirms the refusal lines group C shipped
- Read: `scripts/ledger.js` — named in the `build.1` row; its refusal is what the row describes
- Read: `scripts/review-check.js` — named in the `build.1` row, unchanged
- Read: `.fankeel/render.json` — named in the `build.1` row, unchanged
- Read: `.fankeel/suite.json` — the file whose `task` key the guide documents

**Interfaces:**
- Consumes: from group A — `TASK_TIMEOUT_MS` (180000, overridden by `FANKEEL_TASK_TIMEOUT_MS`), `declared(tree).task`, `taskCheckPath`, `readTaskCheck`, `suite.js --task-baseline`, `suite.js --task`; from group B — `suppressionsFor`, `lenses.js` 的 `## Suppressions` 段; from group C — `ledger.js complete` 的拒絕, brief 尾端的檢查清單. All as the index's `## 共用介面` table shapes them.
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus three checks.

1. Check the values the text states against the code groups A and B shipped. Run:

```
grep -n -e "TASK_TIMEOUT_MS" -e "FANKEEL_TASK_TIMEOUT_MS" lib/suite.js
grep -n -e "eslint-disable" -e "ts-nocheck" -e "ts-ignore" -e "ruff: noqa" -e "flake8: noqa" -e "mypy: ignore-errors" -e "type: ignore" -e "noqa" lib/lenses.js
grep -n -e "eslint" -e "tsconfig" -e "ruff.toml" -e "pyproject.toml" -e "mypy.ini" -e "setup.cfg" -e "suite.json" lib/lenses.js
grep -n -e "nothing to run" -e "(base " -e "起點就紅" tests/suite-task-cli.test.js
```

Expected: `lib/suite.js` exports `TASK_TIMEOUT_MS` as `180000` and reads `FANKEEL_TASK_TIMEOUT_MS`; every comment form and settings file the step-2 text names is matched in `lib/lenses.js`; the test file asserts `task-check: nothing to run` and the `(base <baseLines>)` suffix. Then open `tests/suite-task-cli.test.js` and `tests/ledger-task-check.test.js` and confirm each other quoted line below appears there as written. Where the code or a test differs from the text — another time limit, another variable name, a comment form missing or added — write what the code or test has into the text below and report the difference.

2. Write the user-guide section. In `docs/01-guide/development.md`, immediately before the line `## One suite at a time`, insert this block followed by one blank line:

````md
## The `task` tier — the project's own checks, after every build task

A project whose lint, type check or other static check should hold at every
build task, not only at verify, lists it in `.fankeel/suite.json` under a third
key, `task`, beside `daily` and `nightly`. An entry is the same `{ dir, run }`
as a `daily` one, checked the same way, and has no other key in this first
version. Trovara's first list:

```json
{
  "task": [
    { "dir": "frontend", "run": "npm run lint" },
    { "dir": "frontend", "run": "npm run typecheck" },
    { "dir": "frontend", "run": "npm run check:tokens" },
    { "dir": "backend", "run": "uv run --extra dev ruff check src" },
    { "dir": "backend", "run": "uv run --extra dev mypy src" }
  ]
}
```

Measured there on 2026-11-16: lint exit 0 (9 s), typecheck 0 (12 s),
check:tokens 1 (1 s), ruff 1 (80 errors, 1 s), mypy 1 (505 errors, 27 s). The
last three start red, so for them the rule is "no more than before" rather than
"green". Trovara's backend also needs `UV_PROJECT_ENVIRONMENT=.venv-uv` in the
shell that runs `run`; how that is written on Windows is settled in that
project's own file, not here.

Put no tests in this tier. It runs after every task, takes no machine-wide
lock, and gives each entry 180 seconds — `TASK_TIMEOUT_MS` in `lib/suite.js`,
replaced by `FANKEEL_TASK_TIMEOUT_MS` when that is a positive integer of
milliseconds. An entry past it is stopped and recorded as `timeout`: listed,
never blocking.

**The baseline.** Build runs, once before the first task records its BASE:

```
node <plugin>/scripts/suite.js --task-baseline --plan <f>
```

Every entry runs to the end. Each prints
`baseline <dir>: <run> — exit <code 或 timeout>, <lines> lines, <ms> ms`, and
the last line is `task-check baseline: <n> entries at <sha 前 8 碼>`. `lines`
counts the non-blank lines of stdout and stderr together. The result is kept in
`.fankeel/build/<plan file name>/task-check.json`, beside the plan's
`progress.md`.

**After every task.** Once the task is committed, in the step that runs
`lenses.js` and before any reviewer goes out, build runs:

```
node <plugin>/scripts/suite.js --task <base>..<sha> --plan <f> --n <n>
```

Only the entries whose `dir` is `.`, or holds a file `git diff --name-only`
lists for the range, run; every one of them runs, red or not. When none of them
does and the diff adds no blocking comment, the run prints
`task-check: nothing to run` and still records a passing run (`ok: true`)
under the range's last sha, so the task can be completed. Each entry that runs
prints `<verdict> <dir>: <run> — exit <code 或 timeout>, <lines> lines`,
followed by ` (base <baseLines>)` when it has a baseline; one that does not
run prints only `skipped <dir>: <run>`. The verdicts:

| verdict | when | blocks |
|---|---|---|
| `green` | exit 0 | no |
| `red` | non-zero, and the baseline was green or there is none | yes |
| `held` | the baseline was red and the line count did not grow | no — printed as `起點就紅：<dir>: <run>、<baseLines> 行` |
| `grew` | the baseline was red and the line count grew | yes — its line gives the count before the task, `(base <baseLines>)`, and now, `<lines> lines`, and that line goes back to the implementer |
| `fewer` | the baseline was red and the line count fell | no — the new count becomes the baseline |
| `timeout` | past the time limit | no |
| `skipped` | no file under `dir` changed | no |

The same step reads the comments the range's diff adds that switch a check
off. These block: a whole-file or whole-block switch (`eslint-disable` without
`-next-line` or `-line`, `@ts-nocheck`, `# ruff: noqa`, `# flake8: noqa`,
`# mypy: ignore-errors`); one that names no rule (`@ts-ignore`, a bare
`# noqa`, a bare `# type: ignore`, an `eslint-disable-next-line` with no rule);
one that names a rule with no reason on the same line; and a change to a check's
own settings — an eslint, tsconfig, ruff or mypy file, or `.fankeel/suite.json`
— that the plan's `Files` for this task does not name. A single-line comment
naming its rule and giving its reason is listed, not blocked, as
`list <file>:<line> <rule> — <reason>`; the build gate and the reviewer's brief
both get the list. `node <plugin>/scripts/lenses.js <range>` prints the same
lines under `## Suppressions`.

The run ends in `task-check: pass` (exit 0) or `task-check: red` (exit 1), the
red one followed by the last 40 lines of each `red` or `grew` entry and the line
`修根本原因，不要關掉檢查`. A red run sends no reviewer: the output goes back to
the same implementer and counts toward the five rounds. Still red after five,
the task stays open; no ruling passes it, and the build gate shows the red
output for you to decide.

**What holds it.** With a non-empty `task` tier, `ledger.js complete` refuses a
call with no `--range`:

```
fankeel ledger — this project declares a task tier in .fankeel/suite.json, and --range <base>..<head> is what the task check is recorded under.
```

and one whose range's last sha has no passing run, starting
`fankeel ledger — task check: red at <sha 前 8 碼>` (or `no run at …`), one
line per `red` or `grew` entry and per blocking comment, and ending in the
command to run:
`Run: node <plugin>/scripts/suite.js --task <range> --plan <f> --n <n>`.
The implementer's brief ends with the same list of checks, to run before it
returns.

Verify's "Always run" reads this tier when one is declared. A small task with no
plan file is not held in this first version: build runs the tier once at its
end and lists the result. With no `task` key, or an empty one, both
`suite.js` forms print only `task-check: no task tier` and exit 0, and nothing
in this section applies.

````

3. Update the `build.1` row. In `docs/90-agent/reference/enforcement.md`, replace the whole line that begins `| build.1 | From a plan: node {{LEDGER}} |` with:

```md
| build.1 | From a plan: node {{LEDGER}} | `scripts/ledger.js` | `scripts/review-check.js` | complete refuses a call with no note, a `--range` that would not read back, and — where `.fankeel/render.json` names, or `kindOf` detects as UI (any .css/.html/.tsx, or a .js with DOM evidence), the files a range touched — a page range without a render review whose first line is `disposition: ship`. Where `.fankeel/suite.json` declares a non-empty `task` tier, it also refuses a call with no `--range`, and one whose range's last sha has no passing run in `task-check.json` (see 任務交件聯鎖 below). Outside render.json and a task tier, a completion with no range is accepted, and that a reviewer ran first is not checked; review-check prints the mechanical half of the review when the reviewer runs it. |
```

4. Add the interlock table. In `docs/90-agent/reference/enforcement.md`, after the last line of the file (the `| `queued.sh` |` row of `### Handover, preanswer and away`), append one blank line and then:

```md
## 任務交件聯鎖

The `task` tier of `.fankeel/suite.json` ([development.md](../../01-guide/development.md), `## The task tier`; why: [2026-11-16 task check](../../03-decisions/2026-11-16-task-check.md)). It is not a `lib/stages.js` rule, so its rows are not keyed: each step of the interlock, what holds it, and what that leaves open.

| step | held by | what it covers, and what it does not |
|---|---|---|
| baseline | none — prose only (`skills/fankeel-build/SKILL.md`) | `scripts/suite.js` `--task-baseline` writes `baseline` into `task-check.json`; nothing checks that build ran it. An entry with no baseline counts as red when it is red. |
| brief | none — prose only (`scripts/ledger.js`) | The brief lists the tier's commands when the tier is non-empty; that the implementer ran them is not checked. |
| per-task check | none — prose only (`skills/fankeel-build/SKILL.md`) | `scripts/suite.js` `--task` runs the entries the range touched, records a run under the range's last sha, and exits 1 on `red`, `grew` or a blocking comment. `timeout` and `held` are listed and pass. |
| comments that switch a check off | `lib/lenses.js` | `suppressionsFor` reads only lines the diff adds and blocks whole-file, no-rule, no-reason and unnamed settings changes; a named, reasoned single line is listed. A test's `.skip` is not read. |
| completion | `scripts/ledger.js` | `complete` refuses no `--range`, and a range whose last sha has no run with `ok: true`. It holds only plan tasks, only where the tier is non-empty; a task with no plan file is not held in the first version. |
| five red rounds | `scripts/ledger.js` | No ruling passes a red task: the completion refusal above still stands, so the task stays open. That build moves on to tasks not depending on it is prose only. |
| verify | none — prose only (`skills/fankeel-verify/SKILL.md`) | Verify's "Always run" reads the tier when declared; with no tier it keeps the name convention. |
```

5. Add the source. In `docs/90-agent/reference/enforcement.md`, on line 4, the frontmatter line beginning `source_of_truth:`, append `, lib/lenses.js` at its end.

6. Run the checks and watch them pass:

```
node --test tests/enforcement.test.js
node scripts/docs-check.js
```

Expected: enforcement tests all pass; docs-check reports no dead reference in either file. The link to `docs/03-decisions/2026-11-16-task-check.md` resolves only once Task 2 has written it; if docs-check names that one link and Task 2 is not yet complete, it is expected — say so in the return rather than removing the link.

7. Commit:

```
git add docs/01-guide/development.md docs/90-agent/reference/enforcement.md
git commit -m "docs: the task tier in the development guide and the enforcement table"
```

## Task 2: Decision page and its index entries

**Files:**
- Modify: `docs/03-decisions/2026-11-16-task-check.md` — new decision page
- Modify: `docs/README.md` — one row in the decision table, one bullet in the decision list
- Read: `docs/03-decisions/2026-11-16-snapshot-tag.md` — the shape to follow; its README row is the anchor
- Read: `docs/03-decisions/2026-11-15-pane-tab-menu.md` — its README row and bullet are the fallback anchors
- Read: `docs/90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md` — §5 (`:176-251`) and §4 (`:154-174`), the why
- Read: `docs/90-agent/plans/2026-11-16-task-check-design.md` — 做法 and the 不在第一版 sentence (`:68`)
- Read: `docs/90-agent/plans/2026-11-16-task-check-index.md` — the `## 共用介面` table

**Interfaces:**
- Consumes: from group A — `suite.js --task-baseline`, `suite.js --task`, `taskCheckPath`; from group B — `suppressionsFor`; from group C — `ledger.js complete` 的拒絕. As the index's `## 共用介面` table shapes them.
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus one check.

1. Write the page. Create `docs/03-decisions/2026-11-16-task-check.md` with:

```md
---
status: decision
last_verified: 2026-11-16
---

# 任務交件聯鎖：每個 build 任務跑專案的 `task` 層檢查（11-16）

一句話：專案在 `.fankeel/suite.json` 的 `daily`、`nightly` 旁邊宣告第三層 `task`，build 開頭記一次基準，每個任務提交後、派 reviewer 之前跑 `suite.js --task <BASE>..<sha>`；紅、起點就紅卻變多、或新增了擋級的跳過檢查註解，就不派 reviewer、退回同一個 implementer，`ledger.js complete` 也拒絕標完成。沒宣告這一層的專案行為不變。

來由：fankeel 的 verify 有「Always run: build, test and lint」，build 的每個任務卻沒有一步跑專案自己的檢查，reviewer 又被告知不報 linter 會抓的。Trovara 因此三次到 verify 才發現檢查沒過，退回 build 重做（tsc 17 個錯、react-refresh 規則、ruff 新增違規）。判決見 [All Code Is Slop 重判](../90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md) §5，設計見 [task-check design](../90-agent/plans/2026-11-16-task-check-design.md)。

## 決定

- `task` 層的條目與 daily 同形，只有 `{dir, run}`，第一版不加新鍵；`task` 層不放測試。
- 基準：build 開始、第一個任務記 BASE 之前，`suite.js --task-baseline --plan <f>` 把每一條跑一次，記下結束碼與輸出行數，寫在計畫的 ledger 旁邊（`task-check.json`）。
- 每任務檢查：只跑 `dir` 為 `.` 或 `dir` 底下有檔被 range 改到的條目；沒有一條適用、也沒有擋級註解時印 `task-check: nothing to run`，照樣記一筆通過（`ok: true`）的紀錄；每一條都跑完，不停在第一個紅；不拿 suite 的全機鎖；單項 180 秒，逾時記成 `timeout`，只列不擋。
- 判定：基準綠、任務後紅就擋；基準紅、行數沒變多就過，gate 上列「起點就紅」；行數變多就擋，退回時寫明任務前 N 行、現在 M 行；行數變少就過，新數字成為下一個任務的基準；build 中途才加、沒有基準的條目，紅了就算紅。
- 跳過檢查的註解（只看這次 diff 新增的行）分兩級。擋：整檔或整段關掉、沒指名規則、指名了卻沒寫理由、改到檢查設定檔而計畫沒在這個任務的 `Files` 點名。列出不擋：單行、指名規則、帶理由的，build gate 與 reviewer 的 brief 都拿到這份清單。
- 紅或有擋級註解：輸出尾段加一句「修根本原因，不要關掉檢查」退回同一個 implementer，算進既有的五輪；五輪仍紅不寫 ruling 放行，任務留成未完成，由使用者決定。
- `ledger.js complete`：專案宣告了非空的 `task` 層時，沒有 `--range` 就拒絕；range 尾端的 sha 沒有通過的紀錄也拒絕，並印出紅的條目與該跑的指令。
- verify 的「Always run」在專案有宣告時改讀這一層；沒有計畫檔的小任務第一版不擋，build 結束時跑一次並列出。

## 為什麼

- Lauren Tan〈All Code Is Slop〉：能寫成確定性檢查的規則，就不要多寫一行文字規則；順序是先擋新增，再清舊的。「起點就紅、不准變多」就是先擋新增：Trovara 後端 ruff 80 個錯、mypy 505 個錯，要求一次清零會讓每個任務都過不了。
- 擋在交件那一刻，而不是 verify：verify 才發現時，退回的是整個 build；每任務跑，退回的只是剛做的那一個任務，而且是同一個 implementer 手上還有上下文的時候。
- 跳過註解要分級：一律擋行不通，Trovara 自己有上百個帶代碼的 `# noqa` 與單行 `eslint-disable`；只列擋不住，檢查一旦會擋人，加一行跳過註解就是最省事的過關法。「指名了要寫理由」比 Trovara 後端現在的習慣嚴，但只多打幾個字，也是 fankeel「註解寫為什麼」的慣例。
- 宣告放在 `.fankeel/suite.json` 而不是 profile 的一個鍵：一個值裝不下多目錄、多指令，與 11-02 [測試分兩層](2026-11-02-ci-tiers.md) 同一個理由。
- 五輪仍紅不給 ruling 放行：放行正是讓檢查形同虛設的那條路；留成未完成、讓使用者在 gate 上看紅的輸出，代價是那個任務等人。

## 放棄了什麼

- init 自動草擬 `task` 層清單：第一版由專案自己寫。
- 寫入當下就擋（判決的 B）：第一版只在任務交件時擋。
- retro 出口改道（判決的 C）。
- verify-10 原本的形狀：profile 加一個 `verify.lint` 鍵、只在 verify 跑。改成每個 build 任務跑，verify 改讀同一層。
- 一律擋所有跳過檢查的註解，以及只列不擋。
- 測試的 `.skip`：不處理。
- `task` 層跑測試：每任務都跑、又不拿鎖，測試放進來會和 suite 搶 CPU。
```

2. Add the table row. In `docs/README.md`, find the table row that links `docs/03-decisions/2026-11-16-snapshot-tag.md` and insert this line directly below it (if that row is absent, directly below the table row that links `docs/03-decisions/2026-11-15-pane-tab-menu.md`):

```md
| 任務交件聯鎖（11-16）定了什麼：suite.json 加 task 層，build 開頭記基準、每任務提交後跑 suite.js --task，紅、起點就紅卻變多或擋級跳過註解就不派 reviewer，ledger.js complete 沒通過就拒絕；verify 改讀這一層；放棄了什麼 | [decisions/2026-11-16-task-check.md](03-decisions/2026-11-16-task-check.md) — *decision* |
```

3. Add the list bullet. In `docs/README.md`, find the bullet line beginning `- [Pane 改成 tab 選單（11-15）` and insert this line directly below it:

```md
- [任務交件聯鎖（11-16）：suite.json 的 task 層每任務跑，起點就紅不准變多，跳過註解分擋與列，complete 沒通過就拒絕](03-decisions/2026-11-16-task-check.md)
```

4. Run the check and watch it pass:

```
node scripts/docs-check.js
```

Expected: no dead reference in `docs/03-decisions/2026-11-16-task-check.md` or `docs/README.md`, and the page is not reported as unindexed.

5. Commit, page and index together:

```
git add docs/03-decisions/2026-11-16-task-check.md docs/README.md
git commit -m "docs: decision page for the per-task check and its index rows"
```

## Task 3: verify-10 from watch into this task

**Files:**
- Modify: `docs/90-agent/todo/verify-10.md` — state `watch` to `ready`, drop `group`, `timing`, `stamp`; new title, description, link and body
- Read: `docs/90-agent/reference/todo.md` — the entry contract (`:26-36`, `:44-51`, `:86-88`)
- Read: `docs/90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md` — `:259`, the trigger as the judgement read it

**Interfaces:**
- Consumes: from group A — `suite.js --task`; from group C — `ledger.js complete` 的拒絕. As the index's `## 共用介面` table shapes them.
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus one check.

1. Rewrite the entry. Replace the whole content of `docs/90-agent/todo/verify-10.md` with:

```md
---
label: verify
title: 專案 lint｜併入任務交件聯鎖
description: 現在：build 的每個任務不跑專案自己的檢查，Trovara 三次到 verify 才發現 tsc、eslint、ruff 沒過，退回 build 重做。 缺什麼：.fankeel/suite.json 的 task 層，每任務提交後跑、起點就紅的不准變多，沒通過時 ledger.js complete 拒絕標完成。 不補會怎樣：專案禁用的寫法與型別錯誤要等 verify 或 reviewer 的模型判斷才擋，每次退回整段 build。
state: ready
link: lib/suite.js
---

來源：docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:204,267。研討會 SpaceX SI「逆信任金字塔」第一層：用確定性的硬規則（例：禁用某寫法、目錄強制分離）先擋，模型後判。判官原判「交給各專案自己的 linter」，但這是「交給外部工具」型的判定；依使用者 2026-11-09 定的長期方向（fankeel 長成整套工具），2026-11-13 使用者要求記成待辦。

2026-11-16 由 watch 轉 ready，併入 task-20261115T200411（參照 Lauren Tan〈All Code Is Slop〉的任務）。原本的觸發條件「漏過 reviewer、到 land 後才被發現而重做」沒有一字不差地發生：Trovara 的三次（task-20261110T005523 tsc 17 個錯、task-20261108T182406 react-refresh 規則、task-20261101T081750 ruff 新增違規）都在 verify 被抓到，退回 build 重做，不是 land 之後。判決 docs/90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md 認為這已是同一種代價，設計定稿時一併轉入。

形狀也改了：不是 profile 的 verify.lint 一個鍵、只在 verify 跑，而是 .fankeel/suite.json 的 task 層（條目 {dir, run}，可多目錄多指令），build 開頭記基準，每個任務提交後、派 reviewer 之前跑 suite.js --task；紅、起點就紅卻變多、或新增擋級的跳過檢查註解，就不派 reviewer、退回 implementer，ledger.js complete 拒絕標完成。verify 的 Always run 在有宣告時改讀這一層。

完成條件：暫存 repo 宣告一條會非零結束的 task 檢查時，ledger.js complete 對改到檔的 range 非零結束並印出該條與該跑的指令（設計成功條件 1）；沒宣告 task 層的專案，tests/suite-tiers.test.js 與 tests/ledger-render.test.js 一字不改仍綠（成功條件 6）；Trovara 一個讓 tsc -b 出錯的任務在 build 標不了完成、reviewer 沒被派（成功條件 7(a)）。
```

2. Run the check and watch it pass:

```
node scripts/todo-check.js
```

Expected: exit 0; verify-10 is counted under ready and is not reported as `no gap`, `no bar title`, `long title`, `thin body` or `no reason`, and its `link` resolves.

3. Commit:

```
git add docs/90-agent/todo/verify-10.md
git commit -m "docs: verify-10 moves from watch into the task check"
```

## Coverage

| promise | task |
|---|---|
| `docs/01-guide/development.md`、`docs/90-agent/reference/enforcement.md`、`docs/03-decisions/` 新一頁、`docs/90-agent/todo/verify-10.md` — 使用者文件 | Task 1 |
| 同一列 — 強制表 | Task 1 |
| 同一列 — 決定紀錄（`docs/03-decisions/2026-11-16-task-check.md`，與 `docs/README.md` 的索引列同一個改動） | Task 2 |
| 同一列 — verify-10 由 watch 轉入這個任務 | Task 3 |
| 不在第一版：init 自動草擬清單、寫入當下就擋（B）、retro 出口改道（C）。 | Task 2 (`## 放棄了什麼`) |
| 做法 3 的「文件寫明 `task` 層不放測試」 | Task 1 (`Put no tests in this tier`), Task 2 (`## 決定`) |
| 做法 3 的「沒有一條適用時記一筆『沒有要跑的』」（`task-check: nothing to run`、`ok: true`） | Task 1 (`task-check: nothing to run`), Task 2 (`## 決定`) |
| 做法 4 的「退回時寫明『任務前 N 行、現在 M 行』」 | Task 1 (`grew` row), Task 2 (`## 決定`) |
