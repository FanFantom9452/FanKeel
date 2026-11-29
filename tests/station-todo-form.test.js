'use strict';
// station-ui-28: 記成 TODO's POST /todo, refused by the entry lint, answers with
// every line lib/todolint.js printed, verbatim and one per line, so a form can show
// them: one 「缺標題」 line for each of ## 要做的, ## 驗收 and ## 不算完成 that is
// missing. A body with all three is written. The form that prefills the three
// headings has no surface in station-ui today (a76361f4f removed the old pages);
// see docs/90-agent/plans/2026-11-29-todo-patrol-h2-shell-notes.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const lib = require('../lib/todo.js');
const tmp = require('./tmp.js');
const { lint } = require('../lib/todolint.js');

const PLUGIN = path.join(__dirname, '..');
const SID = 'ffffffff-8888-4888-8888-888888888888';
const GAP = '現在：表單送來一個問題。 缺什麼：還沒有人回答。 不補會怎樣：問題會被忘掉。';
const FORM = (what) => '〔station〕station｜' + what + ' ' + GAP;
const HEADS = ['## 要做的', '## 驗收', '## 不算完成'];
const BODY = 'From the station, 2026-10-02: a question raised in the middle of a session and parked here. '
    + 'It should become one decided change, written down where the next session can pick it up. '
    + 'Done when the change lands and this entry is closed by the sha that landed it.';
const INTRO = 'From the station, 2026-10-02: a question raised in the middle of a session and parked here.';
const TODO = ['## 要做的', '- docs/station.md 寫下這個問題的決定'];
const ACCEPT = ['## 驗收', '- user: docs/station.md 「這樣決定可以」'];
const FORBID = ['## 不算完成', '- touch: docs/todo/a-1.md'];
const bodyOf = (...parts) => [INTRO, ...parts.flatMap((p) => ['', ...p])].join('\n');

function fixture() {
    const base = tmp('fankeel-station-todoform-');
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
    lib.add(r1, { label: 'a', title: '條目｜一', description: GAP, state: 'ready', body: BODY });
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

async function station(f, run) {
    const { serve } = require('../scripts/station.js');
    const s = await serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false });
    try {
        const data = await request(s.url + 'station/station-data.js');
        const nonce = /"nonce":"([^"]+)"/.exec(data.text)[1];
        const post = (o) => request(s.url + 'todo', new URLSearchParams(Object.assign({ nonce, root: f.r1, id: SID }, o)).toString());
        await run(post);
    } finally {
        s.close();
    }
}

const linesOf = (text) => {
    assert.ok(text.startsWith('entry lint — '), text);
    return text.slice('entry lint — '.length).replace(/\n$/, '').split('\n');
};
const said = (f, body) => lint(body, { state: 'decision', froms: [], root: f.r1, plugin: PLUGIN });

test('a body with none of the three sections gets one 缺標題 line per section, every lint line verbatim, and no file @slow', async () => {
    const f = fixture();
    const dir = path.join(f.r1, 'docs', 'todo');
    const before = fs.readdirSync(dir).sort();
    await station(f, async (post) => {
        const res = await post({ text: FORM('沒有三段'), link: 'docs/station.md', body: BODY });
        assert.equal(res.status, 400, res.text);
        const lines = linesOf(res.text);
        assert.deepEqual(lines, said(f, BODY), 'the response carries what lint printed, line for line');
        for (const h of HEADS) assert.ok(lines.includes('缺標題 ' + h), h + ' missing from ' + res.text);
        assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a refused body leaves no file');
    });
});

test('a body missing only ## 不算完成 is refused for that section alone @slow', async () => {
    const f = fixture();
    const body = bodyOf(TODO, ACCEPT);
    await station(f, async (post) => {
        const res = await post({ text: FORM('少一段'), link: 'docs/station.md', body });
        assert.equal(res.status, 400, res.text);
        const lines = linesOf(res.text);
        assert.deepEqual(lines, said(f, body));
        assert.deepEqual(HEADS.map((h) => lines.includes('缺標題 ' + h)), [false, false, true]);
    });
});

test('a body with all three sections is written as an entry file @slow', async () => {
    const f = fixture();
    const body = bodyOf(TODO, ACCEPT, FORBID);
    assert.deepEqual(said(f, body), [], 'the three-section body is one the lint accepts');
    await station(f, async (post) => {
        const res = await post({ text: FORM('三段都有'), link: 'docs/station.md', body });
        assert.equal(res.status, 201, res.text);
        const made = lib.parse(fs.readFileSync(path.join(f.r1, 'docs', 'todo', res.text.trim() + '.md'), 'utf8'));
        assert.equal(made.body, body);
    });
});
