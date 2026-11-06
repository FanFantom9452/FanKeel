'use strict';
// docs/90-agent/todo/mockup-tune-1.md: `tune.js wait` returned another page's
// older request (r-0075, 2026-11-01-project-diagrams) before the page being
// served. A static serve answers for the files under its dir only.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { ownRows } = require('../lib/tunenote.js');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'tune.js');

test('ownRows keeps the rows under the static serve dir and drops the others', () => {
    const rows = [{ id: 'r-1', file: 'old/a.html' }, { id: 'r-2', file: 'site/b.html' }, { id: 'r-3' }];
    const serve = { dir: path.resolve('site'), proxy: null };
    assert.deepEqual(ownRows(rows, serve, process.cwd()).map((r) => r.id), ['r-2', 'r-3']);
});

test('ownRows keeps every row for a proxy serve, no serve record or a record with no dir', () => {
    const rows = [{ id: 'r-1', file: 'old/a.html' }, { id: 'r-2', file: 'site/b.html' }];
    assert.equal(ownRows(rows, { dir: path.resolve('site'), proxy: 'http://localhost:3000/' }, process.cwd()).length, 2);
    assert.equal(ownRows(rows, null, process.cwd()).length, 2);
    assert.equal(ownRows(rows, { proxy: null }, process.cwd()).length, 2);
});

function project() {
    const cwd = tmp('fankeel-tune-own-');
    for (const d of ['site', 'old']) fs.mkdirSync(path.join(cwd, d));
    fs.writeFileSync(path.join(cwd, 'site', 'page.html'), '<main data-block="a"></main>');
    fs.writeFileSync(path.join(cwd, 'old', 'stale.html'), '<main data-block="a"></main>');
    const dir = path.join(cwd, '.fankeel', 'build', 'tune');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'serve.json'), JSON.stringify({ port: 1, dir: path.join(cwd, 'site'), proxy: null, pid: 1 }) + '\n');
    return { cwd, queue: path.join(dir, 'queue.jsonl') };
}
const row = (id, file, at) => JSON.stringify({ id, status: 'queued', page: file, file, block: 'a', note: 'x', at }) + '\n';

test('wait returns this page\'s request even when another page\'s older one comes first in the file', () => {
    const p = project();
    fs.writeFileSync(p.queue, row('r-0075', 'old/stale.html', '2026-11-01T00:00:00.000Z') + row('r-0076', 'site/page.html', '2026-11-04T00:00:00.000Z'));
    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '2'], { cwd: p.cwd, encoding: 'utf8' });
    assert.equal(waited.status, 0, waited.stderr);
    assert.equal(JSON.parse(waited.stdout).id, 'r-0076');
    assert.doesNotMatch(fs.readFileSync(p.queue, 'utf8'), /"id":"r-0075","status":"taken"/);
});

test('wait with only another page\'s request in the queue times out and takes nothing', () => {
    const p = project();
    fs.writeFileSync(p.queue, row('r-0075', 'old/stale.html', '2026-11-01T00:00:00.000Z'));
    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '1'], { cwd: p.cwd, encoding: 'utf8' });
    assert.equal(waited.status, 3, waited.stderr);
    assert.doesNotMatch(fs.readFileSync(p.queue, 'utf8'), /taken/);
});
