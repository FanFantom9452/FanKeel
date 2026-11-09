'use strict';
// skills/fankeel-design/rules/mobile-web.md: the installable web app rules.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules', 'mobile-web.md');

test('manifest, standalone, install, offline and update are in Draw and Review', () => {
    const [draw, review] = fs.readFileSync(FILE, 'utf8').split(/^## Review$/m);
    for (const part of [draw, review]) {
        assert.match(part, /^### Installable web app$/m);
        for (const re of [/manifest/i, /standalone/, /install/i, /offline/i, /Reload/]) assert.match(part, re);
    }
});

test('every rule is tagged and the card edge matches the saas breakpoint', () => {
    const text = fs.readFileSync(FILE, 'utf8');
    const bullets = text.split('\n').filter((l) => l.startsWith('- '));
    for (const b of bullets) assert.match(b, /\[[a-z0-9-]+\]\s*$/, 'untagged: ' + b);
    assert.match(text, /Below 600px a table turns into cards/);
    assert.doesNotMatch(text, /640px/);
});
