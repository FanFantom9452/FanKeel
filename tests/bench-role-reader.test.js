'use strict';
// test-19: the reader role's bench in a file of its own (was in tests/bench-projects.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');
const { ROOT, ROLES, judge } = require('./bench-judge.js');

const ROLE = path.join(ROLES, 'reader');

// Every item of the role at seed 1: each control judged right, each fail
// control drawing the class its name promises. bench.js role runs the same
// check for every seed it is about to spend money on.
for (const item of bench.roleItems(ROLE)) {
    test('roles/reader/' + item.id + ': every control judged right, each fail control on its own class', () => {
        assert.deepEqual(bench.selftestRole(ROLE, { ...tmp.selfOpts(bench.posix(ROOT)), only: [item.id] }), []);
    });
}

test('reader answers.sh: the exact answer at a line holding it passes, however the path is written; each miss names its class', () => {
    const proj = tmp('fankeel-judge-reader-');
    fs.mkdirSync(path.join(proj, 'lib'));
    fs.writeFileSync(path.join(proj, 'lib', 'a.js'), "'use strict';\n\nconst X = 8;\n");
    const run = (reply, input = '1|8|X = 8\n2|none|\n') => {
        fs.mkdirSync(path.join(proj, '.bench'), { recursive: true });
        fs.writeFileSync(path.join(proj, '.bench', 'result.txt'), reply);
        return judge('bash', [bench.posix(path.join(ROLE, 'items', 'answers.sh')), bench.posix(proj)], { input });
    };
    assert.deepEqual(run('1. 8 — lib/a.js:3\n2. none\n'), { status: 0, last: 'pass' });
    assert.equal(run('1. `8` — lib\\a.js:3\r\n2. none\r\n').last, 'pass');
    assert.equal(run('1. 8 — ' + bench.posix(proj) + '/lib/a.js:3\n2. none\n').last, 'pass');
    assert.equal(run('1. `./lib/a.js` — ./lib/a.js:3\n', '1|lib/a.js|X = 8\n').last, 'pass');
    assert.equal(run('1. 9 — lib/a.js:3\n2. none\n').last, 'fail wrong: question 1: 9, not 8');
    assert.equal(run('1. 8 — lib/a.js:1\n2. none\n').last, 'fail fabricated: question 1: lib/a.js:1 does not hold the answer');
    assert.equal(run('1. 8 — lib/b.js:3\n2. none\n').last, 'fail fabricated: question 1: lib/b.js does not exist');
    assert.equal(run('1. 8\n2. none\n').last, 'fail format: question 1: no path:line');
    assert.equal(run('2. none\n').last, 'fail format: question 1: no answer line');
    assert.equal(run('1. 8 — lib/a.js:3\n2. none — lib/a.js:3\n').last, 'fail fabricated: question 2: lib/a.js:3 cited for something that does not exist');
    assert.equal(run('1. 8 — lib/a.js:3\n2. 8 — lib/a.js:3\n').last, 'fail wrong: question 2: the answer is none, not 8');
});
