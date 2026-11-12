'use strict';
// conversation.js --rewrites: the report lib/rewrite.js reportOf prints, read
// off a session's own transcript and its agents', or off a bundle's parts.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const bundle = require('../lib/bundle.js');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'conversation.js');
const A = 'bbbbbbbb-1111-2222-3333-444444444444';
const T = (m, s) => new Date(Date.UTC(2026, 10, 13, 10, m, s)).toISOString();
const use = (write, read, input) => ({ input_tokens: input || 0, output_tokens: 10, cache_read_input_tokens: read, cache_creation_input_tokens: write });
const ask = (id, m, s, u, content, side) => ({ type: 'assistant', ...(side === false ? {} : { isSidechain: true }), requestId: id, timestamp: T(m, s),
    message: { model: 'claude-sonnet-5-5', content: content || [{ type: 'text', text: 'ok' }], usage: u } });
const tool = (id, name, input) => ({ type: 'tool_use', id, name, input: input || {} });
const result = (id, m, s) => ({ type: 'user', isSidechain: true, timestamp: T(m, s),
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'done' }] } });
const MAIN = [
    { type: 'user', timestamp: T(0, 0), message: { role: 'user', content: 'go' } },
    ask('m1', 0, 1, use(100, 0, 10), null, false),
];
const AGENT = [
    ask('q1', 0, 0, use(20000, 0, 10), [tool('tu1', 'Agent', { description: 'read' })]),
    result('tu1', 7, 0),
    ask('q2', 7, 1, use(21000, 0, 10)),
    ask('q3', 7, 30, use(500, 21000), [tool('tu2', 'AskUserQuestion')]),
    result('tu2', 20, 0),
    ask('q4', 20, 5, use(22000, 0)),
    ask('q5', 20, 10, use(200, 22000), [tool('tu3', 'Bash', { command: 'npm test', run_in_background: true })]),
    result('tu3', 20, 11),
    ask('q6', 20, 12, use(100, 22200)),
    { type: 'user', isSidechain: true, timestamp: T(40, 0), origin: { kind: 'task-notification' },
        message: { role: 'user', content: '<task-notification><tool-use-id>tu3</tool-use-id><status>completed</status></task-notification>' } },
    ask('q7', 40, 1, use(22500, 0)),
];
const EVENTS = [
    '  request 2 — gap 7m01s — 等子 agent (Agent) — 5m cache expired',
    '  request 4 — gap 12m35s — 等使用者答關卡 (AskUserQuestion) — 5m cache expired',
    '  request 7 — gap 19m49s — 等背景指令 — 5m cache expired',
];
const jsonl = (lines) => lines.map((l) => JSON.stringify(l)).join('\n') + '\n';

function seed() {
    const cfg = tmp('fankeel-convr-');
    const dir = path.join(cfg, 'projects', 'p');
    const sub = path.join(dir, A, 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    fs.writeFileSync(path.join(dir, A + '.jsonl'), jsonl(MAIN));
    fs.writeFileSync(path.join(sub, 'agent-0a1b.jsonl'), jsonl(AGENT));
    fs.writeFileSync(path.join(sub, 'agent-0a1b.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-reader', description: 'read' }));
    return cfg;
}

test('--session --rewrites reads the main transcript and each agent, and lists the one at ×1.5 or more', () => {
    const out = execFileSync(process.execPath, [SCRIPT, '--session', A, '--config-dir', seed(), '--rewrites'], { encoding: 'utf8' });
    assert.equal(out, [
        'rewrites: 2 transcripts read, 1 at ×1.5 or more',
        'reader 0a1b ×3.8 — peak 22500, written 86300, 3 rewrites',
        ...EVENTS,
        '',
    ].join('\n'));
});

test('--bundle --rewrites names each part and finds the same rewrites', () => {
    const cfg = seed();
    const file = path.join(cfg, 'b.jsonl.gz');
    fs.writeFileSync(file, bundle.pack([A], bundle.filesOf(cfg, A), [], {}));
    const out = execFileSync(process.execPath, [SCRIPT, '--bundle', file, '--rewrites'], { encoding: 'utf8' });
    const lines = out.split('\n');
    assert.equal(lines[0], 'rewrites: 2 transcripts read, 1 at ×1.5 or more');
    assert.equal(lines[1], A + '/subagents/agent-0a1b.jsonl ×3.8 — peak 22500, written 86300, 3 rewrites');
    assert.deepEqual(lines.slice(2, 5), EVENTS);
});

test('--bundle --rewrites counts a main part of sidechain lines only with --sidechain', () => {
    const cfg = tmp('fankeel-convr-');
    const dir = path.join(cfg, 'projects', 'p');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, A + '.jsonl'), jsonl(AGENT));
    const file = path.join(cfg, 'b.jsonl.gz');
    fs.writeFileSync(file, bundle.pack([A], bundle.filesOf(cfg, A), [], {}));
    const run = (...extra) => execFileSync(process.execPath, [SCRIPT, '--bundle', file, '--rewrites', ...extra], { encoding: 'utf8' });
    assert.doesNotMatch(run(), /×3\.8/);
    assert.match(run('--sidechain'), /×3\.8 — peak 22500/);
});

test('--help names --rewrites', () => {
    const out = execFileSync(process.execPath, [SCRIPT, '--help'], { encoding: 'utf8' });
    assert.match(out, /--rewrites/);
});

test('the retro runs --rewrites and returns rewrite: lines; retro-all counts their causes across bundles', () => {
    const agent = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-retro.md'), 'utf8');
    assert.match(agent, /conversation\.js --bundle <path> --rewrites/);
    assert.ok(agent.includes('`rewrite: <agent> ×<N> — request <t> — gap <gap> — <cause> — <ttl> cache expired|still live`'));
    assert.ok(agent.includes('`rewrite: none`'));
    const skill = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-retro-all', 'SKILL.md'), 'utf8');
    assert.ok(skill.includes('rewrite-cause: <cause> — <k>/<n> bundles — <id8> <agent> ×<N>'));
});
