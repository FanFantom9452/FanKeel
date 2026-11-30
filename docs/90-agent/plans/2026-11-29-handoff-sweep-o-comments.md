---
status: design-intent
last_verified: 2026-11-29
---

# Handoff sweep O comments — broken pointers in source comments Implementation Plan

**Goal:** a new `scripts/comment-refs.js` reports source-comment pointers (repo path, `path:N`, ADR number) that no longer resolve, is timed on Trovara, and is wired into docs-check or docs-audit by that measurement.
**Architecture:** One script that lists the tree with `trackedFiles` (lib/tracked.js), pulls the comment text out of .py/.ts/.tsx/.js files with a per-line scanner (`//`, `/* */`, `#`, Python triple-quoted strings), and checks each pointer against the tree. ADR numbers resolve against the tree's own ADR files. It prints findings and never writes. After it is measured on Trovara, one caller (docs-check if the median scan is at most 2 s, else docs-audit) appends its findings as an advisory section that never changes that caller's exit code. The implementer agent is told to fix a pointer in a comment it changes.
**Tech Stack:** Node >=22.13 (package.json `engines`), CommonJS, `node:test`, no dependencies.
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- `'use strict'` CommonJS. Scripts use four-space indents (scripts/docs-check.js) and tests use two (tests/docs-check.test.js). No npm dependency is added: package.json has none for this, and `engines.node` is `>=22.13` (package.json:8).
- `lib/` never requires `scripts/` (lib/refs.js:5-6). `scripts/comment-refs.js` requires only `lib/` modules: `lib/refs.js`, `lib/tracked.js`, `lib/report.js`, `lib/registry.js`, `lib/docs.js`. It must not require `scripts/docs-check.js`, because docs-check may require it (Task 2) and the two would form a load cycle.
- Report only. `scripts/comment-refs.js` opens files for reading only and has no `writeFileSync`, `rmSync` or `renameSync` (audit-16 `## 不算完成`, the `limit:` line).
- Tests take scratch directories from `tests/tmp.js` and never call `os.tmpdir()` directly (tests/tmp.js:27-31).
- docs-audit: leave `function defects(r)` and `sweep()`'s return literal alone. tests/docs-audit.test.js:718-770 and :777 parse both out of the source.
- agents/fankeel-implementer.md keeps its headings `## Where you start`, `## The ladder`, `## Comments`, `## Never cut` and `## Return`, and its phrase `grep every caller` (tests/agents.test.js:524-527).
- Trovara (`F:/ymlab/SBIR/ProjectWorkspace/Trovara`) belongs to another repo and is read-only. Pass it only as `--root`, scope every glob to that directory, and never walk from a drive root.
- A dispatched implementer runs only the test command its task names. The parent runs `suite.js --fast`.

## Risks

- The TODO's example path `backend/src/modules/auth/service.py:213` is relative to `F:/ymlab/SBIR/ProjectWorkspace/Trovara`, not to the workspace. The workspace also holds `Trovara_備份_2026-10-04/` and `.fankeel/build/.../scratch/base/`, both with the same file. — Task 2 — runs with `--root F:/ymlab/SBIR/ProjectWorkspace/Trovara` only, and checks that the run lists `adr: backend/src/modules/auth/service.py:213` before using any number from it.
- fankeel's own comments cite `lib/x.js:N` everywhere, and many of those citations will be past the end of their files. A docs-check that failed on them would block every land, and this task may not fix source comments. — Task 2 — the comment section is advisory: it never feeds `bad` (docs-check) or `defects()` (docs-audit). The wiring test asserts exit status 0 on a tree whose only finding is a comment pointer.
- tests/docs.test.js:39 runs the docs-check CLI on scratch trees. Extra output could break an exact-output assertion. — Task 2 — the advisory prints nothing when there are no findings, and the task's test command includes tests/docs.test.js and tests/docs-check.test.js.
- Python triple-quoted strings that are not docstrings, SQL for example, are read as comments and may hold path-shaped text. — Task 1 — a path is reported as gone only when its first segment is a directory beside the file, in an ancestor, or at the root. Task 2 compares the Trovara ADR count with the TODO's 127 lines in 26 files.
- A JS template literal that spans lines is not tracked across lines, so a `//` inside one reads as a comment. — Task 1 — this is documented in the script's header. The tests build fixtures from one-line strings joined with `\n`, so the test file never feeds the scanner a multi-line literal.
- A median near 2 s can land on either side of the threshold depending on machine noise. — Task 2 — takes three runs, uses the median, and records all three.

## Task 1: comment-refs.js scanner and its tests

**Covers:** R24
**Components:** none

**Files:**
- Modify: `scripts/comment-refs.js` — new file. It extracts comments, pulls pointers out of them, builds the ADR index, scans, reports and runs the CLI.
- Read: `lib/refs.js` — `PATHISH` and `external`, the same citation shapes docs-check uses
- Read: `lib/tracked.js` — `trackedFiles(root)`. It returns `{ files }` or null, and walks the tree when there is no git.
- Read: `lib/report.js` — `section(title, rows, max)` and `plural(n, one, many)`
- Read: `lib/registry.js` — `resolveRoot(value)`
- Read: `lib/docs.js` — `STATE_DIR` (`.fankeel`), runtime paths that are never claims
- Read: `tests/tmp.js` — scratch directories
- Test: `tests/comment-refs.test.js`

**Interfaces:**
- Consumes: `trackedFiles(root) → { files: string[] } | null`, `PATHISH`, `external(ref) → boolean`, `section(title, rows, max) → string[]`, `plural(n, one, many) → string`, `resolveRoot(value) → string`, `STATE_DIR`
- Produces: `scan(root) → { root, sources: number, skipped: number, findings: { file, line, tag: 'gone'|'past-end'|'adr', what }[], ms: number } | null`
- Produces: `report(result) → string`, where the first line is `fankeel comment-refs — <n> source files read in <s.ss> s`
- Produces: `advisory(result) → string`, which is `''` when there are no findings and otherwise `'\n' + title + rows`, capped at 50 rows
- Produces: `main(argv) → { text, code }`, with code 1 on any finding
- Produces: `commentsOf(text, lang: 'py'|'c') → { line, text }[]`, `pointersIn(text) → ({ kind: 'adr', n, label } | { kind: 'path', ref, from, to, label })[]`, `MARKER = 'comment-refs: history'`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

### Steps

1. Write the failing test. In `tests/comment-refs.test.js`, write:

```js
'use strict';

// scripts/comment-refs.js, audit-16: pointers in source comments, checked
// against the tree. The fixtures are one-line strings joined with \n. The
// scanner reads quotes per line, so a multi-line template literal in this file
// would be read as comment text when the script scans this repository.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const refs = require('../scripts/comment-refs.js');
const tmp = require('./tmp.js');

function tree(files) {
  const dir = tmp('fankeel-comment-refs-');
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  return dir;
}

const lines = (...l) => l.join('\n') + '\n';
const found = (dir) => refs.scan(dir).findings.map((f) => f.tag + ' ' + f.file + ':' + f.line + ' ' + f.what).sort();

test('a docstring naming an ADR no file carries is reported, Trovara shape', () => {
  const dir = tree({
    'docs/decisions/ADR-0003-storage.md': '# 3\n',
    'backend/src/auth/service.py': lines('class S:', '    def codes(self):', '        """子集門用（`ADR-0021` D1）。"""', '        return 1'),
  });
  assert.deepEqual(found(dir), ['adr backend/src/auth/service.py:3 ADR-0021 is in no file here']);
});

test('a pointer at a file that is there is not reported', () => {
  const dir = tree({
    'docs/decisions/ADR-0003-storage.md': '# 3\n',
    'docs/adr/0021-old.md': '# 21\n',
    'lib/b.js': lines('a', 'b', 'c'),
    'lib/a.js': lines('// see ADR-0003, ADR-0021 and docs/decisions/ADR-0003-storage.md', '// lib/b.js:3 holds it; lib/b.js:1-3 too', 'const x = 1;'),
  });
  assert.deepEqual(found(dir), []);
});

test('a line carrying the history marker is not reported', () => {
  const dir = tree({
    'lib/a.js': lines('// ADR-0021 and lib/gone.js were the old rule  ' + refs.MARKER, 'const x = 1;'),
    'tools/b.py': lines('# ADR-0019 lives in tag docs-pre-slim  ' + refs.MARKER, 'x = 1'),
  });
  assert.equal(refs.MARKER, 'comment-refs: history');
  assert.deepEqual(found(dir), []);
});

test('a missing path and a line past the end are reported, block comments included', () => {
  const dir = tree({
    'lib/b.js': lines('a', 'b'),
    'lib/a.js': lines('// lib/gone.js and lib/b.js:7', '/* lib/b.js:1-5', '   spans */', 'const x = 1;'),
  });
  assert.deepEqual(found(dir), [
    'gone lib/a.js:1 names lib/gone.js',
    'past-end lib/a.js:1 lib/b.js:7 but lib/b.js ends at 2',
    'past-end lib/a.js:2 lib/b.js:1-5 but lib/b.js ends at 2',
  ].sort());
});

test('URLs, strings and somebody else\'s tree are not read as claims', () => {
  const dir = tree({
    'lib/a.js': lines('// https://example.com/lib/gone.js', 'const s = "// lib/gone.js ADR-0099";', '// Waypoint/web/src/x.ts is somebody else', 'const y = 2;'),
  });
  assert.deepEqual(found(dir), []);
});

test('python comments and docstrings are found, strings are not', () => {
  const got = refs.commentsOf(lines('x = "#no"  # yes', '"""', 'doc line', '"""', 'y = 1'), 'py')
    .map((c) => [c.line, c.text.trim()]);
  assert.deepEqual(got, [[1, 'yes'], [3, 'doc line']]);
});

test('it reports and never writes, and exits 1 on a finding', () => {
  const body = lines('// lib/gone.js', 'const x = 1;');
  const dir = tree({ 'lib/a.js': body });
  const r = refs.main(['--root', dir]);
  assert.equal(r.code, 1);
  assert.match(r.text, /^fankeel comment-refs — 1 source file read in \d+\.\d\d s$/m);
  assert.match(r.text, /^ {2}gone: lib\/a\.js:1 {2}names lib\/gone\.js$/m);
  assert.equal(fs.readFileSync(path.join(dir, 'lib/a.js'), 'utf8'), body, 'the source is unchanged');
});

test('a clean tree exits 0 and the advisory says nothing', () => {
  const dir = tree({ 'lib/b.js': lines('a'), 'lib/a.js': lines('// lib/b.js:1', 'const x = 1;') });
  const r = refs.main(['--root', dir]);
  assert.equal(r.code, 0);
  assert.match(r.text, /Every pointer in a comment resolves\./);
  assert.equal(refs.advisory(refs.scan(dir)), '');
});
```

2. Run it and watch it fail.

```sh
node --test tests/comment-refs.test.js
```

Expected: `Cannot find module '../scripts/comment-refs.js'`.

3. Write the implementation. In `scripts/comment-refs.js`, write:

```js
#!/usr/bin/env node
'use strict';

// Pointers in source comments, checked against the tree.
//
//   node comment-refs.js [--root <dir>] [--quiet]
//
// audit-16 (2026-11-29). docs-check reads documents, but a code comment that
// names a decision file, an ADR-NNNN or a path:line makes the same kind of
// claim, and nothing read it. When Trovara slimmed its docs, 127 such lines in
// 26 files were left pointing at ADRs that had moved into a tag, and an agent
// that follows one finds nothing. This checks three shapes in .py, .ts, .tsx
// and .js comments. Python docstrings count, because that is where Trovara
// cites:
//
//   a repo path that is not there                    gone
//   a path:N or path:N-M past the end of its file    past-end
//   an ADR number that no file in the tree carries   adr
//
// It reports and never writes. Fixing a comment is the job of whoever next
// changes that code (agents/fankeel-implementer.md, ## Comments). It does not
// read external URLs. A path whose first segment is no directory beside the
// file, in an ancestor or at the root is an example rather than a claim, and
// is skipped. This is the guard docs-check learned (`roots`, scripts/docs-check.js).
//
// Quotes are tracked one line at a time. A JS template literal that spans lines
// is therefore read as code, and a `//` inside it reads as a comment. A Python
// triple-quoted string that is not a docstring is read as a comment too. Both
// can surface a path-shaped word, and the anchoring rule above is what keeps
// that rare.
//
// To keep a deliberate historical reference, put the marker on its line:
//
//   # superseded: ADR-0021 lives in tag docs-pre-slim  comment-refs: history
//
// Every pointer on a line holding the marker is skipped. The marker covers its
// own line only. One that silenced the comment below it would also silence
// pointers nobody meant to keep.

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs: parseArgv } = require('node:util');

const { PATHISH, external } = require('../lib/refs.js');
const { trackedFiles } = require('../lib/tracked.js');
const { section, plural } = require('../lib/report.js');
const { resolveRoot } = require('../lib/registry.js');
const { STATE_DIR } = require('../lib/docs.js');

const MARKER = 'comment-refs: history';
const EXEMPT = /comment-refs:\s*history/;
const LANG = { '.py': 'py', '.js': 'c', '.ts': 'c', '.tsx': 'c' };
const MAX_BYTES = 1000000;         // a bundle or a generated file, not a source anybody comments
const ADVISORY_ROWS = 50;          // inside another report, a pointer list longer than this is not read
const ORDER = ['gone', 'past-end', 'adr'];

const ADR_REF = /\bADR[-_]?(\d{1,4})(?!\d)/gi;
const ADR_FILE = /^ADR[-_]?0*(\d{1,4})(?!\d)/i;
const ADR_DIR = /^(?:adrs?|decisions)$/i;
const NUMBERED = /^0*(\d{1,4})[-_]/;
// Comment prose wraps a path in backticks, brackets or CJK punctuation. Colons
// stay so that `path:N` survives the split.
const SPLIT = /[\s`'"()[\]{}<>,;|*，。、；：（）「」『』《》]+/;

const adrLabel = (n) => 'ADR-' + String(n).padStart(4, '0');

// The comment text on each line, in order. `lang` 'c' covers //, /* */; 'py'
// covers # and triple-quoted strings. A quote opened on a line closes with it.
function commentsOf(text, lang) {
    const out = [];
    const lines = String(text).split(/\r?\n/);
    let block = null;
    lines.forEach((src, i) => {
        let said = '';
        let quote = null;
        let j = 0;
        while (j < src.length) {
            if (block) {
                const end = src.indexOf(block, j);
                if (end === -1) { said += src.slice(j); break; }
                said += src.slice(j, end) + ' ';
                j = end + block.length;
                block = null;
                continue;
            }
            const c = src[j];
            if (quote) {
                if (c === '\\') { j += 2; continue; }
                if (c === quote) quote = null;
                j++;
                continue;
            }
            if (lang === 'py') {
                if (src.startsWith('"""', j) || src.startsWith("'''", j)) { block = src.slice(j, j + 3); j += 3; continue; }
                if (c === '#') { said += src.slice(j + 1); break; }
            } else {
                if (src.startsWith('/*', j)) { block = '*/'; j += 2; continue; }
                if (src.startsWith('//', j)) { said += src.slice(j + 2); break; }
            }
            if (c === '"' || c === "'" || c === '`') quote = c;
            j++;
        }
        if (said.trim()) out.push({ line: i + 1, text: said });
    });
    return out;
}

// Every pointer one comment makes: ADR numbers, and the words that are paths.
function pointersIn(text) {
    const out = [];
    ADR_REF.lastIndex = 0;
    let m;
    while ((m = ADR_REF.exec(text)) !== null) {
        const n = Number(m[1]);
        out.push({ kind: 'adr', n, label: adrLabel(n) });
    }
    for (const word of String(text).split(SPLIT)) {
        const token = word.replace(/[.:]+$/, '');
        if (!token || token.includes('://') || external(token)) continue;
        const hit = PATHISH.exec(token);
        if (!hit || hit[1].endsWith('/')) continue;
        if (hit[1] === STATE_DIR || hit[1].startsWith(STATE_DIR + '/')) continue;
        out.push({ kind: 'path', ref: hit[1], from: hit[2] ? Number(hit[2]) : null, to: hit[3] ? Number(hit[3]) : null, label: token });
    }
    return out;
}

// The ADR numbers this tree has a file for: `ADR-0021-x.md` anywhere, or
// `0021-x.md` inside an adr/, adrs/ or decisions/ directory.
function adrNumbers(files) {
    const have = new Set();
    for (const rel of files) {
        const parts = rel.split('/');
        const base = parts[parts.length - 1];
        const m = ADR_FILE.exec(base) || (parts.slice(0, -1).some((p) => ADR_DIR.test(p)) ? NUMBERED.exec(base) : null);
        if (m) have.add(Number(m[1]));
    }
    return have;
}

// The directory a comment is written in, then each ancestor, then the root.
// Python and TS both cite from a package root that sits below the repository's
// own root.
function bases(rel) {
    const out = [];
    let d = path.posix.dirname(rel);
    while (d !== '.' && d !== '/' && d !== '') {
        out.push(d);
        d = path.posix.dirname(d);
    }
    out.push('');
    return out;
}

const joinRef = (base, ref) => path.posix.normalize(base ? base + '/' + ref : ref);

function kindOf(root, rel, cache) {
    if (!cache.has(rel)) {
        let k = null;
        try {
            k = fs.statSync(path.join(root, rel)).isDirectory() ? 'dir' : 'file';
        } catch (e) {
            k = null;
        }
        cache.set(rel, k);
    }
    return cache.get(rel);
}

function locate(root, rel, ref, cache) {
    for (const base of bases(rel)) {
        const c = joinRef(base, ref);
        if (c.startsWith('..')) continue;
        if (kindOf(root, c, cache)) return c;
    }
    return null;
}

// A path is a claim only when its first segment is somewhere a reader would
// look. Otherwise it is an example from somebody else's tree.
function anchored(root, rel, ref, cache) {
    const first = ref.split('/')[0];
    if (first === '.' || first === '..') return false;
    return bases(rel).some((base) => kindOf(root, joinRef(base, first), cache) === 'dir');
}

// The file's lines. A trailing newline does not make an extra line, which is
// the same count docs-check uses.
function lineCount(root, rel, cache) {
    const key = '\0lines\0' + rel;
    if (!cache.has(key)) {
        let n = null;
        try {
            const l = fs.readFileSync(path.join(root, rel), 'utf8').split('\n');
            if (l.length && l[l.length - 1] === '') l.pop();
            n = l.length;
        } catch (e) {
            n = null;
        }
        cache.set(key, n);
    }
    return cache.get(key);
}

function checkSource(root, rel, text, ctx) {
    const out = [];
    const src = String(text).split(/\r?\n/);
    for (const c of commentsOf(text, LANG[path.extname(rel).toLowerCase()])) {
        if (EXEMPT.test(src[c.line - 1] || '')) continue;
        const seen = new Set();
        for (const p of pointersIn(c.text)) {
            if (seen.has(p.label)) continue;
            seen.add(p.label);
            if (p.kind === 'adr') {
                if (!ctx.adrs.has(p.n)) out.push({ file: rel, line: c.line, tag: 'adr', what: p.label + ' is in no file here' });
                continue;
            }
            const found = locate(root, rel, p.ref, ctx.cache);
            if (found === null) {
                if (anchored(root, rel, p.ref, ctx.cache)) out.push({ file: rel, line: c.line, tag: 'gone', what: 'names ' + p.ref });
                continue;
            }
            if (p.from === null) continue;
            const n = lineCount(root, found, ctx.cache);
            const end = p.to || p.from;
            if (n !== null && end > n) out.push({ file: rel, line: c.line, tag: 'past-end', what: p.label + ' but ' + found + ' ends at ' + n });
        }
    }
    return out;
}

function scan(root) {
    const started = process.hrtime.bigint();
    const listed = trackedFiles(root);
    if (!listed) return null;
    const ctx = { adrs: adrNumbers(listed.files), cache: new Map() };
    const findings = [];
    let sources = 0;
    let skipped = 0;
    for (const rel of listed.files) {
        if (!LANG[path.extname(rel).toLowerCase()]) continue;
        let text;
        try {
            text = fs.readFileSync(path.join(root, rel), 'utf8');
        } catch (e) {
            continue;
        }
        if (text.length > MAX_BYTES) { skipped++; continue; }
        sources++;
        for (const f of checkSource(root, rel, text, ctx)) findings.push(f);
    }
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    return { root, sources, skipped, findings, ms };
}

function rows(result) {
    return result.findings.slice()
        .sort((a, b) => ORDER.indexOf(a.tag) - ORDER.indexOf(b.tag)
            || (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line))
        .map((f) => f.tag + ': ' + f.file + ':' + f.line + '  ' + f.what);
}

function title(result) {
    const by = ORDER.map((t) => t + ' ' + result.findings.filter((f) => f.tag === t).length).join(', ');
    const onLines = new Set(result.findings.map((f) => f.file + ':' + f.line)).size;
    const files = new Set(result.findings.map((f) => f.file)).size;
    return plural(result.findings.length, 'comment pointer does', 'comment pointers do') + ' not resolve ('
        + by + '), on ' + plural(onLines, 'line', 'lines') + ' in ' + plural(files, 'file', 'files') + ':';
}

function report(result) {
    if (!result) return 'fankeel comment-refs: nothing readable under this directory.';
    const out = ['fankeel comment-refs — ' + plural(result.sources, 'source file', 'source files')
        + ' read in ' + (result.ms / 1000).toFixed(2) + ' s'
        + (result.skipped ? ', ' + result.skipped + ' over 1 MB skipped' : '')];
    if (!result.findings.length) {
        out.push('', 'Every pointer in a comment resolves.');
        return out.join('\n');
    }
    out.push(...section(title(result), rows(result), Infinity));
    out.push('', 'Reported, not fixed: whoever next changes that code fixes the pointer, or ends');
    out.push('a deliberate historical one with "' + MARKER + '" on its line.');
    return out.join('\n');
}

// The same findings, as a section that another report appends. It is empty
// when there is nothing to say, so the caller's quiet output stays quiet.
function advisory(result) {
    if (!result || !result.findings.length) return '';
    return '\n' + section('comment-refs (advisory, does not fail this run): ' + title(result), rows(result), ADVISORY_ROWS).join('\n');
}

function parseArgs(argv) {
    const { values } = parseArgv({
        args: argv, strict: false, allowPositionals: true,
        options: { root: { type: 'string' }, quiet: { type: 'boolean' } },
    });
    return { root: resolveRoot(typeof values.root === 'string' ? values.root : undefined), quiet: Boolean(values.quiet) };
}

function main(argv) {
    const { root, quiet } = parseArgs(argv);
    const result = scan(root);
    const bad = !result || result.findings.length > 0;
    return { text: quiet && !bad ? '' : report(result), code: bad ? 1 : 0 };
}

if (require.main === module) {
    const { text, code } = main(process.argv.slice(2));
    if (text) process.stdout.write(text + '\n');
    process.exit(code);
}

module.exports = { scan, report, advisory, main, parseArgs, commentsOf, pointersIn, adrNumbers, MARKER };
```

4. Run it and watch it pass.

```sh
node --test tests/comment-refs.test.js
```

Expected: 8 pass, 0 fail.

5. Run it on this repository once to confirm it completes. Findings are expected and are not fixed here.

```sh
node scripts/comment-refs.js
```

The first line reads `fankeel comment-refs — <n> source files read in <s> s`. The exit code is 1 when there are findings.

6. Commit `scripts/comment-refs.js` and `tests/comment-refs.test.js`.

## Task 2: time it on Trovara, wire it by the result, tell the implementer

**Covers:** R24
**Components:** none

**Files:**
- Modify: `scripts/docs-check.js:593-608` — in `main()`, append `advisory(scan(root))` when the Trovara median is at most 2.00 s. Leave the file untouched otherwise.
- Modify: `scripts/docs-audit.js:1241-1277` — in `main()`'s sweep path, append `advisory(scan(root))` when the median is over 2.00 s. Leave the file untouched otherwise. Do not touch `defects()` or `sweep()`.
- Modify: `agents/fankeel-implementer.md:88-92` — in `## Comments`, add the sentence about fixing a pointer in a changed comment
- Read: `scripts/comment-refs.js` — `scan`, `advisory`, `MARKER`, from Task 1
- Read: `tests/docs-audit.test.js` — :718-790 parse `defects()` and `sweep()` out of the source. Both stay as they are.
- Read: `tests/agents.test.js` — :523-529, the implementer headings and phrases that must remain
- Test: `tests/comment-refs.test.js`

**Interfaces:**
- Consumes: `scan(root)`, `advisory(result) → string`, `MARKER` from Task 1
- Produces: none

**Dispatch:** implementer, sonnet — measures, then takes one of two written branches; transcription plus tests.

### Steps

1. Measure on Trovara: three runs of the scan, plus one timed run of the whole process. Read only; `--root` is the only place the Trovara path appears.

```sh
mkdir -p F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch
for i in 1 2 3; do node scripts/comment-refs.js --root F:/ymlab/SBIR/ProjectWorkspace/Trovara | head -1; done
time node scripts/comment-refs.js --root F:/ymlab/SBIR/ProjectWorkspace/Trovara > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/comment-refs-trovara.txt
grep -c '^  adr: ' F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/comment-refs-trovara.txt
grep -n 'adr: backend/src/modules/auth/service.py:213 ' F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/comment-refs-trovara.txt
node scripts/comment-refs.js | head -1
```

Take the median of the three `read in <s> s` figures. Before going on, confirm two things. First, the service.py:213 grep prints a line containing `ADR-0021`. Second, the adr count is about the same size as 127 (between 60 and 300). If either check fails, stop and return the output; do not wire anything.

2. Record the timing. Create the file `F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/comment-refs-timing.md` (a build artifact outside the repo) with this body, each value taken from Step 1:

```text
# comment-refs timing, Trovara (audit-16, R24)

- root: F:/ymlab/SBIR/ProjectWorkspace/Trovara (read-only)
- source files read: <from the header line>
- scan seconds, three runs: <a>, <b>, <c>; median <m>
- wall seconds, process start included, one run: <w>
- this repository's own scan: <n> files in <s> s
- adr rows: <count>; title line: <the line from the report that starts with the finding count>
- backend/src/modules/auth/service.py:213 ADR-0021: reported
- threshold 2.00 s on the median; wired into: docs-check (median <= 2.00) | docs-audit (median > 2.00)
```

3. Write the failing wiring test. If the median is at most 2.00 s, use branch A; otherwise use branch B. Do only one of them.

3A. If the median is at most 2.00 s, in `tests/comment-refs.test.js`, append:

```js
test('docs-check prints comment pointers and keeps its own exit code', () => {
  const { spawnSync } = require('node:child_process');
  const dir = tree({ 'lib/a.js': lines('// lib/gone.js', 'const x = 1;') });
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'docs-check.js'), '--root', dir], { encoding: 'utf8' });
  assert.match(r.stdout, /comment-refs \(advisory, does not fail this run\)/);
  assert.match(r.stdout, /^ {2}gone: lib\/a\.js:1 {2}names lib\/gone\.js$/m);
  assert.equal(r.status, 0, 'a comment pointer never fails docs-check');
});
```

3B. If the median is over 2.00 s, in `tests/comment-refs.test.js`, append:

```js
test('docs-audit prints comment pointers and keeps its own exit code', () => {
  const audit = require('../scripts/docs-audit.js');
  const dir = tree({ 'lib/a.js': lines('// lib/gone.js', 'const x = 1;') });
  const now = Date.now();
  const r = audit.main(['--root', dir], now);
  assert.match(r.text, /comment-refs \(advisory, does not fail this run\)/);
  assert.match(r.text, /^ {2}gone: lib\/a\.js:1 {2}names lib\/gone\.js$/m);
  assert.equal(r.code, audit.defects(audit.sweep(dir, audit.DEFAULT_SINCE, now)) > 0 ? 1 : 0, 'a comment pointer never fails docs-audit');
});
```

Whichever branch you took, in `tests/comment-refs.test.js` also append:

```js
test('the implementer is told the same marker the script reads', () => {
  const impl = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-implementer.md'), 'utf8');
  const comments = impl.split(/\r?\n## Comments\r?\n/)[1].split(/\r?\n## /)[0];
  assert.ok(comments.includes(refs.MARKER), '## Comments names ' + refs.MARKER);
  assert.match(comments, /comment-refs\.js/);
});
```

4. Run it and watch it fail.

```sh
node --test tests/comment-refs.test.js
```

Expected: the wiring test fails on `comment-refs (advisory`, and the implementer test fails on `## Comments names comment-refs: history`.

5. Write the wiring for the same branch.

5A. If the median is at most 2.00 s, in `scripts/docs-check.js`, in `main()`, replace the line `const text = report(result) + (tier ? '\n\n' + tier.line : '');` with:

```js
    // audit-16 / R24: pointers in source comments. On Trovara the scan stayed
    // within the 2 s that a check run before every land may add (the figure is
    // on TODO audit-16). Printed and never counted in `bad`, because the fix
    // is the next edit to that code, not this land.
    const commentRefs = result && !roles.length ? require('./comment-refs.js') : null;
    const comments = commentRefs ? commentRefs.advisory(commentRefs.scan(root)) : '';
    const text = report(result) + comments + (tier ? '\n\n' + tier.line : '');
```

5B. If the median is over 2.00 s, in `scripts/docs-audit.js`, in `main()`, replace the line `const text = report(r);` (the one directly after `const bad = defects(r) > 0;`) with:

```js
    // audit-16 / R24: pointers in source comments. On Trovara the scan took
    // more than the 2 s that a check run before every land may add (the figure
    // is on TODO audit-16), so the fortnightly sweep carries it. Printed and
    // never part of defects(): the fix is the next edit to that code.
    const commentRefs = r ? require('./comment-refs.js') : null;
    const text = report(r) + (commentRefs ? commentRefs.advisory(commentRefs.scan(root)) : '');
```

6. Tell the implementer. In `agents/fankeel-implementer.md`, under `## Comments`, replace the paragraph (lines 90-92) with:

```md
Only where the code cannot say it: why it is this way, which incident or limit
it guards against. No comment restating what the code does. No comment or
docstring added to code you did not change. A comment you change that points
somewhere, whether a path, a `path:line` or an ADR number, must point at
something that is there when you return. Fix the pointer, or end that line
with `comment-refs: history` when the reference is deliberately historical.
`<plugin>/scripts/comment-refs.js` lists the broken ones.
```

7. Run it and watch it pass, together with the suites that read docs-check's and docs-audit's output and the implementer file.

```sh
node --test tests/comment-refs.test.js tests/docs.test.js tests/docs-check.test.js tests/docs-audit.test.js tests/agents.test.js
```

Expected: 0 fail.

8. Commit `scripts/docs-check.js` or `scripts/docs-audit.js` (whichever branch you took), `agents/fankeel-implementer.md` and `tests/comment-refs.test.js`. Name the branch and the median in the commit body. The timing file is under `.fankeel/build/`, is not committed, and land copies its figure onto audit-16 with `todo.js amend`.

## Coverage

| R | promise | task |
|---|---|---|
| R24 | 照 docs/90-agent/todo/audit-16.md 新增 `scripts/comment-refs.js`：從 .py、.ts、.tsx、.js 的註解抽出 repo 內路徑、ADR 編號、`path:line` 指標，回報目標不存在與行號超出檔尾的；外部 URL 不查；行內豁免標記放過刻意的歷史引用；只回報，不改檔。重述型註解不列…跑的時機照耗時定…2 秒內併進 `scripts/docs-check.js` 每次 land 前跑，超過就只在 `scripts/docs-audit.js` 的定期 sweep 跑，量到的秒數寫進 `.fankeel/build/task-20261129T142248/comment-refs-timing.md`…`agents/fankeel-implementer.md` 第 88 行旁補「改到含指標的註解時順手修斷鏈」。 | Task 1 (script, marker, tests); Task 2 (Trovara timing, wiring, implementer line); the `todo.js amend` and the user's `--user` sentence are land's |
