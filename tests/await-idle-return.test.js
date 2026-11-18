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
// `prompt` is line 1 of the agent's transcript: lib/handoff.js markFiles reads
// a bare `build` there as a close brain, so a group brain is sent `build group 7`.
function session({ stage = 'plan', prompt = stage, mark = PLAN_MARK, idleMs = 1000, lines = [] } = {}) {
    const slug = 'F--w' + (++n);
    const root = tmp('fankeel-await-return-root-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({ active: true, stage, started: STARTED, moves: [[stage, 1]], inflight: mark }));
    const config = tmp('fankeel-await-return-config-');
    const project = path.join(config, 'projects', slug);
    fs.mkdirSync(path.join(project, SID, 'subagents'), { recursive: true });
    fs.writeFileSync(path.join(project, SID + '.jsonl'), 'x\n');
    const own = path.join(project, SID, 'subagents', 'agent-' + AGENT + '.jsonl');
    fs.writeFileSync(own, [JSON.stringify({ type: 'user', message: { content: prompt } }), ...lines].join('\n') + '\n');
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
    const g = session({ stage: 'build', prompt: 'build group 7', mark: GROUP_MARK });
    fs.writeFileSync(path.join(g.task, 'build-g7.md'), WORKFLOW);
    const out = await awaitMain(['--session', SID, '--root', g.root, '--agent', AGENT, '--timeout', '2'], g.env);
    const lines = out.text.split('\n');
    assert.ok(lines[0].startsWith('group 7, agent a7c2e0: workflow /r/.fankeel/build/p/workflow-g7.js — '), out.text);
    assert.match(lines[lines.length - 1], /^resume: when the run returns, run `node .*\/scripts\/await\.js --resume a7c2e0 --session aaaaaaaa-0000-4000-8000-0000000000c2` before that SendMessage and do what its line says\.$/, out.text);
});

test('inside five minutes after a workflow hand-over, --resume says send and keeps the mark', async () => {
    const g = session({ stage: 'build', prompt: 'build group 7', mark: GROUP_MARK, idleMs: 60 * 1000 });
    fs.writeFileSync(path.join(g.task, 'build-g7.md'), WORKFLOW);
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.match(out.text, /^send a7c2e0 — idle \d+s, inside the 5-minute cache: SendMessage it as your rules say\.$/, out.text);
    assert.ok(marked(g));
});

test('past five minutes after a workflow hand-over, --resume has the run\'s result written to scratch and the group\'s fresh brain read it', async () => {
    const g = session({ stage: 'build', prompt: 'build group 7', mark: GROUP_MARK, idleMs: 10 * 60 * 1000 });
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
    const g = session({ lines: [...shell(outputFile('running\n')), ...HANDBACK] });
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
    const g = session({ lines: [...shell(outputFile('done\n[exited with code 0]\n')), ...HANDBACK] });
    fs.writeFileSync(path.join(g.task, 'plan.md'), 'report\n');
    const out = await awaitMain(['--session', SID, '--root', g.root, '--timeout', '2'], g.env);
    assert.match(out.text, /^handoff /, out.text);
    assert.doesNotMatch(out.text, /\nwake: /);
});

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
    assert.ok(text.includes('  - workflow script: a `groups` row of three or more goes as one Workflow (`## On a build stage`). A prompt ending `Workflow returned: read <file>` is that message: Read it.'), text);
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
