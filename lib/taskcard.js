'use strict';
// station-74: what a finished task did, on one small card — the weekly report's smaller sibling. One
// reader for the station's card (lib/station.js) and `scripts/record.js show`, so the two print the
// same data. Read-only: the registry entry, git, the suite record and the judgements; never throws.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, spawn } = require('node:child_process');
const registry = require('./registry.js');
const suite = require('./suite.js');
const docs = require('./docs.js');
const { worktreeOf } = require('./guard.js');
const handoff = require('./handoff.js');
const intercepts = require('./intercepts.js');
const prices = require('./prices.js');
const { isoDay } = require('./todo.js');

const git = (dir, args) => {
    const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8', windowsHide: true, timeout: 15000 });
    return r.status === 0 ? r.stdout : null;
};

// `scripts/land.js` merges with `-m 'merge: <task>'` and a `Fankeel-Task: task-<started>` trailer; merges
// from before commit-6 carry the session id. Ordinary commits carry the trailer too, so only merges count.
function mergeOf(root, sessionId, data, run = git) {
    const stamp = String((data && data.started) || '').replace(/[-:]/g, '').slice(0, 15);
    const keys = (stamp ? ['--grep=Fankeel-Task: task-' + stamp] : []).concat('--grep=Fankeel-Task: ' + sessionId);
    const sha = (run(root, ['log', '-1', '--merges', '--format=%H', '--fixed-strings'].concat(keys)) || '').trim();
    if (!sha) return null;
    const stat = ((run(root, ['diff', '--stat', sha + '^1', sha]) || '').trim().split(/\r?\n/).pop() || '').trim();
    return { sha: sha.slice(0, 9), stat };
}

function judgementsOf(root, sessionId) {
    let dir;
    try {
        dir = path.join(root, ...docs.bucketFor(root, 'judgements').rel.split('/'));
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
        merge: mergeOf(root, sessionId, d, run),
        suite: rec && !rec.unreadable ? { ok: rec.ok === true, pass: Number.isFinite(rec.pass) ? rec.pass : null, fail: Number.isFinite(rec.fail) ? rec.fail : null, command: String(rec.command || '') } : null,
        judgements: judgementsOf(root, sessionId),
        leftover: leftoverOf(root, d, sessionId, run),
        blocks: blocksFor(root, root, sessionId, d, run),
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

// station-74/78: the station's card for a finished task whose record was filed in the last CARD_DAYS days.
// A card costs three git calls, so gather never runs them. The first ask starts a detached child
// (`node lib/taskcard.js <root> <sessionId>`, at most MAX_WARM at once) and answers null; the child writes
// `.fankeel/cards/<sessionId>.json`, which outlives the short-lived hook process that started it, so the
// next ask, from any process, reads the card from that file.
const CARD_DAYS = 14;
const MAX_WARM = 2;
const cards = new Map();
const warming = new Set();
const cardFile = (root, sessionId) => path.join(root, '.fankeel', 'cards', sessionId + '.json');

// The child's body: read the entry, make its card with the sync git reader, write the file atomically.
function persist(root, sessionId, run = git) {
    try {
        const d = registry.readSession(root, sessionId);
        if (!d || !d.record) return false;
        // `git` answers null for a failed call and '' for an answer with nothing in it ("no merge"): only the first is not a card.
        let failed = null;
        const watched = (dir, args) => { const out = run(dir, args); if (out === null && !failed) failed = args.join(' '); return out; };
        const card = cardOf(root, sessionId, d, watched);
        const file = cardFile(root, sessionId);
        registry.ensureIgnored(root, ['cards/']);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        if (failed) {
            fs.appendFileSync(path.join(path.dirname(file), 'failed.log'), new Date().toISOString() + '\t' + sessionId + '\tgit ' + failed + ' failed\n');
            return false;
        }
        const part = file + '.' + process.pid + '.tmp';
        fs.writeFileSync(part, JSON.stringify({ at: d.record.at, card }));
        fs.renameSync(part, file);
        return true;
    } catch (e) { return false; /* housekeeping: the page shows the record without it */ }
}
function cachedCard(root, sessionId, at) {
    try {
        const got = JSON.parse(fs.readFileSync(cardFile(root, sessionId), 'utf8'));
        return got && got.at === at && got.card ? got.card : null;
    } catch (e) { return null; }
}
const retryAt = new Map();
const retryMs = () => (process.env.FANKEEL_CARD_RETRY_MS !== undefined && Number.isFinite(Number(process.env.FANKEEL_CARD_RETRY_MS)) ? Number(process.env.FANKEEL_CARD_RETRY_MS) : 60000);
function warm(root, sessionId, key, at) {
    warming.add(key);
    const done = () => {
        warming.delete(key);
        if (!cachedCard(root, sessionId, at)) retryAt.set(key, Date.now() + retryMs());
    };
    try {
        const child = spawn(process.execPath, [__filename, root, sessionId], { detached: true, stdio: 'ignore', windowsHide: true });
        child.on('error', done);
        child.on('exit', done);
        child.unref();
    } catch (e) { done(); }
}
function cardFor(root, sessionId, data) {
    const r = data && data.record;
    if (!r || data.active === true || !(Date.now() - Date.parse(r.at) < CARD_DAYS * 86400e3)) return null;
    const key = root + '|' + sessionId + '|' + r.at;
    if (cards.has(key)) return cards.get(key);
    const hit = cachedCard(root, sessionId, r.at);
    if (hit) { cards.set(key, hit); return hit; }
    if (!warming.has(key) && warming.size < MAX_WARM && !(Date.now() < (retryAt.get(key) || 0))) warm(root, sessionId, key, r.at);
    return null;
}
// Resolves once no child is running: for a test, which has to see the card a later gather would.
const settled = async () => { while (warming.size) await new Promise((res) => setTimeout(res, 20)); };

// docs/99-archive/2026-11-12-todo-batch-design.md §4: card.md, committed at land. Dates and spans only —
// no clock time (docs/03-decisions/2026-10-30-weekly-facets.md:23, kept by the user's 2026-11-12 design answer).
const stampOf = (data) => String((data && data.started) || '').replace(/[-:]/g, '').slice(0, 15);
const flat = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

// `n` minutes as the card writes them: `<n>m` under an hour, `<h>h<m>m` from one.
function span(n) {
    return n < 60 ? n + 'm' : Math.floor(n / 60) + 'h' + (n % 60) + 'm';
}

// What a stage cost: `spend` priced (hooks/leave.js writes it at session end), else the tokens `burn` measured, else —.
function stageCost(data, stage) {
    const s = registry.spendOf(data, stage);
    if (s) {
        const usd = prices.costOf(s.models).usd + (s.subagents && s.subagents.models ? prices.costOf(s.subagents.models).usd : 0);
        return '$' + usd.toFixed(2);
    }
    const t = registry.burnOf(data, stage);
    return t ? Math.round(t / 1000) + 'k tok' : '—';
}

// One row per visit in `moves`; a visit runs to the next move, the last one to `end`. Minutes are rounded per row,
// so the head's total, their sum, always agrees with the table. A stage's figure sits on its first visit only.
function stageRows(data, end) {
    const moves = (Array.isArray(data && data.moves) ? data.moves : [])
        .filter((m) => Array.isArray(m) && typeof m[0] === 'string' && Number.isFinite(m[1]));
    const base = data && Number.isInteger(data.lapped) && data.lapped > 0 ? data.lapped : 0;
    const visits = {};
    return moves.map((m, i) => {
        const to = i + 1 < moves.length ? moves[i + 1][1] : (Number.isFinite(end) ? end : m[1]);
        visits[m[0]] = (visits[m[0]] || 0) + 1;
        const lap = base + visits[m[0]];
        return {
            stage: m[0],
            // The local day, as the session page's 任務卡 tab dates the same visit (session-page.js ymd).
            date: isoDay(m[1]),
            minutes: Math.max(0, Math.round((to - m[1]) / 60000)),
            cost: visits[m[0]] === 1 ? stageCost(data, m[0]) : '—',
            report: m[0] + (lap > 1 ? '-' + lap : '') + '.md',
        };
    });
}

// How many tasks the plan stage's last report says it split into (`<plan> — <n> tasks`, fankeel-plan's Output).
function tasksOf(root, data) {
    if (!Array.isArray(data.route) || !data.route.includes('plan')) return null;
    let text = '';
    try { text = fs.readFileSync(handoff.handoffPath(root, data, 'plan'), 'utf8'); } catch (e) { return e && e.code === 'ENOENT' ? null : 'unreadable'; }
    const m = /—\s*(\d+)\s*tasks?\b/.exec(text);
    return m ? Number(m[1]) : null;
}

// Paths as a nested list: directories `name/`, files in backticks, both sorted.
function treeLines(paths) {
    const top = {};
    for (const p of paths) {
        let node = top;
        for (const part of p.split('/')) node = node[part] = node[part] || {};
    }
    const out = [];
    const walk = (node, depth) => {
        for (const name of Object.keys(node).sort()) {
            const kids = node[name];
            const leaf = !Object.keys(kids).length;
            out.push('  '.repeat(depth) + '- ' + (leaf ? '`' + name + '`' : name + '/'));
            if (!leaf) walk(kids, depth + 1);
        }
    };
    walk(top, 0);
    return out;
}

// d.land.gap as task.js land wrote it (branch-gap design §8): the three numbers the card prints, or null for
// an entry from before the field, or one whose numbers are not counts.
function gapOf(land) {
    const g = land && land.gap;
    if (!g || typeof g !== 'object') return null;
    const count = (v) => Number.isInteger(v) && v >= 0;
    if (!count(g.ahead) || !count(g.behind) || !(g.unpushed === null || count(g.unpushed))) return null;
    return { ahead: g.ahead, behind: g.behind, unpushed: g.unpushed };
}

// card-1: the commits a task made. Inside its merge every commit is the task's — a worktree's branch commits
// carry no Fankeel-Task trailer (fk/960fee83, cddbdee20..a4d653f6b^2) — so none is asked for; an unmerged
// branch is read as HEAD..<branch> the same way; only HEAD itself, shared with every other task, by trailer.
function rangeOf(gitDir, sessionId, d, run) {
    const merge = mergeOf(gitDir, sessionId, d, run);
    if (merge) return { rev: merge.sha + '^1..' + merge.sha, keys: [] };
    const left = leftoverOf(gitDir, d, sessionId, run);
    if (left.branch) return { rev: 'HEAD..' + left.name, keys: [] };
    return { rev: 'HEAD', keys: ['--grep=Fankeel-Task: task-' + stampOf(d)] };
}
const filesOf = (gitDir, range, run) => [...new Set((run(gitDir, ['log', range.rev, '--no-merges', '--fixed-strings', ...range.keys, '--name-only', '--format=']) || '')
    .split(/\r?\n/).map((s) => s.trim()).filter(Boolean))].sort();

// card-1: every gate the task stopped at. The answer files give question and answer; a gate the registry
// recorded (d.gates) at a stage with no answer file still gets a row: its header and what was picked.
// R14: design is answered in the terminal, so no answer file holds it, and hooks/leave.js writes d.gates only at
// SessionEnd, after the card; the transcript's own gates (askedOf) give design's rows first.
function decisionsOf(root, d, asked = []) {
    const out = handoff.answeredOf(root, d).map((a) => ({ stage: a.stage, question: a.question, answer: a.answer }));
    const have = new Set(out.map((a) => a.stage));
    if (!have.has('design')) {
        for (const g of asked) {
            if (!g || g.stage !== 'design') continue;
            out.push({ stage: 'design', question: String(g.question || g.header || ''), answer: g.picked == null ? '未回' : String(g.picked) });
        }
        if (out.some((a) => a.stage === 'design')) have.add('design');
    }
    for (const g of Array.isArray(d.gates) ? d.gates : []) {
        if (!g || typeof g !== 'object' || typeof g.stage !== 'string' || have.has(g.stage)) continue;
        out.push({ stage: g.stage, question: String(g.header || ''), answer: g.picked == null ? '未回' : String(g.picked) });
    }
    return out;
}

// R14: the gates the session's transcript carries, as hooks/leave.js:162 reads them. [] with no transcript,
// one that is gone, or one that does not parse — the card never waits on it.
function askedOf(d) {
    if (!d || typeof d.transcript !== 'string' || !d.transcript) return [];
    try {
        const entries = require('./usage.js').entriesOf(d.transcript);
        if (!Array.isArray(entries)) return [];
        return require('./gates.js').gatesFrom(entries, d.moves, require('./replay.js').answerOf);
    } catch (e) { return []; }
}

// R9: what the task is now. landed: a land record and land.md on disk; unrecorded: at land with no land record;
// else stopped at d.stage. reason is downReason (task.js down --reason), null when not given; last is the
// newest gate, from the transcript when it has any, else from d.gates.
function statusOf(root, d, asked = []) {
    let filed = false;
    try {
        const f = handoff.handoffPath(root, d, 'land');
        filed = Boolean(f && fs.existsSync(f));
    } catch (e) { filed = false; }
    const state = d.land && filed ? 'landed' : d.stage === 'land' && !d.land ? 'unrecorded' : 'stopped';
    const kept = (Array.isArray(d.gates) ? d.gates : []).filter((g) => g && typeof g === 'object');
    const g = asked.length ? asked[asked.length - 1] : kept[kept.length - 1];
    return {
        state,
        stage: typeof d.stage === 'string' ? d.stage : '',
        reason: typeof d.downReason === 'string' && d.downReason.trim() ? d.downReason : null,
        last: g ? { header: String(g.header || ''), picked: g.picked == null ? null : String(g.picked) } : null,
    };
}

// R12's number on the card (lib/redocount.js, group F3): null when the route has no design, the module is not
// there yet, or it throws.
function redoOf(root, d) {
    try {
        const got = require('./redocount.js').redoCount(root, d);
        return got && Number.isInteger(got.n) && got.n >= 0 && (got.by === 'stays' || got.by === 'moves') ? { n: got.n, by: got.by } : null;
    } catch (e) { return null; }
}

// card-1: a report link the card can open. `filed` is whether the handoff is on disk; cardMd names a
// report that is not, rather than link to a file that does not exist yet (land.md at task.js land).
// A path that cannot be worked out keeps its message in `pathError`; cardMd shows it instead of "not written".
function filedRows(root, d, rows) {
    return rows.map((r) => {
        const lap = Number((/-(\d+)\.md$/.exec(r.report) || [])[1] || 1);
        let file = null;
        try { file = handoff.handoffPath(root, d, r.stage, lap); } catch (e) { return Object.assign({}, r, { filed: false, pathError: flat(e && e.message) || 'error' }); }
        return Object.assign({}, r, { filed: Boolean(file && fs.existsSync(file)) });
    });
}

// The newest lap of a stage's report in the task's build directory — `design.md` is lap 1, `design-2.md`
// lap 2 — as lib/thread.js handoffOf reads it. null when there is none.
function newestReport(dir, stage) {
    const re = new RegExp('^' + stage + '(?:-(\\d+))?\\.md$');
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { return null; }
    let best = null;
    let lap = 0;
    for (const name of names) {
        const m = re.exec(name);
        const n = m ? Number(m[1] || 1) : 0;
        if (n > lap) { lap = n; best = name; }
    }
    if (!best) return null;
    try { return fs.readFileSync(path.join(dir, best), 'utf8'); } catch (e) { return null; }
}

// R10: which of these commits carry a Fankeel-Req trailer. lib/thread.js gives a commit to the ids its trailer
// names, else to its task's Covers ids, and keeps no trailer in the row; a commit with any trailer was named by it.
// Same trailer format as lib/thread.js FORMAT. Throws when git does not run (promisesOf catches it).
function trailedOf(root, shas) {
    const out = new Set();
    if (!shas.length) return out;
    const raw = require('node:child_process').execFileSync('git', ['-C', root, 'show', '-s', '--no-color', '--format=%x1e%H%x1f%(trailers:key=Fankeel-Req,valueonly,separator=%x2C)', ...shas], {
        windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, LC_ALL: 'C' },
    });
    for (const chunk of raw.split('\x1e').slice(1)) {
        const [sha, req] = chunk.split('\x1f');
        if (sha && String(req || '').trim()) out.add(sha.trim());
    }
    return out;
}

// R10: one row per promise of design.md, in its order. reqs: plantasks.reqsOf; why: id → the reason a struck
// line gives after its `~~`; byId: lib/thread.js threadOf's reqs by id; verify: the newest verify report the
// card has filed, or null; trailed: the shas with a Fankeel-Req trailer. Evidence in verify's
// `| R | 主張 | 證據 |` table is 有實跑, a commit alone 只有 commit — `<sha9>` when its trailer names the id,
// `<sha9> (Covers)` when it reached the id only through its task's Covers line.
function promiseRows(reqs, why, byId, verify, trailed) {
    return reqs.map((r) => {
        const text = flat(r.text);
        if (r.struck) return { id: r.id, state: '劃掉', text, proof: flat(why.get(r.id)) || '沒寫原因' };
        const t = byId.get(r.id);
        // 有實跑 needs the filed report's path: the 共用介面 evidence column allows no free text, so evidence with no
        // report filed falls through to the commit shape.
        if (verify && t && Array.isArray(t.evidence) && t.evidence.length) return { id: r.id, state: '有實跑', text, proof: verify };
        if (t && Array.isArray(t.commits) && t.commits.length) {
            const named = t.commits.find((c) => trailed.has(c.sha));
            const sha = (c) => String(c.sha || '').slice(0, 9);
            return { id: r.id, state: '只有 commit', text, proof: named ? sha(named) : sha(t.commits[0]) + ' (Covers)' };
        }
        return { id: r.id, state: '沒做', text, proof: '無' };
    });
}

// `- ~~R3 改用英文表頭~~ — 使用者說不做`: the id and what follows the dash.
const STRUCK_WHY = /^-\s+~~(R\d+)\s.*?~~\s*[—-]+\s*(\S.*)$/;

// R10 (共用介面 `card.md ## 做到了沒`): the verify report as a repo-relative path, where the card files it —
// the records bucket (scripts/record.js recordsRel: docs.bucketFor(projectRoot, 'records').rel) and the
// task-<stamp> slug fileClosing gives it. gitDir is fileClosing's projectRoot. null with no report or no stamp; throws when the bucket cannot be read (promisesOf turns that into its error).
function evidencePath(gitDir, d, report) {
    const stamp = stampOf(d);
    if (!stamp || !report) return null;
    const rel = docs.bucketFor(gitDir, 'records').rel;
    return String(rel).replace(/\\/g, '/').replace(/\/+$/, '') + '/task-' + stamp + '/' + report;
}

// R10's input: design.md's R bullets from the task's build directory, joined to lib/thread.js. [] when there is
// no design.md or it has no R bullet; { error } when the thread cannot be read (git did not run), so a promise is
// never printed 沒做 for want of a git call.
function promisesOf(root, gitDir, d, rows) {
    let dir = null;
    try { dir = handoff.dirFor(root, d); } catch (e) { dir = null; }
    const text = dir ? newestReport(dir, 'design') : null;
    if (text === null) return [];
    const reqs = require('./plantasks.js').reqsOf(text);
    if (!reqs.length) return [];
    const why = new Map();
    for (const raw of text.split(/\r?\n/)) {
        const m = STRUCK_WHY.exec(raw.trim());
        if (m) why.set(m[1], m[2].trim());
    }
    const byId = new Map();
    let trailed;
    try {
        const base = path.resolve(dir, '..', '..', '..');
        const thread = require('./thread.js').threadOf(base, path.basename(dir).slice('task-'.length));
        for (const r of thread.reqs) if (/^R\d+$/.test(r.id)) byId.set(r.id, r);
        const shas = [...new Set([...byId.values()].flatMap((r) => (r.commits || []).map((c) => c.sha)).filter(Boolean))];
        trailed = trailedOf(base, shas);
    } catch (e) { return { error: flat(e && e.message) || 'thread unreadable' }; }
    const report = rows.filter((r) => r.stage === 'verify' && r.filed === true).map((r) => r.report).pop() || null;
    let verify;
    try { verify = evidencePath(gitDir, d, report); } catch (e) { return { error: 'records bucket unreadable: ' + (flat(e && e.message) || 'unknown') }; }
    return promiseRows(reqs, why, byId, verify, trailed);
}

// R11: a 還欠 link is one of four forms (索引 共用介面): a TODO id, `gate` or words ending 關卡,
// `[字](#/…)`, or a repo-relative file path. Anything else is 無.
const OWED_LINKS = [
    /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*-\d+$/,
    /^gate$|關卡$/,
    /^\[[^\]\n]+\]\(#\/[^)\s]*\)$/,
    /^(?![A-Za-z]:)(?!\/)[\w.-]+(?:\/[\w.-]+)*\.[A-Za-z0-9]+$/,
];
function owedLink(s) {
    return typeof s === 'string' && OWED_LINKS.some((re) => re.test(s)) ? s : '無';
}

// R11: what is still owed, and who moves next. A promise only committed: agent runs it. One not done: you
// decide to do it or strike it. A report not written: agent. A task that did not land: you, at its gate.
// R11's TODO link: c.todos is the registry's `todo` (task.js start --todo), the entries this task closes, so what
// it still owes is theirs; the first id owedLink keeps goes on every row with no gate link, else 無.
const OWED_TEXT = 40;
const clipped = (s) => (s.length > OWED_TEXT ? s.slice(0, OWED_TEXT) + '…' : s);
function owedOf(c) {
    const s = c.status || null;
    const open = Boolean(s && s.state !== 'landed');
    const gate = owedLink(open && typeof c.session === 'string' && c.session ? '[關卡](#/work/' + c.session.slice(0, 8) + '/gate)' : null);
    const todo = owedLink((Array.isArray(c.todos) ? c.todos : []).find((t) => owedLink(t) === t) || null);
    const mine = gate !== '無' ? gate : todo;
    const out = [];
    for (const p of Array.isArray(c.promises) ? c.promises : []) {
        if (p.state === '只有 commit') out.push({ who: 'agent', what: p.id + ' 只有 commit，補一次實跑：' + clipped(flat(p.text)), link: todo });
        else if (p.state === '沒做') out.push({ who: '你', what: p.id + ' 沒做，決定要做還是劃掉：' + clipped(flat(p.text)), link: mine });
    }
    for (const r of Array.isArray(c.rows) ? c.rows : []) {
        if (r.filed === false && !r.pathError) out.push({ who: 'agent', what: r.report + ' 還沒寫', link: todo });
    }
    if (open) {
        const where = s.state === 'unrecorded' ? '收尾沒記錄' : '停在 ' + (flat(s.stage) || '無');
        out.push({ who: '你', what: where + '：' + (s.reason ? flat(s.reason) : '沒寫原因'), link: gate });
    }
    return out;
}

// ---- blocks: the change map (design 2026-11-28 任務卡 B 改動地圖; plan index 共用介面 `blocks`).
// station-ui/src/v3/task/ChangeMap.tsx `untested` applies the same test-name rule on the page.
const CODE = /\.(?:[cm]?js|tsx?|jsx)$/;
const isTest = (f) => /(^|\/)tests?\//.test(f) || /\.test\.[cm]?[jt]sx?$/.test(f);
const baseOf = (f) => f.slice(f.lastIndexOf('/') + 1);
const stemOf = (f) => baseOf(f).replace(/\.[^.]+$/, '');
// A source file is tested when a test file this task changed is named after it: `<stem>.…` or `<stem>-…`.
const testedBy = (f, tests) => tests.some((t) => baseOf(t).startsWith(stemOf(f) + '.') || baseOf(t).startsWith(stemOf(f) + '-'));
const ROOT_BLOCK = '（根目錄）';

// Per file over the task's range: lines added and deleted, its first and last status letter, and the
// subjects of the commits that touched it, oldest first. Lines that are not numstat or name-status rows
// (a fake git's `abc1234\tfeat: card`) are skipped.
function statsOf(gitDir, range, run) {
    const at = new Map();
    const of = (p) => {
        if (!at.has(p)) at.set(p, { add: 0, del: 0, first: null, last: null, subjects: [] });
        return at.get(p);
    };
    const args = (kind) => ['log', range.rev, '--no-merges', '--reverse', '--fixed-strings', ...range.keys, '--no-renames', kind, '--format=%x1e%s'];
    let subject = '';
    for (const line of String(run(gitDir, args('--numstat')) || '').split(/\r?\n/)) {
        if (line.startsWith('\x1e')) { subject = line.slice(1); continue; }
        const p = line.split('\t');
        if (p.length !== 3 || !/^(\d+|-)$/.test(p[0]) || !/^(\d+|-)$/.test(p[1])) continue;
        const s = of(p[2]);
        s.add += Number(p[0]) || 0;
        s.del += Number(p[1]) || 0;
        if (subject && !s.subjects.includes(subject)) s.subjects.push(subject);
    }
    for (const line of String(run(gitDir, args('--name-status')) || '').split(/\r?\n/)) {
        const p = line.split('\t');
        if (p.length < 2 || !/^[ACDMRTU]\d*$/.test(p[0])) continue;
        const s = of(p[p.length - 1]);
        if (s.first === null) s.first = p[0][0];
        s.last = p[0][0];
    }
    return at;
}

// verified: every source file in the block has a test this task changed, and the suite passed; partial:
// some do; none: no test, or no passing suite record. A block with no source file is verified when it
// holds a test, else none.
function evidenceOf(files, all, suiteOk) {
    if (suiteOk !== true) return 'none';
    const tests = all.filter(isTest);
    const code = files.filter((f) => CODE.test(f) && !isTest(f));
    if (!code.length) return files.some(isTest) ? 'verified' : 'none';
    const n = code.filter((f) => testedBy(f, tests)).length;
    return n === code.length ? 'verified' : n ? 'partial' : 'none';
}

function suiteOkOf(root, d) {
    try {
        const r = suite.readRecord(root, d);
        return Boolean(r && !r.unreadable && r.ok === true);
    } catch (e) { return false; }
}

// The task's own boards (every `*.board` in its build directory but gate.board, which is redrawn per
// stage): each node in the board's root view whose `note` names path prefixes. The label's first line is
// the block's name, the lines after it its why.
function boardNodes(root, d) {
    let dir = null;
    let names = [];
    try {
        dir = handoff.dirFor(root, d);
        names = fs.readdirSync(dir).filter((n) => n.endsWith('.board') && n !== 'gate.board').sort();
    } catch (e) { return []; }
    const out = [];
    for (const name of names) {
        let text = '';
        try { text = fs.readFileSync(path.join(dir, name), 'utf8'); } catch (e) { continue; }
        const recs = [];
        for (const line of text.replace(/^﻿/, '').split(/\r?\n/)) {
            if (!line.trim()) continue;
            try { recs.push(JSON.parse(line)); } catch (e) { /* a bad line names no block */ }
        }
        const head = recs[0] && recs[0].chartroom ? recs[0] : null;
        const view = head && typeof head.root === 'string' ? head.root : (recs.find((r) => typeof r.view === 'string') || {}).view;
        for (const r of recs) {
            if (typeof r.node !== 'string' || r.in !== view || typeof r.note !== 'string') continue;
            const prefixes = r.note.split(/[,，、\s]+/).map((s) => s.replace(/`/g, '').trim()).filter((s) => s && /[/.]/.test(s));
            if (!prefixes.length) continue;
            const lines = String(typeof r.label === 'string' ? r.label : r.node).split(/\r?\n/);
            out.push({ name: lines[0].trim() || r.node, why: lines.slice(1).join(' ').trim(), prefixes });
        }
    }
    return out;
}

const claims = (p, f) => (p.endsWith('/') ? f.startsWith(p) : f === p || f.startsWith(p + '/'));

function blocksOf(root, d, files, stats, suiteOk) {
    const nodes = boardNodes(root, d);
    const groups = [];
    const byName = new Map();
    const put = (name, why, f) => {
        if (!byName.has(name)) {
            const g = { name, why, files: [] };
            byName.set(name, g);
            groups.push(g);
        }
        byName.get(name).files.push(f);
    };
    for (const f of files) {
        const n = nodes.find((x) => x.prefixes.some((p) => claims(p, f)));
        // No board, or a file no node names: one block per top-level directory.
        if (n) put(n.name, n.why, f);
        else put(f.includes('/') ? f.slice(0, f.indexOf('/') + 1) : ROOT_BLOCK, '', f);
    }
    return groups.map((g) => {
        const s = g.files.map((f) => stats.get(f) || { add: 0, del: 0, first: null, last: null, subjects: [] });
        const kinds = s.map((x) => (x.last === 'D' ? '-' : x.first === 'A' ? '+' : '~'));
        const subjects = [...new Set(s.flatMap((x) => x.subjects))];
        return {
            name: g.name,
            kind: kinds.every((k) => k === '+') ? '+' : kinds.every((k) => k === '-') ? '-' : '~',
            files: g.files.slice().sort(),
            add: s.reduce((n, x) => n + x.add, 0),
            del: s.reduce((n, x) => n + x.del, 0),
            evidence: evidenceOf(g.files, files, suiteOk),
            why: g.why || subjects.slice(0, 2).join('；'),
        };
    });
}

// The blocks alone, for a reader that has no card inputs (the v3 card endpoint). [] on any failed git read.
function blocksFor(root, gitDir, sessionId, data, run = git) {
    const d = data || {};
    if (!stampOf(d)) return [];
    let failed = false;
    const watched = (dir, args) => { const out = run(dir, args); if (out === null) failed = true; return out; };
    const range = rangeOf(gitDir, sessionId, d, watched);
    const files = filesOf(gitDir, range, watched);
    if (failed) return [];
    return blocksOf(root, d, files, statsOf(gitDir, range, run), suiteOkOf(root, d));
}

// Everything the card says, read once. `root` holds the registry and the handoffs, `gitDir` the history.
// Commits are this task's by range: all of those inside its merge where there is one, else HEAD..<its branch>;
// only on HEAD, shared with other tasks, are they picked by the Fankeel-Task trailer (rangeOf).
// Any failed git call (null, where nothing found is '') sets commitsError: a failed merge lookup would
// also have read the wrong range, so neither list is trusted then.
function cardInputs(root, gitDir, sessionId, data, run = git) {
    const d = data || {};
    const landAt = d.land ? Date.parse(d.land.at) : NaN;
    const stamp = stampOf(d);
    let commits = [];
    let files = [];
    let commitsError = null;
    let blocks = [];
    const watched = (dir, args) => { const out = run(dir, args); if (out === null && !commitsError) commitsError = 'git ' + args.join(' ') + ' failed'; return out; };
    if (stamp) {
        const range = rangeOf(gitDir, sessionId, d, watched);
        commits = (watched(gitDir, ['log', range.rev, '--no-merges', '--reverse', '--fixed-strings', ...range.keys, '--format=%h%x09%s']) || '')
            .split(/\r?\n/).filter((l) => l.includes('\t'))
            .map((l) => ({ sha: l.slice(0, l.indexOf('\t')), subject: l.slice(l.indexOf('\t') + 1) }));
        files = filesOf(gitDir, range, watched);
        // The stats go through `run`, not `watched`: a failed stats read leaves the counts at 0, not Commit 讀不到.
        if (!commitsError) blocks = blocksOf(root, d, files, statsOf(gitDir, range, run), suiteOkOf(root, d));
    }
    const fields = d.record && d.record.fields;
    const asked = askedOf(d);
    const downAt = typeof d.downAt === 'string' ? Date.parse(d.downAt) : NaN;
    const end = Number.isFinite(landAt) ? landAt : Number.isFinite(downAt) ? downAt : Date.now();
    const rows = filedRows(root, d, stageRows(d, end));
    return {
        task: typeof d.task === 'string' && d.task ? d.task : sessionId,
        ask: fields && typeof fields.ask === 'string' && fields.ask ? fields.ask : (typeof d.task === 'string' ? d.task : ''),
        decisions: decisionsOf(root, d, asked),
        tasks: tasksOf(root, d),
        rows,
        promises: promisesOf(root, gitDir, d, rows),
        // R11: the TODO ids the task closes, for 還欠's links.
        todos: registry.todosOf(d),
        intercepts: stamp ? intercepts.summary(root, { task: 'task-' + stamp }) : { total: 0, byRule: [], recent: [] },
        commits,
        files,
        blocks,
        commitsError,
        gap: gapOf(d.land),
        // R9: the head's 狀態, 停下原因 and 最後一題; R12: the design-redo count; the session, for 還欠's gate link.
        status: statusOf(root, d, asked),
        redo: redoOf(root, d),
        session: sessionId,
    };
}

// land-23, R14: the card's sections, one row each, in the order cardMd prints them.
// docs/90-agent/reference/task-card.md carries the same rows and
// tests/task-card-schema.test.js holds the two together. `shown` is what a
// reader puts on the first screen (`default`) or behind a fold (`folded`);
// every section is always written, 無 where it has nothing.
const WHEN = 'task.js land; land.js clean; task.js down';
const SECTIONS = [
    { heading: '要求', by: 'record.fields.ask (record.js write), else the task name', when: WHEN, required: true, shown: 'default' },
    { heading: '做到了沒', by: 'promisesOf: the R bullets of design.md, lib/thread.js commits and evidence', when: WHEN, required: true, shown: 'default' },
    { heading: '還欠', by: 'owedOf: promises neither run nor struck, reports not written, the stop', when: WHEN, required: true, shown: 'default' },
    { heading: '決定', by: 'handoff.answeredOf, the transcript design gates, then d.gates', when: WHEN, required: true, shown: 'default' },
    { heading: '各站', by: 'stageRows: registry moves, spend and burn', when: WHEN, required: true, shown: 'folded' },
    { heading: '攔截', by: 'intercepts.summary for task-<stamp>', when: WHEN, required: true, shown: 'folded' },
    { heading: 'Commit', by: 'git log by the Fankeel-Task trailer', when: WHEN, required: true, shown: 'folded' },
    { heading: '檔案', by: 'git log --name-only by the same trailer', when: WHEN, required: true, shown: 'folded' },
];

// The card, in the shape the 2026-11-12 batch index's 共用介面 table fixes. Every ASCII colon between two
// digits becomes ∶ (U+2236) last, so no free text a user or a commit wrote puts an HH:MM or HH:MM:SS on the card.
function cardMd(c) {
    const none = '無';
    const total = c.rows.reduce((s, r) => s + r.minutes, 0);
    const tasks = c.tasks == null ? none : c.tasks === 'unreadable' ? '讀不到' : c.tasks + ' 個';
    const out = ['# 任務卡：' + flat(c.task), ''];
    // R9: what the task is now, first. A task that did not land says why it stopped and its last gate.
    const s = c.status;
    if (s) {
        out.push('狀態：' + (s.state === 'landed' ? '已收尾' : s.state === 'unrecorded' ? '收尾沒記錄' : '停在 ' + (flat(s.stage) || none)));
        if (s.state !== 'landed') {
            out.push('停下原因：' + (s.reason ? flat(s.reason) : '沒寫原因'));
            out.push('最後一題：' + (s.last ? flat(s.last.header) + '→' + (s.last.picked == null ? '未回' : flat(s.last.picked)) : none));
        }
        out.push('');
    }
    out.push('總耗時：' + span(total) + '　拆出任務：' + tasks, '');
    out.push('## 要求', '', flat(c.ask) || none, '', '## 做到了沒', '');
    // R10: one row per promise; a task with none says so on one line.
    if (c.promises && !Array.isArray(c.promises) && c.promises.error) out.push('- 讀不到承諾的證據：' + flat(c.promises.error));
    else if (Array.isArray(c.promises) && c.promises.length) for (const p of c.promises) out.push('- ' + p.id + '｜' + p.state + '｜' + flat(p.text) + '｜' + flat(p.proof));
    else out.push('這個任務沒有列出承諾');
    // R11: who moves next on each thing still owed; the link is owedLink's, one of four forms or 無.
    out.push('', '## 還欠', '');
    const owed = owedOf(c);
    if (owed.length) for (const o of owed) out.push('- ' + o.who + '｜' + flat(o.what) + '｜' + owedLink(o.link));
    else out.push('沒有還欠');
    out.push('', '## 決定', '');
    if (c.decisions.length) for (const d of c.decisions) out.push('- ' + d.stage + '：' + flat(d.question) + ' → ' + flat(d.answer));
    else out.push('- ' + none);
    out.push('', '## 各站', '', '| 站 | 日期 | 耗時 | 花費 | 報告 |', '|---|---|---|---|---|');
    for (const r of c.rows) out.push('| ' + r.stage + ' | ' + r.date + ' | ' + span(r.minutes) + ' | ' + r.cost + ' | ' + (r.pathError ? r.report + '（讀不到：' + r.pathError + '）' : r.filed === false ? r.report + '（還沒寫）' : '[' + r.report + '](' + r.report + ')') + ' |');
    if (c.gap) out.push('', '收尾距離：領先 ' + c.gap.ahead + '、落後 ' + c.gap.behind + '、沒推 ' + (c.gap.unpushed == null ? '?' : c.gap.unpushed));
    // R12: beside 收尾距離, only for a route with design (redoCount gives null otherwise).
    if (c.redo) out.push('', '設計重來：' + c.redo.n + ' 次（' + (c.redo.by === 'stays' ? '停留' : '退回') + '）');
    out.push('', '## 攔截', '');
    const i = c.intercepts || { total: 0, byRule: [] };
    if (i.error) out.push('- 讀不到攔截紀錄：' + flat(i.error));
    else {
        out.push('- 共 ' + i.total + ' 次');
        for (const g of i.byRule) out.push('- ' + g.hook + ' ' + g.rule + '：' + g.n + ' 次');
    }
    out.push('', '## Commit', '');
    if (c.commitsError) out.push('- 讀不到 commit 紀錄');
    else if (c.commits.length) for (const k of c.commits) out.push('- `' + k.sha + '` ' + flat(k.subject));
    else out.push('- ' + none);
    out.push('', '## 檔案', '', ...(c.commitsError ? ['- 讀不到檔案紀錄'] : c.files.length ? treeLines(c.files) : ['- ' + none]));
    return out.join('\n').replace(/(\d):(?=\d)/g, '$1∶') + '\n';
}

if (require.main === module) persist(process.argv[2], process.argv[3]);

module.exports = { cardOf, linesOf, find, cardFor, settled, persist, stageRows, cardInputs, cardMd, blocksFor, SECTIONS, promiseRows, evidencePath, owedOf, owedLink };
