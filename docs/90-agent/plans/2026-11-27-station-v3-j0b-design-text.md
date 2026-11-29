---
status: design-intent
---

# Station v3 group J0b — design text tests read through the helper, part 2 Implementation Plan

**Goal:** eight test files that read step-3 sentences from `skills/fankeel-design/SKILL.md` read them through `designSkillText(root)` instead, so they stay green whether step 3 sits in `SKILL.md` or in `skills/fankeel-design/mockup.md`.
**Architecture:** each file swaps its `readFileSync` of the design `SKILL.md` for `designSkillText(ROOT)` from `tests/design-skill-text.js` (group J0a). The helper returns `SKILL.md` alone today, so every test is unchanged on the current tree. On a probe copy with group J's move applied, the helper splices `mockup.md`'s body back in before `### 4. The success criterion`, which restores the old order. Each task proves both: red on the probe copy before its edit, green on the probe copy and on the real tree after it.
**Tech Stack:** Node ≥22.13, CommonJS, `node:test`; no dependencies.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** cb1e47a67

## Global Constraints

- `package.json:8`: `"node": ">=22.13"`. `package.json` declares no dependencies.
- `package.json:11`: the suite is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`. An implementer runs only its own test command. The parent runs `suite.js --fast` before it commits the group.
- Tests are `'use strict';` CommonJS with 4-space indentation. A test helper that is not a test lives in `tests/` without the `.test.js` suffix (as `tests/tmp.js`, `tests/task-render-gate-shared.js` do), so the suite glob skips it.
- Interface consumed from group J0a (index `## 共用介面` row and the J notes file, docs/90-agent/plans/2026-11-27-station-v3-j-staged-notes.md:34): `designSkillText(root: string) → string`, exported from `tests/design-skill-text.js`. It returns the raw text, not flattened. When `skills/fankeel-design/mockup.md` exists, it returns `SKILL.md` with mockup.md's body (frontmatter, title and scope line removed) spliced in just before `### 4. The success criterion`. Otherwise it returns `SKILL.md` alone.
- Only the design `SKILL.md` read changes. Reads of `agents/fankeel-mockup.md`, `agents/fankeel-render-reviewer.md`, `skills/fankeel-design/design-guide.md`, `skills/fankeel-build/SKILL.md` and every other file stay as they are.
- The probe copy goes under `.fankeel/build/task-20261127T011637/scratch/`, never the system temp. Each probe uses a fresh directory, named with `date +%s`, so no step deletes anything.

## Risks

- J0a has not landed, so `tests/design-skill-text.js` is missing. That hits every task. Step 1 of each task runs `node -e "require('./tests/design-skill-text.js').designSkillText('.')"`. If that throws, stop and report `blocked: J0a not landed`.
- `skills/fankeel-design/SKILL.md` changed since cb1e47a67, so group J's move script (docs/90-agent/plans/2026-11-27-station-v3-j-staged.md Task 1 step 4, copied here) throws `SKILL.md moved since cb1e47a67`. That hits the probe in every task. If it throws, the task still makes its edit and runs the real-tree check. It reports `probe: skipped — SKILL.md moved` rather than inventing a different cut.
- The order check in `tests/design-user-map.test.js:15-22` needs `**Flow before screens.**` after `### 3. The mockup` and before `**The mockup is built from the project`. The helper splices the body after step 3's heading and pointer, and before `### 4.`, so the order holds. This hits Task 1, and its probe run proves it.
- `tests/situation.test.js:166` cuts step 3 as `split('### 3. The mockup')[1].split('### 4.')[0]` and counts exactly 2 `subagent_type: fankeel:fankeel-mockup` in it. The pointer J adds names no agent, so the count stays 2. This hits Task 3, and its probe run proves it.

## Task 1: design-use-block, design-user-map, design-widths

**Files:**
- Modify: `tests/design-use-block.test.js` — the three `read(SKILL)` calls and `has(SKILL, …)` read the design skill through the helper
- Modify: `tests/design-user-map.test.js` — `DESIGN` comes from the helper
- Modify: `tests/design-widths.test.js` — the first test's `design` comes from the helper
- Read: `tests/design-skill-text.js` — `designSkillText(root)`, group J0a
- Read: `docs/90-agent/plans/2026-11-27-station-v3-j-staged.md` — Task 1 step 4, the move script the probe copies
- Test: `tests/design-use-block.test.js`
- Test: `tests/design-user-map.test.js`
- Test: `tests/design-widths.test.js`

**Interfaces:**
- Consumes: `designSkillText(root: string) → string` from `tests/design-skill-text.js` (group J0a)
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check the helper is there:

   ```sh
   node -e "require('./tests/design-skill-text.js').designSkillText('.')" || echo 'blocked: J0a not landed'
   ```

2. Build a probe copy of HEAD with step 3 moved out, and watch the three files fail there:

   ```sh
   S=.fankeel/build/task-20261127T011637/scratch/j0b-1-$(date +%s) && mkdir -p "$S" && git archive -o "$S.tar" HEAD && tar -xf "$S.tar" -C "$S"
   ROOT="$S" node - <<'EOF'
   const fs = require('node:fs');
   const path = require('node:path');
   const dir = path.join(process.env.ROOT, 'skills', 'fankeel-design');
   const file = path.join(dir, 'SKILL.md');
   const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
   const from = text.indexOf('**Flow before screens.**');
   const to = text.indexOf('### 4. The success criterion');
   const decide = text.indexOf('overturned, like `class`. `design.mockup` asks whether the project has a front\nend at all.\n');
   if (from < 0 || to < from || decide < 0 || decide > from) throw new Error('SKILL.md moved since cb1e47a67: re-read lines 88-231');
   const body = text.slice(from, to).replace(/\n+$/, '\n');
   const head = ['---', 'status: current', 'last_verified: 2026-11-27', 'source_of_truth: probe', '---', '', '# Step 3: the mockup — frontend work only', '', 'Read this when design judges the task to be front-end work.', '', ''].join('\n');
   fs.writeFileSync(path.join(dir, 'mockup.md'), head + body);
   const pointer = 'Where it is, read [mockup.md](mockup.md) before step 2: the `## Use` block and flow\ntable, the mockup and its dispatch, the tune loop and the review before the gate.\nWhere it is not, skip it.\n\n';
   fs.writeFileSync(file, text.slice(0, from) + pointer + text.slice(to));
   EOF
   echo "$S" > .fankeel/build/task-20261127T011637/scratch/j0b-1.dir
   (cd "$S" && node --test tests/design-use-block.test.js tests/design-user-map.test.js tests/design-widths.test.js)
   ```

   Expect 9 failures: 4 in design-use-block, 4 in design-user-map and 1 in design-widths (measured in the J notes file).

3. Write the change in `tests/design-use-block.test.js`. Under `const read = …` (line 9), and replacing lines 11-13, the head becomes:

   ```js
   const { designSkillText } = require('./design-skill-text.js');

   const ROOT = path.join(__dirname, '..');
   const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

   const SKILL = 'skills/fankeel-design/SKILL.md';
   const textOf = (rel) => (rel === SKILL ? designSkillText(ROOT) : read(rel));
   const has = (rel, needle) =>
       assert.ok(textOf(rel).replace(/\s+/g, ' ').includes(needle), `${rel} must contain: ${needle}`);
   ```

   Then, in `tests/design-use-block.test.js`, change the three `read(SKILL)` calls (lines 16, 27 and 37) to `textOf(SKILL)`. The three changed lines read:

   ```js
       assert.match(textOf(SKILL), /`## Use`/));
       const text = textOf(SKILL);
       const text = textOf(SKILL);
   ```

   The reads of the two agent files stay as they are.

4. Write the change in `tests/design-user-map.test.js`. Under the `rulesFor` require (line 9), add the helper, and replace line 12:

   ```js
   const { designSkillText } = require('./design-skill-text.js');

   const ROOT = path.join(__dirname, '..');
   const DESIGN = designSkillText(ROOT);
   const FLAT = DESIGN.replace(/\s+/g, ' ');
   ```

   `fs` is then unused in `tests/design-user-map.test.js`, so remove its require on line 7.

5. Write the change in `tests/design-widths.test.js`. Under `const path = require('node:path');` (line 5), add the require, and replace line 15:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
   ```

   Line 15 of `tests/design-widths.test.js` becomes:

   ```js
       const design = designSkillText(ROOT).replace(/\s+/g, ' ');
   ```

6. Run them in the real tree and on the probe copy, and watch both pass:

   ```sh
   node --test tests/design-use-block.test.js tests/design-user-map.test.js tests/design-widths.test.js
   S=$(cat .fankeel/build/task-20261127T011637/scratch/j0b-1.dir) && cp tests/design-use-block.test.js tests/design-user-map.test.js tests/design-widths.test.js "$S/tests/" && (cd "$S" && node --test tests/design-use-block.test.js tests/design-user-map.test.js tests/design-widths.test.js)
   ```

7. Commit the three files as `test: design-use-block, design-user-map, design-widths read the design skill through designSkillText`.

## Task 2: fanout-text, render-design-review, render-walk

**Files:**
- Modify: `tests/fanout-text.test.js` — the design skill test reads through the helper
- Modify: `tests/render-design-review.test.js` — both design skill reads go through the helper
- Modify: `tests/render-walk.test.js` — the flow-table test reads through the helper
- Read: `tests/design-skill-text.js` — `designSkillText(root)`, group J0a
- Read: `docs/90-agent/plans/2026-11-27-station-v3-j-staged.md` — Task 1 step 4, the move script the probe copies
- Test: `tests/fanout-text.test.js`
- Test: `tests/render-design-review.test.js`
- Test: `tests/render-walk.test.js`

**Interfaces:**
- Consumes: `designSkillText(root: string) → string` from `tests/design-skill-text.js` (group J0a)
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check the helper is there:

   ```sh
   node -e "require('./tests/design-skill-text.js').designSkillText('.')" || echo 'blocked: J0a not landed'
   ```

2. Build a probe copy of HEAD with step 3 moved out, and watch the three files fail there:

   ```sh
   S=.fankeel/build/task-20261127T011637/scratch/j0b-2-$(date +%s) && mkdir -p "$S" && git archive -o "$S.tar" HEAD && tar -xf "$S.tar" -C "$S"
   ROOT="$S" node - <<'EOF'
   const fs = require('node:fs');
   const path = require('node:path');
   const dir = path.join(process.env.ROOT, 'skills', 'fankeel-design');
   const file = path.join(dir, 'SKILL.md');
   const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
   const from = text.indexOf('**Flow before screens.**');
   const to = text.indexOf('### 4. The success criterion');
   const decide = text.indexOf('overturned, like `class`. `design.mockup` asks whether the project has a front\nend at all.\n');
   if (from < 0 || to < from || decide < 0 || decide > from) throw new Error('SKILL.md moved since cb1e47a67: re-read lines 88-231');
   const body = text.slice(from, to).replace(/\n+$/, '\n');
   const head = ['---', 'status: current', 'last_verified: 2026-11-27', 'source_of_truth: probe', '---', '', '# Step 3: the mockup — frontend work only', '', 'Read this when design judges the task to be front-end work.', '', ''].join('\n');
   fs.writeFileSync(path.join(dir, 'mockup.md'), head + body);
   const pointer = 'Where it is, read [mockup.md](mockup.md) before step 2: the `## Use` block and flow\ntable, the mockup and its dispatch, the tune loop and the review before the gate.\nWhere it is not, skip it.\n\n';
   fs.writeFileSync(file, text.slice(0, from) + pointer + text.slice(to));
   EOF
   echo "$S" > .fankeel/build/task-20261127T011637/scratch/j0b-2.dir
   (cd "$S" && node --test tests/fanout-text.test.js tests/render-design-review.test.js && node --test --test-name-pattern="design numbers the flow table" tests/render-walk.test.js)
   ```

   Expect 4 failures: 1 in fanout-text, 2 in render-design-review and 1 in render-walk. The name pattern keeps render-walk's browser and ledger tests out of the probe, because they are not about the skill text.

3. Write the change in `tests/fanout-text.test.js`. Under `const path = require('node:path');` (line 8), add the require, and replace line 38:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
   ```

   Line 38 of `tests/fanout-text.test.js` becomes:

   ```js
       const d = designSkillText(ROOT).replace(/\s+/g, ' ');
   ```

4. Write the change in `tests/render-design-review.test.js`. Under `const read = …` (line 7), add the require and a flat reader:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
   const designFlat = () => designSkillText(path.join(__dirname, '..')).replace(/\s+/g, ' ');
   ```

   Then, in `tests/render-design-review.test.js`, replace both `const skill = read('skills', 'fankeel-design', 'SKILL.md');` lines (10 and 18) with:

   ```js
       const skill = designFlat();
   ```

5. Write the change in `tests/render-walk.test.js`. Under `const tmp = require('./tmp.js');` (line 17), add the require, and replace line 138:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
   ```

   Line 138 of `tests/render-walk.test.js` becomes:

   ```js
       const d = designSkillText(ROOT).replace(/\s+/g, ' ');
   ```

6. Run them in the real tree and on the probe copy, and watch both pass:

   ```sh
   node --test tests/fanout-text.test.js tests/render-design-review.test.js tests/render-walk.test.js
   S=$(cat .fankeel/build/task-20261127T011637/scratch/j0b-2.dir) && cp tests/fanout-text.test.js tests/render-design-review.test.js tests/render-walk.test.js "$S/tests/" && (cd "$S" && node --test tests/fanout-text.test.js tests/render-design-review.test.js && node --test --test-name-pattern="design numbers the flow table" tests/render-walk.test.js)
   ```

7. Commit the three files as `test: fanout-text, render-design-review, render-walk read the design skill through designSkillText`.

## Task 3: situation, tune-overlay

**Files:**
- Modify: `tests/situation.test.js` — the step-1 and step-3 tests read through the helper
- Modify: `tests/tune-overlay.test.js` — the two design skill reads (in the loop at line 131 and at line 1048) go through the helper
- Read: `tests/design-skill-text.js` — `designSkillText(root)`, group J0a
- Read: `docs/90-agent/plans/2026-11-27-station-v3-j-staged.md` — Task 1 step 4, the move script the probe copies
- Test: `tests/situation.test.js`
- Test: `tests/tune-overlay.test.js`

**Interfaces:**
- Consumes: `designSkillText(root: string) → string` from `tests/design-skill-text.js` (group J0a)
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check the helper is there:

   ```sh
   node -e "require('./tests/design-skill-text.js').designSkillText('.')" || echo 'blocked: J0a not landed'
   ```

2. Build a probe copy of HEAD with step 3 moved out, and watch the two files fail there:

   ```sh
   S=.fankeel/build/task-20261127T011637/scratch/j0b-3-$(date +%s) && mkdir -p "$S" && git archive -o "$S.tar" HEAD && tar -xf "$S.tar" -C "$S"
   ROOT="$S" node - <<'EOF'
   const fs = require('node:fs');
   const path = require('node:path');
   const dir = path.join(process.env.ROOT, 'skills', 'fankeel-design');
   const file = path.join(dir, 'SKILL.md');
   const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
   const from = text.indexOf('**Flow before screens.**');
   const to = text.indexOf('### 4. The success criterion');
   const decide = text.indexOf('overturned, like `class`. `design.mockup` asks whether the project has a front\nend at all.\n');
   if (from < 0 || to < from || decide < 0 || decide > from) throw new Error('SKILL.md moved since cb1e47a67: re-read lines 88-231');
   const body = text.slice(from, to).replace(/\n+$/, '\n');
   const head = ['---', 'status: current', 'last_verified: 2026-11-27', 'source_of_truth: probe', '---', '', '# Step 3: the mockup — frontend work only', '', 'Read this when design judges the task to be front-end work.', '', ''].join('\n');
   fs.writeFileSync(path.join(dir, 'mockup.md'), head + body);
   const pointer = 'Where it is, read [mockup.md](mockup.md) before step 2: the `## Use` block and flow\ntable, the mockup and its dispatch, the tune loop and the review before the gate.\nWhere it is not, skip it.\n\n';
   fs.writeFileSync(file, text.slice(0, from) + pointer + text.slice(to));
   EOF
   echo "$S" > .fankeel/build/task-20261127T011637/scratch/j0b-3.dir
   (cd "$S" && node --test tests/situation.test.js tests/tune-overlay.test.js)
   ```

   Expect 3 failures: 1 in situation (the step-3 test) and 2 in tune-overlay (assistant and items; how to read an item's marks).

3. Write the change in `tests/situation.test.js`. Under the `situationProblem` require (line 12), add:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
   ```

   Then, in `tests/situation.test.js`, replace both `const skill = flat('skills/fankeel-design/SKILL.md');` lines (156 and 165) with:

   ```js
       const skill = designSkillText(ROOT).replace(/\s+/g, ' ');
   ```

4. Write the change in `tests/tune-overlay.test.js`. Under `const path = require('node:path');` (line 19), add:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
   ```

   Then, in `tests/tune-overlay.test.js`, the loop at lines 130-132 becomes:

   ```js
       const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\s+/g, ' ');
       const design = designSkillText(path.join(__dirname, '..')).replace(/\s+/g, ' ');
       for (const p of ['skills/fankeel-design/SKILL.md', 'skills/fankeel-build/SKILL.md']) {
           const text = p === 'skills/fankeel-design/SKILL.md' ? design : read(p);
   ```

   And, in `tests/tune-overlay.test.js`, line 1048 becomes:

   ```js
       assert.match(designSkillText(path.join(__dirname, '..')).replace(/\s+/g, ' '), /An item may carry `marks`/);
   ```

5. Run them in the real tree and on the probe copy, and watch both pass:

   ```sh
   node --test tests/situation.test.js tests/tune-overlay.test.js
   S=$(cat .fankeel/build/task-20261127T011637/scratch/j0b-3.dir) && cp tests/situation.test.js tests/tune-overlay.test.js "$S/tests/" && (cd "$S" && node --test tests/situation.test.js tests/tune-overlay.test.js)
   ```

6. Commit the two files as `test: situation, tune-overlay read the design skill through designSkillText`.

## Coverage

| promise | task |
|---|---|
| `skills/fankeel-design/SKILL.md` step 3, 「The mockup」, moves into `skills/fankeel-design/mockup.md`, leaving a one-line pointer. `tests/skill-size.test.js` lowers the `fankeel-design` cap in the same change, and the tests that assert skill text read the new file. This follows judgement 2026-11-24-workflow-users-first.md:171-177. | Tasks 1-3 cover the part of 「the tests that assert skill text read the new file」 that falls to eight of the files. The move, the pointer and the cap belong to group J, and the helper and the other files belong to group J0a. |
| `skills/registry.json` is regenerated. | struck — group J, Task 2 |
| The 11-05 slimming eval runs before and after the change. If it scores worse, the change stops and the result is recorded. | struck — group J, Task 2 |
