'use strict';
// judge-7: a judgement page whose file sits outside the registry root used to
// print `station: …/station/page/<id>/../outside/…`, which the station (it
// serves from the registry root) can never serve. No address is printed then.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const gatepage = require('../lib/gatepage.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

test('routeOf is the posix route inside the root and null for anything outside it', () => {
    const root = path.resolve(tmp('fankeel-route-'));
    assert.equal(gatepage.routeOf(root, path.join(root, 'docs', 'judgements', 'a.html')), 'docs/judgements/a.html');
    assert.equal(gatepage.routeOf(root, root), null);
    assert.equal(gatepage.routeOf(root, path.join(root, '..', 'outside', 'a.html')), null);
    assert.equal(gatepage.routeOf(root, path.join(root, '..', path.basename(root) + '-sibling', 'a.html')), null);
});

test('a route routeOf returns is one the station serves; one it refuses is not asked for', () => {
    const root = path.resolve(tmp('fankeel-route-'));
    const dir = path.join(root, 'docs', 'judgements');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'a.html'), '<p>x</p>');
    const rel = gatepage.routeOf(root, path.join(dir, 'a.html'));
    assert.ok(gatepage.pageFile(root, rel), 'the station serves it');
    assert.equal(gatepage.pageFile(root, '../a.html'), null, 'pageFile already refuses a route that climbs out');
    assert.equal(gatepage.routeOf(root, path.join(root, '..', 'a.html')), null);
});

test('record with a judgements bucket outside the registry root prints no station line', () => {
    const base = path.resolve(tmp('fankeel-judge-roots-'));
    const root = path.join(base, 'reg');
    const cfg = path.join(base, 'cfg');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'pick', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString(), configDir: cfg });
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'), JSON.stringify({ preset: 'none', buckets: [{ path: '../outside/judgements', role: 'report' }] }));
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n');
    fs.writeFileSync(path.join(root, 'brief.md'), '# Which ramp?\n\noptions: a, b\n');
    fs.writeFileSync(path.join(root, 'answer.md'), 'pick: b\nwhy: fewer stops\n');
    const out = execFileSync(process.execPath, [SCRIPT, 'record', '--session', A, '--brief', path.join(root, 'brief.md'),
        '--answer', path.join(root, 'answer.md'), '--slug', 'ramp', '--root', root], { encoding: 'utf8' });
    assert.ok(!/^station: .*\.\./m.test(out), out);
    const inside = /outside/.test(fs.readdirSync(base).join(' ')) ? 'bucket honoured' : 'bucket refused by docs.read';
    assert.ok(inside === 'bucket honoured' ? !/^station:/m.test(out) : /^station: .*\/docs\/judgements\//m.test(out), inside + '\n' + out);
});
