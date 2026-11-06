'use strict';
// station-74: what a finished task did, on one small card — the weekly report's smaller sibling. One
// reader for the station's card (lib/station.js) and `scripts/record.js show`, so the two print the
// same data. Read-only: the registry entry, git, the suite record and the judgements; never throws.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFile } = require('node:child_process');
const registry = require('./registry.js');
const suite = require('./suite.js');
const docs = require('./docs.js');
const { worktreeOf } = require('./guard.js');

const git = (dir, args) => {
    const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8', windowsHide: true, timeout: 15000 });
    return r.status === 0 ? r.stdout : null;
};

// The station's gather must not block its event loop, so the card's git calls have an async twin.
const gitAsync = (dir, args) => new Promise((resolve) => {
    execFile('git', args, { cwd: dir, encoding: 'utf8', windowsHide: true, timeout: 15000 }, (err, out) => resolve(err ? null : out));
});

// `lib/land.js` merges with `-m 'merge: <task>' -m 'Fankeel-Task: <id>'`; the trailer finds the commit.
function mergeOf(root, sessionId, run = git) {
    const sha = (run(root, ['log', '-1', '--format=%H', '--fixed-strings', '--grep=Fankeel-Task: ' + sessionId]) || '').trim();
    if (!sha) return null;
    const stat = ((run(root, ['diff', '--stat', sha + '^1', sha]) || '').trim().split(/\r?\n/).pop() || '').trim();
    return { sha: sha.slice(0, 9), stat };
}

function judgementsOf(root, sessionId) {
    let dir;
    try {
        const { tree } = docs.read(root);
        const bucket = tree && tree.buckets.find((b) => /(^|\/)judgements$/.test(b.path));
        dir = path.join(root, ...(bucket ? bucket.path : 'docs/judgements').split('/'));
    } catch (e) { return []; }
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { return []; }
    return names.filter((n) => n.endsWith('.md')).filter((n) => {
        try { return (docs.frontmatter(fs.readFileSync(path.join(dir, n), 'utf8')) || {}).session === sessionId; } catch (e) { return false; }
    }).sort();
}

function leftoverOf(root, data, sessionId, run = git) {
    const wt = worktreeOf(data);
    const name = (wt && wt.branch) || 'fk/' + sessionId.slice(0, 8);
    const branch = Boolean((run(root, ['branch', '--list', name]) || '').trim());
    return { branch, worktree: Boolean(wt && fs.existsSync(path.resolve(root, wt.path))), name };
}

// `run` is `git` or, for the station, a function that has already answered: the card itself never waits on git.
function cardOf(root, sessionId, data, run) {
    const d = data || registry.readSession(root, sessionId);
    if (!d) return null;
    const gates = (Array.isArray(d.gates) ? d.gates : []).filter((g) => g && typeof g === 'object');
    const last = gates[gates.length - 1];
    const rec = suite.readRecord(root, d);
    return {
        id: sessionId,
        task: typeof d.task === 'string' ? d.task : '',
        route: Array.isArray(d.route) ? d.route.filter((s) => typeof s === 'string') : [],
        walked: (Array.isArray(d.moves) ? d.moves : []).filter((m) => Array.isArray(m) && typeof m[0] === 'string').map((m) => m[0]),
        gate: last ? { stage: String(last.stage || ''), header: String(last.header || ''), picked: last.picked == null ? null : String(last.picked) } : null,
        stopped: registry.stoppedOf(d).map((e) => ({ kind: e.kind, command: e.command, queued: e.queued === true })),
        record: d.record && typeof d.record.file === 'string' ? { file: d.record.file, anchor: String(d.record.anchor || '') } : null,
        merge: mergeOf(root, sessionId, run),
        suite: rec && !rec.unreadable ? { ok: rec.ok === true, pass: Number.isFinite(rec.pass) ? rec.pass : null, fail: Number.isFinite(rec.fail) ? rec.fail : null, command: String(rec.command || '') } : null,
        judgements: judgementsOf(root, sessionId),
        leftover: leftoverOf(root, d, sessionId, run),
    };
}

// The lines `record.js show` prints; every field on its own line, a missing one said as 無.
function linesOf(c) {
    const none = '無';
    const s = c.suite;
    return [
        c.task + '  (' + c.id.slice(0, 8) + ')',
        '路線：' + (c.route.join(' → ') || none) + '；走過：' + (c.walked.join(' → ') || none),
        '最後一道 gate：' + (c.gate ? c.gate.stage + ' ' + c.gate.header + ' → ' + (c.gate.picked == null ? '未回' : c.gate.picked) : none),
        '停住／排隊：' + (c.stopped.length ? c.stopped.map((e) => (e.queued ? '[排隊] ' : '') + e.kind + '：' + e.command).join('；') : none),
        '紀錄：' + (c.record ? c.record.file + '#' + c.record.anchor : none),
        '合併：' + (c.merge ? c.merge.sha + ' ' + c.merge.stat : none),
        'suite：' + (s ? (s.ok ? '過' : '紅') + ' ' + s.pass + ' pass / ' + s.fail + ' fail（' + s.command + '）' : none),
        'judgements：' + (c.judgements.length ? c.judgements.join('、') : none),
        '殘留：' + [c.leftover.branch ? '分支 ' + c.leftover.name : '', c.leftover.worktree ? 'worktree' : ''].filter(Boolean).join('、') || none,
    ];
}

// A full or 8-character session id, or `task-<started stamp>`, over every entry including shelved ones.
function find(root, id) {
    const want = String(id || '').trim();
    if (want.length < 8) return null;
    const stamp = (d) => 'task-' + String((d && d.started) || '').replace(/[-:]/g, '').slice(0, 15);
    const hit = registry.readAll(root, { shelf: true }).entries.find((e) => e.sessionId === want || e.sessionId.startsWith(want) || stamp(e.data) === want);
    return hit || null;
}

// station-74: the station's card for a finished task whose record was filed in the last CARD_DAYS days.
// A card costs three git calls, so gather never runs them: the first ask starts them asynchronously (at
// most MAX_WARM at once, the rest on a later gather) and answers null; the card is made once per process
// per record and every later ask gets it.
const CARD_DAYS = 14;
const MAX_WARM = 2;
const cards = new Map();
const warming = new Set();
async function warm(root, sessionId, data, key) {
    const out = new Map();
    const keyOf = (args) => args.join(' ');
    try {
        // run the card's git calls one by one with the async twin, then replay the answers through the sync reader
        const calls = [['log', '-1', '--format=%H', '--fixed-strings', '--grep=Fankeel-Task: ' + sessionId]];
        const sha = ((await gitAsync(root, calls[0])) || '').trim();
        out.set(keyOf(calls[0]), sha ? sha : null);
        if (sha) { const a = ['diff', '--stat', sha + '^1', sha]; out.set(keyOf(a), await gitAsync(root, a)); }
        const wt = worktreeOf(data);
        const b = ['branch', '--list', (wt && wt.branch) || 'fk/' + sessionId.slice(0, 8)];
        out.set(keyOf(b), await gitAsync(root, b));
        cards.set(key, cardOf(root, sessionId, data, (dir, args) => out.get(keyOf(args)) || null));
    } catch (e) { cards.set(key, null); /* housekeeping: the page shows the record without it */ }
    warming.delete(key);
}
function cardFor(root, sessionId, data) {
    const r = data && data.record;
    if (!r || data.active === true || !(Date.now() - Date.parse(r.at) < CARD_DAYS * 86400e3)) return null;
    const key = root + '|' + sessionId + '|' + r.at;
    if (cards.has(key)) return cards.get(key);
    if (!warming.has(key) && warming.size < MAX_WARM) { warming.add(key); warm(root, sessionId, data, key); }
    return null;
}
// Resolves once nothing is warming: for a test, which has to see the card a later gather would.
const settled = async () => { while (warming.size) await new Promise((res) => setTimeout(res, 20)); };

module.exports = { cardOf, linesOf, find, cardFor, settled };
