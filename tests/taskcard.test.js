'use strict';
// station-74: what a finished task did, from the registry entry, the month's record, git and the judgements.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const suite = require('../lib/suite.js');
const taskcard = require('../lib/taskcard.js');
const tmp = require('./tmp.js');

const A = 'aaaaaaaa-1111-4111-8111-111111111111';
const SCRIPT = path.join(__dirname, '..', 'scripts', 'record.js');

function seed() {
    const root = tmp('fankeel-taskcard-');
    const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 't@t');
    git('config', 'user.name', 't');
    fs.writeFileSync(path.join(root, 'a.txt'), '1\n');
    git('add', '.');
    git('commit', '-q', '-m', 'base');
    git('checkout', '-q', '-b', 'fk/aaaaaaaa');
    fs.writeFileSync(path.join(root, 'b.txt'), 'x\ny\n');
    git('add', '.');
    git('commit', '-q', '-m', 'work');
    git('checkout', '-q', 'main');
    git('merge', '--no-ff', '-q', '-m', 'merge: 任務卡', '-m', 'Fankeel-Task: ' + A, 'fk/aaaaaaaa');
    registry.ensureLayout(root);
    const data = {
        task: '任務卡', stage: 'land', route: ['design', 'build', 'land'], active: false, claims: [],
        started: '2026-11-06T10:00:00.000Z', updated: '2026-11-06T12:00:00.000Z',
        moves: [['design', 1], ['build', 2], ['land', 3]],
        gates: [{ at: 5, stage: 'build', header: '核准？', labels: ['核准', '改'], picked: '核准' }, { at: 9, stage: 'land', header: '收工', labels: ['合併'], picked: '合併' }],
        stopped: [{ kind: 'push', command: 'git push origin main', at: 7 }],
        record: { at: '2026-11-06T12:00:00.000Z', file: 'docs/90-agent/records/2026-11.md', anchor: 'r-2026-11-06-aaaaaaaa', fields: {} },
    };
    registry.writeSession(root, A, data);
    const rec = suite.recordPath(root, data);
    fs.mkdirSync(path.dirname(rec), { recursive: true });
    fs.writeFileSync(rec, JSON.stringify({ sha: null, at: 1, command: 'npm test', pass: 10, fail: 0, ok: true, ms: 5 }));
    fs.mkdirSync(path.join(root, 'docs', 'judgements'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'judgements', '2026-11-06-x.md'), '---\nsession: ' + A + '\n---\n# x\n');
    fs.writeFileSync(path.join(root, 'docs', 'judgements', '2026-11-06-y.md'), '---\nsession: other\n---\n# y\n');
    return root;
}

test('cardOf: route, walked stages, last gate, stopped, record, merge, suite, judgements, leftovers', () => {
    const root = seed();
    const c = taskcard.cardOf(root, A);
    assert.equal(c.task, '任務卡');
    assert.deepEqual(c.walked, ['design', 'build', 'land']);
    assert.deepEqual(c.gate, { stage: 'land', header: '收工', picked: '合併' });
    assert.deepEqual(c.stopped, [{ kind: 'push', command: 'git push origin main', queued: false }]);
    assert.deepEqual(c.record, { file: 'docs/90-agent/records/2026-11.md', anchor: 'r-2026-11-06-aaaaaaaa' });
    assert.equal(c.merge.sha.length, 9);
    assert.match(c.merge.stat, /1 file changed, 2 insertions/);
    assert.deepEqual(c.suite, { ok: true, pass: 10, fail: 0, command: 'npm test' });
    assert.deepEqual(c.judgements, ['2026-11-06-x.md']);
    assert.deepEqual(c.leftover, { branch: true, worktree: false, name: 'fk/aaaaaaaa' });
});

// commit-6: the merge carries task-<started>; ordinary commits carry the same trailer and are not merges.
test('cardOf finds the merge by task-<started>, past a newer ordinary commit carrying the same trailer', () => {
    const root = seed();
    const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
    git('checkout', '-q', '-b', 'fk/later');
    fs.writeFileSync(path.join(root, 'c.txt'), 'x\ny\nz\n');
    git('add', 'c.txt');
    git('commit', '-q', '-m', 'more work');
    git('checkout', '-q', 'main');
    git('merge', '--no-ff', '-q', '-m', 'merge: 任務卡', '-m', 'Fankeel-Task: task-20261106T100000', 'fk/later');
    git('commit', '-q', '--allow-empty', '-m', 'docs: note', '-m', 'Fankeel-Task: task-20261106T100000');
    assert.match(taskcard.cardOf(root, A).merge.stat, /1 file changed, 3 insertions/);
});

test('cardOf: an entry that never merged has no merge, no suite and no record, and does not throw', () => {
    const root = tmp('fankeel-taskcard-bare-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 't', stage: 'build', route: ['build'], active: false, claims: [], started: '2026-11-06T10:00:00.000Z', updated: '2026-11-06T11:00:00.000Z' });
    const c = taskcard.cardOf(root, A);
    assert.equal(c.merge, null);
    assert.equal(c.suite, null);
    assert.equal(c.record, null);
    assert.equal(c.gate, null);
    assert.equal(taskcard.cardOf(root, 'bbbbbbbb-1111-4111-8111-111111111111'), null);
});

test('find: by session id, by its first eight characters, by task-<started>; none for a stranger', () => {
    const root = seed();
    assert.equal(taskcard.find(root, A).sessionId, A);
    assert.equal(taskcard.find(root, A.slice(0, 8)).sessionId, A);
    assert.equal(taskcard.find(root, 'task-20261106T100000').sessionId, A);
    assert.equal(taskcard.find(root, 'zzzzzzzz'), null);
});

test('record.js show prints the card lines for an id, and the same data as JSON', () => {
    const root = seed();
    const text = execFileSync(process.execPath, [SCRIPT, 'show', A.slice(0, 8), '--root', root], { encoding: 'utf8' });
    assert.deepEqual(text.trimEnd().split('\n'), taskcard.linesOf(taskcard.cardOf(root, A)));
    assert.match(text, /任務卡/);
    assert.match(text, /npm test/);
    const json = JSON.parse(execFileSync(process.execPath, [SCRIPT, 'show', A, '--root', root, '--json'], { encoding: 'utf8' }));
    assert.deepEqual(json, JSON.parse(JSON.stringify(taskcard.cardOf(root, A))));
});

test('record.js show with an id nothing matches exits non-zero and names the id', () => {
    const root = seed();
    assert.throws(() => execFileSync(process.execPath, [SCRIPT, 'show', 'nope1234', '--root', root], { encoding: 'utf8', stdio: 'pipe' }), /nope1234/);
});
