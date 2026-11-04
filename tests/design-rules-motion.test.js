'use strict';
// skills/fankeel-design/rules/motion.md: rules for a page whose approach changes motion.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules', 'motion.md');

test('motion has Draw and Review, every rule tagged, the guide band and the modal exception', () => {
    const text = fs.readFileSync(FILE, 'utf8');
    assert.match(text, /^## Draw$/m);
    assert.match(text, /^## Review$/m);
    const bullets = text.split('\n').filter((l) => l.startsWith('- '));
    assert.ok(bullets.length >= 12, 'too few rules: ' + bullets.length);
    for (const b of bullets) assert.match(b, /\[[a-z0-9-]+\]\s*$/, 'untagged: ' + b);
    for (const n of ['150', '250', '200', '500', 'prefers-reduced-motion', 'scale(0)']) assert.ok(text.includes(n), 'missing ' + n);
    assert.doesNotMatch(text, /0\.01ms[^\n]*\[/, 'a global 0.01ms override is a defect, never a rule to follow');
});
