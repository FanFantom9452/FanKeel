'use strict';
// render-7: render.json's `origins` — one per server the pages are served
// from, each with its own `start` — and the pure half of `render.js
// preflight`: which origins to poll, the narrow allow rule for each start,
// and the lines it prints.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets, originsOf, allowRule, allowedIn, preflightLines } = require('../lib/shots.js');

const conf = (extra, pages) => JSON.stringify(Object.assign({
    pages: pages || [{ name: 'home', url: 'http://127.0.0.1:28890/f/1/gate' }],
    roles: [{ name: 'guest' }],
}, extra));

test('origins are read one per server, each with its own start', () => {
    const t = parseTargets(conf({ origins: [{ origin: 'http://127.0.0.1:28890', start: ' node tests/fixtures/focus-station.js ' }] }));
    assert.deepEqual(t.origins, [{ origin: 'http://127.0.0.1:28890', start: 'node tests/fixtures/focus-station.js' }]);
    assert.deepEqual(parseTargets(conf({})).origins, []);
});

test('a bad origins entry is refused naming what is wrong', () => {
    const bad = (origins, re) => assert.throws(() => parseTargets(conf({ origins })), re);
    bad({ origin: 'x' }, /`origins` must be an array of \{ origin, start \}/);
    bad(['x'], /origins\[0\] must be an object \{ origin, start \}/);
    bad([{ origin: 'http://127.0.0.1:28890/f', start: 'x' }], /origins\[0\] needs an `origin` of scheme, host and port only/);
    bad([{ origin: 'http://127.0.0.1:28890' }], /origins\[0\] \("http:\/\/127\.0\.0\.1:28890"\) needs a `start` command/);
    bad([{ origin: 'http://127.0.0.1:28890', start: 'a', port: 28890 }], /origins\[0\] has unknown key `port`/);
    bad([{ origin: 'http://127.0.0.1:28890', start: 'a' }, { origin: 'http://127.0.0.1:28890', start: 'b' }], /origin http:\/\/127\.0\.0\.1:28890 is declared twice/);
});

test('originsOf lists each page origin once, in page order, with its start or null', () => {
    const t = parseTargets(conf({ origins: [
        { origin: 'http://127.0.0.1:28890', start: 'node f.js' },
        { origin: 'http://127.0.0.1:28899', start: 'node spare.js' },
    ] }, [
        { name: 'a', url: 'http://127.0.0.1:28888/#/' },
        { name: 'b', url: 'http://127.0.0.1:28890/f/1/gate', states: { empty: 'http://127.0.0.1:28891/m' } },
        { name: 'c', url: 'http://127.0.0.1:28890/v2' },
        { name: 'd', url: '../assets/x.html' },
    ]));
    assert.deepEqual(originsOf(t), [
        { origin: 'http://127.0.0.1:28888', url: 'http://127.0.0.1:28888/', start: null },
        { origin: 'http://127.0.0.1:28890', url: 'http://127.0.0.1:28890/f/1/gate', start: 'node f.js' },
        { origin: 'http://127.0.0.1:28891', url: 'http://127.0.0.1:28891/m', start: null },
        { origin: 'http://127.0.0.1:28899', url: 'http://127.0.0.1:28899/', start: 'node spare.js' },
    ]);
});

test('the allow rule is the narrow Bash prefix rule, found in whichever settings file holds it', () => {
    assert.equal(allowRule('node tests/fixtures/focus-station.js'), 'Bash(node tests/fixtures/focus-station.js:*)');
    const src = [
        { name: '.claude/settings.local.json', text: '{"permissions":{"allow":["Edit(/.fankeel/build/**)"]}}' },
        { name: '.claude/settings.json', text: '{"permissions":{"allow":["Bash(node tests/fixtures/focus-station.js:*)"]}}' },
        { name: 'broken', text: '{' },
    ];
    assert.equal(allowedIn('node tests/fixtures/focus-station.js', src), '.claude/settings.json');
    assert.equal(allowedIn('node other.js', src), null);
    assert.equal(allowedIn('node x.js', [{ name: 'a', text: '{"permissions":{"allow":["Bash(node x.js)"]}}' }]), 'a');
});

test('preflightLines: up, down with a start and its allow rule, down with none declared, then the ask line', () => {
    assert.deepEqual(preflightLines([
        { origin: 'http://127.0.0.1:28888', start: 'node s.js', up: true, reason: null, allowedBy: '.claude/settings.local.json' },
        { origin: 'http://127.0.0.1:28890', start: 'node f.js', up: false, reason: 'not up after 0 s: ECONNREFUSED', allowedBy: null },
        { origin: 'http://127.0.0.1:28891', start: null, up: false, reason: 'not up after 0 s: ECONNREFUSED', allowedBy: null },
    ]), [
        'up: http://127.0.0.1:28888',
        '  start: node s.js',
        '  allow: Bash(node s.js:*) — in .claude/settings.local.json',
        'down: http://127.0.0.1:28890 — not up after 0 s: ECONNREFUSED',
        '  start: node f.js',
        '  allow: Bash(node f.js:*) — not in settings',
        'down: http://127.0.0.1:28891 — not up after 0 s: ECONNREFUSED',
        '  start: none declared — add { "origin": "http://127.0.0.1:28891", "start": "<command>" } to render.json origins',
        'ask: http://127.0.0.1:28890, http://127.0.0.1:28891',
    ]);
    assert.equal(preflightLines([{ origin: 'http://127.0.0.1:1', start: 'a', up: true, reason: null, allowedBy: 'x' }]).at(-1), 'ask: none');
    assert.equal(preflightLines([{ origin: 'http://127.0.0.1:1', start: 'a', up: true, reason: null, allowedBy: null }]).at(-1), 'ask: http://127.0.0.1:1');
    assert.deepEqual(preflightLines([{ origin: 'http://127.0.0.1:1', start: null, up: true, reason: null, allowedBy: null }]), ['up: http://127.0.0.1:1', 'ask: none']);
});

test('the repo render.json declares a start for every origin its pages are served from', () => {
    const t = parseTargets(fs.readFileSync(path.join(__dirname, '..', '.fankeel', 'render.json'), 'utf8'));
    const got = originsOf(t);
    assert.deepEqual(got.map((o) => o.origin), ['http://127.0.0.1:28888', 'http://127.0.0.1:28889', 'http://127.0.0.1:28892', 'http://127.0.0.1:28895', 'http://127.0.0.1:28896', 'http://127.0.0.1:28891', 'http://127.0.0.1:28898', 'http://127.0.0.1:28899', 'http://127.0.0.1:28900', 'http://127.0.0.1:28890', 'http://127.0.0.1:28901', 'http://127.0.0.1:28897']);
    for (const o of got) assert.ok(o.start, o.origin + ' has no start in render.json origins');
    assert.equal(got.find((o) => o.origin === 'http://127.0.0.1:28890').start, 'node tests/fixtures/focus-station.js');
    // Each fixture copy serves on the port its origin names, with the flag its cells shoot.
    for (const [port, flag] of [[28892, '--jussay=slow'], [28895, '--jussay=null'], [28896, '--jussay=true'], [28897, '--gate-flip']]) {
        assert.match(got.find((o) => o.origin === 'http://127.0.0.1:' + port).start, new RegExp('--port ' + port + ' ' + flag + '$'), String(port));
    }
});
