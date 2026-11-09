'use strict';
// skills/fankeel-design/rules/mobile-web.md: rules for a page a phone opens.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules', 'mobile-web.md');

test('mobile-web has Draw and Review, every rule tagged, and the platform CSS', () => {
    const text = fs.readFileSync(FILE, 'utf8');
    assert.match(text, /^## Draw$/m);
    assert.match(text, /^## Review$/m);
    const bullets = text.split('\n').filter((l) => l.startsWith('- '));
    assert.ok(bullets.length >= 12, 'too few rules: ' + bullets.length);
    for (const b of bullets) assert.match(b, /\[[a-z0-9-]+\]\s*$/, 'untagged: ' + b);
    for (const n of ['100dvh', '16px', 'safe-area', 'touch-action', 'user-scalable', 'interactive-widget']) assert.ok(text.includes(n), 'missing ' + n);
});

const ruleLines = () => fs.readFileSync(FILE, 'utf8').split('\n').filter((l) => l.startsWith('- '));

test('mobile-web install snackbar with an action stays until dismissed, no 5-7 s timeout', () => {
    assert.doesNotMatch(fs.readFileSync(FILE, 'utf8'), /5 to 7|5-7 s/);
    assert.match(ruleLines().find((l) => /dismissal is remembered/.test(l)), /until dismissed/);
});

test('mobile-web bottom bar with more than five destinations uses a labelled More sheet', () => {
    assert.match(ruleLines().find((l) => /bottom bar of two to five labelled/.test(l)), /More/);
    assert.match(ruleLines().find((l) => /bottom bar of two to five items/.test(l)), /More/);
});
