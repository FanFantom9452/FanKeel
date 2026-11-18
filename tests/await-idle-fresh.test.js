'use strict';

// cache-1 (survey 2026-11-18): an agent idle past five minutes is not resumed
// by SendMessage — the prompt cache has expired, and the resume writes its
// whole context into it again (bae6cf91: ten agents, up to 2.7 times over).
// `await.js --resume <id>` says `send` inside the five minutes and `fresh`
// past them, and a gate's handoff line says to run it before resuming.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { main: awaitMain, lineFor } = require('../scripts/await.js');
const registry = require('../lib/registry.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000c1';
const AGENT = 'a7c1e0';
const MARK = { stage: 'plan', at: 1, agentId: AGENT };

let n = 0;
function session({ idleMs, inflight = MARK } = {}) {
    const slug = 'F--c' + (++n);
    const root = tmp('fankeel-await-fresh-root-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({ active: true, stage: 'plan', started: '2026-11-18T10:00:00.000Z',
        moves: [['plan', 1]], ...(inflight ? { inflight } : {}) }));
    const config = tmp('fankeel-await-fresh-config-');
    const project = path.join(config, 'projects', slug);
    fs.mkdirSync(path.join(project, SID, 'subagents'), { recursive: true });
    fs.writeFileSync(path.join(project, SID + '.jsonl'), 'x\n');
    if (idleMs !== undefined) {
        const own = path.join(project, SID, 'subagents', 'agent-' + AGENT + '.jsonl');
        fs.writeFileSync(own, JSON.stringify({ type: 'user', message: { content: 'plan' } }) + '\n'
            + JSON.stringify({ type: 'assistant', message: { id: 'm1', content: [{ type: 'tool_use', id: 'toolu_h', name: 'SubagentHandback', input: {} }] } }) + '\n'
            + JSON.stringify({ type: 'user', timestamp: new Date(Date.now() + 60000).toISOString(), message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_h', content: '{"success":true}' }] } }) + '\n');
        const t = (Date.now() - idleMs) / 1000;
        fs.utimesSync(own, t, t);
    }
    return { root, env: { CLAUDE_CONFIG_DIR: config }, task: path.join(root, '.fankeel', 'build', 'task-20261118T100000').replace(/\\/g, '/') };
}
const marked = (g) => registry.inflights(registry.readSession(g.root, SID)).some((m) => m.agentId === AGENT);

test('inside five minutes --resume says send and leaves the mark', async () => {
    const g = session({ idleMs: 60 * 1000 });
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.equal(out.code, undefined);
    assert.match(out.text, /^send a7c1e0 — idle \d+s, inside the 5-minute cache: SendMessage it as your rules say\.$/, out.text);
    assert.ok(marked(g), 'a resumed agent keeps its mark');
});

test('past five minutes --resume says fresh, names the report and the answer, and clears the mark', async () => {
    const g = session({ idleMs: 10 * 60 * 1000 });
    fs.mkdirSync(g.task, { recursive: true });
    fs.writeFileSync(path.join(g.task, 'plan.md'), 'report\n');
    fs.writeFileSync(path.join(g.task, 'plan-answer.md'), 'answer\n');
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.match(out.text, /^fresh a7c1e0 — idle \d+s, past the 5-minute cache: /, out.text);
    assert.ok(out.text.includes('Do not SendMessage it; dispatch a fresh `fankeel:fankeel-brain`, prompt `plan` plus `Your last report: ' + g.task + '/plan.md. The user\'s answer is in ' + g.task + '/plan-answer.md.`'), out.text);
    assert.ok(!marked(g), 'the idle agent\'s mark is gone, so the controller may dispatch another');
});

test('past five minutes with no report and no answer on disk, fresh says none written yet and names no answer', async () => {
    const g = session({ idleMs: 10 * 60 * 1000 });
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.ok(out.text.includes('prompt `plan` plus `Your last report: none written yet.`, then run await as your rules say.'), out.text);
    assert.doesNotMatch(out.text, /answer is in/);
});

test('the stalled line has the controller run --resume before its one SendMessage', () => {
    const text = lineFor('stalled', { agentId: 'abrain', session: SID, waiting: ['ac35'], worktrees: ['F:/r/.claude/worktrees/agent-ac35'], idleMs: 180000 });
    assert.match(text, /^stalled abrain — it launched ac35 and says it waits, but nothing was written for 3 minutes\. Run `node .*\/scripts\/await\.js --resume abrain --session aaaaaaaa-0000-4000-8000-0000000000c1` first: on `send`, SendMessage it once to resume and run await again; on `fresh`, stop it and dispatch the fresh one it names, its prompt also listing the commits since this stage began and the uncommitted worktrees below;/, text);
    assert.match(text, / stalled a second time: stop it and dispatch a fresh one whose prompt lists the commits since this stage began and the uncommitted worktrees: F:\/r\/\.claude\/worktrees\/agent-ac35\.$/, text);
});

test('an agent with no transcript on disk is resumed as before', async () => {
    const g = session({});
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.equal(out.text, 'send a7c1e0 — its transcript is not on disk, so how long it has idled is unknown: SendMessage it as your rules say.');
});

test('a gate handoff ends with the resume line naming the agent; its first line is unchanged', async () => {
    const g = session({ idleMs: 1000 });
    fs.mkdirSync(g.task, { recursive: true });
    fs.writeFileSync(path.join(g.task, 'plan.md'), 'report\n');
    const out = await awaitMain(['--session', SID, '--root', g.root, '--timeout', '2'], g.env);
    const lines = out.text.split('\n');
    assert.match(lines[0], /^handoff .*\/plan\.md — print this path and ask its gate/, out.text);
    assert.match(lines[lines.length - 1], /^resume: before any SendMessage to a7c1e0 after this gate, run `node .*\/scripts\/await\.js --resume a7c1e0 --session aaaaaaaa-0000-4000-8000-0000000000c1` and do what its line says\.$/, out.text);
});

test('a handoff with no agent to name has no resume line', async () => {
    const g = session({ inflight: null });
    fs.mkdirSync(g.task, { recursive: true });
    fs.writeFileSync(path.join(g.task, 'plan.md'), 'report\n');
    const out = await awaitMain(['--session', SID, '--root', g.root, '--timeout', '2'], g.env);
    assert.match(out.text, /^handoff /, out.text);
    assert.doesNotMatch(out.text, /\nresume: /);
});

test('--resume with no such session exits 1', async () => {
    const g = session({});
    const out = await awaitMain(['--resume', AGENT, '--session', 'bbbbbbbb-0000-4000-8000-000000000000', '--root', g.root], g.env);
    assert.equal(out.code, 1);
    assert.match(out.text, /^await\.js: no session bbbbbbbb/);
});
