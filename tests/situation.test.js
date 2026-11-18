'use strict';

// design §6 (.fankeel/build/task-20261118T051205/design.md): design.md
// carries a confirmed `## Situation` before a mockup is drawn, and the
// reviewers answer each of its questions. situationProblem is what
// hooks/guard.js (group A) calls before a fankeel:fankeel-mockup dispatch.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { situationProblem, situationQuestions } = require('../lib/situation.js');

const ROOT = path.join(__dirname, '..');
const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');

const CONFIRMED = [
    '# design — x',
    '',
    '## Situation',
    '',
    'PM running several tasks, away from the desk, 30 seconds between tasks.',
    'Q1. 有沒有事卡在我身上？',
    'Q2. 額度今天夠不夠？',
    'confirmed: 首頁依急迫程度回答三題',
    '',
    '## Use',
    '',
    '- When x, guest wants to y, so that z.',
].join('\n');

test('a design.md with a confirmed ## Situation passes', () => {
    assert.equal(situationProblem(CONFIRMED), null);
});

test('a design.md with no ## Situation is refused, and the refusal teaches asking first', () => {
    const out = situationProblem('# design\n\n## Use\n\n- When x, guest wants to y, so that z.\n');
    assert.equal(typeof out, 'string');
    assert.match(out, /`## Situation`/);
    assert.match(out, /who opens/);
    assert.match(out, /what situation/);
    assert.match(out, /`confirmed:/);
});

test('a ## Situation with no confirmed: line is refused', () => {
    const out = situationProblem(CONFIRMED.replace('confirmed: 首頁依急迫程度回答三題', ''));
    assert.equal(typeof out, 'string');
    assert.match(out, /no `confirmed:` line/);
});

test('a confirmed: line outside ## Situation does not count', () => {
    const text = CONFIRMED.replace('confirmed: 首頁依急迫程度回答三題\n', '') + '\nconfirmed: under Use\n';
    assert.match(situationProblem(text), /no `confirmed:` line/);
});

test('the section runs to the next # or ## heading; a ### inside it stays in it', () => {
    const text = CONFIRMED.replace('confirmed: 首頁依急迫程度回答三題', '### 各頁\nconfirmed: 首頁依急迫程度回答三題');
    assert.equal(situationProblem(text), null);
});

test('a heading with words after Situation still counts; empty or missing text is refused', () => {
    assert.equal(situationProblem(CONFIRMED.replace('## Situation', '## Situation（gate 上定）')), null);
    assert.equal(typeof situationProblem(''), 'string');
    assert.equal(typeof situationProblem(undefined), 'string');
    assert.equal(typeof situationProblem(CONFIRMED.replace('## Situation', '## Situations')), 'string');
});

test('situationQuestions lists the Q<n> lines in order', () => {
    assert.deepEqual(situationQuestions(CONFIRMED), ['Q1. 有沒有事卡在我身上？', 'Q2. 額度今天夠不夠？']);
    assert.deepEqual(situationQuestions('# design\n'), []);
});

test('design SKILL.md step 1 writes ## Situation, numbered Q<n>, ending in confirmed:', () => {
    const skill = flat('skills/fankeel-design/SKILL.md');
    const step1 = skill.split('### 1. One question at a time')[1].split('### 2.')[0];
    assert.ok(step1.includes('**Situation before the mockup.**'));
    assert.ok(step1.includes('`## Situation`'));
    assert.ok(step1.includes('`confirmed: <the answer the user confirmed>`'));
    assert.ok(step1.includes('`situationProblem`'));
});

test('design SKILL.md step 3 hands both reviews to the mockup agent, which saves mockup-review.md', () => {
    const skill = flat('skills/fankeel-design/SKILL.md');
    const step3 = skill.split('### 3. The mockup')[1].split('### 4.')[0];
    assert.ok(step3.includes('The mockup agent dispatches its own reviews'));
    assert.ok(step3.includes('one `fankeel:fankeel-reviewer` per module'));
    assert.ok(step3.includes('the mockup agent saves its return as `.fankeel/build/task-<started>/mockup-review.md`'));
    assert.ok(step3.includes('`answer Q<n>: <data-block>` or `missing Q<n>`'));
    assert.equal((step3.match(/`subagent_type: fankeel:fankeel-mockup`/g) || []).length, 2);
    assert.ok(skill.includes('and every `## Situation` question its `answer Q<n>` or `missing Q<n>` line'));
});

test('the design stage rules ask for a confirmed ## Situation and a self-reviewed mockup', () => {
    const { rulesFor } = require('../lib/stages.js');
    const rules = rulesFor('design', null, { 'design.mockup': 'opus' }).join('\n');
    assert.match(rules, /`## Situation` confirmed, then the approach; wait for a yes\./);
    assert.match(rules, /Mockup first: one page at `design\.mockup`'s model, self-reviewed, /);
    assert.match(rules, /Read the fankeel-design skill on entry: user map, spec file, self-review\./);
});
