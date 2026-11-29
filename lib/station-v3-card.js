'use strict';
// Station v3 §1 (docs/99-archive/2026-11-27-station-v3-design.md): one task's card, its five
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
const { spendOf, factsOf } = require('./station-v3-spend.js');
const station = require('./station.js');
const v3 = require('./station-v3.js');
const { readObject } = require('./json.js');
const { stripPlain } = require('./plain.js');
const taskcard = require('./taskcard.js');
const suite = require('./suite.js');
const { worktreeOf } = require('./guard.js');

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
// A task's scratch (handoff.taskScratch, .fankeel/build/<task>/scratch/) and a session's tmp
// (lib/scratch.js tmpDirOf, .fankeel/tmp/<id8>/): land deletes both, so they are not what it changed.
const SCRATCH = /(?:^|\/)\.fankeel\/(?:tmp\/|(?:[^/]+\/)*scratch\/)/;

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
// is taken, else the first inside the checkout (a file the task deleted). Directories and scratch are skipped.
function claimedRels(root, data, tree) {
    const out = [];
    for (const c of registry.claimsOf(data)) {
        const tries = [path.resolve(root, c)];
        if (typeof data.project === 'string' && data.project) tries.push(path.resolve(root, data.project, c));
        const inside = tries.map((abs) => ({ abs, rel: path.relative(tree, abs).split(path.sep).join('/') }))
            .filter((t) => t.rel && !t.rel.startsWith('..') && !path.isAbsolute(t.rel));
        const pick = inside.find((t) => statOf(t.abs) !== '-') || inside[0];
        if (pick && !SCRATCH.test(pick.rel) && statOf(pick.abs) !== 'dir' && !out.includes(pick.rel)) out.push(pick.rel);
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

const mtimeOf = (f) => {
    try { return fs.statSync(f).mtimeMs; } catch (e) { return null; }
};
const routeOf = (data) => (Array.isArray(data.route) ? data.route.filter((s) => typeof s === 'string') : []);

// The newest answer any gate on the route got, as hooks/resume.js wrote it beside the handoffs: its
// answers joined, and the file's mtime. Null when no gate has been answered.
function lastAnswerOf(root, data) {
    let best = null;
    for (const stage of new Set(routeOf(data))) {
        for (let lap = 1; lap <= handoff.lapOf(data, stage); lap++) {
            const file = handoff.answerPath(root, data, stage, lap);
            const at = file ? mtimeOf(file) : null;
            if (at === null || (best && best.at >= at)) continue;
            const got = readObject(file);
            const a = got && got.answers;
            if (!a || typeof a !== 'object' || Array.isArray(a)) continue;
            const text = Object.values(a).map((v) => (Array.isArray(v) ? v.join(', ') : String(v))).join(' / ');
            if (text) best = { text, at };
        }
    }
    return best;
}

// What the gate rests on: the report itself, then the spec, mockup and plan file its parts name
// (lib/gatereport.js parseReport), each once.
function basisOf(report) {
    const out = [];
    const add = (p) => {
        const rel = String(p || '').replace(/`/g, '').trim();
        if (rel && !out.some((b) => b.path === rel)) out.push({ label: path.posix.basename(rel), path: rel });
    };
    if (report && !report.error) {
        const parts = report.parts || {};
        add(report.path);
        add(parts.spec);
        if (parts.mockup) add(parts.mockup.path);
        add(parts.planPath);
    }
    return out;
}

// GateSummary (index 共用介面): the question the hook holds while it waits (`row.pending`), else
// the one filed at the end of the stage's report (`detail.gate.gate`). With neither, a live session
// with `gateAt` still waits, on a question asked in the terminal only (a bare `ask`, or gate.station
// off) that the station never saw: a gate with no question and no options, the one now.json lists
// (lib/station-v3.js isWaiting). Null otherwise.
// A filed gate stays after it is answered, with that answer in `lastAnswer`. A hook-held question
// with no gate block exists only in the pending file, which hooks/gate.js stationAnswers removes
// once it is answered, so that gate is null afterwards; group G reads null as answered.
function gateFrom(root, id, data, focus) {
    const report = focus.detail.gate;
    const filed = report && !report.error && report.gate ? report.gate : null;
    const pending = focus.row.pending;
    const qs = pending && Array.isArray(pending.questions) && pending.questions.length ? pending.questions : filed ? filed.questions : null;
    const q = qs && qs[0] && typeof qs[0] === 'object' ? qs[0] : null;
    if (!q && !(data.active === true && Number.isFinite(data.gateAt))) return null;
    const p = filed && filed.plain && typeof filed.plain === 'object' ? filed.plain : null;
    const reportAt = report && !report.error && report.path ? mtimeOf(path.resolve(root, report.path)) : null;
    const label = (op) => String((op && op.label) || '');
    return {
        id, sid8: id.slice(0, 8), root,
        task: typeof data.task === 'string' ? data.task : '',
        stage: report && report.stage ? report.stage : (typeof data.stage === 'string' ? data.stage : ''),
        next: (filed && typeof filed.next === 'string' && filed.next) || registry.nextOf(data),
        header: q && typeof q.header === 'string' ? q.header : '',
        question: q ? stripPlain(String(q.question || '')) : '',
        options: (q && Array.isArray(q.options) ? q.options : []).map((op) => ({
            label: label(op), description: String((op && op.description) || ''), recommended: /\(Recommended\)/.test(label(op)),
        })),
        plain: p ? { done: String(p.done || ''), result: String(p.result || ''), decide: String(p.decide || ''), risk: String(p.risk || '') } : null,
        askedAt: Number.isFinite(data.gateAt) ? data.gateAt : pending && Number.isFinite(pending.at) ? pending.at : reportAt || 0,
        basis: basisOf(report),
        // gate-report §3: the report drawn server-side (lib/gatereport.js read), null with none.
        html: report && !report.error && typeof report.html === 'string' ? report.html : null,
        lastAnswer: lastAnswerOf(root, data),
    };
}

// The gate page's payload: a filed gate answered or not; a hook-held question with no gate block
// only while it is held (null once answered); a terminal-only question while gateAt is out; null
// for an unknown id or a stage with no gate.
function gateOf(root, id, opts) {
    const o = opts || {};
    const focus = station.focusOf(root, id, { memo: o.memo });
    const data = focus ? registry.readSession(root, id) : null;
    return data ? gateFrom(root, id, data, focus) : null;
}

// Whether the gate still waits: the session is live and either the hook holds the question, the
// question was asked in the terminal only (gateFrom), or the current lap's answer file is not newer
// than the report (handoff.answersSince).
function waiting(root, data, focus, gate) {
    if (!gate || data.active !== true) return false;
    if (focus.row.pending || (!gate.question && !gate.options.length)) return true;
    const report = focus.detail.gate;
    const at = report && !report.error && report.path ? mtimeOf(path.resolve(root, report.path)) : null;
    if (at === null) return false;
    const file = handoff.answerPath(root, data, data.stage, handoff.lapOf(data, data.stage));
    return !file || handoff.answersSince(file, at) === null;
}

// The route as the card draws it: done before the entry's stage (and that one too once the session
// is down), now at it, todo after. Time and cost are the gathered row's clock windows (lib/station.js
// gather `stages`), an open one up to `nowMs`, null where the stage has none. Outputs are the stage's handoff files on disk;
// the decision is the answer its gate got, the routing question's first (handoff.answeredOf `lead`).
// `files` counts the changed files last written in the stage: each one's mtime placed on the entry's
// `moves` (a return to a stage is its own step there), else on its clock windows.
function stagesOf(root, data, gathered, nowMs, ch) {
    const route = routeOf(data);
    const cur = route.indexOf(data.stage);
    const down = data.active !== true;
    const windows = gathered && Array.isArray(gathered.stages) ? gathered.stages : [];
    const answers = handoff.answeredOf(root, data);
    const moves = Array.isArray(data.moves) ? data.moves.filter((m) => Array.isArray(m) && typeof m[0] === 'string' && Number.isFinite(m[1])) : [];
    const steps = moves.length ? moves.map((m) => ({ stage: m[0], at: m[1] })) : registry.windowsFrom(data.clock).map((w) => ({ stage: w.stage, at: w.from }));
    const wrote = new Map();
    for (const f of ch.items) {
        const at = mtimeOf(path.join(ch.tree, f.path));
        let stage = null;
        for (const s of steps) if (at !== null && s.at <= at) stage = s.stage;
        if (stage !== null) wrote.set(stage, (wrote.get(stage) || 0) + 1);
    }
    return route.map((name, i) => {
        const state = i < cur || (down && i === cur) ? 'done' : i === cur ? 'now' : 'todo';
        const mine = windows.filter((w) => w.stage === name && Number.isFinite(w.from));
        // An open window runs to the tick; with no tick it adds nothing rather than read the clock.
        const ms = mine.length ? mine.reduce((n, w) => n + Math.max(0, (Number.isFinite(w.to) ? w.to : nowMs === null ? w.from : nowMs) - w.from), 0) : null;
        const priced = mine.filter((w) => Number.isFinite(w.usd));
        const outputs = [];
        if (state !== 'todo') {
            for (let lap = 1; lap <= handoff.lapOf(data, name); lap++) {
                const f = handoff.handoffPath(root, data, name, lap);
                if (f && mtimeOf(f) !== null) outputs.push(path.relative(root, f).split(path.sep).join('/'));
            }
        }
        const said = answers.filter((a) => a.stage === name);
        const pick = said.filter((a) => a.lead).pop() || said.pop();
        return { name, state, ms, usd: priced.length ? priced.reduce((n, w) => n + w.usd, 0) : null, files: wrote.get(name) || 0, outputs, decision: pick ? pick.answer : null };
    });
}

// The gathered row of this session in the server's shared model, or null.
function gatheredOf(model, root, id) {
    for (const r of (model && model.registries) || []) {
        if (path.resolve(r.root) !== path.resolve(root)) continue;
        const s = (r.sessions || []).find((x) => x.sessionId === id);
        if (s) return s;
    }
    return null;
}

// The session's Row as lib/station-v3.js sessionsOf builds it, or, for a session the held model has
// not gathered yet, v3.rowOf over focusOf's row (gather()'s shape): so flags, stage label and endedAt
// follow the same rules, with no spend and no stuck or clash marks. `nowMs` is the card's tick
// (tickOf), the clock sessionsOf measures `waitedMs` from; with no tick a wait is not measured.
function rowOf(model, id, r, last, nowMs) {
    const page = model ? v3.sessionsOf(model, { q: id, limit: 100 }, nowMs) : null;
    const hit = page ? page.rows.find((x) => x.id === id) : null;
    if (hit) return hit;
    const row = v3.rowOf(r, nowMs === null ? 0 : nowMs, null);
    if (nowMs === null) row.waitedMs = null;
    row.lastAnswer = last ? last.text : null;
    return row;
}

// The spend tab's figures (spendOf's facts: the session's priced day rows) fill what the gathered row
// and its clock windows left unpriced, so the header and the by-stage rows never read null / 還沒到
// for a stage that ran while the tab beside them totals dollars. A stage after the entry's own can
// have run too (verify, then back to build), so a todo stage is filled the same way.
function fillSpend(model, id, row, stages) {
    if (!model) return;
    const mine = factsOf(model, null).filter((f) => f.sid === id);
    if (!mine.length) return;
    if (row.usd === null) row.usd = mine.reduce((n, f) => n + f.usd, 0);
    for (const s of stages) {
        if (s.usd === null) {
            const m = mine.filter((f) => f.stage === s.name);
            if (m.length) s.usd = m.reduce((n, f) => n + f.usd, 0);
        }
    }
}

// The tip of the branch rangeOf reads (lib/taskcard.js leftoverOf: the worktree's branch, else
// fk/<id8>): the loose ref's text, else '-', and packed-refs' stat. A commit made on that branch from
// its worktree moves neither the main reflog nor the entry (station-120), only this.
function branchKeyOf(root, id, data) {
    const wt = worktreeOf(data);
    const name = (wt && wt.branch) || 'fk/' + id.slice(0, 8);
    const git = path.join(root, '.git');
    let tip = '-';
    try { tip = fs.readFileSync(path.join(git, 'refs', 'heads', ...name.split('/')), 'utf8').trim(); } catch (e) { tip = '-'; }
    return tip + '|' + statOf(path.join(git, 'packed-refs'));
}

// The card's change map (plan 2026-11-28-todo-patrol-6 共用介面 `blocks`, lib/taskcard.js blocksFor).
// blocksFor asks git five times, so the answer is held under a `v3:` slot while the reflog, the entry,
// the suite record and the task's branch tip (branchKeyOf) keep their stat. A checkout with no .git/logs/HEAD (a worktree's .git is a
// file) is read every time, rather than held past a commit nothing here would see.
function changeMapOf(root, id, data, memo) {
    let record = null;
    try { record = suite.recordPath(root, data); } catch (e) { record = null; }
    const reflog = statOf(path.join(root, '.git', 'logs', 'HEAD'));
    const key = [reflog, statOf(registry.sessionPath(root, id) || ''), record ? statOf(record) : '-', branchKeyOf(root, id, data)].join('|');
    const slot = 'v3:blocks|' + root + '|' + id;
    const hold = memo && reflog !== '-';
    const held = hold ? memo.get(slot) : null;
    if (held && held.key === key) return held.blocks;
    const blocks = taskcard.blocksFor(root, root, id, data);
    if (hold) memo.set(slot, { key, blocks });
    return blocks;
}

// One task's card (index 共用介面 `Card`); null for an id with no entry under `root`.
function cardOf(root, id, opts) {
    const o = opts || {};
    const memo = o.memo instanceof Map ? o.memo : null;
    const focus = station.focusOf(root, id, { memo });
    const data = focus ? registry.readSession(root, id) : null;
    if (!data) return null;
    const gate = gateFrom(root, id, data, focus);
    const ch = changesOf(root, id, data, memo);
    const tick = tickOf(o);
    const row = rowOf(o.model || null, id, focus.row, gate ? gate.lastAnswer : lastAnswerOf(root, data), tick);
    const stages = stagesOf(root, data, gatheredOf(o.model, root, id), tick, ch);
    fillSpend(o.model, id, row, stages);
    return {
        row,
        stages,
        gate: waiting(root, data, focus, gate) ? gate : null,
        notes: Array.isArray(focus.row.notes) ? focus.row.notes : [],
        blocks: changeMapOf(root, id, data, memo),
        counts: {
            files: ch.items.length,
            diffLines: ch.items.reduce((n, f) => n + f.adds + f.dels, 0),
            chat: chatOf(id, data, memo).n,
            dispatch: dispatchOf(id, data, memo).length,
        },
    };
}

module.exports = { cardOf, tabOf, gateOf, DIFF_MAX, CHAT_MAX };
