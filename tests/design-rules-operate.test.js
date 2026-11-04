'use strict';
// skills/fankeel-design/rules/operate.md: rules for dense app screens.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules', 'operate.md');

test('operate has Draw and Review, every rule tagged, and the settled numbers', () => {
    const text = fs.readFileSync(FILE, 'utf8');
    assert.match(text, /^## Draw$/m);
    assert.match(text, /^## Review$/m);
    const bullets = text.split('\n').filter((l) => l.startsWith('- '));
    assert.ok(bullets.length >= 15, 'too few rules: ' + bullets.length);
    for (const b of bullets) assert.match(b, /\[[a-z0-9-]+\]\s*$/, 'untagged: ' + b);
    for (const n of ['1,000', '100,000', '36', '53', '28', '4px']) assert.ok(text.includes(n), 'missing ' + n);
});
