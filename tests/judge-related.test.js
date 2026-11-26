'use strict';

// judge-10 (judgement 2026-11-26-qmd-local-search.md:251): a brief's related:
// header line — the older judgements it argues from, or none (<terms tried>) —
// is copied into the recorded judgement's frontmatter as written.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { firstLine, relatedOf } = require('../scripts/judge.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'cccccccc-1111-2222-3333-444444444444';

function seed(brief) {
    const root = tmp('fankeel-judge-related-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'pick a colour', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n\n## Roles\n');
    fs.writeFileSync(path.join(root, 'brief.md'), brief);
    fs.writeFileSync(path.join(root, 'answer.md'), 'pick: b\nwhy: fewer stops\n');
    return root;
}

function record(root) {
    const out = execFileSync(process.execPath, [SCRIPT, 'record', '--session', A, '--brief', path.join(root, 'brief.md'),
        '--answer', path.join(root, 'answer.md'), '--slug', 'ramp', '--root', root], { encoding: 'utf8' });
    const dir = path.join(root, 'docs', 'judgements');
    const text = fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((f) => f.endsWith('-ramp.md'))), 'utf8');
    return { out, text, fm: text.split('\n---\n')[0].split('\n') };
}

test('record copies the brief\'s related: line into the frontmatter as written, after sources:', () => {
    const line = 'related: docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md, 2026-10-22-graphify-run-it.md';
    const root = seed('sources: github.com/a/b@abc1234\n' + line + '\n\n# Which ramp?\n\noptions: a, b\n');
    const { fm, text } = record(root);
    assert.ok(fm.includes(line), fm.join('\n'));
    assert.ok(fm.findIndex((l) => l.startsWith('sources:')) < fm.indexOf(line));
    assert.match(text, /^# Which ramp\?$/m);
});

test('related: none (<terms tried>) is copied too', () => {
    const line = 'related: none (search,搜尋 recall)';
    const { fm } = record(seed(line + '\n# Which ramp?\n'));
    assert.ok(fm.includes(line), fm.join('\n'));
});

test('a brief with no related: header line writes no related: key, and one below the title is body text', () => {
    assert.ok(!record(seed('# Which ramp?\n\noptions: a, b\n')).fm.some((l) => l.startsWith('related:')));
    assert.ok(!record(seed('# Which ramp?\nrelated: x.md\n')).fm.some((l) => l.startsWith('related:')));
});

test('relatedOf and firstLine read related: as a header line', () => {
    assert.equal(relatedOf('html: yes\nrelated: a.md, b.md\n# T\n'), 'a.md, b.md');
    assert.equal(relatedOf('# T\nrelated: a.md\n'), null);
    assert.equal(relatedOf('related:\n# T\n'), null);
    assert.equal(firstLine('related: a.md\nsources: x\n\n# Which ramp?\n'), 'Which ramp?');
});
