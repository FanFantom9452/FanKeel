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
const handoff = require('../lib/handoff.js');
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

// The index 共用介面 `blocks`: the change map a card carries (design 2026-11-28 任務卡 B 改動地圖).
const B = 'bbbbbbbb-1111-4111-8111-111111111111';
const BDATA = { task: '地圖', stage: 'land', route: ['build', 'land'], active: false, claims: [], started: '2026-11-06T10:00:00.000Z', updated: '2026-11-06T12:00:00.000Z', moves: [['build', 1], ['land', 2]] };
function seedDirs() {
    const root = tmp('fankeel-taskcard-blocks-');
    const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
    const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), text); };
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 't@t');
    git('config', 'user.name', 't');
    put('lib/old.js', '1\n');
    put('docs/x.md', '# x\n');
    git('add', '.');
    git('commit', '-q', '-m', 'base');
    git('checkout', '-q', '-b', 'fk/bbbbbbbb');
    put('lib/foo.js', 'a\nb\nc\n');
    put('tests/foo.test.js', 'x\n');
    git('add', '.');
    git('commit', '-q', '-m', 'feat: foo');
    put('lib/old.js', '2\n');
    git('commit', '-q', '-am', 'fix: bar');
    git('rm', '-q', 'docs/x.md');
    git('commit', '-q', '-m', 'docs: drop x');
    git('checkout', '-q', 'main');
    git('merge', '--no-ff', '-q', '-m', 'merge: 地圖', '-m', 'Fankeel-Task: task-20261106T100000', 'fk/bbbbbbbb');
    registry.ensureLayout(root);
    const rec = suite.recordPath(root, BDATA);
    fs.mkdirSync(path.dirname(rec), { recursive: true });
    fs.writeFileSync(rec, JSON.stringify({ sha: null, at: 1, command: 'npm test', pass: 3, fail: 0, ok: true, ms: 5 }));
    return root;
}

test('blocks: the worktree merge with no trailer on its commit still gives Commit, 檔案 and a block', () => {
    const root = seed();
    const c = taskcard.cardInputs(root, root, A, registry.readSession(root, A));
    assert.deepEqual(c.commits.map((k) => k.subject), ['work']);
    assert.deepEqual(c.files, ['b.txt']);
    assert.deepEqual(c.blocks, [{ name: '（根目錄）', kind: '+', files: ['b.txt'], add: 2, del: 0, evidence: 'none', why: 'work' }]);
    assert.deepEqual(taskcard.cardOf(root, A).blocks, c.blocks);
});

test('blocks: no board, one block per top directory, with kind, lines, evidence and why', () => {
    const root = seedDirs();
    assert.deepEqual(taskcard.cardInputs(root, root, B, BDATA).blocks, [
        { name: 'docs/', kind: '-', files: ['docs/x.md'], add: 0, del: 1, evidence: 'none', why: 'docs: drop x' },
        { name: 'lib/', kind: '~', files: ['lib/foo.js', 'lib/old.js'], add: 4, del: 1, evidence: 'partial', why: 'feat: foo；fix: bar' },
        { name: 'tests/', kind: '+', files: ['tests/foo.test.js'], add: 1, del: 0, evidence: 'verified', why: 'feat: foo' },
    ]);
});

test('blocks: a board node naming a path prefix in its note takes those files; gate.board and other views do not', () => {
    const root = seedDirs();
    const dir = handoff.dirFor(root, BDATA);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'change.board'), [
        '{"chartroom":1,"title":"t","root":"main"}',
        '{"view":"main","title":"t","dir":"TB"}',
        '{"node":"core","in":"main","label":"卡片核心\\n改讀 merge 範圍","note":"lib/"}',
        '{"view":"side","title":"s"}',
        '{"node":"other","in":"side","label":"別的","note":"tests/"}',
    ].join('\n') + '\n');
    fs.writeFileSync(path.join(dir, 'gate.board'), '{"chartroom":1,"root":"g"}\n{"view":"g"}\n{"node":"d","in":"g","label":"文件","note":"docs/"}\n');
    const blocks = taskcard.blocksFor(root, root, B, BDATA);
    assert.deepEqual(blocks.map((b) => b.name), ['docs/', '卡片核心', 'tests/']);
    const core = blocks[1];
    assert.equal(core.why, '改讀 merge 範圍');
    assert.deepEqual(core.files, ['lib/foo.js', 'lib/old.js']);
    assert.equal(core.evidence, 'partial');
});

test('blocks: with no passing suite record every block is none', () => {
    const root = seedDirs();
    fs.writeFileSync(suite.recordPath(root, BDATA), JSON.stringify({ sha: null, at: 1, command: 'npm test', pass: 0, fail: 1, ok: false, ms: 5 }));
    assert.deepEqual(taskcard.blocksFor(root, root, B, BDATA).map((b) => b.evidence), ['none', 'none', 'none']);
});

test('blocks: a failed git read leaves no blocks and says 讀不到', () => {
    const c = taskcard.cardInputs(tmp('fankeel-taskcard-blocks-'), tmp('fankeel-taskcard-blocks-'), B, BDATA, () => null);
    assert.deepEqual(c.blocks, []);
    assert.equal(typeof c.commitsError, 'string');
});

test('blocks: a renamed file keeps its lines, not an unmatched old => new numstat key', () => {
    const root = tmp('fankeel-taskcard-rename-');
    const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 't@t');
    git('config', 'user.name', 't');
    fs.mkdirSync(path.join(root, 'lib'));
    fs.writeFileSync(path.join(root, 'lib', 'old.js'), '1\n2\n3\n4\n');
    git('add', '.');
    git('commit', '-q', '-m', 'base');
    git('checkout', '-q', '-b', 'fk/bbbbbbbb');
    git('mv', 'lib/old.js', 'lib/new.js');
    fs.appendFileSync(path.join(root, 'lib', 'new.js'), '5\n');
    git('add', '.');
    git('commit', '-q', '-m', 'refactor: rename');
    git('checkout', '-q', 'main');
    git('merge', '--no-ff', '-q', '-m', 'merge: 地圖', '-m', 'Fankeel-Task: task-20261106T100000', 'fk/bbbbbbbb');
    registry.ensureLayout(root);
    const c = taskcard.cardInputs(root, root, B, BDATA);
    assert.deepEqual(c.blocks.map((b) => [b.name, b.files, b.add, b.del]), [['lib/', ['lib/new.js'], 5, 0]]);
});
