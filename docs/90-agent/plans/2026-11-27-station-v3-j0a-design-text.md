---
status: design-intent
---

# Station v3 group J0a — design skill text helper, part 1 Implementation Plan

**Goal:** the test files that assert step-3 sentences of the design skill read it through one helper, `designSkillText(root)`, so group J can move step 3 into `skills/fankeel-design/mockup.md` without turning them red; the suite stays green now, before any move.
**Architecture:** a small CommonJS helper in `tests/design-skill-text.js` (beside `tests/tmp.js`, which the `tests/*.test.js` glob does not run) returns `SKILL.md` alone while no `mockup.md` exists, and otherwise returns `SKILL.md` with `mockup.md`'s body — frontmatter, `# ` title and the one scope line removed — spliced in just before `### 4. The success criterion`, which rebuilds the old order. Task 1 writes the helper and its unit test (a temp root with and without `mockup.md`) and swaps two files; Tasks 2 and 3 swap the other six, one `readFileSync` call each. The reason and the measured list of failing files are in [2026-11-27-station-v3-j-staged-notes.md](2026-11-27-station-v3-j-staged-notes.md).
**Tech Stack:** Node ≥22.13, CommonJS, `node:test`, `node:assert/strict`; no dependencies.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** cb1e47a67

## Global Constraints

- `package.json:8`: `"node": ">=22.13"`. `package.json` declares no dependencies, and none may be added.
- `package.json:11`: the suite is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`. Only `*.test.js` files run, so `tests/design-skill-text.js` is a helper, like `tests/tmp.js`. An implementer runs only its own test command; the parent runs `suite.js --fast` before it commits the group.
- `tests/tmp.js:27-31`: every scratch directory a test makes comes from `tmp(prefix)` (removed at process exit), never from `fs.mkdtempSync` directly.
- Tests are `'use strict';` CommonJS with 4-space indentation (every file in this group).
- `skills/fankeel-design/SKILL.md:232` is `### 4. The success criterion` at cb1e47a67 — the splice marker. Step 3 starts at `### 3. The mockup — frontend work only` (`tests/agents.test.js:246` splits on `### 3. The mockup` and `### 4.`).
- The step-file shape group J writes (J plan Task 1 step 4): `---` frontmatter, blank, `# Step 3: the mockup — frontend work only`, blank, one scope line, two blanks, then the moved text verbatim from `**Flow before screens.**`.
- This group changes no skill text and no assertion: each swap replaces where the text is read from, never what is matched.

## Risks

- No `mockup.md` exists while this group builds, so the suite cannot show that the swapped tests survive the move — hits Tasks 2 and 3 — the helper's unit test in Task 1 covers the spliced branch on a temp root, and J's Task 1 step 3 runs the real move on a `git archive` copy before it edits.
- A file reads the skill a second way the grep at cb1e47a67 missed (a `read('skills/…')` helper rather than `path.join`) — hits every task — each task's last step greps its three files for both spellings and expects nothing.
- `mockup.md` written with CRLF would leave `\r` in the spliced text and break the `/\r?\n/` line splits in `tests/design-guide.test.js:58` and `tests/design-traits-phone.test.js:80` — hits Task 1 — the helper normalises both files to `\n` when it splices, and the unit test writes a CRLF `mockup.md`.

## Task 1: the helper, its unit test, and the guide and direction tests

**Files:**
- Modify: `tests/design-skill-text.js` — new: `designSkillText(root)`
- Modify: `tests/design-guide.test.js` — requires the helper and `./tmp.js`; lines 27 and 54 read through it; the helper's unit test is appended
- Modify: `tests/design-direction.test.js` — requires the helper; line 68 reads through it
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/design-guide.test.js`
- Test: `tests/design-direction.test.js`

**Interfaces:**
- Consumes: none
- Produces: `designSkillText(root: string) → string` from `tests/design-skill-text.js`, exported as `module.exports = { designSkillText }`. With no mockup.md under the root's design skill directory it returns `SKILL.md`'s bytes unchanged. With one it returns `SKILL.md` (CRLF made LF) with the step body inserted at the index of `### 4. The success criterion`, followed by one blank line; it throws `SKILL.md has no "### 4. The success criterion" to splice mockup.md before` when the marker is gone.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/design-guide.test.js`, under `const path = require('node:path');` (line 7), add the two requires; then append the unit test after the last test of the file:

   ```js
   const tmp = require('./tmp.js');
   const { designSkillText } = require('./design-skill-text.js');
   ```

   Appended at the end of `tests/design-guide.test.js`:

   ```js
   // docs/90-agent/plans/2026-11-27-station-v3-j-staged-notes.md: step 3 of the
   // design skill moves to mockup.md (group J); the tests that assert its
   // sentences read SKILL.md and mockup.md back in their old order.
   test('designSkillText returns SKILL.md alone, or splices mockup.md\'s body in before step 4', () => {
       const root = tmp('design-skill-text-');
       const dir = path.join(root, 'skills', 'fankeel-design');
       fs.mkdirSync(dir, { recursive: true });
       const skill = '---\nname: fankeel-design\n---\n\n# fankeel-design\n\n### 3. The mockup — frontend work only\n\nPointer.\n\n### 4. The success criterion\n\nEnd.\n';
       fs.writeFileSync(path.join(dir, 'SKILL.md'), skill);
       assert.equal(designSkillText(root), skill, 'no mockup.md: SKILL.md alone');
       const want = '---\nname: fankeel-design\n---\n\n# fankeel-design\n\n### 3. The mockup — frontend work only\n\nPointer.\n\n'
           + '**Flow before screens.** Step text.\n\n**One way through the gate.** Last.\n\n### 4. The success criterion\n\nEnd.\n';
       const step = '---\nstatus: current\nlast_verified: 2026-11-27\nsource_of_truth: x\n---\n\n# Step 3: the mockup — frontend work only\n\nRead this when design judges the task to be front-end work.\n\n\n'
           + '**Flow before screens.** Step text.\n\n**One way through the gate.** Last.\n';
       fs.writeFileSync(path.join(dir, 'mockup.md'), step);
       assert.equal(designSkillText(root), want);
       fs.writeFileSync(path.join(dir, 'mockup.md'), step.replace(/\n/g, '\r\n'));
       assert.equal(designSkillText(root), want, 'a CRLF mockup.md splices the same text');
       const got = designSkillText(root);
       for (const gone of ['status: current', '# Step 3', 'Read this when design judges']) assert.ok(!got.includes(gone), 'still holds ' + gone);
       fs.writeFileSync(path.join(dir, 'SKILL.md'), '# fankeel-design\n\n### 3. The mockup\n');
       assert.throws(() => designSkillText(root), /SKILL\.md has no "### 4\. The success criterion"/);
   });

   test('on this repository, designSkillText holds step 3 between its heading and step 4', () => {
       const text = designSkillText(ROOT);
       if (!fs.existsSync(path.join(ROOT, 'skills', 'fankeel-design', 'mockup.md'))) {
           assert.equal(text, fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8'));
       }
       const step3 = text.split('### 3. The mockup')[1].split('### 4. The success criterion')[0];
       assert.ok(step3.includes('**Flow before screens.**'), 'step 3 lacks its first paragraph');
       assert.ok(step3.includes('**One way through the gate.**'), 'step 3 lacks its last paragraph');
   });
   ```

2. Run it and watch it fail on `Cannot find module './design-skill-text.js'`:

   ```sh
   node --test tests/design-guide.test.js
   ```

3. Write the helper, the whole of `tests/design-skill-text.js`:

   ```js
   'use strict';
   // The design skill's text as the tests that assert it read it. Group J of
   // docs/90-agent/plans/2026-11-27-station-v3-design.md §8 moves step 3, the
   // mockup, from skills/fankeel-design/SKILL.md into mockup.md beside it; this
   // puts mockup.md's body back where step 3 stood, just before step 4, so a
   // test's sentences and their order hold on either side of the move.
   const fs = require('node:fs');
   const path = require('node:path');

   const MARK = '### 4. The success criterion';

   // mockup.md opens with frontmatter, a `# ` title and one scope line saying
   // when to read it (J plan Task 1 step 4). None of that was in SKILL.md.
   function stepBody(text) {
       const lines = text.replace(/\r\n/g, '\n').split('\n');
       let i = 0;
       if (lines[0] === '---') {
           const end = lines.indexOf('---', 1);
           if (end < 0) throw new Error('mockup.md: frontmatter never closes');
           i = end + 1;
       }
       const skipBlank = () => { while (i < lines.length && lines[i].trim() === '') i++; };
       skipBlank();
       if (i < lines.length && lines[i].startsWith('# ')) {
           i++;
           skipBlank();
           i++;
           skipBlank();
       }
       return lines.slice(i).join('\n').replace(/\n+$/, '\n');
   }

   function designSkillText(root) {
       const dir = path.join(root, 'skills', 'fankeel-design');
       const skill = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8');
       const step = path.join(dir, 'mockup.md');
       if (!fs.existsSync(step)) return skill;
       const text = skill.replace(/\r\n/g, '\n');
       const at = text.indexOf(MARK);
       if (at < 0) throw new Error('SKILL.md has no "' + MARK + '" to splice mockup.md before');
       return text.slice(0, at) + stepBody(fs.readFileSync(step, 'utf8')) + '\n' + text.slice(at);
   }

   module.exports = { designSkillText };
   ```

4. Write the two swaps in `tests/design-guide.test.js`. Line 27 becomes:

   ```js
       const design = designSkillText(ROOT).replace(/\s+/g, ' ');
   ```

   And line 54 of `tests/design-guide.test.js` becomes:

   ```js
       const raw = designSkillText(ROOT);
   ```

5. Write the swap in `tests/design-direction.test.js`. Under `const { width } = require('../lib/handoff.js');` (line 9) add the require, and line 68 becomes the second line below:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
       const skill = flat(designSkillText(ROOT));
   ```

   (the first line at file top after line 9, the second replacing line 68 in place, keeping its 4-space indent).

6. Run both and watch them pass:

   ```sh
   node --test tests/design-guide.test.js tests/design-direction.test.js
   ```

7. Check nothing in the two files still reads the skill directly; this prints nothing:

   ```sh
   grep -nE "'fankeel-design', 'SKILL\.md'|fankeel-design/SKILL\.md" tests/design-guide.test.js tests/design-direction.test.js
   ```

8. Commit `tests/design-skill-text.js`, `tests/design-guide.test.js` and `tests/design-direction.test.js` as `test: designSkillText reads design step 3 from SKILL.md or mockup.md`.

## Task 2: agents, nature-skills and rules tests read through the helper

**Files:**
- Modify: `tests/agents.test.js` — requires the helper; lines 245 and 267 read through it
- Modify: `tests/design-nature-skills.test.js` — requires the helper; line 15 reads through it
- Modify: `tests/design-rules.test.js` — requires the helper; line 57 reads through it
- Read: `tests/design-skill-text.js` — `designSkillText(root)`
- Test: `tests/agents.test.js`
- Test: `tests/design-nature-skills.test.js`
- Test: `tests/design-rules.test.js`

**Interfaces:**
- Consumes: `designSkillText(root: string) → string` from `tests/design-skill-text.js` (Task 1)
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Run the three files and see them green before the change, so any red after it is the swap's:

   ```sh
   node --test tests/agents.test.js tests/design-nature-skills.test.js tests/design-rules.test.js
   ```

2. Write the swap in `tests/agents.test.js`. Under `const path = require('node:path');` (line 6) add:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
   ```

   Line 245 and line 267 of `tests/agents.test.js` (both `const design = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8');`) each become:

   ```js
       const design = designSkillText(ROOT);
   ```

3. Write the swap in `tests/design-nature-skills.test.js`. Under `const path = require('node:path');` (line 6) add the require; line 15 becomes the second line:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
       const text = designSkillText(path.join(__dirname, '..')).replace(/\s+/g, ' ');
   ```

   (the first line at file top after line 6, the second replacing line 15 in place). The `read` helper on line 8 stays: line 11 still reads the survey skill with it.

4. Write the swap in `tests/design-rules.test.js`. Under `const path = require('node:path');` (line 7) add the require; line 57 becomes the second line:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
       const design = designSkillText(ROOT).replace(/\s+/g, ' ');
   ```

5. Run them and watch them pass:

   ```sh
   node --test tests/agents.test.js tests/design-nature-skills.test.js tests/design-rules.test.js
   ```

6. Check nothing in the three files still reads the design skill directly; this prints nothing:

   ```sh
   grep -nE "'fankeel-design', 'SKILL\.md'|fankeel-design/SKILL\.md" tests/agents.test.js tests/design-nature-skills.test.js tests/design-rules.test.js
   ```

7. Commit the three files as `test: agents, nature-skills and rules tests read the design skill through designSkillText`.

## Task 3: screen-jobs, phone and saas tests read through the helper

**Files:**
- Modify: `tests/design-screen-jobs-docs.test.js` — requires the helper; line 16 reads through it
- Modify: `tests/design-traits-phone.test.js` — requires the helper; line 79 reads through it
- Modify: `tests/design-traits-saas.test.js` — requires the helper; lines 29-30 read through it
- Read: `tests/design-skill-text.js` — `designSkillText(root)`
- Test: `tests/design-screen-jobs-docs.test.js`
- Test: `tests/design-traits-phone.test.js`
- Test: `tests/design-traits-saas.test.js`

**Interfaces:**
- Consumes: `designSkillText(root: string) → string` from `tests/design-skill-text.js` (Task 1)
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Run the three files and see them green before the change:

   ```sh
   node --test tests/design-screen-jobs-docs.test.js tests/design-traits-phone.test.js tests/design-traits-saas.test.js
   ```

2. Write the swap in `tests/design-screen-jobs-docs.test.js`. Under `const path = require('node:path');` (line 6) add the require; line 16 becomes the second line:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
       const s = designSkillText(ROOT).replace(/\s+/g, ' ');
   ```

   The `read` helper on line 9 stays: lines 12 and 22 still use it for the survey skill and `design-guide.md`.

3. Write the swap in `tests/design-traits-phone.test.js`. Under `const { traits } = require('../lib/designtraits.js');` (line 13) add the require; line 79 becomes the second line:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
       const text = designSkillText(ROOT);
   ```

4. Write the swap in `tests/design-traits-saas.test.js`. Under `const mkTmp = require('./tmp.js');` (line 9) add the require, and replace lines 29-30 (the `file` constant and its `assert.match`) with the single line:

   ```js
   const { designSkillText } = require('./design-skill-text.js');
       assert.match(designSkillText(path.join(__dirname, '..')), /--saas/);
   ```

5. Run them and watch them pass:

   ```sh
   node --test tests/design-screen-jobs-docs.test.js tests/design-traits-phone.test.js tests/design-traits-saas.test.js
   ```

6. Check nothing in the three files still reads the design skill directly; this prints nothing:

   ```sh
   grep -nE "'fankeel-design', 'SKILL\.md'|fankeel-design/SKILL\.md|'skills', 'fankeel-design', 'SKILL" tests/design-screen-jobs-docs.test.js tests/design-traits-phone.test.js tests/design-traits-saas.test.js
   ```

7. Commit the three files as `test: screen-jobs, phone and saas tests read the design skill through designSkillText`.

## Coverage

| promise | task |
|---|---|
| `skills/fankeel-design/SKILL.md` step 3, 「The mockup」, moves into `skills/fankeel-design/mockup.md`, leaving a one-line pointer. `tests/skill-size.test.js` lowers the `fankeel-design` cap in the same change, and the tests that assert skill text read the new file. This follows judgement 2026-11-24-workflow-users-first.md:171-177. | the part "the tests that assert skill text read the new file", for 8 of the 16 text-only files: Task 1 (helper, design-guide, design-direction), Task 2 (agents, design-nature-skills, design-rules), Task 3 (design-screen-jobs-docs, design-traits-phone, design-traits-saas). The move, pointer and cap are group J's; the other 8 files are J0b's. |
| `skills/registry.json` is regenerated. | struck — group J's (its Task 2); this group touches no skill |
| The 11-05 slimming eval runs before and after the change. If it scores worse, the change stops and the result is recorded. | struck — group J's (its Task 2) |
| SKILL.md is under the new cap, a screenless design task does not read `mockup.md`, and the eval is not worse | struck — group J's; this group only keeps the text tests green across the move |
