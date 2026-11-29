---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 C2 inject-docs Implementation Plan

**Goal:** once group C caps the injected block in three byte parts, make the input-check labels and the three pages that still state the old cap say bytes and the new numbers: header 360, ALWAYS 880, a stage's own rules 1750, block 2990.
**Architecture:** scripts/input-check.js keeps reading `BLOCK_CAP` from lib/render.js and only changes its two `chars` labels to `bytes`. The three docs are reworded in place, each to one sentence that names the three parts and their sum. tests/inject-docs.test.js pins the label and each page's numbers.
**Tech Stack:** Node >= 22.13 (package.json `engines`), CommonJS, `node:test`; no dependencies.
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** 6d40a4888

## Global Constraints

- Do not add a dependency. package.json has no `dependencies` or `devDependencies`.
- `scripts/` uses 4-space indents. tests/input-check.test.js uses 2-space, and so does the new tests/inject-docs.test.js. Every JS file opens with `'use strict';`.
- Caps, from the index's `## 共用介面` row "caps" (group C): `HEADER_CAP = 360`, `ALWAYS_CAP = 880`, `STAGE_CAP = 1750` and `BLOCK_CAP = 2990`, their sum. All are UTF-8 bytes at `REFERENCE_ROOT = 59`, exported by lib/render.js. `blockSizes` returns bytes once C's Task 1 lands.
- skills/fankeel/SKILL.md has a byte cap of 39500 (tests/skill-size.test.js:19). It measures 39469 at 6d40a4888, so it has 31 bytes of room.
- Keep these unchanged: the controlled block's `< 2400` characters (tests/render.test.js:826 and siblings), and scripts/task.js:1647-1652 (row B owns it).
- Implementers run only their own test file. The parent runs `node scripts/suite.js --session <id> --fast` before committing a group.
- Commit subject is `type: what changed`, under 60 characters. Add one bullet per change: `- <what changed> — <module>`.
- Write CJK directly, never as `\u` escapes.

## Risks

- tests/input-check.test.js:133-136 accept `cap 2,990` with either `chars` or `bytes` after group C's Task 1, so this group's relabel keeps it green. — Task 1 — Step 4 runs it read-only; a failure there means C's Task 1 has not landed, so stop and report.
- The fankeel skill has 31 bytes of room. — Task 2 — the SKILL.md rewrite adds 20 bytes, and Step 4 runs tests/skill-size.test.js.
- This group reads C's `BLOCK_CAP` at 2990. — Task 1 — Step 1 first checks `node -e "console.log(require('./lib/render.js').BLOCK_CAP)"` prints `2990`. If it does not, C has not landed: stop and report.

## Task 1: input-check labels the block in bytes

**Files:**
- Modify: `scripts/input-check.js:259-265` — the `injected on every prompt` heading and each stage's line say `bytes`
- Test: `tests/inject-docs.test.js`
- Read: `lib/render.js` — `BLOCK_CAP` (group C)
- Read: `tests/input-check.test.js` — :133-136, which accept either label after group C's Task 1

**Interfaces:**
- Consumes: `BLOCK_CAP` from lib/render.js, 2990 (index `## 共用介面` row "caps", group C)
- Produces: `report(result)` prints `  injected on every prompt (hook block, sample entry; cap <n> bytes):` and `    <stage padded to 8><n padded to 6> bytes`

**Components:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check that group C has landed:

   ```sh
   node -e "console.log(require('./lib/render.js').BLOCK_CAP)"
   ```

   Expected: `2990`.

2. Write the failing test. In `tests/inject-docs.test.js`, the whole file:

   ```js
   'use strict';

   // 2026-11-29 patrol §3 (group C2): once group C caps the injected block in
   // three byte parts — header 360, ALWAYS 880, a stage's own rules 1750, block
   // 2990 (HEADER_CAP, ALWAYS_CAP, STAGE_CAP, BLOCK_CAP in lib/render.js) — the
   // label and the pages that still said "chars" or 2400 say the new numbers.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const { report } = require('../scripts/input-check.js');
   const { BLOCK_CAP } = require('../lib/render.js');

   const ROOT = path.join(__dirname, '..');
   const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');

   test('input-check labels the injected block and each stage in bytes, against the 2990 cap', () => {
     assert.equal(BLOCK_CAP, 2990);
     const text = report({
       root: '/r',
       sources: [{ bytes: 10, tokens: 3, kind: 'project', file: 'CLAUDE.md', findings: [] }],
       blocks: { cap: BLOCK_CAP, sizes: { survey: 2810, land: 2711 } },
     });
     assert.match(text, /^  injected on every prompt \(hook block, sample entry; cap 2,990 bytes\):$/m);
     assert.match(text, /^    survey   2,810 bytes$/m);
     assert.match(text, /^    land     2,711 bytes$/m);
     assert.doesNotMatch(text, /chars/);
   });
   ```

3. Run it and watch it fail on `chars`:

   ```sh
   node --test tests/inject-docs.test.js
   ```

4. In `scripts/input-check.js`, replace line 262 (`lines.push('  injected on every prompt (hook block, sample entry; cap ' + n(b.cap) + ' chars):');`) with:

   ```js
           lines.push('  injected on every prompt (hook block, sample entry; cap ' + n(b.cap) + ' bytes):');
   ```

   In `scripts/input-check.js`, replace line 264 (`for (const [stage, c] of Object.entries(b.sizes)) lines.push('    ' + stage.padEnd(8) + n(c).padStart(6) + ' chars');`) with:

   ```js
               for (const [stage, c] of Object.entries(b.sizes)) lines.push('    ' + stage.padEnd(8) + n(c).padStart(6) + ' bytes');
   ```

   The orient and start lines (:267, :270) keep `chars`. They measure `.chars` of a once-per-session output, not the capped block.

5. Run it and watch it pass, then run the neighbour that pins the old label:

   ```sh
   node --test tests/inject-docs.test.js
   node --test tests/input-check.test.js
   ```

   Both should pass. tests/input-check.test.js is group C's file and accepts either label; if it fails, do not edit it — paste the failing test name into the completion note.

6. Commit: `fix: input-check sizes the injected block in bytes`, bullets `- block heading and stage lines say bytes — scripts/input-check.js`, `- the label pinned — tests/inject-docs.test.js`.

## Task 2: The three pages state the three-part cap

**Files:**
- Modify: `docs/90-agent/reference/registry.md:274-277` — the injected-block sentence, and `last_verified`
- Modify: `docs/90-agent/reference/subagents.md:958-962` — the room-under-the-cap sentence, and `last_verified`
- Modify: `skills/fankeel/SKILL.md:279` — the registry's `byte budget`
- Test: `tests/inject-docs.test.js`
- Read: `tests/skill-size.test.js` — the fankeel skill's 39500-byte cap

**Interfaces:**
- Consumes: `HEADER_CAP`, `ALWAYS_CAP`, `STAGE_CAP`, `BLOCK_CAP` from lib/render.js (group C). The pages state these numbers as text.
- Produces: none

**Components:** none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

1. Write the failing test. In `tests/inject-docs.test.js`, append:

   ```js
   test('registry.md, subagents.md and the fankeel skill state the three-part cap, not 2400 or a budget', () => {
     const registry = flat('docs/90-agent/reference/registry.md');
     assert.ok(registry.includes('capped in three parts, in UTF-8 bytes at a 59-character plugin root: the header 360, ALWAYS 880 and the stage\'s own rules 1750, the block 2990, their sum'), 'registry.md');
     assert.ok(registry.includes('`node --test tests/inject-caps.test.js` prints each stage\'s three parts'), 'registry.md names the test that prints them');
     assert.ok(!registry.includes('capped at 2400 characters'), 'registry.md still says 2400');
     const subagents = flat('docs/90-agent/reference/subagents.md');
     assert.ok(subagents.includes('remaining room under the reference-root 2990-byte block cap (header 360, ALWAYS 880 and the stage\'s own rules 1750 bytes) with the profile as it now reads'), 'subagents.md');
     assert.ok(!subagents.includes('2400-character cap'), 'subagents.md still says 2400');
     const skill = flat('skills/fankeel/SKILL.md');
     assert.ok(skill.includes('each stage\'s entry, stop condition and bytes per cap (360/880/1750, sum 2990).'), 'skills/fankeel/SKILL.md');
     assert.ok(!skill.includes('its byte budget'), 'the fankeel skill still names a byte budget');
   });
   ```

2. Run it and watch it fail:

   ```sh
   node --test tests/inject-docs.test.js
   ```

3. In `docs/90-agent/reference/registry.md`, change the frontmatter line `last_verified: 2026-11-19` to `last_verified: 2026-11-29`. Then replace lines 274-277 (from `None of the three reaches the injected block, which is capped at 2400 characters` through `trust this line. \`task.js show\` prints \`burn:\` and \`time:\`, and the`) with:

   ```md
   None of the three reaches the injected block, which is capped in three parts,
   in UTF-8 bytes at a 59-character plugin root: the header 360, ALWAYS 880 and
   the stage's own rules 1750, the block 2990, their sum — `HEADER_CAP`,
   `ALWAYS_CAP`, `STAGE_CAP` and `BLOCK_CAP` in `lib/render.js`.
   `node --test tests/inject-caps.test.js` prints each stage's three parts, so
   the way to know them is to re-run it rather than to trust this line.
   `task.js show` prints `burn:` and `time:`, and the
   ```

   In `docs/90-agent/reference/subagents.md`, change the frontmatter line `last_verified: 2026-11-04` to `last_verified: 2026-11-29`. Then replace line 960 (`2400-character cap with the profile as it now reads — a warning, never a`) with:

   ```md
   2990-byte block cap (header 360, ALWAYS 880 and the stage's own rules 1750
   bytes) with the profile as it now reads — a warning, never a
   ```

   In `skills/fankeel/SKILL.md`, replace line 279 (`stage's entry and stop condition and its byte budget. Nothing load-bearing`) with:

   ```md
   stage's entry, stop condition and bytes per cap (360/880/1750, sum 2990). Nothing load-bearing
   ```

4. Run this task's test, the skill-size cap and the doc checks, and watch them pass:

   ```sh
   node --test tests/inject-docs.test.js tests/skill-size.test.js tests/skills.test.js tests/away-reference.test.js tests/context-slice-docs.test.js
   node scripts/docs-check.js
   ```

   The fankeel skill should be 39489 of 39500 bytes. If tests/skill-size.test.js fails, shorten the new SKILL.md line rather than raising the cap.

5. Commit: `docs: pages state the three-part injection cap`, bullets `- injected-block sentence — docs/90-agent/reference/registry.md`, `- room under the 2990-byte cap — docs/90-agent/reference/subagents.md`, `- registry bytes per cap — skills/fankeel/SKILL.md`, `- the three pages pinned — tests/inject-docs.test.js`.

## Coverage

| promise | task |
|---|---|
| The cap splits into three parts (docs/90-agent/judgements/2026-11-29-inject-cap.md:61): header 360, ALWAYS 880, the stage's own rules 1750 | Task 2 (the pages state it); the cap itself is group C's |
| The whole block's cap is their sum, 2990 bytes. The per-stage `budget` numbers in lib/stages.js … are removed. | Task 1 (label against 2990), Task 2 (SKILL.md's `byte budget` goes); the code is group C's |
| This lands with the first rule cut, or before it. | group C (index row C); C2 waits for C |
| The header gets caps of its own: the task name cut to a fixed width; neighbour sessions at most a fixed number of lines | group C, Task 2 of its plan; no page here states them |
| The land stage block measures 2661, over `BLOCK_CAP` 2640 (lib/render.js:850; scripts/input-check.js). After this section it fits under the new caps | Task 1 (scripts/input-check.js labels it in bytes); the fit is group C's |
