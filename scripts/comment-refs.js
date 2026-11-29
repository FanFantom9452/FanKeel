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
