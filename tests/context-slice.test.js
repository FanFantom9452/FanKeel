'use strict';
// lib/facts.js: context.md's lines carry the stage that added them, and
// slice() picks what one stage's brief gets
// (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §3).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { slice, lineOf, readEntries, UPSTREAM, CAPS } = require('../lib/facts.js');
const ctx = require('../scripts/context.js');
const tmp = require('./tmp.js');

const e = (fact, at, stage) => ({ fact, at, sha: 'abc1234', stage: stage || '' });

test('add stamps the stage, and readEntries reads it back; a line with no stamp still reads', () => {
    const f = path.join(tmp('fankeel-facts-'), 'context.md');
    ctx.add(f, { fact: 'x is 3', at: 'lib/a.js:4', sha: 'abc1234', stage: 'survey' });
    fs.appendFileSync(f, '- old fact — lib/b.js:1 @ abc1234\n');
    assert.equal(fs.readFileSync(f, 'utf8'), '- x is 3 — lib/a.js:4 @ abc1234 [survey]\n- old fact — lib/b.js:1 @ abc1234\n');
    assert.deepEqual(readEntries(f), [e('x is 3', 'lib/a.js:4', 'survey'), e('old fact', 'lib/b.js:1')]);
});

test('add refuses a stage that is not one lower-case word', () => {
    const f = path.join(tmp('fankeel-facts-'), 'context.md');
    assert.equal(ctx.add(f, { fact: 'x', at: 'lib/a.js:1', sha: 'abc1234', stage: 'Build stage' }).ok, false);
    assert.equal(fs.existsSync(f), false);
});

test('a stage keeps its own lines, its upstream, the lines on its paths and the unstamped ones', () => {
    const all = [e('s', 'lib/s.js:1', 'survey'), e('d', 'lib/d.js:1', 'design'), e('b', 'lib/b.js:1', 'build'), e('v', 'lib/v.js:1', 'verify'), e('old', 'lib/o.js:1')];
    const facts = (stage, paths) => slice(all, { stage, paths }).kept.map((x) => x.fact);
    assert.deepEqual(UPSTREAM, { design: ['survey'], plan: ['survey', 'design'], verify: ['build'] });
    assert.deepEqual(facts('plan'), ['s', 'd', 'old']);
    assert.deepEqual(facts('design'), ['s', 'd', 'old']);
    assert.deepEqual(facts('verify'), ['b', 'v', 'old']);
    assert.deepEqual(facts('survey'), ['s', 'old']);
    assert.deepEqual(facts('build', ['lib/d.js:10-20']), ['d', 'b', 'old']);
    assert.deepEqual(facts('land'), ['old']);
});

test('each stage has its byte cap, and past it the oldest lines go first', () => {
    assert.deepEqual(CAPS, { survey: 2000, design: 2000, plan: 1200, build: 600, verify: 800, audit: 600, land: 200 });
    const many = [];
    for (let i = 1; i <= 30; i++) many.push(e('fact ' + i + ' ' + 'x'.repeat(40), 'lib/a.js:' + i, 'build'));
    const r = slice(many, { stage: 'build', paths: [] });
    const bytes = r.kept.reduce((n, x) => n + Buffer.byteLength(lineOf(x) + '\n', 'utf8'), 0);
    assert.ok(bytes <= CAPS.build, bytes + ' bytes');
    assert.ok(r.dropped > 0, 'thirty lines of about 70 bytes are over 600');
    assert.equal(r.kept.length + r.dropped, 30);
    assert.equal(r.kept[r.kept.length - 1].fact, many[29].fact, 'the newest is kept');
});

test('a stage the table does not know gets every line, uncut', () => {
    const all = [e('a', 'lib/a.js:1', 'survey'), e('b', 'lib/b.js:1')];
    assert.deepEqual(slice(all, { stage: '?' }), { kept: all, dropped: 0 });
});
