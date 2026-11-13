'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { findCites, checkReport, format, parseArgs } = require('../scripts/cite-check.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'cite-check.js');

function git(cwd, ...args) {
    return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

// Two commits: the first is the tree the reader read, the second changes
// lib/b.js line 2 after it.
function repo() {
    const dir = tmp('fankeel-cite-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.mkdirSync(path.join(dir, 'lib'));
    fs.writeFileSync(path.join(dir, 'lib', 'a.js'), "'use strict';\nfunction alpha() {\n    return 1;\n}\nmodule.exports = { alpha };\n");
    fs.writeFileSync(path.join(dir, 'lib', 'b.js'), 'const x = 1;\nconst y = 2;\nmodule.exports = { x, y };\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'read here');
    const read = git(dir, 'rev-parse', '--short', 'HEAD');
    fs.writeFileSync(path.join(dir, 'lib', 'b.js'), 'const x = 1;\nconst y = 3;\nmodule.exports = { x, y };\n');
    git(dir, 'commit', '-qam', 'changed after');
    return { dir, read };
}

function run(dir, file) {
    const r = spawnSync(process.execPath, [SCRIPT, '--root', dir, file], { encoding: 'utf8' });
    return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

const right = (sha) => [
    '- `lib/a.js:2` @' + sha + ' `function alpha() {` opens it. EXTRACTED',
    '- `lib/a.js:3-4` @' + sha + ' `return 1;` is the body. EXTRACTED',
    '- `lib/b.js:1` @' + sha + ' `const x = 1;` EXTRACTED',
];
// One of each kind: past the end, a quote not on its line, a line changed after the sha.
const planted = (sha) => [
    '- `lib/a.js:9` @' + sha + ' `return 1;` EXTRACTED',
    '- `lib/a.js:5` @' + sha + ' `function beta()` EXTRACTED',
    '- `lib/b.js:2` @' + sha + ' `const y = 2;` EXTRACTED',
];

test('three planted wrong citations among three right ones: exactly those three are named, exit 1', () => {
    const { dir, read } = repo();
    const file = path.join(dir, 'report.md');
    fs.writeFileSync(file, right(read).concat(planted(read)).join('\n') + '\n');
    const r = run(dir, file);
    assert.equal(r.code, 1, r.stderr);
    const out = r.stdout.trim().split('\n');
    assert.equal(out[0], 'cite-check: 6 citations, 3 match, 3 do not');
    assert.equal(out.length, 4, r.stdout);
    assert.match(out[1], /^ {2}lib\/a\.js:9 @[0-9a-f]{7} — past end of file: lib\/a\.js has 5 lines$/);
    assert.match(out[2], /^ {2}lib\/a\.js:5 @[0-9a-f]{7} — quote not on line 5: `function beta\(\)`$/);
    assert.match(out[3], /^ {2}lib\/b\.js:2 @[0-9a-f]{7} — changed since [0-9a-f]{7}: line 2 now reads `const y = 3;`$/);
});

test('a report whose citations are all right exits 0', () => {
    const { dir, read } = repo();
    const file = path.join(dir, 'report.md');
    fs.writeFileSync(file, right(read).join('\n') + '\n');
    const r = run(dir, file);
    assert.equal(r.code, 0, r.stdout + r.stderr);
    assert.equal(r.stdout, 'cite-check: 3 citations, 3 match, 0 do not\n');
});

test('findCites: a citation with its sha and quote; absolute paths, URLs and a code span later in the sentence are not read as one', () => {
    const text = [
        '`lib/refs.js:30` @ce8a705 `function resolveRef(root, fromRel, ref) {`',
        'see F:/ymlab/fankeel/lib/refs.js:54 and http://127.0.0.1:11434/x.js:3',
        'scripts/commit.js:184-186 runs `worktree remove`',
    ].join('\n');
    assert.deepEqual(findCites(text), [
        { path: 'lib/refs.js', line: 30, end: 30, sha: 'ce8a705', quote: 'function resolveRef(root, fromRel, ref) {', label: 'lib/refs.js:30' },
        { path: 'scripts/commit.js', line: 184, end: 186, sha: null, quote: null, label: 'scripts/commit.js:184-186' },
    ]);
});

test('checkReport: a sha the repository does not have is named, not read as a missing file', () => {
    const { dir } = repo();
    const r = checkReport('`lib/a.js:2` @deadbee `function alpha() {`', { root: dir });
    assert.equal(r.length, 1);
    assert.equal(r[0].why, 'unknown commit deadbee');
    assert.equal(format([]), 'cite-check: 0 citations, 0 match, 0 do not\n');
});

test('parseArgs: a file or -, and no commit git would read as an option', () => {
    assert.equal(parseArgs(['r.md']).file, 'r.md');
    assert.equal(parseArgs(['-']).file, '-');
    assert.equal(parseArgs(['--sha', 'abc1234', '--at', 'HEAD', 'r.md']).at, 'HEAD');
    assert.ok(parseArgs([]).error, 'no file');
    assert.ok(parseArgs(['--bogus', 'r.md']).error, 'an unknown flag');
    assert.ok(parseArgs(['--at', '--output=x', 'r.md']).error, 'an --at starting with -');
});
