'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { why, format } = require('../scripts/why.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'why.js');

const NOTE = 'docs 樹（沒有 .fankeel/docs.json，也認不出 docs/ 的樣式）';

function put(dir, rel, text) {
    const file = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

test('a project with no docs tree names it on the closing line', () => {
    const dir = tmp('fankeel-why-notree-');
    const rows = why(dir, ['zzz-nothing']);
    assert.ok(rows.skipped.includes(NOTE));
    assert.match(format(['zzz-nothing'], rows, 20), /沒掃的：.*頁（.*docs 樹（沒有 \.fankeel\/docs\.json/);
});

function bare() {
    const dir = tmp('fankeel-why-notree-');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    return dir;
}

test('the command prints the same line in a repo without docs/', () => {
    const dir = bare();
    const out = execFileSync(process.execPath, [SCRIPT, 'zzz-nothing', '--project', dir], { encoding: 'utf8' });
    assert.match(out, /沒掃的：.*docs 樹/);
});

test('a project with a declared docs tree does not name one missing', () => {
    const dir = tmp('fankeel-why-tree-');
    put(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [{ path: 'docs/decisions', role: 'decision' }] }));
    assert.ok(!why(dir, ['zzz-nothing']).skipped.includes(NOTE));
});
