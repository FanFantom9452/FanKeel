'use strict';
// skills/fankeel-design/rules/data-extremes.md: the worst data a page must survive.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules', 'data-extremes.md');

test('data-extremes has Draw and Review, every rule tagged, and the break-ui cases', () => {
    const text = fs.readFileSync(FILE, 'utf8');
    assert.match(text, /^## Draw$/m);
    assert.match(text, /^## Review$/m);
    const bullets = text.split('\n').filter((l) => l.startsWith('- '));
    assert.ok(bullets.length >= 12, 'too few rules: ' + bullets.length);
    for (const b of bullets) assert.match(b, /\[[a-z0-9-]+\]\s*$/, 'untagged: ' + b);
    for (const n of ['null', 'overflow-wrap', 'min-width: 0', '320', '200%', 'ZWJ']) assert.ok(text.includes(n), 'missing ' + n);
});
