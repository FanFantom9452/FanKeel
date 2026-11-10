'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { why, format } = require('../scripts/why.js');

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

test('a project with a declared docs tree does not name one missing', () => {
    const dir = tmp('fankeel-why-tree-');
    put(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [{ path: 'docs/decisions', role: 'decision' }] }));
    assert.ok(!why(dir, ['zzz-nothing']).skipped.includes(NOTE));
});
