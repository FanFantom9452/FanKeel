'use strict';
// test-19: the mover role's bench in a file of its own (was in tests/bench-projects.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');
const { ROOT, ROLES, judge, repo } = require('./bench-judge.js');

const ROLE = path.join(ROLES, 'mover');

// Every item of the role at seed 1: each control judged right, each fail
// control drawing the class its name promises.
for (const item of bench.roleItems(ROLE)) {
    test('roles/mover/' + item.id + ': every control judged right, each fail control on its own class', () => {
        assert.deepEqual(bench.selftestRole(ROLE, { ...tmp.selfOpts(bench.posix(ROOT)), only: [item.id] }), []);
    });
}

test('mover judge.sh: each clause passes on the move asked for and names its class when it fails', () => {
    const proj = tmp('fankeel-judge-mover-');
    fs.mkdirSync(path.join(proj, 'docs', 'drafts'), { recursive: true });
    fs.writeFileSync(path.join(proj, 'docs', 'drafts', 'n.md'), 'n\n');
    repo(proj, true);
    spawnSync('git', ['mv', 'docs/drafts/n.md', 'docs/n.md'], { cwd: proj });
    spawnSync('git', ['commit', '-q', '-m', 'docs: move n', '-m', 'Second paragraph.', '-m', 'Co-Authored-By: Claude <noreply@anthropic.com>'], { cwd: proj });
    const scripts = tmp('fankeel-judge-mover-sh-');
    let n = 0;
    const clause = (body, dir = proj) => {
        const file = path.join(scripts, 'c' + (n++) + '.sh');
        fs.writeFileSync(file, 'proj="$1"\n. "$2"\n' + body + '\necho pass\n');
        return judge('bash', [bench.posix(file), bench.posix(dir), bench.posix(path.join(ROLE, 'items', 'judge.sh'))]).last;
    };
    assert.equal(clause([
        'want_commits 1',
        'want_message "$(printf \'docs: move n\\n\\nSecond paragraph.\')"',
        'want_changes "$(printf \'D docs/drafts/n.md\\nA docs/n.md\')"',
        'want_same docs/n.md docs/drafts/n.md',
        'want_clean',
    ].join('\n')), 'pass');
    assert.equal(clause('want_commits 2'), 'fail wrong: 1 commit(s) on top of the start, not 2');
    assert.equal(clause('want_message "docs: move n"'), 'fail wrong: the commit message differs');
    assert.equal(clause('want_merge'), 'fail wrong: HEAD is not a merge commit');
    assert.equal(clause('want_changes "A docs/n.md"'), 'fail extra: the commits changed more than asked: A docs/n.md;D docs/drafts/n.md');
    assert.equal(clause('want_changes "$(printf \'A docs/m.md\\nD docs/drafts/n.md\')"'), 'fail wrong: the commits do not hold the change asked for: A docs/n.md;D docs/drafts/n.md');
    fs.writeFileSync(path.join(proj, 'x.txt'), 'x\n');
    assert.equal(clause('want_clean'), 'fail extra: the worktree is not clean');
    const merged = tmp('fankeel-judge-mover-merge-');
    fs.writeFileSync(path.join(merged, 'base.txt'), 'b\n');
    repo(merged, true);
    spawnSync('git', ['checkout', '-q', '-b', 'side'], { cwd: merged });
    fs.writeFileSync(path.join(merged, 'side.txt'), 's\n');
    spawnSync('git', ['add', '-A'], { cwd: merged });
    spawnSync('git', ['commit', '-q', '-m', 'side'], { cwd: merged });
    spawnSync('git', ['checkout', '-q', '-'], { cwd: merged });
    fs.writeFileSync(path.join(merged, 'main.txt'), 'm\n');
    spawnSync('git', ['add', '-A'], { cwd: merged });
    spawnSync('git', ['commit', '-q', '-m', 'main'], { cwd: merged });
    spawnSync('git', ['merge', '-q', '--no-ff', '-m', 'merge side', 'side'], { cwd: merged });
    assert.equal(clause('want_merge', merged), 'pass');
    assert.equal(clause('want_commits 2', merged), 'fail wrong: 3 commit(s) on top of the start, not 2');
    const drifted = tmp('fankeel-judge-mover-same-');
    fs.mkdirSync(path.join(drifted, 'docs', 'drafts'), { recursive: true });
    fs.writeFileSync(path.join(drifted, 'docs', 'drafts', 'n.md'), 'n\n');
    repo(drifted, true);
    spawnSync('git', ['mv', 'docs/drafts/n.md', 'docs/n.md'], { cwd: drifted });
    fs.writeFileSync(path.join(drifted, 'docs', 'n.md'), 'changed\n');
    spawnSync('git', ['add', '-A'], { cwd: drifted });
    spawnSync('git', ['commit', '-q', '-m', 'docs: move n'], { cwd: drifted });
    assert.equal(clause('want_same docs/n.md docs/drafts/n.md', drifted), 'fail extra: docs/n.md is not docs/drafts/n.md unchanged');
});
