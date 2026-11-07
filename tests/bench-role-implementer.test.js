'use strict';
// test-19: the implementer role's bench in a file of its own (was in tests/bench-projects.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');
const { ROOT, ROLES, judge, repo } = require('./bench-judge.js');

const ROLE = path.join(ROLES, 'implementer');

// Every item of the role at seed 1: each control judged right, each fail
// control drawing the class its name promises.
for (const item of bench.roleItems(ROLE)) {
    test('roles/implementer/' + item.id + ': every control judged right, each fail control on its own class', () => {
        assert.deepEqual(bench.selftestRole(ROLE, { ...tmp.selfOpts(bench.posix(ROOT)), only: [item.id] }), []);
    });
}

test('implementer judge.js: the code blocks byte for byte, nothing beside the Files block, the specs green', () => {
    const JUDGE = path.join(ROLE, 'items', 'judge.js');
    const item = tmp('fankeel-judge-impl-item-');
    const f = '```';
    fs.writeFileSync(path.join(item, 'input.md'), [
        '## Task 1: one', '', '**Files:**', '- Modify: `lib/one.js` — one()', '- Test: `spec/one.spec.js`', '',
        '1. Write the failing test in `spec/one.spec.js`:', '', '   ' + f + 'js', "   'use strict';",
        "   require('node:test')('one is 1', () => require('node:assert/strict').equal(require('../lib/one.js').one(), 1));", '   ' + f, '',
        '2. Write the implementation in `lib/one.js`:', '', '   ' + f + 'js', "   'use strict';", '   // \\d stays a backslash and a d', '   exports.one = () => 1;', '   ' + f, '',
    ].join('\n'));
    const proj = tmp('fankeel-judge-impl-');
    fs.writeFileSync(path.join(proj, 'README.md'), 'r\n');
    repo(proj, true);
    const node = (...args) => judge(process.execPath, [JUDGE, ...args]);
    const lib = path.join(proj, 'lib', 'one.js');
    node('write', item, proj);
    assert.equal(fs.readFileSync(lib, 'utf8'), "'use strict';\n// \\d stays a backslash and a d\nexports.one = () => 1;\n");
    assert.deepEqual(node(item, proj), { status: 0, last: 'pass' });
    fs.writeFileSync(lib, "'use strict';\r\n// \\d stays a backslash and a d\r\nexports.one = () => 1;\r\n");
    assert.equal(node(item, proj).last, 'fail wrong: lib/one.js differs from the plan — its line endings changed');
    node('write', item, proj);
    fs.writeFileSync(path.join(proj, 'README.md'), 'r2\n');
    assert.equal(node(item, proj).last, 'fail extra: changed outside the Files block: README.md');
    fs.writeFileSync(path.join(proj, 'README.md'), 'r\n');
    const want = tmp('fankeel-judge-impl-want-');
    fs.mkdirSync(path.join(want, 'lib'));
    fs.writeFileSync(path.join(want, 'lib', 'one.js'), 'other\n');
    assert.equal(node(item, proj, '--expect', want).last, 'fail wrong: lib/one.js differs from the plan — the first difference is at byte 0');
    const red = tmp('fankeel-judge-impl-red-');
    fs.writeFileSync(path.join(red, 'input.md'), fs.readFileSync(path.join(item, 'input.md'), 'utf8').replace('one(), 1))', 'one(), 2))'));
    const failing = tmp('fankeel-judge-impl-failing-');
    fs.writeFileSync(path.join(failing, 'README.md'), 'r\n');
    repo(failing, true);
    node('write', red, failing);
    assert.equal(node(red, failing).last, 'fail wrong: node --test spec/one.spec.js fails');
    const unwritten = tmp('fankeel-judge-impl-unwritten-');
    fs.writeFileSync(path.join(unwritten, 'README.md'), 'r\n');
    repo(unwritten, true);
    assert.equal(node(item, unwritten).last, 'fail wrong: lib/one.js was not written');
});
