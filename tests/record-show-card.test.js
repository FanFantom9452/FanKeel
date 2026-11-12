'use strict';
// audit-8: record.js show ends with 任務卡：<path> once land has filed card.md
// (scripts/record.js:752), and prints no such line before it has.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const docs = require('../lib/docs.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const A = 'cccccccc-1111-4111-8111-111111111111';
const SCRIPT = path.join(__dirname, '..', 'scripts', 'record.js');
const LINE = "    const filed = stamp && fs.existsSync(path.join(root, ...rel.split('/'))) ? ['任務卡：' + rel] : [];";

function seed() {
    const root = tmp('fankeel-record-show-card-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: '卡片路徑', stage: 'land', route: ['build', 'land'], active: false, claims: [],
        started: '2026-11-13T09:08:07.000Z', updated: '2026-11-13T10:00:00.000Z' });
    return root;
}

const show = (root) => execFileSync(process.execPath, [SCRIPT, 'show', A.slice(0, 8), '--root', root], { encoding: 'utf8' });

test('a filed card.md is the last line: 任務卡：<records>/task-<started>/card.md', () => {
    const root = seed();
    const rel = docs.bucketFor(root, 'records').rel + '/task-20261113T090807/card.md';
    fs.mkdirSync(path.join(root, ...path.posix.dirname(rel).split('/')), { recursive: true });
    fs.writeFileSync(path.join(root, ...rel.split('/')), '# 任務卡：卡片路徑\n');
    const lines = show(root).trimEnd().split('\n');
    assert.equal(lines.length, 10, 'the nine card lines and the path');
    assert.equal(lines[lines.length - 1], '任務卡：' + rel);
});

test('before land files one, show prints the nine card lines and no 任務卡： line', () => {
    const out = show(seed());
    assert.equal(out.trimEnd().split('\n').length, 9);
    assert.doesNotMatch(out, /^任務卡：/m);
});

test('scripts/record.js still builds the 任務卡： line where show prints it', () => {
    const src = fs.readFileSync(SCRIPT, 'utf8').split(/\r?\n/);
    assert.ok(src.includes(LINE), 'show() lost or changed the filed-card line this file covers');
});
