---
status: design-intent
last_verified: 2026-11-17
---

# Gate and stage-agent rules (group S2) Implementation Plan

**Goal:** Three TODO entries from the design's 「15 條小修」 row: the record says when an answer was the gate's own (交棒代答) rather than the user's (answered-by-1); a profile key per stage names the model a stage agent is dispatched on (model-7); and a stage agent's land gate cannot go out until `task.js land` has been run and its `branch:` and `push:` lines are in the report (land-stay-1).
**Architecture:** Task 1 has `hooks/gate.js` write a sidecar file, `<stage>-answer.by.json`, next to the stage's answer file. It gets one entry for each question the hook answered itself, and the entry is removed when that question goes to a person. `lib/stages.js` tells reports to word an answer by that mark. Task 2 adds seven `stage.model.<stage>` rows to `lib/profile.js` `KEYS`, and `lib/stages.js` `controlRules` passes the configured model on the brain dispatch line. Task 3 has `scripts/task.js` `cmdLand` always print a `push:` line under `branch:`, and has `hooks/gate.js` refuse a controlled land gate while the session has no land record, or while the report is missing either line. `skills/fankeel-land/SKILL.md` tells the stage agent to run `task.js land stay` itself.
**Tech Stack:** Node `>=22.13` (`package.json` `engines`), `node:test`, no runtime dependencies (root `package.json` has no `dependencies`).
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

Index: [2026-11-17-station-react-index.md](2026-11-17-station-react-index.md), row `S2 rules`. The TODO entries are `docs/90-agent/todo/answered-by-1.md`, `docs/90-agent/todo/model-7.md` and `docs/90-agent/todo/land-stay-1.md`. The user's rulings are in `.fankeel/build/task-20261116T163417/survey-answer.md`: model-7 gets one profile key per stage, and land-stay-1 is enforced by script. This group runs after S1, because it calls `lib/handoff.js` `answerPath` and `writeAnswer`, and S1 changes `dirFor`. No task here closes a TODO entry, because land does that.

## Global Constraints

- Tests: `node --test tests/<file>`. The full suite is `npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`. The fast suite skips `@slow` (`package.json` `test:fast`). An implementer runs only its own test file.
- Every exported name needs an importer, and a name only a test reaches counts as imported (`tests/source.test.js`). A new test file has to be staged (`git add`) before `tests/source.test.js` can see it (CONTRIBUTING.md, Tests row). No task here adds an export.
- `lib/` never requires `scripts/` or `hooks/` (CONTRIBUTING.md, Core logic row). Every hook exits `0` on every path, including on its own errors (CONTRIBUTING.md, Hooks row). New code in `hooks/gate.js` therefore sits inside `try { … } catch (e) { /* housekeeping */ }`, as its neighbours do.
- The controller's injected block is capped at 2400 characters, measured at a reference plugin root (`tests/render.test.js:812-828`, `tests/reference-size.js`). The controlled build block was 2314 of 2400 when `lib/stages.js:841` was written. The pre-answer and handover paragraphs are printed once by `task.js` and are not part of that block (`tests/stages-preanswer.test.js:3-6`), so text added to them does not count toward the cap.
- Pinned text that must survive unchanged: `tests/stages.test.js:1059-1071` (with `stage.agents` alone, survey, design and plan carry `` `model: opus` `` and the other four `no model`), `tests/skill-branch.test.js:16-37` (the 「Off the base with no worktree」 paragraph and the two `push: ask` sentences of `skills/fankeel-land/SKILL.md`, verbatim), and `tests/task-land-stay.test.js:106` (no `push: ask` line under the built-in `3d,100`).
- `WIZARD_KEYS` is every `KEYS` row with a non-empty `values` or a `slider` (`lib/profile.js:157`, `tests/profile.test.js:523`). A free-text key sets `values: []` and a `free` line (`tests/profile-remote.test.js:39`).
- `docs/01-guide/profile.md` must equal what `node scripts/profile-table.js` regenerates from `KEYS` (`tests/profile-table.test.js:13`). The index gives that page to this group (row `S2 rules`), so Task 2 regenerates it after adding its keys.
- `READ_CAP` is 1500 lines and `FILE_CAP` is 3 `Modify:` files per task (`lib/plantasks.js`). `scripts/task.js` has 2210 lines, so it is modified by range.
- `lib/handoff.js` is read only, through the index's last 共用介面 row: S2 calls the existing `writeAnswer(file, text)` (`lib/handoff.js:793`) and the answer-file path function `answerPath(root, data, stage, lap)` (`lib/handoff.js:124`), and changes nothing in that file.
- The version moves only through `scripts/version.js`, at land, not in any task here. Write CJK directly in files.

## Risks

- S1 renames the build directory `dirFor` returns (`lib/handoff.js:44`). A test that hard-codes `.fankeel/build/task-20260919T093012/` would point at the wrong place after S1 lands. This hits Tasks 1 and 3. Their tests compute every path through `answerPath` and `handoffPath` on the seeded record, and never type the directory.
- `hooks/resume.js`, which is not in this row's `owns`, writes `<stage>-answer.md` in PostToolUse from `tool_response`. It runs after `hooks/gate.js` has answered, so a mark that `hooks/gate.js` wrote inside the answer file would be overwritten. It also writes nothing for an in-stage question, which does not match the handoff's gate (`hooks/resume.js:213`). That is why Task 1 marks the answer in a sidecar, `<stage>-answer.by.json`, next to the answer file, the same way `hooks/resume.js:197` writes `-answer.miss.json`. This hits Task 1. Its test asserts the sidecar, not the answer file.
- Task 2 adds seven `KEYS` rows, so `tests/profile-table.test.js` goes red until `docs/01-guide/profile.md` is regenerated with `node scripts/profile-table.js`. This hits Task 2. It runs the script right after the keys, and runs that test with its own.
- `docs/01-guide/profile.md` cites `assets/station/settings-page.js` twice (`:83` and `:118`), and group X deletes that file. The quick setup's `ctx` question and its `AUTHOR` fallback move to J2's `ProfileSetup` (index 共用介面, `station-ui/src/components/ProfileSetup.tsx`). This hits Task 2. It repoints both citations at that file without a line number, so the sentences stay true whichever of S2 and J2 lands first.
- With a `stage.model.<stage>` key set, the dispatch line grows by up to 7 characters (`no model.` becomes `` `model: sonnet`. ``). This hits Task 2. Its test sets all seven keys to `sonnet` and measures every controlled block under the 2400 cap.
- The TODO's done condition for model-7 is that the brain's transcript carries the configured model. A unit test can only reach the dispatch line the controller copies. This hits Task 2. Its test asserts that line, and the transcript check is left for a real run (see Coverage).
- Task 3 adds a refusal to the controlled path of `hooks/gate.js`. `tests/gate.test.js:927` seeds a land stage only with `stage.agents: survey`, which is uncontrolled. No other test found through `hooks/gate.js` asks a controlled land gate. This hits Task 3. It runs `node --test tests/gate.test.js tests/await.test.js tests/gate-handover.test.js` after the change.
- Tasks 1 and 3 both modify `hooks/gate.js`, and Tasks 1 and 2 both modify `lib/stages.js`. Task 1 goes first, and Tasks 2 and 3 can then run at once.

## Task 1: The gate's own answers are marked 交棒代答

**Files:**
- Modify: `hooks/gate.js:320-432` — `answeredByPath`, `answeredBy` and `markAnswered` before `emit`. One call in `emit` once `answers` is known.
- Modify: `lib/stages.js:670-700` — the `ANSWERED_BY` sentence, appended to `HANDOVER_ASK` and put inside `PREANSWER_HOLD` before its last sentence.
- Read: `lib/handoff.js` — `answerPath` (`:124`) and `writeAnswer` (`:793`), both already imported at `hooks/gate.js:64`.
- Read: `lib/registry.js` — `handedOver` (`:942`).
- Read: `lib/plain.js` — `stripPlain`, already imported at `hooks/gate.js:66`.
- Test: `tests/gate-handover-mark.test.js`

**Interfaces:**
- Consumes: `answerPath(root, data, stage, lap) → string | null`; `writeAnswer(file, text) → void` (`lib/handoff.js`).
- Produces: the file `<dir>/<stage>[-<lap>]-answer.by.json`, beside `answerPath(root, mine, mine.stage)`, holding `{ "answers": [{ "question": string, "answer": string, "answeredBy": "handover" | "away" | "preanswer", "at": number }] }`. It has one entry per question `hooks/gate.js` answered itself at that stage and lap. A question that goes to a person takes its entry out, and the file is removed when no entry is left. The rule text is `ANSWERED_BY`, inside the strings `preanswerRule` returns.

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

   In `tests/gate-handover-mark.test.js`, write:

   ```js
   'use strict';

   // answered-by-1: an answer hooks/gate.js takes itself is marked beside the
   // stage's answer file, and one a person gives is not.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');
   const registry = require('../lib/registry.js');
   const { answerPath } = require('../lib/handoff.js');
   const { preanswerRule } = require('../lib/stages.js');

   const SID = 'aaaaaaaa-0000-4000-8000-000000000002';
   function seed(over) {
       const root = tmp('fankeel-gate-mark-');
       fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
       fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
           task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
           started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
           handoverAt: '2026-11-11T03:00:00.000Z', preanswer: { answers: { build: 'Recommended' }, stops: ['push'], at: 1 },
       }, over)) + '\n');
       return root;
   }
   const q = (labels) => [{ question: '用哪個 port？', header: 'port', multiSelect: false, options: labels.map((label) => ({ label, description: 'd' })) }];
   function ask(root, questions) {
       const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
           input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions } }),
           encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
       }).trim();
       return out ? JSON.parse(out) : {};
   }
   const markOf = (root) => {
       const file = answerPath(root, registry.readSession(root, SID), 'build').replace(/-answer\.md$/, '-answer.by.json');
       return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
   };

   test('after the handover, an in-stage question the gate answers is marked handover', () => {
       const root = seed({});
       const out = ask(root, q(['3000 (Recommended)', '8080'])).hookSpecificOutput;
       assert.equal(out.permissionDecision, 'allow');
       const mark = markOf(root);
       assert.equal(mark.answers.length, 1);
       assert.deepEqual([mark.answers[0].question, mark.answers[0].answer, mark.answers[0].answeredBy], ['用哪個 port？', '3000 (Recommended)', 'handover']);
       assert.ok(Number.isFinite(mark.answers[0].at));
   });

   test('away, the same answer is marked away', () => {
       const root = seed({ handoverAt: undefined, leavingAt: Date.now() });
       ask(root, q(['3000 (Recommended)', '8080']));
       assert.equal(markOf(root).answers[0].answeredBy, 'away');
   });

   test('a question that goes to the person takes its entry out, and leaves no file behind', () => {
       const root = seed({});
       ask(root, q(['3000 (Recommended)', '8080']));
       assert.ok(markOf(root));
       const out = ask(root, q(['3000', '8080'])).hookSpecificOutput;
       assert.ok(!out || !out.updatedInput || !out.updatedInput.answers, 'asked, not answered');
       assert.equal(markOf(root), null);
   });

   test('with no handover and no away, a person\'s answer is never marked', () => {
       const root = seed({ handoverAt: undefined, preanswer: undefined });
       ask(root, q(['3000 (Recommended)', '8080']));
       assert.equal(markOf(root), null);
   });

   test('the pre-answer and handover rules word an answer by its mark', () => {
       const FULL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
       const hold = preanswerRule({ stage: 'verify', route: FULL, preanswer: { answers: { verify: 'Recommended' }, stops: [], at: 1 } });
       const hand = preanswerRule({ stage: 'plan', route: FULL });
       for (const rule of [hold, hand]) {
           assert.ok(rule.includes('`<stage>-answer.by.json`'), rule);
           assert.ok(rule.includes('交棒代答'), rule);
           assert.ok(rule.includes('你選了'), rule);
       }
       assert.ok(hold.endsWith('Under a stage agent, put this paragraph in its prompt.'), 'the stage-agent sentence stays last');
   });
   ```

2. Run `node --test tests/gate-handover-mark.test.js` and confirm the first four tests and the last one fail. No sidecar exists yet, and the rules do not name it.

3. Write the rule text.

   In `lib/stages.js`, directly above `const HANDOVER_ASK` (`:675`), add:

   ```js
   // answered-by-1: hooks/gate.js marks the answers it takes itself beside the
   // stage's answer file; a report words each cited answer by that mark.
   const ANSWERED_BY = ' Who answered: hooks/gate.js writes `<stage>-answer.by.json` beside the stage\'s answer file, one entry per question it answered itself (`answeredBy`: `handover`, `away` or `preanswer`), and takes the entry out when the question goes to the user. A report, a gate\'s plain lines, a `todo.js new` body or a 收工清單 note citing an answer with an entry writes 交棒代答 (`away`: 離開時代答; `preanswer`: 預答) and the option taken; with no entry the user answered, and it writes 你選了 — never 使用者答覆 for an answer the gate took.';
   ```

   In `lib/stages.js`, at the end of the `HANDOVER_ASK` string (`:675`), replace the closing `No other question about it.';` with:

   ```js
   No other question about it.' + ANSWERED_BY;
   ```

   In `lib/stages.js`, at the end of the `PREANSWER_HOLD` string (`:676`), replace the closing `carry on. Under a stage agent, put this paragraph in its prompt.';` with:

   ```js
   carry on.' + ANSWERED_BY + ' Under a stage agent, put this paragraph in its prompt.';
   ```

4. Write the mark.

   In `hooks/gate.js`, directly above the comment block that opens `// What this hook has to say, once the station has had its chance.` (`:330`), add:

   ```js
   // answered-by-1: beside the stage's answer file, one entry per question this
   // hook answered itself — hooks/resume.js writes the answer file after this
   // hook and from the tool's response, so the mark cannot live inside it. A
   // question that goes to a person takes its entry out: an answer with no
   // entry is the user's.
   function answeredByPath(root, mine) {
       const file = answerPath(root, mine, mine.stage);
       return file ? file.replace(/-answer\.md$/, '-answer.by.json') : null;
   }
   function answeredBy(mine) {
       return registry.handedOver(mine) ? 'handover' : awayInForce(mine) ? 'away' : 'preanswer';
   }
   function markAnswered(root, mine, questions, by, label) {
       const file = answeredByPath(root, mine);
       if (!file) return;
       const asked = (Array.isArray(questions) ? questions : []).map((q) => stripPlain(String((q && q.question) || '')));
       let list = [];
       try {
           const got = JSON.parse(fs.readFileSync(file, 'utf8'));
           if (got && Array.isArray(got.answers)) list = got.answers;
       } catch (e) { /* none yet */ }
       const kept = list.filter((a) => a && !asked.includes(a.question));
       if (by) kept.push(...asked.map((question) => ({ question, answer: String(label), answeredBy: by, at: Date.now() })));
       if (!kept.length) {
           try { fs.unlinkSync(file); } catch (e) { /* none there */ }
           return;
       }
       writeAnswer(file, JSON.stringify({ answers: kept }, null, 2) + '\n');
   }
   ```

   In `hooks/gate.js`, in `emit`, directly after the `} else if (!handed) { … stationAnswers … }` block closes (`:401`) and before the `// \`gate.away\`:` comment, add:

   ```js
       // answered-by-1: the pre-answer or the handover took it — marked; the
       // station or the terminal is a person — any old entry for it goes.
       try {
           const took = pre || handed;
           markAnswered(root, mine, final, took ? answeredBy(mine) : null, took ? took.label : null);
       } catch (e) { /* housekeeping: the answer still goes out */ }
   ```

5. Run `node --test tests/gate-handover-mark.test.js tests/gate-handover.test.js tests/stages-preanswer.test.js` and confirm all three pass.

6. Commit: `git add tests/gate-handover-mark.test.js hooks/gate.js lib/stages.js` then `git commit -m "fix(gate): mark answers the gate took itself (answered-by-1)"`.

## Task 2: A profile key per stage names the stage agent's model

**Files:**
- Modify: `lib/profile.js:85-595` — seven `stage.model.<stage>` rows right after `stage.agents` (`:91`), `parseStageModel` after `parseModelName` (`:368-373`), and its branch in `parseValue` (`:556-592`).
- Modify: `lib/stages.js:835-870` — `brainModel(stage, values)` above `controlRules` (`:842`), and the dispatch line (`:855`) calls it.
- Modify: `docs/01-guide/profile.md` — the `PROFILE_TABLE` block regenerated, and the two `settings-page.js` citations (`:83`, `:118`) repointed.
- Read: `lib/render.js` — `render` and `renderResume`, which hand `profile.values` to `controlFor` (`:156`).
- Read: `assets/station/settings-page.js` — only to confirm the two cited spans (`:161` `AUTHOR`, `:204-206` the `ctx` answers) before repointing; the file is not changed.
- Read: `scripts/profile-table.js` — `main` rewrites the block between `<!-- PROFILE_TABLE:START -->` and `<!-- PROFILE_TABLE:END -->`.
- Test: `tests/stage-model-key.test.js`

**Interfaces:**
- Consumes: none.
- Produces: profile keys `stage.model.survey`, `stage.model.design`, `stage.model.plan`, `stage.model.build`, `stage.model.verify`, `stage.model.audit` and `stage.model.land`. Each takes `sonnet`, `opus`, `fable` or `haiku` (`KEYS['dispatch.floor'].values`), lowercased, and has builtin `null`. `parseValue('stage.model.<s>', raw) → { value } | { error: '<key> is one of: sonnet, opus, fable, haiku' }`. The controlled dispatch line reads `` `model: <value>`. `` when the key is set, and is unchanged otherwise.

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

   In `tests/stage-model-key.test.js`, write:

   ```js
   'use strict';

   // model-7: one profile key per stage names the model the controller passes
   // when it dispatches that stage's fankeel-brain.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const path = require('node:path');
   const tmp = require('./tmp.js');
   const profile = require('../lib/profile.js');
   const { controlFor } = require('../lib/stages.js');
   const { render, renderResume } = require('../lib/render.js');
   const { sizeAtReference } = require('./reference-size.js');

   const ALL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
   const dispatchOf = (stage, values) => controlFor(stage, values, {}).rules.find((r) => r.startsWith('Dispatch one Agent'));

   test('one stage.model key per stage, beside stage.agents, off the wizard, with a free line', () => {
       const keys = Object.keys(profile.KEYS);
       const at = keys.indexOf('stage.agents');
       assert.deepEqual(keys.slice(at + 1, at + 8), ALL.map((s) => 'stage.model.' + s));
       for (const s of ALL) {
           const spec = profile.KEYS['stage.model.' + s];
           assert.deepEqual(spec.values, []);
           assert.equal(spec.builtin, null);
           assert.ok(spec.free && spec.desc && !spec.desc.includes('\n'), s);
           assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'stage.model.' + s), false, s);
       }
   });

   test('the key takes dispatch.floor\'s model names, lowercased, and refuses anything else', () => {
       assert.deepEqual(profile.parseValue('stage.model.build', ' Sonnet '), { value: 'sonnet' });
       assert.deepEqual(profile.parseValue('stage.model.survey', 'haiku'), { value: 'haiku' });
       assert.deepEqual(profile.parseValue('stage.model.land', 'gpt-5'), { error: 'stage.model.land is one of: sonnet, opus, fable, haiku' });
   });

   test('a key written to the project file is read back', () => {
       const dir = tmp('fankeel-stage-model-');
       assert.equal(profile.write(profile.projectFile(dir), 'stage.model.build', 'sonnet').ok, true);
       const got = profile.read(dir, path.join(dir, 'cfg'));
       assert.equal(got.values['stage.model.build'], 'sonnet');
       assert.equal(got.sources['stage.model.build'], 'project');
       assert.equal('stage.model.plan' in got.values, false, 'unset stays absent');
   });

   test('a set key puts its model on the brain dispatch line; unset keeps opus for survey, design, plan and no model elsewhere', () => {
       const values = { 'stage.agents': ALL, 'stage.model.build': 'sonnet', 'stage.model.plan': 'haiku' };
       assert.ok(dispatchOf('build', values).includes('`model: sonnet`.'));
       assert.equal(dispatchOf('build', values).includes('no model'), false);
       assert.ok(dispatchOf('plan', values).includes('`model: haiku`.'));
       assert.equal(dispatchOf('plan', values).includes('opus'), false);
       assert.ok(dispatchOf('survey', values).includes('`model: opus`.'));
       assert.ok(dispatchOf('verify', values).includes('no model.'));
   });

   const NOW = Date.parse('2026-08-21T12:00:00.000Z');
   const entry = (stage) => ({
       sessionId: 'aaaaaaaa-0000-4000-8000-000000000003',
       data: {
           task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage, class: 'architectural',
           route: ALL.slice(), active: true, started: '2026-09-19T09:30:12.345Z', updated: new Date(NOW - 60e3).toISOString(),
       },
   });

   test('every controlled block stays under the 2400 cap with all seven keys set', () => {
       const values = Object.assign({ 'stage.agents': ALL.slice() }, Object.fromEntries(ALL.map((s) => ['stage.model.' + s, 'sonnet'])));
       const on = { values, sources: {}, unreadable: [] };
       for (const stage of ALL) {
           const mine = entry(stage);
           for (const out of [render({ mine, others: [], now: NOW, root: '/r', profile: on }), renderResume({ mine, profile: on, root: '/r' })]) {
               assert.ok(out.includes('`model: sonnet`.'), stage);
               assert.ok(sizeAtReference(out) < 2400, stage + ' is ' + sizeAtReference(out) + ' chars');
           }
       }
   });
   ```

2. Run `node --test tests/stage-model-key.test.js` and confirm it fails, because `stage.model.build` is an unknown key.

3. Write the keys.

   In `lib/profile.js`, in `KEYS`, directly after the `'stage.agents': { … },` row (`:91`), add:

   ```js
       // model-7: the model the controller passes when it dispatches one
       // stage's fankeel-brain (lib/stages.js brainModel). Unset, survey,
       // design and plan pass opus and the others none, as before. Free text
       // checked by parseStageModel, so the wizard leaves them out; the names
       // are dispatch.floor's. The seven stages are FULL_ROUTE's, typed here
       // because lib/stages.js requires this file at its top level.
       ...Object.fromEntries(['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'].map((s) => ['stage.model.' + s, {
           values: [], builtin: null, free: '`sonnet`、`opus`、`fable` 或 `haiku`',
           desc: s + ' 站交給站 agent 時，派出的 fankeel-brain 用哪個模型；不設時 survey、design、plan 用 opus，其餘跟主對話',
       }])),
   ```

   In `lib/profile.js`, directly after `parseModelName` (`:368-373`), add:

   ```js
   // `stage.model.<stage>`: one of dispatch.floor's model names, lowercased.
   function parseStageModel(key, raw) {
       const s = String(raw === null || raw === undefined ? '' : raw).trim().toLowerCase();
       const names = KEYS['dispatch.floor'].values;
       return names.includes(s) ? { value: s } : { error: key + ' is one of: ' + names.join(', ') };
   }
   ```

   In `lib/profile.js`, in `parseValue`, directly after `if (key === 'stage.agents') return parseStageAgents(raw);` (`:562`), add:

   ```js
       if (key.startsWith('stage.model.')) return parseStageModel(key, raw);
   ```

4. Write the dispatch.

   In `lib/stages.js`, directly above `const controlRules = (stage, marks, values) => [` (`:842`), add:

   ```js
   // model-7: `stage.model.<stage>` names the brain's model; unset, survey,
   // design and plan pass opus and the others none (tests/stages.test.js:1059).
   function brainModel(stage, values) {
       const set = values && values['stage.model.' + stage];
       if (typeof set === 'string' && set) return '`model: ' + set + '`.';
       return ['survey', 'design', 'plan'].includes(stage) ? '`model: opus`.' : 'no model.';
   }
   ```

   In `lib/stages.js`, replace the dispatch line (`:855`) with:

   ```js
       'Dispatch one Agent: `subagent_type: fankeel:fankeel-brain`, prompt `' + stage + '`, plus any new user instruction; ' + brainModel(stage, values) + ' Deep thought? AskUserQuestion first, two options; yes adds `effort: "high"`/`"xhigh"`.',
   ```

5. Regenerate the guide's key table and repoint its two old-station citations.

   Run:

   ```
   node scripts/profile-table.js
   ```

   It prints `docs/01-guide/profile.md written.`, and the seven `stage.model.<stage>` rows now sit after `stage.agents` between the `PROFILE_TABLE` markers. The rows above the two citations push them down seven lines, so find them by text, not by line.

   In `docs/01-guide/profile.md`, in the `stage.agents` paragraph (`:83` before the regeneration), replace this text, which occurs once:

   ```text
   （`assets/station/settings-page.js:204-206`）
   ```

   with:

   ```md
   （`station-ui/src/components/ProfileSetup.tsx` 的 `ctx` 題）
   ```

   In `docs/01-guide/profile.md`, in the **快速設定** paragraph (`:118` before the regeneration), replace this text, which occurs once:

   ```text
   （`assets/station/settings-page.js:161` 的 `AUTHOR`）
   ```

   with:

   ```md
   （`station-ui/src/components/ProfileSetup.tsx` 匯入的 `AUTHOR`）
   ```

6. Run `node --test tests/stage-model-key.test.js tests/stages.test.js tests/profile.test.js tests/render.test.js tests/profile-table.test.js` and confirm all five pass.

7. Commit: `git add tests/stage-model-key.test.js lib/profile.js lib/stages.js docs/01-guide/profile.md` then `git commit -m "feat(profile): stage.model.<stage> names the stage agent's model (model-7)"`.

## Task 3: The stage agent's land gate waits on `task.js land`

**Files:**
- Modify: `scripts/task.js:1941-1956` — in `cmdLand`, a `push:` line always follows the `branch:` line.
- Modify: `hooks/gate.js` — add `askLine` (it calls `profileLib.parseBranchLimit` and `parseBranchTheme` as `scripts/task.js:1947-1948` does) and `landGap` after `reportMissing` (`:486-490`), and refuse with it in the controlled path once gate-2 has passed (`:769`).
- Modify: `skills/fankeel-land/SKILL.md` — a paragraph on the stage agent running `task.js land stay`, and the `push: land.push` line.
- Read: `lib/branchgap.js` — `line` and `over` (`:66-92`).
- Read: `lib/handoff.js` — `handoffPath` (`:116`), which the test uses to place the report.
- Test: `tests/task-land-stay.test.js`

**Interfaces:**
- Consumes: `handoffPath(root, data, stage, lap, group) → string | null` (`lib/handoff.js`).
- Produces: the `task.js land` output. Wherever there is a base branch, the `branch:` line is followed by `push: ask — <reason>，沒推 <n>` or by `push: land.push — <true|false|unset>`. Also a refusal from `hooks/gate.js`, rule `land-unrecorded`, for a controlled land gate whose session has no `land` record, or has a `land.gap` and a report with no `branch:` line or no `push:` line. The same rule refuses a `stay` record past `branch.limit` with unpushed commits when the report has no line equal to the `push: ask` line `task.js land` printed (`askLine` rebuilds it from `land.gap`, `land.branch` and the profile, as `cmdLand` built it), or when the `json gate` block's `plain.risk` does not carry that line word for word.

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

   In `tests/task-land-stay.test.js`, after the last test, append:

   ```js
   // land-stay-1: a push line always follows the branch line, so a report
   // always has one to copy; under the limit it says land.push decides.
   test('under branch.limit, land prints push: land.push with the profile\'s value', () => {
       const { dir } = onFeature();
       const out = run(dir, ['land', 'stay', '--session', A]);
       assert.match(out.out, /^push: land\.push — unset$/m);
       const set = onFeature();
       assert.equal(run(set.dir, ['profile', 'set', 'land.push', 'false']).code, 0);
       assert.match(run(set.dir, ['land', 'stay', '--session', A]).out, /^push: land\.push — false$/m);
   });

   // land-stay-1: under a stage agent the land gate goes out only once
   // `task.js land` recorded the integration and its lines are in the report.
   const fs = require('node:fs');
   const { handoffPath } = require('../lib/handoff.js');
   const PLAIN = require('./plain-fixture.js');
   const GATE = path.join(__dirname, '..', 'hooks', 'gate.js');
   const LAND_GATE = [{ question: 'Land -> 收工 | fankeel : t，收工？', header: 'Land→收工', multiSelect: false,
       options: [{ label: 'Wrap up — 收工 (Recommended)', description: 'a' }, { label: 'Stay in Land', description: 'b' }, { label: '暫停', description: 'c' }] }];
   function landSession(land, lines, extra = {}) {
       const root = tmp('fankeel-land-gate-');
       const data = { task: 't', stage: 'land', route: ['survey', 'build', 'land'], active: true,
           started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString() };
       if (land) data.land = land;
       fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
       fs.writeFileSync(path.join(root, '.fankeel', 'sessions', A + '.json'), JSON.stringify(data) + '\n');
       fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(extra.profile || { 'stage.agents': 'land' }));
       const file = handoffPath(root, data, 'land');
       fs.mkdirSync(path.dirname(file), { recursive: true });
       const TICKS = '`'.repeat(3);
       fs.writeFileSync(file, '# land\n\n' + lines.join('\n') + '\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: extra.plain || PLAIN, questions: LAND_GATE, next: 'n' }) + '\n' + TICKS + '\n');
       return root;
   }
   function askLand(root) {
       const out = execFileSync(process.execPath, [GATE], {
           input: JSON.stringify({ session_id: A, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions: JSON.parse(JSON.stringify(LAND_GATE)) } }),
           encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
       }).trim();
       return out ? JSON.parse(out).hookSpecificOutput || {} : {};
   }
   const GAP = { ahead: 3, behind: 1, days: 0, unpushed: 6 };
   const BRANCH = 'branch: feat/x → main  領先 3、落後 1、離開 0 天、沒推 6';

   test('a controlled land gate with no land record is refused, naming task.js land stay', () => {
       const out = askLand(landSession(null, [BRANCH, 'push: land.push — unset']));
       assert.equal(out.permissionDecision, 'deny');
       assert.match(out.permissionDecisionReason, /no land record/);
       assert.match(out.permissionDecisionReason, /task\.js land stay --session /);
   });

   test('a land record with a distance and a report missing branch: or push: is refused, naming the missing line', () => {
       const land = { integration: 'stay', branch: 'feat/x', at: '2026-11-17T00:00:00.000Z', gap: GAP };
       const noPush = askLand(landSession(land, [BRANCH]));
       assert.equal(noPush.permissionDecision, 'deny');
       assert.match(noPush.permissionDecisionReason, /no `push:` line/);
       const neither = askLand(landSession(land, []));
       assert.match(neither.permissionDecisionReason, /no `branch:` or `push:` line/);
   });

   test('a land record with both lines in the report, or one with no distance, lets the gate out', () => {
       const land = { integration: 'stay', branch: 'feat/x', at: '2026-11-17T00:00:00.000Z', gap: GAP };
       for (const out of [askLand(landSession(land, [BRANCH, 'push: land.push — unset'])),
           askLand(landSession({ integration: 'merge', at: '2026-11-17T00:00:00.000Z' }, []))]) {
           assert.notEqual(out.permissionDecision, 'deny', out.permissionDecisionReason);
           assert.ok(out.updatedInput && Array.isArray(out.updatedInput.questions), JSON.stringify(out));
       }
   });

   // land-stay-1 option (b): past branch.limit with unpushed commits, the
   // push: ask line land stay printed goes into the report and plain.risk.
   test('past branch.limit, the land gate wants land stay\'s push: ask line in the report and in plain.risk, word for word', () => {
       const { dir } = onFeature();
       assert.equal(run(dir, ['profile', 'set', 'branch.limit', '1d,2']).code, 0);
       const out = run(dir, ['land', 'stay', '--session', A]).out;
       const ask = (out.match(/^push: ask — .+$/m) || [])[0];
       assert.equal(ask, 'push: ask — 領先 3 筆，已達 branch.limit 的 2 筆，沒推 6');
       const branch = out.match(LINE)[0];
       const land = registry.readSession(dir, A).land;
       const profile = { 'stage.agents': 'land', 'branch.limit': '1d,2' };
       const risky = Object.assign({}, PLAIN, { risk: '分支沒有備份，要問推所有遠端：`' + ask + '`' });
       const other = askLand(landSession(land, [branch, 'push: land.push — unset'], { profile, plain: risky }));
       assert.equal(other.permissionDecision, 'deny');
       assert.ok(other.permissionDecisionReason.includes(ask), other.permissionDecisionReason);
       const bare = askLand(landSession(land, [branch, ask], { profile }));
       assert.equal(bare.permissionDecision, 'deny');
       assert.match(bare.permissionDecisionReason, /plain\.risk/);
       const ok = askLand(landSession(land, [branch, ask], { profile, plain: risky }));
       assert.notEqual(ok.permissionDecision, 'deny', ok.permissionDecisionReason);
       assert.ok(ok.updatedInput && Array.isArray(ok.updatedInput.questions), JSON.stringify(ok));
   });
   ```

2. Run `node --test tests/task-land-stay.test.js` and confirm the five new tests fail and the nine existing tests pass.

3. Write the push line.

   In `scripts/task.js`, in `cmdLand`, replace the line `if (past && g.unpushed > 0) distance += NL + 'push: ask — ' + past + '，沒推 ' + g.unpushed;` (`:1950`) with:

   ```js
           // land-stay-1: a push line always, so a land report always has one
           // to copy and hooks/gate.js can ask for it.
           const decides = values['land.push'] === undefined || values['land.push'] === null ? 'unset' : String(values['land.push']);
           distance += NL + (past && g.unpushed > 0 ? 'push: ask — ' + past + '，沒推 ' + g.unpushed : 'push: land.push — ' + decides);
   ```

4. Write the refusal.

   In `hooks/gate.js`, directly after `reportMissing` (`:486-490`), add:

   ```js
   // land-stay-1: why a stage agent's land gate cannot go out yet, or null. The
   // session must hold the land record `task.js land` writes (scripts/task.js
   // cmdLand); where that record measured a distance (`land.gap`), the report
   // must carry the `branch:` and `push:` lines the command printed.
   const GATE_BLOCK = /`{3}json gate\r?\n[\s\S]*?\r?\n`{3}/g;
   const branchgap = require('../lib/branchgap.js');
   // The `push: ask` line `task.js land stay` printed, rebuilt from the record
   // as scripts/task.js cmdLand built it, or null where it printed none. The
   // record keeps no base, and a theme line's reason names it, so a theme
   // branch is matched by the line's opening only.
   function askLine(land, values) {
       if (land.integration !== 'stay' || typeof land.branch !== 'string' || !land.gap) return null;
       const v = values || {};
       const limit = profileLib.parseBranchLimit(String(v['branch.limit'] || '')) || { days: 3, commits: 100 };
       const themes = profileLib.parseBranchTheme(v['branch.theme'] == null ? null : String(v['branch.theme'])) || [];
       const past = branchgap.over(Object.assign({ branch: land.branch, base: null }, land.gap), limit, themes);
       if (!past || !(land.gap.unpushed > 0)) return null;
       const theme = themes.some((t) => t.branch === land.branch);
       return { text: theme ? 'push: ask — 主題線 ' + land.branch + ' ' : 'push: ask — ' + past + '，沒推 ' + land.gap.unpushed, exact: !theme };
   }
   function landGap(mine, file, sessionId, values, gate) {
       if (!mine || mine.stage !== 'land') return null;
       const land = mine.land && typeof mine.land === 'object' ? mine.land : null;
       const tail = ' SendMessage the stage agent to run it — `task.js land stay --session ' + sessionId + '` off the base with no worktree, else the verb the profile or the menu settled —'
           + ' copy the `branch:` and `push:` lines it prints into ' + file + ' above the gate block, and ask again when it returns the path.';
       if (!land) return 'fankeel: this land gate cannot go out — the session has no land record, so `task.js land` never ran.' + tail;
       if (!land.gap) return null;
       let text = '';
       try { text = fs.readFileSync(file, 'utf8').replace(GATE_BLOCK, ''); } catch (e) { /* no report: reportMissing says so */ }
       const missing = ['branch', 'push'].filter((k) => !new RegExp('^' + k + ': \\S', 'm').test(text));
       if (missing.length) return 'fankeel: this land gate cannot go out — the report has no ' + missing.map((k) => '`' + k + ':`').join(' or ') + ' line from `task.js land`.' + tail;
       // Option (b): past branch.limit the push question is on the gate, so
       // the line is in the report and in plain.risk, word for word.
       const want = askLine(land, values);
       if (!want) return null;
       const has = text.split(/\r?\n/).some((l) => (want.exact ? l.trim() === want.text : l.trim().startsWith(want.text)));
       if (!has) return 'fankeel: this land gate cannot go out — past branch.limit with unpushed commits, `task.js land` printed `' + want.text.trim() + '`, and the report has a different `push:` line.' + tail;
       const risk = gate && gate.plain && typeof gate.plain.risk === 'string' ? gate.plain.risk : '';
       return risk.includes(want.text) ? null : 'fankeel: this land gate cannot go out — `plain.risk` in ' + file + ' does not carry `' + want.text.trim() + '` word for word, so the user would not see 「推所有遠端？」 at this gate.'
           + ' SendMessage the stage agent to copy it into `plain.risk` in backticks, and ask again when it returns the path.';
   }
   ```

   In `hooks/gate.js`, in `main`, directly after the gate-2 `if (before && before.stage === mine.stage && …) { refuse(…); return; }` block (`:764-769`) and before the `// The file's own questions go out` comment, add:

   ```js
       // land-stay-1: the stage agent's land gate waits on `task.js land`,
       // pre-answered or not.
       let unlanded = null;
       try { unlanded = landGap(mine, file, payload.session_id, values, gate); } catch (e) { /* housekeeping: asked as usual */ }
       if (unlanded) {
           refuse(unlanded, 'land-unrecorded');
           return;
       }
   ```

5. Write the skill text.

   In `skills/fankeel-land/SKILL.md`, directly after the paragraph that ends `step 7 then has only the push.` (`:372`), add this paragraph, separated by a blank line:

   ```md
   **Under a stage agent, the stay is run, not asked.** Where `stage.agents`
   names land, the agent holding this skill cannot ask. Off the base with no
   worktree it runs `node <plugin>/scripts/task.js land stay --session <id>`
   itself before it returns — 留在 is what a handover would take; 併回 is put
   on the gate as an option, and after the handover it waits on the 收工清單
   with every other merge — and copies the `branch:` and `push:` lines it
   prints into the report above the gate block, word for word. Anywhere else
   it runs the `task.js land` verb the profile or the menu settled, the same
   way. `hooks/gate.js` refuses the land gate while the session has no land
   record, or while the record has a distance and the report lacks either line.
   A `push: ask` line goes into the gate too: copy it into the `json gate`
   block's `plain.risk`, word for word and in backticks, so 「推所有遠端？」
   is on the gate the user answers. `hooks/gate.js` refuses a gate whose
   report or `plain.risk` lacks the line `task.js land` printed for that
   distance.
   ```

   In `skills/fankeel-land/SKILL.md`, directly after the sentence `No \`push: ask\` line: say the \`branch:\` line, and \`land.push\` decides as before.` (`:377-378`), and in the same paragraph, add:

   ```md
   That case prints `push: land.push — <true|false|unset>`, so a report always
   has a `push:` line to copy. After the handover a push is queued for the
   收工清單 like every push.
   ```

6. Run `node --test tests/task-land-stay.test.js tests/skill-branch.test.js tests/skills.test.js tests/gate.test.js tests/await.test.js tests/gate-handover.test.js` and confirm all of them pass.

7. Commit: `git add tests/task-land-stay.test.js scripts/task.js hooks/gate.js skills/fankeel-land/SKILL.md` then `git commit -m "fix(land): a stage agent's land gate waits on task.js land (land-stay-1)"`.

## Coverage

| promise | task |
|---|---|
| 15 條小修（survey 的 do-now） — 各自一個小 task，plan 排 (the answered-by-1 entry) | Task 1 |
| 15 條小修（survey 的 do-now） — 各自一個小 task，plan 排 (the model-7 entry) | Task 2 |
| 15 條小修（survey 的 do-now） — 各自一個小 task，plan 排 (the land-stay-1 entry) | Task 3 |
| answered-by-1 完成條件：測試：交棒中 gate.js 自動作答時 answer 檔帶代答標記，人答時沒有 | Task 1. The mark is the `<stage>-answer.by.json` sidecar beside the answer file, because `hooks/resume.js` (not owned) rewrites the answer file after `hooks/gate.js` (Risks) |
| answered-by-1 完成條件：規則文字要求報告依標記用詞 | Task 1 (`ANSWERED_BY` in `HANDOVER_ASK` and `PREANSWER_HOLD`) |
| model-7 的鍵寫進 `docs/01-guide/profile.md` 的表，舊站頁的兩處引用改指 React 檔 | Task 2 |
| model-7 完成條件：設了這個鍵的 profile 派出的 fankeel-brain，transcript 的 model 欄是設定的模型 | Task 2 asserts the dispatch line the controller copies. The transcript's `model` field is checked only by a real run, not by a test |
| land-stay-1：站 agent 交回前跑 `task.js land stay`，land 的 gate 檢查在少了 `branch:` 與 `push:` 時拒絕 | Task 3 (`tests/task-land-stay.test.js`: the refusal tests, and the past-`branch.limit` test that asks for the `push: ask` line in the report and in `plain.risk`) |
| land-stay-1 完成條件：收工後 session 檔有 land.integration，報告含 task.js land 印的 branch: 行 | Task 3 (the gate refuses without the land record and without the lines) |
| land-stay-1 完成條件：距離超過 branch.limit 時 gate 或收工清單出現「推所有遠端？」 | Task 3's test 「past branch.limit, the land gate wants land stay's push: ask line in the report and in plain.risk, word for word」: `task.js land stay` prints the `push: ask` line, and `hooks/gate.js` refuses a land gate whose report lacks it or whose `plain.risk` lacks it, and lets out one carrying it in both. The skill sends a handover push to the 收工清單 (skill text only) |
