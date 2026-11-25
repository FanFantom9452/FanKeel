#!/usr/bin/env node
'use strict';

// A reader's return, its `path:line` citations checked against the tree.
// docs/90-agent/todo/reader-1.md: the reader's prompt asks it to open every
// line it cites, and nothing checked that it had. A citation is checked three
// ways: the line is inside the file as it was at the citation's sha, the quote
// right after it is on that line, and that line still reads the same in the
// tree --at names. What this cannot catch is a real line that does not support
// the conclusion drawn from it; that is still read by a person.
//
//   node scripts/cite-check.js [--root <repo>] [--sha <rev>] [--at <rev>] <file | ->
//   node scripts/cite-check.js --retro <file | -> (--bundle <path> [--part <rel>] | --transcript <jsonl>)
//
// --sha is the commit for a citation that carries no `@sha` of its own; --at
// is the tree "now" means, the working tree by default. Exit 0 when every
// citation matches, 1 when one does not, 2 on a usage error.
//
// --retro (retro-3, judgement 2026-11-25-claude-cookbook-borrow.md:107): a
// retro's `evidence: turn <n> — "…"` lines, each quote looked for in turn n of
// the bundle part (the first, the main transcript, by default) or raw
// transcript, numbered as `conversation.js --tools --format jsonl` prints them.

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { resolveRef, quoteBeside } = require('../lib/refs.js');

const USAGE = 'usage: cite-check.js [--root <repo>] [--sha <rev>] [--at <rev>] <file | ->\n'
    + '       cite-check.js --retro <file | -> (--bundle <path> [--part <rel>] | --transcript <jsonl>)';
const FLAGS = { '--root': 'root', '--sha': 'sha', '--at': 'at', '--retro': 'retro', '--bundle': 'bundle', '--part': 'part', '--transcript': 'transcript' };
// A relative path ending in a file name with an extension, then :line or
// :line-line. Never right after a word character, a slash, a backslash, a
// colon, a dot, `~`, `<`, `>`, `@` or a hyphen, so the tail of an absolute
// path, a URL or a `<path>` placeholder is not read as a citation of this
// tree. Never followed by a third number either: `x.md:2026-10-16` is
// a date written after the file, not lines 2026 to 10.
const CITE = /(?<![\w/\\:.~<>@-])((?:\.\/)?(?:[\w.-]+\/)*[\w-][\w.-]*\.[A-Za-z]\w*):(\d+)(?:[-–](\d+))?(?!\d|[-–]\d)/g;
const SHA = /^[ \t]*@([0-9a-f]{7,40})\b/;
// The quote counts only when it is the next thing after the citation and its
// sha; a code span later in the sentence is the reader's prose, not evidence.
const QUOTE_NEXT = /^[ \t]*(?:[—–:-][ \t]*)?`/;

const short = (s) => s.slice(0, 7);
const flat = (s) => s.replace(/\s+/g, ' ').trim();

// A quote sits in a code span, so it cannot carry the line's own backticks,
// and readers elide a long line with `…`. Each elided piece has to be on the
// lines, in order.
function quoted(span, quote) {
    const hay = flat(span.join(' ').replace(/`/g, ''));
    let from = 0;
    for (const piece of quote.split('…').map(flat).filter(Boolean)) {
        const i = hay.indexOf(piece, from);
        if (i === -1) return false;
        from = i + piece.length;
    }
    return true;
}

function lines(text) {
    const out = text.split(/\r?\n/);
    if (out.length && out[out.length - 1] === '') out.pop();
    return out;
}

function git(root, args) {
    try {
        return execFileSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch (e) {
        return null;
    }
}

function findCites(text) {
    const out = [];
    const seen = new Set();
    const re = new RegExp(CITE.source, 'g');
    let m;
    while ((m = re.exec(text)) !== null) {
        const file = path.posix.normalize(m[1]);
        if (file.startsWith('..')) continue;
        const line = Number(m[2]);
        const end = m[3] ? Number(m[3]) : line;
        let at = m.index + m[0].length;
        if (text[m.index - 1] === '`' && text[at] === '`') at += 1;
        const s = SHA.exec(text.slice(at));
        let sha = null;
        if (s) {
            sha = s[1];
            at += s[0].length;
        }
        const quote = QUOTE_NEXT.test(text.slice(at)) ? quoteBeside(text, at) : null;
        const label = file + ':' + line + (end !== line ? '-' + end : '');
        const key = [label, sha, quote].join('\n');
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ path: file, line, end, sha, quote, label });
    }
    return out;
}

function checkReport(text, opts) {
    const o = opts || {};
    const root = o.root || process.cwd();
    const fallback = o.sha || null;
    const now = o.at || null;
    const shown = new Map();
    const show = (rev, file) => {
        const k = rev + ':' + file;
        if (!shown.has(k)) shown.set(k, git(root, ['show', k]));
        return shown.get(k);
    };
    const commits = new Map();
    const isCommit = (rev) => {
        if (!commits.has(rev)) commits.set(rev, git(root, ['cat-file', '-e', rev + '^{commit}']) !== null);
        return commits.get(rev);
    };
    const disk = (file) => {
        const rel = resolveRef(root, '', file);
        if (!rel) return null;
        try {
            return fs.readFileSync(path.join(root, rel), 'utf8');
        } catch (e) {
            return null;
        }
    };
    // Readers shorten a path once its folder is named (`todo/x.md` for
    // docs/90-agent/todo/x.md); the file whose path ends in those whole
    // segments is meant, when exactly one does.
    const trees = new Map();
    const tail = (rev, file) => {
        const k = rev || '';
        if (!trees.has(k)) trees.set(k, (git(root, rev ? ['ls-tree', '-r', '-z', '--name-only', rev] : ['ls-files', '-z']) || '').split('\0'));
        const hits = trees.get(k).filter((f) => f.endsWith('/' + file));
        return hits.length === 1 ? hits[0] : null;
    };
    if (now && !isCommit(now)) throw new Error('--at is not a commit here: ' + now);
    const results = [];
    for (const cite of findCites(text)) {
        const sha = cite.sha || fallback;
        const r = { cite, sha, why: null };
        if (sha && !isCommit(sha)) {
            r.why = 'unknown commit ' + sha;
            results.push(r);
            continue;
        }
        const read = (f) => (sha ? show(sha, f) : disk(f));
        let file = cite.path;
        let then = read(file);
        if (then === null && file.includes('/')) {
            const full = tail(sha, file);
            if (full) {
                file = full;
                then = read(file);
            }
        }
        if (then === null) {
            // A bare name that is no file here is a word in the prose, not a citation.
            if (!cite.path.includes('/')) continue;
            r.why = 'no such file' + (sha ? ' at ' + short(sha) : '');
            results.push(r);
            continue;
        }
        const was = lines(then);
        const span = was.slice(cite.line - 1, cite.end);
        if (cite.line < 1 || cite.end < cite.line || cite.end > was.length) {
            r.why = 'past end of file: ' + file + ' has ' + was.length + ' lines';
        } else if (cite.quote && !quoted(span, cite.quote)) {
            r.why = 'quote not on ' + (cite.end !== cite.line ? 'lines ' : 'line ') + cite.label.split(':').pop() + ': `' + cite.quote + '`';
        } else if (sha) {
            const cur = now ? show(now, file) : disk(file);
            if (cur === null) r.why = 'deleted since ' + short(sha);
            else {
                const later = lines(cur).slice(cite.line - 1, cite.end);
                if (later.join('\n') !== span.join('\n')) {
                    r.why = 'changed since ' + short(sha) + ': line ' + cite.line + ' now reads `' + flat(later[0] || '') + '`';
                }
            }
        }
        results.push(r);
    }
    return results;
}

function format(results) {
    const bad = results.filter((r) => r.why);
    const out = ['cite-check: ' + results.length + ' citations, ' + (results.length - bad.length) + ' match, ' + bad.length + ' do not'];
    for (const r of bad) out.push('  ' + r.cite.label + (r.sha ? ' @' + short(r.sha) : '') + ' — ' + r.why);
    return out.join('\n') + '\n';
}

// The turns conversation.js prints with --tools for the same part
// (scripts/conversation.js:86-117), in the same order: turn n is index n - 1.
function turnsFrom(o) {
    const { turnsOf } = require('../lib/conversation.js');
    if (o.bundle) {
        const { head, parts } = require('../lib/bundle.js').unpack(fs.readFileSync(o.bundle));
        const rel = o.part || head.files[0];
        if (!parts.has(rel)) throw new Error('no part ' + rel + ' in ' + o.bundle);
        return turnsOf(parts.get(rel), { tools: true, sidechain: /(^|\/)subagents\//.test(rel) }).turns;
    }
    const entries = require('../lib/usage.js').entriesOf(o.transcript);
    if (!entries) throw new Error('cannot read ' + o.transcript);
    return turnsOf(entries, { tools: true }).turns;
}

// agents/fankeel-retro.md: `evidence: turn <n> — "<quote>" · facet: <facet>`.
// A line citing a turn by number alone (one that held a secret) has no quote
// to check and is not counted.
const EVIDENCE = /^\s*evidence:\s*turn\s+(\d+)\s*[—–-]\s*"(.*)"\s*(?:·.*)?$/;
const tidy = (s) => String(s).replace(/[“”]/g, '"').replace(/[‘’]/g, "'");

function checkRetro(text, turns) {
    const said = turns.map((t) => tidy(t.text || ''));
    const has = (k, quote) => k >= 0 && k < said.length && quoted([said[k]], quote);
    const out = [];
    text.split(/\r?\n/).forEach((l, i) => {
        const m = EVIDENCE.exec(l);
        if (!m) return;
        const turn = Number(m[1]);
        const quote = tidy(m[2]);
        const r = { line: i + 1, turn, quote: m[2], why: null };
        if (!flat(quote.replace(/…/g, ''))) r.why = 'empty quote';
        else if (!has(turn - 1, quote)) {
            const k = said.findIndex((s, j) => has(j, quote));
            r.why = k === -1 ? 'in no turn' : 'in turn ' + (k + 1) + ', not ' + turn;
        }
        out.push(r);
    });
    return out;
}

function formatRetro(results) {
    const bad = results.filter((r) => r.why);
    const out = ['cite-check: ' + results.length + ' evidence lines, ' + (results.length - bad.length) + ' match, ' + bad.length + ' do not'];
    for (const r of bad) out.push('  line ' + r.line + ' turn ' + r.turn + ' — ' + r.why + ': "' + r.quote + '"');
    return out.join('\n') + '\n';
}

function parseArgs(argv) {
    const out = { root: process.cwd(), sha: null, at: null, file: null, retro: null, bundle: null, part: null, transcript: null };
    for (let i = 0; i < argv.length; i++) {
        const key = FLAGS[argv[i]];
        if (key) {
            if (i + 1 >= argv.length) return { error: USAGE };
            out[key] = argv[++i];
        } else if (out.file === null && (argv[i] === '-' || !argv[i].startsWith('-'))) {
            out.file = argv[i];
        } else {
            return { error: USAGE };
        }
    }
    if (out.retro !== null) {
        if (out.file !== null || (out.bundle === null) === (out.transcript === null)) return { error: USAGE };
        if (out.part !== null && out.bundle === null) return { error: USAGE };
        return out;
    }
    if (out.file === null || out.bundle !== null || out.transcript !== null || out.part !== null) return { error: USAGE };
    // Handed to git as the front of an argument: one starting with `-` would be read as an option.
    for (const k of ['sha', 'at']) {
        if (out[k] !== null && out[k].startsWith('-')) return { error: '--' + k + ' is a commit, not an option: ' + out[k] };
    }
    return out;
}

function main(argv) {
    const args = parseArgs(argv);
    if (args.error) {
        process.stderr.write(args.error + '\n');
        return 2;
    }
    const source = args.retro !== null ? args.retro : args.file;
    let text;
    try {
        text = fs.readFileSync(source === '-' ? 0 : source, 'utf8');
    } catch (e) {
        process.stderr.write('cannot read ' + source + ': ' + e.message + '\n');
        return 2;
    }
    let results;
    try {
        results = args.retro !== null ? checkRetro(text, turnsFrom(args)) : checkReport(text, args);
    } catch (e) {
        process.stderr.write(e.message + '\n');
        return 2;
    }
    process.stdout.write(args.retro !== null ? formatRetro(results) : format(results));
    return results.some((r) => r.why) ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { findCites, checkReport, format, parseArgs, turnsFrom, checkRetro };
