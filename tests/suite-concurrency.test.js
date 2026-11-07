'use strict';
// test-19: suite.js --concurrency and .fankeel/suite.json's concurrency set
// node --test's worker count; every node --test run records its slowest files
// through lib/filetimes.js; a green run keeps its TAP as suite-green.tap.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const suite = require('../lib/suite.js');
const fileTimes = require('../lib/filetimes.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const DATA = { task: 't', stage: 'build', active: true, started: '2026-11-07T03:26:23.000Z' };
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();

// Two test files that each log start and end around a 300 ms wait, into one log.
function repo() {
    const dir = tmp('fankeel-suite-conc-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'log.txt\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test --test-force-exit' } }));
    for (const n of ['a', 'b']) {
        fs.writeFileSync(path.join(dir, n + '.test.js'), "const fs = require('node:fs');\nrequire('node:test')('" + n + "', async () => {\n"
            + "    fs.appendFileSync(__dirname + '/log.txt', 'start\\n');\n    await new Promise((r) => setTimeout(r, 300));\n"
            + "    fs.appendFileSync(__dirname + '/log.txt', 'end\\n');\n});\n");
    }
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'a']);
    return dir;
}
const log = (dir) => fs.readFileSync(path.join(dir, 'log.txt'), 'utf8').trim().split('\n');

test('concurrencyFor reads a whole number as workers and a share as that part of the machine', () => {
    assert.equal(suite.concurrencyFor(undefined), null);
    assert.deepEqual(suite.concurrencyFor('16', 64), { n: 16 });
    assert.deepEqual(suite.concurrencyFor('0.25', 64), { n: 16 });
    assert.deepEqual(suite.concurrencyFor(0.5, 63), { n: 31 });
    assert.deepEqual(suite.concurrencyFor(0.01, 8), { n: 1 });
    for (const bad of ['0', '1.5', 'abc', '-2']) assert.match(suite.concurrencyFor(bad, 64).error, /^concurrency takes a whole number of workers or a share between 0 and 1, not /);
});

test('concurrencyDeclared reads .fankeel/suite.json concurrency, and nothing where the file or the key is missing', () => {
    const dir = tmp('fankeel-suite-conc-decl-');
    assert.equal(suite.concurrencyDeclared(dir, 64), null);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    const at = path.join(dir, '.fankeel', 'suite.json');
    fs.writeFileSync(at, JSON.stringify({ daily: [] }));
    assert.equal(suite.concurrencyDeclared(dir, 64), null);
    fs.writeFileSync(at, JSON.stringify({ concurrency: 0.5 }));
    assert.deepEqual(suite.concurrencyDeclared(dir, 64), { n: 32 });
    fs.writeFileSync(at, JSON.stringify({ concurrency: 'many' }));
    assert.match(suite.concurrencyDeclared(dir, 64).error, /^\.fankeel\/suite\.json: concurrency takes /);
    fs.writeFileSync(at, '{');
    assert.deepEqual(suite.concurrencyDeclared(dir, 64), { error: '.fankeel/suite.json does not parse' });
});

test('filetimes sums each file\'s top-level test durations and leaves nested tests out', async () => {
    async function* events() {
        yield { type: 'test:pass', data: { nesting: 0, file: '/x/a.test.js', details: { duration_ms: 10 } } };
        yield { type: 'test:fail', data: { nesting: 0, file: '/x/a.test.js', details: { duration_ms: 5 } } };
        yield { type: 'test:pass', data: { nesting: 1, file: '/x/a.test.js', details: { duration_ms: 99 } } };
        yield { type: 'test:pass', data: { nesting: 0, file: '/x/b.test.js', details: { duration_ms: 7 } } };
        yield { type: 'test:diagnostic', data: { nesting: 0, message: 'x' } };
    }
    const out = [];
    for await (const chunk of fileTimes(events())) out.push(chunk);
    assert.deepEqual(JSON.parse(out.join('')), { '/x/a.test.js': 15, '/x/b.test.js': 7 });
});

test('runSuite with concurrency 1 runs the two files one after the other, under --test-force-exit, and records the workers and both files @slow', () => {
    const dir = repo();
    const r = suite.runSuite(dir, suite.testCommand(dir), {}, { concurrency: 1 });
    assert.equal(r.ok, true, r.stdout);
    assert.equal(r.pass, 2);
    assert.equal(r.concurrency, 1);
    assert.deepEqual(log(dir), ['start', 'end', 'start', 'end']);
    assert.deepEqual(r.slowest.map((s) => s.file).sort(), ['a.test.js', 'b.test.js']);
    for (const s of r.slowest) assert.ok(s.ms >= 250, JSON.stringify(s));
});

test('a green run keeps its TAP as suite-green.tap and suite.json its slowest files; suite.tap stays a red run\'s @slow', () => {
    const dir = repo();
    const file = suite.record(dir, DATA, suite.runSuite(dir, 'node --test'));
    assert.match(fs.readFileSync(suite.greenTapPath(file), 'utf8'), /^ok \d+ - a$/m);
    assert.equal(fs.existsSync(suite.tapPath(file)), false);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).slowest.length, 2);
});

test('suite.js --concurrency 1 says the workers on its line, and a value that is not one is refused @slow', () => {
    const dir = repo();
    registry.writeSession(dir, 'abcdef0142', DATA);
    const r = main(['--session', 'abcdef0142', '--root', dir, '--concurrency', '1']);
    assert.equal(r.ok, true, r.text);
    assert.match(r.text, /^suite: 2 pass, 0 fail @ [0-9a-f]{8} — workers: 1$/);
    const bad = main(['--session', 'abcdef0142', '--root', dir, '--concurrency', 'lots']);
    assert.equal(bad.ok, false);
    assert.equal(bad.text, 'suite: concurrency takes a whole number of workers or a share between 0 and 1, not lots');
});

test('runSuite lists the slowest file first even when the faster one ran first @slow', () => {
    const dir = repo();
    fs.writeFileSync(path.join(dir, 'a.test.js'), "require('node:test')('a', () => {});\n");
    const r = suite.runSuite(dir, suite.testCommand(dir), {}, { concurrency: 1 });
    assert.deepEqual(r.slowest.map((s) => s.file), ['b.test.js', 'a.test.js']);
    assert.ok(r.slowest[0].ms > r.slowest[1].ms, JSON.stringify(r.slowest));
});

test('suite.js reads concurrency from .fankeel/suite.json, refuses a bad value there, and --command ignores the file @slow', () => {
    const dir = repo();
    registry.writeSession(dir, 'abcdef0143', DATA);
    const args = ['--session', 'abcdef0143', '--root', dir];
    const at = path.join(dir, '.fankeel', 'suite.json');
    fs.writeFileSync(at, JSON.stringify({ concurrency: 1 }));
    const ok = main(args);
    assert.equal(ok.ok, true, ok.text);
    assert.match(ok.text, /^suite: 2 pass, 0 fail @ [0-9a-f]{8} — workers: 1$/);
    fs.writeFileSync(at, JSON.stringify({ concurrency: 'lots' }));
    const bad = main(args);
    assert.equal(bad.ok, false);
    assert.equal(bad.text, 'suite: .fankeel/suite.json: concurrency takes a whole number of workers or a share between 0 and 1, not lots');
    const cmd = main([...args, '--command', 'node --test']);
    assert.equal(cmd.ok, true, cmd.text);
    assert.doesNotMatch(cmd.text, /workers:/);
});
