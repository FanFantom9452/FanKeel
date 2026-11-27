'use strict';
// Station v3 §1 (docs/90-agent/plans/2026-11-27-station-v3-design.md): one task's card, its five
// tabs and its gate, for /station/v3/s/<id>/*. Built from lib/station.js `focusOf`, which reads one
// entry, its plans and its handoff with no gather. Git and the transcript are read only when asked,
// and held in `opts.memo` under a `v3:` key while the files they came from keep their stat.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const registry = require('./registry.js');
const handoff = require('./handoff.js');
const detail = require('./detail.js');
const usage = require('./usage.js');
const conversation = require('./conversation.js');
const { spendOf } = require('./station-v3-spend.js');

// TabPayload's caps (index 共用介面): the diff 200 KB, chat the last 300 messages. They were not
// measured against real transcripts. CHAT_BYTES keeps 300 long messages under the same 200 KB as the diff.
const DIFF_MAX = 200 * 1024;
const CHAT_MAX = 300;
const CHAT_BYTES = 200 * 1024;
const TABS = ['files', 'diff', 'chat', 'dispatch', 'spend'];
// git's empty tree: the base of a task begun before its repository's first commit.
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
// Paths per git call, under Windows' 32,767-character command line.
const CHUNK = 100;

// lib/files.js git(): status 1 with output is an answer (`git diff` exits 1 on a difference).
function git(dir, args) {
    try {
        return cp.execFileSync('git', ['--literal-pathspecs', ...args], { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch (e) {
        return e && e.status === 1 && typeof e.stdout === 'string' ? e.stdout : null;
    }
}

const chunks = (list) => {
    const out = [];
    for (let i = 0; i < list.length; i += CHUNK) out.push(list.slice(i, i + CHUNK));
    return out;
};
// `size:mtime` of a file, `dir` for a directory, `-` for nothing there: the memo keys' unit.
const statOf = (f) => {
    try {
        const st = fs.statSync(f);
        return st.isDirectory() ? 'dir' : st.size + ':' + Math.floor(st.mtimeMs);
    } catch (e) {
        return '-';
    }
};
const lineCount = (text) => (text ? text.replace(/\r?\n$/, '').split(/\r?\n/).length : 0);
const readText = (f) => {
    try { return fs.readFileSync(f, 'utf8'); } catch (e) { return null; }
};
// The clock a body is measured from: the caller's `nowMs`, else the model's `generatedAt`, never
// Date.now(), so one model gives one body and group D's ETag gets its 304. null with neither.
const tickOf = (o) => {
    if (o && Number.isFinite(o.nowMs)) return o.nowMs;
    const at = Date.parse(o && o.model && o.model.generatedAt);
    return Number.isFinite(at) ? at : null;
};

// The commit the task started from: the newest in `tree` before `started` (lib/gatereport.js baseOf).
function baseOf(tree, data) {
    const started = typeof data.started === 'string' ? data.started.replace(/\.\d+Z$/, 'Z') : '';
    const sha = started ? String(git(tree, ['rev-list', '-1', '--before=' + started, 'HEAD']) || '').trim() : '';
    return /^[0-9a-f]{7,40}$/.test(sha) ? sha : EMPTY_TREE;
}

// Each claim that names a file, posix and relative to the checkout `tree`. A claim is read against
// the root and, for a session in a project, root/project (lib/station.js focusKey); the one on disk
// is taken, else the first inside the checkout (a file the task deleted). Directories are skipped.
function claimedRels(root, data, tree) {
    const out = [];
    for (const c of registry.claimsOf(data)) {
        const tries = [path.resolve(root, c)];
        if (typeof data.project === 'string' && data.project) tries.push(path.resolve(root, data.project, c));
        const inside = tries.map((abs) => ({ abs, rel: path.relative(tree, abs).split(path.sep).join('/') }))
            .filter((t) => t.rel && !t.rel.startsWith('..') && !path.isAbsolute(t.rel));
        const pick = inside.find((t) => statOf(t.abs) !== '-') || inside[0];
        if (pick && statOf(pick.abs) !== 'dir' && !out.includes(pick.rel)) out.push(pick.rel);
    }
    return out;
}

// The task's changed files since its base: git's counts for each tracked one, and a claimed file
// git does not track (a handoff under the ignored .fankeel/build/, a file not yet added) as all
// added. An unchanged tracked file is left out. Held per session while every claimed file keeps
// its stat; the diff text is filled in on the same object when the diff tab first asks.
function changesOf(root, id, data, memo) {
    const tree = handoff.baseFor(root, data);
    const rels = claimedRels(root, data, tree);
    const key = rels.map((r) => r + '@' + statOf(path.join(tree, r))).join('|');
    const slot = 'v3:changes|' + root + '|' + id;
    const held = memo ? memo.get(slot) : null;
    if (held && held.key === key) return held;
    const base = rels.length ? baseOf(tree, data) : EMPTY_TREE;
    const tracked = new Set();
    const counts = new Map();
    for (const part of chunks(rels)) {
        for (const p of String(git(tree, ['ls-files', '-z', '--', ...part]) || '').split('\0')) if (p) tracked.add(p);
        const nums = git(tree, ['diff', '--numstat', '-z', '--no-renames', '--relative', base, '--', ...part]);
        for (const rec of String(nums || '').split('\0')) {
            const m = /^(-|\d+)\t(-|\d+)\t([\s\S]+)$/.exec(rec.replace(/^\n/, ''));
            if (m) counts.set(m[3], { adds: m[1] === '-' ? 0 : Number(m[1]), dels: m[2] === '-' ? 0 : Number(m[2]) });
        }
    }
    const items = [];
    for (const rel of rels) {
        if (counts.has(rel)) {
            items.push(Object.assign({ path: rel, isNew: false }, counts.get(rel)));
            continue;
        }
        if (tracked.has(rel)) continue;
        const text = readText(path.join(tree, rel));
        if (text === null) continue;
        items.push({ path: rel, adds: text.includes('\0') ? 0 : lineCount(text), dels: 0, isNew: true });
    }
    const out = { key, tree, base, items, diff: null };
    if (memo) memo.set(slot, out);
    return out;
}

// The diff tab's text: git's unified diff of the tracked files, then each new file as all added,
// cut at a whole line once DIFF_MAX bytes are reached.
function diffTextOf(ch) {
    if (ch.diff) return ch.diff;
    const parts = [];
    let bytes = 0;
    let truncated = false;
    const put = (s) => {
        if (truncated || !s) return;
        const b = Buffer.byteLength(s);
        if (bytes + b <= DIFF_MAX) {
            parts.push(s);
            bytes += b;
            return;
        }
        truncated = true;
        for (const l of s.split('\n')) {
            const lb = Buffer.byteLength(l) + 1;
            if (bytes + lb > DIFF_MAX) break;
            parts.push(l + '\n');
            bytes += lb;
        }
    };
    const old = ch.items.filter((f) => !f.isNew).map((f) => f.path);
    for (const part of chunks(old)) {
        put(git(ch.tree, ['diff', '--no-color', '--no-ext-diff', '--no-renames', '--relative', '-U3', ch.base, '--', ...part]) || '');
    }
    for (const f of ch.items.filter((x) => x.isNew)) {
        if (truncated) break;
        const text = readText(path.join(ch.tree, f.path));
        if (text === null) continue;
        const head = 'diff --git a/' + f.path + ' b/' + f.path + '\nnew file\n--- /dev/null\n+++ b/' + f.path + '\n';
        if (text.includes('\0')) {
            put(head + 'Binary file\n');
            continue;
        }
        const lines = text.replace(/\r?\n$/, '').split(/\r?\n/);
        put(head + '@@ -0,0 +1,' + lines.length + ' @@\n' + lines.map((l) => '+' + l).join('\n') + '\n');
    }
    ch.diff = { text: parts.join(''), truncated };
    return ch.diff;
}

// The transcript Claude Code filed under the entry's config dir, else the entry's own `transcript`
// (lib/detail.js findTranscript).
function transcriptFor(id, data) {
    const own = typeof data.transcript === 'string' && data.transcript && statOf(data.transcript) !== '-' ? data.transcript : null;
    return detail.transcriptOf(typeof data.configDir === 'string' ? data.configDir : '', id) || own;
}

// What the user typed and what Claude wrote back (lib/conversation.js turnsOf, no tools): how many
// there are, and the last CHAT_MAX. Held while lib/detail.js keyOf says the transcript is the same.
function chatOf(id, data, memo) {
    const file = transcriptFor(id, data);
    if (!file) return { key: null, n: 0, tail: [] };
    const key = detail.keyOf(file);
    const slot = 'v3:chat|' + id;
    const held = memo ? memo.get(slot) : null;
    if (held && held.key === key) return held;
    const said = conversation.turnsOf(usage.entriesOf(file) || [], {}).turns.filter((t) => t.kind === 'user' || t.kind === 'claude');
    const tail = said.slice(-CHAT_MAX).map((t) => {
        const at = Date.parse(t.at);
        return { who: t.kind === 'user' ? 'user' : 'assistant', at: Number.isFinite(at) ? at : 0, text: t.text };
    });
    const out = { key, n: said.length, tail };
    if (memo) memo.set(slot, out);
    return out;
}

// The chat tab: the tail, its oldest tenth dropped at a time while it is over CHAT_BYTES.
function chatTab(chat) {
    let items = chat.tail;
    let truncated = chat.n > items.length;
    while (items.length > 1 && Buffer.byteLength(JSON.stringify(items)) > CHAT_BYTES) {
        items = items.slice(Math.ceil(items.length / 10));
        truncated = true;
    }
    return { tab: 'chat', items, truncated };
}

// Each agent the session ran, oldest first, from lib/detail.js detailOf's cached rows: its type
// without the plugin namespace, its model, its first request, its cost (null where nothing it ran
// is priced: `cost` is null then, lib/detail.js rowCost) and the description it was sent with.
function dispatchOf(id, data, memo) {
    const got = detail.detailOf(typeof data.configDir === 'string' ? data.configDir : '', id, data, { memo });
    const rows = got && got.detail && Array.isArray(got.detail.rows) ? got.detail.rows : [];
    return rows.map((r) => ({
        agent: String(r.agentType || '').replace(/^[^:]+:/, '') || (r.surface === 'workflow' ? 'workflow' : 'agent'),
        model: r.model || r.alias || null,
        at: Number.isFinite(r.from) ? r.from : 0,
        usd: r.cost && Number.isFinite(r.usd) ? r.usd : null,
        desc: String(r.label || ''),
    })).sort((a, b) => a.at - b.at);
}

// One tab of one session, read when the tab opens; null for an unknown tab or a session with no entry.
function tabOf(root, id, tab, opts) {
    const o = opts || {};
    if (!TABS.includes(tab) || !registry.sessionPath(root, id)) return null;
    const data = registry.readSession(root, id);
    if (!data) return null;
    const memo = o.memo instanceof Map ? o.memo : null;
    if (tab === 'files' || tab === 'diff') {
        const ch = changesOf(root, id, data, memo);
        if (tab === 'files') return { tab, items: ch.items.map((f) => ({ path: f.path, adds: f.adds, dels: f.dels })) };
        return Object.assign({ tab }, diffTextOf(ch));
    }
    if (tab === 'chat') return chatTab(chatOf(id, data, memo));
    if (tab === 'dispatch') return { tab, items: dispatchOf(id, data, memo) };
    // B keys a `by: 'session'` row on the session id. The tick is nowMs, else the model's generatedAt;
    // with neither, spendOf falls back to Date.now().
    const tick = tickOf(o);
    return { tab, spend: spendOf(o.model || { registries: [] }, { days: 90, by: 'session', row: id }, tick === null ? undefined : tick) };
}

module.exports = { tabOf, tickOf, changesOf, chatOf, dispatchOf, DIFF_MAX, CHAT_MAX };
