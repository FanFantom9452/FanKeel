'use strict';
// tune-11 (docs/90-agent/todo/tune-11.md): two taken requests whose blocks
// nest (m-ask-foot inside m-ask) and one edit for both. `done` takes several
// ids and checks the union of their blocks; a failing done is refused, page
// untouched, while another request on the page is still taken; a rejection
// puts back only what lies outside the allowed blocks; a page with nothing
// changed since wait is never reported done.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { queueState } = require('../lib/tune.js');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'tune.js');
const PAGE = [
    '<!DOCTYPE html><html><body>',
    '<section data-block="m-ask">',
    '<div data-block="m-ask-report"><p>report</p></div>',
    '<div data-block="m-ask-q1"><p>q1</p></div>',
    '<div data-block="m-ask-foot"><p>foot</p></div>',
    '</section>',
    '<aside data-block="side"><p>side</p></aside>',
    '</body></html>',
    '',
].join('\n');

const stateOf = (cwd) => path.join(cwd, '.fankeel', 'build', 'tune');

// A scratch cwd holding site/page.html and, per [id, block], the queued and
// taken rows and the before-snapshot `tune.js wait` leaves (scripts/tune.js
// header), so no server has to run.
function scene(reqs) {
    const cwd = tmp('fankeel-tune-done-');
    fs.mkdirSync(path.join(cwd, 'site'));
    const file = path.join(cwd, 'site', 'page.html');
    fs.writeFileSync(file, PAGE);
    fs.mkdirSync(stateOf(cwd), { recursive: true });
    const at = new Date().toISOString();
    const rows = [];
    for (const [id, block] of reqs) {
        rows.push({ at, id, status: 'queued', page: 'page.html', file, block, note: 'x' });
        rows.push({ at, id, status: 'taken' });
        fs.copyFileSync(file, path.join(stateOf(cwd), id + '.before.html'));
    }
    fs.writeFileSync(path.join(stateOf(cwd), 'queue.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    return { cwd, file };
}

const done = (cwd, ...ids) => spawnSync(process.execPath, [CLI, 'done', ...ids], { cwd, encoding: 'utf8' });
const states = (cwd) => Object.fromEntries(queueState(fs.readFileSync(path.join(stateOf(cwd), 'queue.jsonl'), 'utf8')).map((r) => [r.id, r.status]));
const EDITED = PAGE.replace('<p>q1</p>', '<p>Q1</p>').replace('<p>foot</p>', '<p>FOOT</p>');

test('tune-11: two nested taken requests, one edit, one done settles both and the page keeps the edit', () => {
    const { cwd, file } = scene([['r-0091', 'm-ask-foot'], ['r-0092', 'm-ask']]);
    fs.writeFileSync(file, EDITED);
    const r = done(cwd, 'r-0091', 'r-0092');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'tune: r-0091 done — only m-ask-foot, m-ask changed\ntune: r-0092 done — only m-ask-foot, m-ask changed\n');
    assert.equal(fs.readFileSync(file, 'utf8'), EDITED);
    assert.deepEqual(states(cwd), { 'r-0091': 'done', 'r-0092': 'done' });
});

test('tune-11: done on one of them alone is refused while the other is taken, and the page is not put back', () => {
    const { cwd, file } = scene([['r-0091', 'm-ask-foot'], ['r-0092', 'm-ask']]);
    fs.writeFileSync(file, EDITED);
    const r = done(cwd, 'r-0091');
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /^tune: r-0091 not settled — the edit reaches m-ask-q1, and r-0092 on .+ is still taken; run `tune\.js done r-0091 r-0092`/);
    assert.equal(fs.readFileSync(file, 'utf8'), EDITED, 'the page was put back');
    assert.deepEqual(states(cwd), { 'r-0091': 'taken', 'r-0092': 'taken' });
});

test('tune-11: once the outer request is done, the inner one alone counts its edit as checked', () => {
    const { cwd, file } = scene([['r-0091', 'm-ask-foot'], ['r-0092', 'm-ask']]);
    fs.writeFileSync(file, EDITED);
    const outer = done(cwd, 'r-0092');
    assert.equal(outer.status, 0, outer.stderr);
    const inner = done(cwd, 'r-0091');
    assert.equal(inner.status, 0, inner.stderr);
    assert.match(inner.stdout, /^tune: r-0091 done — only m-ask-foot, m-ask changed$/m);
    assert.equal(fs.readFileSync(file, 'utf8'), EDITED);
});

test('tune-11: a page unchanged since wait is not reported done, and the request stays taken', () => {
    const { cwd } = scene([['r-0001', 'm-ask-q1']]);
    const r = done(cwd, 'r-0001');
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /^tune: nothing changed on .+page\.html since r-0001 was taken/);
    assert.deepEqual(states(cwd), { 'r-0001': 'taken' });
});

test('tune-11: a rejection puts back only the block outside, and the edit inside stands', () => {
    const { cwd, file } = scene([['r-0001', 'm-ask-q1']]);
    fs.writeFileSync(file, EDITED.replace('<p>side</p>', '<p>SIDE</p>'));
    const r = done(cwd, 'r-0001');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /^tune: r-0001 rejected — the edit changed m-ask-foot, side; only that is back as it was; the edit inside m-ask-q1 stands$/m);
    assert.equal(fs.readFileSync(file, 'utf8'), PAGE.replace('<p>q1</p>', '<p>Q1</p>'));
    assert.deepEqual(states(cwd), { 'r-0001': 'rejected' });
    assert.match(fs.readFileSync(path.join(stateOf(cwd), 'r-0001.diff.txt'), 'utf8'), /\+ .*SIDE/);
});

test('tune-11: markup outside every block is put back too, the edit inside stands', () => {
    const { cwd, file } = scene([['r-0001', 'm-ask-q1']]);
    fs.writeFileSync(file, PAGE.replace('<p>q1</p>', '<p>Q1</p>').replace('</aside>', '</aside><p>stray</p>'));
    const r = done(cwd, 'r-0001');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /the edit changed \(區塊外\); only that is back as it was/);
    assert.equal(fs.readFileSync(file, 'utf8'), PAGE.replace('<p>q1</p>', '<p>Q1</p>'));
});

test('ids on two pages are refused before anything is read', () => {
    const { cwd, file } = scene([['r-0001', 'm-ask-q1']]);
    const other = path.join(cwd, 'site', 'other.html');
    fs.writeFileSync(other, PAGE);
    const at = new Date().toISOString();
    fs.appendFileSync(path.join(stateOf(cwd), 'queue.jsonl'), JSON.stringify({ at, id: 'r-0002', status: 'queued', page: 'other.html', file: other, block: 'side', note: 'x' }) + '\n' + JSON.stringify({ at, id: 'r-0002', status: 'taken' }) + '\n');
    fs.copyFileSync(other, path.join(stateOf(cwd), 'r-0002.before.html'));
    fs.writeFileSync(file, EDITED);
    const r = done(cwd, 'r-0001', 'r-0002');
    assert.equal(r.status, 2);
    assert.match(r.stderr, /^tune: r-0002 edits another page than r-0001 — settle each page with its own done/);
    assert.deepEqual(states(cwd), { 'r-0001': 'taken', 'r-0002': 'taken' });
});
