'use strict';

// Which of a plan's tasks may be implemented at the same time.
//
// Two objections stood against parallel implementers and only one of them is
// about filenames. `docs/plans/2026-08-26-dispatch-design.md` records both:
// they collide in the same files, and — the half a filename cannot see — "the
// interference test is not file overlap. It is shared resources and shared
// causes." A producer/consumer edge is a shared cause, it is already written in
// every task's `**Interfaces:**` block, and it is text rather than judgement.
// So there are two predicates here, not one.
//
// This file reads a plan, and a design where `lint` is asked to, and nothing
// else. It does not know about git, the ledger, or how a dispatch is made.

const fs = require('node:fs');
const path = require('node:path');
const { trackedFiles } = require('./tracked.js');
const { requireGraph } = require('./requires.js');
const { SCENES, KIND_SCENE, SCENE_WORDS, userMap } = require('./designtraits.js');
const { kindOf } = require('./uidetect.js');

const TASK = /^##\s+Task\s+(\d+):\s*(.*)$/;
const HEADING = /^##\s/;
const BLOCK = /^\*\*(Files|Interfaces):\*\*\s*$/;
const ENTRY = /^-\s*(Modify|Test|Read|Delete|Consumes|Produces):\s*(.*)$/;

// A task's `**Dispatch:**` line. Its first word says who does the task — an
// `implementer`, this session (`in-session`) or the `user` — and the text after
// the first dash is what the plan says about it.
const DISPATCH = /^\*\*Dispatch:\*\*\s*(.*)$/;
// A screen task's `**Flows:** F1, F3`: the rows of design.md's flow table it
// walks. Comma or space separated, case folded; anything not `F<n>` is prose.
const FLOWS = /^\*\*Flows:\*\*\s*(.*)$/;

// A task that builds or changes a component names it (design-36):
// `**Components:** modal, button`, at most COMPONENT_CAP words from the
// README's closed list, or `none`. `ledger.js brief` prints each named card
// under the task; a task with no line, or `none`, gets the brief it always had.
const COMPONENTS = /^\*\*Components:\*\*\s*(.*)$/;
const COMPONENT_CAP = 3;
const COMPONENT_DIR = path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'components');
// A requirement id (pm-station design §1): a design's promise bullet opens
// `R<n>`, or reads `~~R<n> <text>~~ — <why>` once struck; a plan task names
// the ids it serves on `**Covers:** R1, R3` or `**Covers:** none — <why>`.
const REQ = /^(R\d+)\s+(\S.*)$/;
const REQ_STRUCK = /^~~(R\d+)\s+(.*?)~~(?:\s*[—-]+\s*.*)?$/;
const COVERS = /^\*\*Covers:\*\*\s*(.*)$/;
// A README table row: `| word | what it covers | trigger, trigger |`.
const COMPONENT_ROW = /^\|\s*([a-z][a-z-]*)\s*\|([^|]*)\|([^|]*)\|/;
// That table's header, as fankeel-design writes it under `## Use`. Only the
// first three columns are read, so the later ones may change freely.
const FLOW_HEAD = /^\|\s*#\s*\|\s*role\s*\|\s*most frequent task\s*\|/i;
// A task holding the design's load budget test claims it with
// `**Budget:** `tests/x.test.js``, a file among its own `Test:` entries.
const BUDGET = /^\*\*Budget:\*\*\s*(.*)$/;
// design.md's `## Situation` section, and the one bare `budget:` line in it
// (the round index's 共用介面: not bold, not listed, not indented, under no
// other heading): the first-screen budget a screen task is held to.
const SITUATION = /^##\s+Situation\s*$/i;
const BUDGET_LINE = /^budget:\s*(\S.*)$/;
// The efforts a plan's third Dispatch field may raise an implementer to;
// leaving it off is the agent files' own `medium`.
const RAISED = ['high', 'xhigh'];

// A fence whose info string is one of these holds a command or its output,
// not code that lands in a file, so it names no file. Everything else — `js`,
// `json`, `md`, a language nobody here has used yet — is code and must say
// where it goes.
const EXEMPT = new Set(['', 'sh', 'bash', 'shell', 'console', 'text']);

// Paths and names are written inside backticks everywhere in `docs/plans`, but
// a `Files:` entry and an `Interfaces:` entry do not share a shape. A `Files:`
// entry is one path and then the author explaining it, and that explanation can
// hold backticked words of its own — reading those as paths is how a task ends
// up owning a sentence, so only the first one on the line counts. An
// `Interfaces:` entry has no explanation. It is a list of names, comma
// separated, and stopping at the first one there drops every name after it: a
// later task consuming the second never matches, and `conflict()` lets the pair
// run in parallel over a dependency that is written down. `all` is which of the
// two the caller means.
function ticked(text, all) {
    const s = String(text || '');
    if (all) return Array.from(s.matchAll(/`([^`]+)`/g), (m) => m[1].trim());
    const m = /`([^`]+)`/.exec(s);
    return m ? [m[1].trim()] : [];
}

// A `Delete:` path the way the handover gate and `lib/guard.js` compare it:
// forward slashes and no leading `./`, so `.\a\b.js` and `a/b.js` are one
// file. Only Delete is normalised — a Modify path is matched by `barePath`
// against what the author wrote, and changing it would move every lint line.
const deletePath = (p) => String(p || '').replace(/\\/g, '/').replace(/^(\.\/)+/, '');

// Interface tokens that are values, not names. A `Consumes:` sentence saying
// "`git` returns `null` ... `''` for an empty answer" and a `Produces:` saying
// "`''` when absent" share no name, but `ticked` hands both a `''`, and
// `conflict()` read that as an edge: on the 2026-11-06 patrol plan a task
// waited 23 minutes for it (docs/90-agent/todo/speed-9.md). Only the
// Interfaces block is filtered; a `Files:` entry is a path by construction.
const LITERALS = new Set(['null', 'undefined', 'true', 'false', 'nan']);
const SHELL_WORDS = new Set(['git', 'node', 'npm', 'npx', 'sh', 'bash', 'rm', 'ls', 'cat', 'cd', 'cp', 'mv',
    'grep', 'sed', 'awk', 'echo', 'find', 'mkdir', 'touch', 'curl', 'gh', 'claude']);

function isName(token) {
    const s = String(token || '').trim();
    // '', "", 0, [], {} — nothing a name could be spelled with.
    if (!/[A-Za-z_$]/.test(s)) return false;
    // 'migrations', "x": a string value, whatever it spells.
    if (/^(['"]).*\1$/.test(s)) return false;
    const word = s.toLowerCase();
    return !LITERALS.has(word) && !SHELL_WORDS.has(word);
}

// The whole plan, not only its declarations. `header` is everything before the
// first task heading — the goal, the spec line, the constraints block — and a
// task's `body` is its section from its own heading to the next `## ` heading,
// fences included: `brief` writes both out for an implementer, and an
// implementer given a slice needs the slice whole. `line` is the heading's
// 1-based line in the plan, so a report can point at the file.
function parsePlan(text) {
    const tasks = [];
    const headerLines = [];
    let task = null;
    let block = null;
    // A fenced code block is an example of the format, not the format itself —
    // the `**Files:**` block a task's own Steps show to document the block's
    // shape must not thereby declare files. Markdown nests fences by opening
    // the outer one with more backticks than any fence inside it, so a shorter
    // run is content: only a line with at least as many backticks as the one
    // that opened the fence can close it.
    let fenceLen = 0;
    let n = 0;
    for (const raw of String(text || '').split(/\r?\n/)) {
        n += 1;
        const line = raw.trim();
        const t = fenceLen ? null : TASK.exec(line);
        if (t) {
            task = { n: Number(t[1]), name: t[2].trim(), line: n, modify: [], test: [], read: [], delete: [], consumes: [], produces: [], consumesText: [], producesText: [], interfaces: false, dispatch: null, dispatchNote: '', model: '', effort: '', flows: [], components: null, budget: [], lines: [] };
            tasks.push(task);
            block = null;
        } else if (!fenceLen && task && HEADING.test(line)) {
            // `## Self-review`, `## Coverage`: the tasks are over, and what
            // follows belongs to no task. It is not header either — the header
            // is what comes before the first task, because that is what a
            // brief needs to carry.
            task = null;
            block = null;
        }
        if (task) task.lines.push(raw);
        else if (!tasks.length) headerLines.push(raw);
        if (t) continue;
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) { fenceLen = f[0].length; continue; }
            if (f[0].length >= fenceLen) { fenceLen = 0; continue; }
        }
        if (fenceLen) continue;
        if (!task) continue;
        // A blank line closes the block. Without this, a `- Modify:` line in the
        // prose below the block reads as another declared file.
        if (!line) { block = null; continue; }
        // Only the first such line counts: a later one is prose quoting the
        // format, and a fenced example never reaches here at all.
        const dl = DISPATCH.exec(line);
        if (dl) {
            if (task.dispatch === null) {
                const word = /^([a-z][a-z-]*)/i.exec(dl[1]);
                task.dispatch = word ? word[1].toLowerCase() : '';
                const dash = dl[1].indexOf('—');
                task.dispatchNote = dash === -1 ? '' : dl[1].slice(dash + 1).trim();
                // `implementer, <model> — <why>`: the model sits between the
                // first comma and the dash, the one piece of this line
                // neither `dispatch` nor `dispatchNote` carries.
                // A third field is the effort, sent as `effort:` on the
                // implementer's dispatch and its reviewer's: the call's effort
                // overrides the agent file's (probe, 2026-10-15).
                if (task.dispatch === 'implementer') {
                    const head = dash === -1 ? dl[1] : dl[1].slice(0, dash);
                    const parts = head.split(',').map((s) => s.trim().toLowerCase());
                    task.model = parts[1] || '';
                    task.effort = parts[2] || '';
                }
            }
            block = null;
            continue;
        }
        const fl = FLOWS.exec(line);
        if (fl) {
            for (const word of fl[1].split(/[\s,]+/)) {
                const id = word.replace(/`/g, '').toUpperCase();
                if (/^F\d+$/.test(id) && !task.flows.includes(id)) task.flows.push(id);
            }
            block = null;
            continue;
        }
        const cl = COMPONENTS.exec(line);
        if (cl) {
            // Only the first line counts, as for Dispatch.
            if (task.components === null) {
                task.components = cl[1].split(/[\s,，、]+/).map((w) => w.replace(/`/g, '').toLowerCase()).filter((w) => w && w !== 'none');
            }
            block = null;
            continue;
        }
        const bl = BUDGET.exec(line);
        if (bl) {
            for (const p of ticked(bl[1], true)) {
                const bare = barePath(p);
                if (!task.budget.includes(bare)) task.budget.push(bare);
            }
            block = null;
            continue;
        }
        const b = BLOCK.exec(line);
        if (b) { block = b[1].toLowerCase(); if (block === 'interfaces') task.interfaces = true; continue; }
        const e = ENTRY.exec(line);
        if (!e || !block) continue;
        const key = e[1].toLowerCase();
        const inFiles = block === 'files' && (key === 'modify' || key === 'test' || key === 'read' || key === 'delete');
        const inInterfaces = block === 'interfaces' && (key === 'consumes' || key === 'produces');
        if (inFiles) task[key].push(...ticked(e[2], false).map((p) => (key === 'delete' ? deletePath(p) : p)));
        if (inInterfaces) task[key].push(...ticked(e[2], true).filter(isName));
        if (inInterfaces) task[key + 'Text'].push(e[2].trim());
    }
    for (const t of tasks) {
        t.body = t.lines.join('\n').replace(/\s+$/, '');
        delete t.lines;
    }
    return { header: headerLines.join('\n').replace(/\s+$/, ''), tasks };
}

// The declarations alone, which is what every caller before `brief` wanted.
const parseTasks = (text) => parsePlan(text).tasks;

// Every file the plan says it deletes, for the handover question to show once
// and the session record to keep (`preanswer.deletes`). Only a `Delete:` under
// a task's `**Files:**` counts — prose and fenced examples never reach
// `parsePlan`'s entries — and the first mention fixes the order.
function deletesOf(planText) {
    const out = [];
    for (const t of parseTasks(planText)) {
        for (const p of t.delete) if (p && !out.includes(p)) out.push(p);
    }
    return out;
}

const shares = (a, b) => a.some((x) => b.includes(x));

// The file behind a `Files:` entry, a trailing `:12` or `:12-40` line pointer
// dropped — the same shape `fences()`, below, already strips from a fence's
// named tokens. Every place in this module that asks "is this the same
// file" reads through this first, so a ranged `Modify:` entry and a bare
// mention of the same file compare equal; only `readSize`, above, still
// wants the range itself.
const barePath = (p) => String(p || '').replace(/:\d+(-\d+)?$/, '');

// null when the pair may run at once; otherwise the predicate that refused it.
// `exempt` is paths that do not count as a shared file here — `ready()` passes
// `INDEX_FILES`, and nothing else passes anything, so `groups()` and every
// report built on it see the same conflicts they always did.
function conflict(a, b, exempt) {
    // Fail closed. A task that declared no files has no ownership to compare,
    // and reading "nothing declared" as "nothing shared" is how the one task
    // nobody checked runs beside the task it overwrites.
    // A file deleted is a file written: two tasks touching one path are a pair
    // whatever the verb. A hand-built task (tests, `scripts/ledger.js`) may
    // carry no `delete` at all.
    const writes = (t) => [...t.modify, ...(t.delete || [])];
    if (!writes(a).length || !writes(b).length) return 'undeclared';
    const skip = Array.isArray(exempt) ? exempt : [];
    const own = (list) => (list || []).map(barePath).filter((p) => !skip.includes(p));
    const files = [
        [own(writes(a)), own(writes(b))], [own(writes(a)), own(b.test)],
        [own(a.test), own(writes(b))], [own(a.test), own(b.test)],
    ];
    if (files.some(([x, y]) => shares(x, y))) return 'files';
    // A file being edited is not a file to read. A `Read:` of a neighbour's
    // `Modify:`, `Delete:` or `Test:` waits for that neighbour's commit; two
    // readers of one file do not conflict, because nothing moves under either.
    const owned = (t) => [...writes(t), ...t.test].map(barePath);
    if (shares((a.read || []).map(barePath), owned(b)) || shares((b.read || []).map(barePath), owned(a))) return 'read';
    // And fail open here, which is not the block above being inconsistent. An
    // empty `Files:` is a malformed task — every task modifies something — so
    // nothing declared there is a declaration nobody wrote. An empty
    // `Interfaces:` is a real answer, and a common one — the plans under
    // docs/plans and docs/archive phrase it a dozen ways, from `nothing.` to
    // `nothing later tasks depend on.`, and `ticked` reads every one of them as
    // empty because none of them names an identifier. Failing closed here would
    // refuse to parallelise the first task of every plan with anything, which
    // is the whole feature.
    if (shares(a.consumes, b.produces) || shares(b.consumes, a.produces)) return 'interface';
    return null;
}

// Greedy and in order. A task joins the open group when it conflicts with
// nothing already in it, and otherwise closes that group and opens the next.
// Only the open group is compared against: an earlier group's commits are
// already in HEAD by the time this one starts, so a dependency on one is
// satisfied rather than violated. Keeping the plan's order is what lets the
// parent commit one task at a time and still pin every review range.
// Takes the plan's text, or the tasks already parsed out of it. A caller that
// needs the tasks for anything else — how many there are, which of them declared
// nothing — would otherwise parse the same file twice to ask two questions.
function groups(input, opts) {
    const tasks = typeof input === 'string' ? parseTasks(input) : input;
    if (opts && opts.levels) return levels(tasks);
    const out = [];
    let open = [];
    for (const task of tasks) {
        if (open.length && open.some((t) => conflict(t, task))) {
            out.push(open);
            open = [];
        }
        open.push(task);
    }
    if (open.length) out.push(open);
    return out.map((g) => g.map((t) => t.n));
}

// A brain build's cut (`opts.levels`): each task's depth is one more than the
// deepest earlier task it conflicts with, read with the worktree exemption
// `ready()` uses, and group k holds the tasks of depth k in the plan's order.
// Two tasks in one group never conflict — had they, the later one's depth
// would be larger — so a group is everything that may run at once once every
// group before it is in HEAD. The greedy cut above closes a group at the
// first conflict, so its next group always waits on the one before it;
// measured 2026-10-25 on docs/99-archive/2026-10-19-todo-patrol.md, 15 groups
// greedy, 6 by depth.
function levels(tasks) {
    const depth = [];
    const out = [];
    tasks.forEach((t, i) => {
        let d = 0;
        for (let j = 0; j < i; j++) {
            if (conflict(tasks[j], t, worktreeExempt(tasks[j], t))) d = Math.max(d, depth[j]);
        }
        depth[i] = d + 1;
        (out[d] = out[d] || []).push(t.n);
    });
    return out;
}

// The index files every task may append a line to. Two implementers editing
// different lines of one of them do not overwrite each other: `Edit` matches
// its `old_string` exactly, so the second one to arrive after the first moved
// the text fails and re-reads. Relative to the root of the repository the plan
// lives in, the way every `Files:` path is.
const INDEX_FILES = ['TODO.md', 'docs/README.md'];

// What a pair of worktree-isolated implementers may share: the index files,
// and both tasks' own `Modify:` and `Test:` files. `ready(..., { worktree })`
// and `groups(..., { levels })` read conflicts through it.
const worktreeExempt = (e, t) => INDEX_FILES.concat(e.modify, e.test, t.modify, t.test).map(barePath);

// Which tasks may go out now: not complete, and every earlier task each one
// conflicts with is. `groups()` answers once for the whole plan and closes a
// group at the first conflict, so a task that conflicts with nothing still
// waits behind the one that closed it; this is asked again every time a task
// lands. Only earlier tasks are compared, which keeps the plan's order the
// tie-break. Takes the plan's text or the tasks already parsed, like `groups`.
// `opts.worktree`: every implementer builds in a worktree of its own, so two
// tasks sharing a `Modify:` or `Test:` file no longer overwrite each other and
// only the files predicate is dropped. Done by exempting both tasks' own files
// rather than by ignoring a `'files'` answer: `conflict()` returns at the
// first predicate that fires, so a pair sharing a file *and* an interface
// edge would otherwise read as free. `groups()` and every report keep the
// predicate as it was.
function ready(input, done, opts) {
    const tasks = typeof input === 'string' ? parseTasks(input) : input;
    const complete = new Set((done || []).map(Number));
    const worktree = Boolean(opts && opts.worktree);
    const exempt = (e, t) => (worktree ? worktreeExempt(e, t) : INDEX_FILES);
    return tasks
        .filter((t, i) => !complete.has(t.n)
            && tasks.slice(0, i).every((e) => complete.has(e.n) || !conflict(e, t, exempt(e, t))))
        .map((t) => t.n);
}

// `conflict()` matches a backticked identifier between one task's `Consumes`
// and another's `Produces`; a dependency written as prose instead —
// `Consumes: Task 2's --no-mdns flag name` — declares no identifier for the
// other side's `Produces` to match, so nothing conflicts and the pair is
// grouped as if either could go first. Row 1 kept `consumesText`, the raw text
// of each `Consumes:` entry, for exactly this: it is the one place left to
// look for a dependency `conflict()` cannot see. The only piece of that text
// that is machine-readable is a literal `Task <n>`, and it is worth a person's
// eye only when `<n>` is a task in this one's own group or a later one — the
// cases where the group's claim (these may run at once, or this goes first) and
// the sentence's claim (this one waits on that one) actually disagree; a later
// group's task has not been committed when this one runs. A `Task <n>` naming a
// task in an earlier, already-committed group is not a contradiction: that
// task's commit is already in HEAD by the time this one runs.
function proseConflicts(tasks, rows) {
    const known = new Set(tasks.map((t) => t.n));
    const groupOf = new Map();
    rows.forEach((g, i) => g.forEach((n) => groupOf.set(n, i)));
    const out = [];
    for (const t of tasks) {
        for (const line of t.consumesText) {
            for (const m of line.matchAll(/\bTask (\d+)\b/g)) {
                const other = Number(m[1]);
                if (other === t.n || !known.has(other)) continue;
                // A dependency in an earlier group is already committed; one in
                // the same or a later group is not, whatever the cut.
                if (groupOf.get(other) < groupOf.get(t.n)) continue;
                // The sentence this used to build is now the CLI's, because
                // `surfaces` needs the task numbers and reading them back out
                // of a formatted string is how a formatter becomes a parser.
                out.push({ n: t.n, other, group: groupOf.get(t.n) + 1, otherGroup: groupOf.get(other) + 1, text: line });
            }
        }
    }
    return out;
}

// A task's `Files` requiring another task's `Files` in the same group or a
// later one, with nothing declared under `Consumes` to say so: `conflict()`'s own `interface`
// check only sees a shared identifier in `Consumes:`/`Produces:` text, and a
// plan can share code without ever writing one down. This reads the code
// instead of the prose — a real `require()`/`import` edge from `lib/requires.js`
// between two files in the same group or a later one.
//
// Only a `Modify:` file already on disk can be read here. This project's own
// plan format lists a new file under `Modify:` too (CONTRIBUTING.md has no
// separate `Create:` block), but a file that does not exist yet at plan time
// has no content for `requireGraph` to read, so a dependency on it is
// invisible to this check the same way it would be to `git diff`.
function requireConflicts(tasks, root, opts) {
    if (!tasks.length) return [];
    const rows = groups(tasks, opts);
    const groupOf = new Map();
    rows.forEach((g, i) => g.forEach((n) => groupOf.set(n, i)));
    const byFile = new Map();
    for (const t of tasks) for (const f of [...t.modify, ...(t.delete || [])]) byFile.set(barePath(f), t.n);

    const found = trackedFiles(root);
    if (!found) return [];
    const edges = requireGraph(root, found.files);

    const out = [];
    for (const edge of edges) {
        const a = byFile.get(edge.from);
        const b = byFile.get(edge.to);
        if (a === undefined || b === undefined || a === b) continue;
        // a requires b: b in an earlier group is committed, otherwise it is not.
        if (groupOf.get(b) < groupOf.get(a)) continue;
        const taskA = tasks.find((t) => t.n === a);
        const taskB = tasks.find((t) => t.n === b);
        if (shares(taskA.consumes, taskB.produces)) continue;
        out.push({ a, b, group: groupOf.get(a) + 1, otherGroup: groupOf.get(b) + 1, from: edge.from, to: edge.to, line: edge.line });
    }
    return out;
}

// A task's `Modify:` entries, summed to how many pre-existing lines an
// implementer reads before touching them. `path:a-b` counts only its own
// span, `b - a + 1`; a bare path counts the file whole, read from `root`.
// Counting a whole file this way has to agree with what a person would call
// its line count — the number this plan's own test fixture quotes for
// `assets/station/station.js` is 5095, `wc -l`'s count, and a plain
// `text.split(/\r?\n/).length` disagrees with it by one on any file ending in
// a newline, which nearly every file here does. Stripping that one trailing
// newline before splitting is what keeps the two counts the same. A path
// naming nothing yet on disk — a task creating a file — counts zero, the
// same tolerance `lib/requires.js:52-60` already gives a `Modify:`-declared
// file that does not exist yet: there is no existing content for either
// module to fail to read. `root` may be omitted, the way every caller before
// this one called `lint`; an unranged entry then counts zero rather than
// throwing on a `path.join` with no root to join against.
const RANGE = /^(.*):(\d+)-(\d+)$/;

function readSize(root, task) {
    let total = 0;
    for (const raw of task.modify) {
        const ranged = RANGE.exec(raw);
        if (ranged) { total += Number(ranged[3]) - Number(ranged[2]) + 1; continue; }
        if (!root) continue;
        let text;
        try { text = fs.readFileSync(path.join(root, raw), 'utf8'); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
        total += text.replace(/\r?\n$/, '').split(/\r?\n/).length;
    }
    return total;
}

// The two numbers `lint()`'s size findings compare `readSize` against, and
// what `skills/fankeel-plan/SKILL.md`'s task template names them by rather
// than by the numbers themselves.
const READ_CAP = 1500;
const FILE_CAP = 3;

// Group size picks the dispatch surface. Three or more independent tasks are
// one Workflow rather than separate dispatches: the intermediates stay inside
// the script and only the join comes back. A pair is two Agents in one
// response — the parent reads both returns, and a script is not worth writing
// for two (docs/03-decisions/2026-10-16-build-workflow-script.md). One task is
// a single dispatch.
//
// This is the batch shape, not the implementer decision: a task's own
// `**Dispatch:**` line still says whether it goes out at all, and an
// `in-session` task is not dispatched whatever surface its group carries.
//
// A group carrying a `conflict()` fail-open diagnostic never reaches
// `workflow`. `conflict()` reads only a backticked identifier, so a prose
// `Consumes:` and a missing `**Files:**` or `**Interfaces:**` block both look
// like independence. A Workflow does not come back between its steps, so it
// wants a group actually shown to be disjoint rather than one that merely was
// not refuted.
// The block is required even when it says `none`. A task that omits it has
// declared nothing, and `conflict()` reads nothing as independence.
function missingInterfaces(tasks) {
    return tasks.filter((t) => !t.interfaces).map((t) => t.n);
}

function surfaces(input, opts) {
    const tasks = typeof input === 'string' ? parseTasks(input) : input;
    const rows = groups(tasks, opts);
    const unsure = new Set();
    for (const t of tasks) if (!t.modify.length && !(t.delete || []).length) unsure.add(t.n);
    for (const p of proseConflicts(tasks, rows)) {
        unsure.add(p.n);
        unsure.add(p.other);
    }
    for (const n of missingInterfaces(tasks)) unsure.add(n);
    return rows.map((g) => ({
        tasks: g,
        surface: g.length === 1 ? 'agent'
            : g.length === 2 || g.some((n) => unsure.has(n)) ? 'agents'
                : 'workflow',
    }));
}

// The model `agents/fankeel-reviewer.md` pins. A Workflow `agent()` call that
// names no model inherits the main loop's, so the generated script names this
// one; `tests/plantasks-workflow.test.js` holds it to the agent file.
const REVIEWER_MODEL = 'sonnet';

// The body of every generated build script. It is a function here so a test
// can run it under stub `agent` and `pipeline`, and the script carries its
// source through `toString()`, so it closes over nothing: everything it reads
// arrives as an argument. Implement then review, one pipeline item per task
// and no barrier between the two, because nothing commits while it runs and a
// review pinned by path needs only its own task finished.
async function buildRun(ROOT, TASKS, REVIEWER_MODEL, agent, pipeline) {
    const opts = (t, phase, agentType, model) => Object.assign(
        { label: 'Task ' + t.n + ' ' + phase.toLowerCase(), phase, agentType, model },
        t.effort ? { effort: t.effort } : {});
    const implement = (t) => agent([
        'Task ' + t.n + ': ' + t.name + '.',
        'Your whole brief is ' + t.brief + '. Read it first and build what it says.',
        'The working tree is ' + ROOT + '. Every path in the brief is relative to it: Read and Edit under it by absolute path, and cd into it before every command.',
        'Nothing commits while this run is going. Do not commit, and do not touch the index, HEAD or branch state.',
        'Return what the last section of the brief asks for, and nothing else.',
    ].join('\n'), opts(t, 'Implement', 'fankeel:fankeel-implementer', t.model));
    const review = async (returned, t) => {
        if (!returned) return { n: t.n, implementer: null, review: null };
        const paths = t.paths.join(' ');
        const verdict = await agent([
            'You are reviewing ONE task\'s change in ' + ROOT + '. READ-ONLY: never mutate the working tree, the index, HEAD or branch state.',
            'THE CHANGE, pinned by path because nothing commits while this run is going: git -C ' + ROOT + ' diff HEAD -- ' + paths
                + ', and every path git -C ' + ROOT + ' status --porcelain --untracked-files=all -- ' + paths + ' lists as untracked, read whole.',
            'THE BRIEF: ' + t.brief + ' -- its Files block says what the task owns, its section says what it must do.',
            'THE MAP: ' + ROOT + '/.fankeel/map.md',
            'THE IMPLEMENTER RETURNED:',
            String(returned),
            'Part 1 -- against the brief: Missing (a promise or step the change does not implement, or claims without evidence), Extra (a change no line of the task asks for, a file outside the Files block touched), Misunderstood (the right thing built the wrong way).',
            'Part 2 -- the tests: every new test needs a red-when line in the return above; pick one, apply its mutation to a scratch copy, and confirm the named test reddens. A mutation that reddens every test in the file killed the harness and counts as dead.',
            'Part 3 -- every changed line traces to the task\'s text, and the patterns already in the repository are followed. Name the page this change makes false as page:line.',
            'Part 4 -- cuts, over the lines this change added and no others, in the format of the ## Cuts section of your agent file.',
            'RETURN, and nothing else: one line per finding, numbered N. in one sequence across the whole return (agents/fankeel-reviewer.md ## Numbering), as N. path:line -- <the problem>, most serious first, then the cuts and their net: line, or the single word clean when Parts 1-4 found nothing. Every line you return stays in a long-running parent context for the rest of the session.',
        ].join('\n'), opts(t, 'Review', 'fankeel:fankeel-reviewer', REVIEWER_MODEL));
        return { n: t.n, implementer: returned, review: verdict };
    };
    const results = await pipeline(TASKS, implement, review);
    return TASKS.map((t, i) => results[i] || { n: t.n, implementer: null, review: null });
}

// One `workflow` group as the text of a Workflow script, for a session that
// holds the Workflow tool to open by `scriptPath` — a stage agent holds none,
// which is why the text is written rather than authored. Only the tasks whose
// Dispatch line says `implementer` go out; an `in-session` or `user` task is
// not dispatched whatever its group, so fewer than three of them is `null`.
// The meta line is JSON because the host wants a pure literal there.
function workflowScript(tasks, group, opts) {
    const o = opts || {};
    const picked = tasks.filter((t) => group.includes(t.n) && t.dispatch === 'implementer');
    if (picked.length < 3) return null;
    const unnamed = picked.filter((t) => !t.model).map((t) => t.n);
    if (unnamed.length) {
        throw new Error('no model on the Dispatch line of Task ' + unnamed.join(', ')
            + ': a Workflow agent that names none inherits the session\'s');
    }
    const items = picked.map((t) => ({
        n: t.n,
        name: t.name,
        brief: (o.briefs || {})[t.n] || '',
        model: t.model,
        effort: t.effort || '',
        paths: [...new Set([...t.modify, ...(t.delete || []), ...t.test].map(barePath))],
    }));
    const meta = {
        name: 'fankeel-build-' + o.stem + '-g' + o.group,
        description: 'Implement then review group ' + o.group + ' of ' + o.plan + ': Tasks ' + items.map((i) => i.n).join(', '),
        phases: [{ title: 'Implement' }, { title: 'Review' }],
    };
    return [
        'export const meta = ' + JSON.stringify(meta) + ';',
        '',
        'const ROOT = ' + JSON.stringify(o.root) + ';',
        'const TASKS = ' + JSON.stringify(items, null, 2) + ';',
        '',
        'return await (' + buildRun.toString() + ')(ROOT, TASKS, ' + JSON.stringify(REVIEWER_MODEL) + ', agent, pipeline);',
        '',
    ].join('\n');
}

// Every fence opener in a task's section, with the files the lines above it
// name. Only the opener carries an info string, and markdown nests fences by
// length, so the closer is the next line with at least as many backticks.
// `named` is every backticked token in the three non-blank lines above, with a
// trailing `:12` or `:12-40` dropped, because a plan may point into a file and
// the Files block names the file alone.
function fences(task) {
    const out = [];
    const lines = String(task.body || '').split(/\r?\n/);
    let fenceLen = 0;
    for (let i = 0; i < lines.length; i++) {
        const f = /^(`{3,})(.*)$/.exec(lines[i].trim());
        if (!f) continue;
        if (fenceLen) { if (f[1].length >= fenceLen) fenceLen = 0; continue; }
        fenceLen = f[1].length;
        const info = f[2].trim().toLowerCase();
        if (EXEMPT.has(info)) continue;
        const above = [];
        for (let j = i - 1; j >= 0 && above.length < 3; j--) if (lines[j].trim()) above.push(lines[j]);
        const named = above.flatMap((l) => ticked(l, true)).map(barePath);
        out.push({ line: (task.line || 1) + i, info, named });
    }
    return out;
}

// Numbered steps outside any fence whose text opens with `Write` — the two
// of a task's five steps the plan's own template hands an implementer code
// for rather than a command (`skills/fankeel-plan/SKILL.md:253,255`: "Write
// the failing test" / "Write the minimal implementation"). Counted rather
// than paired to a fence one-for-one: what a haiku task needs is "at least
// as many real code fences as steps that promised one", not which fence
// belongs to which step, and a fenced example quoting this same template
// must not count its own sample step twice — hence the same fence tracking
// `parsePlan` uses.
function writeSteps(task) {
    let n = 0;
    let fenceLen = 0;
    for (const raw of String(task.body || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) fenceLen = f[0].length;
            else if (f[0].length >= fenceLen) fenceLen = 0;
            continue;
        }
        if (fenceLen) continue;
        if (/^\d+\.\s*write\b/i.test(line)) n++;
    }
    return n;
}

// Words only, lower-cased. Backticks, asterisks, dashes and every other mark
// become spaces, so a bullet quoted into a table cell with different emphasis
// still matches, and `<f>` reads as `f` on both sides.
const normalise = (s) => String(s || '').toLowerCase()
    .replace(/[`*]/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');

const keyOf = (s) => normalise(s).split(' ').slice(0, 8).join(' ');

// The design's promises: every first-level bullet under a numbered `## N.`
// heading, and every body row of `## What proves it done`. A bullet under an
// unnumbered heading is context, and a nested bullet is detail of the one
// above it. Only the first line of a wrapped bullet is taken — eight words
// of it are the key, and a first line holds more than eight.
function promises(designText) {
    const out = [];
    let numbered = false;
    let proves = false;
    let fenceLen = 0;
    for (const raw of String(designText || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) fenceLen = f[0].length;
            else if (f[0].length >= fenceLen) fenceLen = 0;
            continue;
        }
        if (fenceLen) continue;
        if (HEADING.test(line)) {
            numbered = /^##\s+\d+\./.test(line);
            proves = /^##\s+what proves it done/i.test(line);
            continue;
        }
        if (numbered && /^-\s/.test(raw)) out.push(line.replace(/^-\s*/, ''));
        if (proves && line.startsWith('|') && !/^\|\s*-{2,}/.test(line) && !/^\|\s*test\s*\|/i.test(line)) {
            out.push(line.split('|')[1].trim());
        }
    }
    return out;
}

// The design's requirement ids: a first-level bullet under a numbered
// `## N.` heading opening `R<n>`, struck or not, in spec order. Fenced lines,
// nested bullets and bullets under an unnumbered heading carry none, as for
// `promises`.
function reqsOf(specText) {
    const out = [];
    let section = null;
    let fenceLen = 0;
    for (const raw of String(specText || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) fenceLen = f[0].length;
            else if (f[0].length >= fenceLen) fenceLen = 0;
            continue;
        }
        if (fenceLen) continue;
        if (HEADING.test(line)) {
            const m = /^##\s+(\d+)\./.exec(line);
            section = m ? m[1] : null;
            continue;
        }
        if (section === null || !/^-\s/.test(raw)) continue;
        const body = line.replace(/^-\s*/, '');
        const s = REQ_STRUCK.exec(body);
        if (s) { out.push({ id: s[1], text: s[2].trim(), section, struck: true }); continue; }
        const r = REQ.exec(body);
        if (r) out.push({ id: r[1], text: r[2].trim(), section, struck: false });
    }
    return out;
}

// A table row's cells, split on pipes a backslash does not escape.
const cellsOf = (line) => line.replace(/^\|/, '').replace(/\|\s*$/, '').split(/(?<!\\)\|/).map((c) => c.trim());

// The plan's `## Coverage` rows. `| R | promise | task |` carries the id in
// its first cell; the older `| promise | task |` has none, so `id` is null.
// The task cell is `Task <n>` or `struck — <why>`.
function coverageOf(planText) {
    const out = [];
    let inside = false;
    let head = null;
    let fenceLen = 0;
    for (const raw of String(planText || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) fenceLen = f[0].length;
            else if (f[0].length >= fenceLen) fenceLen = 0;
            continue;
        }
        if (fenceLen) continue;
        if (HEADING.test(line)) { inside = /^##\s+Coverage\s*$/i.test(line); head = null; continue; }
        if (!inside) continue;
        if (!line.startsWith('|')) { head = null; continue; }
        const cells = cellsOf(line);
        if (!head) { head = cells.map((c) => c.toLowerCase()); continue; }
        if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
        const ided = head[0] === 'r';
        const [idCell, promise, taskCell] = ided ? cells : [null, cells[0], cells[1]];
        const idMatch = ided ? /^R\d+$/.exec(String(idCell || '').replace(/`/g, '').trim()) : null;
        const t = /^Task\s+(\d+)/i.exec(taskCell || '');
        const s = /^struck\b\s*(?:[—-]+\s*)?(.*)$/i.exec(taskCell || '');
        out.push({ id: idMatch ? idMatch[0] : null, promise: promise || '', task: t ? Number(t[1]) : null, struck: s ? s[1].trim() : null });
    }
    return out;
}

// A task body's first `**Covers:**` line outside a fence: its ids, whether it
// said `none`, and the why after `none`'s dash. null when there is no line.
function coversLine(taskBody) {
    let fenceLen = 0;
    for (const raw of String(taskBody || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) fenceLen = f[0].length;
            else if (f[0].length >= fenceLen) fenceLen = 0;
            continue;
        }
        if (fenceLen) continue;
        const m = COVERS.exec(line);
        if (!m) continue;
        const value = m[1].trim();
        if (/^none\b/i.test(value)) {
            const dash = /[—-]+\s*(.*)$/.exec(value.slice(4));
            return { ids: [], none: true, why: dash ? dash[1].trim() : '' };
        }
        const ids = [];
        for (const w of value.split(/[\s,，、]+/)) {
            const id = w.replace(/`/g, '').toUpperCase();
            if (/^R\d+$/.test(id) && !ids.includes(id)) ids.push(id);
        }
        return { ids, none: false, why: '' };
    }
    return null;
}

const coversOf = (taskBody) => {
    const c = coversLine(taskBody);
    return c ? c.ids : [];
};

// The id checks, only for a spec that numbers its promises: a spec id with
// no Coverage row, a row whose id the spec lacks, an id used twice, and a
// task with no `**Covers:**` line or one naming an id the spec lacks. A spec
// with no `R` bullet gets none of them, so every older plan lints as it did.
function reqFindings(reqs, planText, tasks) {
    if (!reqs.length) return [];
    const out = [];
    const ids = reqs.map((r) => r.id);
    for (const id of new Set(ids)) {
        const n = ids.filter((x) => x === id).length;
        if (n > 1) out.push('spec names ' + id + ' ' + n + ' times — an R id is numbered once per spec');
    }
    const rows = coverageOf(planText);
    const rowed = new Set(rows.map((r) => r.id).filter(Boolean));
    for (const r of reqs) {
        if (!rowed.has(r.id)) {
            out.push(r.id + ' (' + r.text.slice(0, 60) + '): no `## Coverage` row — `| ' + r.id + ' | <promise> | Task <n> |`, or `| ' + r.id + ' | <promise> | struck — <why> |`');
        }
    }
    for (const row of rows) {
        if (row.id && !ids.includes(row.id)) out.push('Coverage row ' + row.id + ' (' + row.promise.slice(0, 60) + '): the spec has no ' + row.id);
    }
    for (const t of tasks) {
        const c = coversLine(t.body);
        if (!c) {
            out.push('Task ' + t.n + ': no `**Covers:**` line — `**Covers:** R1, R3`, or `**Covers:** none — <why>`');
            continue;
        }
        if (c.none && !c.why) out.push('Task ' + t.n + ': `**Covers:** none` gives no why — `**Covers:** none — <why>`');
        if (!c.none && !c.ids.length) out.push('Task ' + t.n + ': `**Covers:**` names no R id — `**Covers:** R1, R3`, or `**Covers:** none — <why>`');
        for (const id of c.ids) {
            if (!ids.includes(id)) out.push('Task ' + t.n + ': `**Covers:**` names ' + id + ', which the spec lacks');
        }
    }
    return out;
}

// Every backticked path in the first cell of a `| file | ... |` table.
function filedPaths(designText) {
    const out = [];
    let inTable = false;
    for (const raw of String(designText || '').split(/\r?\n/)) {
        const line = raw.trim();
        if (/^\|\s*file\s*\|/i.test(line)) { inTable = true; continue; }
        if (!line.startsWith('|')) { inTable = false; continue; }
        if (!inTable || /^\|\s*-{2,}/.test(line)) continue;
        out.push(...ticked(line.split('|')[1], true));
    }
    return out;
}

// design.md's flow table: each body row's first cell is the flow's number,
// its third the most frequent task and its fifth the entry screen. A design
// with no such table has no flows, and lint asks nothing of the plan's
// `**Flows:**` lines.
function flowRows(designText) {
    const out = [];
    let inTable = false;
    let fenceLen = 0;
    let head = [];
    for (const raw of String(designText || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) fenceLen = f[0].length;
            else if (f[0].length >= fenceLen) fenceLen = 0;
            continue;
        }
        if (fenceLen) continue;
        if (FLOW_HEAD.test(line)) {
            inTable = true;
            head = line.split('|').slice(1, -1).map((c) => c.trim().toLowerCase());
            continue;
        }
        if (!line.startsWith('|')) { inTable = false; continue; }
        if (!inTable || /^\|\s*:?-{2,}/.test(line)) continue;
        const cells = line.split('|').slice(1, -1).map((c) => c.trim());
        const id = (cells[0] || '').replace(/`/g, '').toUpperCase();
        if (!/^F\d+$/.test(id)) continue;
        const row = { id, task: cells[2] || '', entry: cells[4] || '' };
        const at = head.indexOf('scenes');
        // Only a table that has the column carries the keys: a table without it is still valid.
        if (at >= 0) Object.assign(row, { steps: cells[3] || '', scenes: cells[at] || '' });
        out.push(row);
    }
    return out;
}

// The `scenes` column of the flow table (design-31): a closed word list, so
// a blank or unknown cell is an error; a step that says delete, pay, search or
// upload without the matching word, and an entry screen whose `kind:` implies
// a word the cell lacks, are only reminders. A table without the column gets
// one `scenes:` line, never a `flow ` line.
function sceneFindings(flows, root) {
    if (!flows.length) return [];
    if (flows.some((f) => f.scenes === undefined)) {
        return ['scenes: the flow table has no `scenes` column — add it last, one word from skills/fankeel-design/scenes/README.md per flow (or `none`)'];
    }
    const kinds = {};
    const map = root ? userMap(root) : null;
    const screens = map ? /^## Screens\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(fs.readFileSync(map, 'utf8')) : null;
    for (const m of (screens ? screens[1] : '').matchAll(/^\s*-\s+(.+?)\s+[—-]+\s+kind:\s*(\S+)/gm)) kinds[m[1].replace(/`/g, '').toLowerCase()] = m[2];
    const out = [];
    for (const f of flows) {
        const where = 'flow ' + f.id + ' (' + f.task + '): ';
        const given = f.scenes.split(/[,\s]+/).filter(Boolean).map((w) => w.replace(/`/g, ''));
        if (!given.length) out.push(where + '`scenes` is empty — a word from the list, or `none`');
        for (const w of given) {
            if (!SCENES.includes(w)) out.push(where + '`scenes` has `' + w + '`, which is not in the list (' + SCENES.join(', ') + ')');
        }
        for (const [re, word] of SCENE_WORDS) {
            if (re.test(f.task + ' ' + f.steps) && !given.includes(word)) out.push('提醒：' + where + 'the steps mention ' + word + ' but `scenes` lacks `' + word + '`');
        }
        const head = /^`([^`]+)`/.exec(f.entry);
        const kind = kinds[(head ? head[1] : f.entry).trim().toLowerCase()];
        if (KIND_SCENE[kind] && !given.includes(KIND_SCENE[kind])) {
            out.push('提醒：' + where + 'entry screen is `kind: ' + kind + '`, which implies `' + KIND_SCENE[kind] + '`, and `scenes` lacks it');
        }
    }
    return out;
}

// `<root>/.fankeel/render.json`'s page names in file order, or null when
// there is no root, no file, or a file that does not parse into a `pages`
// array — then the entry check is skipped. lib/shots.js `parseTargets` is
// the loader that refuses a bad file; this only needs the names.
function pageNames(root) {
    if (!root) return null;
    let text;
    try { text = fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'); } catch (e) { return null; }
    let pages;
    try { pages = JSON.parse(text).pages; } catch (e) { return null; }
    if (!Array.isArray(pages)) return null;
    return pages.map((p) => String((p && p.name) || '')).filter(Boolean);
}

// Levenshtein distance, only to order the page names a finding offers.
function distance(a, b) {
    const row = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
        let prev = row[0];
        row[0] = i;
        for (let j = 1; j <= b.length; j++) {
            const cur = row[j];
            row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
            prev = cur;
        }
    }
    return row[b.length];
}

// How many registered page names a finding offers, closest first.
const ENTRY_OFFER = 5;
const ENTRY_SHOWN = 40;

// A flow's `entry screen` cell opens with a backticked render.json page
// name — `` `f-board` 站台 gate 頁 `` — or `` `new:<name>` `` for a page a
// task of this plan registers by modifying `.fankeel/render.json`
// (design-2.md §3, task-20261125T080438; judgement
// 2026-11-25-flow-entry-route-pane-survey). One line per flow that does not.
function entryFindings(flows, tasks, root) {
    const names = pageNames(root);
    if (!names) return [];
    const registers = tasks.some((t) => t.modify.map(barePath).includes('.fankeel/render.json'));
    const out = [];
    for (const f of flows) {
        const head = /^`([^`]+)`/.exec(f.entry);
        const name = head ? head[1].trim() : '';
        const where = 'flow ' + f.id + ' (' + f.task + '): entry screen ';
        const fresh = /^new:(\S+)$/.exec(name);
        if (fresh) {
            if (!registers) out.push(where + '`' + name + '` is a new page, and no task has `Modify: .fankeel/render.json` to register `' + fresh[1] + '`');
            continue;
        }
        if (head && names.includes(name)) continue;
        const seen = head ? '`' + name + '`'
            : f.entry ? '"' + (f.entry.length > ENTRY_SHOWN ? f.entry.slice(0, ENTRY_SHOWN) + '…' : f.entry) + '"'
                : '(empty)';
        const probe = (head ? name : f.entry).toLowerCase();
        const offer = names
            .map((n, i) => ({ n, i, d: distance(probe, n.toLowerCase()) }))
            .sort((a, b) => a.d - b.d || a.i - b.i)
            .slice(0, ENTRY_OFFER)
            .map((x) => '`' + x.n + '`');
        const more = names.length > ENTRY_OFFER ? ', … ' + (names.length - ENTRY_OFFER) + ' more' : '';
        out.push(where + seen + ' is not a page in .fankeel/render.json — open the cell with a backticked page name (' + offer.join(', ') + more + ') or `new:<name>`');
    }
    return out;
}

// design.md's `## Situation`: whether the section is there, and its first
// bare `budget:` line. A `### Situation` or a fenced `## Situation` is not
// the section; a `budget:` under any other heading — a `### Notes` inside
// `## Situation` included, since the line sits directly under it — fenced,
// indented, listed or bold is not the budget. Any heading level ends the
// zone, which is why this does not use `HEADING` (`##` only).
const ANY_HEADING = /^#{1,6}\s/;

function situationOf(designText) {
    let has = false;
    let inside = false;
    let budget = null;
    let fenceLen = 0;
    for (const raw of String(designText || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) fenceLen = f[0].length;
            else if (f[0].length >= fenceLen) fenceLen = 0;
            continue;
        }
        if (fenceLen) continue;
        if (ANY_HEADING.test(line)) {
            inside = SITUATION.test(line);
            if (inside) has = true;
            continue;
        }
        if (!inside || budget !== null) continue;
        const b = BUDGET_LINE.exec(raw.replace(/\s+$/, ''));
        if (b) budget = b[1].trim();
    }
    return { has, budget };
}

// The flows a render return is held to (`renderFileRefusal(file, claimed)`,
// lib/shots.js): task n's `**Flows:**`, or every task's when no n is given —
// a `fix` with no `--task` names no task. First mention first, each once.
function flowsClaimed(input, n) {
    const tasks = typeof input === 'string' ? parseTasks(input) : input;
    const picked = n === undefined || n === null ? tasks : tasks.filter((t) => t.n === Number(n));
    return [...new Set(picked.flatMap((t) => t.flows))];
}

// A path, for the second report only, is directory-qualified: a slash inside
// it, no whitespace, and not a leading slash. `module.exports` is a member,
// `POST /clear-stale` and `/clear` are routes, `roots.json` is a file the
// program writes rather than one the task edits, and `source_of_truth:
// lib/a.js` is a frontmatter line — each was read as a path by a looser test.
const looksLikePath = (p) => /^[^/\s][^\s]*\/[^\s]+$/.test(p);

// A file three or more tasks write cuts the plan into a chain of small groups:
// `groups()` closes a group at the first conflict, so each of them waits for the
// one before. A `Read:` of a file a neighbour writes does the same to that
// pair. `ready()` does not count an index file as shared, so neither does this.
const SHARED_CAP = 3;

function sharedFileFindings(tasks) {
    const out = [];
    const writers = new Map();
    for (const t of tasks) {
        for (const p of new Set([...t.modify, ...(t.delete || []), ...t.test].map(barePath))) {
            if (INDEX_FILES.includes(p)) continue;
            writers.set(p, [...(writers.get(p) || []), t.n]);
        }
    }
    for (const [p, ns] of writers) {
        if (ns.length >= SHARED_CAP) {
            out.push('`' + p + '` is written by Tasks ' + ns.join(', ') + ' (`Modify:`, `Delete:` or `Test:`) — they build one after another; give each its own test file, or cut the work so no more than ' + (SHARED_CAP - 1) + ' tasks write it');
        }
    }
    for (const t of tasks) {
        for (const p of new Set((t.read || []).map(barePath))) {
            if (INDEX_FILES.includes(p) || !writers.has(p)) continue;
            // Without this Read, would `groups` still keep the pair apart? Then
            // the Read costs nothing and the sentence below would be false.
            const bare = groups(tasks.map((u) => (u === t ? { ...u, read: u.read.filter((r) => barePath(r) !== p) } : u)));
            const together = bare.find((g) => g.includes(t.n));
            const others = writers.get(p).filter((n) => n !== t.n && together.includes(n));
            if (!others.length) continue;
            out.push('Task ' + t.n + ' `Read:` `' + p + '`, which Task' + (others.length > 1 ? 's ' : ' ') + others.join(', ') + ' writes — the two wait on each other; drop the `Read:`, or put the reading in the writing task');
        }
    }
    return out;
}

// The closed word list: every README row, in file order. No README is no
// words — every named word is then unknown, which is the error it should be.
function componentWords(dir) {
    const d = dir || COMPONENT_DIR;
    let text;
    try { text = fs.readFileSync(path.join(d, 'README.md'), 'utf8'); } catch (e) {
        if (e.code === 'ENOENT') return [];
        throw e;
    }
    const out = [];
    for (const line of text.split(/\r?\n/)) {
        const m = COMPONENT_ROW.exec(line.trim());
        if (m) out.push({ word: m[1], covers: m[2].trim(), triggers: m[3].split(/[,，、]/).map((s) => s.trim()).filter(Boolean) });
    }
    return out;
}

const componentError = (message) => Object.assign(new Error(message), { code: 'FANKEEL_COMPONENT' });

// The lines a brief carries for the words a task names, ending on a blank
// line; [] when it names none, so that brief keeps every byte it had. A word
// the list lacks, or a listed word with no card, throws rather than being
// dropped: a card that silently goes missing is the reference nobody reads.
function componentSpecs(words, dir) {
    if (!words || !words.length) return [];
    const d = dir || COMPONENT_DIR;
    const known = componentWords(d).map((c) => c.word);
    const out = ['## Component specs', '', '已核准的設計稿或任務內文不同時，以它們為準。'];
    for (const w of words) {
        if (!known.includes(w)) throw componentError('`' + w + '` is not a component word (' + known.join(', ') + ') — ' + path.join(d, 'README.md') + ' lists them');
        let text;
        try { text = fs.readFileSync(path.join(d, w + '.md'), 'utf8'); } catch (e) {
            if (e.code !== 'ENOENT') throw e;
            throw componentError('`' + w + '` has no card: ' + path.join(d, w + '.md'));
        }
        out.push('', '### ' + w, '', ...text.split(/\r?\n/).filter((l) => l.startsWith('- ')));
    }
    return out.concat('');
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// An ASCII trigger matches as a whole word, so `cta` is not found in `dictate`.
const triggerRe = (w) => new RegExp(/^[\x20-\x7e]+$/.test(w) ? '\\b' + escapeRe(w) + '\\b' : escapeRe(w), 'i');

// design-36's four plan rules: an unknown word and more than COMPONENT_CAP
// words are errors; a screen task — one claiming a flow, or modifying a file
// lib/uidetect.js reads as UI by its name — with no line is an error, which
// `none` clears; a trigger word in the task's name or prose (fences are code,
// not prose) with its word not named is a 提醒, as SCENE_WORDS is for flows.
function componentFindings(tasks, dir) {
    const cards = componentWords(dir);
    const known = cards.map((c) => c.word);
    const readme = 'docs/90-agent/reference/components/README.md';
    const out = [];
    for (const t of tasks) {
        const given = t.components || [];
        for (const w of given) {
            if (!known.includes(w)) out.push('Task ' + t.n + ': `**Components:**` names `' + w + '`, which is not a component word (' + known.join(', ') + ') — ' + readme + ' lists them');
        }
        if (given.length > COMPONENT_CAP) {
            out.push('Task ' + t.n + ': `**Components:**` names ' + given.length + ' components, over ' + COMPONENT_CAP + ' — name only the ones this task builds or changes');
        }
        const screen = t.flows.length > 0 || t.modify.some((p) => kindOf(barePath(p), '') === 'ui');
        if (screen && t.components === null) {
            out.push('Task ' + t.n + ': a screen task (`**Flows:**`, or a UI file under `Modify:`) has no `**Components:**` line — name the components it builds or changes, at most ' + COMPONENT_CAP + ', from ' + readme + ', or write `**Components:** none`; `ledger.js brief` prints each named card into the task\'s brief');
        }
        const prose = (t.name + '\n' + String(t.body || '').replace(/^[ \t]*(`{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$/gm, ''))
            .replace(/^\*\*Components:\*\*.*$/gm, '');
        for (const c of cards) {
            if (given.includes(c.word)) continue;
            const hit = c.triggers.find((w) => triggerRe(w).test(prose));
            if (hit) out.push('提醒：Task ' + t.n + ' mentions `' + hit + '` but `**Components:**` lacks `' + c.word + '`');
        }
    }
    return out;
}

// What a plan got wrong against its design, one line each; empty is clean.
// Text checks, among them: a promise the plan never quotes, a path the design's
// file table names that no task modifies or tests, and a code fence with no
// file named above it — or one naming a file its task does not own. On the
// 2026-09-06 station plan this names the `waited` column, `data-state`, the
// cleared count and Task 7's `render()` fence, which is the incident this
// exists for.
function lint(planText, designText, root) {
    const { tasks } = parsePlan(planText);
    const out = [];
    const plan = normalise(planText);
    // A numbered promise is matched by its Coverage row's id, not by its first
    // eight words: rewording it keeps the id (pm-station design §1).
    const reqs = reqsOf(designText);
    const isReq = (p) => reqs.length > 0 && (REQ.test(p) || REQ_STRUCK.test(p));
    for (const p of promises(designText)) {
        if (isReq(p)) continue;
        const key = keyOf(p);
        if (key && !plan.includes(key)) out.push('promise with no task: ' + p.slice(0, 80));
    }
    out.push(...reqFindings(reqs, planText, tasks));
    // A design file a task deletes is a file the plan handles, as one it modifies is.
    const declared = new Set(tasks.flatMap((t) => [...t.modify, ...t.test, ...t.delete].map(barePath)));
    for (const p of filedPaths(designText)) {
        if (!declared.has(p)) out.push('design file table names ' + p + ', which no task modifies or tests');
    }
    for (const t of tasks) {
        const files = [...t.modify, ...t.test, ...t.read, ...t.delete].map(barePath);
        for (const f of fences(t)) {
            // A fence naming a file the task does not own gets the specific
            // line and not the general one: it did name a file.
            const owned = f.named.some((p) => files.includes(p));
            const foreign = f.named.filter((p) => !files.includes(p) && looksLikePath(p));
            if (!owned && !foreign.length) {
                out.push('Task ' + t.n + ' line ' + f.line + ': a `' + f.info + '` fence names no file from its Files block');
            }
            for (const p of foreign) out.push('Task ' + t.n + ' line ' + f.line + ': `' + p + '` is named but not in its Files block');
        }
    }
    const isDir = (p) => {
        if (!root || RANGE.test(p)) return false;
        try { return fs.statSync(path.join(root, p)).isDirectory(); } catch (e) { return false; }
    };
    // A directory is named, not sized: readSize would throw EISDIR on it.
    const sized = (t) => readSize(root, { modify: t.modify.filter((p) => !isDir(p)) });
    for (const t of tasks) {
        if (t.modify.length > FILE_CAP) {
            out.push('Task ' + t.n + ': ' + t.modify.length + ' `Modify:` files, over FILE_CAP (' + FILE_CAP + ')');
        }
        for (const p of t.modify.filter(isDir)) {
            out.push('Task ' + t.n + ': `Modify:` names a directory, `' + p + '` — list the files in it, or a file as `path:a-b`');
        }
        const size = sized(t);
        if (size > READ_CAP) {
            out.push('Task ' + t.n + ': reads ' + size + ' lines across its `Modify:` files, over READ_CAP (' + READ_CAP + ')');
        }
    }
    for (const t of tasks) {
        if (t.dispatch !== 'implementer' || !t.effort || RAISED.includes(t.effort)) continue;
        out.push('Task ' + t.n + ': effort `' + t.effort + '` is not one a plan raises to — one of ' + RAISED.join(', ') + ', or none for the agent file\'s own medium');
    }
    for (const t of tasks) {
        if (t.dispatch !== 'implementer' || t.model !== 'haiku') continue;
        const size = sized(t);
        if (size > READ_CAP / 2) {
            out.push('Task ' + t.n + ': `implementer, haiku` reads ' + size + ' lines, over READ_CAP / 2 (' + (READ_CAP / 2) + ')');
        }
        if (!writeSteps(t) || fences(t).length < writeSteps(t)) {
            out.push('Task ' + t.n + ': `implementer, haiku` has a numbered `Write` step with no fenced code to match it');
        }
    }
    // A flow no screen task walks is a flow nobody builds; the design names
    // it, so the plan has to say which task carries it.
    const flows = flowRows(designText);
    const claimed = new Set(tasks.flatMap((t) => t.flows));
    for (const f of flows) {
        if (!claimed.has(f.id)) out.push('flow ' + f.id + ' (' + f.task + '): no task claims it');
    }
    // Where each flow starts has to be a page a program can open, not a
    // sentence the render reviewer interprets (design-2.md §3).
    out.push(...entryFindings(flows, tasks, root));
    out.push(...sceneFindings(flows, root));
    // A screen design (it has `## Situation`) with no numbered flows gives no
    // task a flow to claim and verify none to walk, so the check above is
    // silent exactly where it is needed (design-19, 任務一).
    const situation = situationOf(designText);
    if (situation.has && !flows.length) {
        out.push('design has `## Situation` but no flow table — a screen design numbers its flows under `## Use` (`| # | role | most frequent task | … | done when |`, rows F1, F2…) so each task claims its own with `**Flows:**` and verify walks every one; add the table to the design');
    }
    // A budget nobody's test asserts is a number nobody checks.
    if (situation.budget) {
        const tested = (t) => t.test.map(barePath);
        if (!tasks.some((t) => t.budget.some((p) => tested(t).includes(p)))) {
            out.push('design budget `' + situation.budget + '`: no task claims it — the task holding the budget test (the largest data set loaded, first-screen payload and time asserted) carries `**Budget:** `<its test file>``, a file among its own `Test:` entries');
        }
        for (const t of tasks) {
            for (const p of t.budget) {
                if (!tested(t).includes(p)) out.push('Task ' + t.n + ': `**Budget:**` names `' + p + '`, which is not one of its `Test:` files');
            }
        }
    }
    out.push(...sharedFileFindings(tasks));
    out.push(...componentFindings(tasks));
    return out;
}

module.exports = { parsePlan, parseTasks, deletesOf, conflict, groups, ready, proseConflicts, surfaces, missingInterfaces, fences, lint, filedPaths, requireConflicts, readSize, workflowScript, isName, situationOf, flowsClaimed, flowRows, componentSpecs, reqsOf, coverageOf, coversLine, coversOf, EXEMPT, barePath, REVIEWER_MODEL, READ_CAP, FILE_CAP };
