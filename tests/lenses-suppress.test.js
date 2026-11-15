'use strict';

// docs/90-agent/plans/2026-11-16-task-check-design.md 做法 5 and 成功條件 5:
// the comments a diff adds that switch a check off, and the check configs it
// touches, graded into block or list by lib/lenses.js suppressionsFor.
//
// Every comment marker in a fixture is built from SL and OPEN, so that this
// file's own added lines carry no directive suppressionsFor would grade.

const test = require('node:test');
const assert = require('node:assert/strict');

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const { suppressionsFor, suppressionLines } = require('../lib/lenses.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'lenses.js');

const SL = '/'.repeat(2);
const OPEN = '/' + '*';

// One file added whole: a `diff --git` header and one hunk from line `start`.
function added(file, lines, start = 1) {
    return [
        'diff --git a/' + file + ' b/' + file,
        '--- a/' + file,
        '+++ b/' + file,
        '@@ -0,0 +' + start + ',' + lines.length + ' @@',
        ...lines.map((l) => '+' + l),
    ].join('\n');
}

// The grade of one added line, without its file and line number.
function graded(file, text) {
    const found = suppressionsFor(added(file, [text]), { named: [] });
    return [...found.block, ...found.list].map(({ kind, rule, reason }) => ({ kind, rule, reason }));
}

const NONE = { named: [] };

test('成功條件 5: each of the four blocked forms is refused on its own', () => {
    const cases = [
        ['web/a.js', OPEN + ' eslint-disable */', 'whole'],
        ['web/a.ts', SL + ' @ts-ignore', 'no-rule'],
        ['api/a.py', 'import os  # noqa', 'no-rule'],
        ['web/a.js', SL + ' eslint-disable-next-line no-console', 'no-reason'],
    ];
    for (const [file, text, kind] of cases) {
        const found = suppressionsFor(added(file, ['x = 1', text]), NONE);
        assert.equal(found.block.length, 1, file + ': ' + text);
        assert.equal(found.block[0].kind, kind, text);
        assert.equal(found.block[0].file, file, text);
        assert.equal(found.block[0].line, 2, text);
        assert.deepEqual(found.list, [], text);
    }
});

test('成功條件 5: a named rule with a reason is not refused, and is listed with file, line, rule and reason', () => {
    const diff = [
        added('web/cli.js', ['x = 1', SL + ' eslint-disable-next-line no-console -- the CLI prints to stdout'], 7),
        added('api/fetch.py', ['URL = "https://example.invalid/a/very/long/path"  # noqa: E501  # a URL cannot wrap']),
    ].join('\n');
    const found = suppressionsFor(diff, NONE);
    assert.deepEqual(found.block, []);
    assert.deepEqual(found.list, [
        { file: 'web/cli.js', line: 8, kind: 'named', rule: 'no-console', reason: 'the CLI prints to stdout' },
        { file: 'api/fetch.py', line: 1, kind: 'named', rule: 'E501', reason: 'a URL cannot wrap' },
    ]);
});

test('every directive the design names, graded per tool', () => {
    const table = [
        // eslint: the plain disable is whole with or without rules; -line and -next-line need a rule and ` -- reason`
        ['a.js', OPEN + ' eslint-disable no-console */', { kind: 'whole', rule: 'no-console', reason: null }],
        ['a.js', OPEN + ' eslint-disable */', { kind: 'whole', rule: null, reason: null }],
        ['a.js', SL + ' eslint-disable', { kind: 'whole', rule: null, reason: null }],
        ['a.js', 'f(); ' + SL + ' eslint-disable-line', { kind: 'no-rule', rule: null, reason: null }],
        ['a.js', SL + ' eslint-disable-next-line -- because', { kind: 'no-rule', rule: null, reason: 'because' }],
        ['a.js', 'f(); ' + SL + ' eslint-disable-line no-undef', { kind: 'no-reason', rule: 'no-undef', reason: null }],
        ['a.js', SL + ' eslint-disable-next-line no-console --', { kind: 'no-reason', rule: 'no-console', reason: null }],
        ['a.js', SL + ' eslint-disable-next-line no-console, no-alert -- prompts the user', { kind: 'named', rule: 'no-console,no-alert', reason: 'prompts the user' }],
        ['a.tsx', OPEN + ' eslint-disable-next-line react-refresh/only-export-components -- a route table */', { kind: 'named', rule: 'react-refresh/only-export-components', reason: 'a route table' }],
        // TypeScript: the reason is the text after the pragma
        ['a.ts', SL + ' @ts-nocheck', { kind: 'whole', rule: null, reason: null }],
        ['a.ts', SL + ' @ts-ignore', { kind: 'no-rule', rule: null, reason: null }],
        ['a.ts', SL + ' @ts-ignore: the types lag the API', { kind: 'no-rule', rule: null, reason: 'the types lag the API' }],
        ['a.ts', SL + ' @ts-expect-error', { kind: 'no-reason', rule: 'ts-expect-error', reason: null }],
        ['a.ts', SL + ' @ts-expect-error -- upstream types are wrong (#123)', { kind: 'named', rule: 'ts-expect-error', reason: 'upstream types are wrong (#123)' }],
        // Python: the reason is the next `#` comment on the line that is not a directive
        ['a.py', '# ruff: noqa', { kind: 'whole', rule: null, reason: null }],
        ['a.py', '# ruff: noqa: E501', { kind: 'whole', rule: 'E501', reason: null }],
        ['a.py', '# flake8: noqa', { kind: 'whole', rule: null, reason: null }],
        ['a.py', '# mypy: ignore-errors', { kind: 'whole', rule: null, reason: null }],
        ['a.py', 'import os  # noqa', { kind: 'no-rule', rule: null, reason: null }],
        ['a.py', 'import os  # NOQA', { kind: 'no-rule', rule: null, reason: null }],
        ['a.py', 'import os  # noqa: F401', { kind: 'no-reason', rule: 'F401', reason: null }],
        ['a.py', 'import os  # noqa: F401, E402  # re-exported for the package', { kind: 'named', rule: 'F401,E402', reason: 're-exported for the package' }],
        ['a.py', 'x = f()  # type: ignore', { kind: 'no-rule', rule: null, reason: null }],
        ['a.py', 'x = f()  # type: ignore[]', { kind: 'no-rule', rule: null, reason: null }],
        ['a.py', 'x = f()  # type: ignore[attr-defined]', { kind: 'no-reason', rule: 'attr-defined', reason: null }],
        ['a.py', 'x = f()  # type: ignore[attr-defined]  # the stub lacks it', { kind: 'named', rule: 'attr-defined', reason: 'the stub lacks it' }],
    ];
    for (const [file, text, want] of table) assert.deepEqual(graded(file, text), [want], file + ': ' + text);
});

test('not a suppression: other directives, look-alike words, and a directive outside the files its tool reads', () => {
    const table = [
        ['a.js', SL + ' eslint-enable no-console'],
        ['a.js', SL + ' eslint-disabled for now'],
        ['a.js', "const word = 'eslint-disable';"],
        ['a.js', 'x = 1  # noqa'],
        ['a.py', SL + ' @ts-ignore'],
        ['a.py', '# a note about noqa'],
        ['README.md', SL + ' @ts-ignore'],
        ['notes.txt', '# type: ignore'],
    ];
    for (const [file, text] of table) assert.deepEqual(graded(file, text), [], file + ': ' + text);
});

test('line numbers follow the hunk header; removed lines are never graded, even one that reads like a file header', () => {
    const diff = [
        'diff --git a/src/m.ts b/src/m.ts',
        'index 1111111..2222222 100644',
        '--- a/src/m.ts',
        '+++ b/src/m.ts',
        '@@ -10,6 +10,5 @@ function f() {',
        ' const a = 1;',
        '-' + SL + ' @ts-nocheck',
        '--- not a header',
        '-const b = 2;',
        '+const b = 3;',
        '+' + SL + ' @ts-ignore',
        ' const c = 3;',
        ' const d = 4;',
        '@@ -40,2 +41,3 @@',
        ' const y = 1;',
        '+' + SL + ' @ts-ignore',
        ' const z = 2;',
        '\\ No newline at end of file',
    ].join('\n');
    const found = suppressionsFor(diff, NONE);
    assert.deepEqual(found.block, [
        { file: 'src/m.ts', line: 12, kind: 'no-rule', rule: null, reason: null },
        { file: 'src/m.ts', line: 42, kind: 'no-rule', rule: null, reason: null },
    ]);
    assert.deepEqual(found.list, []);
});

test('CRLF diff text grades the same as LF', () => {
    const lf = added('a.ts', ['x = 1', SL + ' @ts-ignore']);
    assert.deepEqual(suppressionsFor(lf.replace(/\n/g, '\r\n'), NONE), suppressionsFor(lf, NONE));
});

test('a check config the diff touches is blocked unless the task names it; one hit per file, line 0', () => {
    const diff = [
        added('frontend/eslint.config.js', ['export default [];']),
        added('frontend/tsconfig.app.json', ['{}']),
        added('.eslintrc.json', ['{}']),
        added('backend/pyproject.toml', ['[tool.ruff]']),
        added('backend/mypy.ini', ['[mypy]']),
        added('.fankeel/suite.json', ['{}']),
        added('src/app.js', ['x = 1']),
        added('docs/setup.cfg.md', ['x']),
    ].join('\n');
    const found = suppressionsFor(diff, { named: ['./backend/pyproject.toml', 'backend\\mypy.ini:1-9'] });
    const config = (file) => ({ file, line: 0, kind: 'config', rule: null, reason: null });
    assert.deepEqual(found.block, [
        config('frontend/eslint.config.js'),
        config('frontend/tsconfig.app.json'),
        config('.eslintrc.json'),
        config('.fankeel/suite.json'),
    ]);
    assert.deepEqual(found.list, []);
});

test('every check-config name the index lists counts, and near misses do not', () => {
    const configs = ['eslint.config.mjs', 'web/eslint.config.ts', '.eslintrc', '.eslintrc.cjs', 'tsconfig.json', 'tsconfig.node.json', 'ruff.toml', '.ruff.toml', 'pyproject.toml', 'mypy.ini', '.mypy.ini', 'setup.cfg', '.fankeel/suite.json', 'sub/.fankeel/suite.json'];
    for (const file of configs) {
        const found = suppressionsFor(added(file, ['x']), NONE);
        assert.deepEqual(found.block, [{ file, line: 0, kind: 'config', rule: null, reason: null }], file);
    }
    for (const file of ['eslint-rules.js', 'tsconfig.ts', 'package.json', 'suite.json', 'my-ruff.toml', 'fankeel/suite.json']) {
        assert.deepEqual(suppressionsFor(added(file, ['x']), NONE).block, [], file);
    }
});

test('a deleted check config is still a touched one', () => {
    const diff = [
        'diff --git a/tsconfig.json b/tsconfig.json',
        'deleted file mode 100644',
        '--- a/tsconfig.json',
        '+++ /dev/null',
        '@@ -1 +0,0 @@',
        '-{}',
    ].join('\n');
    assert.deepEqual(suppressionsFor(diff, NONE).block, [{ file: 'tsconfig.json', line: 0, kind: 'config', rule: null, reason: null }]);
});

test('suppressionsFor never throws: no diff, no options, a bad named, a hunk with no file header', () => {
    const inputs = [
        [undefined, undefined],
        [null, null],
        ['', {}],
        [42, { named: 'x' }],
        ['@@ -1,9 +1,9 @@\n+' + SL + ' @ts-ignore', { named: [null] }],
    ];
    for (const [diff, opts] of inputs) assert.doesNotThrow(() => suppressionsFor(diff, opts));
    assert.deepEqual(suppressionsFor(undefined), { block: [], list: [] });
    assert.deepEqual(suppressionsFor('@@ -1,9 +1,9 @@\n+' + SL + ' @ts-ignore'), { block: [], list: [] });
});

test('suppressionLines: the block and list line shapes of the index, block first', () => {
    const lines = suppressionLines({
        block: [
            { file: 'a.js', line: 3, kind: 'no-rule', rule: null, reason: null },
            { file: 'tsconfig.json', line: 0, kind: 'config', rule: null, reason: null },
            { file: 'a.js', line: 5, kind: 'whole', rule: 'no-console', reason: 'x' },
        ],
        list: [{ file: 'b.py', line: 1, kind: 'named', rule: 'E501', reason: 'a URL' }],
    });
    assert.deepEqual(lines, [
        'block a.js:3 no-rule - — -',
        'block tsconfig.json:0 config - — -',
        'block a.js:5 whole no-console — x',
        'list b.py:1 E501 — a URL',
    ]);
    assert.deepEqual(suppressionLines({ block: [], list: [] }), []);
});

function git(cwd, ...args) {
    return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

// Two commits — `a.js` alone, then `files` written on top — so every test's
// range is HEAD~1..HEAD. `config` is extra repository config, set before
// the second commit.
function repo(files, config = {}) {
    const dir = tmp('fankeel-lenses-suppress-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.js'), 'module.exports = 1;\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), text);
    for (const [key, value] of Object.entries(config)) git(dir, 'config', key, value);
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'change');
    return dir;
}

function lenses(dir) {
    return spawnSync(process.execPath, [SCRIPT, 'HEAD~1..HEAD', '--root', dir], { encoding: 'utf8' });
}

test('scripts/lenses.js: a ## Suppressions block after the lens lines, block before list @slow', () => {
    const dir = repo({
        'a.js': 'module.exports = 1;\n' + SL + ' @ts-ignore\n' + SL + ' eslint-disable-next-line no-console -- prints the result\nconsole.log(1);\n',
        'tsconfig.json': '{}\n',
    });
    const r = lenses(dir);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, [
        'comment',
        '## Suppressions',
        'block a.js:2 no-rule - — -',
        'block tsconfig.json:0 config - — -',
        'list a.js:3 no-console — prints the result',
        '',
    ].join('\n'));
});

test('scripts/lenses.js: no lens fired keeps its none line, and the block follows it @slow', () => {
    const r = lenses(repo({ 'tsconfig.json': '{}\n' }));
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'none\n## Suppressions\nblock tsconfig.json:0 config - — -\n');
});

test('scripts/lenses.js: nothing to grade prints exactly what it printed before @slow', () => {
    const r = lenses(repo({ 'a.js': 'module.exports = 2;\n' }));
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'none\n');
});

test('scripts/lenses.js: diff.noprefix and a CJK file name do not change the path printed @slow', () => {
    const r = lenses(repo({ '測試.ts': SL + ' @ts-ignore\n' }, { 'diff.noprefix': 'true' }));
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'comment\n## Suppressions\nblock 測試.ts:1 no-rule - — -\n');
});
