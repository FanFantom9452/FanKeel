#!/usr/bin/env node
'use strict';

// Archive a landed plan, or its design, and say on the page that it is what
// shipped.
//
//   node archive.js [--root <dir>] <page.md>...
//   node archive.js [--root <dir>] refs <page.md>...            who still points at each page; changes nothing
//   node archive.js [--root <dir>] refs --cited <page.md>...    then move or remove each by what points at it
//
// Land used to move the file and nothing else, so an archived plan kept
// `status: design-intent` — six pages on 2026-09-23 — and `docs-audit.js`,
// which skips every archived page by role, never looked again. The write is
// what was wrong, not the read. docs/archive/2026-09-23-needs-a-decision-batch-design.md §2.

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { parseArgs: parseArgv } = require('node:util');
const docs = require('../lib/docs.js');
const { resolveRoot } = require('../lib/registry.js');

const FRONT = /^---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/;
const STATUS = /^status:[ \t]*design-intent(?=[ \t]*\r?$)/m;

// `status: design-intent` becomes `status: current` inside the opening
// frontmatter and nowhere else; a line ending is left as it was found.
function flipStatus(text) {
    const m = FRONT.exec(text);
    if (!m) return { text, flipped: false };
    const head = m[0];
    const line = STATUS.exec(head);
    if (!line) return { text, flipped: false };
    const next = head.slice(0, line.index) + 'status: current' + head.slice(line.index + line[0].length);
    return { text: next + text.slice(head.length), flipped: true };
}

function archiveDir(root) {
    const { tree } = docs.read(root);
    const bucket = tree ? tree.buckets.find((b) => b.role === 'archive') : null;
    return bucket ? bucket.path : null;
}

const git = (root, args) => execFileSync('git', args, { windowsHide: true, cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });

function check(root, rel, dir) {
    const from = String(rel).replace(/\\/g, '/').replace(/^\.\//, '');
    if (!fs.existsSync(path.join(root, from))) return { error: from + ' is not there' };
    // archive-1: `git mv` on a file git does not know prints a stack; say what to do instead.
    // Staged counts as known, so the answer is `git add`, not necessarily a commit.
    try {
        git(root, ['ls-files', '--error-unmatch', '--', from]);
    } catch (e) {
        // Only exit 1 means "not in the index"; not-a-repo (128) or git missing says nothing about tracking.
        if (e.status === 1) return { error: from + ' is not tracked by git — git add or commit this plan first' };
        const why = String((e.stderr && e.stderr.toString().trim()) || e.message).split('\n')[0];
        return { error: from + ': git could not tell whether it is tracked — ' + why };
    }
    if (from.startsWith(dir + '/')) return { error: from + ' is already under ' + dir };
    const to = dir + '/' + path.posix.basename(from);
    if (fs.existsSync(path.join(root, to))) return { error: to + ' already exists' };
    return { from, to };
}

function archive(root, rel, dir) {
    const plan = check(root, rel, dir);
    if (plan.error) return plan;
    git(root, ['mv', '--', plan.from, plan.to]);
    // After the move, not before: `git mv` stages the blob it found, so an
    // edit made first stays in the working tree and never reaches the index.
    const file = path.join(root, plan.to);
    const { text, flipped } = flipStatus(fs.readFileSync(file, 'utf8'));
    if (flipped) {
        fs.writeFileSync(file, text);
        git(root, ['add', '--', plan.to]);
    }
    return { from: plan.from, to: plan.to, flipped };
}

const slash = (p) => String(p).replace(/\\/g, '/').replace(/^\.\//, '');

// Every tracked line containing `term`, as { file, line, text }. git grep
// exits 1 for no match, which is an answer here, not a failure.
function grepLines(root, term) {
    let out;
    try {
        out = git(root, ['-c', 'core.quotepath=false', 'grep', '-n', '-F', '-e', term]).toString('utf8');
    } catch (e) {
        if (e.status === 1) return [];
        throw e;
    }
    return out.split(/\r?\n/).filter(Boolean).map((l) => {
        const m = /^(.+?):(\d+):(.*)$/.exec(l);
        return m ? { file: m[1], line: Number(m[2]), text: m[3] } : null;
    }).filter(Boolean);
}

// A page and its `-design.md` sibling point at each other by construction.
const pair = (rel) => (rel.endsWith('-design.md') ? rel.slice(0, -'-design.md'.length) + '.md' : rel.replace(/\.md$/, '-design.md'));

// What still points at `rel`, by its file name so a relative link counts too.
// A line in the archive bucket, in a `report` page, in the page itself or in
// its sibling does not: those are history or the pair. The class is the
// strongest kind of reference left: code (a tracked file outside the docs
// tree) or a `reference` page means promote, a decision, todo or plan page
// means archive, nothing means delete. A fixture page is a test's input and
// does not count.
function refsOf(root, rel, tree) {
    const refs = grepLines(root, path.posix.basename(rel)).filter((r) => {
        const f = slash(r.file);
        if (f === rel || f === pair(rel) || f.startsWith(docs.STATE_DIR + '/')) return false;
        const role = docs.roleOf(tree, f);
        return role !== 'archive' && role !== 'report' && role !== 'fixture';
    });
    const kinds = refs.map((r) => docs.roleOf(tree, slash(r.file)));
    const cls = kinds.some((k) => k === null || k === 'reference') ? 'promote' : refs.length ? 'archive' : 'delete';
    return { page: rel, cls, refs };
}

function mainRefs(root, values, pages) {
    if (!pages.length) return { text: 'usage: node scripts/archive.js [--root <dir>] refs [--cited] <page.md>...', code: 2 };
    const { tree } = docs.read(root);
    const found = pages.map((p) => refsOf(root, slash(p), tree));
    const lines = [];
    for (const f of found) {
        lines.push(f.cls + ' ' + f.page);
        for (const r of f.refs) lines.push('  ' + slash(r.file) + ':' + r.line);
    }
    if (!values.cited) return { text: lines.join('\n'), code: 0 };

    const dir = archiveDir(root);
    if (!dir) return { text: 'fankeel archive: .fankeel/docs.json declares no archive bucket under ' + root, code: 1 };
    const refused = found.map((f) => check(root, f.page, dir)).filter((r) => r.error);
    if (refused.length) return { text: refused.map((r) => 'fankeel archive: ' + r.error).join('\n'), code: 1 };
    for (const f of found) {
        if (f.cls === 'delete') {
            git(root, ['rm', '-q', '--', f.page]);
            lines.push('removed ' + f.page);
        } else {
            const r = archive(root, f.page, dir);
            lines.push('archived ' + r.from + ' -> ' + r.to + (r.flipped ? ', status: design-intent -> current' : ', status left as it was'));
        }
        const stale = grepLines(root, f.page);
        if (stale.length) lines.push('still names ' + f.page + ':');
        for (const r of stale) lines.push('  ' + slash(r.file) + ':' + r.line + ': ' + r.text.trim());
    }
    const promote = found.filter((f) => f.cls === 'promote');
    if (promote.length) {
        lines.push('should be promoted to a proper page:');
        for (const f of promote) lines.push('  ' + f.page);
    }
    return { text: lines.join('\n'), code: 0 };
}

function main(argv) {
    const { values, positionals } = parseArgv({ args: argv, allowPositionals: true, strict: false, options: { root: { type: 'string' }, cited: { type: 'boolean' } } });
    const root = resolveRoot(values.root);
    if (positionals[0] === 'refs' || values.cited) return mainRefs(root, values, positionals[0] === 'refs' ? positionals.slice(1) : positionals);
    if (!positionals.length) return { text: 'usage: node scripts/archive.js [--root <dir>] <page.md>...', code: 2 };
    const dir = archiveDir(root);
    if (!dir) return { text: 'fankeel archive: .fankeel/docs.json declares no archive bucket under ' + root, code: 1 };
    // Every page is checked before any moves, so a refused batch moves nothing.
    const refused = positionals.map((p) => check(root, p, dir)).filter((r) => r.error);
    if (refused.length) return { text: refused.map((r) => 'fankeel archive: ' + r.error).join('\n'), code: 1 };
    const lines = positionals.map((p) => {
        const r = archive(root, p, dir);
        return 'archived ' + r.from + ' -> ' + r.to + (r.flipped ? ', status: design-intent -> current' : ', status left as it was');
    });
    return { text: lines.join('\n'), code: 0 };
}

if (require.main === module) {
    const { text, code } = main(process.argv.slice(2));
    process.stdout.write(text + '\n');
    process.exit(code);
}

module.exports = { flipStatus, archiveDir, archive, main };
