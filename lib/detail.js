'use strict';
// One session taken apart, for the station's detail panel: its context curve,
// the five largest rises and what caused them, its stage sequence with every
// backward step, each dispatch and what it cost, and a replay of what it did.
// Everything is read from files already on disk — the transcript, the agents'
// own transcripts, the workflow run files — and cached per session under
// `<configDir>/fankeel/station/cache/`, keyed on what those files look like, so
// a session is read again only when one of them has changed, and a session
// that has ended is read once.
//
// Two rules from the 2026-09-08 redesign hold for everything below: one series
// per chart, and every total the page prints is the sum of the rows printed
// under it, from the same source. So the rounding that makes a column add up
// happens here, once, and the page only adds.
const fs = require('node:fs');
const path = require('node:path');
const { readObject, readText } = require('./json.js');
const usage = require('./usage.js');
const prices = require('./prices.js');
const { BUSY } = require('./context.js');
const registry = require('./registry.js');
const ledger = require('./ledger.js');
const plantasks = require('./plantasks.js');
const docs = require('./docs.js');
const replay = require('./replay.js');
const { classForRoute, controlling } = require('./stages.js');
const profileLib = require('./profile.js');
const conversation = require('./conversation.js');

// ---- stage commands --------------------------------------------------------

// A heredoc body is text a command feeds itself, not a command. A commit
// message written with `<<'EOF'` can name `task.js stage build` on a line of its
// own, and read as a statement that line is a stage move nobody made.
const HEREDOC = /<<-?[ \t]*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1([^\n]*)\n[\s\S]*?\n[ \t]*\2[ \t]*(?=\n|$)/g;

// One shell command as statements, each a list of words. Quotes group, so a
// `git commit -m "... task.js stage build ..."` stays one word of a `git`
// statement — the 2026-09-11 mockup's first parse read exactly that as a
// backward move. `;`, `&`, `|` and a newline end a statement. A backslash is
// literal except before a newline, or before `"` or `\` inside double quotes:
// PowerShell writes paths with backslashes and they are not escapes there.
function statements(cmd) {
    const s = String(cmd || '').replace(HEREDOC, ' $3');
    const out = [];
    let words = [];
    let word = '';
    let has = false;
    let quote = null;
    const endWord = () => {
        if (has) words.push(word);
        word = '';
        has = false;
    };
    const endStatement = () => {
        endWord();
        if (words.length) out.push(words);
        words = [];
    };
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (quote) {
            if (c === quote) quote = null;
            else if (c === '\\' && quote === '"' && (s[i + 1] === '"' || s[i + 1] === '\\')) word += s[++i];
            else word += c;
            continue;
        }
        if (c === '"' || c === "'") {
            quote = c;
            has = true;
            continue;
        }
        if (c === '\\' && s[i + 1] === '\n') {
            i++;
            continue;
        }
        if (c === '\n' || c === ';' || c === '&' || c === '|') {
            endStatement();
            continue;
        }
        if (c === ' ' || c === '\t' || c === '\r') {
            endWord();
            continue;
        }
        word += c;
        has = true;
    }
    endStatement();
    return out;
}

const ASSIGN = /^[A-Za-z_][A-Za-z0-9_]*=/;
const NODE = /(^|[\\/])node(\.exe)?$/i;
const TASKJS = /(^|[\\/])task\.js$/;

// The `task.js` verbs a stage sequence is built from, out of one command: a
// statement whose program is `node` and whose script is `task.js`, after any
// `VAR=value` words in front. `start` enters the first stage of its `--route`,
// or `survey`, which every class's route begins with. `named` also reads which task
// (spend-quota design §1): `start`'s `--task`, `task "<name>"` — the rename, its
// words after the verb less any `--flag value` — and `down`; every item then carries
// `task`, null where the verb names none.
function taskCalls(cmd, named) {
    const out = [];
    const put = (c, task) => out.push(named ? Object.assign(c, { task }) : c);
    for (const words of statements(cmd)) {
        let i = 0;
        while (i < words.length && ASSIGN.test(words[i])) i++;
        if (!NODE.test(words[i] || '') || !TASKJS.test(words[i + 1] || '')) continue;
        const verb = words[i + 2];
        const arg = words[i + 3];
        if (verb === 'stage' && arg && !arg.startsWith('-')) put({ verb, stage: arg }, null);
        else if (verb === 'start') {
            const at = words.indexOf('--route', i);
            const route = at >= 0 && words[at + 1] ? words[at + 1].split(/[,\s]+/).filter(Boolean) : [];
            const t = words.indexOf('--task', i);
            put({ verb, stage: route[0] || 'survey' }, t >= 0 && words[t + 1] ? words[t + 1] : null);
        } else if (verb === 'route') put({ verb, stage: null }, null);
        else if (named && verb === 'task') {
            const rest = [];
            for (let k = i + 3; k < words.length; k++) {
                if (words[k].startsWith('--')) {
                    k++;
                    continue;
                }
                rest.push(words[k]);
            }
            const name = rest.join(' ').replace(/\s+/g, ' ').trim();
            if (name) put({ verb, stage: null }, name);
        } else if (named && verb === 'down') put({ verb, stage: null }, null);
    }
    return out;
}

// Every `task.js start|stage|route` the session ran, from its own Bash and
// PowerShell calls, in order, each stamped with the call's own timestamp —
// `moves` records when a hook first saw the change, which on 2026-09-11 was
// nineteen minutes after `start`. A call whose result came back as an error
// moved nothing and is dropped; one still waiting for its result is kept.
function stageCommands(entries, turnAt, named) {
    const out = [];
    const pending = new Map();
    (entries || []).forEach((e, i) => {
        if (!e || e.isSidechain === true || !e.message || !Array.isArray(e.message.content)) return;
        if (e.type === 'assistant') {
            for (const b of e.message.content) {
                if (!b || b.type !== 'tool_use' || (b.name !== 'Bash' && b.name !== 'PowerShell')) continue;
                const calls = taskCalls(b.input && b.input.command, named).map((c) => Object.assign({
                    at: Date.parse(e.timestamp), turn: turnAt ? turnAt(i) : null, verb: c.verb, stage: c.stage, text: '', ok: true,
                }, named ? { task: c.task } : {}));
                if (!calls.length) continue;
                out.push(...calls);
                pending.set(b.id, calls);
            }
            return;
        }
        if (e.type !== 'user') return;
        for (const b of e.message.content) {
            if (!b || b.type !== 'tool_result' || !pending.has(b.tool_use_id)) continue;
            const line = (usage.textOf(b.content).split('\n').find((l) => l.trim()) || '').trim().slice(0, 120);
            for (const c of pending.get(b.tool_use_id)) {
                c.ok = b.is_error !== true;
                c.text = line;
            }
            pending.delete(b.tool_use_id);
        }
    });
    return out.filter((c) => c.ok).map(({ ok, ...c }) => c);
}

const movesOf = (data) => (Array.isArray(data && data.moves) ? data.moves : [])
    .filter((m) => Array.isArray(m) && typeof m[0] === 'string' && Number.isFinite(m[1]));

// The stages in the order they were entered, each with where that came from.
// Commands first; `moves` only where there are none; the clock last, which
// keeps one window per stage and so cannot show a return. A command list that
// does not open with `start` — an adopted task, a transcript begun after the
// entry was — gets the entry's own first stage in front of it.
function stageSequence(commands, data) {
    const steps = [];
    const push = (stage, at, source) => {
        if (!steps.length || steps[steps.length - 1].stage !== stage) steps.push({ stage, at, source });
    };
    const cmds = (commands || []).filter((c) => (c.verb === 'start' || c.verb === 'stage') && c.stage);
    const moves = movesOf(data);
    if (cmds.length) {
        if (cmds[0].verb !== 'start') {
            const clock = registry.seriesOf(data || {});
            const first = moves.length ? { stage: moves[0][0], at: moves[0][1], source: 'moves' }
                : clock.length ? { stage: clock[0].stage, at: clock[0].from, source: 'clock' } : null;
            if (first && first.stage !== cmds[0].stage) push(first.stage, first.at, first.source);
        }
        for (const c of cmds) push(c.stage, c.at, 'cmd');
        return steps;
    }
    if (moves.length) {
        for (const [stage, at] of moves) push(stage, at, 'moves');
        return steps;
    }
    for (const w of registry.seriesOf(data || {})) push(w.stage, w.from, 'clock');
    return steps;
}

// A step to a stage earlier on the route than the one before it.
function backtracksOf(seq, route) {
    const r = Array.isArray(route) ? route : [];
    const out = [];
    for (let i = 1; i < (seq || []).length; i++) {
        const a = r.indexOf(seq[i - 1].stage);
        const b = r.indexOf(seq[i].stage);
        if (a >= 0 && b >= 0 && b < a) out.push({ i, from: seq[i - 1].stage, to: seq[i].stage, at: seq[i].at, since: seq[i - 1].at });
    }
    return out;
}

// ---- rounding --------------------------------------------------------------

// Round a column so its rounded cells add to its rounded total: floor every
// cell, then hand the units the floors lost to the cells with the largest
// remainders. Rounding each cell alone printed thirteen rows summing to $10.77
// under a total of $10.78.
function largestRemainder(values, unit) {
    const raw = (values || []).map((v) => (Number.isFinite(v) ? v : 0) / unit);
    const out = raw.map(Math.floor);
    let need = Math.round(raw.reduce((a, b) => a + b, 0)) - out.reduce((a, b) => a + b, 0);
    const order = raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    for (let k = 0; k < order.length && need > 0; k++, need--) out[order[k][1]] += 1;
    return out;
}

// ---- context ---------------------------------------------------------------

// The curve's points: request n's context at its own time. A request with no
// timestamp cannot be placed on a time axis, so it is counted instead, and
// points plus that count is the request count. Each point also carries what
// its request cost, priced under the id `models` files it under
// (lib/usage.js `billedAs`), so the points add up to `ownUsd`, except a
// request with no timestamp, which has no point.
function contextPoints(series) {
    const points = [];
    let noTime = 0;
    (series || []).forEach((r, i) => {
        if (!Number.isFinite(r.at)) { noTime += 1; return; }
        const p = { n: i + 1, t: r.at, y: r.context, model: r.model };
        if (r.tokens) p.usd = prices.costOf({ [r.billed || r.model]: r.tokens }).usd;
        points.push(p);
    });
    return { points, noTime };
}

// Every compaction of the main session (token-composition design §3): `n` is
// the first request after it, null when none came after; `t` its own time.
// A sidechain line is an agent's, not this session's.
function compactsOf(entries, seen) {
    const main = (entries || []).filter((e) => !e || e.isSidechain !== true);
    return conversation.spendOf(main, seen).marks.filter((m) => m.kind === 'compact').map((m) => {
        const t = m.at ? Date.parse(m.at) : NaN;
        return { n: m.n, t: Number.isFinite(t) ? t : null, pre: m.pre, post: m.post, trigger: m.trigger };
    });
}

const gist = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);

function labelOf(u) {
    if (!u) return 'tool result';
    const i = u.input || {};
    const file = i.file_path || i.notebook_path;
    const arg = file ? replay.tail(file) : (i.command || i.pattern || i.description || i.url || i.query || i.skill || '');
    return (u.name + ' ' + String(arg).replace(/\s+/g, ' ')).trim().slice(0, 80);
}

// What arrived before each request — every tool result, notification and
// prompt the parent received after the request before it — and the tool calls
// each request wrote.
function arrivals(entries, turnAt) {
    const uses = new Map();
    const own = new Map();
    const into = new Map();
    let buffer = [];
    let last = null;
    (entries || []).forEach((e, i) => {
        if (!e || e.isSidechain === true || !e.message || typeof e.message !== 'object') return;
        if (e.type === 'assistant') {
            const n = turnAt(i);
            if (n === null) return;
            if (n !== last) {
                into.set(n, buffer);
                buffer = [];
                last = n;
            }
            for (const b of Array.isArray(e.message.content) ? e.message.content : []) {
                if (!b || b.type !== 'tool_use') continue;
                const u = { name: b.name, input: b.input && typeof b.input === 'object' ? b.input : {} };
                uses.set(b.id, u);
                if (!own.has(n)) own.set(n, []);
                own.get(n).push(u);
            }
            return;
        }
        if (e.type !== 'user') return;
        const note = usage.notificationOf(e);
        if (note) {
            buffer.push({ k: 'notification', label: 'task-notification', chars: note.chars });
            return;
        }
        // System text — a skill loaded, a reminder, hook output — is named by its
        // opening words: `system text 23,600` alone did not say which one.
        const said = (text) => ({ k: e.isMeta ? 'meta' : 'prompt',
            label: e.isMeta ? 'system text: ' + gist(text) : 'prompt', chars: text.length });
        const content = e.message.content;
        if (typeof content === 'string') {
            buffer.push(said(content));
            return;
        }
        for (const b of Array.isArray(content) ? content : []) {
            if (b && b.type === 'tool_result') {
                buffer.push({ k: 'tool', label: labelOf(uses.get(b.tool_use_id)), chars: usage.textOf(b.content).length });
            } else if (b && b.type === 'text' && typeof b.text === 'string') {
                buffer.push(said(b.text));
            }
        }
    });
    return { into, own };
}

// The five largest rises from one request to the next, each with its cause:
// what arrived between them, largest first, or — when the previous response's
// own output tokens are at least half the rise — the model's own output.
// Thinking is stored as a signature only, so it cannot be measured here.
function risesOf(series, into, own, max) {
    const ups = [];
    for (let n = 2; n <= (series || []).length; n++) {
        const dy = series[n - 1].context - series[n - 2].context;
        if (dy > 0) ups.push({ n, dy });
    }
    ups.sort((x, y) => y.dy - x.dy || x.n - y.n);
    return ups.slice(0, max || 5).map(({ n, dy }) => {
        const a = series[n - 2];
        const b = series[n - 1];
        const came = ((into && into.get(n)) || []).slice().sort((x, y) => y.chars - x.chars);
        const wrote = ((own && own.get(n - 1)) || []).slice()
            .sort((x, y) => JSON.stringify(y.input).length - JSON.stringify(x.input).length);
        const self = { tok: a.output, label: wrote.length ? '上一回應寫的 ' + labelOf(wrote[0]) : '上一回應的文字' };
        return {
            n, from: n - 1, t: b.at, y0: a.context, y1: b.context, dy,
            cause: self.tok * 2 >= dy ? 'self' : 'in',
            self, top: came.slice(0, 3), restN: Math.max(came.length - 3, 0),
            restChars: came.slice(3).reduce((s, x) => s + x.chars, 0),
            inChars: came.reduce((s, x) => s + x.chars, 0),
        };
    });
}

// ---- tasks -----------------------------------------------------------------

const TASK_REF = /\btask\s+(\d+)\b/i;

// The plan bucket of a project with no docs.json, or one whose buckets give
// no `role: plan`: `docs/plans`, the flat and phased presets' spelling — the
// same fallback `lib/render.js`'s `planDir` takes.
const NO_TREE = { buckets: [{ path: 'docs/plans', role: 'plan' }] };

// The file a claim names when it is a plan: a markdown file on disk, filed
// under the project's own `role: plan` bucket (`docs.roleOf`), and not the
// design beside it. A claim may be written from the registry root or from the
// project, so both are tried, as before; the bucket test is on the path
// relative to the project, which is where docs.json's buckets are rooted.
// A landed plan is archived: `land` moves it, by its basename, into the
// project's `role: archive` bucket, and the claim still names where it was.
// So when the claimed file is gone and the claim is in the plan bucket, each
// archive bucket is looked in for the same name (design §6). A plan still in
// the plan bucket is always the one taken.
function planFileOf(root, data, tree, projectRoot, claim) {
    if (!/\.md$/.test(claim) || /-design\.md$/.test(claim)) return null;
    const candidates = [path.resolve(root, claim)];
    if (data && data.project) candidates.push(path.resolve(root, data.project, claim));
    const hasPlan = tree && tree.buckets.some((b) => b.role === 'plan');
    const planTree = hasPlan ? tree : NO_TREE;
    const relOf = (f) => path.relative(projectRoot, f).split(path.sep).join('/');
    const file = candidates.find((f) => fs.existsSync(f));
    if (file) return docs.roleOf(planTree, relOf(file)) === 'plan' ? file : null;
    const archives = tree ? tree.buckets.filter((b) => b.role === 'archive') : [];
    if (!archives.length || !candidates.some((f) => docs.roleOf(planTree, relOf(f)) === 'plan')) return null;
    const name = path.basename(claim);
    for (const b of archives) {
        const archived = path.join(projectRoot, b.path, name);
        if (fs.existsSync(archived)) return archived;
    }
    return null;
}

// A `Files:` path without the `:12` or `:12-40` it may end in — the strip
// `plantasks.conflict` reads every path through, so the two agree on "same file".
const barePath = (p) => String(p || '').replace(/:\d+(-\d+)?$/, '');
const firstShared = (x, y, norm) => {
    const f = norm || ((p) => p);
    const ys = (y || []).map(f);
    return (x || []).map(f).find((p) => ys.includes(p)) || null;
};

// What a refused pair shares, once `plantasks.conflict` has named the
// predicate: the path both touch for `files`, the path one reads while the
// other changes it for `read`, the identifier one produces and the other
// consumes for `interface`, and nothing for `undeclared`. The verdict is
// plantasks' alone; this only names its evidence, for the page to say why.
function sharedOf(a, b, kind) {
    // A `Delete:` is a write, as `plantasks.conflict` counts it; a hand-built
    // task may carry no `delete` at all.
    const writes = (t) => [...t.modify, ...(t.delete || [])];
    if (kind === 'files') {
        for (const [x, y] of [[writes(a), writes(b)], [writes(a), b.test], [a.test, writes(b)], [a.test, b.test]]) {
            const hit = firstShared(x, y, barePath);
            if (hit) return hit;
        }
        return null;
    }
    const owned = (t) => [...writes(t), ...t.test];
    if (kind === 'read') return firstShared(a.read, owned(b), barePath) || firstShared(b.read, owned(a), barePath);
    if (kind === 'interface') return firstShared(a.consumes, b.produces) || firstShared(b.consumes, a.produces);
    return null;
}

// For each task in plan order, every earlier task it may not run beside, as
// `{ n, kind, file }` with `kind` the word `plantasks.conflict` returned.
// Every earlier task, not only the one before it: the station's plan tab draws
// one 等 line per refused pair, so its lines and plantasks' refusals are one
// count (docs/90-agent/plans/2026-10-18-plan-gate-page-design.md §1).
function waitsOf(tasks) {
    return tasks.map((t, i) => tasks.slice(0, i).map((e) => {
        const kind = plantasks.conflict(e, t);
        return kind ? { n: e.n, kind, file: sharedOf(e, t, kind) } : null;
    }).filter(Boolean));
}

// A claimed plan with nothing to draw, said rather than dropped: `unreadable`
// for a file that is there and will not open, `no tasks` for one with no
// `## Task N:` heading. A claim whose file is gone is still skipped.
const unusable = (plan, error) => ({ plan, error, ledgerLines: 0, tasks: [], groups: [], unmatched: [] });

// The station numbers a plan's groups the way `ledger.js groups` does: by
// dependency depth when build runs under a stage agent, greedily otherwise.
function brainBuildOf(root, data) {
    try {
        return controlling('build', profileLib.profileFor(root, data || {}).values);
    } catch (e) {
        return false;
    }
}

// The plan this session built from, per plan it claimed: its tasks with what
// the ledger says of each, the groups `plantasks` would dispatch them in, and
// the parallel hint. A task unfinished has no `Task` line in the ledger, so
// the rows come from the plan and such a task reads `no ledger line` rather
// than a guess. A dispatch is tied to a task by `task N` in its label and by
// nothing else; the ones that name no task are listed, not guessed at. Each
// task also carries what the plan declared of it — its files, its Dispatch
// line's fields — and `waits`, for the station's plan tab.
function tasksOf(root, data, rows) {
    const claims = registry.claimsOf(data);
    if (!claims.some((c) => /.md$/.test(c))) return [];
    const out = [];
    const projectRoot = docs.projectRootsFor(root, data && data.project ? [data.project] : [], docs.warnOnce)[0] || root;
    const { tree } = docs.read(projectRoot);
    for (const claim of claims) {
        const planFile = planFileOf(root, data, tree, projectRoot, claim);
        if (!planFile) continue;
        const text = readText(planFile);
        if (text === null) { out.push(unusable(claim, 'unreadable')); continue; }
        const tasks = plantasks.parseTasks(text);
        if (!tasks.length) { out.push(unusable(claim, 'no tasks')); continue; }
        const waits = waitsOf(tasks);
        const ledgerText = readText(ledger.ledgerPath(root, claim)) || '';
        const lines = ledger.completions(ledgerText);
        // The gate tab's fix and ruling counts: every `Fix:` line, each task's by its `task <n>`, and every `Ruling:` line.
        const fixed = ledger.fixes(ledgerText);
        const rulings = ledgerText.split(/\r?\n/).filter((l) => /^Ruling: /.test(l.trim())).length;
        const done = new Map(lines.map((c) => [c.n, c]));
        const turns = new Map();
        const unmatched = new Set();
        for (const r of rows || []) {
            const m = TASK_REF.exec(r.label || '');
            const n = m ? Number(m[1]) : null;
            if (n === null || !tasks.some((t) => t.n === n)) {
                unmatched.add(r.label || r.id);
                continue;
            }
            if (!turns.has(n)) turns.set(n, new Set());
            if (Number.isFinite(r.turn)) turns.get(n).add(r.turn);
        }
        const sorted = (set) => [...(set || [])].sort((a, b) => a - b);
        out.push({
            plan: claim,
            ledgerLines: lines.length,
            fixes: fixed.length, rulings,
            tasks: tasks.map((t, i) => ({
                n: t.n, title: t.name, line: t.line, body: t.body,
                status: done.has(t.n) ? 'complete' : 'no ledger line',
                range: done.has(t.n) ? done.get(t.n).range : null,
                fixes: fixed.filter((f) => f.task === t.n).length,
                turns: sorted(turns.get(t.n)),
                modify: t.modify, test: t.test, read: t.read,
                consumes: t.consumes, produces: t.produces,
                dispatch: t.dispatch, model: t.model, effort: t.effort,
                waits: waits[i],
            })),
            groups: plantasks.surfaces(tasks, { levels: brainBuildOf(root, data) }).map((g, i) => {
                const seen = new Set();
                for (const n of g.tasks) for (const t of turns.get(n) || []) seen.add(t);
                return { g: i + 1, tasks: g.tasks, surface: g.surface, turns: sorted(seen), hint: g.tasks.length > 1 && seen.size > 1 };
            }),
            unmatched: [...unmatched],
        });
    }
    return out;
}

// ---- by day ----------------------------------------------------------------

// The five token kinds, in the order `prices.perMillion` lists them.
const KINDS = ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];

// The calendar day an epoch-ms time falls on, in the time zone of the machine
// running this: the page's bars are that machine's days.
function dayOf(t) {
    const d = new Date(t);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// The stage a moment belongs to: the last step of `seq` not later than it, and
// null before the first. Every step is looked at: a sequence whose commands do
// not open with `start` has the entry's first stage put in front, and a hook
// may have stamped that one later than the command after it.
function stageWhen(seq, t) {
    let stage = null;
    for (const s of seq || []) if (s.at <= t) stage = s.stage;
    return stage;
}

// The tasks one session ran, in order (spend-quota design §1). `named` is
// stageCommands(…, true): `start` opens a task under its `--task`, else the entry's
// `fallback`; `task "<name>"` closes the open one and opens the renamed one; `down`
// closes it. A transcript whose first such command is not `start` — an adopted task,
// one begun after the entry — opens one under `fallback` at its first request. The
// last open task ends at `lastAt`. Each carries the `seq` stages and the gate `waits`
// that fall inside it, clipped to it.
function segmentsOf(named, seq, waits, firstAt, lastAt, fallback) {
    const out = [];
    let open = null;
    const close = (at) => {
        if (open && at >= open.start) out.push({ task: open.task, start: open.start, end: at });
        open = null;
    };
    const list = (named || []).filter((c) => Number.isFinite(c.at) && (c.verb === 'start' || c.verb === 'task' || c.verb === 'down'));
    if (Number.isFinite(firstAt) && fallback && (!list.length || list[0].verb !== 'start')) open = { task: fallback, start: firstAt };
    for (const c of list) {
        if (c.verb === 'start') {
            close(c.at);
            open = { task: c.task || fallback || '', start: c.at };
        } else if (c.verb === 'task' && c.task) {
            if (open && open.task === c.task) continue;
            close(c.at);
            open = { task: c.task, start: c.at };
        } else if (c.verb === 'down') close(c.at);
    }
    if (open) close(Number.isFinite(lastAt) ? Math.max(lastAt, open.start) : open.start);
    const steps = seq || [];
    return out.map((g) => ({
        task: g.task, start: g.start, end: g.end,
        stages: steps.map((s, i) => ({ stage: s.stage, start: Math.max(s.at, g.start), end: Math.min(i + 1 < steps.length ? steps[i + 1].at : g.end, g.end) }))
            .filter((s) => s.end > s.start),
        gates: (waits || []).map((w) => ({ start: Math.max(w.askedAt, g.start), end: Math.min(w.answeredAt, g.end) }))
            .filter((w) => w.end > w.start),
    }));
}

// The task a moment belongs to: the last segment holding it, so a request at a rename
// goes to the new name; null outside every segment.
function taskWhen(segments, t) {
    let task = null;
    for (const g of segments || []) if (g.start <= t && t <= g.end) task = g.task;
    return task;
}

// Spend in five-minute bins, `[[binStart, usd]]` oldest first — what the quota tabs
// split a rise by (spend-quota design §4). A request with no time or no price is out.
const BIN_MS = 5 * 60e3;
function binsOf(calls) {
    const by = new Map();
    for (const c of calls) {
        if (!Number.isFinite(c.at)) continue;
        const cost = costSplit(c.model, c.tokens);
        if (!cost) continue;
        const t = Math.floor(c.at / BIN_MS) * BIN_MS;
        by.set(t, (by.get(t) || 0) + KINDS.reduce((n, k) => n + cost[k], 0));
    }
    return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([t, usd]) => [t, Math.round(usd * 1e6) / 1e6]);
}

// [from, to) cut at local midnights, as day to milliseconds; nothing for an
// empty interval or one with an unknown end.
function perDay(from, to) {
    const out = new Map();
    if (!Number.isFinite(from) || !Number.isFinite(to)) return out;
    for (let t = from; t < to;) {
        const d = new Date(t);
        const next = Math.min(to, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime());
        out.set(dayOf(t), (out.get(dayOf(t)) || 0) + next - t);
        t = next;
    }
    return out;
}

// USD per token kind for one model's tokens, at the rates `prices.costOf`
// uses; null for a model the table has no rate for, so an unpriced row reads
// as unpriced rather than as free.
function costSplit(model, tokens) {
    const r = prices.rateFor(model);
    if (!r) return null;
    const out = {};
    for (const k of KINDS) out[k] = tokens[k] * r[k] / 1e6;
    return out;
}

// A dispatch row's cost per token kind, its priced models summed; null when
// none of them is priced.
function rowCost(models) {
    let out = null;
    for (const [id, m] of Object.entries(models || {})) {
        const c = costSplit(id, m);
        if (!c) continue;
        if (!out) out = { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
        for (const k of KINDS) out[k] += c[k];
    }
    return out;
}

// One row per stage: how many of the session's own requests it held, how
// many already carried `BUSY` tokens or more, and what those turns cost — the
// same `series` `daysOf` folds by day, grouped by stage alone this time, so a
// session page can show stage by stage where the context-handoff gate
// (`lib/context.js`'s `contextLine`) would have fired. `series` and `seq` are
// `extract()`'s own, so nothing here reads the transcript a second time, and
// no new field is recorded on the entry — this is derived, the way `days` is.
function loopsOf(series, seq) {
    const by = new Map();
    for (const r of series || []) {
        const stage = stageWhen(seq, r.at);
        if (!by.has(stage)) by.set(stage, { stage, turns: 0, over: 0, overUsd: 0, estimated: false });
        const row = by.get(stage);
        row.turns += 1;
        if (r.context >= BUSY) {
            row.over += 1;
            const c = costSplit(r.model, r.tokens);
            row.overUsd += c ? KINDS.reduce((n, k) => n + c[k], 0) : 0;
            if (c && prices.rateFor(r.model).estimated) row.estimated = true;
        }
    }
    return [...by.values()];
}

// One row per (day, stage, model, who, agent type, task), summed from single requests, so a
// session that runs past midnight is spent on both days. `calls` is every
// request of the session and of its agents as `{ at, model, tokens, who, type }`. A
// request with no time has no day; its row says `day: null` rather than leave
// the rows short of the session's `usd`.
function daysOf(calls, seq) {
    const rows = new Map();
    for (const c of calls) {
        const day = Number.isFinite(c.at) ? dayOf(c.at) : null;
        const stage = stageWhen(seq, c.at);
        const task = c.task || null;
        const key = JSON.stringify([day, stage, c.model, c.who, c.type || null, task]);
        if (!rows.has(key)) {
            rows.set(key, Object.assign({ day, stage, model: c.model, who: c.who, type: c.type || null, tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } }, task ? { task } : {}));
        }
        const row = rows.get(key);
        for (const k of KINDS) row.tokens[k] += c.tokens[k];
    }
    const order = { main: 0, agent: 1, workflow: 2 };
    return [...rows.values()]
        .map((row) => {
            const cost = costSplit(row.model, row.tokens);
            const rate = prices.rateFor(row.model);
            return Object.assign(row, { cost, usd: cost ? KINDS.reduce((n, k) => n + cost[k], 0) : null, estimated: Boolean(rate && rate.estimated) });
        })
        .sort((a, b) => String(a.day).localeCompare(String(b.day)) || order[a.who] - order[b.who]);
}

// Every gate the session put to the person, an AskUserQuestion and the tool
// result that answered it, read off the entries themselves: the replay keeps
// at most `MAX_EVENTS` rows, and a wait it dropped would drop out of the time.
function gateWaitsOf(entries, seq) {
    const asked = new Map();
    const out = [];
    for (const e of entries || []) {
        if (!e || e.isSidechain === true || !e.message || !Array.isArray(e.message.content)) continue;
        const at = Date.parse(e.timestamp);
        for (const b of e.message.content) {
            if (!b) continue;
            if (e.type === 'assistant' && b.type === 'tool_use' && b.name === 'AskUserQuestion') asked.set(b.id, at);
            if (e.type !== 'user' || b.type !== 'tool_result' || !asked.has(b.tool_use_id)) continue;
            const askedAt = asked.get(b.tool_use_id);
            asked.delete(b.tool_use_id);
            if (Number.isFinite(askedAt) && Number.isFinite(at)) out.push({ askedAt, answeredAt: at, stage: stageWhen(seq, askedAt) });
        }
    }
    return out;
}

// Where the session's time went, as `{ day, stage, who, ms }`. `main` is each
// step of `seq` to the next, the last one to the last request, less the waits
// inside it; `wait` is each wait; `agent` and `workflow` run from an agent
// file's first request to its last, at the stage it began in. Steps and waits
// are clipped to the session's first and last request, `firstAt` and `lastAt`:
// a step stamped long before anything ran, down to a few milliseconds past the
// epoch, would otherwise be cut into one row per day all the way back to it.
// Every interval is cut at local midnights.
function spansOf(seq, waits, firstAt, lastAt, agents) {
    const rows = new Map();
    const add = (day, stage, who, ms) => {
        const key = JSON.stringify([day, stage, who]);
        if (!rows.has(key)) rows.set(key, { day, stage, who, ms: 0 });
        rows.get(key).ms += ms;
    };
    if (Number.isFinite(firstAt) && Number.isFinite(lastAt)) {
        (seq || []).forEach((s, i) => {
            const end = i + 1 < seq.length ? seq[i + 1].at : lastAt;
            const from = Math.max(s.at, firstAt);
            const to = Math.min(end, lastAt);
            const main = perDay(from, to);
            for (const w of waits) {
                for (const [day, ms] of perDay(Math.max(w.askedAt, from), Math.min(w.answeredAt, to))) main.set(day, main.get(day) - ms);
            }
            for (const [day, ms] of main) if (ms > 0) add(day, s.stage, 'main', ms);
        });
        for (const w of waits) {
            for (const [day, ms] of perDay(Math.max(w.askedAt, firstAt), Math.min(w.answeredAt, lastAt))) add(day, w.stage, 'wait', ms);
        }
    }
    for (const a of agents) for (const [day, ms] of perDay(a.from, a.to)) add(day, a.stage, a.who, ms);
    return [...rows.values()].sort((a, b) => a.day.localeCompare(b.day));
}

// ---- the cache -------------------------------------------------------------

// 7 carries the main session's `effort`; 8 adds per-day `estimated`; 9 stops reading a compaction summary as a prompt; 10 files agents' days rows by agent type; 11 adds `segments`, `bins` and a `task` on days rows; 12 adds each point's `usd` and `compacts`; 13 reads an agent that answered its SubagentHandback as finished (`open: false`, station-110).
const VERSION = 13;

function cachePath(configDir, sessionId) {
    return path.join(String(configDir == null ? '' : configDir), 'fankeel', 'station', 'cache', sessionId + '.json');
}

// Claude Code files a transcript as `projects/<slug>/<session>.jsonl`, and the
// slug is the launch directory — which the entry does not record and which need
// not be the registry's root. So without an index every project directory is
// asked for this one file name: 4753 stats per call on 2026-10-21, ~400 ms. Kept
// for a projects/ that cannot be read as a whole.
function walkFor(configDir, sessionId) {
    const base = path.join(String(configDir == null ? '' : configDir), 'projects');
    let dirs;
    try {
        dirs = fs.readdirSync(base);
    } catch (e) {
        return null;
    }
    for (const d of dirs) {
        const file = path.join(base, d, sessionId + '.jsonl');
        try {
            if (fs.statSync(file).isFile()) return file;
        } catch (e) { /* not this project */ }
    }
    return null;
}

const fileAt = (file) => {
    try {
        return fs.statSync(file).isFile();
    } catch (e) {
        return false;
    }
};

// Every transcript under one projects/, session id to path. The first of two
// same-named files wins. A projects/ that cannot be read for a reason other than
// being absent is null, not empty: `findTranscript` then asks `transcriptOf`,
// which walks each directory on its own, rather than showing every session as
// having no transcript.
function readIndex(base) {
    const index = new Map();
    let dirs;
    try {
        dirs = fs.readdirSync(base);
    } catch (e) {
        return e && e.code === 'ENOENT' ? index : null;
    }
    for (const d of dirs) {
        let names;
        try {
            names = fs.readdirSync(path.join(base, d), { withFileTypes: true });
        } catch (e) { continue; }
        for (const n of names) {
            if (!n.name.endsWith('.jsonl')) continue;
            const full = path.join(base, d, n.name);
            // A regular file, or a link that resolves to one: what `walkFor` accepts.
            let ok = n.isFile();
            if (!ok && n.isSymbolicLink()) ok = fileAt(full);
            const id = n.name.slice(0, -'.jsonl'.length);
            if (ok && !index.has(id)) index.set(id, full);
        }
    }
    return index;
}

// The index, held per projects/ for the life of the process (a server's; a CLI
// run reads it once). Read again when projects/ itself moved — a new project
// directory — when it is older than INDEX_MS, or when the caller asks `fresh`.
// A new transcript inside a project directory already indexed moves only that
// directory, not projects/ (a directory's mtime moves for its direct children
// alone), so a miss is what finds it: `transcriptOf` asks `fresh` once.
const INDEX_MS = 60000;
const indexes = new Map();
function transcriptIndex(configDir, opts) {
    const base = path.join(String(configDir == null ? '' : configDir), 'projects');
    let mtime;
    try {
        mtime = fs.statSync(base).mtimeMs;
    } catch (e) {
        indexes.delete(base);
        return e && e.code === 'ENOENT' ? new Map() : null;
    }
    const now = Date.now();
    const held = indexes.get(base);
    if (held && !(opts && opts.fresh) && held.mtime === mtime && now - held.at < INDEX_MS) return held.index;
    const index = readIndex(base);
    if (index) indexes.set(base, { mtime, at: now, index });
    else indexes.delete(base);
    return index;
}

// One session's transcript, from the held index: a hit is checked with a stat
// of the file itself, and a miss reads the index again once before saying none.
function transcriptOf(configDir, sessionId) {
    const at = (index) => {
        const file = index ? index.get(sessionId) : null;
        return file && fileAt(file) ? file : null;
    };
    const index = transcriptIndex(configDir);
    if (index === null) return walkFor(configDir, sessionId);
    return at(index) || at(transcriptIndex(configDir, { fresh: true }));
}

// todo-12 (docs/90-agent/todo/todo-12.md): the transcript `todo.js done --session`
// reads the user's words from should not be a jsonl an agent dropped under
// projects/. On top of `transcriptOf`'s file-name match. What this establishes:
// the file is named for the id, its last `sessionId` is that id, and the session
// the caller names (when it names one) wrote no file of that name with a file
// tool or a shell command spelling it. What it cannot establish: that Claude
// Code wrote it. An agent that sets CLAUDE_CODE_SESSION_ID itself, or clears it,
// and writes the id into the entries passes; so does a file whose name a shell
// builds at run time (the substring check never sees it). The empty caller stays
// permissive on purpose: todo.js done from a plain terminal has none
// (tests/todo-done-verify.test.js). A caller that is named but has no transcript
// is refused. Open hole, not closed here: the caller is read from the agent's
// own environment.
// - the last entry carrying a `sessionId` names this id. A forked session opens
//   with its parent's lines and ends in its own: 191 of 191 transcripts in one
//   projects/ directory passed this on 2026-11-29, 2 of them forks. The file's
//   last TAIL_BYTES are read first, the whole file only when they hold none;
// - when the caller names a session (`opts.caller`, else the environment's
//   CLAUDE_CODE_SESSION_ID) other than this one, neither that session's
//   transcript nor any of its subagents' holds a Write, Edit, MultiEdit or
//   NotebookEdit of `<id>.jsonl`, or a Bash or PowerShell command naming it.
// Null on any miss; lib/todo.js then says there is no transcript for it.
const TAIL_BYTES = 1 << 20;
const lastSessionIdIn = (text) => {
    let last = null;
    for (const line of text.split('\n')) {
        let e;
        try {
            e = JSON.parse(line);
        } catch (err) { continue; }
        if (e && typeof e.sessionId === 'string') last = e.sessionId;
    }
    return last;
};
function lastSessionId(file) {
    let fd;
    try {
        fd = fs.openSync(file, 'r');
        const size = fs.fstatSync(fd).size;
        const want = Math.min(size, TAIL_BYTES);
        const buf = Buffer.alloc(want);
        fs.readSync(fd, buf, 0, want, size - want);
        const last = lastSessionIdIn(buf.toString('utf8'));
        return last !== null || want === size ? last : lastSessionIdIn(fs.readFileSync(file, 'utf8'));
    } catch (e) {
        return null;
    } finally {
        if (fd !== undefined) fs.closeSync(fd);
    }
}

const WRITERS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);
const SHELLS = new Set(['Bash', 'PowerShell']);
function wroteIn(file, name) {
    let text;
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        return false;
    }
    for (const line of text.split('\n')) {
        let e;
        try {
            e = JSON.parse(line);
        } catch (err) { continue; }
        const content = e && e.message && Array.isArray(e.message.content) ? e.message.content : [];
        for (const c of content) {
            if (!c || c.type !== 'tool_use' || !c.input) continue;
            const target = c.input.file_path || c.input.notebook_path;
            if (WRITERS.has(c.name) && typeof target === 'string' && target.split(/[\\/]/).pop() === name) return true;
            if (SHELLS.has(c.name) && typeof c.input.command === 'string' && c.input.command.includes(name)) return true;
        }
    }
    return false;
}

function callerWrote(configDir, caller, name) {
    const own = transcriptOf(configDir, caller);
    if (!own) return true;
    const files = [own];
    const subs = path.join(path.dirname(own), caller, 'subagents');
    try {
        for (const f of fs.readdirSync(subs)) if (f.endsWith('.jsonl')) files.push(path.join(subs, f));
    } catch (e) { /* no subagents */ }
    return files.some((f) => wroteIn(f, name));
}

function harnessTranscriptOf(configDir, sessionId, opts) {
    const id = String(sessionId == null ? '' : sessionId);
    const file = id ? transcriptOf(configDir, id) : null;
    if (!file || path.basename(file) !== id + '.jsonl') return null;
    if (lastSessionId(file) !== id) return null;
    const env = (opts && opts.env) || process.env;
    const caller = opts && typeof opts.caller === 'string' ? opts.caller : String(env.CLAUDE_CODE_SESSION_ID || '');
    if (caller && caller !== id && callerWrote(configDir, caller, id + '.jsonl')) return null;
    return file;
}

// A gather hands its index in; a file it names that Claude Code has deleted
// since is no transcript, so `readDetail` falls back to the kept cache rather
// than extracting an empty one over it. When the index (or `transcriptOf`) has
// no such session, the registry entry's own `data.transcript` is used if it is
// an existing file; only when that is missing too is there no transcript, and
// `readDetail` falls back to the kept cache.
const findTranscript = (configDir, sessionId, o, data) => {
    const own = data && typeof data.transcript === 'string' && data.transcript && fileAt(data.transcript)
        ? data.transcript : null;
    if (!(o.transcripts instanceof Map)) return transcriptOf(configDir, sessionId) || own;
    const file = o.transcripts.get(sessionId);
    return file && fileAt(file) ? file : own;
};

// The size and mtime of the transcript, every agent file and every run file,
// summed and maxed. A directory's own mtime does not move when a file inside
// it grows, so the files are what is stat-ed.
function keyOf(transcript) {
    const dir = usage.sessionDirOf(transcript);
    const files = [transcript].concat(dir ? usage.agentFiles(dir) : []);
    try {
        for (const n of fs.readdirSync(path.join(dir, 'workflows'))) {
            if (n.endsWith('.json')) files.push(path.join(dir, 'workflows', n));
        }
    } catch (e) { /* no runs */ }
    let count = 0;
    let size = 0;
    let mtime = 0;
    for (const f of files) {
        try {
            const st = fs.statSync(f);
            count += 1;
            size += st.size;
            mtime = Math.max(mtime, st.mtimeMs);
        } catch (e) { /* gone between readdir and stat */ }
    }
    return count + ':' + size + ':' + Math.floor(mtime);
}


function extract(transcript, sessionId, data) {
    const d = data || {};
    const entries = usage.entriesOf(transcript) || [];
    const turnAt = usage.turnIndex(entries);
    const seen = usage.summarise(transcript, { series: true });
    const series = seen ? seen.series : [];
    const { points, noTime } = contextPoints(series);
    // The task names ride along (spend-quota design §1); everything else reads the
    // commands as it did, without `task`/`down` and without the `task` field.
    const named = stageCommands(entries, turnAt, true);
    const commands = named.filter((c) => c.verb !== 'task' && c.verb !== 'down').map(({ task, ...c }) => c);
    const route = Array.isArray(d.route) ? d.route : [];
    const seq = stageSequence(commands, d);
    const backs = backtracksOf(seq, route);
    const { into, own } = arrivals(entries, turnAt);
    const found = usage.dispatchesOf(transcript) || { dispatches: [], rows: [], runs: [] };
    const steps = {};
    const unpriced = new Set();
    const estimated = new Set();
    // Every request of the session and of its agents, one by one, for `days`.
    const calls = series.map((c) => ({ at: c.at, model: c.model, tokens: c.tokens, who: 'main', type: null }));
    const rows = found.rows.map((r) => {
        const cost = prices.costOf(r.models);
        for (const id of cost.unpriced) unpriced.add(id);
        for (const id of cost.estimated) estimated.add(id);
        if (r.file) steps[r.id] = replay.stepsOf(r.file);
        const { file, models, series: agentCalls, ...rest } = r;
        const who = r.surface === 'workflow' ? 'workflow' : 'agent';
        for (const c of agentCalls) calls.push({ at: c.at, model: c.model, tokens: c.tokens, who, type: usage.agentTypeKey(r.agentType) });
        return Object.assign(rest, { usd: cost.priced.length ? cost.usd : 0, unpriced: cost.unpriced, estimated: cost.estimated, cost: rowCost(models) });
    });
    const cents = largestRemainder(rows.map((r) => r.usd), 0.01);
    const ktok = largestRemainder(rows.map((r) => r.tokens), 1000);
    const secs = largestRemainder(rows.map((r) => r.durMs), 1000);
    rows.forEach((r, i) => {
        r.c = cents[i];
        r.k = ktok[i];
        r.s = secs[i];
    });
    const ownCost = seen ? prices.costOf(seen.usage.models) : { usd: 0, priced: [], unpriced: [], estimated: [] };
    for (const id of ownCost.unpriced) unpriced.add(id);
    for (const id of ownCost.estimated) estimated.add(id);
    const agents = usage.agentsOf(transcript);
    // A compaction's summary is a `user` line Claude Code wrote, not a prompt
    // (`isCompactSummary`, read the same way in lib/conversation.js). Nulled
    // rather than removed, so `turnAt`'s indices still line up.
    const typed = entries.map((e) => (e && e.isCompactSummary === true ? null : e));
    const replayed = replay.eventsOf(typed, { commands, dispatches: found.dispatches, turnAt });
    let peak = null;
    for (const p of points) if (!peak || p.y > peak.y) peak = p;
    const agentUsd = rows.reduce((n, r) => n + r.usd, 0);
    const ownUsd = ownCost.priced.length ? ownCost.usd : 0;
    const waits = gateWaitsOf(entries, seq);
    const times = series.map((c) => c.at).filter(Number.isFinite);
    const firstAt = times.length ? times.reduce((a, b) => Math.min(a, b)) : null;
    const lastAt = times.length ? times.reduce((a, b) => Math.max(a, b)) : null;
    const spans = spansOf(seq, waits, firstAt, lastAt, rows.filter((r) => Number.isFinite(r.from)).map((r) => ({
        from: r.from, to: r.to, who: r.surface === 'workflow' ? 'workflow' : 'agent', stage: stageWhen(seq, r.from),
    })));
    const segments = segmentsOf(named, seq, waits, firstAt, lastAt, typeof d.task === 'string' ? d.task : '');
    for (const c of calls) {
        const t = taskWhen(segments, c.at);
        if (t) c.task = t;
    }
    return {
        v: VERSION, sessionId,
        project: typeof d.project === 'string' ? d.project : '',
        day: typeof d.started === 'string' ? d.started.slice(0, 10) : null,
        class: typeof d.class === 'string' && d.class ? d.class : classForRoute(route),
        route, stage: typeof d.stage === 'string' ? d.stage : '',
        model: seen ? seen.model : null,
        effort: seen && seen.effort ? seen.effort : null,
        requests: seen ? seen.usage.requests : 0,
        wakes: seen ? seen.usage.wakes : 0,
        ownUsd, agentUsd, usd: ownUsd + agentUsd, unpriced: [...unpriced], estimated: [...estimated],
        days: daysOf(calls, seq), spans, waits, segments, bins: binsOf(calls),
        loops: loopsOf(series, seq),
        points, noTime, compacts: compactsOf(entries, seen), peak: peak ? peak.y : 0, peakN: peak ? peak.n : null,
        rises: risesOf(series, into, own, 5),
        marks: commands.map((c) => ({ t: c.at, kind: c.verb, stage: c.stage, text: c.text, turn: c.turn }))
            .concat(seq.filter((s) => s.source !== 'cmd').map((s) => ({ t: s.at, kind: s.source, stage: s.stage, text: '', turn: null }))),
        seq, seqSource: seq.some((s) => s.source === 'cmd') ? 'task.js' : seq.length ? seq[0].source : null,
        backs, backtracks: backs.length,
        dispatches: found.dispatches, rows, runs: found.runs,
        agentCents: cents.reduce((a, b) => a + b, 0),
        agentsTotal: agents
            ? { cents: Math.round(prices.costOf(agents.models).usd * 100), tokens: usage.tokensOf(usage.splitOf(agents.models)), wallMs: agents.wallMs, agents: agents.agents }
            : { cents: 0, tokens: 0, wallMs: 0, agents: 0 },
        events: replayed.events, evTotal: replayed.total, dropped: replayed.dropped,
        steps,
    };
}

// One session's detail and whether it was read just now. An ended session whose
// cache was written after it ended is returned without a stat; any other with
// a cache whose key still matches is returned without a read. `opts.reuse`
// asks for whatever is cached, stat-free — how `write()` spends no time on a
// session once its budget is gone. `opts.now` is a seam for the tests.
function readDetail(configDir, sessionId, data, opts) {
    const o = opts || {};
    const file = cachePath(configDir, sessionId);
    let old = readObject(file);
    // A cache from another VERSION lacks what this one adds, so it is not
    // current. It is not thrown away either: once Claude Code has deleted the
    // transcript, it is all that is left of the session.
    const kept = old && typeof old === 'object' ? old : null;
    if (!old || old.v !== VERSION) old = null;
    if (o.reuse) return kept ? { detail: kept, fresh: false } : null;
    const endedAt = data && data.ended && typeof data.ended.at === 'string' ? Date.parse(data.ended.at) : NaN;
    if (old && Number.isFinite(endedAt) && old.at >= endedAt) return { detail: old, fresh: false };
    const transcript = findTranscript(configDir, sessionId, o, data);
    if (!transcript) return kept ? { detail: kept, fresh: false } : null;
    const key = keyOf(transcript);
    if (old && old.key === key) return { detail: old, fresh: false };
    const detail = extract(transcript, sessionId, data);
    detail.key = key;
    detail.at = Number.isFinite(o.now) ? o.now : Date.now();
    try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        registry.writeAtomic(file, JSON.stringify(detail));
    } catch (e) { /* the page still gets this read; the next write repeats it */ }
    return { detail, fresh: true };
}

// `readDetail` with a memory. A server keeps each session's detail in
// `opts.memo`, a Map it holds for its own life, and answers from it while
// nothing under the detail moved: an ended session held since after it ended
// without a stat, any other once `keyOf` — the size and mtime of the
// transcript and of every agent and run file — says what it said when the
// detail was read. Neither reads the cache file, let alone the transcript.
// Only a current-VERSION detail is held, so an older cache handed back under a
// spent budget is read again once there is time, as `readDetail` would. With
// no memo this is `readDetail`, which is every caller but `serve`.
function detailOf(configDir, sessionId, data, opts) {
    const o = opts || {};
    const memo = o.memo instanceof Map ? o.memo : null;
    if (!memo) return readDetail(configDir, sessionId, data, o);
    const held = memo.get(sessionId);
    if (held) {
        const endedAt = data && data.ended && typeof data.ended.at === 'string' ? Date.parse(data.ended.at) : NaN;
        if (o.reuse || (Number.isFinite(endedAt) && held.at >= endedAt)) return { detail: held, fresh: false };
        const transcript = findTranscript(configDir, sessionId, o, data);
        if (!transcript || held.key === keyOf(transcript)) return { detail: held, fresh: false };
    }
    const got = readDetail(configDir, sessionId, data, o);
    if (got && got.detail && got.detail.v === VERSION) memo.set(sessionId, got.detail);
    return got;
}

// Each agent's state, for the page. `open` is the agent's own transcript saying
// it has not finished (`stepsOf` in lib/replay.js); a row with no transcript of
// its own — a workflow agent the run file names and nothing wrote — is open
// until its dispatch has come back. An open agent is `running` while its
// session is live and the process now running the session was already running
// when the agent last wrote; otherwise the process that ran it has gone, and it
// is `lost`. `since` is that process's start (`startedAt` in Claude Code's
// sessions/<pid>.json), null when unknown. A step from a cache older than
// VERSION 5 carries no `open`, and reads `done`. Nothing here is cached:
// liveness moves without a transcript moving.
function statesOf(d, live, since) {
    const out = {};
    const dispatches = d && Array.isArray(d.dispatches) ? d.dispatches : [];
    for (const r of d && Array.isArray(d.rows) ? d.rows : []) {
        const st = d.steps && d.steps[r.id];
        const disp = Number.isInteger(r.disp) ? dispatches[r.disp] : null;
        const open = st ? st.open === true : !(disp && Number.isFinite(disp.back));
        const last = st && Number.isFinite(st.lastAt) ? st.lastAt : null;
        const before = Number.isFinite(since) && last !== null && last < since;
        out[r.id] = !open ? 'done' : live && !before ? 'running' : 'lost';
    }
    return out;
}

module.exports = {
    statements, taskCalls, stageCommands, segmentsOf, stageSequence, backtracksOf, largestRemainder,
    contextPoints, arrivals, risesOf, tasksOf, waitsOf, cachePath, transcriptOf, harnessTranscriptOf, transcriptIndex, keyOf, detailOf, dayOf,
    loopsOf, statesOf, rowCost,
};
