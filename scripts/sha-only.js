#!/usr/bin/env node
'use strict';

// R7 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §2): the done
// entries closed on a sha alone. Selected: state done, done.at on or after
// --since, disposition not abandoned, ## 驗收 with no run:/measure:/user:,
// no ## 驗收證據. With --run, each one's named test files run again: all
// green attaches the output (todo.js attachEvidence), a red one reopens the
// entry on that test (todo.js reopen), none named is listed for the user.
//
//   node scripts/sha-only.js --root <abs dir> [--since YYYY-MM-DD]              list only
//   node scripts/sha-only.js --root <abs dir> [--since YYYY-MM-DD] --run --out <file>

const { parseArgs } = require('node:util');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const todo = require('../lib/todo.js');
const { sections } = require('../lib/todolint.js');
const { attachEvidence, reopen, EVIDENCE_HEADING } = require('./todo.js');

const SINCE = '2026-10-29';
const NAMED_TEST = /(?<![\w/.-])(?:tests\/[A-Za-z0-9_.-]+\.test\.js|station-ui\/src\/[A-Za-z0-9_./-]+\.test\.tsx?)/g;
const UI = 'station-ui/';
const VITEST = ['station-ui', 'node_modules', 'vitest', 'vitest.mjs'];
const TIMEOUT = 600000;

function testsNamed(root, body) {
    const out = [];
    for (const m of String(body || '').matchAll(NAMED_TEST)) {
        if (!out.includes(m[0]) && fs.existsSync(path.join(root, m[0]))) out.push(m[0]);
    }
    return out;
}

function select(root, since) {
    const folder = todo.folderOf(root);
    if (!folder) throw new Error('no todo folder under ' + root);
    const day = since || SINCE;
    return todo.readFolder(root, folder)
        .filter((e) => e.state === 'done' && e.done && e.done.at >= day && e.done.disposition !== 'abandoned')
        .filter((e) => !sections(e.body).accept.some((a) => ['run', 'measure', 'user'].includes(a.kind)))
        .filter((e) => !String(e.body || '').includes(EVIDENCE_HEADING))
        .map((e) => ({ id: e.id, tests: testsNamed(root, e.body) }))
        .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
}

// How one named test file runs. A tests/ file: node --test from root, TAP so
// failLine can read it. A station-ui file: station-ui's own vitest from
// station-ui/, the prefix stripped — from the repository root vitest finds no
// vite.config.ts and runs 0 tests (group J2, 2026-11-29). `shown` is what
// sha-only.md lists.
function commandFor(root, file) {
    if (!file.startsWith(UI)) {
        return { cmd: process.execPath, args: ['--test', '--test-reporter=tap', file], cwd: root, shown: 'node --test ' + file };
    }
    const rel = file.slice(UI.length);
    return { cmd: process.execPath, args: [path.join(root, ...VITEST), 'run', rel], cwd: path.join(root, 'station-ui'),
        shown: 'cd station-ui && npx vitest run ' + rel };
}

function rerun(root, file, timeout) {
    const c = commandFor(root, file);
    const env = Object.assign({}, process.env);
    delete env.NODE_TEST_CONTEXT;
    const r = spawnSync(c.cmd, c.args, { cwd: c.cwd, env, encoding: 'utf8', timeout: timeout || TIMEOUT, windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
    // A timeout or spawn error leaves status null: the test gave no verdict.
    return { ok: r.status === 0, unran: Boolean(r.error) || r.status === null, out: String(r.stdout || '') + String(r.stderr || ''), shown: c.shown };
}

// The line a reopened entry quotes: the first TAP `not ok`, a vitest FAIL or
// ×, else the last line printed.
function failLine(out) {
    const s = String(out || '');
    const tap = /^\s*not ok \d+ - (.+)$/m.exec(s);
    if (tap) return 'not ok — ' + tap[1].trim();
    const vt = /^\s*(?:FAIL|×)\s+(.+)$/m.exec(s);
    if (vt) return 'FAIL — ' + vt[1].trim();
    return s.split('\n').map((l) => l.trim()).filter(Boolean).pop() || 'exit non-zero, no output';
}

function run(root, { since, out, at, timeout } = {}) {
    const day = at || todo.isoDay(Date.now());
    const picked = select(root, since);
    if (picked.some((e) => e.tests.some((t) => t.startsWith(UI))) && !fs.existsSync(path.join(root, ...VITEST))) {
        throw new Error('station-ui/node_modules has no vitest — run npm ci in station-ui/ first');
    }
    const dir = path.join(path.dirname(out), 'sha-only');
    fs.mkdirSync(dir, { recursive: true });
    const lines = [];
    const refused = [];
    fs.writeFileSync(out, '');
    // Appended as produced: a throw on a later entry keeps the earlier record.
    const add = (l) => { lines.push(l); fs.appendFileSync(out, l + '\n'); };
    for (const e of picked) {
        if (!e.tests.length) {
            add('- ' + e.id + '｜沒有可重跑測試｜無');
            continue;
        }
        const runs = e.tests.map((t) => Object.assign({ file: t }, rerun(root, t, timeout)));
        const shown = runs.map((r) => r.shown).join(' ; ');
        if (runs.some((r) => r.unran)) {
            add('- ' + e.id + '｜沒跑成｜' + shown);
            continue;
        }
        const red = runs.find((r) => !r.ok);
        if (!red) {
            const file = path.join(dir, e.id + '.txt');
            fs.writeFileSync(file, runs.map((r) => '$ ' + r.shown + '\n' + r.out).join('\n'));
            attachEvidence(root, e.id, { at: day, ranFile: file });
            add('- ' + e.id + '｜重跑:過｜' + shown);
            continue;
        }
        const back = reopen(root, e.id, { why: failLine(red.out), test: red.file, at: day });
        add('- ' + e.id + '｜' + (back.ok ? '重跑:不過→reopen' : '重跑:不過→reopen被擋') + '｜' + shown);
        if (!back.ok) refused.push({ id: e.id, text: back.text });
    }
    return { lines, refused };
}

function main(argv) {
    const { values } = parseArgs({ args: argv, strict: false, options: {
        root: { type: 'string' }, since: { type: 'string' }, out: { type: 'string' }, run: { type: 'boolean' } } });
    const root = typeof values.root === 'string' ? values.root : '';
    if (!root || !path.isAbsolute(root)) return { text: 'sha-only: --root <absolute dir> is required — from a worktree the cwd can lead to the main checkout', ok: false };
    const since = typeof values.since === 'string' ? values.since : SINCE;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(since)) return { text: 'sha-only: --since is YYYY-MM-DD', ok: false };
    try {
        if (!values.run) {
            const picked = select(root, since);
            return { text: picked.map((e) => e.id + '｜' + (e.tests.join(' ') || '無'))
                .concat([picked.length + ' 條只有 sha（' + since + ' 起）']).join('\n'), ok: true };
        }
        if (typeof values.out !== 'string' || !values.out) return { text: 'sha-only: --run needs --out <file>', ok: false };
        const out = path.resolve(values.out);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        const r = run(root, { since, out });
        const count = (k) => r.lines.filter((l) => l.includes('｜' + k + '｜')).length;
        const head = 'sha-only: ' + r.lines.length + ' 條 — 過 ' + count('重跑:過') + '，重開 ' + count('重跑:不過→reopen')
            + '，被擋 ' + count('重跑:不過→reopen被擋') + '，沒有測試 ' + count('沒有可重跑測試') + '，沒跑成 ' + count('沒跑成') + ' → ' + out;
        return { text: [head].concat(r.refused.map((x) => x.text)).join('\n'), ok: r.refused.length === 0 };
    } catch (e) {
        return { text: 'sha-only: ' + e.message, ok: false };
    }
}

if (require.main === module) {
    const { text, ok } = main(process.argv.slice(2));
    process.stdout.write(text + '\n');
    process.exit(ok ? 0 : 1);
}

module.exports = { select, run, commandFor, failLine, main };
