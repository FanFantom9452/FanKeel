'use strict';
// Station v3 §1 (docs/90-agent/plans/2026-11-27-station-v3-design.md): lib/station-v3-card.js answers
// one task's tabs, gate and card from focusOf's one-entry read, never a gather.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const handoff = require('../lib/handoff.js');
const detail = require('../lib/detail.js');
const card = require('../lib/station-v3-card.js');
const tmp = require('./tmp.js');

const SID = 'cccccccc-3333-4333-8333-333333333333';
const line = (o) => JSON.stringify(o) + '\n';

// A git checkout holding one tracked file, then a session begun after that commit which claims it,
// an ignored handoff note and a directory; its configDir holds no transcript unless `talk` writes one.
function fixture(extra) {
    const root = tmp('fankeel-v3card-');
    const g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: root, stdio: 'ignore' });
    g('init', '-q');
    g('config', 'core.autocrlf', 'false');
    fs.writeFileSync(path.join(root, '.gitignore'), '.fankeel/\n');
    fs.writeFileSync(path.join(root, 'a.txt'), 'one\ntwo\nthree\n');
    g('add', '.');
    g('commit', '-q', '-m', 'base');
    registry.ensureLayout(root);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    const data = Object.assign({
        active: true, task: 'v3 card fixture', stage: 'design', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
        started: new Date(Date.now() + 5000).toISOString(), claims: ['a.txt', '.fankeel/build/note.md', 'docs'],
        configDir: path.join(root, 'cfg'), notes: ['first note'],
    }, extra);
    registry.writeSession(root, SID, data);
    fs.mkdirSync(path.join(root, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'build', 'note.md'), 'new one\nnew two\n');
    fs.writeFileSync(path.join(root, 'a.txt'), 'one\nTWO\nthree\n');
    return { root, data };
}

// The session's transcript under cfg/projects/<slug>/, `n` typed messages each answered once.
// `pad` characters are added to each reply.
function talk(f, n, pad) {
    const dir = path.join(f.data.configDir, 'projects', 'F--v3');
    fs.mkdirSync(dir, { recursive: true });
    let text = '';
    for (let i = 0; i < n; i++) {
        const at = new Date(Date.UTC(2026, 10, 27, 9, 0, i)).toISOString();
        text += line({ type: 'user', timestamp: at, message: { role: 'user', content: 'message ' + i } });
        text += line({ type: 'assistant', timestamp: at, requestId: 'r' + i, message: { id: 'm' + i, model: 'claude-sonnet-5-5', content: [{ type: 'text', text: 'reply ' + i + 'x'.repeat(pad || 0) }], usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0 } } });
    }
    fs.writeFileSync(path.join(dir, SID + '.jsonl'), text);
    return dir;
}

const gitIn = (root) => (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: root, stdio: 'ignore' });
// Set a file's mtime to a fixed second, so a rewrite of the same size keeps the stat a memo key is made of.
const stamp = (file, sec) => fs.utimesSync(file, sec, sec);

test('files lists each claimed file with its counts since the task began; a new ignored one is all added', () => {
    const f = fixture();
    const got = card.tabOf(f.root, SID, 'files', {});
    assert.deepEqual(got, { tab: 'files', items: [{ path: 'a.txt', adds: 1, dels: 1 }, { path: '.fankeel/build/note.md', adds: 2, dels: 0 }] });
});

test('files, the diff and the card\'s count leave out a task\'s scratch and a session\'s tmp', () => {
    const scratch = '.fankeel/build/task-20261127T011637/scratch/nums.js';
    const tmpFile = '.fankeel/tmp/cccccccc/brief.md';
    const f = fixture({ claims: ['a.txt', '.fankeel/build/note.md', scratch, tmpFile, 'docs/scratch/kept.md'] });
    for (const rel of [scratch, tmpFile, 'docs/scratch/kept.md']) {
        fs.mkdirSync(path.dirname(path.join(f.root, rel)), { recursive: true });
        fs.writeFileSync(path.join(f.root, rel), 'x\n');
    }
    assert.deepEqual(card.tabOf(f.root, SID, 'files', {}).items.map((i) => i.path), ['a.txt', '.fankeel/build/note.md', 'docs/scratch/kept.md']);
    assert.doesNotMatch(card.tabOf(f.root, SID, 'diff', {}).text, /nums\.js|brief\.md/);
    assert.equal(card.cardOf(f.root, SID, { model: null }).counts.files, 3);
});

test('each stage counts the changed files last written while the entry\'s moves had it there', () => {
    const f = fixture({ moves: [['survey', 1000e3], ['design', 2000e3], ['survey', 3000e3], ['design', 4000e3]] });
    stamp(path.join(f.root, 'a.txt'), 3500);
    stamp(path.join(f.root, '.fankeel', 'build', 'note.md'), 2500);
    const got = card.cardOf(f.root, SID, { model: null }).stages;
    assert.deepEqual(got.map((s) => s.files), [1, 1, 0, 0, 0, 0], 'a.txt in the return to survey, note.md in design');
    stamp(path.join(f.root, 'a.txt'), 500);
    assert.deepEqual(card.cardOf(f.root, SID, { model: null }).stages.map((s) => s.files), [0, 1, 0, 0, 0, 0], 'written before the first move: no stage');
});

test('with no moves a file\'s stage is read off the clock windows', () => {
    const f = fixture({ clock: { survey: [1000e3, 1500e3], design: [2000e3, 2500e3] } });
    stamp(path.join(f.root, 'a.txt'), 1800);
    stamp(path.join(f.root, '.fankeel', 'build', 'note.md'), 9000);
    assert.deepEqual(card.cardOf(f.root, SID, { model: null }).stages.map((s) => s.files), [1, 1, 0, 0, 0, 0]);
});

test('a held files answer is read again once a claimed file changes', () => {
    const f = fixture();
    const memo = new Map();
    assert.equal(card.tabOf(f.root, SID, 'files', { memo }).items[0].adds, 1);
    fs.writeFileSync(path.join(f.root, 'a.txt'), 'one\nTWO\nthree\nfour\n');
    const later = new Date(Date.now() + 60e3);
    fs.utimesSync(path.join(f.root, 'a.txt'), later, later);
    assert.equal(card.tabOf(f.root, SID, 'files', { memo }).items[0].adds, 2);
});

test('diff is git\'s diff of the tracked files, then each new file as all added', () => {
    const f = fixture();
    const got = card.tabOf(f.root, SID, 'diff', {});
    assert.equal(got.tab, 'diff');
    assert.equal(got.truncated, false);
    assert.match(got.text, /^\+TWO$/m);
    assert.match(got.text, /^-two$/m);
    assert.match(got.text, /^\+\+\+ b\/\.fankeel\/build\/note\.md$/m);
    assert.match(got.text, /^\+new two$/m);
});

test('a diff over 200 KB is cut at a whole line and says truncated', () => {
    const f = fixture();
    fs.writeFileSync(path.join(f.root, '.fankeel', 'build', 'note.md'), ('y'.repeat(99) + '\n').repeat(3000));
    const got = card.tabOf(f.root, SID, 'diff', {});
    assert.equal(got.truncated, true);
    assert.ok(Buffer.byteLength(got.text) <= card.DIFF_MAX);
    assert.match(got.text, /\n$/);
});

test('chat is the last 300 messages, oldest first, and says how many were left out', () => {
    const f = fixture();
    talk(f, 160);
    const got = card.tabOf(f.root, SID, 'chat', {});
    assert.equal(got.items.length, card.CHAT_MAX);
    assert.equal(got.truncated, true);
    assert.deepEqual(got.items[0], { who: 'user', at: Date.UTC(2026, 10, 27, 9, 0, 10), text: 'message 10' });
    assert.equal(got.items[got.items.length - 1].who, 'assistant');
});

test('a session with no transcript has an empty chat and no dispatches', () => {
    const f = fixture();
    assert.deepEqual(card.tabOf(f.root, SID, 'chat', {}), { tab: 'chat', items: [], truncated: false });
    assert.deepEqual(card.tabOf(f.root, SID, 'dispatch', {}), { tab: 'dispatch', items: [] });
});

test('dispatch lists each agent with its type, model and the description it was sent with', () => {
    const f = fixture();
    const dir = talk(f, 1);
    const sub = path.join(dir, SID, 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    fs.writeFileSync(path.join(sub, 'agent-a1.jsonl'), line({ type: 'assistant', isSidechain: true, requestId: 'x1', timestamp: '2026-11-27T09:05:00.000Z',
        message: { model: 'claude-sonnet-5-5', usage: { input_tokens: 100, output_tokens: 10, cache_read_input_tokens: 0 } } }));
    fs.writeFileSync(path.join(sub, 'agent-a1.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-reviewer', description: 'review the plan' }));
    const got = card.tabOf(f.root, SID, 'dispatch', {});
    assert.equal(got.items.length, 1);
    assert.equal(got.items[0].agent, 'fankeel-reviewer');
    assert.equal(got.items[0].model, 'claude-sonnet-5-5');
    assert.equal(got.items[0].desc, 'review the plan');
    assert.equal(got.items[0].at, Date.parse('2026-11-27T09:05:00.000Z'));
});

test('spend is spendOf over 90 days by session with this session selected, on the model\'s clock', () => {
    const f = fixture();
    const NOW = Date.UTC(2026, 10, 27, 9);
    const cost = { input: 1, output: 2, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
    const model = { generatedAt: new Date(NOW).toISOString(), registries: [{ root: f.root, gone: false, profiles: {}, list: null, sessions: [
        { sessionId: SID, task: 'v3 card fixture', detail: { days: [{ day: detail.dayOf(NOW), stage: 'design', model: 'claude-opus-5-5', who: 'main', type: null, tokens: null, cost }] } },
    ] }] };
    const got = card.tabOf(f.root, SID, 'spend', { model });
    assert.equal(got.tab, 'spend');
    assert.equal(got.spend.days, 90);
    assert.equal(got.spend.by, 'session');
    assert.equal(got.spend.selected, SID);
    assert.equal(got.spend.total, 3);
    assert.equal(got.spend.detail.daily[89].day, detail.dayOf(NOW));
    assert.equal(card.tabOf(f.root, SID, 'spend', { model, nowMs: NOW - 864e5 }).spend.detail.daily[89].day, detail.dayOf(NOW - 864e5));
});

test('a claimed tracked file git sees no change in is left out of files', () => {
    const f = fixture({ claims: ['a.txt', 'b.txt'] });
    const g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: f.root, stdio: 'ignore' });
    fs.writeFileSync(path.join(f.root, 'b.txt'), 'same\n');
    g('add', 'b.txt');
    g('commit', '-q', '-m', 'b');
    assert.deepEqual(card.tabOf(f.root, SID, 'files', {}).items.map((i) => i.path), ['a.txt']);
});

test('a held files and diff answer is the one read first while the claimed files keep their stat', () => {
    const f = fixture();
    const memo = new Map();
    const a = path.join(f.root, 'a.txt');
    const note = path.join(f.root, '.fankeel', 'build', 'note.md');
    stamp(a, 1e9);
    stamp(note, 1e9);
    const files = card.tabOf(f.root, SID, 'files', { memo });
    const diff = card.tabOf(f.root, SID, 'diff', { memo });
    assert.equal(files.items[0].adds, 1);
    fs.writeFileSync(a, 'one\ntwo\nthree\n');
    stamp(a, 1e9);
    assert.deepEqual(card.tabOf(f.root, SID, 'files', { memo }), files);
    assert.deepEqual(card.tabOf(f.root, SID, 'diff', { memo }), diff);
    assert.match(diff.text, /^\+TWO$/m);
    assert.deepEqual(card.tabOf(f.root, SID, 'files', {}).items.map((i) => i.path), ['.fankeel/build/note.md']);
});

test('a held chat answer is the one read first while the transcript keeps its stat', () => {
    const f = fixture();
    const dir = talk(f, 2);
    const file = path.join(dir, SID + '.jsonl');
    stamp(file, 1e9);
    const memo = new Map();
    const first = card.tabOf(f.root, SID, 'chat', { memo });
    assert.equal(first.items[0].text, 'message 0');
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('message 0', 'MESSAGE 0'));
    stamp(file, 1e9);
    assert.deepEqual(card.tabOf(f.root, SID, 'chat', { memo }), first);
    assert.equal(card.tabOf(f.root, SID, 'chat', {}).items[0].text, 'MESSAGE 0');
});

test('300 long messages are cut from the oldest to fit 200 KB and say truncated', () => {
    const f = fixture();
    talk(f, 150, 2000);
    const got = card.tabOf(f.root, SID, 'chat', {});
    assert.ok(Buffer.byteLength(JSON.stringify(got.items)) <= 200 * 1024);
    assert.ok(got.items.length < card.CHAT_MAX && got.items.length > 100, String(got.items.length));
    assert.equal(got.truncated, true);
    assert.equal(got.items[got.items.length - 1].text.slice(0, 9), 'reply 149');
    assert.notEqual(got.items[0].text, 'message 0');
});

// Three agents whose files list in an order other than their time: a1 the later and priced, a2 the
// earlier with an unpriced model and no type, and a workflow agent that left no transcript.
function dispatchFixture() {
    const f = fixture();
    const dir = talk(f, 1);
    const sub = path.join(dir, SID, 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    const agent = (id, at, model, meta) => {
        fs.writeFileSync(path.join(sub, 'agent-' + id + '.jsonl'), line({ type: 'assistant', isSidechain: true, requestId: 'x' + id, timestamp: at,
            message: { model, usage: { input_tokens: 100, output_tokens: 10, cache_read_input_tokens: 0 } } }));
        fs.writeFileSync(path.join(sub, 'agent-' + id + '.meta.json'), JSON.stringify(meta));
    };
    agent('a1', '2026-11-27T09:10:00.000Z', 'claude-sonnet-5-5', { agentType: 'fankeel:fankeel-implementer', description: 'second' });
    agent('a2', '2026-11-27T09:05:00.000Z', 'claude-nonesuch-1', { description: 'first' });
    fs.mkdirSync(path.join(dir, SID, 'workflows'), { recursive: true });
    fs.writeFileSync(path.join(dir, SID, 'workflows', 'run1.json'), JSON.stringify({ runId: 'run1', workflowName: 'wf', workflowProgress: [{ type: 'workflow_agent', agentId: 'w1', label: 'wf step', model: 'haiku' }] }));
    return { f, sub };
}

test('dispatch is oldest first, priced rows carry usd, an unpriced one null, and a nameless one is agent or workflow', () => {
    const { f } = dispatchFixture();
    const got = card.tabOf(f.root, SID, 'dispatch', {}).items;
    assert.deepEqual(got.map((r) => [r.agent, r.model, r.at, r.desc]), [
        ['workflow', 'haiku', 0, 'wf step'],
        ['agent', 'claude-nonesuch-1', Date.parse('2026-11-27T09:05:00.000Z'), 'first'],
        ['fankeel-implementer', 'claude-sonnet-5-5', Date.parse('2026-11-27T09:10:00.000Z'), 'second'],
    ]);
    assert.equal(got[0].usd, null);
    assert.equal(got[1].usd, null);
    assert.ok(got[2].usd > 0, String(got[2].usd));
});

test('a held dispatch answer is the one read first while the agents\' files keep their stat', () => {
    const { f, sub } = dispatchFixture();
    const memo = new Map();
    const first = card.tabOf(f.root, SID, 'dispatch', { memo });
    fs.rmSync(detail.cachePath(f.data.configDir, SID), { force: true });
    fs.writeFileSync(path.join(sub, 'agent-a2.meta.json'), JSON.stringify({ description: 'changed' }));
    assert.deepEqual(card.tabOf(f.root, SID, 'dispatch', { memo }), first);
    assert.ok(card.tabOf(f.root, SID, 'dispatch', {}).items.some((r) => r.desc === 'changed'));
});

test('spend with neither nowMs nor a model clock is measured from today', () => {
    const f = fixture();
    const cost = { input: 1, output: 2, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
    const before = detail.dayOf(Date.now());
    const model = { registries: [{ root: f.root, gone: false, profiles: {}, list: null, sessions: [
        { sessionId: SID, task: 'v3 card fixture', detail: { days: [{ day: before, stage: 'design', model: 'claude-opus-5-5', who: 'main', type: null, tokens: null, cost }] } },
    ] }] };
    const got = card.tabOf(f.root, SID, 'spend', { model }).spend;
    assert.ok([before, detail.dayOf(Date.now())].includes(got.detail.daily[89].day), got.detail.daily[89].day);
    assert.equal(got.total, 3);
});

test('a binary file git does not track is listed with no lines and shown as binary in the diff', () => {
    const f = fixture({ claims: ['blob.bin'] });
    fs.writeFileSync(path.join(f.root, 'blob.bin'), Buffer.from([1, 0, 2, 10, 3, 10]));
    assert.deepEqual(card.tabOf(f.root, SID, 'files', {}).items, [{ path: 'blob.bin', adds: 0, dels: 0 }]);
    assert.match(card.tabOf(f.root, SID, 'diff', {}).text, /^\+\+\+ b\/blob\.bin\nBinary file\n$/m);
});

test('a tracked binary file git counts as - is listed with no lines', () => {
    const f = fixture({ claims: ['blob.bin'] });
    const g = gitIn(f.root);
    fs.writeFileSync(path.join(f.root, 'blob.bin'), Buffer.from([1, 0, 2]));
    g('add', 'blob.bin');
    g('commit', '-q', '-m', 'bin');
    fs.writeFileSync(path.join(f.root, 'blob.bin'), Buffer.from([1, 0, 2, 3, 0]));
    assert.deepEqual(card.tabOf(f.root, SID, 'files', {}).items, [{ path: 'blob.bin', adds: 0, dels: 0 }]);
    assert.match(card.tabOf(f.root, SID, 'diff', {}).text, /^Binary files /m);
});

test('a task begun before the first commit counts a tracked file from the empty tree', () => {
    const f = fixture({ started: '2000-01-01T00:00:00.000Z', claims: ['a.txt'] });
    assert.deepEqual(card.tabOf(f.root, SID, 'files', {}).items, [{ path: 'a.txt', adds: 3, dels: 0 }]);
    assert.match(card.tabOf(f.root, SID, 'diff', {}).text, /^\+one$/m);
});

test('a claim named relative to the session\'s project is found there', () => {
    const f = fixture({ project: 'proj', claims: ['p.txt'] });
    const g = gitIn(f.root);
    fs.mkdirSync(path.join(f.root, 'proj'));
    fs.writeFileSync(path.join(f.root, 'proj', 'p.txt'), 'a\n');
    g('add', 'proj/p.txt');
    g('commit', '-q', '-m', 'p');
    fs.writeFileSync(path.join(f.root, 'proj', 'p.txt'), 'a\nb\n');
    assert.deepEqual(card.tabOf(f.root, SID, 'files', {}).items, [{ path: 'proj/p.txt', adds: 1, dels: 0 }]);
});

test('over 100 claimed files are all counted and all in the diff', () => {
    const names = Array.from({ length: 230 }, (_, i) => 'f' + String(i).padStart(3, '0') + '.txt');
    const f = fixture({ claims: names });
    const g = gitIn(f.root);
    for (const n of names) fs.writeFileSync(path.join(f.root, n), 'x\n');
    g('add', ...names);
    g('commit', '-q', '-m', 'many');
    for (const n of names) fs.writeFileSync(path.join(f.root, n), 'x\ny\n');
    const files = card.tabOf(f.root, SID, 'files', {}).items;
    assert.deepEqual(files.map((i) => i.path), names);
    assert.ok(files.every((i) => i.adds === 1 && i.dels === 0));
    const diff = card.tabOf(f.root, SID, 'diff', {});
    assert.equal(diff.truncated, false);
    assert.match(diff.text, /^\+\+\+ b\/f229\.txt$/m);
});

test('an unknown tab, an unknown id and a non-id are null', () => {
    const f = fixture();
    assert.equal(card.tabOf(f.root, SID, 'replay', {}), null);
    assert.equal(card.tabOf(f.root, 'aaaaaaaa-1111-4111-8111-111111111111', 'files', {}), null);
    assert.equal(card.tabOf(f.root, '../x', 'files', {}), null);
});

// The design report this fixture's session waits at, with the gate block a stage agent files.
const GATE = {
    plain: { done: '畫了五份 mockup。', result: '先做 /v3。', decide: '收下 spec。', risk: '沒有。' },
    questions: [{ header: 'Design→Plan', question: 'Design -> Plan | fankeel : 照 spec 進 plan？', multiSelect: false,
        options: [{ label: 'Go to Plan (Recommended)', description: '收下 spec。' }, { label: 'Stay in Design', description: '再改。' }] }],
    next: '看完 spec 再決定',
};
function gated(extra) {
    const f = fixture(extra);
    const write = (file, text) => {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, text);
    };
    write(handoff.handoffPath(f.root, f.data, 'survey', 1), 'what is already here\n');
    write(handoff.answerPath(f.root, f.data, 'survey', 1), JSON.stringify({ answers: { 'Survey -> Design | fankeel : 進 design？': 'Go to Design (Recommended)' } }));
    const report = handoff.handoffPath(f.root, f.data, 'design', 1);
    write(report, 'Approach: v3 first.\nspec: docs/x-design.md\n\n```json gate\n' + JSON.stringify(GATE, null, 2) + '\n```\n');
    const past = new Date(Date.now() - 60e3);
    fs.utimesSync(report, past, past);
    return Object.assign(f, { report });
}

test('gateOf reads the question, options, plain lines, basis and last answer off the stage report', () => {
    const f = gated();
    const got = card.gateOf(f.root, SID, {});
    assert.equal(got.id, SID);
    assert.equal(got.sid8, 'cccccccc');
    assert.equal(got.root, f.root);
    assert.equal(got.stage, 'design');
    assert.equal(got.header, 'Design→Plan');
    assert.equal(got.question, 'Design -> Plan | fankeel : 照 spec 進 plan？');
    assert.deepEqual(got.options[0], { label: 'Go to Plan (Recommended)', description: '收下 spec。', recommended: true });
    assert.equal(got.options[1].recommended, false);
    assert.equal(got.plain.decide, '收下 spec。');
    assert.equal(got.next, '看完 spec 再決定');
    assert.match(got.basis[0].path, /design\.md$/);
    assert.equal(got.basis[1].path, 'docs/x-design.md');
    assert.equal(got.lastAnswer.text, 'Go to Design (Recommended)');
    assert.ok(got.askedAt > 0);
});

test('gateOf is null with no gate block, and for an unknown id', () => {
    const f = fixture();
    assert.equal(card.gateOf(f.root, SID, {}), null);
    assert.equal(card.gateOf(f.root, 'aaaaaaaa-1111-4111-8111-111111111111', {}), null);
});

test('cardOf: the route with state, outputs and decisions, the waiting gate, notes and counts', () => {
    const f = gated();
    const got = card.cardOf(f.root, SID, { model: null });
    assert.equal(got.row.id, SID);
    assert.equal(got.row.task, 'v3 card fixture');
    assert.equal(got.row.usd, null);
    assert.deepEqual(got.stages.map((s) => s.state), ['done', 'now', 'todo', 'todo', 'todo', 'todo']);
    assert.equal(got.stages[0].decision, 'Go to Design (Recommended)');
    assert.match(got.stages[0].outputs[0], /survey\.md$/);
    assert.deepEqual(got.stages[2].outputs, []);
    assert.equal(got.stages[0].ms, null, 'no gathered row: no clock windows');
    assert.equal(got.gate.question, 'Design -> Plan | fankeel : 照 spec 進 plan？');
    assert.deepEqual(got.notes, ['first note']);
    assert.deepEqual(got.counts, { files: 2, diffLines: 4, chat: 0, dispatch: 0 });
    assert.ok(Buffer.byteLength(JSON.stringify(got)) < 100 * 1024);
});

test('an answer written after the report clears the card\'s gate; gateOf still returns it with that answer', () => {
    const f = gated();
    fs.writeFileSync(handoff.answerPath(f.root, f.data, 'design', 1), JSON.stringify({ answers: { 'Design -> Plan | fankeel : 照 spec 進 plan？': 'Go to Plan (Recommended)' } }));
    assert.equal(card.cardOf(f.root, SID, { model: null }).gate, null);
    assert.equal(card.gateOf(f.root, SID, {}).lastAnswer.text, 'Go to Plan (Recommended)');
});

test('a gate asked again on the same lap: lastAnswer is the latest answer, not the first', () => {
    const f = gated();
    const file = handoff.answerPath(f.root, f.data, 'design', 1);
    const q = GATE.questions[0].question;
    handoff.writeAnswer(file, JSON.stringify({ answers: { [q]: 'Stay in Design' } }));
    handoff.writeAnswer(file, JSON.stringify({ answers: { [q]: 'Go to Plan (Recommended)' } }));
    assert.equal(card.gateOf(f.root, SID, {}).lastAnswer.text, 'Go to Plan (Recommended)');
});

test('a hook-held question with no gate block: gateOf returns it while held and null once answered', () => {
    const f = fixture();
    const held = handoff.pendingPath(f.root, f.data, 'design');
    fs.mkdirSync(path.dirname(held), { recursive: true });
    const now = Date.now();
    fs.writeFileSync(held, JSON.stringify({ questions: GATE.questions, at: now, until: now + 600e3 }) + '\n');
    const got = card.gateOf(f.root, SID, {});
    assert.equal(got.question, 'Design -> Plan | fankeel : 照 spec 進 plan？');
    assert.equal(got.plain, null, 'no gate block, no plain lines');
    assert.equal(got.askedAt, now);
    assert.equal(card.cardOf(f.root, SID, { model: null }).gate.question, got.question);
    // hooks/gate.js stationAnswers: the answer lands, then the pending file goes.
    fs.writeFileSync(handoff.answerPath(f.root, f.data, 'design', 1), JSON.stringify({ answers: { [GATE.questions[0].question]: 'Go to Plan (Recommended)' } }));
    fs.unlinkSync(held);
    assert.equal(card.gateOf(f.root, SID, {}), null);
    assert.equal(card.cardOf(f.root, SID, { model: null }).gate, null);
});

// 8ec96464 on 2026-11-26: a bare `ask` waiting in the terminal has gateAt but no pending file and no
// report, so now.json listed it waiting while /gate answered null.
test('a live session waiting on a question the station never got: gateOf and the card gate have no question, no options, gateAt as askedAt', () => {
    const f = fixture({ task: '', stage: 'ask', route: [], gateAt: 5000 });
    const got = card.gateOf(f.root, SID, {});
    assert.notEqual(got, null);
    assert.deepEqual([got.id, got.stage, got.header, got.question, got.options, got.plain, got.basis, got.askedAt],
        [SID, 'ask', '', '', [], null, [], 5000]);
    assert.deepEqual(card.cardOf(f.root, SID, { model: null }).gate, got);
    const down = fixture({ task: '', stage: 'ask', route: [], gateAt: 5000, active: false });
    assert.equal(card.gateOf(down.root, SID, {}), null, 'a down session\'s gateAt is a leftover');
});

test('a hook-held question over a filed gate block: gateOf still returns the filed gate once answered', () => {
    const f = gated();
    const held = handoff.pendingPath(f.root, f.data, 'design');
    const now = Date.now();
    fs.writeFileSync(held, JSON.stringify({ questions: GATE.questions, at: now, until: now + 600e3 }) + '\n');
    assert.equal(card.gateOf(f.root, SID, {}).lastAnswer.text, 'Go to Design (Recommended)');
    fs.writeFileSync(handoff.answerPath(f.root, f.data, 'design', 1), JSON.stringify({ answers: { [GATE.questions[0].question]: 'Go to Plan (Recommended)' } }));
    fs.unlinkSync(held);
    const got = card.gateOf(f.root, SID, {});
    assert.equal(got.question, 'Design -> Plan | fankeel : 照 spec 進 plan？');
    assert.equal(got.plain.decide, '收下 spec。');
    assert.equal(got.lastAnswer.text, 'Go to Plan (Recommended)');
    assert.equal(card.cardOf(f.root, SID, { model: null }).gate, null);
});

test('a session that is down shows no waiting gate and its stage as done', () => {
    const f = gated({ active: false });
    const got = card.cardOf(f.root, SID, { model: null });
    assert.equal(got.gate, null);
    assert.equal(got.stages[1].state, 'done');
});

test('stage time and cost come from the gathered row\'s clock windows, an open one up to the model\'s clock', () => {
    const f = gated();
    const station = require('../lib/station.js');
    const row = Object.assign({}, station.focusOf(f.root, SID, {}).row, {
        stages: [{ stage: 'survey', from: 1000, to: 61000, usd: 3.32, waited: null }, { stage: 'design', from: 61000, to: null, usd: null, waited: null }],
        gateAt: 100000, cost: { priced: ['claude-sonnet-5-5'], usd: 1.5 },
    });
    const model = { generatedAt: new Date(181000).toISOString(), registries: [{ root: f.root, gone: false, profiles: {}, list: null, sessions: [row] }] };
    const got = card.cardOf(f.root, SID, { model });
    assert.equal(got.row.id, SID);
    assert.equal(got.row.root, f.root);
    // Only the gathered row has a gateAt and a cost: the fallback row would say null for both.
    assert.equal(got.row.waitedMs, 81000);
    assert.equal(got.row.usd, 1.5);
    assert.equal(card.cardOf(f.root, SID, { model, nowMs: 241000 }).row.waitedMs, 141000);
    assert.equal(got.stages[0].ms, 60000);
    assert.equal(got.stages[0].usd, 3.32);
    assert.equal(got.stages[1].ms, 120000);
    assert.equal(got.stages[1].usd, null);
    assert.equal(card.cardOf(f.root, SID, { model, nowMs: 241000 }).stages[1].ms, 180000);
    assert.deepEqual(card.cardOf(f.root, SID, { model }), got, 'one model, one body');
});

test('an unpriced header and unpriced done stages read the figures the spend tab totals', () => {
    const f = gated();
    const station = require('../lib/station.js');
    const NOW = Date.UTC(2026, 10, 27, 9);
    const day = detail.dayOf(NOW);
    const cost = { input: 1, output: 2, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
    const base = station.focusOf(f.root, SID, {}).row;
    const row = Object.assign({}, base, { stages: [], cost: null, detail: { days: [{ day, stage: 'survey', model: 'claude-opus-5-5', who: 'main', type: null, tokens: null, cost }] } });
    const model = { generatedAt: new Date(NOW).toISOString(), registries: [{ root: f.root, gone: false, profiles: {}, list: null, sessions: [row] }] };
    const got = card.cardOf(f.root, SID, { model });
    const total = card.tabOf(f.root, SID, 'spend', { model }).spend.total;
    assert.equal(total, 3);
    assert.equal(got.row.usd, total);
    assert.equal(got.stages[0].usd, 3);
    assert.equal(got.stages[1].usd, null, 'a stage with no spend stays null');
});

test('a stage the session ran and then went back from carries its spend though the route marks it todo', () => {
    const f = gated({ stage: 'build' });
    const station = require('../lib/station.js');
    const NOW = Date.UTC(2026, 10, 27, 9);
    const day = detail.dayOf(NOW);
    const cost = { input: 1, output: 2, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
    const at = (stage) => ({ day, stage, model: 'claude-opus-5-5', who: 'main', type: null, tokens: null, cost });
    const base = station.focusOf(f.root, SID, {}).row;
    const row = Object.assign({}, base, { stages: [], cost: null, detail: { days: [at('build'), at('verify')] } });
    const model = { generatedAt: new Date(NOW).toISOString(), registries: [{ root: f.root, gone: false, profiles: {}, list: null, sessions: [row] }] };
    const got = card.cardOf(f.root, SID, { model }).stages;
    assert.deepEqual(got.map((s) => s.state), ['done', 'done', 'done', 'now', 'todo', 'todo']);
    assert.equal(got[4].name, 'verify');
    assert.equal(got[4].usd, 3);
    assert.equal(got[5].usd, null, 'land never ran');
});

// The row a session the model has not gathered gets follows lib/station-v3.js rowOf's rules.
test('with no gathered row, an empty-task init session is labelled 初始化中 and is not an ask', () => {
    const f = fixture({ task: '', stage: 'init', route: [] });
    const row = card.cardOf(f.root, SID, { model: null }).row;
    assert.equal(row.stage, '初始化中');
    assert.equal(row.flags.ask, false, 'no task but the stage is not ask');
    assert.equal(row.flags.gate, false);
});

test('with no gathered row, a prompt that only asked (no task, stage ask) is an ask', () => {
    const f = fixture({ task: '', stage: 'ask', route: [] });
    assert.equal(card.cardOf(f.root, SID, { model: null }).row.flags.ask, true);
});

test('with no gathered row, a down session with a leftover gateAt is no waiting gate; its end is ended.at, else its last update', () => {
    const at = '2026-11-20T08:00:00.000Z';
    const f = gated({ active: false, gateAt: 5000, ended: { at } });
    const row = card.cardOf(f.root, SID, { model: null, nowMs: 90000 }).row;
    assert.equal(row.state, 'down');
    assert.equal(row.flags.gate, false);
    assert.equal(row.waitedMs, null);
    assert.equal(row.endedAt, Date.parse(at));
    const bare = card.cardOf(gated({ active: false }).root, SID, { model: null }).row;
    assert.ok(bare.endedAt > 0 && bare.endedAt === bare.updatedAt, 'no ended.at: the last update');
});

test('with no gathered row, a live session with a gateAt waits from the tick, and an ended.at on a live one is not its end', () => {
    const f = gated({ gateAt: 5000, ended: { at: '2026-11-20T08:00:00.000Z' } });
    const row = card.cardOf(f.root, SID, { model: null, nowMs: 65000 }).row;
    assert.equal(row.flags.gate, true);
    assert.equal(row.waitedMs, 60000);
    assert.equal(row.endedAt, null);
    assert.equal(card.cardOf(f.root, SID, { model: null }).row.waitedMs, null, 'no tick: not measured');
});

test('cardOf is null for an unknown id', () => {
    const f = fixture();
    assert.equal(card.cardOf(f.root, 'aaaaaaaa-1111-4111-8111-111111111111', { model: null }), null);
});

// The task card's change map (plan 2026-11-28-todo-patrol-6 共用介面 `blocks` and `Card`): cardOf carries
// lib/taskcard.js blocksFor's answer. The fixture has no merge and no fk/ branch, so the task's commits
// are HEAD's commits with its Fankeel-Task trailer; a held answer is read again once the reflog moves.
const stampOf = (data) => String(data.started).replace(/[-:]/g, '').slice(0, 15);
test('cardOf carries the change map of the commits the task made, and [] before it made any', () => {
    const f = fixture();
    const memo = new Map();
    assert.deepEqual(card.cardOf(f.root, SID, { model: null, memo }).blocks, []);
    const g = gitIn(f.root);
    fs.mkdirSync(path.join(f.root, 'lib'), { recursive: true });
    fs.writeFileSync(path.join(f.root, 'lib', 'x.js'), 'x\ny\n');
    g('add', 'lib/x.js');
    g('commit', '-q', '-m', 'feat: x', '-m', 'Fankeel-Task: task-' + stampOf(f.data));
    const got = card.cardOf(f.root, SID, { model: null, memo }).blocks;
    assert.deepEqual(got, [{ name: 'lib/', kind: '+', files: ['lib/x.js'], add: 2, del: 0, evidence: 'none', why: 'feat: x' }]);
    assert.deepEqual(card.cardOf(f.root, SID, { model: null }).blocks, got, 'the held answer and a fresh read agree');
});

// station-120: a commit made only on the task's fk/ branch, from its worktree, moves neither the main
// .git/logs/HEAD nor the entry nor the suite record; the held change map is read again because the
// branch tip moved.
test('a commit made only on the fk/ branch refreshes the held change map', () => {
    const f = fixture();
    const memo = new Map();
    const g = gitIn(f.root);
    const wt = path.join(tmp('fankeel-v3card-wt-'), 'wt');
    g('worktree', 'add', '-q', '-b', 'fk/' + SID.slice(0, 8), wt);
    assert.deepEqual(card.cardOf(f.root, SID, { model: null, memo }).blocks, [], 'the branch is HEAD: nothing ahead');
    const reflog = fs.readFileSync(path.join(f.root, '.git', 'logs', 'HEAD'), 'utf8');
    const w = gitIn(wt);
    fs.mkdirSync(path.join(wt, 'lib'), { recursive: true });
    fs.writeFileSync(path.join(wt, 'lib', 'y.js'), 'y\n');
    w('add', 'lib/y.js');
    w('commit', '-q', '-m', 'feat: y');
    assert.equal(fs.readFileSync(path.join(f.root, '.git', 'logs', 'HEAD'), 'utf8'), reflog, 'the main reflog did not move');
    const got = card.cardOf(f.root, SID, { model: null, memo }).blocks;
    assert.deepEqual(got, [{ name: 'lib/', kind: '+', files: ['lib/y.js'], add: 1, del: 0, evidence: 'none', why: 'feat: y' }]);
    assert.deepEqual(card.cardOf(f.root, SID, { model: null }).blocks, got, 'the held answer and a fresh read agree');
});

// station-119: the /card route itself (scripts/station.js:1020-1022, inside the try that answers 500)
// carries the card's change map, so a route that stopped passing blocks through turns this red.
test('GET /station/v3/s/<id>/card answers 200 with the task\'s change map in blocks', async () => {
    const http = require('node:http');
    const { serve } = require('../scripts/station.js');
    const f = fixture();
    const g = gitIn(f.root);
    fs.mkdirSync(path.join(f.root, 'lib'), { recursive: true });
    fs.writeFileSync(path.join(f.root, 'lib', 'x.js'), 'x\ny\n');
    g('add', 'lib/x.js');
    g('commit', '-q', '-m', 'feat: x', '-m', 'Fankeel-Task: task-' + stampOf(f.data));
    const cfg = f.data.configDir;
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(f.root)]: new Date().toISOString() }) + '\n');
    const back = process.cwd();
    let s;
    process.chdir(f.root);
    try {
        s = await serve({ configDir: cfg, port: 0, idleMs: 60e3, memoMs: 60e3, open: false });
    } finally {
        process.chdir(back);
    }
    try {
        const port = Number(new URL(s.url).port);
        const got = await new Promise((resolve, reject) => {
            http.get({ hostname: '127.0.0.1', port, path: '/station/v3/s/' + SID + '/card' }, (res) => {
                let text = '';
                res.setEncoding('utf8');
                res.on('data', (c) => { text += c; });
                res.on('end', () => resolve({ status: res.statusCode, text }));
            }).on('error', reject);
        });
        assert.equal(got.status, 200, got.text);
        const body = JSON.parse(got.text);
        assert.equal(body.row.id, SID);
        assert.deepEqual(body.blocks, [{ name: 'lib/', kind: '+', files: ['lib/x.js'], add: 2, del: 0, evidence: 'none', why: 'feat: x' }]);
        assert.deepEqual(body.blocks, card.cardOf(f.root, SID, { model: null }).blocks, 'the route carries cardOf\'s blocks');
    } finally {
        s.close();
    }
});
