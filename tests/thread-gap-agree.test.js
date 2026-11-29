'use strict';
// station-124: the task table's 缺 n (summaryOf) and the detail panel's (threadOf, counted as
// station-ui/src/v3/pm/Detail.tsx:113 counts it) are one number for every fixture task.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { summaryOf, threadOf, gapsOf } = require('../lib/thread.js');
const repos = require('./helpers/repo.js');
const tmp = require('./tmp.js');

const FIX = path.join(__dirname, 'fixtures', 'thread');
const STAMP = '20260101T000000';
const TASK_DIR = '.fankeel/build/task-' + STAMP;

function lay(map, dir) {
    const root = dir || tmp('fankeel-gap-agree-');
    for (const [to, from] of Object.entries(map)) {
        const file = path.join(root, to);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, typeof from === 'string' ? fs.readFileSync(path.join(FIX, from), 'utf8') : from.text);
    }
    return root;
}

const DEMO = {
    'docs/plans/demo-design.md': 'spec.md',
    'docs/plans/demo.md': 'plan.md',
    [TASK_DIR + '/design.md']: 'design-handoff.md',
    [TASK_DIR + '/plan.md']: 'plan-handoff.md',
};
const progress = (lines) => ({ text: ['# fankeel build ledger — plan: docs/plans/demo.md', ...lines, ''].join('\n') });
const BOTH = ['Task 1: complete [aaaaaaa..bbbbbbb] — retry', 'Task 2: complete [bbbbbbb..ccccccc] — mail'];

// Detail.tsx:113, restated: a spec with no R ids is 缺 1, else every R with a missing hop.
const detailGaps = (t) => (t.state === 'no-ids' ? 1 : t.reqs.filter((r) => r.gaps.length > 0).length);

// tests/thread.test.js built(): Task 1 as two commits, Task 2 as one naming R4, evidence for R1 and R2 only.
function built() {
    const root = lay(DEMO);
    repos.init(root, { commit: true });
    const commit = (file, subject, req) => {
        fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
        fs.writeFileSync(path.join(root, file), subject + '\n');
        repos.git(root, ['add', file]);
        const trailers = 'Fankeel-Task: task-' + STAMP + (req ? '\nFankeel-Req: ' + req : '');
        repos.git(root, ['commit', '-q', '-m', subject, '-m', trailers]);
        return repos.git(root, ['rev-parse', 'HEAD']);
    };
    const base = repos.git(root, ['rev-parse', 'HEAD']);
    commit('lib/push.js', 'push: retry three times', 'R1');
    const c2 = commit('tests/push.test.js', 'push: test the wait', null);
    const c3 = commit('lib/mail.js', 'mail: daily summary', 'R4');
    lay({
        '.fankeel/build/demo/progress.md': progress([`Task 1: complete [${base}..${c2}] — retry`, `Task 2: complete [${c2}..${c3}] — mail`]),
        '.fankeel/build/demo/evidence-task-1.md': 'evidence.md',
    }, root);
    return root;
}

const CASES = [
    ['built and committed, R4 without evidence — the panel says 缺 1', built, 1],
    ['one task done, no commit readable', () => lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress([BOTH[0]]) }), 3],
    ['a split plan read through its index', () => lay({
        ...DEMO,
        'docs/plans/demo-index.md': 'index.md',
        [TASK_DIR + '/plan.md']: { text: 'docs/plans/demo-index.md — 3 tasks\n' },
        '.fankeel/build/demo/progress.md': progress(BOTH),
    }), 3],
    ['a spec with no R ids under an id-carrying plan', () => lay({ ...DEMO, 'docs/plans/demo-design.md': 'nor-spec.md' }), 1],
    ['a legacy two-column plan', () => lay({ ...DEMO, 'docs/plans/demo-design.md': 'nor-spec.md', 'docs/plans/demo.md': 'legacy-plan.md' }), 0],
];

for (const [name, make, want] of CASES) {
    test('summaryOf and the panel agree: ' + name, () => {
        const root = make();
        const t = threadOf(root, STAMP);
        assert.equal(detailGaps(t), want, JSON.stringify(t.reqs.map((r) => [r.id, r.gaps])));
        assert.equal(gapsOf(t), want);
        assert.equal(summaryOf(root, STAMP).gaps, want);
    });
}

test('the built task\'s one gap is R4 missing evidence', () => {
    const t = threadOf(built(), STAMP);
    assert.deepEqual(t.reqs.filter((r) => r.gaps.length).map((r) => [r.id, r.gaps]), [['R4', ['evidence']]]);
});

test('gapsOf of no thread is 0', () => {
    assert.equal(gapsOf(null), 0);
});
