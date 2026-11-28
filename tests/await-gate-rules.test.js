'use strict';
const PLAIN = require('./plain-fixture.js');

// TODO 照檔案最後的 gate 問而非副本 / await 等 gate 過檢查才交接: await's
// `questions:` is a gate hooks/gate.js accepts, or it says why not.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const http = require('node:http');
const { questionsLine, pageLine, lineFor } = require('../scripts/await.js');
const { stageGate } = require('../lib/stagegate.js');
const { controlFor } = require('../lib/stages.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000022';
const TICKS = '```';

function setup(options) {
    const root = tmp('fankeel-await-gate-rules-');
    registry.writeSession(root, SID, { task: 't', stage: 'survey', route: 'survey,design', active: true, started: '2026-11-06T04:36:43.000Z' });
    const handoff = path.join(root, 'survey.md');
    const gate = { plain: PLAIN, next: 'design', questions: [{ header: '→Design', question: 'Survey -> Design | fankeel : t，要進 design 嗎？', options, multiSelect: false }] };
    fs.writeFileSync(handoff, 'report\n\n' + TICKS + 'json gate\n' + JSON.stringify(gate) + '\n' + TICKS + '\n');
    return { root, handoff };
}

const NO_PAUSE = [
    { label: 'Go to Design (Recommended)', description: 'a' },
    { label: 'Stay in Survey', description: 'b' },
    { label: 'Something else', description: 'c' },
];

test('a gate the hook refuses prints no questions, with the reason', async () => {
    const { root, handoff } = setup(NO_PAUSE);
    assert.equal(stageGate(root, registry.readSession(root, SID), handoff).gate.invalid !== undefined, true);
    const got = await questionsLine({ handoff, root, session: SID }, 10);
    assert.ok(got.startsWith('\nno questions: its gate fails'), got);
});

test('a gate the hook accepts prints its questions', async () => {
    const { root, handoff } = setup([...NO_PAUSE.slice(0, 2), { label: '暫停', description: 'c' }]);
    const got = await questionsLine({ handoff, root, session: SID }, 10);
    assert.ok(got.startsWith('\nquestions: '), got);
});

test('no root or session: the plain read, as before', async () => {
    const { handoff } = setup(NO_PAUSE);
    assert.ok((await questionsLine({ handoff }, 10)).startsWith('\nquestions: '));
});

// gate-report §1: await prints the gate page on the desk and on the phone,
// both from lib/render.js gateLinks, or one line saying how to start the
// station; never the handoff path.
function station() {
    const server = http.createServer((req, res) => {
        if (req.url !== '/station/health') { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ station: true, pid: process.pid }));
    });
    return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({
        port: server.address().port,
        url: 'http://127.0.0.1:' + server.address().port + '/',
        close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }),
    })));
}
function config(record) {
    const dir = tmp('fankeel-await-gate-cfg-');
    fs.mkdirSync(path.join(dir, 'fankeel'), { recursive: true });
    if (record) fs.writeFileSync(path.join(dir, 'fankeel', 'serve.json'), JSON.stringify(record));
    const handoff = path.join(dir, 'plan.md');
    fs.writeFileSync(handoff, 'report\n');
    return { dir, handoff };
}
const STATION_JS = path.join(__dirname, '..', 'scripts', 'station.js').replace(/\\/g, '/');

test('a station with a remote url: gate page: then phone:, the urls gateLinks builds', async () => {
    const s = await station();
    try {
        const c = config({ pid: process.pid, port: s.port, url: s.url, remote: { url: 'https://box.tail1.ts.net/' } });
        const got = await pageLine({ stage: 'plan', handoff: c.handoff, configDir: c.dir, session: SID });
        assert.equal(got, '\ngate page: ' + s.url + 'f/' + SID + '/gate\nphone: https://box.tail1.ts.net/m#/s/' + SID + '/gate');
    } finally {
        await s.close();
    }
});

test('a station with no remote: the gate page: line alone', async () => {
    const s = await station();
    try {
        const c = config({ pid: process.pid, port: s.port, url: s.url });
        assert.equal(await pageLine({ stage: 'audit', handoff: c.handoff, configDir: c.dir, session: SID }), '\ngate page: ' + s.url + 'f/' + SID + '/gate');
    } finally {
        await s.close();
    }
});

test('no station answering: one line naming the command that starts it', async () => {
    const c = config(null);
    assert.equal(await pageLine({ stage: 'survey', handoff: c.handoff, configDir: c.dir, session: SID }), '\nstation 沒開，啟動：`node ' + STATION_JS + ' serve`');
});

test('a group brain with no station: the station 沒開 line, since nothing is injected either', async () => {
    const c = config(null);
    assert.equal(await pageLine({ stage: 'build', group: 1, handoff: c.handoff, configDir: c.dir, session: SID }), '\nstation 沒開，啟動：`node ' + STATION_JS + ' serve`');
});

test('a group brain with a station up prints nothing; the injected links cover it', async () => {
    const s = await station();
    try {
        const c = config({ pid: process.pid, port: s.port, url: s.url });
        assert.equal(await pageLine({ stage: 'build', group: 1, handoff: c.handoff, configDir: c.dir, session: SID }), '');
    } finally {
        await s.close();
    }
});

test('the handoff line no longer tells the controller to print the path', () => {
    const c = config(null);
    const line = lineFor('handoff', { handoff: c.handoff });
    assert.equal(line, 'handoff ' + c.handoff + ' — ask its gate as your rules say, unless you already asked it and the file has not changed since.');
    assert.ok(!line.includes('print this path'), line);
});

test('no controlled stage tells the controller to print a path; each names await\'s gate lines', () => {
    const all = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
    for (const stage of all) {
        const rules = controlFor(stage, { 'stage.agents': all }, { handoff: '/r/h.md' }).rules.join('\n');
        assert.ok(!rules.includes('Print a returned path'), stage);
        assert.ok(!rules.includes('print this path'), stage);
        assert.ok(rules.includes('Print the `gate page:`/`phone:` lines, await\'s else the injected, or `station 沒開`, then read /r/h.md'), stage);
    }
});
