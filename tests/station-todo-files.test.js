'use strict';
// The station in folder mode: each project's open and done entries on the
// data file, and 記成 TODO writing an entry file rather than a TODO.md line.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const lib = require('../lib/todo.js');
const tmp = require('./tmp.js');
const { acceptHash } = require('../lib/todolint.js');

global.window = { STATION: { serve: false } };

const BODY = 'From the station, 2026-10-02: a question raised in the middle of a session and parked here. '
    + 'It should become one decided change, written down where the next session can pick it up. '
    + 'Done when the change lands and this entry is closed by the sha that landed it.';

// todo-acceptance §2: what 記成 TODO sends now — the three sections the entry lint
// (lib/todolint.js) asks of a decision entry. The fixture's own entries keep BODY:
// they are closed with a made-up sha, which an entry with ## 驗收 would refuse.
const FILED = ['From the station, 2026-10-02: a question raised in the middle of a session and parked here.', '',
    '## 要做的', '- docs/station.md 寫下這個問題的決定', '',
    '## 驗收', '- user: docs/station.md 「這樣決定可以」', '',
    '## 不算完成', '- touch: docs/todo/a-1.md'].join('\n');

const SID = 'eeeeeeee-7777-4777-8777-777777777777';
// 記成 TODO's text in the 2026-11-13 shape: group A's fromLine takes what is before 現在： as the
// title and from 現在： on as the description; a line without it is refused with todo-check's no gap.
const GAP = '現在：表單送來一個問題。 缺什麼：還沒有人回答。 不補會怎樣：問題會被忘掉。';
const FORM = (what) => '〔station〕station｜' + what + ' ' + GAP;

function fixture() {
    const base = tmp('fankeel-station-todofiles-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    registry.writeSession(r1, SID, { task: 't', stage: 'land', route: ['build', 'land'], active: false, claims: [],
        started: '2026-09-11T10:00:00.000Z', updated: '2026-09-11T10:05:00.000Z', configDir: cfg });
    fs.mkdirSync(path.join(r1, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(r1, 'docs', 'station.md'), '# station\n');
    fs.writeFileSync(path.join(r1, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
    lib.add(r1, { label: 'a', title: '條目｜一', description: GAP + ' — [station.md](docs/station.md).', state: 'ready', body: BODY });
    lib.add(r1, { label: 'a', title: '條目｜二', description: GAP, state: 'decision', body: BODY });
    lib.add(r1, { label: 'b', title: 'three', description: 'third', state: 'ready', body: BODY });
    lib.close(r1, 'b-1', { sha: 'abcdef1', session: SID, at: '2026-09-29' });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-09-11T10:00:00.000Z' }) + '\n');
    return { cfg, r1 };
}

const request = (url, body) => new Promise((resolve, reject) => {
    const req = http.request(url, { method: body ? 'POST' : 'GET', headers: body ? { 'content-type': 'application/x-www-form-urlencoded' } : {} }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, text }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
});

test('serialize carries each project\'s open and done entries, done with its sha and session', () => {
    const f = fixture();
    const model = station.gather({ configDir: f.cfg, roots: [f.r1], scan: [], cwd: f.r1 });
    const text = station.serialize(model);
    const data = JSON.parse(text.slice('window.STATION = '.length, text.lastIndexOf(';')));
    const row = data.projects.find((p) => path.resolve(p.root) === path.resolve(f.r1));
    const t = row.todos[0];
    const files = fs.readdirSync(path.join(f.r1, 'docs', 'todo'));
    const done = files.filter((n) => lib.parse(fs.readFileSync(path.join(f.r1, 'docs', 'todo', n), 'utf8')).state === 'done');
    assert.equal(t.mode, 'folder');
    assert.equal(t.open.length, files.length - done.length);
    assert.equal(t.done.length, done.length);
    assert.deepEqual(t.done.map((e) => [e.id, e.sha, e.session]), [['b-1', 'abcdef1', SID]]);
    assert.deepEqual(t.open.map((e) => [e.id, e.state]), [['a-1', 'ready'], ['a-2', 'decision']]);
});

test('POST /todo in folder mode writes an entry file with its body and accept: and no TODO.md; a refused one leaves no file @slow', async () => {
    const f = fixture();
    const { serve } = require('../scripts/station.js');
    const s = await serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false });
    try {
        const data = await request(s.url + 'station/station-data.js');
        const nonce = /"nonce":"([^"]+)"/.exec(data.text)[1];
        const post = (o) => request(s.url + 'todo', new URLSearchParams(Object.assign({ nonce, root: f.r1, id: SID }, o)).toString());
        const dir = path.join(f.r1, 'docs', 'todo');
        const before = fs.readdirSync(dir).sort();
        const dead = await post({ text: FORM('死連結'), link: 'docs/nope.md', body: FILED });
        assert.deepEqual([dead.status, dead.text.startsWith('dead link — docs/nope.md')], [400, true]);
        assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a refused entry leaves no file');
        const plain = await post({ text: '〔station〕a new question', link: 'docs/station.md', body: FILED });
        assert.equal(plain.status, 400);
        assert.ok(plain.text.startsWith('no gap — the description needs 現在：'), plain.text);
        assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a plain line leaves no file');
        const prose = await post({ text: FORM('沒有三段'), link: 'docs/station.md', body: BODY });
        assert.equal(prose.status, 400);
        assert.ok(prose.text.startsWith('entry lint — 缺標題 ## 要做的'), prose.text);
        assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a body without the three sections leaves no file');
        const NOUSER = FILED.replace('- user: docs/station.md 「這樣決定可以」', '- run: node --test tests/station-todo-files.test.js');
        const nouser = await post({ text: FORM('沒有人驗收'), link: 'docs/station.md', body: NOUSER });
        assert.equal(nouser.status, 400, nouser.text);
        assert.ok(nouser.text.startsWith('entry lint — ') && nouser.text.includes('decision 條目至少要一條 user:'), nouser.text);
        assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a decision body with no user: item leaves no file');
        const JUDGED = FILED.replace('## 要做的', '依判決 docs/90-agent/judgements/x-1.md 的結論。\n\n## 要做的');
        const judged = await post({ text: FORM('引了判決'), link: 'docs/station.md', body: JUDGED });
        assert.equal(judged.status, 400, judged.text);
        assert.ok(judged.text.startsWith('entry lint — ') && judged.text.includes('--from'), judged.text);
        assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a cited judgement with no --from leaves no file');
        const ok = await post({ text: FORM('一個新問題'), link: 'docs/station.md', body: FILED });
        assert.equal(ok.status, 201, ok.text);
        assert.equal(ok.text.trim(), 'station-1');
        const made = lib.parse(fs.readFileSync(path.join(dir, 'station-1.md'), 'utf8'));
        assert.deepEqual([made.label, made.state, made.link, made.body], ['station', 'decision', 'docs/station.md', FILED]);
        assert.deepEqual([made.title, made.description], ['station｜一個新問題', GAP]);
        assert.equal(made.accept, acceptHash(FILED), 'the entry carries the hash of its three sections, as todo.js new stamps it');
        assert.equal(fs.existsSync(path.join(f.r1, 'TODO.md')), false, 'no TODO.md is written');
    } finally {
        s.close();
    }
});

test('an unreadable entry file gives an error row, not a project with no TODO', () => {
    const f = fixture();
    fs.mkdirSync(path.join(f.r1, 'docs', 'todo', 'bad-1.md')); // a directory named like an entry: readFileSync throws EISDIR
    const model = station.gather({ configDir: f.cfg, roots: [f.r1], scan: [], cwd: f.r1 });
    const text = station.serialize(model);
    const data = JSON.parse(text.slice('window.STATION = '.length, text.lastIndexOf(';')));
    const row = data.projects.find((p) => path.resolve(p.root) === path.resolve(f.r1));
    assert.ok(row.todos.length === 1, 'the project still has a TODO row');
    const t = row.todos[0];
    assert.equal(t.mode, 'error');
    assert.match(t.error, /EISDIR/);
});

test('the project row carries each entry\'s body, open and done', () => {
    const f = fixture();
    const model = station.gather({ configDir: f.cfg, roots: [f.r1], scan: [], cwd: f.r1 });
    const text = station.serialize(model);
    const data = JSON.parse(text.slice('window.STATION = '.length, text.lastIndexOf(';')));
    const row = data.projects.find((p) => path.resolve(p.root) === path.resolve(f.r1));
    const t = row.todos[0];
    assert.deepEqual(t.open.map((e) => e.body), [BODY, BODY]);
    assert.deepEqual(t.done.map((e) => e.body), [BODY]);
});

test('a done entry with a 完成紀錄 shows only the record on the panel; one without keeps its body', () => {
    const f = fixture();
    const open = lib.load(f.r1).all.find((e) => e.state !== 'done');
    lib.close(f.r1, open.id, { sha: 'abcdef1', at: '2026-10-05', record: '做完了，看得懂。' });
    const model = station.gather({ configDir: f.cfg, roots: [f.r1], scan: [], cwd: f.r1 });
    const text = station.serialize(model);
    const data = JSON.parse(text.slice('window.STATION = '.length, text.lastIndexOf(';')));
    const row = data.projects.find((p) => path.resolve(p.root) === path.resolve(f.r1));
    const done = row.todos[0].done;
    assert.equal(done.find((e) => e.id === open.id).body, '做完了，看得懂。\n\n- commit abcdef1');
    assert.ok(done.filter((e) => e.id !== open.id).every((e) => e.body === BODY));
});
