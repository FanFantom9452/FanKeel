#!/usr/bin/env node
'use strict';
// verify-11 (judgement docs/90-agent/judgements/2026-11-25-slop-four-slogans.md
// §7): a correction about how code is written becomes a row of a table, not
// another sentence of rules. Each row is a literal text matched line by line,
// the paths it is allowed in, what to write instead, and what happened that
// put it there. Zero dependencies, so any project can run it as a task-tier
// entry ({ dir, run }, lib/suite.js) — a hit exits 1, and the tier judges a
// table red from the start by its line count, so one line per hit and no other.
//
//   node scripts/ban-check.js [--table <file>] [--root <dir>]
//
// The table is `bans` in <root>/.fankeel/suite.json — a file lib/lenses.js
// grades as check config, so a range that drops a row without naming the file
// is blocked — or --table <file>, holding { bans: [...] } or a bare array.
// A row: { "pattern": "writeSession(", "allow": ["lib/registry.js", "tests/"],
// "instead": "...", "incident": "..." }; `allow` is exact paths or prefixes
// ending in `/`. Scanned: the tracked files (git ls-files) with a code
// extension. Exit 0 no hit, 1 any hit, 2 the table or an argument is wrong.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const CODE = /\.(?:[cm]?js|jsx|tsx?|py)$/;
const FIELDS = ['pattern', 'instead', 'incident'];

// { rows } or { error }: a row with no instead or no incident is refused
// (verify-11 完成條件 4) — a ban with no reason is a rule nobody can weigh.
function readTable(root, file) {
    const at = file ? path.resolve(root, file) : path.join(root, '.fankeel', 'suite.json');
    let raw;
    try {
        raw = JSON.parse(fs.readFileSync(at, 'utf8'));
    } catch (e) {
        return { error: (e.code === 'ENOENT' ? 'no table at ' : 'the table does not parse: ') + at };
    }
    const rows = Array.isArray(raw) ? raw : raw && raw.bans;
    if (!Array.isArray(rows)) return { error: at + ' has no bans array' };
    const errors = [];
    rows.forEach((r, i) => {
        const name = r && typeof r.pattern === 'string' && r.pattern ? r.pattern : '#' + i;
        for (const f of FIELDS) {
            if (!r || typeof r[f] !== 'string' || !r[f].trim()) {
                errors.push('row ' + i + ' (' + name + ') has no ' + f + ' — every row says what to write instead and what happened');
            }
        }
        if (r && r.allow !== undefined && (!Array.isArray(r.allow) || r.allow.some((a) => typeof a !== 'string' || !a))) {
            errors.push('row ' + i + ' (' + name + '): allow is a list of paths');
        }
    });
    if (errors.length) return { error: errors.join('\n') };
    return {
        rows: rows.map((r) => ({
            pattern: r.pattern,
            allow: (r.allow || []).map((a) => a.replace(/\\/g, '/').replace(/^\.\//, '')),
            instead: r.instead.trim(),
            incident: r.incident.trim(),
        })),
    };
}

const allowed = (file, allow) => allow.some((a) => (a.endsWith('/') ? file.startsWith(a) : file === a));

function tracked(root) {
    const out = execFileSync('git', ['-c', 'core.quotepath=false', 'ls-files', '-z'], {
        cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out.split('\0').filter((f) => f && CODE.test(f));
}

// Every hit, file by file in git's order and line by line: { file, line, row }.
function scan(root, rows) {
    const hits = [];
    for (const file of tracked(root)) {
        const live = rows.filter((r) => !allowed(file, r.allow));
        if (!live.length) continue;
        let text;
        try {
            text = fs.readFileSync(path.join(root, file), 'utf8');
        } catch (e) {
            continue; // tracked but deleted in the working tree: nothing to read
        }
        if (!live.some((r) => text.includes(r.pattern))) continue;
        text.split(/\r?\n/).forEach((line, i) => {
            for (const r of live) if (line.includes(r.pattern)) hits.push({ file, line: i + 1, row: r });
        });
    }
    return hits;
}

function main(argv) {
    const opts = { table: null, root: process.cwd() };
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--table' && argv[i + 1]) opts.table = argv[++i];
        else if (argv[i] === '--root' && argv[i + 1]) opts.root = path.resolve(argv[++i]);
        else return { text: 'ban-check: unknown argument ' + argv[i] + ' — usage: ban-check.js [--table <file>] [--root <dir>]', code: 2 };
    }
    const t = readTable(opts.root, opts.table);
    if (t.error) return { text: t.error.split('\n').map((l) => 'ban-check: ' + l).join('\n'), code: 2 };
    let hits;
    try {
        hits = scan(opts.root, t.rows);
    } catch (e) {
        return { text: 'ban-check: git ls-files failed in ' + opts.root, code: 2 };
    }
    return { text: hits.map((h) => h.file + ':' + h.line + ': ' + h.row.pattern + ' — ' + h.row.instead).join('\n'), code: hits.length ? 1 : 0 };
}

if (require.main === module) {
    const r = main(process.argv.slice(2));
    if (r.text) (r.code === 2 ? process.stderr : process.stdout).write(r.text + '\n');
    process.exitCode = r.code;
}

module.exports = { main, readTable, scan };
