'use strict';
// card-1: a worktree task's branch commits carry no Fankeel-Task trailer (fk/960fee83, cddbdee20..a4d653f6b^2).
// Its card still lists them and their files, every gate the registry saw, and links only reports that exist.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const handoff = require('../lib/handoff.js');
const { cardInputs, cardMd } = require('../lib/taskcard.js');

const SID = 'cccccccc-1111-4111-8111-111111111111';
const T0 = Date.parse('2026-11-26T16:05:36.000Z');
const DATA = {
    task: 'worktree 任務', started: '2026-11-26T16:05:36.000Z', route: ['design', 'build', 'land'],
    moves: [['design', T0], ['build', T0 + 600000], ['land', T0 + 1200000]],
    gates: [{ at: T0 + 1, stage: 'design', header: '照這樣進 plan？', picked: 'Go to Plan (Recommended)' }],
    land: { integration: 'merge', at: new Date(T0 + 1500000).toISOString() },
};

function seed(merge) {
    const root = tmp('fankeel-card-wt-');
    const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 't@t');
    git('config', 'user.name', 't');
    fs.writeFileSync(path.join(root, 'a.txt'), '1\n');
    git('add', '.');
    git('commit', '-q', '-m', 'base');
    git('checkout', '-q', '-b', 'fk/cccccccc');
    fs.mkdirSync(path.join(root, 'lib'));
    fs.writeFileSync(path.join(root, 'lib', 'x.js'), 'x\n');
    git('add', '.');
    git('commit', '-q', '-m', 'feat: x');
    fs.writeFileSync(path.join(root, 'a.txt'), '2\n');
    git('commit', '-q', '-am', 'fix: a');
    git('checkout', '-q', 'main');
    // Another task's commit on main, with its own trailer: never on this card.
    fs.writeFileSync(path.join(root, 'm.txt'), 'm\n');
    git('add', '.');
    git('commit', '-q', '-m', 'docs: other', '-m', 'Fankeel-Task: task-20261101T000000');
    if (merge) git('merge', '--no-ff', '-q', '-m', 'merge: worktree 任務', '-m', 'Fankeel-Task: task-20261126T160536', 'fk/cccccccc');
    return root;
}

for (const merge of [true, false]) {
    test('a worktree task ' + (merge ? 'after its merge' : 'before its merge') + ': Commit and 檔案 list the branch commits with no trailer', () => {
        const root = seed(merge);
        const got = cardInputs(root, root, SID, DATA);
        assert.equal(got.commitsError, null);
        assert.deepEqual(got.commits.map((k) => k.subject), ['feat: x', 'fix: a']);
        assert.deepEqual(got.files, ['a.txt', 'lib/x.js']);
        const text = cardMd(got);
        assert.match(text, /^## Commit\n\n- `[0-9a-f]+` feat: x\n- `[0-9a-f]+` fix: a$/m);
        assert.match(text, /^## 檔案\n\n- `a\.txt`\n- lib\/\n  - `x\.js`$/m);
        assert.doesNotMatch(text, /docs: other/);
    });
}

test('決定 lists a gate the registry recorded even with no answer file', () => {
    const root = seed(true);
    const got = cardInputs(root, root, SID, DATA);
    assert.deepEqual(got.decisions, [{ stage: 'design', question: '照這樣進 plan？', answer: 'Go to Plan (Recommended)' }]);
    assert.match(cardMd(got), /^- design：照這樣進 plan？ → Go to Plan \(Recommended\)$/m);
});

test('a report whose path cannot be worked out says why, not 還沒寫', () => {
    const root = seed(true);
    const real = handoff.handoffPath;
    handoff.handoffPath = () => { throw new Error('boom-path'); };
    try {
        const text = cardMd(cardInputs(root, root, SID, DATA));
        assert.match(text, /\| land\.md（讀不到：boom-path） \|$/m);
        assert.doesNotMatch(text, /（還沒寫）/);
    } finally { handoff.handoffPath = real; }
});

test('a report not written yet is named, not linked; once written it is a link', () => {
    const root = seed(true);
    assert.match(cardMd(cardInputs(root, root, SID, DATA)), /\| land\.md（還沒寫） \|$/m);
    const land = handoff.handoffPath(root, DATA, 'land');
    fs.mkdirSync(path.dirname(land), { recursive: true });
    fs.writeFileSync(land, '# land\n');
    assert.match(cardMd(cardInputs(root, root, SID, DATA)), /\| \[land\.md\]\(land\.md\) \|$/m);
});
