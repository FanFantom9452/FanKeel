#!/usr/bin/env node
'use strict';

// docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §2 R8: the tasks that
// never reached land — a .fankeel/build/task-<stamp>/ dated --since or later
// with no land.md — each matched to its session record and its branch, one
// row per task in --out:
//   - task-<stamp>｜補卡                          no worktree, or every commit of its branch already in --into,
//                                                or its branch deleted after a merge into --into that names the task
//   - task-<stamp>｜有未併 commit <n> 個 <branch>  `git cherry <into> <branch>` has n `+` lines
//   - task-<stamp>｜判不出                         no session record, or its branch is gone and no merge names it
// Nothing is cleared, stood down or deleted here: the rows other than 補卡 go
// to the user at land.

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const handoff = require('../lib/handoff.js');
const docs = require('../lib/docs.js');

const SLUG = /^task-(\d{8})T\d{6}(-\d{1,3})?$/;
const USAGE = 'stalled.js --out <file> [--root <dir>] [--project <dir>] [--since YYYY-MM-DD] [--into <branch>] [--session <id>] [--apply]';

// Best effort, as in scripts/residue.js: a git that fails gives null.
function git(cwd, args) {
    try {
        return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 15000 })
            .split(/\r?\n/).filter(Boolean);
    } catch (e) {
        return null;
    }
}

// Build directory names dated `since` (YYYYMMDD) or later with no land.md, minus `skip`.
function unlanded(root, since, skip) {
    const build = path.join(root, '.fankeel', 'build');
    let names = [];
    try {
        names = fs.readdirSync(build, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    } catch (e) {
        if (e.code !== 'ENOENT') throw e;
    }
    return names.filter((n) => {
        const m = SLUG.exec(n);
        return Boolean(m) && m[1] >= since && n !== skip && !fs.existsSync(path.join(build, n, 'land.md'));
    }).sort();
}

// Each session record by the build directory it owns — handoff.dirFor, so a
// same-second `-<ms>` suffix matches too. The first record of a shared
// directory (an adopted task) keeps it.
function bySlug(root) {
    const out = new Map();
    const { entries, unreadable } = registry.readAll(root, { shelf: true });
    out.unreadable = unreadable;
    for (const e of entries) {
        const dir = handoff.dirFor(root, e.data);
        const slug = dir ? path.basename(dir) : null;
        if (slug && !out.has(slug)) out.set(slug, e);
    }
    return out;
}

// land.js clean deletes the task branch once it is merged (`git branch -d`), so
// a branch that is gone is told apart by the merge itself: land.js merge gives
// it the trailers of scripts/commit.js taskTrailers, `Fankeel-Task:
// task-<stamp>` and `Fankeel-Session: <id>`, the two lib/taskcard.js mergeOf
// looks a merge up by. Only merges count; ordinary commits carry them too.
function mergedInto(root, entry, into) {
    const stamp = String(entry.data.started || '').replace(/[-:]/g, '').slice(0, 15);
    const keys = (/^\d{8}T\d{6}$/.test(stamp) ? ['--grep=Fankeel-Task: task-' + stamp] : []).concat('--grep=Fankeel-Session: ' + entry.sessionId);
    const hit = git(root, ['log', '-1', '--merges', '--format=%H', '--fixed-strings', '--all-match', ...keys, into]);
    return Boolean(hit && hit.length);
}

function kindOf(root, entry, into) {
    if (!entry) return '判不出';
    const wt = entry.data.worktree;
    if (!wt) return '補卡';
    const branch = typeof wt.branch === 'string' ? wt.branch.trim() : '';
    if (!branch) return '判不出';
    if (!git(root, ['rev-parse', '--verify', '--quiet', 'refs/heads/' + branch])) return mergedInto(root, entry, into) ? '補卡' : '判不出';
    const cherry = git(root, ['cherry', into, branch]);
    if (cherry === null) return '判不出';
    const ahead = cherry.filter((l) => l.startsWith('+')).length;
    return ahead ? '有未併 commit ' + ahead + ' 個 ' + branch : '補卡';
}

function scan(root, { since = '20261110', into = 'main', skip = null } = {}) {
    const sessions = bySlug(root);
    const mine = skip ? [...sessions.entries()].find(([, e]) => e.sessionId === skip) : null;
    return unlanded(root, since, mine ? mine[0] : null).map((slug) => {
        const entry = sessions.get(slug) || null;
        return { slug, entry, kind: kindOf(root, entry, into), unreadable: !entry && sessions.unreadable > 0 };
    });
}

function rowsText(rows) {
    return rows.map((r) => '- ' + r.slug + '｜' + r.kind + (r.unreadable ? '（session 檔讀不了）' : '') + '\n').join('');
}

function summary(rows) {
    const n = (re) => rows.filter((r) => re.test(r.kind)).length;
    return 'stalled: ' + rows.length + ' — 補卡 ' + n(/^補卡$/) + '、有未併 commit ' + n(/^有未併/) + '、判不出 ' + n(/^判不出$/);
}

// The card of every 補卡 row, filed by record.js fileClosing — the call
// task.js down makes on every stand-down (共用介面 `record.js` 寫卡時機).
// `project` overrides where the records are committed; the card itself is
// written beside the handoffs under `root` as fileClosing always does.
function apply(root, rows, project) {
    const record = require('./record.js');
    const lines = [];
    for (const r of rows) {
        if (r.kind !== '補卡' || !r.entry) continue;
        const { sessionId, data } = r.entry;
        const projectRoot = project || docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
        for (const l of record.fileClosing({ root, projectRoot, sessionId, data })) lines.push(r.slug + ' ' + l);
    }
    return lines;
}

const OPTIONS = { out: { type: 'string' }, root: { type: 'string' }, project: { type: 'string' }, since: { type: 'string' },
    into: { type: 'string' }, session: { type: 'string' }, apply: { type: 'boolean' } };

function main(argv) {
    let values;
    try {
        ({ values } = parseArgs({ args: argv, options: OPTIONS }));
    } catch (e) {
        return { code: 2, text: USAGE };
    }
    const since = (values.since || '2026-11-10').replace(/-/g, '');
    if (!values.out || !/^\d{8}$/.test(since)) return { code: 2, text: USAGE };
    const root = registry.resolveRoot(values.root);
    const build = path.join(root, '.fankeel', 'build');
    if (!fs.existsSync(build)) return { code: 1, text: 'stalled: ' + build + ' not found' };
    const rows = scan(root, { since, into: values.into || 'main', skip: values.session || null });
    const out = path.resolve(values.out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, rowsText(rows));
    const filed = values.apply ? apply(root, rows, values.project ? path.resolve(values.project) : null) : [];
    return { code: 0, text: rowsText(rows) + summary(rows) + '\nstalled: wrote ' + out + filed.map((l) => '\n' + l).join('') };
}

if (require.main === module) {
    const r = main(process.argv.slice(2));
    (r.code ? process.stderr : process.stdout).write(r.text + '\n');
    process.exit(r.code);
}

module.exports = { scan, rowsText, apply };
