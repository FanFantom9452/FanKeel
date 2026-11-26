'use strict';

const { execFileSync } = require('node:child_process');
const path = require('node:path');

// scripts/lenses.js's classifier: which of build's and verify's two extra
// reviewer lenses — agents/fankeel-reviewer.md's `## Silent failure` and
// `## Comment` — an added line in a diff is worth dispatching the reviewer
// for. Read only the lines a diff adds: a `-` line is code already gone, and
// firing a lens on a deletion would send the reviewer looking at the wrong
// half of the change.
//
// `catch`, `except`, `.catch(` and `||` are the silent-failure lens's own
// four patterns (docs/99-archive/2026-09-27-registry-lenses-design.md
// §5); a line opening with `//`, `#`, `/*` or `*` is a comment line, for the
// comment lens. Neither lens is the reviewer's judgement — it still reads
// the line in context and decides whether the catch actually swallows
// something or the comment actually disagrees with the code beside it; this
// only decides which of the two lenses is worth sending it with.

const SILENT_FAILURE = /\bcatch\b|\bexcept\b|\.catch\(|\|\|/;
const COMMENT = /^(\/\/|#|\/\*|\*)/;

// Added lines only, unmarked: a unified diff's leading `+` stripped, and the
// `+++ b/<path>` file header — which also starts with `+` — left out.
function addedLines(diffText) {
    const out = [];
    for (const raw of String(diffText).split(/\r?\n/)) {
        if (!raw.startsWith('+') || raw.startsWith('+++')) continue;
        const line = raw.slice(1);
        if (line.trim()) out.push(line);
    }
    return out;
}

function lensesFor(diffText) {
    let silent = false;
    let comment = false;
    for (const line of addedLines(diffText)) {
        if (!silent && SILENT_FAILURE.test(line)) silent = true;
        if (!comment && COMMENT.test(line.trim())) comment = true;
        if (silent && comment) break;
    }
    const out = [];
    if (silent) out.push('silent-failure');
    if (comment) out.push('comment');
    return out;
}

// blast-radius, the third lens and the only one that is not a regex over a
// diff: how many files require or import each file the range changed. A file
// many others lean on can break a caller the diff never shows, so past the
// profile's `verify.blast` the callers go in the adversary's brief to be read.
// Only a relative specifier counts, resolved against the caller's own
// directory: two files named core.js do not count each other, and
// `require('node:path')` is nobody's caller.
const SOURCE = ['*.js', '*.cjs', '*.mjs', '*.ts', '*.tsx'];
const SOURCE_EXT = /\.(js|cjs|mjs|ts|tsx)$/;
const SPECIFIER = /(?:require\(|\bfrom\s+|\bimport\s*\(?\s*)['"](\.[^'"]*)['"]/g;

function escapeRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function callersOf(root, file) {
    const target = file.replace(SOURCE_EXT, '');
    const stem = path.posix.basename(target);
    let out;
    try {
        out = execFileSync('git', ['grep', '-nIE', '(require|from|import)[^\'"]*[\'"]\\.[^\'"]*' + escapeRe(stem) + '([.][a-z]+)?[\'"]', '--', ...SOURCE], { windowsHide: true, cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
        // git grep exits 1 when nothing matched: no callers, not a failure.
        if (e.status === 1) return [];
        throw e;
    }
    const found = new Set();
    for (const row of out.split(/\r?\n/)) {
        const m = /^([^:]+):\d+:(.*)$/.exec(row);
        if (!m || m[1] === file) continue;
        for (const spec of m[2].matchAll(SPECIFIER)) {
            const at = path.posix.join(path.posix.dirname(m[1]), spec[1]).replace(SOURCE_EXT, '');
            if (at === target || at === path.posix.join(target, 'index')) found.add(m[1]);
        }
    }
    return [...found].sort();
}

// `threshold` is a number (fire at that many callers or more) or 'off'.
function blastFor(root, files, threshold) {
    if (threshold === 'off') return [];
    const out = [];
    for (const file of files) {
        if (!SOURCE_EXT.test(file)) continue;
        const callers = callersOf(root, file);
        if (callers.length >= threshold) out.push({ file, callers });
    }
    return out;
}

// Suppression comments — docs/99-archive/2026-11-16-task-check-design.md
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
//   ban-row    yes       a row gone from `bans` in .fankeel/suite.json that
//                        `retired` gives no reason for — whether or not the
//                        task names the file (droppedBans; suite.js --task)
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

// verify-11.md:22: `bans` in .fankeel/suite.json is scripts/ban-check.js's
// table, and a row taken out of it is a check switched off. droppedBans reads
// the file's text at a range's two ends: a pattern in `bans` before and not
// after is a `ban-row` block, unless the after side carries { pattern, reason }
// for it under `retired` with a reason that is not blank — then it is listed
// as `named`, reason and all. No file before has no rows to drop; a file
// deleted, or not parsing, after has kept none. A row whose `allow` grew is
// graded only as `config`, by suppressionsFor.
function droppedBans(beforeText, afterText) {
    const read = (text) => {
        if (typeof text !== 'string') return null;
        try {
            const raw = JSON.parse(text);
            return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
        } catch (e) {
            return {};
        }
    };
    const rows = (raw, key) => (Array.isArray(raw[key]) ? raw[key].filter((r) => r && typeof r.pattern === 'string' && r.pattern) : []);
    const out = { block: [], list: [] };
    const was = read(beforeText);
    if (!was) return out;
    const now = read(afterText) || {};
    const kept = new Set(rows(now, 'bans').map((r) => r.pattern));
    const why = new Map(rows(now, 'retired').filter((r) => typeof r.reason === 'string' && r.reason.trim()).map((r) => [r.pattern, r.reason.trim()]));
    for (const r of rows(was, 'bans')) {
        if (kept.has(r.pattern)) continue;
        if (why.has(r.pattern)) out.list.push({ file: SUITE_FILE, line: 0, kind: 'named', rule: r.pattern, reason: why.get(r.pattern) });
        else out.block.push({ file: SUITE_FILE, line: 0, kind: 'ban-row', rule: r.pattern, reason: null });
    }
    return out;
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

// The `## Suppressions` lines scripts/lenses.js prints, one per hit, block
// before list: `block <file>:<line> <kind> <rule or -> — <reason or ->` and
// `list <file>:<line> <rule> — <reason>`.
function suppressionLines(found) {
    const out = [];
    for (const h of found.block) out.push('block ' + h.file + ':' + h.line + ' ' + h.kind + ' ' + (h.rule || '-') + ' — ' + (h.reason || '-'));
    for (const h of found.list) out.push('list ' + h.file + ':' + h.line + ' ' + h.rule + ' — ' + h.reason);
    return out;
}

module.exports = { lensesFor, addedLines, callersOf, blastFor, suppressionsFor, suppressionLines, droppedBans };
