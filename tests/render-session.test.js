'use strict';
// Some scripts take --session <id> and a dispatcher passes the same argv to
// all of them, so scripts/render.js accepts it and ignores it
// (docs/90-agent/todo/render-5.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

function run(args) {
    return spawnSync(process.execPath, [RENDER, ...args], { encoding: 'utf8', windowsHide: true });
}

test('--session is accepted: the run goes on to the next check instead of refusing the flag', () => {
    const r = run(['--session', 'abc123']);
    assert.equal(r.status, 2);
    assert.doesNotMatch(r.stderr, /unknown argument/);
    assert.match(r.stderr, /give a URL or a file path/);
});

test('--session does not change what --max still refuses', () => {
    const r = run(['x.html', '--session', 'abc123', '--max', '0']);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /--max takes seconds/);
});

test('a flag render.js does not know is still refused', () => {
    const r = run(['x.html', '--sesion', 'abc123']);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /unknown argument --sesion/);
});
