---
status: design-intent
last_verified: 2026-11-18
---

# Idle agent resumed after a run or a shell (cache-2) Implementation Plan

**Goal:** a stage agent idle past the 5-minute prompt cache is no longer woken by a `Workflow returned:` SendMessage or by a background shell it left running after its report; the controller starts a fresh one with file paths instead, as cache-1 already does for a gate's answer.
**Architecture:** the controller's instructions travel on `scripts/await.js`'s printed lines, as cache-1's did (`docs/99-archive/2026-11-18-todo-patrol-d-stages-notes.md` point 4: the controller rules in `lib/stages.js` and the machine block's 1400 cap in `tests/render-machine.test.js:42` are not this group's). Task 1 gives a workflow hand-over its own `resume:` line, teaches `--resume` a group brain's prompt and report and, for a workflow report, a result file in the task's scratch directory; it also appends a `wake:` line to `handoff` and `returned` when the agent still has a background shell running. Task 2 tells the stage agent's brief (`lib/render.js` `renderBrainBrief`) that a fresh dispatch can bring `Workflow returned:` as a file, and, in the same file, exempts `fankeel-mockup` from `RETURN_RULES[2]` where `renderBrief` applies it (`lib/render.js:988`), as `fankeel-judge` already is — design.md §5 has the mockup agent dispatch its own render reviewer and module reviewers (group I's notes, item 1; the index's `## 共用介面` row for `lib/render.js`).
**Tech Stack:** Node >= 22.13 (`package.json:8`), CommonJS, `node:test` + `node:assert/strict`.
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md) — this group argues from `.fankeel/build/task-20261118T051205/survey.md:31` (cache-2, `## Ready`) and `docs/90-agent/todo/cache-2.md`, which the index lists as the group's spec section.
**Planned at:** d33c7abd4

## Global Constraints

- Node `>=22.13` (`package.json:8`); no new dependency, no new CLI flag, no new exported name (`CONTRIBUTING.md:36-41`). `scripts/await.js` keeps `module.exports = { main, already, questionsLine, lineFor }` (`scripts/await.js:440`); `lib/render.js` keeps its export list (`lib/render.js:1016`).
- Style of both files: `'use strict'`, CommonJS `require('node:…')`, 4-space indent, single quotes; the test file follows `tests/await-idle-fresh.test.js` (4-space indent, scratch roots from `tests/tmp.js`, `CLAUDE_CONFIG_DIR` passed as `env` to `main`).
- `FRESH_AFTER_MS` stays `5 * 60 * 1000` (`scripts/await.js:43`); every line `tests/await-idle-fresh.test.js` asserts stays byte-identical: the `send` texts (`:48`, `:79`), the plan-stage `fresh` text (`:59`, `:66`), the gate `resume:` line as the last line of a gate handoff with no shell running (`:89`), and no `resume:` line when no agent is named (`:98`).
- The workflow hand-over's first line keeps `SendMessage agent <id> \`Workflow returned:\` and the result, exactly` (`tests/await.test.js:473`); the new text goes on a line of its own after it.
- `lib/render.js:765`'s text `  - workflow script: a \`groups\` row of three or more goes as one Workflow (\`## On a build stage\`).` stays a substring of the build brief (`tests/brief.test.js:593`); every stage agent brief stays `<= BRIEF_MAX` (9500, `lib/render.js:881`) at the reference root (`tests/brief.test.js:133`, `:390`, `:1135`, `tests/brief-commit-rule.test.js:70`).
- The controller may Write only under the task's scratch directory (`lib/render.js:672-674`, `scratchDir` in `lib/handoff.js:105`), so the result file goes there, not beside the report.
- The implementer runs only `node --test tests/await-idle-return.test.js`; the parent session runs the fast suite (`npm run test:fast`) before committing the group.
- Commit messages: conventional prefix (`fix: …`), ending in the Co-Authored-By line the session gives.

## Risks

- A `build close` brain's mark can carry an integer `group` (`lib/handoff.js:1289-1303`); reading it as a group would name `build-g<n>.md` and prompt `build group <n>` — Task 1 — the group is taken only when `kind !== 'close'`, the same test `lib/handoff.js:1303` makes, and test `a close brain's fresh line prompts build close and names build.md` holds it.
- The `wake:` line tells the controller to stop an agent whose report is already in; one that does wait on that shell (its report says so) must not be stopped — Task 1 — the line carries that exception in its own words, and a shell that has ended adds no line (test `an ended shell adds no wake line`).
- `allShellsOf` caches per transcript path for the process's life (`lib/shells.js:51`) and throws on a null `tasksDir` with no named output — Task 1 — `shells` in `waitFor` returns `[]` when `own` or `tasksDir` is missing, and each test writes its own transcript path.
- `tests/brief.test.js:246-252` asserts a judge lacks the no-dispatch rule and an `Explore` agent has it; the mockup exemption must not widen past `fankeel-mockup` — Task 2 — the condition names the one type and only index 2, and test `a mockup brief lacks the no-dispatch rule; a reader brief keeps it` checks a reader still carries it; step 4 runs `tests/brief.test.js`.
- The brief grows by about 190 characters; build briefs were measured at 8155 of 9500 at d33c7abd4 with a one-word task, and `tests/brief.test.js:1129` adds a 1500-character task — Task 2 — step 4 runs `node --test tests/brief.test.js tests/brief-task-cut.test.js tests/brief-commit-rule.test.js` and expects them green.
- Two of the three measured causes are not routed by this group: a brain that ends its turn `waiting` on its own subagents is woken by the harness per child (`lib/children.js:52-59`, `hooks/budget.js` holds the hand-back), and nothing in `scripts/await.js` or `lib/render.js` can stop that wake — none of the tasks; written to `2026-11-18-station-rework-c-cache-notes.md`.

## Task 1: `await.js` routes a workflow's return and a left-running shell through the idle check

**Files:**
- Modify: `scripts/await.js` — import `scratchDir`; `shells` on `waitFor`'s object; `resumeVerdict` reads the mark for group, close and workflow; `resumeLine` gains the workflow form; new `wakeLine`; `main` appends `wakeLine` to `returned` and `handoff`
- Read: `lib/handoff.js` — `handoffPath(root, data, stage, lap, group)` (`:158`), `scratchDir(root, data, sessionId)` (`:105`), `workflowOf`, the close rule at `:1303`
- Read: `lib/shells.js` — `allShellsOf(transcriptPath, tasksDir)` and its `{ label, state }` rows (`:145-156`)
- Read: `tests/await-idle-fresh.test.js` — the fixture this test file copies
- Read: `tests/tmp.js` — scratch directories
- Test: `tests/await-idle-return.test.js`

**Interfaces:**
- Consumes: none
- Produces: the `--resume` fresh line for a workflow report ends `` `Your last report: <report>. Workflow returned: read <scratch>/workflow-result-<id>.md.` ``; Task 2's brief text names `Workflow returned: read <file>` to match it

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test file.

   Create `tests/await-idle-return.test.js`:

   ```js
   'use strict';

   // cache-2 (survey 2026-11-18): a stage agent woken after five idle minutes
   // writes its whole context into the cache again. cache-1 covered a gate's
   // answer; these are the two other wakes the controller can route — a
   // workflow run coming back (`Workflow returned:`) and a background shell
   // the agent left running after its report.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const tmp = require('./tmp.js');
   const { main: awaitMain } = require('../scripts/await.js');
   const registry = require('../lib/registry.js');

   const SID = 'aaaaaaaa-0000-4000-8000-0000000000c2';
   const AGENT = 'a7c2e0';
   const STARTED = '2026-11-18T10:00:00.000Z';
   const PLAN_MARK = { stage: 'plan', at: 1, agentId: AGENT };
   const GROUP_MARK = { stage: 'build', at: 1, agentId: AGENT, group: 7 };

   let n = 0;
   function session({ stage = 'plan', mark = PLAN_MARK, idleMs = 1000, lines = [] } = {}) {
       const slug = 'F--w' + (++n);
       const root = tmp('fankeel-await-return-root-');
       fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
       fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({ active: true, stage, started: STARTED, moves: [[stage, 1]], inflight: mark }));
       const config = tmp('fankeel-await-return-config-');
       const project = path.join(config, 'projects', slug);
       fs.mkdirSync(path.join(project, SID, 'subagents'), { recursive: true });
       fs.writeFileSync(path.join(project, SID + '.jsonl'), 'x\n');
       const own = path.join(project, SID, 'subagents', 'agent-' + AGENT + '.jsonl');
       fs.writeFileSync(own, [JSON.stringify({ type: 'user', message: { content: stage } }), ...lines].join('\n') + '\n');
       const t = (Date.now() - idleMs) / 1000;
       fs.utimesSync(own, t, t);
       const task = path.join(root, '.fankeel', 'build', 'task-20261118T100000').replace(/\\/g, '/');
       fs.mkdirSync(task, { recursive: true });
       return { root, env: { CLAUDE_CONFIG_DIR: config }, task };
   }
   const marked = (g) => registry.inflights(registry.readSession(g.root, SID)).some((m) => m.agentId === AGENT);

   // One background Bash the agent launched, writing to `out`.
   function shell(out) {
       return [
           JSON.stringify({ type: 'assistant', timestamp: '2026-11-18T10:01:00.000Z', message: { id: 'm2', content: [{ type: 'tool_use', id: 'toolu_bg', name: 'Bash', input: { command: 'node scripts/suite.js', description: 'full suite', run_in_background: true } }] } }),
           JSON.stringify({ type: 'user', timestamp: '2026-11-18T10:01:01.000Z', toolUseResult: { backgroundTaskId: 'bsuite1' }, message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_bg', content: 'Command running in background with ID: bsuite1. Output is being written to: ' + out }] } }),
       ];
   }
   // A hand-back after the wait starts, as tests/await-idle-fresh.test.js writes one.
   const HANDBACK = [
       JSON.stringify({ type: 'assistant', message: { id: 'm3', content: [{ type: 'tool_use', id: 'toolu_h', name: 'SubagentHandback', input: {} }] } }),
       JSON.stringify({ type: 'user', timestamp: new Date(Date.now() + 60000).toISOString(), message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_h', content: '{"success":true}' }] } }),
   ];
   function outputFile(body) {
       const file = path.join(tmp('fankeel-await-return-shell-'), 'bsuite1.output').replace(/\\/g, '/');
       fs.writeFileSync(file, body);
       return file;
   }
   const WAKE = 'wake: a7c2e0 left `full suite` running in the background; when it ends the agent wakes and writes its whole context into the cache again. Stop it now unless its report says it waits on that shell; a later SendMessage still goes through `--resume`.';
   const WORKFLOW = 'group 7\n\nworkflow: /r/.fankeel/build/p/workflow-g7.js\n';

   test('a workflow hand-over ends with a resume line for when the run returns', async () => {
       const g = session({ stage: 'build', mark: GROUP_MARK });
       fs.writeFileSync(path.join(g.task, 'build-g7.md'), WORKFLOW);
       const out = await awaitMain(['--session', SID, '--root', g.root, '--agent', AGENT, '--timeout', '2'], g.env);
       const lines = out.text.split('\n');
       assert.ok(lines[0].startsWith('group 7, agent a7c2e0: workflow /r/.fankeel/build/p/workflow-g7.js — '), out.text);
       assert.match(lines[lines.length - 1], /^resume: when the run returns, run `node .*\/scripts\/await\.js --resume a7c2e0 --session aaaaaaaa-0000-4000-8000-0000000000c2` before that SendMessage and do what its line says\.$/, out.text);
   });

   test('inside five minutes after a workflow hand-over, --resume says send and keeps the mark', async () => {
       const g = session({ stage: 'build', mark: GROUP_MARK, idleMs: 60 * 1000 });
       fs.writeFileSync(path.join(g.task, 'build-g7.md'), WORKFLOW);
       const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
       assert.match(out.text, /^send a7c2e0 — idle \d+s, inside the 5-minute cache: SendMessage it as your rules say\.$/, out.text);
       assert.ok(marked(g));
   });

   test('past five minutes after a workflow hand-over, --resume has the run\'s result written to scratch and the group\'s fresh brain read it', async () => {
       const g = session({ stage: 'build', mark: GROUP_MARK, idleMs: 10 * 60 * 1000 });
       fs.writeFileSync(path.join(g.task, 'build-g7.md'), WORKFLOW);
       const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
       const result = g.task + '/scratch/workflow-result-a7c2e0.md';
       assert.match(out.text, /^fresh a7c2e0 — idle \d+s, past the 5-minute cache: a SendMessage would write its whole context into the cache again\. /, out.text);
       assert.ok(out.text.endsWith(' Do not SendMessage it; Write `Workflow returned:` and the run\'s result, exactly, to ' + result
           + ', then dispatch a fresh `fankeel:fankeel-brain`, prompt `build group 7` plus `Your last report: ' + g.task + '/build-g7.md. Workflow returned: read ' + result + '.`, then run await as your rules say.'), out.text);
       assert.ok(!marked(g), 'the idle brain\'s mark is gone, so the controller may dispatch another');
   });

   test('a close brain\'s fresh line prompts build close and names build.md', async () => {
       const g = session({ stage: 'build', mark: { stage: 'build', at: 1, agentId: AGENT, group: 6, kind: 'close' }, idleMs: 10 * 60 * 1000 });
       fs.writeFileSync(path.join(g.task, 'build.md'), 'close report\n');
       const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
       assert.ok(out.text.includes('prompt `build close` plus `Your last report: ' + g.task + '/build.md.`'), out.text);
   });

   test('a gate report from an agent with a background shell still running ends with a wake line', async () => {
       const g = session({ lines: shell(outputFile('running\n')) });
       fs.writeFileSync(path.join(g.task, 'plan.md'), 'report\n');
       const out = await awaitMain(['--session', SID, '--root', g.root, '--timeout', '2'], g.env);
       const lines = out.text.split('\n');
       assert.match(lines[0], /^handoff .*\/plan\.md — /, out.text);
       assert.match(lines[lines.length - 2], /^resume: before any SendMessage to a7c2e0 after this gate/, out.text);
       assert.equal(lines[lines.length - 1], WAKE);
   });

   test('a hand-back with a background shell still running ends with the same wake line', async () => {
       const g = session({ lines: [...shell(outputFile('running\n')), ...HANDBACK] });
       const out = await awaitMain(['--session', SID, '--root', g.root, '--timeout', '2'], g.env);
       assert.match(out.text, /^returned a7c2e0 — /, out.text);
       assert.ok(out.text.endsWith('\n' + WAKE), out.text);
   });

   test('an ended shell adds no wake line', async () => {
       const g = session({ lines: shell(outputFile('done\n[exited with code 0]\n')) });
       fs.writeFileSync(path.join(g.task, 'plan.md'), 'report\n');
       const out = await awaitMain(['--session', SID, '--root', g.root, '--timeout', '2'], g.env);
       assert.match(out.text, /^handoff /, out.text);
       assert.doesNotMatch(out.text, /\nwake: /);
   });
   ```

2. Run `node --test tests/await-idle-return.test.js` and watch every test but the `send` one fail (no `resume:` on a workflow, `prompt \`build\``, no `wake:`).

3. Write the implementation in `scripts/await.js`.

   In `scripts/await.js`, at `:26`, add `scratchDir` to the `lib/handoff.js` import:

   ```js
   const { answerPath, handoffPath, awaitHandoff, newestCommit, launched, waiterOf, handedBack, wokenAndStopped, workflowOf, readGate, withCheckout, markFiles, scratchDir } = require('../lib/handoff.js');
   ```

   In `scripts/await.js`, in `waitFor()`'s returned object, after the `worktrees:` member (`:151`), add:

   ```js
           // cache-2: the background shells the agent launched, for the `wake:` line.
           shells: () => (own && tasksDir && fs.existsSync(own) ? allShellsOf(own, tasksDir) : []),
   ```

   In `scripts/await.js`, replace `resumeVerdict()`'s tail — from `registry.clearInflight(root, opts.session, id);` (`:351`) to the function's closing brace (`:362`) — with:

   ```js
       // cache-2: the mark is read before it is cleared. A group brain's report
       // and prompt are its group's; a close mark may carry a group and is not
       // one (lib/handoff.js markFiles makes the same test).
       const mark = registry.inflights(data).find((m) => m.agentId === id) || null;
       const close = Boolean(mark) && mark.kind === 'close';
       const group = data.stage === 'build' && mark && !close && Number.isInteger(mark.group) ? mark.group : undefined;
       const prompt = close ? data.stage + ' close' : group !== undefined ? data.stage + ' group ' + group : data.stage;
       registry.clearInflight(root, opts.session, id);
       const posix = (p) => String(p).replace(/\\/g, '/');
       // A stalled agent (lineFor) has no gate answer and may have no report yet.
       const report = handoffPath(root, data, data.stage, undefined, group);
       const answer = answerPath(root, data, data.stage);
       const head = 'fresh ' + id + ' — idle ' + idle + 's, past the 5-minute cache: a SendMessage would write its whole context into the cache again.';
       // cache-2: a workflow hand-over — the run's result goes into a file the
       // controller may write, and the fresh brain reads it as that message.
       if (fs.existsSync(report) && workflowOf(report)) {
           const scratch = scratchDir(root, data, opts.session);
           const result = posix(scratch ? path.join(scratch, 'workflow-result-' + id + '.md') : report.replace(/\.md$/, '-workflow-result.md'));
           return {
               text: head + ' Do not SendMessage it; Write `Workflow returned:` and the run\'s result, exactly, to ' + result
                   + ', then dispatch a fresh `fankeel:fankeel-brain`, prompt `' + prompt + '` plus `Your last report: ' + posix(report)
                   + '. Workflow returned: read ' + result + '.`, then run await as your rules say.',
           };
       }
       return {
           text: head + ' Do not SendMessage it; dispatch a fresh `fankeel:fankeel-brain`, prompt `' + prompt + '` plus `Your last report: '
               + (fs.existsSync(report) ? posix(report) : 'none written yet') + '.'
               + (fs.existsSync(answer) ? ' The user\'s answer is in ' + posix(answer) + '.' : '') + '`, then run await as your rules say.',
       };
   }
   ```

   In `scripts/await.js`, replace `resumeLine()` (`:367-370`) and add `wakeLine()` under it:

   ```js
   function resumeLine(o) {
       if (!o.agentId) return '';
       // cache-2: a workflow run can outlast the cache too, so the SendMessage
       // that carries `Workflow returned:` asks the same question first.
       if (workflowOf(o.handoff)) return '\nresume: when the run returns, run `node ' + AWAIT_SCRIPT + ' --resume ' + o.agentId + ' --session ' + o.session + '` before that SendMessage and do what its line says.';
       if (Number.isInteger(o.group)) return '';
       return '\nresume: before any SendMessage to ' + o.agentId + ' after this gate, run `node ' + AWAIT_SCRIPT + ' --resume ' + o.agentId + ' --session ' + o.session + '` and do what its line says.';
   }

   // cache-2: a background shell an agent leaves running after its report wakes
   // it when it ends, and that request writes its whole context into the cache
   // again (eba3464c agent-a6ae and others: 等背景指令 after SubagentHandback).
   function wakeLine(o) {
       const running = (o.shells ? o.shells() : []).filter((s) => s.state === 'running');
       if (!o.agentId || !running.length) return '';
       const one = running.length === 1;
       return '\nwake: ' + o.agentId + ' left ' + running.map((s) => '`' + s.label + '`').join(', ') + ' running in the background; when '
           + (one ? 'it ends' : 'they end') + ' the agent wakes and writes its whole context into the cache again. Stop it now unless its report says it waits on '
           + (one ? 'that shell' : 'them') + '; a later SendMessage still goes through `--resume`.';
   }
   ```

   In `scripts/await.js`, in `main()`, replace the `returned` return (`:405`):

   ```js
           if (state === 'returned') return { text: lineFor(state, o) + wakeLine(o) };
   ```

   In `scripts/await.js`, in `main()`, replace the handoff text (`:425`):

   ```js
               text: line + (questions.startsWith('\nquestions: ') ? QUESTIONS_SAID : '') + (page ? PAGE_OPEN : '') + page + questions + resumeLine(o) + wakeLine(o),
   ```

4. Run `node --test tests/await-idle-return.test.js tests/await-idle-fresh.test.js tests/await.test.js` and watch all pass.

5. Commit `scripts/await.js` and `tests/await-idle-return.test.js`: `fix: cache-2 — a workflow's return and a left-running shell go through the idle check`.

## Task 2: a fresh stage agent reads `Workflow returned:` from a file; the mockup agent may dispatch

**Files:**
- Modify: `lib/render.js` — `renderBrainBrief()`'s `dispatch.workflow` line (`:749`) and the build `workflow script:` line (`:765`) each gain one sentence; `renderBrief()`'s `RETURN_RULES` loop (`:988`) skips index 2 for `fankeel-mockup`
- Read: `lib/render.js:610` — `RETURN_RULES`, exported (`:1016`)
- Read: `docs/90-agent/plans/2026-11-18-station-rework-i-design-rules-notes.md` — item 1, the request
- Read: `tests/brief.test.js` — `:593`'s exact substring, the `BRIEF_MAX` checks and the judge/`Explore` no-dispatch checks (`:246-252`) this must keep green
- Read: `tests/tmp.js` — scratch directories
- Test: `tests/await-idle-return.test.js`

**Interfaces:**
- Consumes: Task 1's fresh-line wording `Workflow returned: read <file>`
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing tests.

   In `tests/await-idle-return.test.js`, append at the end of the file:

   ```js
   // Task 1's fresh line ends `Workflow returned: read <file>`; the brain it
   // starts has to know that file is the message it would have been sent.
   const { renderBrief, sizeAtReference, BRIEF_MAX } = require('../lib/render.js');
   function brief(stage, values, group) {
       const profile = { values: Object.assign({ 'stage.agents': ['survey', 'build', 'verify'] }, values), sources: {}, unreadable: [] };
       const data = { task: 't', stage, route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], active: true, started: STARTED, claims: [] };
       return renderBrief({ mine: { sessionId: SID, data }, agentType: 'fankeel:fankeel-brain', root: tmp('fankeel-await-return-brief-'), profile, group });
   }

   test('a fan-out brain with dispatch.workflow on is told a fresh dispatch brings Workflow returned: as a file', () => {
       const text = brief('survey', { 'dispatch.workflow': true });
       assert.ok(text.includes('Then write the report afresh, without that line. A fresh dispatch whose prompt ends `Workflow returned: read <file>` gets that message in the file: Read it. A fixer,'), text);
       assert.ok(sizeAtReference(text) <= BRIEF_MAX, 'survey brief is ' + sizeAtReference(text));
   });

   test('a build group brain is told the same beside its workflow script line', () => {
       const text = brief('build', {}, 2);
       assert.ok(text.includes('  - workflow script: a `groups` row of three or more goes as one Workflow (`## On a build stage`). A prompt ending `Workflow returned: read <file>` brings that message in the file: Read it.'), text);
       assert.ok(sizeAtReference(text) <= BRIEF_MAX, 'build brief is ' + sizeAtReference(text));
   });

   // design.md §5: the mockup agent dispatches its own render reviewer and
   // module reviewers, so its brief must not forbid dispatching (group I notes 1).
   const { RETURN_RULES } = require('../lib/render.js');
   function plainBrief(agentType) {
       const profile = { values: {}, sources: {}, unreadable: [] };
       const data = { task: 't', stage: 'design', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], active: true, started: STARTED, claims: [] };
       return renderBrief({ mine: { sessionId: SID, data }, agentType, root: tmp('fankeel-await-return-brief-'), profile });
   }

   test('a mockup brief lacks the no-dispatch rule; a reader brief keeps it', () => {
       const mockup = plainBrief('fankeel:fankeel-mockup');
       assert.ok(!mockup.includes(RETURN_RULES[2]), mockup);
       assert.ok(mockup.includes(RETURN_RULES[0]), 'the mockup keeps the other return rules');
       assert.ok(plainBrief('fankeel:fankeel-reader').includes('  - ' + RETURN_RULES[2]));
   });
   ```

2. Run `node --test tests/await-idle-return.test.js` and watch the three new tests fail.

3. Write the implementation in `lib/render.js`.

   In `lib/render.js`, in `renderBrainBrief()`'s `dispatch.workflow` line (`:749`), replace the words `Then write the report afresh, without that line. A fixer,` with:

   ```js
   Then write the report afresh, without that line. A fresh dispatch whose prompt ends `Workflow returned: read <file>` gets that message in the file: Read it. A fixer,
   ```

   In `lib/render.js`, replace the build `workflow script:` line (`:765`) with:

   ```js
           lines.push('  - workflow script: a `groups` row of three or more goes as one Workflow (`## On a build stage`). A prompt ending `Workflow returned: read <file>` brings that message in the file: Read it.');
   ```

   In `lib/render.js`, in `renderBrief()`, replace the `RETURN_RULES` loop (`:988`) with:

   ```js
       // design.md §5: a mockup agent dispatches its own render reviewer and
       // module reviewers, so it is spared the no-dispatch rule as a judge is.
       RETURN_RULES.forEach((rule, i) => { if (!((i === 0 || i === 2) && type === 'fankeel-judge') && !(i === 2 && type === 'fankeel-mockup')) lines.push('  - ' + rule); });
   ```

4. Run `node --test tests/await-idle-return.test.js tests/brief.test.js tests/brief-task-cut.test.js tests/brief-commit-rule.test.js tests/plugin-path.test.js` and watch all pass.

5. Commit `lib/render.js` and `tests/await-idle-return.test.js`: `fix: cache-2 — a fresh stage agent reads Workflow returned: from a file; mockup may dispatch`.

## Coverage

| promise | task |
|---|---|
| cache-2 閒置 agent｜子代理回來仍重寫 — scripts/await.js:338 `resumeVerdict` 只處理關卡答案的續派，子 agent 與背景指令回來時沒有閒置檢查 (survey.md:31): a workflow run (the controller's subagents) coming back | Task 1 |
| same: a background command the agent left running after its report | Task 1 |
| 要做成：…過 5 分鐘就新派並給交接檔路徑 (todo/cache-2.md:10) — the fresh brain is told where the run's result is | Task 1, Task 2 |
| design.md §5 — the mockup agent dispatches its own render reviewer and module reviewers (I notes item 1; index `## 共用介面` row `lib/render.js`): `RETURN_RULES[2]` skipped for `fankeel-mockup` | Task 2 |
| 要做成：lib/render.js 的主控規則跟著寫 (todo/cache-2.md:10) | struck — the controller's rules live in `lib/stages.js` and the machine block sits at 1355 of the 1400 `tests/render-machine.test.js:42` allows, neither this group's; the instruction rides on await.js's lines as cache-1's did, and `lib/render.js` changes the stage agent's brief instead (Task 2); see the notes file |
| a brain waiting on its own subagents, woken per child by the harness (5/7 bundles) | struck — not routable from `scripts/await.js` or `lib/render.js`; see the notes file |
| 完成條件：conversation.js --rewrites … 等子 agent 與等背景指令造成的重寫都為 0 (todo/cache-2.md:11) | struck — measured on a real session after landing, not in build; see the notes file |
