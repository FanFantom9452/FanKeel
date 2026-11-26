---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 — group F memory Implementation Plan

**Goal:** close compact-9 and dedup-1's two open items: the compaction instructions keep the user's corrections, the rule-text duplicate list stops listing module imports and every remaining pair is judged, and the slimmer compares each memory with the plugin.
**Architecture:** three small changes to existing files. `hooks/compact.ts` `instructionsFor` gains three retain lines after one measurement; `scripts/memory-check.js` `paragraphs()` stops reading `require`/`import` lines as rule text, then each pair `--rules` still lists is judged with `--judged`; `agents/fankeel-slimmer.md` gains one memory-vs-plugin step with three labels.
**Tech Stack:** Node >=22.13 (`package.json` `engines`), `node:test`, no dependencies; `hooks/compact.ts` is loaded by Node's type stripping in the test (`tests/compact.test.js:10-12`), so only erasable TypeScript.
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md)
**Planned at:** eb7009bb5

## Global Constraints

- No dependency may be added: `package.json` has no `dependencies` key; `engines.node` is `>=22.13`.
- CommonJS with `'use strict';` in `scripts/` and `tests/`; `scripts/memory-check.js` indents 4 spaces, `tests/memory-check.test.js` 2 spaces, `tests/compact.test.js` 4 spaces — keep each file's own.
- `hooks/compact.ts` cannot `require` `lib/` (`hooks/compact.ts:7`); it is erasable TypeScript only (no `enum`, no `namespace`), because `tests/compact.test.js:12` imports the very file.
- `tests/compact.test.js:289-294` pins `instructionsFor`'s design.md/context.md line and that its **last** line is `- the plugin scripts live under F:/plugin/scripts`; new lines go above that.
- `scripts/memory-check.js` `--rules` lists and never fails (`:97-105`, `tests/memory-check.test.js:352-367` asserts exit 0); `RULE_CAP` stays 12 and `RULE_SIMILAR` 0.6 (`:110-111`).
- A judged pair is keyed on both paragraphs' file and text (`pairKey`, `scripts/memory-check.js:179-182`): editing a paragraph re-opens its pair, so judging runs after every text edit in this group.
- The Class/Route table is copied on purpose into three files and held to `lib/stages.js` `CLASSES` by `tests/route.test.js:246-282` ("Duplication is the right answer here and a check is what makes it safe"); it is judged, not merged.
- The slimmer's `needs approval:` lines must stay the shape `scripts/rejected.js:35` `APPROVAL` reads: `needs approval: <merge|delete|correct> <path>[, <path>] — <reason>`; `tests/rejected.test.js:154-162` asserts the three shapes in `## Return`. `tests/agents.test.js:491-504` and `tests/memory-rules.test.js:14-23` pin other slimmer sentences — leave them word for word.
- The slimmer may run only `input-check.js`, `memory-check.js` and read-only `git` (`agents/fankeel-slimmer.md:92-93`); the new step uses Read and Grep only.
- An implementer runs only its own test file: `node --test tests/<file>.test.js`. The parent runs `node scripts/suite.js --fast` before committing the group.
- Commit subjects are `fix: …` / `feat: …` (`git log`, e.g. `3a67f25b9`, `a6f99d755`). No version bump inside the group: land bumps it (`scripts/version.js`).
- TODO entries compact-9 and dedup-1 are closed through `record.js write` at land, never by editing `docs/90-agent/todo/*.md` (index, line 41).
- Temp files go under `.fankeel/build/task-20261126T085711/scratch/`, never the system temp.

## Risks

- No summary on disk is known to come from the hook's own instructions — Task 1 — a probe at plan time (2026-11-26) read all 99 compaction summaries under `C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl`: every one is `trigger: auto` at 266k–320k tokens (below `MAIN_AT` 350000), every one carries Claude Code's built-in `4. Errors and fixes:` and `6. All user messages:` sections, and none carries a line of `instructionsFor` (`every task.js call needs`, `scripts live under`). So the built-in prompt keeps user messages, but whether `$.session.compact({ instructions })` (`hooks/compact.ts:143`) appends to or replaces it is still unmeasured. Task 1 step 1 re-checks one session with `scripts/conversation.js`; the three lines go in either way, because they cost nothing if appended and are the only guard if they replace (the deviation from §6's either/or is named in the notes file for the gate).
- `--judged` writes `.fankeel/audit.json`, which is outside this group's `owns` — Task 3 — the notes file asks the plan session to add it; Task 3 step 5 checks `git status --short .fankeel/audit.json` shows only the `judged` array changed.
- The new slimmer paragraph may itself pair with another file at 0.6 — Task 3 — step 4 runs `--rules` after the edit and judges or rewords any pair the step created.
- `skills/fankeel-design/SKILL.md:72` × `agents/fankeel-implementer.md:51` (the "need not exist … already in this repository" ladder, key `284f688613`) is the one pair dedup-1.md:29 says needs a person to confirm is deliberate — Task 3 — judged only on the user's word at the plan gate; without it, left listed and said in the report.

## Task 1: compaction keeps the user's corrections (compact-9)

**Files:**
- Modify: `hooks/compact.ts` — three retain lines and the measurement comment in `instructionsFor`
- Read: `scripts/conversation.js` — the export used to measure; not changed
- Read: `lib/conversation.js` — how a `compact_boundary` and its summary are marked (`:67-69`)
- Test: `tests/compact.test.js`

**Interfaces:**
- Consumes: none
- Produces: `instructionsFor(id: string, entry: Entry, pluginRoot: string): string` — same signature; its lines now include `- every correction the user made, in the user's own words, and the approach it replaced`, `- every approach that failed or that the user turned down, with why, so it is not tried again` and `- when space runs short, keep in this order: user corrections, then errors, then work in progress, then work already done`

**Dispatch:** implementer, sonnet — the plan carries the code and the measurement command; transcription plus one read of an export.

1. Measure one compacted session. Session `c4ec5cd5-2782-4ea0-aa15-30dc1843420d` was compacted three times (2026-11-14T22:38, 2026-11-15T03:09, 06:02):

   ```
   node scripts/conversation.js --session c4ec5cd5-2782-4ea0-aa15-30dc1843420d --out .fankeel/build/task-20261126T085711/scratch/c4ec5cd5.md
   ```

   In the export, pick the last user turn before the 2026-11-15T03:09 compaction that corrects Claude (a "不是", "再問一次", a reversal). Search the summary printed at that compaction for its words under `6. All user messages:`. Write one line to compact-9-measure.md in the task scratch directory (.fankeel/build/task-20261126T085711/scratch/): the user's sentence, whether the summary kept it, and whether the summary holds any line of `instructionsFor` (it held none at plan time). Land quotes this file in compact-9's close record.

2. Write the failing test. In `tests/compact.test.js`, after the test `'the summary is told to keep the design.md and context.md paths'` (`:289-294`), add:

   ```js
   // compact-9 (docs/90-agent/todo/compact-9.md): the cookbook's order — user
   // corrections, then errors, then work in progress, then work done. Whether
   // the engine appends these to its own summary prompt or replaces it is not
   // measured, so the list says it either way.
   test('the summary keeps the user\'s corrections and failed approaches, corrections first', async () => {
       const { instructionsFor } = await load();
       const lines = instructionsFor(ID, live, 'F:/plugin').split('\n');
       const at = (re) => lines.findIndex((l) => re.test(l));
       const correction = at(/^- every correction the user made, in the user's own words, and the approach it replaced$/);
       const failed = at(/^- every approach that failed or that the user turned down, with why, so it is not tried again$/);
       const order = at(/^- when space runs short, keep in this order: user corrections, then errors, then work in progress, then work already done$/);
       assert.ok(correction > 0, lines.join(' | '));
       assert.ok(failed > correction, lines.join(' | '));
       assert.ok(order > failed, lines.join(' | '));
       assert.ok(order < at(/^- the plan file path/), 'the retain order comes before the task bookkeeping');
       assert.equal(lines[lines.length - 1], '- the plugin scripts live under F:/plugin/scripts');
   });
   ```

3. Run it and watch it fail:

   ```
   node --test tests/compact.test.js
   ```

   Expected: the new test fails on `correction > 0`; every other test passes.

4. Write the implementation. In `hooks/compact.ts`, replace the function header comment and opening of `instructionsFor` (`:41-51`) so it reads:

   ```ts
   // compact-9: what a long task loses at compaction is what the user said, not
   // the bookkeeping. Measured 2026-11-26 over the 99 summaries in this
   // project's transcripts: all were Claude Code's own auto compactions, all kept
   // its built-in "4. Errors and fixes" and "6. All user messages" sections, and
   // none held a line of this list — so whether these instructions are appended
   // to that prompt or replace it is unmeasured. The three lines after the class
   // say the cookbook's order (user corrections > errors > work in progress >
   // work done) either way.
   export function instructionsFor(id: string, entry: Entry, pluginRoot: string): string {
     // hooks/gate.js held a question back from a user who is away (awayAt):
     // hooks/inject.js asks it again on the user's next message, from the summary.
     const held = typeof entry.awayAt === 'number'
       ? ['- the question held back while the user was away, word for word with its options: ask it again on the user\'s next message']
       : []
     return [
       'fankeel: this session is running a fankeel task. The summary must keep, word for word:',
       `- session ${id} (every task.js call needs --session ${id})`,
       `- task: ${String(entry.task)}`,
       `- stage: ${String(entry.stage)}, class: ${String(entry.class ?? 'unknown')}`,
       '- every correction the user made, in the user\'s own words, and the approach it replaced',
       '- every approach that failed or that the user turned down, with why, so it is not tried again',
       '- when space runs short, keep in this order: user corrections, then errors, then work in progress, then work already done',
       '- the plan file path, the build group in progress, and every task already recorded complete',
   ```

   The rest of the array (`:53-58`) is unchanged.

5. Run it and watch it pass:

   ```
   node --test tests/compact.test.js
   ```

   Expected: every test passes, the three-retry and away tests included.

6. Commit: `fix: compaction keeps the user's corrections and failed approaches (compact-9)`.

## Task 2: the rule-text list skips module imports

**Files:**
- Modify: `scripts/memory-check.js` — `paragraphs()` code branch skips `require`/`import`/`export … from` lines
- Test: `tests/memory-check.test.js`

**Interfaces:**
- Consumes: none
- Produces: `paragraphs(rel: string, text: string) → { file, line, text }[]` — same signature; in a `.js`/`.cjs`/`.mjs`/`.ts` file a line matching `MODULE` ends the paragraph and contributes no text

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Five of the 19 pairs `--rules` listed at plan time are import lists, not rules: `a9dcb128d5` (hooks/pane-status.ts:6 × hooks/pane-svg.ts:9), `8cebefbf74` (hooks/brief.js:24 × hooks/wake-gate.js:19), `3f529862fe`, `c53fd06caa`, `de4a009be6`. `paragraphs()` joins the string literals of consecutive lines, and a block of require lines is such a block.

1. Write the failing test. In `tests/memory-check.test.js`, after the test `'paragraphs joins the string literals of consecutive hook lines and skips comments'` (`:339-350`), add:

   ```js
   test('paragraphs reads no module specifier as rule text: require, import and export-from lines end a paragraph', () => {
     const text = [
       "const fs = require('node:fs');",
       "const { readObject } = require('../lib/json.js');",
       "const registry = require('../lib/registry.js');",
       "import { str, list, width, cut, WIDE, DIM, minutes, bar, pct } from './pane-bar.ts'",
       "import type { Paint } from './pane-bar.ts'",
       "export { say } from './pane-lang.ts'",
       "const msg = 'The return cap was reached: the agent stopped before its report, ' +",
       "    'so read its transcript rather than dispatching it again.';",
     ].join('\n');
     const out = paragraphs('hooks/h.js', text);
     assert.deepEqual(out.map((p) => p.line), [7]);
     assert.match(out[0].text, /^The return cap was reached: .*dispatching it again\.$/);
   });

   test('scanRules lists no pair for two hooks that import the same modules', () => {
     const root = tmpProject();
     const imports = ['node:fs', 'node:path', '../lib/registry.js', '../lib/hook.js', '../lib/handoff.js', '../lib/json.js', '../lib/usage.js', '../lib/agentfile.js']
       .map((m, i) => 'const m' + i + " = require('" + m + "');").join('\n') + '\n';
     seedRules(root, { 'hooks/a.js': imports, 'hooks/b.js': imports });
     const r = scanRules(root);
     assert.equal(r.paragraphs, 0);
     assert.equal(r.over, 0);
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/memory-check.test.js
   ```

   Expected: both new tests fail — the first finds a paragraph at line 1, the second `r.over` 1.

3. Write the implementation. In `scripts/memory-check.js`, below `const COMMENT = /^\s*(?:\/\/|\/?\*)/;` (`:114`), add:

   ```js
   // A module specifier is a path, not a sentence: on 2026-11-26 five of the 19
   // pairs at 0.6 were two hooks' require or import blocks.
   const MODULE = /^\s*(?:import\s|export\s[^'"`]*\sfrom\s|(?:const|let|var)\s[^=]*=\s*require\()/;
   ```

   and, in `scripts/memory-check.js` `paragraphs()`, change the first line of the code-file loop (`:133`) from `if (COMMENT.test(l)) return flush();` to:

   ```js
               if (COMMENT.test(l) || MODULE.test(l)) return flush();
   ```

4. Run it and watch it pass:

   ```
   node --test tests/memory-check.test.js
   ```

   Expected: every test passes, `'paragraphs joins the string literals of consecutive hook lines and skips comments'` included.

5. Re-measure on this repository and check the five import pairs are gone:

   ```
   node scripts/memory-check.js --rules
   ```

   Expected: the count line reads 14 pairs at or above 0.6 (19 at plan time, less the five), none of `a9dcb128d5`, `8cebefbf74`, `3f529862fe`, `c53fd06caa`, `de4a009be6` listed. If the count differs, write the real count into the `MODULE` comment in place of "five of the 19".

6. Commit: `fix: memory-check --rules reads no require or import line as rule text (dedup-1)`.

## Task 3: the slimmer compares memory with the plugin, and every listed pair is judged

**Files:**
- Modify: `.fankeel/audit.json` — the judged array written by `memory-check.js --judged`
- Modify: `agents/fankeel-slimmer.md` — one memory-vs-plugin step in `## Job`, its two report lines in `## Return`, `last_verified`
- Read: `scripts/rejected.js` — `proposals()` and `APPROVAL` (`:35`), which the new `needs approval: delete` line must parse under
- Read: `scripts/memory-check.js` — `--judged <key> --why <text>` (`:432-440`), run in step 5
- Read: `tests/route.test.js` — `:246-282`, the reason the Class/Route copies stay
- Read: `skills/fankeel/SKILL.md` — `:141-145`, one side of pair `7de0ffeeee`; not changed
- Read: `skills/fankeel-survey/SKILL.md` — `:295-299`, the other side; not changed
- Test: `tests/memory-check.test.js`

**Interfaces:**
- Consumes: `paragraphs(rel, text)` from Task 2, with `MODULE` lines skipped — step 4's pair count depends on it
- Produces: the slimmer return lines `needs approval: delete <path> — absorbed by <path:line>`, `overrides: <path> — <path:line>` and `plugin wrong: <path:line> — <path>`

**Dispatch:** implementer, sonnet — the plan carries the text and every judged reason; transcription plus tests.

1. Write the failing test. In `tests/memory-check.test.js`, at the end of the file, add:

   ```js
   // dedup-1 item 5: one memory at a time against the plugin, three labels.
   test('the slimmer compares each memory with the plugin and labels it absorbed, overridden or wrong', () => {
     const { proposals } = require('../scripts/rejected.js');
     const text = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-slimmer.md'), 'utf8').replace(/\s+/g, ' ');
     const job = text.slice(text.indexOf('## Job'), text.indexOf('## Return'));
     const ret = text.slice(text.indexOf('## Return'), text.indexOf('## Refuse'));
     assert.match(job, /compare each memory file with the plugin, one entry at a time/);
     for (const label of ['`absorbed`', '`overridden`', '`wrong`']) assert.ok(job.includes(label), label);
     assert.ok(job.includes('`needs approval: delete <path> — absorbed by <path:line>`'), 'absorbed shape');
     assert.ok(ret.includes('`overrides: <path> — <path:line>`'), 'overrides shape');
     assert.ok(ret.includes('`plugin wrong: <path:line> — <path>`'), 'plugin wrong shape');
     const got = proposals('needs approval: delete memory/url-own-line.md — absorbed by skills/fankeel/SKILL.md:300');
     assert.deepEqual(got.map((p) => [p.kind, p.target]), [['delete', 'memory/url-own-line.md']]);
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/memory-check.test.js
   ```

   Expected: the new test fails on the `one entry at a time` match.

3. Write the implementation. In `agents/fankeel-slimmer.md`, between the paragraph ending `widening beyond the own project needs the user asked first.` (`:47`) and `Your brief may carry a \`rejected earlier — slimmer\` block` (`:49`), insert:

   ```md
   Then compare each memory file with the plugin, one entry at a time. For the
   rule it states, find the place that says the same thing — `skills/`,
   `agents/`, `hooks/`, `lib/profile.js` `KEYS` or this project's
   `.fankeel/profile.json` — by meaning, not by shared words:
   `memory-check.js --rules` compares only plugin text with itself, and a
   memory and the rule it echoes rarely share their words. Give each entry one
   of three labels, with the `path:line` you read:

   - `absorbed` — the plugin already says it, at least as firmly. List it as
     `needs approval: delete <path> — absorbed by <path:line>`, so its slot
     among the 20 comes back; it counts against the one-third cap below.
   - `overridden` — the plugin's default says otherwise and the memory is the
     user's choice over it, as `inflight` unlimited is over `lib/profile.js`'s
     builtin 8. That is a setting, not a contradiction: report it, and name the
     profile key when one would carry it.
   - `wrong` — the plugin text is what is false. Report it for the session to
     raise with the user; you change neither side.

   An entry with nothing to compare against carries no label.
   ```

   and in `agents/fankeel-slimmer.md` `## Return`, after the sentence ending `` `needs approval: correct <path> — <the line that is false>`. That file is
   not in any diff. `` (`:63-65`), add:

   ```md
   After the `needs approval:` lines, one line per `overridden` entry,
   `overrides: <path> — <path:line>` with the profile key after it when one
   carries the setting, and one per `wrong` entry,
   `plugin wrong: <path:line> — <path>`. Neither is a proposal: no diff, no
   approval, nothing for `rejected.js` to record.
   ```

   and in the frontmatter set `last_verified: 2026-11-26`.

4. Run it and watch it pass, then the neighbours that pin the slimmer's text:

   ```
   node --test tests/memory-check.test.js tests/rejected.test.js tests/agents.test.js tests/memory-rules.test.js
   ```

   Expected: all pass. Then list the pairs again:

   ```
   node scripts/memory-check.js --rules
   ```

   Expected: the 14 keys below, and no pair naming `agents/fankeel-slimmer.md` other than `b0fe65606e`. A new one naming the inserted text is reworded in that text until it drops under 0.6, and step 4 is run again.

5. Judge each remaining pair (this writes the `judged` array of `.fankeel/audit.json`):

   ```
   node scripts/memory-check.js --judged 7de0ffeeee --why "deliberate: the Class/Route table is copied into skills/fankeel and skills/fankeel-survey because each is read alone; tests/route.test.js:246-282 holds every copy to lib/stages.js CLASSES"
   node scripts/memory-check.js --judged 84a8755715 --why "deliberate: the context.md paragraph is in each agent file because a dispatched agent reads only its own file"
   node scripts/memory-check.js --judged 93b129ebc4 --why "deliberate: the context.md paragraph is in each agent file because a dispatched agent reads only its own file"
   node scripts/memory-check.js --judged a5eb9a107c --why "deliberate: the context.md paragraph is in each agent file because a dispatched agent reads only its own file"
   node scripts/memory-check.js --judged 12ae63253f --why "deliberate: the context.md paragraph, reworded for the reader, is in each agent file because a dispatched agent reads only its own file"
   node scripts/memory-check.js --judged 87af4d91c4 --why "deliberate: the context.md paragraph, reworded for the reader, is in each agent file because a dispatched agent reads only its own file"
   node scripts/memory-check.js --judged cdb7485134 --why "deliberate: the context.md paragraph, reworded for the reader, is in each agent file because a dispatched agent reads only its own file"
   node scripts/memory-check.js --judged c9b33a40f6 --why "deliberate: the implementer's copy adds --root <main tree> for its worktree; each agent reads only its own file"
   node scripts/memory-check.js --judged b0fe65606e --why "deliberate: the rejected.js filter/add protocol is said per agent with its own --agent value; each agent reads only its own file"
   node scripts/memory-check.js --judged dfa4dd1c53 --why "deliberate: 'say plainly what you could not check' closes each read-only agent's return contract; each agent reads only its own file"
   node scripts/memory-check.js --judged 0464cdc0d2 --why "only related: the one-line rationale link every stage skill carries, each to its own page"
   node scripts/memory-check.js --judged 2b2b193bae --why "only related: the one-line rationale link every stage skill carries, each to its own page"
   node scripts/memory-check.js --judged 8c626413d7 --why "only related: the one-line rationale link every stage skill carries, each to its own page"
   ```

   Only when the user confirmed it at the plan gate, also:

   ```
   node scripts/memory-check.js --judged 284f688613 --why "deliberate, user confirmed 2026-11-26: the design skill's ladder rules what a design may build, the implementer's what a task's code may add"
   ```

   Each prints `judged: <key>`. A key that prints `no pair <key> at or above 0.6` was changed by an edit this round: run `--rules`, read the new pair, and judge it under the same reason only if both paragraphs still say the same thing.

6. Check what was written, then the list:

   ```
   git status --short .fankeel/audit.json
   git diff .fankeel/audit.json
   node scripts/memory-check.js --rules
   ```

   Expected: the diff adds only entries to `judged`; `--rules` prints `13 judged earlier` (14 with the gate's word) and lists `none`, or only `284f688613` when the user did not confirm it.

7. Commit: `feat: slimmer compares each memory with the plugin; rule-text pairs judged (dedup-1)`.

## Coverage

| promise | task |
|---|---|
| compact-9 「濃縮｜不保留使用者糾正」: measure one compacted session with `scripts/conversation.js`. If a user correction was dropped from the summary, add it to the retain list in `hooks/compact.ts:48-57` with a `tests/compact.test.js` assertion; if it was kept, close as measured, no change. | Task 1 — measured in step 1; the lines go in either way, because the plan-time probe found no summary written under the hook's own instructions (Risks, notes) |
| dedup-1 「規則文字去重｜只比整份記憶檔」: only the two open items — resolve or mark judged the pairs `memory-check.js --rules` lists (19 pairs, 0 judged, e.g. `skills/fankeel/SKILL.md:141` × `skills/fankeel-survey/SKILL.md:295` at 1.00), and add the memory-vs-plugin step (absorbed, overridden, wrong) to `agents/fankeel-slimmer.md`. | Task 2 (five import pairs resolved by the scanner), Task 3 (the slimmer step; the other 14 judged) |
| every closed entry names its commit | land, through `record.js write` (index line 41) — no group task |
