'use strict';
// test-22: a deterministic sample of test files, one mutation each, and the
// report of how many of those mutations a test noticed.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ms = require('../scripts/mutation-sample.js');
const tmp = require('./tmp.js');

function tree() {
    const base = path.resolve(tmp('fankeel-mutsample-'));
    fs.mkdirSync(path.join(base, 'lib'));
    fs.mkdirSync(path.join(base, 'tests'));
    fs.mkdirSync(path.join(base, 'skills'));
    fs.writeFileSync(path.join(base, 'skills', 'S.md'), '# S\n\nthe rule is x\n');
    for (let i = 0; i < 12; i++) {
        fs.writeFileSync(path.join(base, 'lib', 'm' + i + '.js'), "'use strict';\nfunction f(a) {\n    return a === 1;\n}\nmodule.exports = { f };\n");
        fs.writeFileSync(path.join(base, 'tests', 'm' + i + '.test.js'), "const m = require('../lib/m" + i + ".js');\n");
    }
    fs.writeFileSync(path.join(base, 'tests', 'pin.test.js'), "const t = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'skills', 'S.md'), 'utf8');\n");
    fs.writeFileSync(path.join(base, 'tests', 'nothing.test.js'), "// requires nothing of ours\n");
    return base;
}

test('pick is deterministic for a seed, distinct, and skips a test with no target', () => {
    const base = tree();
    const a = ms.pick(path.join(base, 'tests'), 8, 7);
    assert.deepEqual(a, ms.pick(path.join(base, 'tests'), 8, 7));
    assert.equal(new Set(a.map((p) => p.test)).size, 8);
    assert.ok(!a.some((p) => p.test.endsWith('nothing.test.js')));
    assert.notDeepEqual(a.map((p) => p.test), ms.pick(path.join(base, 'tests'), 8, 8).map((p) => p.test));
});

test('a code pick flips the first === and a text pin deletes the first body line of the md', () => {
    const base = tree();
    const all = ms.pick(path.join(base, 'tests'), 13, 1);
    const code = all.find((p) => p.kind === 'code');
    assert.equal(code.from.trim(), 'return a === 1;');
    assert.equal(code.to.trim(), 'return a !== 1;');
    assert.equal(code.line, 3);
    assert.equal(code.command, 'node --test ' + code.test);
    const pin = all.find((p) => p.test.endsWith('pin.test.js'));
    assert.equal(pin.kind, 'text-pin');
    assert.equal(pin.from, 'the rule is x');
    assert.equal(pin.to, '');
    assert.equal(pin.line, 3);
});

test('asking for more than there are returns all of them', () => {
    const base = tree();
    assert.equal(ms.pick(path.join(base, 'tests'), 99, 1).length, 13);
});

test('summarise counts killed and survived; format names the rate and lists every survivor', () => {
    const results = [
        { test: 'tests/a.test.js', target: 'lib/a.js', line: 3, killed: true, kind: 'code' },
        { test: 'tests/b.test.js', target: 'lib/b.js', line: 9, killed: false, kind: 'code' },
        { test: 'tests/c.test.js', target: 'skills/C.md', line: 4, killed: false, kind: 'text-pin' },
        { test: 'tests/d.test.js', target: 'lib/d.js', line: 2, killed: true, kind: 'code' },
    ];
    assert.deepEqual(ms.summarise(results), { total: 4, killed: 2, survived: 2, rate: 0.5 });
    const text = ms.format([], results);
    assert.match(text, /kill rate: 2 of 4 \(50%\)/);
    assert.match(text, /survived: tests\/b\.test\.js — lib\/b\.js:9 \(code\)/);
    assert.match(text, /survived: tests\/c\.test\.js — skills\/C\.md:4 \(text-pin\)/);
    assert.doesNotMatch(text, /survived: tests\/a\.test\.js/);
    assert.match(text, /No test was deleted/);
});

test('a text pin skips a leading frontmatter block and deletes the first body line', () => {
    const base = tree();
    fs.writeFileSync(path.join(base, 'skills', 'F.md'), '---\nname: f\ndescription: d\n---\n\n# F\n\nthe body rule\n');
    fs.writeFileSync(path.join(base, 'tests', 'fm.test.js'), "const t = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'skills', 'F.md'), 'utf8');\n");
    const pin = ms.pick(path.join(base, 'tests'), 14, 1).find((p) => p.test.endsWith('fm.test.js'));
    assert.equal(pin.from, 'the body rule');
    assert.equal(pin.line, 8);
});

const cli = (...args) => require('node:child_process').spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'mutation-sample.js'), ...args], { encoding: 'utf8' });

test('report reads picks from an optional second file and omits the picks line without one', () => {
    const dir = path.resolve(tmp('fankeel-mutreport-'));
    const results = [{ test: 'tests/a.test.js', target: 'lib/a.js', line: 3, killed: true, kind: 'code' }];
    fs.writeFileSync(path.join(dir, 'r.json'), JSON.stringify(results));
    fs.writeFileSync(path.join(dir, 'p.json'), JSON.stringify([{}, {}, {}]));
    assert.match(cli('report', path.join(dir, 'r.json'), path.join(dir, 'p.json')).stdout, /Picks listed: 3\./);
    const bare = cli('report', path.join(dir, 'r.json')).stdout;
    assert.doesNotMatch(bare, /Picks listed/);
    assert.match(bare, /No test was deleted/);
});

test('pick exits 2 with a message when --n is not a positive integer', () => {
    for (const bad of ['abc', '0', '-3', '2.5']) {
        const r = cli('pick', '--n=' + bad);
        assert.equal(r.status, 2, bad);
        assert.match(r.stderr, /--n/);
        assert.equal(r.stdout, '');
    }
});

test('pick skips excluded test files, and with distinct never mutates one line twice', () => {
    const base = tree();
    fs.writeFileSync(path.join(base, 'tests', 'dup1.test.js'), "const m = require('../lib/m0.js');\n");
    fs.writeFileSync(path.join(base, 'tests', 'dup2.test.js'), "const m = require('../lib/m1.js');\n");
    const dir = path.join(base, 'tests');
    const exclude = [{ test: 'tests/m0.test.js', target: 'lib/m0.js', line: 3 }];
    const plain = ms.pick(dir, 99, 1, { exclude });
    assert.equal(plain.length, 14);
    assert.ok(!plain.some((p) => p.test === 'tests/m0.test.js'));
    const distinct = ms.pick(dir, 99, 1, { exclude, distinct: true });
    assert.equal(distinct.length, 12);
    const lines = distinct.map((p) => p.target + ':' + p.line);
    assert.equal(new Set(lines).size, lines.length);
    assert.ok(!lines.includes('lib/m0.js:3'));
});

test('loadResults reads a json array and the rows of a markdown report', () => {
    const dir = path.resolve(tmp('fankeel-mutload-'));
    fs.writeFileSync(path.join(dir, 'r.json'), JSON.stringify([{ test: 'tests/a.test.js', target: 'lib/a.js', line: 3, kind: 'code', killed: true }]));
    fs.writeFileSync(path.join(dir, 'r.md'), '# Report\n\n| test | mutated | kind | result |\n|---|---|---|---|\n| tests/b.test.js | lib/b.js:9 | code | survived |\n| tests/c.test.js | skills/C.md:4 | text-pin | killed |\n');
    assert.deepEqual(ms.loadResults(path.join(dir, 'r.json')).map((r) => r.test), ['tests/a.test.js']);
    assert.deepEqual(ms.loadResults(path.join(dir, 'r.md')), [
        { test: 'tests/b.test.js', target: 'lib/b.js', line: 9, kind: 'code', killed: false },
        { test: 'tests/c.test.js', target: 'skills/C.md', line: 4, kind: 'text-pin', killed: true },
    ]);
});

test('combine merges two batches and refuses two that share a test file', () => {
    const dir = path.resolve(tmp('fankeel-mutcombine-'));
    const a = [{ test: 'tests/a.test.js', target: 'lib/a.js', line: 3, kind: 'code', killed: true }];
    const b = [{ test: 'tests/b.test.js', target: 'lib/b.js', line: 4, kind: 'code', killed: false }];
    fs.writeFileSync(path.join(dir, 'a.json'), JSON.stringify(a));
    fs.writeFileSync(path.join(dir, 'b.json'), JSON.stringify(b));
    fs.writeFileSync(path.join(dir, 'a2.json'), JSON.stringify(a));
    const ok = cli('combine', path.join(dir, 'a.json'), path.join(dir, 'b.json'));
    assert.equal(ok.status, 0);
    assert.deepEqual(JSON.parse(ok.stdout), [...a, ...b]);
    const bad = cli('combine', path.join(dir, 'a.json'), path.join(dir, 'a2.json'));
    assert.equal(bad.status, 2);
    assert.match(bad.stderr, /tests\/a\.test\.js/);
    assert.equal(bad.stdout, '');
});
