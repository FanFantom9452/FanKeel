'use strict';
// build-20: a build group's report carries the plan's stem, so two plans built
// at once no longer overwrite each other's build-g1.md, and guard.js still
// keeps every other agent off it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { handoffPath, markFiles, liveMarks, dirFor } = require('../lib/handoff.js');
const tmp = require('./tmp.js');

const DATA = { stage: 'build', started: '2026-11-10T05:04:24.000Z' };
const DIR = '/r/.fankeel/build/task-20261110T050424/';
const A = '/p/docs/plans/2026-11-10-patrol-a-guard.md';
const B = '/p/docs/plans/2026-11-10-patrol-b-render.md';
const T = Date.parse('2026-11-10T06:00:00.000Z');

function taskDir(root) {
  const dir = dirFor(root, DATA);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function put(file, ms) {
  fs.writeFileSync(file, 'x\n');
  fs.utimesSync(file, ms / 1000, ms / 1000);
  return file;
}

function transcript(dir, id, prompt) {
  const f = path.join(dir, 'agent-' + id + '.jsonl');
  fs.writeFileSync(f, JSON.stringify({ type: 'user', message: { role: 'user', content: prompt } }) + '\n');
  return f;
}

test('two plans\' group 1 get two report files', () => {
  const a = handoffPath('/r', DATA, 'build', undefined, 1, A);
  const b = handoffPath('/r', DATA, 'build', undefined, 1, B);
  assert.equal(a, DIR + 'build-g1-2026-11-10-patrol-a-guard.md');
  assert.equal(b, DIR + 'build-g1-2026-11-10-patrol-b-render.md');
  assert.equal(handoffPath('/r', DATA, 'build', 2, 3, A), DIR + 'build-2-g3-2026-11-10-patrol-a-guard.md');
});

test('with no group the plan changes nothing, and with nothing on disk the group name is the plain one', () => {
  assert.equal(handoffPath('/r', DATA, 'build', undefined, undefined, A), DIR + 'build.md');
  assert.equal(handoffPath('/r', DATA, 'build', undefined, 1), DIR + 'build-g1.md');
});

test('a reader that knows only the group gets the newest stem-bearing report, never a commit, failure or other group\'s file', () => {
  const root = tmp('fankeel-group-report-');
  const dir = taskDir(root);
  put(path.join(dir, 'build-g1-2026-11-10-patrol-a-guard.md'), T);
  put(path.join(dir, 'build-g1-2026-11-10-patrol-b-render.md'), T + 5000);
  put(path.join(dir, 'build-g1-2026-11-10-patrol-a-guard-commit.md'), T + 9000);
  put(path.join(dir, 'build-g1-failed.md'), T + 9000);
  put(path.join(dir, 'build-g12-2026-11-10-patrol-c.md'), T + 9000);
  const got = handoffPath(root, DATA, 'build', undefined, 1);
  assert.ok(got.endsWith('/build-g1-2026-11-10-patrol-b-render.md'), got);
});

test('a group mark is finished by its stem-bearing report, and a newer commit file alone does not finish it', () => {
  const root = tmp('fankeel-group-report-');
  const dir = taskDir(root);
  const data = Object.assign({}, DATA, { inflight: [{ stage: 'build', kind: 'group', group: 1, at: T, agentId: 'g1' }] });
  put(path.join(dir, 'build-g1-2026-11-10-patrol-a-guard-commit.md'), T + 1000);
  assert.equal(liveMarks(root, data).length, 1);
  put(path.join(dir, 'build-g1-2026-11-10-patrol-a-guard.md'), T + 2000);
  assert.equal(liveMarks(root, data).length, 0);
});

test('await watches the report named by the plan the brain was sent with, else the plan passed in; close keeps build.md', () => {
  const root = tmp('fankeel-group-report-');
  const dir = tmp('fankeel-group-report-agents-');
  const sent = markFiles(root, DATA, { kind: 'group', group: 1 }, transcript(dir, 'a1', 'build group 1 --plan ' + A), B);
  assert.ok(sent.handoff.endsWith('/build-g1-2026-11-10-patrol-a-guard.md'), sent.handoff);
  const bare = markFiles(root, DATA, { kind: 'group', group: 2 }, transcript(dir, 'n2', 'build group 2'), B);
  assert.ok(bare.handoff.endsWith('/build-g2-2026-11-10-patrol-b-render.md'), bare.handoff);
  const close = markFiles(root, DATA, { kind: 'close', group: 1 }, transcript(dir, 'c1', 'build close'), A);
  assert.ok(close.handoff.endsWith('/build.md'), close.handoff);
});

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000044';

test('a group brain\'s brief names a report file that carries its plan\'s stem', () => {
  const root = tmp('fankeel-group-report-brief-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.mkdirSync(path.join(root, '.fankeel', 'build', 'spawn'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['build'] }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 'two plans at once', claims: [], stage: 'build', active: true,
    started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
  }));
  fs.writeFileSync(path.join(root, '.fankeel', 'build', 'spawn', 'a1.json'), JSON.stringify({ prompt: 'build group 1 --plan docs/plans/2026-11-10-patrol-a-guard.md' }));
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fankeel:fankeel-brain' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-group-report-cfg-') }),
  });
  const brief = JSON.parse(out).hookSpecificOutput.additionalContext;
  assert.match(brief, /^ {2}- group report: \S*\/build-g1-<plan>\.md instead of \S*\/build\.md — /m);
});

const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000045';
const STARTED = '2026-09-29T13:50:57.123Z';

// What guard.js says to a researcher writing <name> into this build's task directory.
function guardWrite(name) {
  const root = tmp('fankeel-group-report-guard-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), JSON.stringify({ task: 't', stage: 'build', active: true, started: STARTED, updated: STARTED }) + '\n');
  const file = path.join(root, '.fankeel', 'build', 'task-20260929T135057', name);
  const out = execFileSync(process.execPath, [GUARD], {
    input: JSON.stringify({ session_id: MINE, cwd: root, agent_type: 'fankeel:fankeel-researcher', agent_id: 'a1', tool_name: 'Write', tool_input: { file_path: file, content: 'x' } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-group-report-cfg-') }),
  });
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision : 'allow';
}

test('another agent may not overwrite a group report that carries a plan stem; its commit and failure files stay writable', () => {
  assert.equal(guardWrite('build-g1-2026-11-10-patrol-a-guard.md'), 'deny');
  assert.equal(guardWrite('build-2-g3-2026-11-10-patrol-b-render.md'), 'deny');
  assert.equal(guardWrite('build-g1.md'), 'deny');
  assert.equal(guardWrite('build-g1-2026-11-10-patrol-a-guard-commit.md'), 'allow');
  assert.equal(guardWrite('build-g1-failed.md'), 'allow');
  assert.equal(guardWrite('build-sources.md'), 'allow');
});

test('a group answer file, a backup of a group report and another stage\'s group file are not the build report', () => {
  assert.equal(guardWrite('build-g1-x-answer.md'), 'allow');
  assert.equal(guardWrite('build-g1-x.md.bak'), 'allow');
  assert.equal(guardWrite('survey-g1-x.md'), 'allow');
});
