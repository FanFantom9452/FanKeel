'use strict';

// judge-11: a judge whose readers find an earlier decision the brief said was
// not there writes `missed:` at the start of a Summary line, so
// `git grep -c "^missed:"` over the judgements bucket counts them
// (docs/90-agent/judgements/2026-11-26-qmd-local-search.md:253).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-666666666666';
const flat = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\s+/g, ' ');

test('the judge writes missed: when a reader finds what the brief said was not there', () => {
    const t = flat('agents/fankeel-judge.md');
    assert.match(t, /`related: none \(<terms tried>\)`, or that carries no `related:` line/);
    assert.match(t, /write one line per page in `## Summary`, at the very start of the line/);
    assert.match(t, /missed: <the terms the brief tried, or "none"> → <that page's path>/);
    assert.match(t, /A page the brief's `related:` already lists is not a miss/);
});

test('the missed: rule sits in ## Return, before ## Refusals', () => {
    const t = flat('agents/fankeel-judge.md');
    const ret = t.indexOf('## Return');
    const rule = t.indexOf('missed: <the terms');
    const refusals = t.indexOf('## Refusals');
    assert.ok(ret > -1 && rule > ret && rule < refusals, 'inside ## Return');
});

test('record keeps a missed: line at the start of its line, so git grep -c "^missed:" counts it', () => {
    const root = tmp('fankeel-judge-missed-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'find docs', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n\n## Roles\n');
    fs.writeFileSync(path.join(root, 'brief.md'), '# Which search?\n\nrelated: none (search,搜尋)\n');
    fs.writeFileSync(path.join(root, 'answer.md'),
        'pick: a\nwhy: enough\n\n## 白話\n\n選 a。\n\n## Summary\n\nmissed: search,搜尋 → docs/judgements/2026-11-18-search-scope.md\n');
    execFileSync(process.execPath, [SCRIPT, 'record', '--session', A, '--brief', path.join(root, 'brief.md'),
        '--answer', path.join(root, 'answer.md'), '--slug', 'search', '--model', 'fable', '--root', root, '--project', root], { encoding: 'utf8' });
    const dir = path.join(root, 'docs', 'judgements');
    const name = fs.readdirSync(dir).find((f) => f.endsWith('-search.md'));
    assert.ok(name, 'record filed the judgement');
    const text = fs.readFileSync(path.join(dir, name), 'utf8');
    assert.equal((text.match(/^missed:/gm) || []).length, 1);
});
