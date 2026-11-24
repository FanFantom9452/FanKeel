---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）C skill-text Implementation Plan

**Goal:** the survey skill asks for scale and for a touched module's exports, and the audit skill says `residue.js` also deletes, each inside a byte cap raised for it.
**Architecture:** two text edits, one per skill, each with a new test file of its own that greps the skill text, and each raising its own row in the `CAPS` ratchet of `tests/skill-size.test.js`. Raise, not trim: survey grows 548 B against 106 B of headroom and every paragraph of it is held by another test (`tests/survey-*.test.js`, `tests/skills.test.js`), so cutting 442 B is a slimming decision of its own; audit grows 150 B against 40 B and the ratchet comment (`tests/skill-size.test.js:15`) names raising as how growth is decided.
**Tech Stack:** Node >=22.13 (`package.json` `engines`), `node:test`, `node:assert/strict`; no dependencies.
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

## Global Constraints

- `package.json` has no `dependencies` and no `devDependencies`; add none. Tests are `node --test` files under `tests/`, `'use strict';` first, four-space indent, `require('node:test')` and `require('node:assert/strict')` (as `tests/survey-user-map.test.js:1-7`).
- `tests/skill-size.test.js:17-35`: one byte cap per skill, `s.bytes <= CAPS[name]`; a cap is raised in the same change that grows the skill, with the reason appended to that row's comment. Measured at bb829ffeb: `skills/fankeel-survey/SKILL.md` 26494 B (cap 26600, `:20`), `skills/fankeel-audit/SKILL.md` 21960 B (cap 22000, `:22`). Both files are LF, no CR.
- `docs/90-agent/todo/*.md` change only through `node F:/ymlab/fankeel/scripts/todo.js`; never hand-edit them (index, paragraph 3).
- A skill links a guide page relative to itself, as `skills/fankeel-land/SKILL.md:485` does: `([scanners.md](../../docs/01-guide/scanners.md))`.
- `scripts/survey.js:784` reads a modules line as `^- modules: (\S+) — `; anything after the verdict is free text, so an `— exports: …` tail does not change `--check-report`.
- Existing assertions that must stay true: `tests/survey-user-map.test.js:27` (`^users: <path, or "none — <why>">$`), `tests/survey-module-miss-skills.test.js:15` (`- modules: \S+ — not touched — `).

## Risks

- B1 has not landed `## Scale` in `docs/02-architecture/users.md` when Task 1 runs — Task 1 — the skill only names the table's header from `## 共用介面` (`| screen | rows now | rows in a year | first-screen payload |`) and its test reads the skill, not users.md; check the header string matches the index row before writing.
- The cap arithmetic drifts if another group edits either skill first — Tasks 1 and 2 — run `wc -c` on the skill after the edit; the new cap is that number rounded up to the next 100, and it must not be below 27100 / 22200 if the size came out larger.
- The design names `tests/survey-user-map.test.js` and `tests/survey-module-miss-skills.test.js` for §3's acceptance, but the index gives this group `tests/survey-scale-exports.test.js` instead — Task 1 — the assertions the design asks for go in the new file; the two older files are not touched.

## Task 1: survey asks for scale and for exports

**Files:**
- Modify: `skills/fankeel-survey/SKILL.md` — a `## Scale` bullet in step 4c, a `scale:` line in `## Output`, an exports sentence in step 6b
- Modify: `tests/skill-size.test.js` — `fankeel-survey` cap 26600 → 27100
- Read: `docs/90-agent/plans/2026-11-24-todo-patrol-5-index.md` — the `## Scale` header in `## 共用介面`
- Read: `scripts/survey.js` — `MODULE` at :784, to confirm the exports tail is free text
- Test: `tests/survey-scale-exports.test.js`

**Interfaces:**
- Consumes: users.md 的 `## Scale` from B1 — header screen / rows now / rows in a year / first-screen payload, one row per screen
- Produces: none

**Dispatch:** implementer, haiku — a mechanical text insertion with every line given.

1. Write the failing test. In `tests/survey-scale-exports.test.js`, write:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §3 (survey-9): the
   // survey skill writes a ## Scale table and a scale: report line for a screen
   // task, and a touched modules: line lists that module's exports.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const SURVEY = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-survey', 'SKILL.md'), 'utf8');
   const between = (from, to) => {
       const a = SURVEY.indexOf(from);
       const b = SURVEY.indexOf(to);
       assert.ok(a > 0 && b > a, 'no section between ' + from.trim() + ' and ' + to.trim());
       return SURVEY.slice(a, b);
   };

   test('step 4c writes the ## Scale table and counts machines', () => {
       const step = between('\n### 4c. The user map', '\n### 5. Classify');
       assert.match(step, /`## Scale`/);
       assert.ok(step.includes('| screen | rows now | rows in a year | first-screen payload |'), 'no Scale header');
       assert.match(step, /machines, projects and sessions/);
       assert.match(step, /`scale:` line/);
   });

   test('the survey report carries a scale: line after users:', () => {
       const out = SURVEY.slice(SURVEY.indexOf('\n## Output'));
       assert.match(out, /^scale: <the screen's ## Scale row, or "none — no screen">$/m);
       assert.ok(out.indexOf('\nusers: ') < out.indexOf('\nscale: '), 'scale: comes before users:');
   });

   test('a touched modules: line lists the module exports', () => {
       const step = between('\n### 6b.', '\n## The ratchet').replace(/\s+/g, ' ');
       assert.match(step, /- modules: lib\/mobile\.js — touched — exports: read, merge/);
       assert.match(step, /hid `merge\(\)` on 2026-11-21/);
   });
   ```

2. Run it and watch it fail (all three tests, `no Scale header` / no `scale:` line / no exports match):

   ```
   node --test tests/survey-scale-exports.test.js
   ```

3. Write the `## Scale` bullet. In `skills/fankeel-survey/SKILL.md`, step 4c, insert this line directly after the `## Screens` bullet (the line starting ``- `## Screens`: one line per screen``, :270) and before the `nature:` line:

   ```md
   - `## Scale`: `| screen | rows now | rows in a year | first-screen payload |`, one row per screen, plus how many machines, projects and sessions one page shows at once; `unknown` where the code cannot say. A task that draws or changes a screen copies that screen's row onto the report's `scale:` line.
   ```

4. Write the report line. In `skills/fankeel-survey/SKILL.md`, `## Output` fence, insert this line directly after `users: <path, or "none — <why>">` (:471):

   ```md
   scale: <the screen's ## Scale row, or "none — no screen">
   ```

5. Write the exports sentence. In `skills/fankeel-survey/SKILL.md`, step 6b, insert this paragraph after the paragraph ending ``These lines do not count toward the 120 words.`` (:358) and before the example fence, with one blank line on each side:

   ```md
   A `touched` line adds the module's exports after one more `—`, as in `- modules: lib/mobile.js — touched — exports: read, merge`: a file header alone hid `merge()` on 2026-11-21.
   ```

6. Measure and raise the cap. Run `wc -c skills/fankeel-survey/SKILL.md`; expected 27042 (26494 + 302 + 60 + 186). In `tests/skill-size.test.js`, replace line 20 with (cap = the measured size rounded up to the next 100; 27100 for 27042):

   ```js
       'fankeel-survey': 27100,// raised by the ## Screens kind: bullet in the user map (11-09 screen-jobs), then the do-now title line paragraph (11-10 todo-patrol-3), then the nature: bullet (11-10 design-rules-by-nature), then the why.js line in the history lens (11-10 why-and-followup), then the ## Scale bullet, the scale: report line and the touched exports sentence (11-24 todo-patrol-5 C)
   ```

7. Run it and watch it pass, with the tests that hold the neighbouring text:

   ```
   node --test tests/survey-scale-exports.test.js tests/skill-size.test.js tests/survey-user-map.test.js tests/survey-module-miss-skills.test.js
   ```

8. Commit, then close the TODO with the commit's sha:

   ```
   git add skills/fankeel-survey/SKILL.md tests/skill-size.test.js tests/survey-scale-exports.test.js
   git commit -m "survey: scale line and touched exports (survey-9)"
   node F:/ymlab/fankeel/scripts/todo.js done survey-9 --sha <sha>
   ```

## Task 2: audit names residue.js --sweep and --dry-run

**Files:**
- Modify: `skills/fankeel-audit/SKILL.md` — one sentence in `### The one that is not about documents`
- Modify: `tests/skill-size.test.js` — `fankeel-audit` cap 22000 → 22200
- Read: `docs/01-guide/scanners.md` — the link target; :9 and :34 say what `--sweep` and `--dry-run` do
- Test: `tests/audit-residue-sweep.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, haiku — a mechanical text insertion with every line given.

1. Write the failing test. In `tests/audit-residue-sweep.test.js`, write:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §6 (audit-14): the
   // audit skill's residue section says residue.js also deletes, and links the
   // guide page that documents both flags.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const ROOT = path.join(__dirname, '..');
   const AUDIT = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-audit', 'SKILL.md'), 'utf8');

   test('the residue section names --sweep, --dry-run and scanners.md', () => {
       const at = AUDIT.indexOf('\n### The one that is not about documents');
       const next = AUDIT.indexOf('\n### An environment nothing can rebuild or run');
       assert.ok(at > 0 && next > at, 'residue section not found');
       const sec = AUDIT.slice(at, next);
       assert.match(sec, /`--sweep` deletes/);
       assert.match(sec, /`--dry-run` only lists/);
       assert.match(sec, /land runs it/);
       assert.match(sec, /\]\(\.\.\/\.\.\/docs\/01-guide\/scanners\.md\)/);
       assert.ok(fs.existsSync(path.join(ROOT, 'docs', '01-guide', 'scanners.md')), 'link target missing');
   });
   ```

2. Run it and watch it fail on `/`--sweep` deletes/`:

   ```
   node --test tests/audit-residue-sweep.test.js
   ```

3. Write the sentence. In `skills/fankeel-audit/SKILL.md`, insert this paragraph after the paragraph ending ``somebody could check by hand.`` (:92) and before the `| | | fails the run |` table, with one blank line on each side:

   ```md
   `--dry-run` only lists; `--sweep` deletes the spent worktrees and their branches, and land runs it ([scanners.md](../../docs/01-guide/scanners.md)).
   ```

4. Measure and raise the cap. Run `wc -c skills/fankeel-audit/SKILL.md`; expected 22110 (21960 + 150). In `tests/skill-size.test.js`, replace line 22 with (cap = the measured size rounded up to the next 100; 22200 for 22110):

   ```js
       'fankeel-audit': 22200, // 2026-11-10: + `## Moving one bucket` (docs-move.js --bucket); 11-12: + the stale flow regions row (todo-batch I flows); 11-14: + the --reject step and the rejected brief line (todo-sweep B); 11-24: + the --sweep/--dry-run sentence in the residue section (todo-patrol-5 C)
   ```

5. Run it and watch it pass, then the TODO check the entry's 完成條件 names:

   ```
   node --test tests/audit-residue-sweep.test.js tests/skill-size.test.js tests/survey-module-miss-skills.test.js
   node F:/ymlab/fankeel/scripts/todo-check.js
   ```

6. Commit, then close the TODO with the commit's sha:

   ```
   git add skills/fankeel-audit/SKILL.md tests/skill-size.test.js tests/audit-residue-sweep.test.js
   git commit -m "audit: residue section names --sweep and --dry-run (audit-14)"
   node F:/ymlab/fankeel/scripts/todo.js done audit-14 --sha <sha>
   ```

## Coverage

| promise | task |
|---|---|
| `skills/fankeel-survey/SKILL.md` 對畫面任務加一行規模，數字取自 users.md 的 `## Scale`。 | Task 1 |
| 同一個檔要求列出被動模組的 export。 | Task 1 |
| 這個 skill 目前 26494 bytes，上限 26600，所以 `tests/skill-size.test.js:20` 的上限放寬到能容下這兩項，或在同一個檔裡等量刪字；plan 決定用哪一種，並在任務裡寫明。 | Task 1 — raised to 27100; why raise and not trim is in the header's Architecture line |
| 驗收：`tests/survey-user-map.test.js` 斷言有規模那一行；`tests/survey-module-miss-skills.test.js` 斷言有 export 那一項。 | Task 1 — both assertions in `tests/survey-scale-exports.test.js`, the test file the index's owns cell gives this group |
| `skills/fankeel-audit/SKILL.md:90` 的 residue 段補上：`--dry-run` 只列出，`--sweep` 刪掉用完的樹與分支（land 會跑），並連到 `../../docs/01-guide/scanners.md`。 | Task 2 |
| 這段約 150 B，但只剩 40 B，所以要放寬 `tests/skill-size.test.js:22` 的上限，或在同一個檔裡等量刪字。 | Task 2 — raised to 22200 |
| 驗收：新測試斷言這一段有 `/--sweep/`、`/--dry-run/` 和 `/scanners\.md/`。 | Task 2 |
