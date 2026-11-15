'use strict';

// docs/90-agent/plans/2026-11-16-away-stuck-design.md §5: land's 收工清單
// lists every stuck entry, the seen ones too, after what was queued and what
// is left for the user's hands.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { landList, writeLandList, landLines } = require('../lib/queued.js');

const STUCK = [
    { at: '2026-11-16T01:00:00.000Z', why: 'rm src/old.js 被擋', run: 'rm src/old.js', by: 'model', seen: '2026-11-16T02:00:00.000Z' },
    { at: '2026-11-16T03:00:00.000Z', why: '交棒中推了 3 次沒有進展', run: null, by: 'stop' },
];
const QUEUED = { kind: 'push', command: 'git push origin main', at: Date.parse('2026-11-16T00:30:00Z'), queued: true, why: 'push' };
const file = () => path.join(tmp('fankeel-queued-stuck-'), 'queued.sh');
const live = (text) => text.split('\n').filter((l) => l && !l.startsWith('#'));

test('landList carries every stuck entry, seen ones too, in order', () => {
    const l = landList({ stuck: STUCK });
    assert.deepEqual(l.stuck.map((e) => e.why), ['rm src/old.js 被擋', '交棒中推了 3 次沒有進展']);
    assert.deepEqual(landList({}).stuck, []);
});

test('a list holding only stuck entries is written, not null', () => {
    const f = file();
    const list = writeLandList(f, { stuck: STUCK }, () => null);
    assert.notEqual(list, null);
    const text = fs.readFileSync(f, 'utf8');
    assert.match(text, /^#!\/usr\/bin\/env bash/);
    assert.match(text, /^# s1\. rm src\/old\.js 被擋 · rm src\/old\.js$/m);
    assert.match(text, /^# s2\. 交棒中推了 3 次沒有進展 · —$/m);
    assert.doesNotMatch(text, /queued while you were away/);
    assert.deepEqual(live(text), []);
});

test('landLines ends with one s<n> line per stuck entry and counts them', () => {
    const f = file();
    const lines = landLines(f, writeLandList(f, { stuck: STUCK }, () => null));
    assert.match(lines, /（0 條排隊、0 條親手做、2 筆卡住）/);
    assert.deepEqual(lines.split('\n').slice(-2), ['  s1. rm src/old.js 被擋 · rm src/old.js', '  s2. 交棒中推了 3 次沒有進展 · —']);
});

test('stuck lines come after the queued and the later lines', () => {
    const f = file();
    const lines = landLines(f, writeLandList(f, { stopped: [QUEUED], later: ['Task 2 — 手機上按一次'], stuck: [STUCK[1]] }, () => null)).split('\n');
    const q = lines.indexOf('  1. push · git push origin main');
    const h = lines.indexOf('  h1. Task 2 — 手機上按一次');
    const s = lines.indexOf('  s1. 交棒中推了 3 次沒有進展 · —');
    assert.ok(q > 0 && h > q && s > h, lines.join('\n'));
    assert.equal(s, lines.length - 1);
});

test('no stuck leaves the header as it was', () => {
    const f = file();
    assert.match(landLines(f, writeLandList(f, { stopped: [QUEUED] }, () => null)), /（1 條排隊、0 條親手做）/);
    assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /stuck/);
});

test('the stuck section is written after the later section', () => {
    const f = file();
    writeLandList(f, { later: ['Task 2 — 手機上按一次'], stuck: [STUCK[1]] }, () => null);
    const text = fs.readFileSync(f, 'utf8');
    const h = text.indexOf('# h1.');
    const s = text.indexOf('# s1.');
    assert.ok(h > 0 && s > h, text);
});

test('a why or run spanning lines stays one commented line', () => {
    const f = file();
    const list = writeLandList(f, { stuck: [{ at: '2026-11-16T05:00:00.000Z', why: 'a\nrm -rf build', run: 'x\ny', by: 'model' }] }, () => null);
    assert.deepEqual(live(fs.readFileSync(f, 'utf8')), []);
    assert.match(landLines(f, list), /^ {2}s1\. a rm -rf build · x y$/m);
});

test('a second write reads no stuck line back as a queued command', () => {
    const f = file();
    const data = { stopped: [QUEUED], stuck: STUCK };
    writeLandList(f, data, () => null);
    const again = writeLandList(f, data, () => null);
    assert.equal(again.queued.length, 1);
    const text = fs.readFileSync(f, 'utf8');
    assert.equal(text.match(/^# s1\./gm).length, 1);
    assert.match(text, /1 command\(s\) queued/);
});

test('nothing queued, nothing later and no stuck is still null', () => {
    const f = file();
    assert.equal(writeLandList(f, { stopped: [], stuck: [] }, () => null), null);
    assert.equal(fs.existsSync(f), false);
});
