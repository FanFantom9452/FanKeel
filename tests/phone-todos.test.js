'use strict';
// mobile-station design §1: /m's TODO tabs read one project's open entries through
// lib/phonetodos.js and GET /station/todos.json; another computer's pass on through lib/peers.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const todo = require('../lib/todo.js');
const registry = require('../lib/registry.js');
const peers = require('../lib/peers.js');
const { todosOf, stampOf } = require('../lib/phonetodos.js');
const tmp = require('./tmp.js');

const A = 'aaaaaaaa-2323-4323-8323-00000000e001';
const B = 'aaaaaaaa-2323-4323-8323-00000000e002';
const C = 'aaaaaaaa-2323-4323-8323-00000000e003';
const entry = (state, title, more) => todo.serialize(Object.assign({ label: 'ui', title, description: title + '的說明', state,
    link: '', group: '', timing: '', stamp: '', done: null, body: '' }, more));

// A folder-mode TODO under dir: one docs/todo/<id>.md per [id, text].
function folder(dir, files) {
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
    for (const [id, text] of files) fs.writeFileSync(path.join(dir, 'docs', 'todo', id + '.md'), text);
}

// A folder-mode project: four open entries and a done one; A links ui-2 and ui-1, B's build
// dir is named in ui-3's body. C's registry entry sets project 'sub' (lib/station.js:839-841
// walks <root>/sub), so its TODO is sub's: it links sub-1 there, and ui-10 here is not its.
function project(cfg) {
    const r = tmp('fankeel-phone-todos-');
    folder(r, [
        ['ui-1', entry('blocked', '等 B 的那條')],
        ['ui-2', entry('ready', '先做這條')],
        ['ui-3', entry('decision', '要不要改', { body: '來源：task-20261122T090000 的 plan 記下。' })],
        ['ui-4', entry('watch', '看著就好')],
        ['ui-10', entry('ready', '第十條')],
        ['ui-5', entry('done', '做完了', { done: { at: '2026-11-20', sha: 'abcdef1', disposition: 'done', session: '' } })],
    ]);
    folder(path.join(r, 'sub'), [['sub-1', entry('ready', '子專案那條')]]);
    registry.ensureLayout(r);
    const s = Object.assign({ task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        updated: new Date().toISOString() }, cfg ? { configDir: cfg } : {});
    registry.writeSession(r, A, Object.assign({ started: '2026-11-21T20:14:32.000Z', todo: ['ui-2', 'ui-1'] }, s));
    registry.writeSession(r, B, Object.assign({ started: '2026-11-22T09:00:00.000Z' }, s));
    registry.writeSession(r, C, Object.assign({ started: '2026-11-22T10:00:00.000Z', project: 'sub', todo: ['ui-10', 'sub-1'] }, s));
    return r;
}
const SUB = [{ id: 'sub-1', title: '子專案那條', state: 'ready', task: C }];

const ALL = [
    { id: 'ui-2', title: '先做這條', state: 'ready', task: A },
    { id: 'ui-10', title: '第十條', state: 'ready', task: null },
    { id: 'ui-3', title: '要不要改', state: 'decision', task: B },
    { id: 'ui-1', title: '等 B 的那條', state: 'blocked', task: A },
    { id: 'ui-4', title: '看著就好', state: 'watch', task: null },
];

test('stampOf is the build directory name a task starts under', () => {
    assert.equal(stampOf('2026-11-21T20:14:32.000Z'), 'task-20261121T201432');
    assert.equal(stampOf(null), '');
});

test('a folder project: open entries only, by state then id, each with the session it belongs to', () => {
    const r = project();
    assert.deepEqual(todosOf(r, r, null), { todos: ALL });
});

test('task keeps that session\'s entries: its links, or the entries naming its build dir', () => {
    const r = project();
    assert.deepEqual(todosOf(r, r, A).todos.map((t) => t.id), ['ui-2', 'ui-1']);
    assert.deepEqual(todosOf(r, r, B).todos.map((t) => t.id), ['ui-3']);
    assert.deepEqual(todosOf(r, r, C), { todos: SUB }, 'a session whose entry sets project reads that project\'s TODO, not the root\'s');
});

test('a project dir of the registry: its own entries with the sessions working there; task reads that session\'s dir', () => {
    const r = project();
    assert.deepEqual(todosOf(path.join(r, 'sub'), r, null), { todos: SUB });
    assert.deepEqual(todosOf(path.join(r, 'sub'), r, A).todos.map((t) => t.id), ['ui-2', 'ui-1'], 'A works in the root, whichever dir was asked');
});

test('a hand-written TODO.md reads its bullets by heading; no TODO at all is none', () => {
    const r = tmp('fankeel-phone-todos-md-');
    fs.writeFileSync(path.join(r, 'TODO.md'), '# TODO\n\n## Ready\n\n- 〔ui〕先做這條 — 說明\n\n## Needs a decision\n\n- 要不要改\n\n## Blocked\n\n## Watch\n');
    assert.deepEqual(todosOf(r, r, null).todos, [
        { id: 'TODO.md:5', title: '先做這條 — 說明', state: 'ready', task: null },
        { id: 'TODO.md:9', title: '要不要改', state: 'decision', task: null },
    ]);
    assert.deepEqual(todosOf(tmp('fankeel-phone-todos-none-'), null, null), { todos: [] });
});

function station() {
    const base = tmp('fankeel-phone-todos-http-');
    const cfg = path.join(base, 'cfg');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    const r1 = project(cfg);
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-11-23T08:00:00.000Z' }) + '\n');
    return { cfg, r1 };
}

const request = (url) => new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'GET' }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, text }));
    });
    req.on('error', reject);
    req.end();
});
const was = process.cwd();
test.after(() => process.chdir(was));

test('GET /station/todos.json answers a listed project and its project dirs, filters by task, and 404s any other root', async () => {
    const f = station();
    const { serve } = require('../scripts/station.js');
    process.chdir(path.dirname(f.cfg));
    const s = await serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false });
    const get = (q) => request(s.url + 'station/todos.json' + q);
    try {
        const all = await get('?root=' + encodeURIComponent(f.r1));
        assert.equal(all.status, 200, all.text);
        assert.deepEqual(JSON.parse(all.text), { todos: ALL });
        const mine = await get('?root=' + encodeURIComponent(f.r1) + '&task=' + B);
        assert.deepEqual(JSON.parse(mine.text), { todos: [{ id: 'ui-3', title: '要不要改', state: 'decision', task: B }] });
        const theirs = await get('?root=' + encodeURIComponent(f.r1) + '&task=' + C);
        assert.deepEqual(JSON.parse(theirs.text), { todos: SUB }, 'the session page asks with the registry root; C\'s TODO is sub\'s');
        const sub = await get('?root=' + encodeURIComponent(path.join(f.r1, 'sub')));
        assert.equal(sub.status, 200, sub.text);
        assert.deepEqual(JSON.parse(sub.text), { todos: SUB }, '全部專案 asks for the project dir itself');
        const other = await get('?root=' + encodeURIComponent(tmp('fankeel-phone-todos-other-')));
        assert.equal(other.status, 404);
        assert.match(other.text, /no such project on this station/);
        assert.equal((await get('')).status, 404);
    } finally {
        s.close();
    }
});

test('a phone reads another computer\'s TODO through this station: the GET passes on with its query', async () => {
    const dir = tmp('fankeel-phone-todos-peer-');
    const TOKEN = 'T'.repeat(43);
    fs.mkdirSync(path.join(dir, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'fankeel', 'peers.json'), JSON.stringify({ peers: [{ dnsName: 'lab.t.ts.net', name: 'lab', token: TOKEN, paired: 1, seen: null, last: null }] }));
    const calls = [];
    const send = async (o) => {
        calls.push(o);
        return { status: 200, headers: { 'content-type': 'application/json' }, body: Buffer.from('{"todos":[]}') };
    };
    const q = '/station/todos.json?root=' + encodeURIComponent('F:\\ymlab\\lab') + '&task=' + A;
    const got = await peers.forward(dir, 'lab', 'GET', q, {}, null, send);
    assert.deepEqual([got.status, String(got.body)], [200, '{"todos":[]}']);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://lab.t.ts.net' + q);
    assert.equal(calls[0].headers.cookie, 'fk_device=' + TOKEN, 'never the phone\'s own cookie');
});
