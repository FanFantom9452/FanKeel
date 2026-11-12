'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const SKILL = 'skills/fankeel-design/SKILL.md';
const has = (rel, needle) =>
    assert.ok(read(rel).replace(/\s+/g, ' ').includes(needle), `${rel} must contain: ${needle}`);

test('design SKILL.md has a ## Use section', () => has(SKILL, '## Use'));

test('design SKILL.md gives the Use sentence template', () =>
    has(SKILL, 'When <situation>, <who> wants to <verb>, so that <outcome>'));

test('design SKILL.md asks who opens it before constraints', () =>
    has(SKILL, 'ask who opens it and in what situation before asking about constraints'));

test('design SKILL.md self-review lists 6. **Use**', () => has(SKILL, '6. **Use**'));

test('design SKILL.md Flow-before-screens paragraph points at ## Use', () => {
    const text = read(SKILL);
    const at = text.indexOf('**Flow before screens.**');
    assert.ok(at >= 0, `${SKILL} must contain the Flow before screens paragraph`);
    const rest = text.slice(at);
    const end = rest.search(/\n\s*\n/);
    const para = rest.slice(0, end > 0 ? Math.min(end, 1500) : 1500);
    assert.ok(para.includes('## Use'), `${SKILL} Flow-before-screens paragraph must mention ## Use`);
});

test('fankeel-mockup.md has a ## Use section', () => has('agents/fankeel-mockup.md', '## Use'));

test('fankeel-render-reviewer.md has a ## Walkthrough section', () =>
    has('agents/fankeel-render-reviewer.md', '## Walkthrough'));

test('fankeel-render-reviewer.md reports stuck:', () =>
    has('agents/fankeel-render-reviewer.md', 'stuck:'));

test('design-guide.md names the situation and the verb', () =>
    has('skills/fankeel-design/design-guide.md', 'the situation they open it in and the verb they came to finish'));
