'use strict';

// docs/90-agent/plans/2026-09-30-init-design.md §7: the reference pages the
// init work made false.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REF = path.join(__dirname, '..', 'docs', '90-agent', 'reference');
const flat = (name) => fs.readFileSync(path.join(REF, name), 'utf8').replace(/\s+/g, ' ');

test('documents.md: the docs.json question is asked at init and at survey, and data has a row', () => {
    const text = flat('documents.md');
    assert.match(text, /asked in two places — `fankeel-init`/);
    assert.equal((text.match(/\| `data` \| raw data/g) || []).length, 1);
    assert.doesNotMatch(text, /it is asked once, at survey/);
});

test('subagents.md and collisions.md name fankeel-init-scout as read-only', () => {
    assert.match(flat('subagents.md'), /## The seventeen agents this plugin defines/);
    assert.match(flat('subagents.md'), /`fankeel-init-scout` and `fankeel-retro` — carry `tools: \[Read, Grep, Glob, Bash\]`/);
    assert.match(flat('collisions.md'), /`fankeel-init-scout` or `fankeel-retro`, and the command/);
    assert.match(flat('collisions.md'), /\.fankeel\/sensitive\.txt/);
});

// docs/90-agent/plans/2026-10-02-docs-writer.md Task 12.
test('subagents.md names every agent the plugin ships', () => {
    const text = flat('subagents.md');
    const names = fs.readdirSync(path.join(__dirname, '..', 'agents')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
    assert.equal(names.length, 17);
    for (const n of names) assert.ok(text.includes('`' + n + '`'), n);
    assert.match(flat('model-choice.md'), /implementer, <model>, <effort>/);
    assert.match(flat('model-choice.md'), /asks the user before it sends a brain/);
    assert.match(flat('model-choice.md'), /effortValue: "high"/);
    assert.doesNotMatch(flat('model-choice.md'), /The Agent tool cannot set effort\. Only/);
    assert.match(text, /dispatched only by a stage agent: `fankeel-mover`, `fankeel-mutator` and `fankeel-writer`/);
    assert.doesNotMatch(text, /scripts\/variants\.js|renderVariant/);
});

// docs/99-archive/2026-11-04-researcher-agent.md Task 2.
test('subagents.md and what-runs.md describe the researcher', () => {
    const text = flat('subagents.md');
    assert.match(text, /`fankeel-researcher` is the one that reaches the web: `tools: \[WebSearch, WebFetch, Read, Write\]`/);
    assert.match(text, /Fourteen of the seventeen agents hold `Bash`; `fankeel-fixer` and `fankeel-researcher` are the two that do not/);
    assert.match(text, /Three of the seventeen are dispatched only by a stage agent/);
    const runs = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'what-runs.md'), 'utf8');
    assert.match(runs, /\| `fankeel-researcher` \| 上網研究一個問題/);
});
