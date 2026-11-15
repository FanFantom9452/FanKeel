---
status: design-intent
last_verified: 2026-11-16
---

# 跳過檢查註解分級 Implementation Plan（task-check 組 B）

**Goal:** `lib/lenses.js` grades every check-suppressing comment a diff adds, and every check config it touches, into block or list (`suppressionsFor`), and `scripts/lenses.js` prints the result as a `## Suppressions` block after its existing output.
**Architecture:** A pure diff walker in `lib/lenses.js` tracks the file (`+++ b/<path>`) and the new-side line number (hunk header `+<start>`, counted with the hunk's own line counts), and hands each added line to a per-tool grader picked by file extension: eslint and TypeScript directives in JS/TS files, ruff/flake8/mypy directives in Python files. `suppressionLines` formats the hits; `scripts/lenses.js` appends them and keeps its exit codes. Group A calls `suppressionsFor` with the task's `named` Files; this group never reads a plan.
**Tech Stack:** Node >= 22.13 built-ins only (`node:child_process` `execFileSync`, `node:path`), `node --test`.
**Spec:** [2026-11-16-task-check-design.md](2026-11-16-task-check-design.md)
**Planned at:** fea1d00e9

Index: [2026-11-16-task-check-index.md](2026-11-16-task-check-index.md), group B. Depends on nothing; groups A and D use what it exposes (`suppressionsFor`, the `## Suppressions` block — shapes in the index's `## 共用介面`).

## Global Constraints

- `package.json` `engines.node` is `>=22.13`; the package has no `dependencies` and none may be added (`CONTRIBUTING.md:41`, "no new dependency").
- There is no `CLAUDE.md` or `AGENTS.md`; conventions live in `CONTRIBUTING.md` (`CONTRIBUTING.md:8`).
- `lib/*.js` are pure functions tested directly; nothing in `lib/` reaches into `scripts/` (`CONTRIBUTING.md:20`). `scripts/*.js` are thin wrappers over `lib/` (`CONTRIBUTING.md:21`): `scripts/lenses.js` requiring `lib/lenses.js` is the allowed direction.
- Every exported name needs an importer; a name reached only by a test counts (`tests/source.test.js:141-144`). A new test file has to be `git add`ed before `tests/source.test.js` can see it (`CONTRIBUTING.md:24`).
- Style of both files: `'use strict'`, four-space indent, single quotes, semicolons (`lib/lenses.js:1-100`, `scripts/lenses.js:1-76`).
- Tests: `node --test`; a test that builds a git fixture carries `@slow` in its name, which `npm run test:fast` skips (`package.json` `test:fast`, `--test-skip-pattern=@slow`). Scratch directories come from `tests/tmp.js` (`tests/lenses.test.js:11`, `tmp(prefix)`).
- `tests/lenses.test.js` stays byte-for-byte unchanged and green: its exact-stdout asserts are `'comment\n'` (`tests/lenses.test.js:78`) and `'none\n'` (`tests/lenses.test.js:85`). `lensesFor`, `addedLines`, `callersOf`, `blastFor` keep their behaviour and stay exported.
- `scripts/lenses.js` exit codes do not change: 0 whatever it finds, 1 when `git diff` fails, 2 on a usage error (`scripts/lenses.js:14-15`).
- An implementer runs only its own test file (`node --test tests/<file>`), never the full suite.
- Version bumps go through `scripts/version.js` at land (`CONTRIBUTING.md:29`); no task here edits a version number.

## Risks

- This group's own source can carry the directives it grades, so `lenses.js` on its own range would print `## Suppressions` lines about itself — Task 1 and Task 2 — no comment line in `lib/lenses.js` may have a comment marker followed only by spaces and then a directive name, and the test file builds every marker from `SL` and `OPEN`; after committing each task, run `node scripts/lenses.js <BASE>..HEAD` and confirm no `## Suppressions` line names `lib/lenses.js`, `scripts/lenses.js` or `tests/lenses-suppress.test.js`.
- A user's git config (`diff.noprefix`, `diff.mnemonicPrefix`, `core.quotepath`, `color.diff=always`) changes the `+++ b/<path>` header the walker reads — Task 2 — `scripts/lenses.js` passes `-c core.quotepath=false`, `--no-color`, `--no-ext-diff`, `--src-prefix=a/`, `--dst-prefix=b/`, and the `@slow` test sets `diff.noprefix true` in its fixture and names a CJK file. Probed on git 2.56.0.windows.2 at plan time: the flags win over `diff.noprefix` and the CJK path prints unquoted. Group A's own `git diff` call needs the same flags; that is A's to write.
- `tests/blast-lens.test.js` and the other `*lens*.test.js` files assert exact `scripts/lenses.js` stdout — Task 2 — at plan time none of their fixtures contains a directive or a check config name (grep for `noqa|eslint-disable|ts-ignore|tsconfig|pyproject|setup.cfg|suite.json` over `tests/*lens*.test.js` came back empty); run `node --test tests/lenses.test.js tests/blast-lens.test.js` after Task 2.
- A removed line whose own text starts `-- ` reads as `--- …` and could be taken for a file header — Task 1 — the walker counts the hunk's lines from its `@@` header and only reads headers when the counts are spent; the line-number test carries exactly such a line.

## Task 1: `suppressionsFor` — grade the suppressions a diff adds

**Files:**
- Modify: `lib/lenses.js` — new block after `blastFor`: the regexes, `jsHits`, `pyHits`, the diff walker `suppressionsFor`; `module.exports` gains `suppressionsFor`
- Test: `tests/lenses-suppress.test.js`

**Interfaces:**
- Consumes: none
- Produces: `suppressionsFor(diffText: string, opts?: { named?: string[] }) → { block: Hit[], list: Hit[] }` from `lib/lenses.js`, exactly the index's `## 共用介面` row: `Hit = { file: string, line: number, kind: 'whole' | 'no-rule' | 'no-reason' | 'config' | 'named', rule: string | null, reason: string | null }`. Only added lines; `file` from `+++ b/<path>` (the `--- a/` path for a deleted config); `line` counted from the hunk's `+<start>`; `whole`, `no-rule`, `no-reason`, `config` go in `block`, `named` in `list`; `config` is one hit per touched check-config path not in `named` (`named` entries normalised: `\` to `/`, leading `./` and a trailing `:a-b` range dropped), `line: 0`, `rule` and `reason` `null`. Never throws: a non-string `diffText` reads as `''`, a missing or non-array `named` as `[]`. A `named` hit's `rule` is never `null`. TypeScript's `@ts-expect-error` names no rule, so its `rule` is the string `'ts-expect-error'`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/lenses-suppress.test.js`.

In `tests/lenses-suppress.test.js`, the whole file:

```js
'use strict';

// docs/90-agent/plans/2026-11-16-task-check-design.md 做法 5 and 成功條件 5:
// the comments a diff adds that switch a check off, and the check configs it
// touches, graded into block or list by lib/lenses.js suppressionsFor.
//
// Every comment marker in a fixture is built from SL and OPEN, so that this
// file's own added lines carry no directive suppressionsFor would grade.

const test = require('node:test');
const assert = require('node:assert/strict');

const { suppressionsFor } = require('../lib/lenses.js');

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
```

2. Run it and watch it fail.

```
node --test tests/lenses-suppress.test.js
```

Expected: every test fails with `TypeError: suppressionsFor is not a function`.

3. Write the minimal implementation.

In `lib/lenses.js`, between the end of `blastFor` (its closing `}`) and the `module.exports` line, insert:

```js
// Suppression comments — docs/90-agent/plans/2026-11-16-task-check-design.md
// 做法 5. suppressionsFor grades every comment a diff adds that switches a
// check off, and every check config the diff touches:
//
//   kind       blocked?  what it is
//   whole      yes       off for a file or a stretch of one: eslint's plain
//                        disable (any form but -line and -next-line), the
//                        ts-nocheck pragma, ruff's and flake8's file-level
//                        noqa, mypy's ignore-errors
//   no-rule    yes       one line, no rule named: eslint's -line or
//                        -next-line with no rule, the ts-ignore pragma,
//                        a noqa with no code, a type-ignore with no code
//   no-reason  yes       one line, a rule named, no reason on the same line
//   config     yes       a check's config file changed and the task's Files
//                        do not name it (one hit per file, line 0)
//   named      no        one line, a rule named, a reason on the same line
//
// What counts as the reason on the same line, per tool:
//   eslint      the text after a ` -- ` separator (two or more dashes with
//               whitespace on both sides), the way eslint itself reads it
//   TypeScript  the text after the pragma, leading `:` and `-` dropped;
//               ts-expect-error names no rule, so its rule reads
//               `ts-expect-error` and it is `named` once text follows
//   Python      the next `#` comment on the line that is not itself a
//               directive, as in `x  # noqa: E501  # a URL cannot wrap`
//
// Directives are read only in the files their tool reads — eslint and
// TypeScript in JS_FILE, Python in PY_FILE — so a markdown page describing
// a noqa is not a noqa. Out of scope: a test's `.skip` (the design says so),
// eslint's inline rule-config comments, pylint and pyright pragmas, and a
// directive on its own line inside a multi-line block comment.
const JS_FILE = /\.(?:[cm]?[jt]sx?|vue|svelte|astro)$/i;
const PY_FILE = /\.pyi?$/i;
const JS_DIRECTIVE = /(\/\/|\/\*+)\s*(eslint-disable-next-line|eslint-disable-line|eslint-disable|@ts-ignore|@ts-nocheck|@ts-expect-error)(?![\w-])/g;
const ESLINT_REASON = /\s-{2,}\s/;
const PY_DIRECTIVES = [
    { re: /^\s*ruff\s*:\s*noqa\b(?:\s*:\s*(.*))?/i, whole: true },
    { re: /^\s*flake8\s*:\s*noqa\b(?:\s*:\s*(.*))?/i, whole: true },
    { re: /^\s*mypy\s*:\s*ignore-errors\b/, whole: true },
    { re: /^\s*noqa\b(?:\s*:\s*([A-Z]+[0-9]+(?:\s*,\s*[A-Z]+[0-9]+)*))?/i, whole: false },
    { re: /^\s*type\s*:\s*ignore\b(?:\[([^\]]*)\])?/, whole: false },
];
// The index's list of check configs: eslint.config.*, .eslintrc*,
// tsconfig*.json, ruff.toml, .ruff.toml, pyproject.toml, mypy.ini,
// .mypy.ini, setup.cfg — by basename, in any directory — and
// .fankeel/suite.json.
const CONFIG_BASE = /^(?:eslint\.config\.[^/]+|\.eslintrc(?:\.[^/]+)?|tsconfig[^/]*\.json|\.?ruff\.toml|pyproject\.toml|\.?mypy\.ini|setup\.cfg)$/;
const SUITE_FILE = '.fankeel/suite.json';
const HUNK = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

// A single-line directive: no rule is `no-rule`; a rule with no reason is
// `no-reason`; both is `named`, the one kind that is listed, not blocked.
function oneLine(rule, reason) {
    if (!rule) return { kind: 'no-rule', rule: null, reason };
    return { kind: reason ? 'named' : 'no-reason', rule, reason };
}

function eslintHit(directive, rest) {
    const padded = rest + ' ';
    const cut = ESLINT_REASON.exec(padded);
    const rulesText = cut ? padded.slice(0, cut.index) : padded;
    const reasonText = cut ? padded.slice(cut.index + cut[0].length) : '';
    const rules = rulesText.split(',').map((r) => r.trim()).filter(Boolean);
    const rule = rules.length ? rules.join(',') : null;
    const reason = reasonText.trim() || null;
    if (directive === 'eslint-disable') return { kind: 'whole', rule, reason };
    return oneLine(rule, reason);
}

function tsHit(directive, rest) {
    const reason = rest.replace(/^[\s:-]+/, '').trim() || null;
    if (directive === '@ts-nocheck') return { kind: 'whole', rule: null, reason };
    if (directive === '@ts-ignore') return oneLine(null, reason);
    return oneLine('ts-expect-error', reason);
}

// Every eslint or TypeScript directive on one added line of a JS/TS file.
// The text a directive reads runs to the end of a line comment, or to the
// `*/` closing a block comment.
function jsHits(text) {
    const out = [];
    for (const m of text.matchAll(JS_DIRECTIVE)) {
        let rest = text.slice(m.index + m[0].length);
        if (m[1] !== '/'.repeat(2)) {
            const close = rest.indexOf('*/');
            if (close !== -1) rest = rest.slice(0, close);
        }
        out.push(m[2].startsWith('@') ? tsHit(m[2], rest) : eslintHit(m[2], rest));
    }
    return out;
}

function codesOf(text) {
    return String(text || '').split(',').map((c) => c.trim()).filter(Boolean);
}

// Every ruff, flake8 or mypy directive on one added line of a Python file.
// The line is cut at each `#`; a piece that opens with a directive is one,
// and the first later piece that is not a directive and not blank is its
// reason.
function pyHits(text) {
    const pieces = text.split('#').slice(1);
    const found = pieces.map((piece) => {
        for (const d of PY_DIRECTIVES) {
            const m = d.re.exec(piece);
            if (m) return { whole: d.whole, codes: codesOf(m[1]) };
        }
        return null;
    });
    const out = [];
    found.forEach((d, i) => {
        if (!d) return;
        const after = pieces.slice(i + 1).find((piece, j) => !found[i + 1 + j] && piece.trim());
        const reason = after ? after.trim() : null;
        const rule = d.codes.length ? d.codes.join(',') : null;
        out.push(d.whole ? { kind: 'whole', rule, reason } : oneLine(rule, reason));
    });
    return out;
}

function hitsOn(file, text) {
    if (JS_FILE.test(file)) return jsHits(text);
    if (PY_FILE.test(file)) return pyHits(text);
    return [];
}

// A `--- a/<path>` or `+++ b/<path>` header's path; `/dev/null` is null.
function diffPath(text, prefix) {
    let p = text.replace(/\t.*$/, '');
    if (p === '/dev/null') return null;
    if (p.length > 1 && p.startsWith('"') && p.endsWith('"')) p = p.slice(1, -1);
    return p.startsWith(prefix) ? p.slice(prefix.length) : p;
}

// A plan's Files path as the diff writes it: forward slashes, no leading
// `./`, no `:a-b` line range.
function plainPath(p) {
    return String(p).replace(/\\/g, '/').replace(/^\.\//, '').replace(/:\d+-\d+$/, '');
}

function isCheckConfig(file) {
    return CONFIG_BASE.test(path.posix.basename(file)) || file === SUITE_FILE || file.endsWith('/' + SUITE_FILE);
}

// `named` is the task's Files paths (group A passes its Modify and Test
// entries); lenses.js passes []. Only the config kind reads it.
function suppressionsFor(diffText, opts) {
    const named = new Set((opts && Array.isArray(opts.named) ? opts.named : []).map(plainPath));
    const text = typeof diffText === 'string' ? diffText : '';
    const block = [];
    const list = [];
    const seen = new Set();
    let oldFile = null;
    let file = null;
    let next = 0;
    let oldLeft = 0;
    let newLeft = 0;
    for (const raw of text.split(/\r?\n/)) {
        // Inside a hunk its own counts say which lines are body, so a removed
        // line reading `--- …` is never taken for the next file's header.
        if (oldLeft > 0 || newLeft > 0) {
            if (raw.startsWith('+')) {
                if (file) {
                    for (const hit of hitsOn(file, raw.slice(1))) (hit.kind === 'named' ? list : block).push({ file, line: next, ...hit });
                }
                next += 1;
                newLeft -= 1;
            } else if (raw.startsWith('-')) {
                oldLeft -= 1;
            } else if (!raw.startsWith('\\')) {
                next += 1;
                oldLeft -= 1;
                newLeft -= 1;
            }
            continue;
        }
        if (raw.startsWith('diff --git ')) {
            oldFile = null;
            file = null;
            continue;
        }
        if (raw.startsWith('--- ')) {
            oldFile = diffPath(raw.slice(4), 'a/');
            continue;
        }
        if (raw.startsWith('+++ ')) {
            file = diffPath(raw.slice(4), 'b/');
            const touched = file || oldFile;
            if (touched && isCheckConfig(touched) && !named.has(touched) && !seen.has(touched)) {
                seen.add(touched);
                block.push({ file: touched, line: 0, kind: 'config', rule: null, reason: null });
            }
            continue;
        }
        const hunk = HUNK.exec(raw);
        if (hunk) {
            oldLeft = hunk[1] === undefined ? 1 : Number(hunk[1]);
            next = Number(hunk[2]);
            newLeft = hunk[3] === undefined ? 1 : Number(hunk[3]);
        }
    }
    return { block, list };
}
```

In `lib/lenses.js`, replace the last line `module.exports = { lensesFor, addedLines, callersOf, blastFor };` with:

```js
module.exports = { lensesFor, addedLines, callersOf, blastFor, suppressionsFor };
```

4. Run it and watch it pass.

```
node --test tests/lenses-suppress.test.js tests/lenses.test.js
```

Expected: every test passes; `tests/lenses.test.js` is unchanged and must stay green — Task 1 does not edit it.

5. Commit.

```
git add lib/lenses.js tests/lenses-suppress.test.js
git commit -m "feat: lenses grades the suppression comments a diff adds"
```

6. Run `node --test tests/source.test.js`. Expected: it passes — the new test file is staged and imports `suppressionsFor`, so the export has an importer. (The self-grading check in Risks is Task 2 step 6: `scripts/lenses.js` prints no `## Suppressions` block until then.)

## Task 2: `lenses.js` prints the `## Suppressions` block

**Files:**
- Modify: `lib/lenses.js` — new `suppressionLines(found)` after `suppressionsFor`; `module.exports` gains it
- Modify: `scripts/lenses.js` — header comment; the `git diff` call pinned to `a/`/`b/` prefixes, unquoted paths, no colour; the `## Suppressions` block appended after the existing output
- Read: `tests/lenses.test.js` — exact-stdout asserts at :78 and :85 that must stay green unchanged
- Read: `tests/blast-lens.test.js` — exact-stdout asserts on the blast block that must stay green unchanged
- Read: `tests/tmp.js` — `tmp(prefix)` scratch directory
- Test: `tests/lenses-suppress.test.js`

**Interfaces:**
- Consumes: `suppressionsFor(diffText, { named })` from Task 1 (`lib/lenses.js`).
- Produces: `suppressionLines(found: { block: Hit[], list: Hit[] }) → string[]` from `lib/lenses.js`: block hits first, each `block <file>:<line> <kind> <rule or -> — <reason or ->`, then list hits, each `list <file>:<line> <rule> — <reason>`. Not in the index's `## 共用介面`, so no other group may rely on it; group A prints the same shape on its own.
- Produces: the index's `lenses.js` `## Suppressions` row: `node <plugin>/scripts/lenses.js <range> [--root <dir>]` prints its existing output unchanged (lens names, `## Blast radius`, or `none`), then, only when `suppressionsFor(diff, { named: [] })` has any hit, a `## Suppressions` line followed by `suppressionLines`. Exit codes unchanged: 0 whatever it finds, 1 when `git diff` fails, 2 on a usage error.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Extend `tests/lenses-suppress.test.js`.

In `tests/lenses-suppress.test.js`, replace the line `const { suppressionsFor } = require('../lib/lenses.js');` with:

```js
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const { suppressionsFor, suppressionLines } = require('../lib/lenses.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'lenses.js');
```

In `tests/lenses-suppress.test.js`, append at the end of the file:

```js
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
```

2. Run it and watch it fail.

```
node --test tests/lenses-suppress.test.js
```

Expected: the four new `scripts/lenses.js` tests and the `suppressionLines` test fail (`suppressionLines is not a function`; stdout lacks `## Suppressions`); Task 1's tests still pass.

3. Write the minimal implementation.

In `lib/lenses.js`, directly after the closing `}` of `suppressionsFor`, insert:

```js
// The `## Suppressions` lines scripts/lenses.js prints, one per hit, block
// before list: `block <file>:<line> <kind> <rule or -> — <reason or ->` and
// `list <file>:<line> <rule> — <reason>`.
function suppressionLines(found) {
    const out = [];
    for (const h of found.block) out.push('block ' + h.file + ':' + h.line + ' ' + h.kind + ' ' + (h.rule || '-') + ' — ' + (h.reason || '-'));
    for (const h of found.list) out.push('list ' + h.file + ':' + h.line + ' ' + h.rule + ' — ' + h.reason);
    return out;
}
```

In `lib/lenses.js`, replace the line `module.exports = { lensesFor, addedLines, callersOf, blastFor, suppressionsFor };` with:

```js
module.exports = { lensesFor, addedLines, callersOf, blastFor, suppressionsFor, suppressionLines };
```

In `scripts/lenses.js`, the whole file:

```js
#!/usr/bin/env node
'use strict';

// Which of build's and verify's two extra reviewer lenses — the
// `## Silent failure` and `## Comment` sections of agents/fankeel-reviewer.md
// — a range's diff is worth dispatching. The classifier is `lib/lenses.js`'s
// `lensesFor`, kept there so a test can call it directly; this script is the
// dispatch step's own CLI, run before sending the reviewer:
//
//   node scripts/lenses.js <range> [--root <dir>]
//
// Prints one lens name per line — `silent-failure`, `comment`, both, or
// neither — then, when a changed file has `verify.blast` or more requirers, a
// `## Blast radius` block listing them; `none` when nothing fired. After all
// of that, when the diff adds a comment that switches a check off or touches
// a check's config, a `## Suppressions` block from `lib/lenses.js`'s
// `suppressionsFor`: one `block …` or `list …` line per hit (design
// docs/90-agent/plans/2026-11-16-task-check-design.md 做法 5). This script
// reads no plan, so no config file counts as named. Exit 0 whatever it finds;
// 1 when `git diff` fails; 2 on a usage error.

const { execFileSync } = require('node:child_process');
const util = require('node:util');
const { lensesFor, blastFor, suppressionsFor, suppressionLines } = require('../lib/lenses.js');
const profile = require('../lib/profile.js');

const USAGE = 'usage: lenses.js <range> [--root <dir>]';

// suppressionsFor reads `+++ b/<path>` headers, so the diff is pinned to the
// a/ and b/ prefixes whatever the user's diff.noprefix or mnemonicPrefix say,
// with unquoted paths and no colour or external diff driver.
const DIFF = ['-c', 'core.quotepath=false', 'diff', '--no-color', '--no-ext-diff', '--src-prefix=a/', '--dst-prefix=b/'];

function parseArgs(argv) {
    let parsed;
    try {
        parsed = util.parseArgs({ args: argv, options: { root: { type: 'string' } }, allowPositionals: true });
    } catch (e) {
        return { error: USAGE + ': ' + e.message };
    }
    const range = parsed.positionals[0] || null;
    if (!range) return { error: USAGE };
    // Handed to git as an argument: one starting with `-` would be read as an option.
    if (range.startsWith('-')) return { error: '<range> is <a>..<b>, not an option: ' + range };
    return { range, root: parsed.values.root || process.cwd() };
}

function main(argv) {
    const args = parseArgs(argv);
    if (args.error) {
        process.stderr.write(args.error + '\n');
        return 2;
    }
    let diff;
    try {
        diff = execFileSync('git', [...DIFF, args.range], { windowsHide: true, cwd: args.root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
        process.stderr.write('git diff ' + args.range + ' failed in ' + args.root + ': ' + String(e.stderr || e.message).trim() + '\n');
        return 1;
    }
    const lenses = lensesFor(diff);
    // verify-5: the profile's fan-in threshold; a range that changed no file
    // anything else requires prints nothing here.
    let blast = [];
    try {
        const names = execFileSync('git', ['diff', '--name-only', '--no-renames', args.range], { windowsHide: true, cwd: args.root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
        const threshold = profile.read(args.root, profile.configDirOf()).values['verify.blast'];
        blast = blastFor(args.root, names.split(/\r?\n/).filter(Boolean), threshold);
    } catch (e) {
        process.stderr.write('blast radius skipped in ' + args.root + ': ' + String(e.stderr || e.message).trim() + '\n');
    }
    const lines = [...lenses];
    if (blast.length) {
        lines.push('## Blast radius');
        for (const b of blast) {
            lines.push(b.file + ' — ' + b.callers.length + ' callers');
            for (const c of b.callers) lines.push('  ' + c);
        }
    }
    if (!lines.length) lines.push('none');
    // Design 做法 5: after the output above, never in place of it.
    const held = suppressionLines(suppressionsFor(diff, { named: [] }));
    if (held.length) lines.push('## Suppressions', ...held);
    process.stdout.write(lines.join('\n') + '\n');
    return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { parseArgs };
```

4. Run it and watch it pass.

```
node --test tests/lenses-suppress.test.js tests/lenses.test.js tests/blast-lens.test.js tests/source.test.js
```

Expected: every test passes; `tests/lenses.test.js` and `tests/blast-lens.test.js` are unchanged and still green.

5. Commit.

```
git add lib/lenses.js scripts/lenses.js tests/lenses-suppress.test.js
git commit -m "feat: lenses.js prints a Suppressions block after its lens lines"
```

6. Run `node scripts/lenses.js <BASE>..HEAD` over this group's range (BASE is the commit before Task 1). Expected: no `## Suppressions` line names `lib/lenses.js`, `scripts/lenses.js` or `tests/lenses-suppress.test.js`. If one does, the line it names carries a comment marker followed by a directive — reword that comment or build the marker from `SL`/`OPEN`, and amend.

## Coverage

| promise | task |
|---|---|
| 5. **跳過檢查註解**（只看這次 diff 新增的行，`lib/lenses.js` 同一步）： | Task 1 (`suppressionsFor` reads only `+` lines), Task 2 (printed by `lenses.js`, the same step) |
| 1. 整檔或整段關掉：非 `-next-line`／`-line` 的 `eslint-disable`、`@ts-nocheck`、`# ruff: noqa`、`# flake8: noqa`、`# mypy: ignore-errors`。 | Task 1 (`kind: 'whole'`) |
| 2. 沒指名規則：不帶規則名的 `eslint-disable-next-line`、`@ts-ignore`、不帶代碼的 `# noqa`、不帶代碼的 `# type: ignore`。 | Task 1 (`kind: 'no-rule'`) |
| 3. 指名了規則，但同一行沒寫理由。 | Task 1 (`kind: 'no-reason'`; per-tool reason rule in the `lib/lenses.js` header comment) |
| 4. 改到檢查的設定檔（eslint、tsconfig、ruff、mypy 設定、`.fankeel/suite.json`），而計畫沒有在這個任務的 `Files` 點名它。 | Task 1 (`kind: 'config'`, `named` excludes it); reading the plan's Files into `named` is group A's `suite.js --task` |
| 列出（不擋）：單行、指名規則、帶理由的。build gate 逐條列出檔名、行號、規則、理由，同一份清單也進 reviewer 的 brief。 | Task 1 (`kind: 'named'` in `list`), Task 2 (`list <file>:<line> <rule> — <reason>`); the build gate and the reviewer brief are group D |
| 不處理：測試的 `.skip`。 | struck — out of scope by the design itself; no grader reads `.skip` |
| 5. 註解分級：diff 新增 `/* eslint-disable */`、`// @ts-ignore`、不帶代碼的 `# noqa`、不帶理由的 `// eslint-disable-next-line no-console`，四種各自被拒絕；帶規則又帶理由的不被拒絕，並列出檔名、行號、規則、理由。 | Task 1 (the two `成功條件 5` tests), Task 2 (the same through `scripts/lenses.js`) |
| `lib/lenses.js`、`scripts/lenses.js` — 新增行的跳過註解分級（擋／列） | Task 1, Task 2 |
