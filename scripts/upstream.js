#!/usr/bin/env node
'use strict';
// scripts/upstream.js: the CLI over lib/upstream.js (TODO handoff-5).
//   sources    the judgements and 使用者原話 a task's TODO points at
//   negations  the prohibitions upstream that a product never mentions
//   brief      the cold reader's prompt, written to --out
//   tally      the count of that reader's reply, and the cites that miss
// Every printed line is the shape docs/90-agent/plans/2026-11-24-handoff-upstream-index.md
// lists under 共用介面; stages and skills read them as they are.
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const upstream = require('../lib/upstream.js');

const USAGE = [
    'usage: upstream.js sources (--todo <id>... | --session <id>) [--root <dir>]',
    '       | negations --upstream <file>[:<from>-<to>]... --product <file> [--root <dir>]',
    '       | brief --upstream <file>[:<from>-<to>]... --product <file> --out <path> [--root <dir>]',
    '       | tally <reply-file> --upstream <file>[:<from>-<to>]... [--root <dir>]',
].join('\n');

const OPTIONS = {
    root: { type: 'string' },
    todo: { type: 'string', multiple: true },
    session: { type: 'string' },
    upstream: { type: 'string', multiple: true },
    product: { type: 'string' },
    out: { type: 'string' },
};

// The path as it is printed: relative to the root when inside it, posix.
function relOf(root, f) {
    const abs = path.resolve(root, f);
    const rel = path.relative(root, abs);
    return (rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? rel : abs).split(path.sep).join('/');
}

// `<file>` or `<file>:<from>-<to>` — the second is the `words` span
// `sources` prints, so a TODO's 使用者原話 goes in without the rest of it.
// Only a trailing `:<digits>-<digits>` is a span, so `C:/…` stays a path.
function argOf(value) {
    const m = /^(.+):(\d+)-(\d+)$/.exec(value);
    if (!m) return { path: value, from: null, to: null };
    const from = Number(m[2]);
    const to = Number(m[3]);
    if (from < 1 || to < from) throw new Error(value + ': the span needs 1 <= from <= to');
    return { path: m[1], from, to };
}

const shown = (root, a) => relOf(root, a.path) + (a.from == null ? '' : ':' + a.from + '-' + a.to);

function loaded(root, args) {
    return args.map((a) => {
        const text = fs.readFileSync(path.resolve(root, a.path), 'utf8');
        const u = { file: relOf(root, a.path), text, number: upstream.judgementNumber(text) };
        if (a.from != null) Object.assign(u, { from: a.from, to: a.to });
        return u;
    });
}

function main(argv) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, options: OPTIONS });
    } catch (e) {
        return { text: 'fankeel upstream: ' + e.message + '\n' + USAGE, code: 1 };
    }
    const { values, positionals } = parsed;
    const root = registry.resolveRoot(values.root);
    const [cmd, arg] = positionals;
    const usage = { text: USAGE, code: 1 };
    try {
        const ups = (values.upstream || []).map(argOf);
        if (cmd === 'sources') {
            let ids = values.todo || [];
            if (!ids.length) {
                if (!values.session) return usage;
                const data = registry.readSession(root, values.session);
                ids = data ? registry.todosOf(data) : [];
            }
            const s = upstream.sources(root, ids);
            // A TODO is an index, not upstream: with no judgement and no
            // 使用者原話 there is nothing to check against.
            if (!s.judgements.length && !s.words.length) return { text: 'upstream: none', code: 0 };
            const lines = s.judgements.map((j) => 'judgement ' + j.file + ' ' + (j.number == null ? '-' : j.number))
                .concat(s.words.map((w) => 'words ' + w.file + ':' + w.from + '-' + w.to))
                .concat(s.index.map((t) => 'index ' + t.file));
            return { text: lines.join('\n'), code: 0 };
        }
        if (cmd === 'negations') {
            if (!ups.length || !values.product) return usage;
            const product = fs.readFileSync(path.resolve(root, values.product), 'utf8');
            const found = upstream.negations(loaded(root, ups), product);
            if (!found.length) return { text: 'negations: clean', code: 0 };
            return { text: found.map((f) => 'MISSING: ' + f.file + ':' + f.line + ' 「' + f.keyword + '」').join('\n'), code: 1 };
        }
        if (cmd === 'brief') {
            if (!ups.length || !values.product || !values.out) return usage;
            for (const f of ups.map((a) => a.path).concat(values.product)) {
                if (!fs.existsSync(path.resolve(root, f))) return { text: 'fankeel upstream: ' + f + ' not found', code: 1 };
            }
            const out = path.resolve(root, values.out);
            fs.mkdirSync(path.dirname(out), { recursive: true });
            fs.writeFileSync(out, upstream.brief(ups.map((a) => shown(root, a)), relOf(root, values.product)));
            return { text: 'brief: ' + values.out, code: 0 };
        }
        if (cmd === 'tally') {
            if (!arg || !ups.length) return usage;
            const t = upstream.tally(fs.readFileSync(path.resolve(root, arg), 'utf8'), loaded(root, ups));
            const lines = t.badCite.map((l) => 'bad cite: ' + l.trim());
            lines.push('cold read: ' + t.missing + ' MISSING, ' + t.changed + ' CHANGED, ' + t.badCite.length + ' bad cite');
            return { text: lines.join('\n'), code: t.missing || t.changed || t.badCite.length ? 1 : 0 };
        }
    } catch (e) {
        return { text: 'fankeel upstream: ' + e.message, code: 1 };
    }
    return usage;
}

if (require.main === module) {
    const { text, code } = main(process.argv.slice(2));
    process.stdout.write(text + '\n');
    process.exit(code);
}
