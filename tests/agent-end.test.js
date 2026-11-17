'use strict';

// The Pane's agent tree tells a running subagent from a stopped one by the
// stops hooks/agent-end.js records: SubagentStop writes one, SubagentStart
// (a SendMessage starting a stopped agent again) takes it away.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const mkTmp = require('./tmp.js');
const { readEnds } = require('../lib/agentends.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'agent-end.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-0000000000e1';

function project(active) {
  const root = mkTmp('fankeel-agent-end-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 't', claims: [], stage: 'build', active, started: '2026-10-16T00:00:00.000Z', updated: new Date().toISOString(),
  }));
  return root;
}

function fire(root, event, id) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: event, agent_id: id, agent_type: 'fankeel:fankeel-reader' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
}

test('a SubagentStop records when the agent stopped, and its SubagentStart takes the record away', () => {
  const root = project(true);
  const before = Date.now();
  assert.equal(fire(root, 'SubagentStop', 'a1'), '');
  fire(root, 'SubagentStop', 'a2');
  const ended = readEnds(root, SESSION);
  assert.deepEqual(Object.keys(ended).sort(), ['a1', 'a2']);
  assert.ok(ended.a1 >= before && ended.a1 <= Date.now());
  assert.equal(fire(root, 'SubagentStart', 'a1'), '');
  assert.deepEqual(Object.keys(readEnds(root, SESSION)), ['a2']);
});

test('a session with no active task gets no file', () => {
  const root = project(false);
  fire(root, 'SubagentStop', 'a1');
  assert.equal(fs.existsSync(path.join(root, '.fankeel', 'build', 'agents-' + SESSION + '.json')), false);
});

test('the manifest runs agent-end.js on SubagentStart and on SubagentStop', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.claude-plugin', 'plugin.json'), 'utf8'));
  for (const event of ['SubagentStart', 'SubagentStop']) {
    const commands = manifest.hooks[event].flatMap((m) => m.hooks.map((h) => h.command));
    assert.ok(commands.some((c) => c.includes('hooks/agent-end.js')), event);
  }
});

const { handoffPath } = require('../lib/handoff.js');
const registry = require('../lib/registry.js');

function brainProject(mark) {
  const root = project(true);
  const file = path.join(root, '.fankeel', 'sessions', SESSION + '.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  data.inflight = mark;
  fs.writeFileSync(file, JSON.stringify(data));
  return { root, data };
}

test('a stage agent stopping with no hand-off leaves one line; its restart takes it away', () => {
  const { root } = brainProject({ stage: 'build', at: Date.now() - 1000, agentId: 'b1' });
  fire(root, 'SubagentStop', 'b1');
  const got = registry.readSession(root, SESSION).brainEnded;
  assert.equal(got.agent, 'b1');
  assert.equal(got.line, 'brain returned with no hand-off — stage build; last gate: none; stopped: 0');
  fire(root, 'SubagentStart', 'b1');
  assert.equal('brainEnded' in registry.readSession(root, SESSION), false);
});

test('a hand-off written after the dispatch leaves no line', () => {
  const { root, data } = brainProject({ stage: 'build', at: Date.now() - 60000, agentId: 'b1' });
  const file = handoffPath(root, data, 'build');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '# build\n');
  fire(root, 'SubagentStop', 'b1');
  assert.equal('brainEnded' in registry.readSession(root, SESSION), false);
});

test('an agent with no in-flight mark (a reader) leaves no line', () => {
  const { root } = brainProject({ stage: 'build', at: Date.now() - 1000, agentId: 'b1' });
  fire(root, 'SubagentStop', 'r9');
  assert.equal('brainEnded' in registry.readSession(root, SESSION), false);
});

test('stops landing at the same moment are all kept', async () => {
  const root = project(true);
  const lib = path.join(__dirname, '..', 'lib', 'agentends.js');
  const gate = mkTmp('fankeel-agent-end-gate-');
  const go = path.join(gate, 'go');
  const ids = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];
  // A fence, not a clock: each child loads the lib, says it is ready, then
  // polls for `go`. A start time 400 ms ahead was missed by every child a
  // loaded machine took longer than that to start, and the stops no longer
  // landed together. Both sides give up after 60 s.
  const code = (id) => [
    'const fs=require("node:fs");',
    'const a=require(' + JSON.stringify(lib) + ');',
    'fs.writeFileSync(' + JSON.stringify(path.join(gate, id)) + ',"");',
    'const t=Date.now()+60000;',
    'while(!fs.existsSync(' + JSON.stringify(go) + ')){if(Date.now()>t)process.exit(3);Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,2);}',
    'a.markEnded(' + JSON.stringify(root) + ',' + JSON.stringify(SESSION) + ',' + JSON.stringify(id) + ',Date.now());',
  ].join('');
  const exited = new Set();
  // stderr is kept for the message: a throw out of markEnded (a rename
  // lib/registry.js gave up on) and a stop the lock let slip (LOCK_MS in
  // lib/agentends.js) are different causes, and only this tells them apart.
  const runs = ids.map((id) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['-e', code(id)], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    let err = '';
    child.stderr.on('data', (d) => { err += d; });
    child.on('close', (c) => {
      exited.add(id);
      if (c === 0) resolve(); else reject(new Error(id + ' exited ' + c + ': ' + err.trim()));
    });
  }));
  runs.forEach((p) => p.catch(() => {}));
  const until = Date.now() + 60000;
  while (!ids.every((id) => fs.existsSync(path.join(gate, id)))) {
    if (exited.size || Date.now() > until) break;
    await new Promise((r) => setTimeout(r, 20));
  }
  fs.writeFileSync(go, '');
  await Promise.all(runs);
  assert.deepEqual(Object.keys(readEnds(root, SESSION)).sort(), ids, 'a stop was dropped: the lock let two writers overlap (lib/agentends.js LOCK_MS)');
});

// 2026-11-04 (task-20261104T042157): a build close brain started the fast
// suite with run_in_background, ended its turn on it, and was not always woken
// when it finished. The stop is refused while the shell runs and no handoff
// or commit file has been written since the brain's dispatch mark.
const BRAIN = 'b0a1n';

function brainFixture({ ended = false } = {}) {
  const root = mkTmp('fankeel-agent-end-brain-');
  const data = { task: 't', claims: [], stage: 'build', active: true, started: '2026-11-04T04:21:57.000Z', updated: new Date().toISOString(),
    inflight: { stage: 'build', at: Date.now() - 60000, group: 1, kind: 'close', agentId: BRAIN } };
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify(data));
  const config = mkTmp('fankeel-cfg-');
  const transcript = path.join(config, 'projects', 'F--proj', SESSION + '.jsonl');
  const own = path.join(config, 'projects', 'F--proj', SESSION, 'subagents', 'agent-' + BRAIN + '.jsonl');
  fs.mkdirSync(path.dirname(own), { recursive: true });
  fs.writeFileSync(transcript, '');
  const at = new Date().toISOString();
  fs.writeFileSync(own, [
    { type: 'user', timestamp: at, message: { role: 'user', content: 'build close' } },
    { type: 'assistant', timestamp: at, message: { id: 'm1', role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_s', name: 'Bash', input: { command: 'node scripts/suite.js --session ' + SESSION + ' --fast', description: 'fast suite', run_in_background: true } }] } },
    { type: 'user', timestamp: at, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_s', content: 'Command running in background with ID: bsh1' }] }, toolUseResult: { backgroundTaskId: 'bsh1' } },
    { type: 'assistant', timestamp: at, message: { id: 'm2', role: 'assistant', content: [{ type: 'text', text: 'waiting' }] } },
  ].map((e) => JSON.stringify(e)).join('\n') + '\n');
  const tmpdir = mkTmp('fankeel-agent-end-tmp-');
  const tasks = path.join(tmpdir, 'claude', 'F--proj', SESSION, 'tasks');
  fs.mkdirSync(tasks, { recursive: true });
  fs.writeFileSync(path.join(tasks, 'bsh1.output'), '# pass 120\n' + (ended ? '[exited with code 0]\n' : ''));
  return { root, data, config, transcript, own, tmpdir };
}

function stopBrain(f, extra = {}) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: f.root, hook_event_name: 'SubagentStop', agent_id: BRAIN, agent_type: 'fankeel:fankeel-brain',
      transcript_path: f.transcript, agent_transcript_path: f.own, last_assistant_message: 'waiting', ...extra }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: f.root, CLAUDE_CONFIG_DIR: f.config, TEMP: f.tmpdir, TMP: f.tmpdir, TMPDIR: f.tmpdir }),
  });
}

test('a brain that stops with its own background suite still running and no handoff is refused, told which shell and to --wait', () => {
  const f = brainFixture();
  const out = JSON.parse(stopBrain(f));
  assert.equal(out.decision, 'block');
  assert.match(out.reason, /`fast suite` \(bsh1, output [^)]*bsh1\.output\)/);
  assert.match(out.reason, /suite\.js --session \S+ --wait <sha>/);
  assert.equal(readEnds(f.root, SESSION)[BRAIN], undefined, 'a refused stop is no stop');
  // The derived transcript path serves where the payload carries none.
  assert.equal(JSON.parse(stopBrain(f, { agent_transcript_path: undefined })).decision, 'block');
});

test('the same brain stops freely once the shell ended, once its handoff is written, on the stop after a refusal, and when it is not a brain', () => {
  assert.equal(stopBrain(brainFixture({ ended: true })), '');
  const f = brainFixture();
  assert.equal(stopBrain(f, { stop_hook_active: true }), '');
  assert.equal(stopBrain(f, { agent_type: 'fankeel:fankeel-reader' }), '');
  const handoff = handoffPath(f.root, f.data, 'build');
  fs.mkdirSync(path.dirname(handoff), { recursive: true });
  fs.writeFileSync(handoff, '# build\n');
  assert.equal(stopBrain(f), '');
  assert.ok(readEnds(f.root, SESSION)[BRAIN] > 0);
});

test('a commit file written after the dispatch mark lets the brain stop with its shell still running and no handoff', () => {
  const f = brainFixture();
  assert.equal(JSON.parse(stopBrain(f)).decision, 'block');
  const { markFiles } = require('../lib/handoff.js');
  const commit = markFiles(f.root, f.data, f.data.inflight, f.own).commit[0];
  fs.mkdirSync(path.dirname(commit), { recursive: true });
  fs.writeFileSync(commit, 'feat: x\n');
  const later = new Date(f.data.inflight.at + 30000);
  fs.utimesSync(commit, later, later);
  assert.equal(stopBrain(f), '');
});

test('the refusal follows the output path the shell result names, where the harness keeps it under a hashed directory', () => {
  const f = brainFixture();
  const hashed = path.join(f.tmpdir, 'claude', '1364a758df1573a4', SESSION, 'tasks', 'bsh1.output');
  fs.mkdirSync(path.dirname(hashed), { recursive: true });
  fs.writeFileSync(hashed, '# pass 3\n');
  fs.rmSync(path.join(f.tmpdir, 'claude', 'F--proj'), { recursive: true });
  const body = fs.readFileSync(f.own, 'utf8').replace('Command running in background with ID: bsh1',
    'Command running in background with ID: bsh1. Output is being written to: ' + JSON.stringify(hashed).slice(1, -1) + '. You will be notified');
  fs.writeFileSync(f.own, body);
  assert.equal(JSON.parse(stopBrain(f)).decision, 'block');
  fs.appendFileSync(hashed, '[exited with code 0]\n');
  assert.equal(stopBrain(f), '');
});
