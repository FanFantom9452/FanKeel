'use strict';

// lib/stop.js: whether a main-session turn ending now leaves an open stage with
// nothing in the background to wake it (docs/90-agent/judgements/2026-10-22-stage-agent-pause.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mkTmp = require('./tmp.js');
const { refusal, pendingWork, STALE_MS, inHandover, nudgeStep, NUDGE_LIMIT, NUDGE_WHY } = require('../lib/stop.js');
const { execFileSync } = require('node:child_process');

const asst = (...blocks) => ({ type: 'assistant', message: { role: 'assistant', content: blocks } });
const user = (content) => ({ type: 'user', message: { role: 'user', content } });
const bg = (id) => asst({ type: 'tool_use', id, name: 'Bash', input: { command: 'node scripts/await.js --session s', run_in_background: true } });
const note = (id) => user('<task-notification>\n<task-id>x</task-id>\n<tool-use-id>' + id + '</tool-use-id>\n<status>completed</status>\n</task-notification>');
const ACTIVE = { active: true, stage: 'build' };

const at = (entry, iso) => Object.assign(entry, { timestamp: iso });

test('a background Bash launched over STALE_MS ago with no notification is no longer pending', () => {
  const launch = at(bg('toolu_old'), '2026-10-22T10:00:00.000Z');
  const list = [user('go'), launch, user([{ type: 'tool_result', tool_use_id: 'toolu_old', content: 'Command running in background' }])];
  const now = Date.parse('2026-10-22T10:00:00.000Z') + STALE_MS + 1;
  assert.equal(pendingWork(list, now), false);
  assert.equal(pendingWork(list, now - 2), true);
});

test('a background Bash whose launch result is an error is not pending', () => {
  const list = [user('go'), bg('toolu_err'), user([{ type: 'tool_result', tool_use_id: 'toolu_err', is_error: true, content: 'killed' }])];
  assert.equal(pendingWork(list), false);
});

function transcript(list) {
  const file = path.join(mkTmp('fankeel-stop-'), 't.jsonl');
  fs.writeFileSync(file, list.map((e) => JSON.stringify(e)).join('\n') + '\n');
  return file;
}

test('a turn ending on text with an open stage and nothing pending is refused', () => {
  const file = transcript([user('繼續'), asst({ type: 'text', text: '等 station 遠端 session 收工' })]);
  assert.match(refusal(ACTIVE, file), /build is open/);
});

test('a background Bash with no notification yet lets the stop through', () => {
  const file = transcript([user('go'), bg('toolu_bg'), user([{ type: 'tool_result', tool_use_id: 'toolu_bg', content: 'Command running in background' }])]);
  assert.equal(refusal(ACTIVE, file), null);
});

test('a background Bash whose notification arrived no longer counts', () => {
  const file = transcript([bg('toolu_bg'), note('toolu_bg'), asst({ type: 'text', text: '舊通知，沒有新內容' })]);
  assert.match(refusal(ACTIVE, file), /build is open/);
});

test('an async Agent is pending until its notification', () => {
  const launch = [
    asst({ type: 'tool_use', id: 'toolu_ag', name: 'Agent', input: { prompt: 'build' } }),
    user([{ type: 'tool_result', tool_use_id: 'toolu_ag', content: [{ type: 'text', text: 'Async agent launched successfully.' }] }]),
  ];
  assert.equal(pendingWork(launch), true);
  assert.equal(pendingWork([...launch, note('toolu_ag')]), false);
});

test('a notification carried by a queued_command attachment clears the background task', () => {
  const queued = (id) => ({ type: 'attachment', attachment: { type: 'queued_command', prompt: '<task-notification>\n<task-id>x</task-id>\n<tool-use-id>' + id + '</tool-use-id>\n<status>completed</status>\n</task-notification>' } });
  assert.equal(pendingWork([bg('toolu_bg')]), true);
  assert.equal(pendingWork([bg('toolu_bg'), queued('toolu_bg')]), false);
});

test('a foreground Agent that already returned is not pending', () => {
  assert.equal(pendingWork([
    asst({ type: 'tool_use', id: 'toolu_fg', name: 'Agent', input: { prompt: 'read' } }),
    user([{ type: 'tool_result', tool_use_id: 'toolu_fg', content: 'the reader found three lines' }]),
  ]), false);
});

test('a SendMessage with no notification after it is pending', () => {
  const sent = asst({ type: 'tool_use', id: 'toolu_sm', name: 'SendMessage', input: { to: 'a1', message: 'go on' } });
  assert.equal(pendingWork([note('toolu_old'), sent]), true);
  assert.equal(pendingWork([sent, note('toolu_old')]), false);
});

test('no active task, no stage, an away user or an unreadable transcript lets the stop through', () => {
  const file = transcript([asst({ type: 'text', text: 'done' })]);
  assert.equal(refusal(null, file), null);
  assert.equal(refusal({ active: false, stage: 'build' }, file), null);
  assert.equal(refusal({ active: true }, file), null);
  assert.equal(refusal({ active: true, stage: 'plan', awayAt: Date.now() }, file), null);
  assert.equal(refusal(ACTIVE, path.join(mkTmp('fankeel-stop-'), 'missing.jsonl')), null);
});

// docs/99-archive/2026-11-16-away-stuck-design.md §6: the handover branch.
const PRE = { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const HANDED = { active: true, stage: 'build', preanswer: PRE, handoverAt: '2026-11-16T01:00:00.000Z' };
const idle = () => transcript([user('交棒'), asst({ type: 'text', text: '等人回來' })]);

test('handed over and silent since: inHandover is true; spokeAt at or after the handover clears it', () => {
  assert.equal(inHandover(HANDED), true);
  assert.equal(inHandover({ ...HANDED, spokeAt: Date.parse(HANDED.handoverAt) - 1 }), true);
  assert.equal(inHandover({ ...HANDED, spokeAt: Date.parse(HANDED.handoverAt) + 1 }), false);
  assert.equal(inHandover({ active: true, stage: 'build' }), false);
  assert.equal(inHandover({ ...HANDED, active: false }), false);
});

test('spokeAt is measured against the later of handoverAt and leavingAt', () => {
  const leaving = Date.parse(HANDED.handoverAt) + 60000;
  const data = { ...HANDED, leavingAt: leaving, spokeAt: leaving - 1 };
  assert.equal(inHandover(data), true);
  assert.equal(inHandover({ ...data, spokeAt: leaving }), false);
});

test('the handover refusal names task.js stuck and the session, and drops the end-again line', () => {
  const r = refusal(HANDED, idle(), 'sid-1');
  assert.match(r, /交棒中，路線還沒走完：做下一步。真的沒有能做的/);
  assert.match(r, /task\.js" stuck "<卡在哪>" --run "<要人打的那一行>" --session sid-1/);
  assert.doesNotMatch(r, /end the turn again/);
});

test('an unseen stuck lets a handed-over stop through; a seen one does not', () => {
  const stuck = { at: '2026-11-16T02:00:00.000Z', why: 'rm 未列清單', run: 'rm a.js', by: 'model' };
  assert.equal(refusal({ ...HANDED, stuck: [stuck] }, idle(), 'sid-1'), null);
  assert.match(refusal({ ...HANDED, stuck: [{ ...stuck, seen: '2026-11-16T03:00:00.000Z' }] }, idle(), 'sid-1'), /交棒中/);
});

test('handed over, background work or awayAt still let the stop through', () => {
  const file = transcript([user('go'), bg('toolu_h'), user([{ type: 'tool_result', tool_use_id: 'toolu_h', content: 'Command running in background' }])]);
  assert.equal(refusal(HANDED, file, 'sid-1'), null);
  assert.equal(refusal({ ...HANDED, awayAt: Date.now() }, idle(), 'sid-1'), null);
});

test('a user who spoke since the handover gets the ordinary idle-stage text', () => {
  const r = refusal({ ...HANDED, spokeAt: Date.parse(HANDED.handoverAt) + 1 }, idle(), 'sid-1');
  assert.match(r, /build is open/);
});

test('nudgeStep: same stage and HEAD counts up, the third releases, a change starts over', () => {
  assert.equal(NUDGE_LIMIT, 3);
  const a = nudgeStep(undefined, 'build', 'abc');
  assert.deepEqual(a, { release: false, nudge: { count: 1, stage: 'build', head: 'abc' } });
  const b = nudgeStep(a.nudge, 'build', 'abc');
  assert.deepEqual(b, { release: false, nudge: { count: 2, stage: 'build', head: 'abc' } });
  const c = nudgeStep(b.nudge, 'build', 'abc');
  assert.deepEqual(c, { release: true, nudge: { count: 0, stage: 'build', head: 'abc' } });
  assert.equal(nudgeStep(b.nudge, 'verify', 'abc').nudge.count, 1);
  assert.equal(nudgeStep(b.nudge, 'build', 'def').nudge.count, 1);
  assert.equal(nudgeStep({ count: 'x', stage: 'build', head: 'abc' }, 'build', 'abc').nudge.count, 1);
});

// hooks/stop.js end to end, handed over.
const HOOK = path.join(__dirname, '..', 'hooks', 'stop.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f6';

function handedProject(extra) {
  const root = mkTmp('fankeel-stop-away-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  const file = path.join(root, '.fankeel', 'sessions', SID + '.json');
  fs.writeFileSync(file, JSON.stringify(Object.assign({
    task: 't', claims: [], stage: 'build', active: true, started: '2026-11-16T00:00:00.000Z',
    updated: new Date().toISOString(), preanswer: PRE, handoverAt: HANDED.handoverAt,
  }, extra)));
  const tp = path.join(root, 'transcript.jsonl');
  fs.writeFileSync(tp, JSON.stringify(asst({ type: 'text', text: '等人回來' })) + '\n');
  return { root, file, tp };
}

function fireStop(p, active) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SID, cwd: p.root, hook_event_name: 'Stop', stop_hook_active: active, transcript_path: p.tp }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: p.root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
}

const record = (p) => JSON.parse(fs.readFileSync(p.file, 'utf8'));

test('hook: handed over, stop_hook_active true and no stuck is still blocked', () => {
  const p = handedProject();
  const out = JSON.parse(fireStop(p, true));
  assert.equal(out.decision, 'block');
  assert.match(out.reason, /交棒中，路線還沒走完/);
  assert.equal(record(p).nudge.count, 1);
});

test('hook: the third push at one stage and one HEAD writes a stop stuck and lets it through', () => {
  const p = handedProject();
  assert.equal(JSON.parse(fireStop(p, false)).decision, 'block');
  assert.equal(JSON.parse(fireStop(p, true)).decision, 'block');
  assert.equal(fireStop(p, true), '');
  const data = record(p);
  assert.equal(data.stuck.length, 1);
  assert.equal(data.stuck[0].by, 'stop');
  assert.equal(data.stuck[0].why, NUDGE_WHY);
  assert.equal(data.nudge.count, 0);
  assert.equal(fireStop(p, true), '', 'the unseen stuck now lets every stop through');
});

test('hook: a nudge left at another stage or HEAD starts over at one', () => {
  const p = handedProject({ nudge: { count: 2, stage: 'plan', head: 'zzzzzzz' } });
  assert.equal(JSON.parse(fireStop(p, true)).decision, 'block');
  assert.equal(record(p).nudge.count, 1);
  assert.equal(record(p).nudge.stage, 'build');
});

test('hook: spokeAt after handoverAt lets a stop_hook_active stop through', () => {
  const p = handedProject({ spokeAt: Date.parse(HANDED.handoverAt) + 1000 });
  assert.equal(fireStop(p, true), '');
  assert.equal(record(p).nudge, undefined);
});

test('hook: not handed over, stop_hook_active true still goes through (idle-stage unchanged)', () => {
  const p = handedProject({ preanswer: undefined, handoverAt: undefined });
  assert.equal(fireStop(p, true), '');
});

test('an unseen stuck on a session not handed over still gets the ordinary idle-stage text', () => {
  const stuck = { at: '2026-11-16T02:00:00.000Z', why: 'no listed change', run: 'node x.js', by: 'model' };
  assert.match(refusal({ ...ACTIVE, stuck: [stuck] }, idle(), 'sid-1'), /build is open/);
});

test('hook: handed over with a background task in the transcript lets the stop through untouched', () => {
  const p = handedProject();
  fs.writeFileSync(p.tp, [user('go'), bg('toolu_hb'), user([{ type: 'tool_result', tool_use_id: 'toolu_hb', content: 'Command running in background' }])]
    .map((e) => JSON.stringify(e)).join('\n') + '\n');
  assert.equal(fireStop(p, true), '');
  assert.equal(record(p).nudge, undefined);
});

// judge-12 in the handover branch: a turn the stop lets through still owes the judgement block,
// once (stop_hook_active), and that block is no nudge.
test('hook: handed over and let through, a filed judgement unreported is blocked once without a nudge', () => {
  const stuck = { at: '2026-11-16T02:00:00.000Z', why: 'x', run: 'node x.js', by: 'model' };
  const p = handedProject({ stuck: [stuck] });
  const filed = 'fankeel — judgement filed: x.md\n\nreply:\njudged: Which?\nmodel: m\nfiled: x.md\n\n選 b。';
  fs.writeFileSync(p.tp, [user('/fankeel-ask x'), user([{ type: 'tool_result', tool_use_id: 't', content: filed }])]
    .map((e) => JSON.stringify(e)).join('\n') + '\n');
  const out = JSON.parse(fireStop(p, false));
  assert.equal(out.decision, 'block');
  assert.match(out.reason, /judged:|accepted:/);
  assert.equal(record(p).nudge, undefined);
  assert.equal(fireStop(p, true), '');
});

test('hook: handed over with awayAt set lets the stop through untouched', () => {
  const p = handedProject({ awayAt: Date.now() });
  assert.equal(fireStop(p, true), '');
  assert.equal(record(p).nudge, undefined);
});

// 2026-11-18 (judgement ask-refusal-casing-normalize, follow-up): a Workflow
// launched in the background reports by task-notification like an async Agent.
test('a background Workflow is pending until its notification', () => {
  const launch = [
    asst({ type: 'tool_use', id: 'toolu_wf', name: 'Workflow', input: { scriptPath: 'w.js' } }),
    user([{ type: 'tool_result', tool_use_id: 'toolu_wf', content: [{ type: 'text', text: 'Workflow launched in background. Task ID: wqjnl44is' }] }]),
  ];
  assert.equal(pendingWork(launch), true);
  assert.equal(pendingWork([...launch, note('toolu_wf')]), false);
});

// An ask-only entry (judge.js open, no task) whose judgement is already filed
// has no next step to push: the turn is the user's.
test('an ask-only entry with a filed judgement lets the stop through; before the record it is still refused', () => {
  const ASK = { active: true, stage: 'ask', class: 'ask', task: '' };
  const filed = user([{ type: 'tool_result', tool_use_id: 'toolu_rec', content: 'fankeel — judgement filed: F:/p/docs/judgements/2026-11-18-x.md\nindex row: x' }]);
  const before = transcript([user('/fankeel-ask q'), asst({ type: 'text', text: '寫 brief' })]);
  const after = transcript([user('/fankeel-ask q'), filed, asst({ type: 'text', text: '判決已歸檔' })]);
  assert.match(refusal(ASK, before), /ask is open/);
  assert.equal(refusal(ASK, after), null);
  assert.match(refusal(Object.assign({}, ASK, { task: 't' }), after), /ask is open/);
});
