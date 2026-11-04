'use strict';
// skills/fankeel-design/rules/a11y.md: accessibility rules, always loaded.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules', 'a11y.md');

test('a11y has Draw and Review, every rule tagged, and the settled targets', () => {
    const text = fs.readFileSync(FILE, 'utf8');
    assert.match(text, /^## Draw$/m);
    assert.match(text, /^## Review$/m);
    const bullets = text.split('\n').filter((l) => l.startsWith('- '));
    assert.ok(bullets.length >= 12, 'too few rules: ' + bullets.length);
    for (const b of bullets) assert.match(b, /\[[a-z0-9-]+\]\s*$/, 'untagged: ' + b);
    for (const n of ['24', '44', '3:1', '400%', 'showModal', 'focus-visible']) assert.ok(text.includes(n), 'missing ' + n);
});
