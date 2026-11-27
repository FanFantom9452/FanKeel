'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { designSkillText } = require('./design-skill-text.js');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const SKILL = 'skills/fankeel-design/SKILL.md';
const textOf = (rel) => (rel === SKILL ? designSkillText(ROOT) : read(rel));
const has = (rel, needle) =>
    assert.ok(textOf(rel).replace(/\s+/g, ' ').includes(needle), `${rel} must contain: ${needle}`);

test('design SKILL.md has a ## Use section', () =>
    assert.match(textOf(SKILL), /`## Use`/));

test('design SKILL.md gives the Use sentence template', () =>
    has(SKILL, 'When <situation>, <who> wants to <verb>, so that <outcome>'));

test('design SKILL.md asks who opens it before constraints', () =>
    has(SKILL, 'ask who opens it and in what situation before asking about constraints'));

test('design SKILL.md design review lists 6. **Use**', () => has(SKILL, '6. **Use**'));

test('design SKILL.md Flow-before-screens paragraph points at ## Use', () => {
    const text = textOf(SKILL);
    const at = text.indexOf('**Flow before screens.**');
    assert.ok(at >= 0, `${SKILL} must contain the Flow before screens paragraph`);
    const rest = text.slice(at);
    const end = rest.search(/\n\s*\n/);
    const para = rest.slice(0, end > 0 ? Math.min(end, 1500) : 1500);
    assert.ok(para.includes('## Use'), `${SKILL} Flow-before-screens paragraph must mention ## Use`);
});

test('design SKILL.md Flow paragraph keeps users:, none and assumed', () => {
    const text = textOf(SKILL);
    const at = text.indexOf('**Flow before screens.**');
    const para = text.slice(at, at + 1500).split(/\n\s*\n/)[0];
    for (const w of ['`users:`', '`none`', '`assumed`'])
        assert.ok(para.includes(w), `Flow paragraph must contain ${w}`);
});

test('design SKILL.md hands the mockup the Use block verbatim', () =>
    has(SKILL, 'the `## Use` block verbatim'));

test('fankeel-mockup.md refuses a prompt without ## Use', () =>
    has('agents/fankeel-mockup.md', 'return one line asking for it and draw nothing'));

test('fankeel-mockup.md has a ## Use section', () =>
    assert.match(read('agents/fankeel-mockup.md'), /`## Use`/));

test('fankeel-render-reviewer.md ## Return wires stuck: to polish', () => {
    const text = read('agents/fankeel-render-reviewer.md');
    const at = text.indexOf('## Return');
    assert.ok(at >= 0, 'render-reviewer must have ## Return');
    const rest = text.slice(at);
    const end = rest.indexOf('\n## ', 3);
    const sec = end > 0 ? rest.slice(0, end) : rest;
    assert.ok(sec.includes('stuck:'), '## Return must mention stuck:');
    assert.ok(sec.includes('polish'), '## Return must mention polish');
});

test('fankeel-render-reviewer.md has a ## Walkthrough section', () =>
    has('agents/fankeel-render-reviewer.md', '## Walkthrough'));

test('fankeel-render-reviewer.md reports stuck:', () =>
    has('agents/fankeel-render-reviewer.md', 'stuck:'));

test('design-guide.md names the situation and the verb', () =>
    has('skills/fankeel-design/design-guide.md', 'the situation they open it in and the verb they came to finish'));
