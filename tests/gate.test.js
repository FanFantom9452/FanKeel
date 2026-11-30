'use strict';
const PLAIN = require('./plain-fixture.js');

// PreToolUse on AskUserQuestion, and the PostToolUse hook that closes what it
// opened. Run as processes, because a hook that works when required and wedges
// when spawned is a hook that works nowhere.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');

const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const GATE = path.join(ROOT, 'hooks', 'gate.js');
const RESUME = path.join(ROOT, 'hooks', 'resume.js');
const BRIEF = path.join(ROOT, 'hooks', 'brief.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, sessionId, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({
    task: 'rework the colour ramp',
    stage: 'design',
    active: true,
    started: ago(2 * 3600e3),
    updated: ago(3600e3),
  }, over);
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
  return data;
}

function readEntry(root, sessionId) {
  const file = path.join(root, '.fankeel', 'sessions', sessionId + '.json');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function run(hook, root, payload) {
  return execFileSync(process.execPath, [hook], {
    input: JSON.stringify(Object.assign({
      session_id: MINE,
      cwd: root,
      tool_name: 'AskUserQuestion',
    }, payload)),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
  });
}

test('a gate typed in the old all-capitals form is refused with the new form named', () => {
  const old = [{ question: 'SURVEY -> DESIGN | fankeel : t，survey 的結論？', header: 'SURVEY', multiSelect: false, options: [{ label: 'Go to DESIGN', description: 'a' }, { label: 'Stay in SURVEY', description: 'b' }, { label: '暫停', description: 'c' }] }];
  const { formatProblem } = require('../lib/handoff.js');
  const bad = formatProblem({ questions: old }, 'design', ['survey', 'design']);
  assert.equal(bad.at, 'questions[0].question');
  assert.match(bad.detail, /first letter capital/);
});

test('the gate hook stamps gateAt on a session in the mode', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE);
  run(GATE, root, {});
  assert.equal(Number.isFinite(readEntry(root, MINE).gateAt), true);
});

// A PreToolUse hook that answers on a tool it has no opinion about overrides the
// user's own permission rules. This one has an opinion about none of them.
test('the gate hook writes nothing to stdout', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE);
  assert.equal(run(GATE, root, {}).trim(), '');
});

test('a session not in the mode is left alone', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { active: false });
  run(GATE, root, {});
  assert.equal(readEntry(root, MINE).gateAt, undefined);
});

test('no entry at all is not an error', () => {
  const root = tmp('fankeel-gate-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  assert.equal(run(GATE, root, {}).trim(), '');
});

test('malformed stdin is not an error', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE);
  const out = execFileSync(process.execPath, [GATE], {
    input: 'not json',
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
  });
  assert.equal(out.trim(), '');
});

const context = (out) => JSON.parse(out).hookSpecificOutput.additionalContext;

// The pair, in the order Claude Code runs it.
test('the gate opened then answered accumulates into the stage', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'design' });
  run(GATE, root, {});
  const out = run(RESUME, root, {});
  const after = readEntry(root, MINE);
  assert.equal(after.gateAt, undefined);
  assert.equal(Number.isFinite(after.waited.design), true);
  assert.doesNotMatch(context(out), /^gate: /m);
});

// The second half on its own is what a process registered before `gate.js`
// existed looks like: Claude Code reads its hook list at process start, so a
// session opened later in that process — `/clear` included — runs `resume.js`
// and never `gate.js`. `waited` then stays empty for as long as the process
// lives, and `resume.js` is the only place that can see it. It says so in the
// one block it already sends.
test('an answer with no stamp says the gate hook did not run', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'design' });
  const out = run(RESUME, root, {});
  assert.match(context(out), /^gate: .*hooks\/gate\.js did not run/m);
  assert.equal(readEntry(root, MINE).waited, undefined);
});

function handoff(root, gate) {
  const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'survey.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const TICKS = '`'.repeat(3);
  fs.writeFileSync(file, '# report\n\n' + TICKS + 'json gate\n' + JSON.stringify(gate) + '\n' + TICKS + '\n');
}
const QUESTIONS = [{ question: 'Survey -> Design | fankeel : t，survey 的結論可以進 design 嗎？', header: '→Design', multiSelect: false, options: [{ label: 'Go to Design', description: 'a' }, { label: 'Stay in Survey', description: 'b' }, { label: '暫停', description: 'c' }] }];
// What the controller now sends when it does its job correctly: an exact
// copy of the handoff file's own `json gate` block, never a placeholder.
const askOf = (questions) => ({ questions: JSON.parse(JSON.stringify(questions)) });
const agentsOn = (root) => fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'true' }));
const { withPlain } = require('../lib/plain.js');
const intercepts = require('../lib/intercepts.js');
// A stage gate goes out with its report's four plain lines under the first
// question (hooks/gate.js finalOf); every fixture report here carries PLAIN.
const withLines = (questions) => questions.map((q, i) => (i ? q : Object.assign({}, q, { question: withPlain(q.question, PLAIN) })));
// What the hook printed, parsed; {} when it printed nothing.
const outOf = (stdout) => (stdout.trim() ? JSON.parse(stdout) : {});
// The questions the hook sent in place of the typed ones, or undefined.
const sentOf = (stdout) => {
  const out = outOf(stdout);
  return out.hookSpecificOutput && out.hookSpecificOutput.updatedInput ? out.hookSpecificOutput.updatedInput.questions : undefined;
};
const decisionOf = (stdout) => {
  const out = outOf(stdout);
  return out.hookSpecificOutput ? out.hookSpecificOutput.permissionDecision : undefined;
};
const passRows = (root) => intercepts.read(root, new Date().toISOString().slice(0, 10)).filter((r) => r.rule === 'gate-pass');

test('stage.agents at survey: a verbatim copy of the handoff gate goes out with the four plain lines and no decision, and stamps gateAt', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  const out = run(GATE, root, { tool_input: askOf(QUESTIONS) });
  assert.equal(decisionOf(out), undefined, 'updatedInput alone: the user still answers');
  assert.deepEqual(sentOf(out), withLines(QUESTIONS));
  assert.equal(Number.isFinite(readEntry(root, MINE).gateAt), true);
  const rows = passRows(root);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].decision, 'pass');
});

test('stage.agents: a TODO that cannot be read lets a matching gate through with a systemMessage naming why', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  fs.mkdirSync(path.join(root, 'TODO.md'));
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(QUESTIONS) }));
  assert.match(out.systemMessage, /^fankeel: the TODO entries could not be read \(.+\), so a bare TODO id is not checked\.$/);
  assert.equal(out.hookSpecificOutput.permissionDecision, undefined);
  assert.deepEqual(out.hookSpecificOutput.updatedInput.questions, withLines(QUESTIONS));
});

test('stage.agents: a gate AskUserQuestion would reject is denied, naming the field', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-gate-cfg-') });
  agentsOn(root);
  const questions = JSON.parse(JSON.stringify(QUESTIONS));
  delete questions[0].header;
  handoff(root, { plain: PLAIN, questions, next: 'n' });
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(questions) }));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /questions\[0\]\.header/);
  assert.equal(out.hookSpecificOutput.updatedInput, undefined);
});

test('stage.agents: an over-wide header is denied with its width and the cap, not "missing or wrong"', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-gate-cfg-') });
  agentsOn(root);
  const questions = JSON.parse(JSON.stringify(QUESTIONS));
  questions[0].header = '15 條一起 design';
  handoff(root, { plain: PLAIN, questions, next: 'n' });
  const reason = JSON.parse(run(GATE, root, { tool_input: askOf(questions) })).hookSpecificOutput.permissionDecisionReason;
  assert.match(reason, /is 16 columns, 12 is the cap/);
  assert.doesNotMatch(reason, /missing or wrong/);
});

test('stage.agents off: a stage gate on disk goes out with its report\'s four plain lines, no decision', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  const out = run(GATE, root, { tool_input: askOf(QUESTIONS) });
  assert.equal(decisionOf(out), undefined);
  assert.deepEqual(sentOf(out), withLines(QUESTIONS));
});

test('stage.agents at survey: the answer is written beside the handoff', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', gateAt: Date.now(), configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  run(RESUME, root, { tool_input: askOf(QUESTIONS), tool_response: { answers: { 'q?': '暫停' } } });
  const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'survey-answer.md');
  assert.deepEqual(require('../lib/handoff.js').readAnswer(file), { answers: { 'q?': '暫停' } });
});

test('stage.agents at survey: a matching gate clears the in-flight mark; with no gate on disk the mark stays', () => {
  const mark = { stage: 'survey', at: 1758000000000, agentId: 'a3f9c2' };
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-'), inflight: mark });
  agentsOn(root);
  run(GATE, root, { tool_input: askOf(QUESTIONS) });
  assert.deepEqual(readEntry(root, MINE).inflight, mark, 'no handoff yet: still in flight');
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  run(GATE, root, { tool_input: askOf(QUESTIONS) });
  assert.equal(readEntry(root, MINE).inflight, undefined);
});

// 2026-09-23: a question the controller asked on its own while its stage
// agent was still working was written to `<stage>-answer.md`, where the agent
// reads a gate answer. gate.js clears `inflight` only when the question
// reaching the user matches the file's gate, so a mark still standing when
// the answer arrives is the controller's.
test('stage.agents: an answer while the stage agent is still in flight is not written as the gate answer', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', gateAt: Date.now(), configDir: tmp('fankeel-cfg-'), inflight: { stage: 'survey', at: 1758000000000, agentId: 'a3f9c2' } });
  agentsOn(root);
  run(RESUME, root, { tool_response: { answers: { 'q?': 'yes' } } });
  assert.equal(fs.existsSync(path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'survey-answer.md')), false);
});

test('stage.agents: the pair in order, a matching gate clears the mark and its answer is written', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-'), inflight: { stage: 'survey', at: 1758000000000, agentId: 'a3f9c2' } });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  run(GATE, root, { tool_input: askOf(QUESTIONS) });
  run(RESUME, root, { tool_input: askOf(QUESTIONS), tool_response: { answers: { 'q?': '進 design' } } });
  assert.ok(fs.existsSync(path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'survey-answer.md')));
});

const ANSWER = (root) => path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'survey-answer.md');
// What SubagentStart runs for a stage agent — at its dispatch and again on
// every SendMessage delivered to it.
const brainStarts = (root) => run(BRIEF, root, { hook_event_name: 'SubagentStart', agent_type: 'fankeel:fankeel-brain', agent_id: 'a3f9c2' });

// 2026-09-27, session 98e63df0-1414-4076-ba9f-2c68afa7a406: the survey agent,
// resumed by SendMessage, handed back survey-2.md with a gate whose question
// carried no `multiSelect`, and the controller asked it with
// `multiSelect: false` under a header that was not the stage's. gateMatches
// told the two apart, so gate.js neither denied it nor cleared the mark
// SubagentStart had re-set on the last SendMessage, and resume.js wrote no
// survey-2-answer.md.
test('stage.agents: a gate asked with a multiSelect: false its file left out still writes the answer, and gate.js now clears the mark itself', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  const filed = [{ question: QUESTIONS[0].question, header: '→Design', options: QUESTIONS[0].options }];
  const asked = [Object.assign({}, filed[0], { multiSelect: false })];
  handoff(root, { plain: PLAIN, questions: filed, next: 'n' });
  brainStarts(root);
  const out = run(GATE, root, { tool_input: askOf(asked) });
  assert.deepEqual(sentOf(out), withLines(asked), 'a filed question with no multiSelect now reads as false on both sides, so this is a match');
  assert.equal(readEntry(root, MINE).inflight, undefined, 'hooks/gate.js unchanged: the shared readGate fix is enough for it to clear the mark itself');
  run(RESUME, root, { tool_input: askOf(asked), tool_response: { answers: { [filed[0].question]: '進 design' } } });
  assert.ok(fs.existsSync(ANSWER(root)), 'the answer the stage agent was told to read');
});

// The design's check: the mark still set, the questions the gate's own.
// SubagentStart fires again on a SendMessage delivery, so a mark can be
// re-set after gate.js cleared it and before the answer lands.
test('stage.agents: the answer to a matching gate is written though a SendMessage re-marked the stage agent in flight', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  brainStarts(root);
  run(GATE, root, { tool_input: askOf(QUESTIONS) });
  assert.equal(readEntry(root, MINE).inflight, undefined, 'gate.js matched and cleared it');
  brainStarts(root);
  assert.equal(readEntry(root, MINE).inflight.stage, 'survey');
  run(RESUME, root, { tool_input: askOf(QUESTIONS), tool_response: { answers: { 'q?': '進 design' } } });
  assert.ok(fs.existsSync(ANSWER(root)));
});

// The control: a question the controller wrote itself is not the gate, and
// its answer is not the stage agent's — with the mark standing or not.
test('stage.agents: a question the controller asked on its own writes nothing, in flight or not', () => {
  const own = [{ header: '開新任務', question: '要不要先開一個新任務？', options: [{ label: '要', description: 'a' }, { label: '不要', description: 'b' }] }];
  for (const inflight of [null, { stage: 'survey', at: 1758000000000, agentId: 'a3f9c2' }]) {
    const root = tmp('fankeel-gate-');
    seed(root, MINE, Object.assign({ stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') }, inflight ? { inflight } : {}));
    agentsOn(root);
    handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
    run(RESUME, root, { tool_input: askOf(own), tool_response: { answers: { [own[0].question]: '要' } } });
    assert.equal(fs.existsSync(ANSWER(root)), false, inflight ? 'in flight' : 'not in flight');
  }
});

test('stage.agents at survey with no handoff yet: the gate is refused until the stage agent returns its path', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(QUESTIONS) }));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /survey\.md does not exist\. Wait for the stage agent to return that path/);
});

test('a brain dispatched for a stage stage.agents does not name: the gate hook says so by name', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-'), inflight: { stage: 'design', at: 1758000000000, agentId: 'b1' } });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,build,verify' }));
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(QUESTIONS) }));
  assert.match(out.systemMessage, /dispatched for `design`, but stage\.agents \(survey,build,verify\) does not name `design`/);
});

function verifyGate(root, label) {
  const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'verify.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const questions = [{ question: 'Verify -> Audit | fankeel : t，verify 抓到兩條，怎麼辦？', header: 'Verify→Audit', multiSelect: false, options: [{ label, description: 'a' }, { label: 'Stay in Verify', description: 'b' }, { label: '暫停', description: 'c' }] }];
  fs.writeFileSync(file, '# report\n\n- adversary: nothing — fixture\n' + '`'.repeat(3) + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions, next: 'n' }) + '\n' + '`'.repeat(3) + '\n');
  return questions;
}

test('verify sending the work back to build on its own route is asked, not denied', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'verify', route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'all' }));
  const questions = verifyGate(root, 'Back to Build');
  const out = run(GATE, root, { tool_input: askOf(questions) });
  assert.equal(decisionOf(out), undefined, 'a verbatim copy of a route-back gate is asked, not denied');
  assert.deepEqual(sentOf(out), withLines(questions));
});

test('a stage the route does not have is still denied', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'verify', route: ['build', 'verify', 'audit'], started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'all' }));
  const questions = verifyGate(root, 'Back to Design');
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(questions) }));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
});

// 2026-09-24, verify: the controller asked its own question mid-stage and the
// user was shown the stage's old gate instead. Now nothing is substituted, so
// the risk is inverted: a question the controller wrote for itself, headed
// with something other than the stage's name, must be left alone rather than
// mistaken for a botched gate copy.
test('stage.agents at survey: a question headed with something other than the stage goes out as written, and says why', () => {
  const root = tmp('fankeel-gate-');
  const mark = { stage: 'survey', at: 1758000000000, agentId: 'a3f9c2' };
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-'), inflight: mark });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  const own = { questions: [{ header: '開新任務', question: '要不要先開一個新任務？', options: [{ label: '要', description: 'a' }, { label: '不要', description: 'b' }] }] };
  const out = JSON.parse(run(GATE, root, { tool_input: own }));
  assert.equal(out.hookSpecificOutput, undefined);
  assert.match(out.systemMessage, /^fankeel: gate not confirmed — .*does not copy the handoff's gate word for word/);
  assert.deepEqual(readEntry(root, MINE).inflight, mark, 'a question the controller asked itself does not clear the mark');
});

// design §2: the first question is headed with the stage's name (or the
// file gate's own first header) and its content overlaps the gate's — an
// attempt to copy the gate that is not word for word. The file's own
// `questions` go out in its place, with the four plain lines, no decision.
test('a question headed with the stage that does not match the file word for word is replaced by the file\'s questions', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  const paraphrased = JSON.parse(JSON.stringify(QUESTIONS));
  paraphrased[0].question = 'Survey -> Design | fankeel : t，要不要繼續往 design 走？'; // same header, reworded question
  const out = run(GATE, root, { tool_input: { questions: paraphrased } });
  assert.equal(decisionOf(out), undefined);
  assert.deepEqual(sentOf(out), withLines(QUESTIONS));
  const rows = passRows(root);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].fixed, true, 'a substituted gate is a fixed pass');
});

test('two questions headed with the stage are replaced by the one-question gate', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  const one = QUESTIONS[0];
  const out = run(GATE, root, { tool_input: { questions: [one, one] } });
  assert.equal(decisionOf(out), undefined);
  assert.deepEqual(sentOf(out), withLines(QUESTIONS));
});

test('the header match deciding whether a mismatch is an attempted gate copy is case-insensitive', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  const lower = JSON.parse(JSON.stringify(QUESTIONS));
  lower[0].header = 'survey';
  const out = run(GATE, root, { tool_input: { questions: lower } });
  assert.equal(decisionOf(out), undefined, 'survey still reads as an attempt at the Survey gate');
  assert.deepEqual(sentOf(out), withLines(QUESTIONS));
});

test('a copy under a move header of the stage that differs from the filed gate\'s header is replaced', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  const filed = JSON.parse(JSON.stringify(QUESTIONS));
  filed[0].header = '→Design';
  handoff(root, { plain: PLAIN, questions: filed, next: 'n' });
  const moved = JSON.parse(JSON.stringify(filed));
  moved[0].header = 'Survey→Plan';
  moved[0].options.pop();
  const out = run(GATE, root, { tool_input: { questions: moved } });
  assert.equal(decisionOf(out), undefined);
  assert.deepEqual(sentOf(out), withLines(filed));
});

// Header equality alone used to deny this: every question asked during a
// controlled stage carries the stage's own header by convention, gate or
// not, so a genuinely different question — different `question` text,
// different option labels, low overlap with the seeded gate — headed with
// the stage's name must still go out untouched. .fankeel/build/task-
// 20260923T194111/verify-3.md, "New finding, still open".
test('stage.agents at survey: a genuinely different question headed with the stage still goes out as written', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  const different = { questions: [{ header: 'survey', question: '要不要先開一個新任務？', options: [{ label: '要', description: 'a' }, { label: '不要', description: 'b' }] }] };
  const out = JSON.parse(run(GATE, root, { tool_input: different }));
  assert.equal(out.hookSpecificOutput, undefined, 'a low-overlap question sharing only the header is not an attempted copy');
});

// gate-17: on 2026-10-21 a controlled build gate headed `build 完成` went out
// with two of its file's three options. The header was not the stage's name,
// so the mismatch was never read as a copy attempt and the hook only noted it.
// Under the move header a filed header is `<Stage>→<Next>`, so one whose first
// stage is not this stage's belongs to another stage.
const OWN_HEAD = QUESTIONS.map((q) => Object.assign({}, q, { header: 'Build→Design', question: q.question.replace(/^Survey/, 'Build') }));

test('a copy under the gate\'s own header that drops an option is replaced by the file\'s questions, though the header is not the stage', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: OWN_HEAD, next: 'n' });
  const thin = JSON.parse(JSON.stringify(OWN_HEAD));
  thin[0].options.pop();
  const out = run(GATE, root, { tool_input: { questions: thin } });
  assert.equal(decisionOf(out), undefined);
  assert.deepEqual(sentOf(out), withLines(OWN_HEAD));
});

test('a different question under the gate\'s own header still goes out as written', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: OWN_HEAD, next: 'n' });
  const different = { questions: [{ header: 'Build', question: '要不要先開一個新任務？', options: [{ label: '要', description: 'a' }, { label: '不要', description: 'b' }] }] };
  const out = JSON.parse(run(GATE, root, { tool_input: different }));
  assert.equal(out.hookSpecificOutput, undefined, 'a low-overlap question under the gate header is not an attempted copy');
});

// gate.station: the hook holds the question while the station can answer it.
function runAsync(hook, root, payload) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [hook], { env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }) });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.on('close', () => resolve(out));
    child.stdin.end(JSON.stringify(Object.assign({ session_id: MINE, cwd: root, tool_name: 'AskUserQuestion' }, payload)));
  });
}
const stationOn = (root, secs) => fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'gate.station': secs }));
const taskDir = (root) => path.join(root, '.fankeel', 'build', 'task-20260919T093012');

test('gate.station: an answer the station writes while the hook waits goes out as the answer', async () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  stationOn(root, 5);
  const pending = path.join(taskDir(root), 'design-pending.json');
  const answer = path.join(taskDir(root), 'design-answer.md');
  const asked = askOf(QUESTIONS);
  const done = runAsync(GATE, root, { tool_input: asked });
  let seen = null;
  for (let i = 0; i < 50 && !seen; i++) {
    await new Promise((r) => setTimeout(r, 100));
    if (fs.existsSync(pending)) seen = JSON.parse(fs.readFileSync(pending, 'utf8'));
  }
  assert.ok(seen, 'the hook never wrote the pending file');
  assert.deepEqual(seen.questions, asked.questions);
  fs.writeFileSync(answer, JSON.stringify({ answers: { [QUESTIONS[0].question]: '暫停' } }));
  const out = JSON.parse(await done);
  assert.equal(out.hookSpecificOutput.permissionDecision, 'allow');
  assert.deepEqual(out.hookSpecificOutput.updatedInput.answers, { [QUESTIONS[0].question]: '暫停' });
  assert.deepEqual(out.hookSpecificOutput.updatedInput.questions, asked.questions);
  assert.equal(fs.existsSync(pending), false, 'the pending file outlived the wait');
});

test('gate.station: no answer in time leaves the question to the terminal, and an older answer file is not this gate\'s', async () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  stationOn(root, 1);
  const answer = path.join(taskDir(root), 'design-answer.md');
  fs.mkdirSync(taskDir(root), { recursive: true });
  fs.writeFileSync(answer, JSON.stringify({ answers: { [QUESTIONS[0].question]: '進 design' } }));
  const past = new Date(Date.now() - 60e3);
  fs.utimesSync(answer, past, past);
  const started = Date.now();
  const out = await runAsync(GATE, root, { tool_input: askOf(QUESTIONS) });
  assert.equal(out.trim(), '', 'an answer written before the wait was taken for this gate');
  assert.ok(Date.now() - started >= 900, 'the hook did not wait');
  assert.equal(fs.existsSync(path.join(taskDir(root), 'design-pending.json')), false);
});

// Whether the pending file was ever there while the hook ran. The hook writes it
// before it waits and holds it for the whole wait (hooks/gate.js stationAnswers),
// so a file never seen is a wait never begun — and nothing here reads a clock,
// which is what went red at 3407 ms under the whole suite.
async function sawPending(root, payload) {
  const pending = path.join(taskDir(root), 'design-pending.json');
  let seen = false;
  let over = false;
  const done = runAsync(GATE, root, payload).then((out) => { over = true; return out; });
  while (!over) {
    if (fs.existsSync(pending)) seen = true;
    await new Promise((r) => setTimeout(r, 20));
  }
  return { out: await done, seen: seen || fs.existsSync(pending) };
}

test('gate.station off: the hook neither waits nor writes a pending file', async () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  stationOn(root, 'off');
  const { out, seen } = await sawPending(root, { tool_input: askOf(QUESTIONS) });
  assert.equal(out.trim(), '');
  assert.equal(seen, false, 'the hook wrote a pending file, which it does only to wait');
});

test('the watch the off test relies on sees the pending file of a hook that does wait', async () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  stationOn(root, 1);
  const { out, seen } = await sawPending(root, { tool_input: askOf(QUESTIONS) });
  assert.equal(out.trim(), '');
  assert.equal(seen, true, 'a one-second wait went by without its pending file being seen');
});

// 「交給終端／手機」 on the page: the hook stops waiting at once and the
// question goes to the terminal, where Remote Control already carries it.
test('gate.station: a hand-off the page writes ends the wait at once, and the question goes to the terminal', async () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  stationOn(root, 30);
  const pending = path.join(taskDir(root), 'design-pending.json');
  const answer = path.join(taskDir(root), 'design-answer.md');
  const started = Date.now();
  const done = runAsync(GATE, root, { tool_input: askOf(QUESTIONS) });
  for (let i = 0; i < 50 && !fs.existsSync(pending); i++) await new Promise((r) => setTimeout(r, 100));
  assert.ok(fs.existsSync(pending), 'the hook never wrote the pending file');
  fs.writeFileSync(answer, JSON.stringify({ handoff: 'terminal' }) + '\n');
  const out = await done;
  assert.equal(out.trim(), '', 'a hand-off is not an answer');
  assert.ok(Date.now() - started < 15000, 'the hook waited out its 30 s instead of stopping');
  assert.equal(fs.existsSync(pending), false, 'the pending file outlived the wait');
});

test('a brain dispatched for a stage stage.agents does not name: the gate hook still says so with several marks on the record', () => {
  const root = tmp('fankeel-gate-');
  const marks = [{ stage: 'design', at: 1758000000000, agentId: 'b1', group: 1 }, { stage: 'design', at: 1758000000000, agentId: 'b2', group: 2 }];
  seed(root, MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-'), inflight: marks });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,build,verify' }));
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(QUESTIONS) }));
  assert.match(out.systemMessage, /dispatched for `design`, but stage\.agents \(survey,build,verify\) does not name `design`/);
});

test('stage.agents: a matching gate clears every mark on the record for this stage, not only one', () => {
  const root = tmp('fankeel-gate-');
  const marks = [{ stage: 'survey', at: 1758000000000, agentId: 'a3f9c2', group: 1 }, { stage: 'survey', at: 1758000000000, agentId: 'b7e1d4', group: 2 }];
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-'), inflight: marks });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  run(GATE, root, { tool_input: askOf(QUESTIONS) });
  assert.equal(readEntry(root, MINE).inflight, undefined, 'both marks are gone once the one real gate for this stage is confirmed');
});

// gate answers: a question the user already answered at an earlier stage's
// gate is denied when the controller asks it again.
const DESIGN_GATE = [{ question: 'Design -> Plan | fankeel : t，design 的結論可以進 plan 嗎？', header: 'Design→Plan', multiSelect: false, options: [{ label: 'Go to Plan', description: 'a' }, { label: 'Stay in Design', description: 'b' }, { label: '暫停', description: 'c' }] }];
const PALETTE = 'Which palette base should the ramp use?';
const REASK = [{ question: PALETTE, header: 'Palette', multiSelect: false, options: [{ label: 'OKLCH', description: 'a' }, { label: 'sRGB', description: 'b' }] }];
function reaskRoot() {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z', route: ['survey', 'design', 'plan'], configDir: tmp('fankeel-cfg-') });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,design' }));
  const dir = path.join(root, '.fankeel', 'build', 'task-20260919T093012');
  fs.mkdirSync(dir, { recursive: true });
  const TICKS = '`'.repeat(3);
  fs.writeFileSync(path.join(dir, 'design.md'), '# report\n\n- design-review: clean\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: DESIGN_GATE, next: 'n' }) + '\n' + TICKS + '\n');
  fs.writeFileSync(path.join(dir, 'survey-answer.md'), JSON.stringify({ questions: [], answers: { [PALETTE]: 'OKLCH' } }));
  return { root, dir };
}

test('stage.agents: a question the user already answered at an earlier gate is denied, naming the answer', () => {
  const { root } = reaskRoot();
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(REASK) }));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /already answered/);
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /OKLCH/);
});

test('stage.agents: a re-ask carrying the four plain lines under its question is still denied as already answered', () => {
  const { root } = reaskRoot();
  const lined = [Object.assign({}, REASK[0], { question: withPlain(PALETTE, PLAIN) })];
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(lined) }));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /already answered/);
});

test('stage.agents: an answer keyed by a question with the four lines still settles the bare question', () => {
  const { root, dir } = reaskRoot();
  fs.writeFileSync(path.join(dir, 'survey-answer.md'), JSON.stringify({ questions: [], answers: { [withPlain(PALETTE, PLAIN)]: 'OKLCH' } }));
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(REASK) }));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /already answered/);
});

test('stage.agents: the controller\'s own stage gate, not a copy of the file\'s, goes out as typed and still writes its pass row', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  const own = [{ question: '要不要先把 README 改完再走？', header: '另一題', multiSelect: false, options: [{ label: 'Go to Design', description: 'a' }, { label: '先改 README', description: 'b' }, { label: '暫停', description: 'c' }] }];
  const out = run(GATE, root, { tool_input: askOf(own) });
  assert.equal(decisionOf(out), undefined);
  assert.equal(sentOf(out), undefined, 'the file\'s plain lines belong to the file\'s gate, so nothing is added');
  const rows = passRows(root);
  assert.equal(rows.length, 1, 'a stage gate let out is recorded, controlled or not');
  assert.equal(rows[0].fixed, undefined);
});

test('gate.station on a stage gate: the pending file and the answer key carry the four plain lines', async () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  stationOn(root, 5);
  const TICKS = '`'.repeat(3);
  fs.mkdirSync(taskDir(root), { recursive: true });
  fs.writeFileSync(path.join(taskDir(root), 'design.md'), '# report\n\n- design-review: clean\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: DESIGN_GATE, next: 'n' }) + '\n' + TICKS + '\n');
  const pending = path.join(taskDir(root), 'design-pending.json');
  const answer = path.join(taskDir(root), 'design-answer.md');
  const final = withLines(DESIGN_GATE);
  const done = runAsync(GATE, root, { tool_input: askOf(DESIGN_GATE) });
  let seen = null;
  for (let i = 0; i < 50 && !seen; i++) {
    await new Promise((r) => setTimeout(r, 100));
    if (fs.existsSync(pending)) seen = JSON.parse(fs.readFileSync(pending, 'utf8'));
  }
  assert.ok(seen, 'the hook never wrote the pending file');
  assert.equal(seen.questions[0].question, final[0].question, 'the station shows the question the user will see');
  fs.writeFileSync(answer, JSON.stringify({ answers: { [final[0].question]: '暫停' } }));
  const out = JSON.parse(await done);
  assert.equal(out.hookSpecificOutput.permissionDecision, 'allow');
  assert.deepEqual(out.hookSpecificOutput.updatedInput.answers, { [final[0].question]: '暫停' });
  assert.deepEqual(out.hookSpecificOutput.updatedInput.questions, final);
  assert.equal(passRows(root).length, 1);
});

test('stage.agents: a different question is not denied as already answered', () => {
  const { root } = reaskRoot();
  const other = [Object.assign({}, REASK[0], { question: 'Ship it?' })];
  assert.doesNotMatch(run(GATE, root, { tool_input: askOf(other) }), /already answered/);
});

test('stage.agents: the stage\'s own gate, copied word for word, is not denied as already answered', () => {
  const { root } = reaskRoot();
  assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(DESIGN_GATE) })), withLines(DESIGN_GATE));
});

test('stage.agents: an answer older than its stage report does not block the question', () => {
  const { root, dir } = reaskRoot();
  const report = path.join(dir, 'survey.md');
  fs.writeFileSync(report, '# report, rewritten\n');
  const later = new Date(Date.now() + 10000);
  fs.utimesSync(report, later, later);
  assert.doesNotMatch(run(GATE, root, { tool_input: askOf(REASK) }), /already answered/);
});

// gate-3: a stage entered again asks its gate about new work, and its last
// visit's question reads like this one. On 2026-10-01 verify-5's question
// overlapped verify-4's answer 0.70 and was denied as already answered.
const LAP_ONE = '全套全綠、12 個 mutation 全紅，但有 10 處 listener／branch 完全沒測試，怎麼走？';
const LAP_TWO = '全套 3087 全綠、6 個 mutation 全紅，但 click handler 還有 3 個選擇器零測試，怎麼走？';
// The same question with two numbers changed: 0.96 alike to LAP_TWO, past the 0.8 REPEAT_THRESHOLD.
const LAP_TWO_NEAR = '全套 3092 全綠、7 個 mutation 全紅，但 click handler 還有 3 個選擇器零測試，怎麼走？';
const VERIFY_GATE = [{ question: 'Verify -> Land | fankeel : t，' + LAP_TWO, header: 'Verify→Land', options: [{ label: 'Go to Land：收尾 (Recommended)', description: 'a' }, { label: 'Back to Build：補測試', description: 'b' }, { label: '暫停', description: 'c' }] }];
// The controller's copy differs from the filed gate (one option description is
// reworded), so it is not the filed gate word for word and the hook does not
// exit early: only the repeat check stands between it and the user. Its header
// is neither the stage's nor the filed gate's (gate-17), so it is no copy attempt.
const LAP_ASK = [Object.assign({}, VERIFY_GATE[0], { header: '再問一次', question: LAP_TWO, options: [VERIFY_GATE[0].options[0], Object.assign({}, VERIFY_GATE[0].options[1], { description: 'b, reworded' }), VERIFY_GATE[0].options[2]] })];
function lapRoot(earlier, answered = LAP_ONE, questions = []) {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'verify', started: '2026-09-19T09:30:12.345Z', route: ['build', 'verify', 'land'], moves: [['build', 1], ['verify', 2], ['build', 3], ['verify', 4]], configDir: tmp('fankeel-cfg-') });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'build,verify' }));
  const dir = path.join(root, '.fankeel', 'build', 'task-20260919T093012');
  fs.mkdirSync(dir, { recursive: true });
  const TICKS = '`'.repeat(3);
  fs.writeFileSync(path.join(dir, 'verify-2.md'), '# report\n\n- adversary: nothing — fixture\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: VERIFY_GATE, next: 'n' }) + '\n' + TICKS + '\n');
  fs.writeFileSync(path.join(dir, earlier + '-answer.md'), JSON.stringify({ questions, answers: { [answered]: '回 build' } }));
  return root;
}

test('stage.agents: an earlier lap of the stage being worked does not block its new gate', () => {
  const out = run(GATE, lapRoot('verify', LAP_TWO_NEAR), { tool_input: askOf(LAP_ASK) });
  assert.doesNotMatch(out, /already answered/);
  assert.match(out, /gate not confirmed/);
});

test('guard: stage.agents: the same question answered at an earlier stage is still denied', () => {
  const out = JSON.parse(run(GATE, lapRoot('build', LAP_TWO), { tool_input: askOf(LAP_ASK) }));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /already answered \(build\)/);
});

// The routing question a gate opens with is about that gate's moment; its
// answer settles nothing a later gate asks.
test('stage.agents: an earlier gate\'s routing question does not block a later one', () => {
  const out = run(GATE, lapRoot('build', LAP_TWO, [{ question: LAP_TWO }, { question: 'Which tasks next?' }]), { tool_input: askOf(LAP_ASK) });
  assert.doesNotMatch(out, /already answered/);
  assert.match(out, /gate not confirmed/);
});

// A gate that asked one question has no routing question beside it: its
// verbatim re-ask is a repeat.
test('guard: stage.agents: a single-question gate re-ask is denied as already answered', () => {
  const out = JSON.parse(run(GATE, lapRoot('build', LAP_TWO, [{ question: LAP_TWO }]), { tool_input: askOf(LAP_ASK) }));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /already answered \(build\)/);
});

// Two gates written in one house style share most of their characters: 0.70
// here is two different questions, not one asked again.
test('stage.agents: an earlier stage\'s question 0.70 alike is not a repeat', () => {
  const out = run(GATE, lapRoot('build', LAP_ONE), { tool_input: askOf(LAP_ASK) });
  assert.doesNotMatch(out, /already answered/);
  assert.match(out, /gate not confirmed/);
});

// docs/90-agent/plans/2026-09-30-init-design.md §6 (gate-2): the stage agent
// rewrote its report after the answer and handed back the gate it had asked.
test('stage.agents: the same gate asked again after its answer is denied; a rewritten one goes out', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(QUESTIONS) })), withLines(QUESTIONS), 'the first ask goes out');
  assert.match(readEntry(root, MINE).gateAsked.hash, /^[0-9a-f]{16}$/);
  const answer = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'survey-answer.md');
  fs.writeFileSync(answer, JSON.stringify({ answers: { [QUESTIONS[0].question]: '進 design' } }));
  const later = new Date(Date.now() + 5000);
  fs.utimesSync(answer, later, later);
  const again = JSON.parse(run(GATE, root, { tool_input: askOf(QUESTIONS) }));
  assert.equal(again.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(again.hookSpecificOutput.permissionDecisionReason, /unchanged since the user answered it/);
  const third = JSON.parse(run(GATE, root, { tool_input: askOf(QUESTIONS) }));
  assert.equal(third.hookSpecificOutput.permissionDecision, 'deny', 'a refused repeat does not move the moment it is measured from');

  const changed = JSON.parse(JSON.stringify(QUESTIONS));
  changed[0].options[0].description = 'rewritten after the answer';
  handoff(root, { plain: PLAIN, questions: changed, next: 'n' });
  assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(changed) })), withLines(changed));
});

test('stage.agents: the same gate asked twice with no answer between is not refused', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(QUESTIONS) })), withLines(QUESTIONS));
  assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(QUESTIONS) })), withLines(QUESTIONS));
});

test('stage.agents: an answer older than the first ask does not refuse the same gate', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(QUESTIONS) })), withLines(QUESTIONS), 'the first ask goes out');
  const answer = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'survey-answer.md');
  fs.writeFileSync(answer, JSON.stringify({ answers: { [QUESTIONS[0].question]: '進 design' } }));
  const past = new Date(Date.now() - 60000);
  fs.utimesSync(answer, past, past);
  assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(QUESTIONS) })), withLines(QUESTIONS), 'an answer that predates the ask settled nothing about it');
});

test('stage.agents: a survey gate with no pause, or naming bounded on an architectural task, is denied', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', floor: 'architectural', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  const noPause = [{ question: 'Survey -> Design | fankeel : t，survey 的結論？', header: '→Design', multiSelect: false, options: [{ label: 'Go to Design', description: 'a' }, { label: 'Stay in Survey', description: 'b' }] }];
  handoff(root, { plain: PLAIN, questions: noPause, next: 'n' });
  const a = JSON.parse(run(GATE, root, { tool_input: askOf(noPause) }));
  assert.equal(a.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(a.hookSpecificOutput.permissionDecisionReason, /`questions`: no option says pause/);
  const lighter = [{ question: 'Survey -> Design | fankeel : t，survey 的結論？', header: '→Design', multiSelect: false, options: [{ label: 'Go to Design', description: 'a' }, { label: 'Stay in Survey，改走 bounded', description: 'b' }, { label: '暫停', description: 'c' }] }];
  handoff(root, { plain: PLAIN, questions: lighter, next: 'n' });
  const b = JSON.parse(run(GATE, root, { tool_input: askOf(lighter) }));
  assert.equal(b.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(b.hookSpecificOutput.permissionDecisionReason, /questions\[0\]\.options\[1\]\.label/);
});

test('a gate the hook refuses leaves no gateAt and no gateAsked, so the station does not wait on it', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', floor: 'architectural', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  const noPause = [{ question: 'Survey -> Design | fankeel : t，survey 的結論？', header: '→Design', multiSelect: false, options: [{ label: 'Go to Design', description: 'a' }, { label: 'Stay in Survey', description: 'b' }] }];
  handoff(root, { plain: PLAIN, questions: noPause, next: 'n' });
  const invalid = JSON.parse(run(GATE, root, { tool_input: askOf(noPause) }));
  assert.equal(invalid.hookSpecificOutput.permissionDecision, 'deny', 'the invalid gate was refused');
  assert.equal(readEntry(root, MINE).gateAt, undefined, 'a refused invalid gate stamped gateAt');
  assert.equal(readEntry(root, MINE).gateAsked, undefined, 'a refused invalid gate stamped gateAsked');
});

test('a build mid-stage question stamps gateAt but not gateAsked; the stage-end gate stamps gateAsked', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'build', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  const buildGate = [{ question: 'Build -> Verify | fankeel : t，build 的結論可以進 verify 嗎？', header: '→Verify', multiSelect: false, options: [{ label: 'Go to Verify', description: 'a' }, { label: 'Stay in Build', description: 'b' }, { label: '暫停', description: 'c' }] }];
  const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'build.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const TICKS = '`'.repeat(3);
  fs.writeFileSync(file, '# report\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: buildGate, next: 'n' }) + '\n' + TICKS + '\n');
  const own = { questions: [{ header: '選哪個', question: '用 A 還是 B？', options: [{ label: 'A', description: 'a' }, { label: 'B', description: 'b' }] }] };
  run(GATE, root, { tool_input: own });
  assert.equal(Number.isFinite(readEntry(root, MINE).gateAt), true, 'the mid-stage question stamped gateAt');
  assert.equal(readEntry(root, MINE).gateAsked, undefined, 'a mid-stage question stamped gateAsked');
  run(GATE, root, { tool_input: askOf(buildGate) });
  assert.equal(readEntry(root, MINE).gateAsked.stage, 'build');
});

test('a botched copy of the gate is replaced by the file\'s questions and stamps gateAt', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsOn(root);
  handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
  const botched = JSON.parse(JSON.stringify(QUESTIONS));
  botched[0].options[0].description = 'retyped by the controller';
  const out = run(GATE, root, { tool_input: askOf(botched) });
  assert.equal(decisionOf(out), undefined, 'the botched copy is not refused');
  assert.deepEqual(sentOf(out), withLines(QUESTIONS));
  assert.equal(Number.isFinite(readEntry(root, MINE).gateAt), true, 'the gate that went out stamped gateAt');
});

// docs/90-agent/plans/2026-10-10-workflow-gaps-design.md §11: off stage.agents
// nothing compares a gate with a file, so the option count is the one thing
// left to say — as a message, never a decision.
const THIN = [{ question: 'Build -> Verify | fankeel : t，build 做完了，進 verify 嗎？', header: 'Build→Verify', multiSelect: false, options: [{ label: 'Go to Verify (Recommended)', description: 'a' }, { label: 'Stay in Build', description: 'b' }] }];
const agentsAt = (root, value) => fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': value }));
// A report whose gate block does not parse: on a controlled stage the gate
// is then not confirmed, said in a message, rather than refused.
function brokenReport(root) {
  const { handoffPath } = require('../lib/handoff.js');
  const data = readEntry(root, MINE);
  const file = handoffPath(root, data, data.stage);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const TICKS = '`'.repeat(3);
  fs.writeFileSync(file, '# report\n\n' + TICKS + 'json gate\nnot json\n' + TICKS + '\n');
}
// §6 (docs/90-agent/plans/2026-11-01-professor-ci-tiers-design.md): a stage
// gate owes its report at the handoff path first.
function reportFor(root) {
  const { handoffPath } = require('../lib/handoff.js');
  const data = readEntry(root, MINE);
  const file = handoffPath(root, data, data.stage);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const TICKS = '`'.repeat(3);
  fs.writeFileSync(file, '# report\n\n- design-review: clean\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: QUESTIONS, next: 'n' }) + '\n' + TICKS + '\n');
}

test('an uncontrolled stage: a two-option gate naming the next stage gets a message and no decision', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'build', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsAt(root, 'survey');
  reportFor(root);
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(THIN) }));
  assert.equal(out.systemMessage, 'fankeel: this gate has 2 options — three at least, never dropping the pause.');
  assert.equal(out.hookSpecificOutput.permissionDecision, undefined, 'a message, not a deny');
  assert.deepEqual(out.hookSpecificOutput.updatedInput.questions, withLines(THIN));
  assert.equal(Number.isFinite(readEntry(root, MINE).gateAt), true, 'the gate still opened');
});

test('an uncontrolled stage: three options, or a first option that names no next stage, gets no message', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'build', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsAt(root, 'survey');
  reportFor(root);
  const three = JSON.parse(JSON.stringify(THIN));
  three[0].options.push({ label: '再做一輪', description: 'c' });
  assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(three) })), withLines(three), 'three options');
  const mid = JSON.parse(JSON.stringify(THIN));
  mid[0].options[0].label = '用 Map';
  assert.equal(run(GATE, root, { tool_input: askOf(mid) }).trim(), '', 'a question in the middle of the stage');
  const part = JSON.parse(JSON.stringify(THIN));
  part[0].options[0].label = 'verifying it by hand';
  assert.equal(run(GATE, root, { tool_input: askOf(part) }).trim(), '', 'the stage name inside a longer word');
});

// Since gate-19 a gate told apart here is also held to the format, so a label
// that names the stage in another case is seen by the refusal it earns.
test('an uncontrolled stage: the next stage is matched whatever its case, and the last stage answers to down or 收工', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'build', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsAt(root, 'survey');
  reportFor(root);
  const upper = JSON.parse(JSON.stringify(THIN));
  upper[0].options[0].label = '進 Verify';
  assert.match(JSON.parse(run(GATE, root, { tool_input: askOf(upper) })).hookSpecificOutput.permissionDecisionReason, /questions\[0\]\.options\[0\]\.label/);
  const last = tmp('fankeel-gate-');
  seed(last, MINE, { stage: 'land', route: ['survey', 'build', 'land'], started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsAt(last, 'survey');
  reportFor(last);
  const landOf = (label) => {
    const ask = JSON.parse(JSON.stringify(THIN));
    Object.assign(ask[0], { header: 'Land→收工', question: 'Land -> 收工 | fankeel : t，收工？' });
    ask[0].options = [{ label, description: 'a' }, { label: 'Stay in Land', description: 'b' }];
    return ask;
  };
  assert.match(JSON.parse(run(GATE, last, { tool_input: askOf(landOf('Wrap up — 收工 (Recommended)')) })).systemMessage, /this gate has 2 options/);
  assert.match(JSON.parse(run(GATE, last, { tool_input: askOf(landOf('Down (Recommended)')) })).hookSpecificOutput.permissionDecisionReason, /questions\[0\]\.options\[0\]\.label/);
  // `down` alone tells the gate: a route-back in the format that also says it is counted.
  assert.match(JSON.parse(run(GATE, last, { tool_input: askOf(landOf('Back to Build, or stand down')) })).systemMessage, /this gate has 2 options/);
  const other = JSON.parse(JSON.stringify(THIN));
  other[0].options[0].label = 'download the log';
  assert.equal(run(GATE, last, { tool_input: askOf(other) }).trim(), '', 'down inside a longer word');
});

test('an uncontrolled stage: the option count joins a gate-not-confirmed message with one space', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'build', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-'), inflight: { stage: 'build', at: 1758000000000, agentId: 'b1' } });
  agentsAt(root, 'survey');
  reportFor(root);
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(THIN) }));
  assert.match(out.systemMessage, /^fankeel: gate not confirmed — .*as the controller wrote it\. fankeel: this gate has 2 options — three at least, never dropping the pause\.$/);
  assert.equal(out.hookSpecificOutput.permissionDecision, undefined);
});

// gate-19: a gate the main session typed on an uncontrolled stage is held to
// the format a stage agent's filed gate is.
test('an uncontrolled stage: a wrong header is set right and sent; a gate still out of the gate-19 format is denied, naming the field', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'plan', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsAt(root, 'survey');
  reportFor(root);
  const good = [{ question: 'Plan -> Build | fankeel : t，照這份計畫做？', header: 'Plan→Build', multiSelect: false, options: [{ label: 'Go to Build — 交棒，之後全部走 Recommended (Recommended)', description: '不刪任何檔' }, { label: 'Go to Build — 每站照問', description: 'a' }, { label: 'Stay in Plan', description: 'b' }, { label: '暫停 Plan', description: 'c' }] }];
  const header = JSON.parse(JSON.stringify(good));
  header[0].header = '下一站';
  const fixed = run(GATE, root, { tool_input: askOf(header) });
  assert.equal(decisionOf(fixed), undefined);
  assert.deepEqual(sentOf(fixed), withLines(good));
  const bad = JSON.parse(JSON.stringify(good));
  bad[0].options[1].label = '再想想';
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(bad) }));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /questions\[0\]\.options\[1\]\.label/);
  const ok = run(GATE, root, { tool_input: askOf(good) });
  assert.equal(decisionOf(ok), undefined);
  assert.deepEqual(sentOf(ok), withLines(good));
});

test('an uncontrolled stage: a one-option gate is denied at the option it lacks, not let out', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'build', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsAt(root, 'survey');
  reportFor(root);
  const one = JSON.parse(JSON.stringify(THIN));
  one[0].options.splice(1);
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(one) }));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /questions\[0\]\.options\[1\]\.label/);
});

test('a controlled stage: the option count is not this check\'s to say', () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'build', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  agentsAt(root, 'survey,build');
  brokenReport(root);
  const out = JSON.parse(run(GATE, root, { tool_input: askOf(THIN) }));
  assert.match(out.systemMessage, /^fankeel: gate not confirmed — .*build\.md holds no readable `json gate` block .*\.$/);
  assert.doesNotMatch(out.systemMessage, /this gate has/);
  assert.equal(out.hookSpecificOutput, undefined);
});

// gate.away: past 200k tokens in play.
const usageRow = (total) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: Object.values(PLAIN).join(' ') }], usage: { input_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: total - 1 } } });
const awayRun = (mode, total, over) => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, Object.assign({ stage: 'design' }, over));
  if (mode) fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'gate.away': mode }));
  const transcript = path.join(root, 't.jsonl');
  fs.writeFileSync(transcript, usageRow(total) + '\n');
  const ask = (questions) => run(GATE, root, { transcript_path: transcript, tool_input: { questions } }).trim();
  return { root, ask };
};
const parsed = (out) => (out ? JSON.parse(out) : {});
const awayAsk = (questions) => {
  const away = awayRun('ask', 250000);
  reportFor(away.root);
  return parsed(away.ask(questions));
};

test('gate.away hint (the builtin): 250k in play prints a systemMessage naming /compact; 200k and 150k print nothing', () => {
  assert.match(parsed(awayRun(null, 250000).ask(QUESTIONS)).systemMessage, /\/compact/);
  assert.equal(awayRun('hint', 200000).ask(QUESTIONS), '');
  assert.equal(awayRun('hint', 150000).ask(QUESTIONS), '');
});

test('gate.away off is silent even at 250k, and hint adds no updatedInput', () => {
  assert.equal(awayRun('off', 250000).ask(QUESTIONS), '');
  assert.equal(parsed(awayRun('hint', 250000).ask(QUESTIONS)).hookSpecificOutput, undefined);
});

test('gate.away hint merges into an existing systemMessage without overwriting it', () => {
  const { root, ask } = awayRun('hint', 250000, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'gate.away': 'hint', 'stage.agents': 'true' }));
  brokenReport(root);
  const out = parsed(ask(QUESTIONS));
  assert.match(out.systemMessage, /^fankeel: gate not confirmed — .*survey\.md holds no readable `json gate` block.* \/compact/);
});

const PLAN_Q = QUESTIONS.map((q) => Object.assign({}, q, {
  header: 'Design→Plan', question: q.question.replace('Survey -> Design', 'Design -> Plan'),
  options: [Object.assign({}, q.options[0], { label: 'Go to Plan' }), Object.assign({}, q.options[1], { label: 'Stay in Design' }), ...q.options.slice(2)],
}));
test('gate.away ask at 250k returns updatedInput with the 離開 question appended and no permissionDecision', () => {
  const out = awayAsk(PLAN_Q);
  assert.equal(out.hookSpecificOutput.permissionDecision, undefined);
  const qs = out.hookSpecificOutput.updatedInput.questions;
  assert.equal(qs.length, 2);
  assert.equal(qs[1].header, '離開');
  assert.deepEqual(qs[0], withLines(PLAN_Q)[0]);
});

test('gate.away ask at 150k and at exactly 200k adds no question', () => {
  for (const total of [150000, 200000]) assert.equal(awayRun('ask', total).ask(QUESTIONS), '');
});

test('gate.away ask leaves a gate of four questions alone, but still hints', () => {
  const four = [0, 1, 2, 3].map((i) => (i ? Object.assign({}, PLAN_Q[0], { question: 'q' + i + '?' }) : PLAN_Q[0]));
  const out = awayAsk(four);
  assert.equal(out.hookSpecificOutput.permissionDecision, undefined);
  assert.equal(out.hookSpecificOutput.updatedInput.questions.length, 4, 'no 離開 question past three');
  assert.ok(!out.hookSpecificOutput.updatedInput.questions.some((q) => q.header === '離開'));
  assert.match(out.systemMessage, /\/compact/);
});

test('gate.away ask on a question that is not the stage gate hints but appends nothing', () => {
  const other = JSON.parse(JSON.stringify(PLAN_Q));
  other[0].options[0].label = 'Use the cache';
  const out = parsed(awayRun('ask', 250000).ask(other));
  assert.equal(out.hookSpecificOutput, undefined);
  assert.match(out.systemMessage, /\/compact/);
});

test('gate.away ask skips the question when the station already answered', async () => {
  const root = tmp('fankeel-gate-');
  seed(root, MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'gate.away': 'ask', 'gate.station': 5 }));
  reportFor(root);
  const transcript = path.join(root, 't.jsonl');
  fs.writeFileSync(transcript, usageRow(250000) + '\n');
  const pending = path.join(taskDir(root), 'design-pending.json');
  const done = runAsync(GATE, root, { transcript_path: transcript, tool_input: askOf(PLAN_Q) });
  for (let i = 0; i < 50 && !fs.existsSync(pending); i++) await new Promise((r) => setTimeout(r, 100));
  assert.ok(fs.existsSync(pending), 'the hook never wrote the pending file');
  fs.writeFileSync(path.join(taskDir(root), 'design-answer.md'), JSON.stringify({ answers: { [PLAN_Q[0].question]: '暫停' } }));
  const out = JSON.parse(await done);
  assert.ok(out.hookSpecificOutput.updatedInput.answers);
  assert.equal(out.hookSpecificOutput.updatedInput.questions.length, 1);
  assert.match(out.systemMessage, /\/compact/);
});

// gate.away went off on 2026-10-30 (8ec4d9f3), the user's own choice: a gate
// waits in Desktop and nothing asks when the user is away.
test("the committed profile keeps gate waits in Desktop, never the station, and never asks when away", () => {
  const profile = JSON.parse(execFileSync("git", ["show", "HEAD:.fankeel/profile.json"], { cwd: ROOT, encoding: "utf8" }));
  assert.equal(profile["gate.station"], "off");
  assert.equal(profile["gate.away"], "off");
});
