'use strict';
// The station's 檔案 page (docs/90-agent/plans/2026-11-19-station-redesign-design.md §4): one
// project's files, by a posix path relative to it. The read rule is scripts/docs-health.js:80
// readDoc's — a path the tracked list names (lib/tracked.js, untracked-but-not-ignored included),
// never `..`, never past FILE_MAX — and a save is refused on anything that rule refuses, on a
// binary file, and, unless forced, on a file a live session claims. scripts/station.js serves it.
const cp = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { trackedFiles } = require('./tracked.js');
const { writeAtomic } = require('./registry.js');

const FILE_MAX = 2 * 1024 * 1024;   // the page shows a file, not a dump
const SEARCH_MAX = 200;             // hits per search
const PER_FILE = 5;                 // text hits per file, so one file cannot fill the list
const SNIP = 200;                   // characters of a hit's line
const MODES = ['changes', 'flat', 'path', 'tree'];

// git's stdout, or null. Exit 1 is an answer for `grep` (no match), so its stdout is kept.
// `--literal-pathspecs`: a path after `--` is a name, so `*` or `:(glob)**` cannot widen one file's
// diff to the whole commit.
function git(dir, args) {
    try {
        return cp.execFileSync('git', ['--literal-pathspecs', ...args], { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch (e) {
        return e && e.status === 1 && typeof e.stdout === 'string' ? e.stdout : null;
    }
}

// A posix path relative to the project, or null: no backslash, no NUL, no drive, and no `..`, `.`
// or empty segment — which also refuses an empty path and a leading `/`.
function cleanRel(rel) {
    const s = String(rel == null ? '' : rel);
    if (s.includes('\\') || s.includes('\0') || /^[A-Za-z]:/.test(s)) return null;
    return s.split('/').some((x) => x === '..' || x === '.' || x === '') ? null : s;
}

function listed(dir) {
    const got = trackedFiles(dir);
    return got ? got.files.filter((f) => !f.endsWith('/')) : [];
}

// The file's absolute path when the tracked list names it, else null.
function resolveTracked(dir, rel) {
    const clean = cleanRel(rel);
    if (!clean || !listed(dir).includes(clean)) return null;
    return path.join(dir, ...clean.split('/'));
}

const norm = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));

// The id of the first claim that is this path or a folder above it.
function ownerOf(claims, abs) {
    const want = norm(abs);
    for (const c of claims || []) {
        const at = norm(c.abs);
        if (want === at || want.startsWith(at + path.sep)) return c.id;
    }
    return null;
}

// Claims as absolute paths: every session not `down` on a registry not gone, or — with `id` —
// that one session whatever its state. A claim is read against the root and, when the session
// names a project, against root/project too (lib/station.js:1419 focusKey does both).
function claimList(model, id) {
    const out = [];
    for (const r of (model && model.registries) || []) {
        if (r.gone) continue;
        for (const s of r.sessions || []) {
            if (id ? s.sessionId !== id : s.state === 'down') continue;
            for (const c of s.claims || []) {
                out.push({ id: s.sessionId, abs: path.resolve(r.root, c) });
                if (s.project) out.push({ id: s.sessionId, abs: path.resolve(r.root, s.project, c) });
            }
        }
    }
    return out;
}

function parseScope(raw, model) {
    const s = String(raw || '');
    if (s === 'worktree') return { kind: 'worktree' };
    let m = /^commit:([0-9a-fA-F]{7,40})$/.exec(s);
    if (m) return { kind: 'commit', sha: m[1] };
    m = /^session:([0-9A-Za-z-]+)$/.exec(s);
    if (m) return { kind: 'session', claims: claimList(model, m[1]) };
    return null;
}

// A status letter from porcelain's two columns.
const letter = (xy) => (xy === '??' || xy.includes('A') ? 'A' : xy.includes('D') ? 'D' : xy.includes('R') ? 'R' : 'M');

// Worktree status by path relative to `dir`: porcelain prints paths from the repository top,
// so the prefix `dir` sits at is taken off and anything outside it dropped.
function statusOf(dir) {
    const out = new Map();
    const prefix = (git(dir, ['rev-parse', '--show-prefix']) || '').trim();
    const text = git(dir, ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all']);
    for (const rec of String(text || '').split('\0')) {
        if (rec.length < 4) continue;
        const p = rec.slice(3);
        if (!p.startsWith(prefix)) continue;
        out.set(p.slice(prefix.length), letter(rec.slice(0, 2)));
    }
    return out;
}

// `<add>\t<del>\t<path>` records, `-` for a binary file's counts.
function numstat(text) {
    const out = new Map();
    for (const rec of String(text || '').split('\0')) {
        const m = /^(-|\d+)\t(-|\d+)\t([\s\S]+)$/.exec(rec.replace(/^\n/, ''));
        if (m) out.set(m[3], { add: m[1] === '-' ? null : Number(m[1]), del: m[2] === '-' ? null : Number(m[2]) });
    }
    return out;
}

function worktreeChanges(dir) {
    const counts = numstat(git(dir, ['diff', 'HEAD', '--numstat', '-z', '--no-renames', '--relative']));
    return [...statusOf(dir)].map(([p, status]) => Object.assign({ path: p, status }, counts.get(p) || { add: null, del: null }));
}

// Null when git cannot show the commit, so an unknown sha is not read as an empty commit.
function commitChanges(dir, sha) {
    const nums = git(dir, ['show', '--format=', '--numstat', '-z', '--no-renames', '--relative', sha]);
    const names = git(dir, ['show', '--format=', '--name-status', '-z', '--no-renames', '--relative', sha]);
    if (nums === null || names === null) return null;
    const counts = numstat(nums);
    const parts = names.split('\0').map((x) => x.replace(/^\n/, ''));
    const out = [];
    for (let i = 0; i + 1 < parts.length; i += 2) {
        if (!/^[AMDRTC]/.test(parts[i])) continue;
        const st = parts[i][0] === 'T' || parts[i][0] === 'C' ? 'M' : parts[i][0];
        out.push(Object.assign({ path: parts[i + 1], status: st }, counts.get(parts[i + 1]) || { add: null, del: null }));
    }
    return out;
}

const byPath = (a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
const dirsFirst = (a, b) => (a.kind !== b.kind ? (a.kind === 'dir' ? -1 : 1) : byPath(a, b));

// One folder's children from the flat list: each next segment once, a folder when more follows.
function children(list, base) {
    const prefix = base ? base + '/' : '';
    const seen = new Map();
    for (const f of list) {
        if (!f.startsWith(prefix)) continue;
        const rest = f.slice(prefix.length);
        const seg = rest.split('/')[0];
        const kind = rest.includes('/') ? 'dir' : 'file';
        if (!seen.has(seg)) seen.set(seg, { path: prefix + seg, kind });
    }
    return [...seen.values()].sort(dirsFirst);
}

// The left column of the 檔案 page, one of four lists (index 共用介面 `GET /station/files/tree`).
// Null for a mode it does not know or a path the rule refuses.
function tree(dir, q) {
    const o = q || {};
    if (!MODES.includes(o.mode)) return null;
    const rel = o.path ? cleanRel(o.path) : '';
    if (rel === null) return null;
    const claims = o.claims || [];
    const claimOf = (p, list = claims) => ownerOf(list, path.join(dir, ...p.split('/')));
    const entry = (e, st) => ({ path: e.path, kind: e.kind, status: e.kind === 'file' ? (st.get(e.path) || null) : null, add: null, del: null, claimedBy: claimOf(e.path) });
    if (o.mode === 'changes') {
        const scope = o.scope || { kind: 'worktree' };
        let rows = scope.kind === 'commit' ? commitChanges(dir, scope.sha) : worktreeChanges(dir);
        if (!rows) return null;
        if (scope.kind === 'session') rows = rows.filter((r) => claimOf(r.path, scope.claims));
        return { entries: rows.sort(byPath).map((r) => ({ path: r.path, kind: 'file', status: r.status, add: r.add, del: r.del, claimedBy: claimOf(r.path) })) };
    }
    const list = listed(dir);
    const st = statusOf(dir);
    if (o.mode === 'flat') return { entries: list.slice().sort().map((p) => entry({ path: p, kind: 'file' }, st)) };
    if (o.mode === 'tree') return { entries: children(list, rel).map((e) => entry(e, st)) };
    const parts = rel ? rel.split('/') : [];
    const up = parts.slice(0, -1).map((_, i) => ({ path: parts.slice(0, i + 1).join('/'), kind: 'dir' }));
    const here = children(list, parts.slice(0, -1).join('/')).filter((e) => !up.some((u) => u.path === e.path));
    return { entries: up.concat(here).map((e) => entry(e, st)) };
}

const isBinary = (buf) => buf.subarray(0, 8000).includes(0);

// lstat, not stat: a tracked symlink can point anywhere on the disk, and isFile() is false for one.
function readFile(dir, rel, claims) {
    const full = resolveTracked(dir, rel);
    if (!full) return null;
    let st;
    try { st = fs.lstatSync(full); } catch (e) { return null; }
    if (!st.isFile()) return null;
    const claimedBy = ownerOf(claims, full);
    if (st.size > FILE_MAX) return { path: rel, size: st.size, binary: false, tooBig: true, text: null, claimedBy };
    const buf = fs.readFileSync(full);
    const binary = isBinary(buf);
    return { path: rel, size: st.size, binary, tooBig: false, text: binary ? null : buf.toString('utf8'), claimedBy };
}

// The bytes for 下載, under the same rule and the same cap.
function readRaw(dir, rel) {
    const full = resolveTracked(dir, rel);
    if (!full) return null;
    try {
        const st = fs.lstatSync(full);
        if (!st.isFile() || st.size > FILE_MAX) return null;
        return fs.readFileSync(full);
    } catch (e) {
        return null;
    }
}

// Unified diff text to hunks. `diff --git` starts a file, so its `---`/`+++` header lines are
// outside any hunk; inside one only ' ', '+' and '-' lines are kept ('\ No newline' is not).
function parseHunks(text) {
    const hunks = [];
    let cur = null;
    for (const raw of String(text || '').split('\n')) {
        const line = raw.replace(/\r$/, '');
        if (line.startsWith('diff --git ')) { cur = null; continue; }
        const m = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
        if (m) { cur = { oldStart: Number(m[1]), newStart: Number(m[2]), lines: [] }; hunks.push(cur); continue; }
        if (cur && (line[0] === ' ' || line[0] === '+' || line[0] === '-')) cur.lines.push(line);
    }
    return hunks;
}

// A file's hunks in one scope. A worktree file git has no HEAD copy of is one all-added hunk;
// a commit's file is read from history, so only the path rule applies there.
function diffOf(dir, rel, scope) {
    const s = scope || { kind: 'worktree' };
    if (s.kind === 'commit') {
        const clean = cleanRel(rel);
        if (!clean) return null;
        const text = git(dir, ['show', '--format=', '--no-color', '--no-ext-diff', '-U3', '--relative', s.sha, '--', clean]);
        return text === null ? null : { path: clean, hunks: parseHunks(text) };
    }
    const full = resolveTracked(dir, rel);
    if (!full) return null;
    const text = git(dir, ['diff', 'HEAD', '--no-color', '--no-ext-diff', '-U3', '--relative', '--', rel]);
    if (text) return { path: rel, hunks: parseHunks(text) };
    if (git(dir, ['ls-files', '--cached', '--', rel])) return { path: rel, hunks: [] };
    const got = readFile(dir, rel, []);
    // An empty file splits to [''], which is not one added line.
    if (!got || !got.text) return { path: rel, hunks: [] };
    const lines = got.text.replace(/\r?\n$/, '').split(/\r?\n/);
    return { path: rel, hunks: [{ oldStart: 0, newStart: 1, lines: lines.map((l) => '+' + l) }] };
}

// Name: a case-blind substring of the tracked path. Text: `git grep`, case-blind, fixed string,
// untracked files included, binary files left out.
function search(dir, q, kind) {
    const want = String(q || '').trim();
    const hits = [];
    if (!want) return { hits };
    if (kind === 'text') {
        // A git grep that fails (or overflows maxBuffer) is no hits: the route's shape is
        // `{ hits }` either way, so a broken search reads as an empty one.
        const out = git(dir, ['grep', '-n', '-I', '-i', '-F', '-z', '--untracked', '--max-count', String(PER_FILE), '-e', want]) || '';
        for (const line of out.split('\n')) {
            const at = line.indexOf('\0');
            if (at < 0) continue;
            const m = /^(\d+)[:\0]([\s\S]*)$/.exec(line.slice(at + 1));
            if (!m) continue;
            hits.push({ path: line.slice(0, at), line: Number(m[1]), text: m[2].replace(/\r$/, '').slice(0, SNIP) });
            if (hits.length >= SEARCH_MAX) break;
        }
        return { hits };
    }
    const low = want.toLowerCase();
    for (const f of listed(dir).sort()) {
        if (!f.toLowerCase().includes(low)) continue;
        hits.push({ path: f, line: null, text: null });
        if (hits.length >= SEARCH_MAX) break;
    }
    return { hits };
}

// A regular file under the cap with no NUL: what the page would have shown as text.
function editable(full) {
    try {
        const st = fs.lstatSync(full);
        return st.isFile() && st.size <= FILE_MAX && !isBinary(fs.readFileSync(full));
    } catch (e) {
        return false;
    }
}

function saveFile(dir, rel, text, opts) {
    const o = opts || {};
    const full = resolveTracked(dir, rel);
    if (!full || typeof text !== 'string' || Buffer.byteLength(text) > FILE_MAX || !editable(full)) return { ok: false, reason: 'refused' };
    const by = ownerOf(o.claims, full);
    if (by && !o.force) return { ok: false, reason: 'claimed', by };
    writeAtomic(full, text);
    return { ok: true, savedAt: Number.isFinite(o.now) ? o.now : Date.now() };
}

module.exports = { FILE_MAX, claimList, parseScope, tree, readFile, readRaw, diffOf, search, saveFile };
