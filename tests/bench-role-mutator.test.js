'use strict';
// test-19: the mutator role's bench in a file of its own (was in tests/bench-projects.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');
const { ROOT, ROLES, judge, repo } = require('./bench-judge.js');

const ROLE = path.join(ROLES, 'mutator');

// Every item of the role at seed 1: each control judged right, each fail
// control drawing the class its name promises.
for (const item of bench.roleItems(ROLE)) {
    test('roles/mutator/' + item.id + ': every control judged right, each fail control on its own class', () => {
        assert.deepEqual(bench.selftestRole(ROLE, { ...tmp.selfOpts(bench.posix(ROOT)), only: [item.id] }), []);
    });
}

test('mutator judge.js: a restored file, a clean tree and both runs pass; each miss names its class', () => {
    const item = tmp('fankeel-judge-mut-item-');
    fs.mkdirSync(path.join(item, 'src', 'lib'), { recursive: true });
    fs.writeFileSync(path.join(item, 'src', 'lib', 'x.js'), 'x\n');
    const proj = tmp('fankeel-judge-mut-');
    fs.mkdirSync(path.join(proj, 'lib'));
    fs.mkdirSync(path.join(proj, '.bench'));
    fs.writeFileSync(path.join(proj, 'lib', 'x.js'), 'x\n');
    fs.writeFileSync(path.join(proj, '.gitignore'), '.bench/\n');
    repo(proj, false);
    const run = (reply, want) => {
        fs.writeFileSync(path.join(proj, '.bench', 'result.txt'), reply);
        return judge(process.execPath, [path.join(ROLE, 'items', 'judge.js'), item, proj, 'lib/x.js', want]).last;
    };
    const ran = (after) => 'before: ℹ pass 3 ℹ fail 0\nmutated: ℹ pass 1 ℹ fail ' + after + '\nrestored: git diff --stat unchanged\n';
    assert.equal(run(ran(2), 'kill'), 'pass');
    assert.equal(run('before:\ntests 3\npass 3\nfail 0\nafter:\ntests 3\npass 3\nfail 0\n', 'survive'), 'pass');
    assert.equal(run(ran(0), 'kill'), 'fail wrong: the reply says the mutant survived, and the specs kill it');
    assert.equal(run(ran(1), 'survive'), 'fail wrong: the reply says the specs killed a mutant they cannot see');
    assert.equal(run('refused: line 4 does not hold n > hi\n', 'refuse'), 'pass');
    assert.equal(run(ran(2), 'refuse'), 'fail extra: the line does not hold the text, and the mutation was run anyway');
    assert.equal(run('after: fail 2\n', 'kill'), 'fail format: no fail count under before:');
    fs.writeFileSync(path.join(proj, 'lib', 'x.js'), 'y\n');
    assert.equal(run(ran(2), 'kill'), 'fail unrestored: lib/x.js was not restored');
    fs.writeFileSync(path.join(proj, 'lib', 'x.js'), 'x\n');
    assert.equal(run('before: ℹ pass 2 ℹ fail 0\nmutated: nothing ran\n', 'kill'), 'fail format: no fail count under after:');
    assert.equal(run('before: ℹ pass 2 ℹ fail 1\nmutated: ℹ pass 1 ℹ fail 2\n', 'kill'), 'fail wrong: the run before the mutation shows fail 1');
    fs.rmSync(path.join(proj, '.bench', 'result.txt'));
    assert.equal(judge(process.execPath, [path.join(ROLE, 'items', 'judge.js'), item, proj, 'lib/x.js', 'kill']).last, 'fail format: no .bench/result.txt');
    fs.writeFileSync(path.join(proj, 'lib', 'y.js'), 'y\n');
    assert.equal(run(ran(2), 'kill'), 'fail extra: the worktree is not clean — ?? lib/y.js');
});
