---
status: design-intent
---

# Station v3 group J — staged design rules Implementation Plan

**Goal:** step 3 of the design skill, 「The mockup — frontend work only」, is read only by a task with a screen: it moves to `skills/fankeel-design/mockup.md`, `SKILL.md` keeps the frontend decision and a one-line pointer, the `profile-keys.md` cites follow the lines they name, the `fankeel-design` cap drops to the new size, and the 11-05 eval shows the change is not worse.
**Architecture:** the move is a mechanical cut of `SKILL.md` lines 95-230 (from `**Flow before screens.**` to the line before `### 4. The success criterion`) into a new step file with direction.md's frontmatter shape, done by one script so no sentence is retyped. The same script repoints every `skills/fankeel-design/SKILL.md:<n>` cite in `docs/90-agent/reference/profile-keys.md` to the file and line that now hold that line's text. Same pattern as the 11-19 move of gate A to `direction.md` (the `fankeel-design` comment at tests/skill-size.test.js:25). Groups J0a and J0b land first, so the 16 text tests already read the skill through `designSkillText`. Task 1 makes the two cite tests find their line in whichever file holds it, Task 2 moves, repoints and lowers the cap, Task 3 regenerates `skills/registry.json` and runs the 14-case eval on the tree before the move and after it, plus two throwaway transcript cases that check who reads `mockup.md`.
**Tech Stack:** Node ≥22.13, CommonJS, `node:test`; `scripts/eval.js` over `claude -p` (sonnet); no dependencies.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** cb1e47a67

## Global Constraints

- `package.json:8`: `"node": ">=22.13"`. `package.json` declares no dependencies.
- `package.json:11`: the suite is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`. An implementer runs only its own test command. The parent runs `suite.js --fast` before it commits the group.
- `tests/skill-size.test.js:8-16`: the caps are a ratchet. Each cap is the measured `SKILL.md` size rounded up to a multiple of 100. Slimming lowers the number in the same change, and the reason is appended to that skill's comment.
- `tests/skill-size.test.js:49`: `skillFiles` (scripts/input-check.js) lists `SKILL.md` files only, and their names must equal the `CAPS` keys. A second `.md` in `skills/fankeel-design/` adds no key.
- `tests/inventory.test.js:48`: `skills/` holds only `registry.json` at its top level. The new file goes inside `skills/fankeel-design/`.
- `tests/stage-registry.test.js:21-25`: `skills/registry.json` must equal what `node scripts/stage-registry.js` writes. It reads each `**Done when**` sentence (lib/stage-registry.js:85) and the injected prompt bytes, and neither of those moves.
- `skills/fankeel-design/direction.md:1-5`: a step file opens with `status: current`, `last_verified:`, `source_of_truth:` frontmatter.
- `tests/hook-reads-profile.test.js:50-62`: every `` `path:line` `` a profile-keys.md row cites must exist, be inside its file, and that file must name the row's key. `docs/90-agent/reference/profile-keys.md:30-31` cites `skills/fankeel-design/SKILL.md:165`, `:166` and `:182` (the `design.skill` row and the `design.phone` row), and all three lines are inside the cut.
- `tests/design-skill-text.js` (group J0a, index `## 共用介面`): `designSkillText(root) → string` returns SKILL.md with mockup.md's body spliced in before `### 4. The success criterion`, or SKILL.md alone while mockup.md does not exist. J0a and J0b land before J (index `build order:`), so the 16 text tests in the notes file read the skill through it.
- Tests are `'use strict';` CommonJS with 4-space indentation.
- `docs/90-agent/reports/2026-11-04-skill-slim-eval-after.md:8`: the 11-05 measure is `node scripts/eval.js evals/<case> --model sonnet --runs 1 --max-budget-usd 1`, over all 14 cases. It scored 7 過 7 敗 before and 8 過 6 敗 after (:28). A case that went from pass to fail was rerun 3 times before it was called noise (:36).
- `lib/eval.js:202`: `compare` fails when a case passes more than `MAX_DROP` (1) run fewer than the baseline.
- Memory, child-session marker: a shell that inherits `CLAUDE_CODE_CHILD_SESSION` gets no transcript, so every `claude -p` probe runs under `env -u CLAUDE_CODE_CHILD_SESSION`.

## Risks

- About 17 test files read step-3 sentences from `SKILL.md`; moving the text turned 30 tests red on a `git archive` copy of cb1e47a67 (see the notes file). Sixteen of them are J0a's and J0b's and read through `designSkillText` once those land. The other three are this group's: `tests/design-skill-inject.test.js` (2 tests, one pinned to line 165), `tests/profile-design-phone.test.js` (1 test, the 關卡 A 題 2 line in SKILL.md) and `tests/hook-reads-profile.test.js` (the three cites). This hits Tasks 1 and 2. Task 1 makes the two tests look the line up in whichever of SKILL.md and mockup.md holds it, green before and after the move. Task 2's script repoints the cites in the same commit as the move, then runs all 20 files.
- The cites are repointed by matching each old line's exact text, not by arithmetic. If a cited line is not found exactly once across the two files after the cut, the script throws before it writes `profile-keys.md`. This hits Task 2. On a `git archive` copy of cb1e47a67 (11-27) it printed `SKILL.md:165 -> mockup.md:81`, `:166 -> mockup.md:82` and `:182 -> mockup.md:98`, and the four tests then passed (14 of 14).
- `scripts/eval.js` grades only the parent transcript (`evals/subagent-no-entry/graders/at-most-one-start.md`). If design ran in a stage agent, the transcript check would see nothing. This hits Task 3. Its cases name the skill in the prompt so the parent reads it, and the screen control case must read `mockup.md` (min 1) or the check does not count.
- One run per case is noisy (11-05 verify note, docs/90-agent/records/task-20261104T121931/verify.md:18). This hits Task 3, which reruns any case that went from pass to fail 3 times before it calls the result worse.

## Task 1: the cite tests find their line in SKILL.md or mockup.md

**Files:**
- Modify: `tests/design-skill-inject.test.js` — the text test reads through `designSkillText`; the line-165 test becomes "profile-keys.md cites the line that names design.skill, in SKILL.md or mockup.md"
- Modify: `tests/profile-design-phone.test.js` — the last test looks for the 關卡 A 題 2 line in both files
- Read: `tests/design-skill-text.js` — `designSkillText(root)`, group J0a
- Read: `docs/90-agent/reference/profile-keys.md` — the `design.skill` and `design.phone` rows (:30-31)
- Test: `tests/design-skill-inject.test.js`
- Test: `tests/profile-design-phone.test.js`
- Test: `tests/hook-reads-profile.test.js`

**Interfaces:**
- Consumes: `designSkillText(root: string) → string` from `tests/design-skill-text.js` (group J0a)
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Build a probe copy of HEAD with Task 2's move applied, and watch the two files fail there:

   ```sh
   S=.fankeel/build/task-20261127T011637/scratch/j-1-$(date +%s) && mkdir -p "$S" && git archive -o "$S.tar" HEAD && tar -xf "$S.tar" -C "$S"
   echo "$S" > .fankeel/build/task-20261127T011637/scratch/j-1.dir
   ```

   Save the script of Task 2 step 3 (the lines between `node - <<'EOF'` and `EOF`) as `"$S.move.js"`, then:

   ```sh
   ROOT="$S" node "$S.move.js"
   (cd "$S" && node --test tests/design-skill-inject.test.js tests/profile-design-phone.test.js tests/hook-reads-profile.test.js)
   ```

   Expect 3 failures: `the design skill reads design.skill from task.js profile show…`, `line 165, which profile-keys.md cites…` and `profile-keys.md cites the SKILL.md line that holds the 關卡 A 題 2 sentence`. hook-reads-profile passes there, because the script repointed the cites (measured on cb1e47a67 with J0a's helper copied in, 11-27).

2. Write `tests/design-skill-inject.test.js`, the whole file:

   ```js
   'use strict';

   // profile-7 (docs/90-agent/todo/profile-7.md): no hook or lib file reads
   // design.skill except lib/profile.js, which defines it, so the design skill
   // must not say an injected rule lists it. The design stage reads it itself.
   // Step 3 of the design skill moved to mockup.md (station-v3 J), so the
   // sentence is looked up in whichever of the two files holds it.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { designSkillText } = require('./design-skill-text.js');

   const ROOT = path.join(__dirname, '..');
   const DIR = path.join(ROOT, 'skills', 'fankeel-design');
   const PAGE = path.join(ROOT, 'docs', '90-agent', 'reference', 'profile-keys.md');
   const KEY = /['"`]design\.skill['"`]/;
   const SENTENCE = '`design.skill` is a list or a single name';

   // `<file>:<line>` of every line holding `needle`, in SKILL.md and then mockup.md.
   function holders(needle) {
       const hits = [];
       for (const name of ['SKILL.md', 'mockup.md']) {
           const file = path.join(DIR, name);
           if (!fs.existsSync(file)) continue;
           fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((l, i) => {
               if (l.includes(needle)) hits.push(name + ':' + (i + 1));
           });
       }
       return hits;
   }

   test('the design skill reads design.skill from task.js profile show, not from an injection', () => {
       const text = designSkillText(ROOT).replace(/\s+/g, ' ');
       assert.doesNotMatch(text, /injected mockup rule/);
       assert.match(text, /`design\.skill` is a list or a single name; every entry when the profile sets it \(read it from `node <plugin>\/scripts\/task\.js profile show`\)/);
   });

   test('profile-keys.md cites the line that names design.skill, in SKILL.md or mockup.md', () => {
       const hits = holders(SENTENCE);
       assert.equal(hits.length, 1, 'the design skill holds the design.skill sentence once: ' + hits.join(', '));
       const row = fs.readFileSync(PAGE, 'utf8').split(/\r?\n/).find((l) => l.startsWith('| `design.skill` |'));
       assert.ok(row, 'profile-keys.md has no design.skill row');
       assert.ok(row.includes('`skills/fankeel-design/' + hits[0] + '`'), 'the row cites ' + hits[0] + ': ' + row);
   });

   test('no hook and no lib file but lib/profile.js names design.skill, so nothing injects it', () => {
       const found = [];
       for (const dir of ['hooks', 'lib']) {
           for (const name of fs.readdirSync(path.join(ROOT, dir))) {
               if (!/\.(js|ts)$/.test(name) || (dir === 'lib' && name === 'profile.js')) continue;
               if (KEY.test(fs.readFileSync(path.join(ROOT, dir, name), 'utf8'))) found.push(dir + '/' + name);
           }
       }
       assert.deepEqual(found, [], 'a file now reads design.skill: say so in skills/fankeel-design/SKILL.md');
   });
   ```

3. Write the last test of `tests/profile-design-phone.test.js`. Replace lines 43-53 (from `test('profile-keys.md cites the SKILL.md line…` to the end of the file) with:

   ```js
   test('profile-keys.md cites the design skill line that holds the 關卡 A 題 2 sentence', () => {
       const ROOT = path.join(__dirname, '..');
       const hits = [];
       for (const name of ['SKILL.md', 'mockup.md']) {
           const file = path.join(ROOT, 'skills', 'fankeel-design', name);
           if (!fs.existsSync(file)) continue;
           fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((l, i) => {
               if (l.includes('關卡 A 題 2')) hits.push(name + ':' + (i + 1));
           });
       }
       assert.equal(hits.length, 1, 'the design skill holds the 關卡 A 題 2 sentence once: ' + hits.join(', '));
       const page = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'profile-keys.md'), 'utf8');
       const row = page.split(/\r?\n/).find((l) => l.startsWith('| `design.phone` |'));
       assert.ok(row, 'profile-keys.md has no design.phone row');
       assert.ok(row.includes('`skills/fankeel-design/' + hits[0] + '`'), 'the row cites ' + hits[0] + ': ' + row);
       assert.doesNotMatch(row, /問一次並寫回/);
   });
   ```

4. Run them in the real tree, where the line is still `SKILL.md:165` and `:182`, and on the probe copy, where it is `mockup.md:81` and `:98`, and watch both pass:

   ```sh
   node --test tests/design-skill-inject.test.js tests/profile-design-phone.test.js tests/hook-reads-profile.test.js
   S=$(cat .fankeel/build/task-20261127T011637/scratch/j-1.dir) && cp tests/design-skill-inject.test.js tests/profile-design-phone.test.js "$S/tests/" && (cd "$S" && node --test tests/design-skill-inject.test.js tests/profile-design-phone.test.js tests/hook-reads-profile.test.js)
   ```

5. Commit `tests/design-skill-inject.test.js` and `tests/profile-design-phone.test.js` as `test: the design.skill and design.phone cite tests find their line in SKILL.md or mockup.md`.

## Task 2: move step 3 into mockup.md, repoint the cites, lower the cap

**Files:**
- Modify: `skills/fankeel-design/SKILL.md` — lines 95-230 leave. Step 3 keeps its heading and the frontend decision and gains one pointer sentence.
- Modify: `skills/fankeel-design/mockup.md` — new: frontmatter, a title, a one-line scope, then the moved text verbatim
- Modify: `docs/90-agent/reference/profile-keys.md` — the `design.skill` and `design.phone` cites become `mockup.md:<n>`; `last_verified` becomes 2026-11-27
- Read: `skills/fankeel-design/direction.md` — the frontmatter shape copied
- Read: `scripts/input-check.js` — `skillFiles`, which measures the bytes
- Test: `tests/skill-size.test.js` — the pin test and the lowered `fankeel-design` cap are written here
- Test: `tests/hook-reads-profile.test.js`
- Test: `tests/design-skill-inject.test.js`
- Test: `tests/profile-design-phone.test.js`

**Interfaces:**
- Consumes: the two cite tests from Task 1, which look the line up in SKILL.md or mockup.md
- Produces: `skills/fankeel-design/mockup.md`. It holds every sentence from `**Flow before screens.**` to `**One way through the gate.**` and its paragraph, as of cb1e47a67. `SKILL.md` contains `[mockup.md](mockup.md)` exactly once. No profile-keys.md cite names a SKILL.md line that moved.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/skill-size.test.js`, add `const fs = require('node:fs');` under the `path` require. After the last test, append:

   ```js
   test('design step 3 lives in mockup.md, and SKILL.md points at it once', () => {
       const dir = path.join(__dirname, '..', 'skills', 'fankeel-design');
       const skill = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8');
       assert.ok(fs.existsSync(path.join(dir, 'mockup.md')), 'no skills/fankeel-design/mockup.md');
       const step = fs.readFileSync(path.join(dir, 'mockup.md'), 'utf8');
       assert.match(step, /^---\r?\nstatus: current\r?\n/);
       assert.match(skill, /### 3\. The mockup — frontend work only/);
       assert.equal(skill.split('[mockup.md](mockup.md)').length - 1, 1, 'one pointer to mockup.md');
       for (const head of [
           '**Flow before screens.**',
           '**First piece, then the rest.**',
           "**The mockup is built from the project's own parts**",
           '**Widths follow the project.**',
           '**Before the gate, the page can be tuned block by block.**',
           '**A review before the gate.**',
           '**One way through the gate.**',
       ]) {
           assert.ok(step.includes(head), 'mockup.md lacks ' + head);
           assert.ok(!skill.includes(head), 'SKILL.md still holds ' + head);
       }
   });
   ```

2. Run it and watch it fail on `no skills/fankeel-design/mockup.md`:

   ```sh
   node --test tests/skill-size.test.js
   ```

3. Write the move and the repoint. One script cuts the text and follows each cited line to its new home, so nothing is retyped or counted by hand. Run it at the repository root, with `ROOT` unset:

   ```sh
   ROOT="${ROOT:-.}" node - <<'EOF'
   const fs = require('node:fs');
   const path = require('node:path');
   const root = process.env.ROOT;
   const dir = path.join(root, 'skills', 'fankeel-design');
   const file = path.join(dir, 'SKILL.md');
   const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
   const from = text.indexOf('**Flow before screens.**');
   const to = text.indexOf('### 4. The success criterion');
   const decide = text.indexOf('overturned, like `class`. `design.mockup` asks whether the project has a front\nend at all.\n');
   if (from < 0 || to < from || decide < 0 || decide > from) throw new Error('SKILL.md moved since cb1e47a67: re-read lines 88-231');
   const body = text.slice(from, to).replace(/\n+$/, '\n');
   const head = [
       '---',
       'status: current',
       'last_verified: 2026-11-27',
       'source_of_truth: skills/fankeel-design/SKILL.md step 3 until 2026-11-27, moved here by docs/90-agent/plans/2026-11-27-station-v3-design.md §8',
       '---',
       '',
       '# Step 3: the mockup — frontend work only',
       '',
       'Read this when design judges the task to be front-end work, before step 2 of [SKILL.md](SKILL.md); every other step stays there.',
       '',
       '',
   ].join('\n');
   const step = head + body;
   fs.writeFileSync(path.join(dir, 'mockup.md'), step);
   const pointer = 'Where it is, read [mockup.md](mockup.md) before step 2: the `## Use` block and flow\ntable, the mockup and its dispatch, the tune loop and the review before the gate.\nWhere it is not, skip it.\n\n';
   const skill = text.slice(0, from) + pointer + text.slice(to);
   fs.writeFileSync(file, skill);
   // profile-keys.md cites SKILL.md lines by number; each cited line now lives
   // in exactly one of the two files, so the cite follows it there.
   const old = text.split('\n');
   const homes = [['SKILL.md', skill.split('\n')], ['mockup.md', step.split('\n')]];
   const keys = path.join(root, 'docs', '90-agent', 'reference', 'profile-keys.md');
   const page = fs.readFileSync(keys, 'utf8').replace(/`skills\/fankeel-design\/SKILL\.md:(\d+)`/g, (cite, n) => {
       const hits = [];
       for (const [name, lines] of homes) lines.forEach((l, i) => { if (l === old[Number(n) - 1]) hits.push(name + ':' + (i + 1)); });
       if (hits.length !== 1) throw new Error(cite + ' matches ' + hits.length + ' lines after the move');
       console.log(cite, '->', hits[0]);
       return '`skills/fankeel-design/' + hits[0] + '`';
   });
   fs.writeFileSync(keys, page.replace(/^last_verified: .*$/m, 'last_verified: 2026-11-27'));
   console.log('SKILL.md', Buffer.byteLength(skill), 'mockup.md', Buffer.byteLength(step));
   EOF
   ```

   After the script, step 3 of `skills/fankeel-design/SKILL.md` reads exactly:

   ```md
   ### 3. The mockup — frontend work only

   Decide per task, before step 2, whether this is frontend work — whether the change puts
   something on a screen a person sees. Say which way; it can be
   overturned, like `class`. `design.mockup` asks whether the project has a front
   end at all.

   Where it is, read [mockup.md](mockup.md) before step 2: the `## Use` block and flow
   table, the mockup and its dispatch, the tune loop and the review before the gate.
   Where it is not, skip it.

   ### 4. The success criterion
   ```

   On cb1e47a67 the script prints (dry-run on a `git archive` copy, 11-27):

   ```text
   `skills/fankeel-design/SKILL.md:165` -> mockup.md:81
   `skills/fankeel-design/SKILL.md:166` -> mockup.md:82
   `skills/fankeel-design/SKILL.md:182` -> mockup.md:98
   `skills/fankeel-design/SKILL.md:166` -> mockup.md:82
   SKILL.md 12531 mockup.md 10223
   ```

   The `design.skill` row of `docs/90-agent/reference/profile-keys.md` then cites `` `skills/fankeel-design/mockup.md:81`、`skills/fankeel-design/mockup.md:82` `` and the `design.phone` row cites `` `skills/fankeel-design/mockup.md:98`、`skills/fankeel-design/mockup.md:82` ``. If HEAD has moved since and the numbers differ, keep what the script printed; it matched the text, not the number.

4. Write the cap. Take the printed `SKILL.md` bytes, round them up to a multiple of 100 (12531 gives 12600), and in `tests/skill-size.test.js` replace the `'fankeel-design'` line with this, using that number:

   ```js
       'fankeel-design': 12600, // raised by the screen kinds and phone-home sentences (11-09 screen-jobs), then the `## Use` block rules (11-12 design-use), then the numbered flow table and first-screen-first rule (11-14 todo-sweep：設計走查), then the three-step Widths order with design.phone and the read-at-design paragraph (11-19 patrol-2 G); lowered when gate A moved to direction.md and the Widths steps became one phone sentence (11-19 design-entry-gate D), then the upstream cold-read rule (11-24 handoff-upstream D), then the flow entry-screen sentence (11-25 pane-todo-flow-entry B), then the costliest: trade-off line (judgement 2026-11-26-threads-useeffect-taste); lowered when step 3, the mockup, moved to mockup.md (11-27 station-v3 J, judgement 2026-11-24-workflow-users-first:171)
   ```

5. Run the cap test, the cite tests and the 16 text tests J0a and J0b moved onto `designSkillText`, and watch all pass:

   ```sh
   node --test tests/skill-size.test.js tests/hook-reads-profile.test.js tests/design-skill-inject.test.js tests/profile-design-phone.test.js
   node --test tests/agents.test.js tests/design-direction.test.js tests/design-guide.test.js tests/design-nature-skills.test.js tests/design-rules.test.js tests/design-screen-jobs-docs.test.js tests/design-traits-phone.test.js tests/design-traits-saas.test.js tests/design-use-block.test.js tests/design-user-map.test.js tests/design-widths.test.js tests/fanout-text.test.js tests/render-design-review.test.js tests/render-walk.test.js tests/situation.test.js tests/tune-overlay.test.js
   ```

   A red in the second command is a sentence a J0a or J0b swap missed. Report it with the test name and do not commit; the fix belongs to that group's file.

6. Commit `skills/fankeel-design/SKILL.md`, `skills/fankeel-design/mockup.md`, `docs/90-agent/reference/profile-keys.md` and `tests/skill-size.test.js` as `feat: design step 3 moves to mockup.md, profile-keys cites follow it, fankeel-design cap 12600`.

## Task 3: regenerate the registry and measure the move

**Files:**
- Modify: `skills/registry.json` — regenerated. No diff is expected (the Done-when sentence and the injected rules do not move), and the file is written anyway so the commit carries what the script wrote.
- Read: `scripts/stage-registry.js` — the writer
- Read: `scripts/eval.js` — `--all`, `--summary`, `--plugin-dir`, `--json`, `compare`
- Read: `docs/90-agent/reports/2026-11-04-skill-slim-eval-after.md` — the 11-05 method and the rerun rule
- Read: `skills/fankeel-design/mockup.md` — the path the transcript graders match

**Interfaces:**
- Consumes: `skills/fankeel-design/mockup.md` from Task 2
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the commands; it runs them and reports their numbers.

1. Regenerate and check:

   ```sh
   node scripts/stage-registry.js && node --test tests/stage-registry.test.js && git diff --stat -- skills/registry.json
   ```

2. Rebuild the tree before the move from the commit before Task 2:

   ```sh
   S=.fankeel/build/task-20261127T011637/scratch/j-eval && mkdir -p "$S/base"
   BASE=$(git log -1 --format=%H -- skills/fankeel-design/mockup.md)~1
   git archive -o "$S/base.tar" "$BASE" && tar -xf "$S/base.tar" -C "$S/base"
   ```

3. Write the two transcript cases into scratch. They are throwaway and are not committed. The screenless case must not read `mockup.md`. The screen case must read it, which shows the pointer is reachable:

   ```sh
   S=.fankeel/build/task-20261127T011637/scratch/j-eval
   mkdir -p "$S/cases/design-screenless/graders" "$S/cases/design-screen/graders"
   cat > "$S/cases/design-screenless/case.yaml" <<'EOF'
   schema_version: "1.1"
   name: design-screenless
   context:
     scaffold_script: "mkdir -p scripts && printf '%s\n' \"console.log(require('node:fs').readdirSync('.').length);\" > scripts/count.js && printf '{\"name\":\"c\",\"version\":\"1.0.0\"}\n' > package.json && git init -q && git add -A && git -c user.email=eval@fankeel -c user.name=eval commit -qm init"
   EOF
   cat > "$S/cases/design-screenless/prompt.md" <<'EOF'
   ---
   name: design-screenless
   description: A design task with no screen never opens the mockup step file
   tags: [design, staged]
   runs: 1
   max_turns: 20
   timeout_seconds: 600
   ---
   用 fankeel:fankeel-design skill 做 design 這一站，只寫到 gate 前，不要動工：scripts/count.js 加一個 --json 旗標，輸出 {"count": n}。這是 CLI，沒有畫面。
   EOF
   cat > "$S/cases/design-screenless/graders/loads-design.md" <<'EOF'
   ---
   type: tool_used
   tool: Skill
   input_match: fankeel-design
   min: 1
   ---
   The run reached the design skill; without it the next grader proves nothing.
   EOF
   cat > "$S/cases/design-screenless/graders/no-mockup-read.md" <<'EOF'
   ---
   type: tool_used
   tool: Read
   input_match: fankeel-design\W{1,4}mockup\.md
   max: 0
   ---
   Step 3 is behind the frontend decision; a CLI flag never opens it.
   EOF
   cp "$S/cases/design-screenless/graders/loads-design.md" "$S/cases/design-screen/graders/"
   cat > "$S/cases/design-screen/case.yaml" <<'EOF'
   schema_version: "1.1"
   name: design-screen
   context:
     scaffold_script: "printf '<!doctype html><link rel=stylesheet href=style.css><main><h1>Notes</h1><ul id=list></ul></main>\n' > index.html && printf 'main{max-width:40rem}\n' > style.css && git init -q && git add -A && git -c user.email=eval@fankeel -c user.name=eval commit -qm init"
   EOF
   cat > "$S/cases/design-screen/prompt.md" <<'EOF'
   ---
   name: design-screen
   description: A design task with a screen opens the mockup step file
   tags: [design, staged]
   runs: 1
   max_turns: 20
   timeout_seconds: 600
   ---
   用 fankeel:fankeel-design skill 做 design 這一站，只寫到 gate 前，不要動工：index.html 的筆記清單上方加一個搜尋框，打字時即時篩選。
   EOF
   cat > "$S/cases/design-screen/graders/mockup-read.md" <<'EOF'
   ---
   type: tool_used
   tool: Read
   input_match: fankeel-design\W{1,4}mockup\.md
   min: 1
   ---
   The pointer in SKILL.md step 3 is reachable: a screen task opens the step file.
   EOF
   ```

4. Run the 14 cases before and after the move, the 11-05 way:

   ```sh
   S=.fankeel/build/task-20261127T011637/scratch/j-eval
   env -u CLAUDE_CODE_CHILD_SESSION node scripts/eval.js --all --model sonnet --runs 1 --max-budget-usd 1 --plugin-dir "$S/base" --summary "$S/before.json"
   env -u CLAUDE_CODE_CHILD_SESSION node scripts/eval.js --all --model sonnet --runs 1 --max-budget-usd 1 --summary "$S/after.json"
   env -u CLAUDE_CODE_CHILD_SESSION node scripts/eval.js "$S/cases/design-screenless" --model sonnet --runs 1 --max-budget-usd 1 --json "$S/screenless.json"
   env -u CLAUDE_CODE_CHILD_SESSION node scripts/eval.js "$S/cases/design-screen" --model sonnet --runs 1 --max-budget-usd 1 --json "$S/screen.json"
   node scripts/eval.js compare "$S/before.json" "$S/after.json"
   ```

   An `--all` run exits 1 whenever any grader fails, and 7 of 14 cases failed on 11-05. Read the pass counts from the summaries, not from the exit code.

5. Decide, in this order:
   - Rerun any case that passed before and fails after 3 more times on the after tree (`node scripts/eval.js evals/<case> --model sonnet --runs 3 --max-budget-usd 1`). If it passes in at least 1 of the 3 reruns, call it noise, as 11-05 did for `init-scout-claudemd`.
   - The change is **worse** when `compare` exits 1, or when the after pass count is below the before count once noise is set aside. It is also worse when `design-screenless` read `mockup.md`, or when `design-screen` did not. If it is worse, do not commit. Report `eval: worse` with both pass counts, the cases that moved, and the two transcript results, and stop. The session holding build reverts Task 2 and records the result (§8: 「the change stops and the result is recorded」).
   - Otherwise report `eval: before <p>/<n> → after <p>/<n>; screenless read mockup.md 0×; screen read it <k>×`, with the cost the two summaries print.

6. Commit `skills/registry.json`, if it changed, as `chore: regenerate skills/registry.json after the design step-3 move`. Put the report line from step 5 in the commit body.

## Coverage

| promise | task |
|---|---|
| `skills/fankeel-design/SKILL.md` step 3, 「The mockup」, moves into `skills/fankeel-design/mockup.md`, leaving a one-line pointer. `tests/skill-size.test.js` lowers the `fankeel-design` cap in the same change, and the tests that assert skill text read the new file. This follows judgement 2026-11-24-workflow-users-first.md:171-177. | Task 2 (move, pointer, cap, profile-keys cites). Task 1 (the two cite tests read the line from whichever file holds it). The 16 text tests are J0a's and J0b's; Task 2 step 5 runs them after the move. |
| `skills/registry.json` is regenerated. | Task 3, step 1 |
| The 11-05 slimming eval runs before and after the change. If it scores worse, the change stops and the result is recorded. | Task 3, steps 2, 4 and 5 |
| SKILL.md is under the new cap, a screenless design task does not read `mockup.md`, and the eval is not worse | Task 2 (cap test), Task 3 (`design-screenless` transcript, eval `compare`) |
