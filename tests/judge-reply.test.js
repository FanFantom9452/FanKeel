'use strict';

// judge-12: record prints html: for every record and ends with the reply block
// skills/fankeel-ask/SKILL.md ## Output tells the controller to copy.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { firstLine } = require('../scripts/judge.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-555555555555';

function seed(brief, answer) {
    const root = tmp('fankeel-judge-reply-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'pick a colour', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n\n## Roles\n');
    fs.writeFileSync(path.join(root, 'brief.md'), brief);
    fs.writeFileSync(path.join(root, 'answer.md'), answer);
    return root;
}

function record(root) {
    return execFileSync(process.execPath, [SCRIPT, 'record', '--session', A, '--brief', path.join(root, 'brief.md'),
        '--answer', path.join(root, 'answer.md'), '--slug', 'ramp', '--model', 'fable', '--root', root, '--project', root], { encoding: 'utf8' });
}

test('a brief without html: yes still gets an html: line', () => {
    const out = record(seed('# Which ramp?\n\noptions: a, b\n', 'pick: b\nwhy: fewer stops\n'));
    assert.match(out, /^html: .+\.html$/m);
});

test('record ends with the reply block: five fields, then the plain text', () => {
    const out = record(seed('# Which ramp?\n', 'pick: b\nwhy: fewer stops\n\n## 白話\n\n選 b，停靠站比較少。\n\n## Summary\n\nlong\n'));
    const block = out.slice(out.search(/^reply:$/m)).split('\n');
    assert.equal(block[0], 'reply:');
    assert.equal(block[1], 'judged: Which ramp?');
    assert.equal(block[2], 'model: fable');
    assert.match(block[3], /^filed: docs\/judgements\/\d{4}-\d{2}-\d{2}-ramp\.md$/);
    assert.match(block[4], /^html: docs\/judgements\/\d{4}-\d{2}-\d{2}-ramp\.html$/);
    assert.doesNotMatch(block[3], /^filed: (\/|[A-Za-z]:)/);
    assert.doesNotMatch(block[4], /^html: (\/|[A-Za-z]:)/);
    assert.ok(block.includes('選 b，停靠站比較少。'));
});

test('firstLine skips an html: yes line', () => {
    assert.equal(firstLine('html: yes\n\n# Question\n\nWhich?\n'), 'Question');
});
