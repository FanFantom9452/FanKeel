'use strict';
// plan-5: the plan report's first line was a heading (`# Plan — TODO 全表盤點`),
// so planNamedIn found no plan and handoverDeletes returned [] — the deletions
// the user approved at the handover were then stopped in build.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { handoverDeletes } = require('../lib/stages.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000005';
const TASK_DIR = ['.fankeel', 'build', 'task-20260919T093012'];
const ROUTE = ['plan', 'build', 'verify', 'land'];

function seed() {
    const root = tmp('fankeel-plan-named-in-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 't', stage: 'plan', route: ROUTE, active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    return root;
}
const entry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), 'utf8'));
const taskOf = (n, lines) => ['## Task ' + n + ': t' + n, '', '**Files:**', ...lines, '', '**Dispatch:** implementer, sonnet — x.', ''].join('\n');
const FILES = {
    'docs/plans/spec.md': '# Spec\n',
    'docs/plans/x.md': '# P\n\n' + taskOf(1, ['- Modify: `src/a.js` — a', '- Delete: `src/old.js` — gone']),
    'docs/plans/x-index.md': ['# I', '',
        '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
        '|---|---|---|---|---|---|---|',
        '| A a | [x-a.md](x-a.md) | §1 | `src/a.js` | 10 | none | none |',
        '| B b | [x-b.md](x-b.md) | §2 | `src/b.js` | 10 | none | A |', ''].join('\n'),
    'docs/plans/x-a.md': '# A\n\n' + taskOf(1, ['- Modify: `src/a.js` — a', '- Delete: `src/old.js` — gone']),
    'docs/plans/x-b.md': '# B\n\n' + taskOf(1, ['- Modify: `src/b.js` — b', '- Delete: `lib/gone.js` — gone']),
};
function tree(report) {
    const root = seed();
    for (const [rel, text] of Object.entries(FILES)) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), text);
    }
    const file = path.join(root, ...TASK_DIR, 'plan.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, report);
    return root;
}

test('a heading on the first line and the plan line after it: the plan\'s Delete: paths are read', () => {
    const root = tree('# Plan — TODO 全表盤點\n\n`docs/plans/x.md` — 1 tasks\n\n1. t1 — src/a.js\n');
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js']);
});

test('an index named on a later line brings in every group plan it links', () => {
    const root = tree('# Plan — TODO 全表盤點\n\ndocs/plans/x-index.md — 2 tasks\n');
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js', 'lib/gone.js']);
});

test('a .md on an earlier line that is not `<path> — <n> tasks` is passed over', () => {
    const root = tree('# Plan — TODO 全表盤點\n\n**Spec:** docs/plans/spec.md\n\ndocs/plans/x.md — 1 task\n');
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js']);
});

test('a report naming no plan line anywhere is []', () => {
    const root = tree('# Plan — TODO 全表盤點\n\n**Spec:** docs/plans/spec.md\n');
    assert.deepEqual(handoverDeletes(root, entry(root)), []);
});
