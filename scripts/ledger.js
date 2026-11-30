#!/usr/bin/env node
'use strict';

// The ledger, from the command line. Thirteen verbs, because thirteen is what the build
// loop actually does to it: open it, say a task is done, and — after a compaction
// — ask what it already knows, and ask which of a plan's tasks may go out together.
// `lint`, `brief` and `fix` came with the 2026-09-07 plan-quality change: check a
// plan against its design, write one task's brief file, and record a reviewed fix.
// `scan` came the same day: it writes the `groups` report into the ledger, so the
// build stage's step-3 scan table has one producer instead of a session pasting
// it in by hand.
// `ready` and `hands` came on 2026-09-24: which tasks go out now, and which are the user's.
// `workflow` came on 2026-10-16: one group written as a Workflow script, for
// the session holding the Workflow tool to open by `scriptPath`.
//
// **Flags precede the verb.** Everything after it is the user's words, down to a
// word spelled exactly like a flag. `--plan` and `--root` are both paths, and a
// path has no shape to validate a value against, so a note beginning `--plan=`
// would otherwise redirect the write to a ledger nobody asked for and say the
// task was complete. Every documented call already puts the flags first; this
// makes that the rule rather than the habit.
//
// The same shapelessness ran the other way too: `--plan init complete 1 note`
// handed the verb to the flag and wrote `.fankeel/build/init/`. No flag spends a
// verb now, so that lands on the refusal below with nothing after it.

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { parseArgs: parseArgv } = require('node:util');

const ledger = require('../lib/ledger.js');
const registry = require('../lib/registry.js');
const { splitAroundVerb } = require('../lib/argv.js');
const plantasks = require('../lib/plantasks.js');
const planindex = require('../lib/planindex.js');
const profileLib = require('../lib/profile.js');
const { controlling } = require('../lib/stages.js');
const { contextPath, dirFor } = require('../lib/handoff.js');
const { envSession } = require('../lib/live.js');
const { nearestTargets, pagesReached, renderScope, realPath, renderFileRefusal, verdictRefusal } = require('../lib/shots.js');
const { posix } = require('../lib/tracked.js');
const suite = require('../lib/suite.js');

// The repository this script belongs to, as the `<plugin>` a task-check
// refusal names in the command it prints (2026-11-16-task-check-design.md 做法 8).
const PLUGIN = posix(path.resolve(__dirname, '..'));

function fail(message) {
    process.stdout.write(message + '\n');
    process.exit(1);
}

// `--range` is refused on the way in rather than dropped on the way out: a value
// `ledger.isRange` cannot read back would reach the file and then read as no
// range at all. `undefined` is no flag and passes; `fix` insists on one before
// it asks.
function requireRange(range) {
    if (range !== undefined && !ledger.isRange(range)) {
        fail('--range wants two commit shas: <base>..<head>, 7 to 40 hex each. '
            + '"' + range + '" would reach the file and read back as no range at all.');
    }
}

// Every string flag, and the key it lands on. A table rather than a list because
// `splitAtVerb` reads it too, and two lists of the same flags drift.
const STRING_FLAGS = { root: 'root', plan: 'plan', range: 'range', group: 'group', render: 'render', task: 'task', session: 'session' };

// The verbs, in the order the refusal at the bottom lists them. A set rather
// than four literals for the same reason the flags are a table: `splitAtVerb`
// reads it too, so that no flag spends one, and two lists of the same verbs
// drift.
const VERBS = new Set(['init', 'complete', 'ruling', 'show', 'groups', 'ready', 'hands', 'scan', 'ranges', 'lint', 'brief', 'fix', 'workflow']);

// The flags each verb takes. `--root` and `--plan` everywhere; `--range` only
// where a range is recorded; `--render` only on `complete` and `fix`. A flag outside its verb's list is refused rather
// than ignored: `ranges --range x` used to exit 0 having read nothing of it.
const BASE_FLAGS = ['root', 'plan'];
const VERB_FLAGS = { init: BASE_FLAGS.concat(['range']), complete: BASE_FLAGS.concat(['range', 'render']), fix: BASE_FLAGS.concat(['range', 'render', 'task']), brief: BASE_FLAGS.concat(['group', 'prefix']), ready: BASE_FLAGS.concat(['worktree']), workflow: BASE_FLAGS.concat(['group']), lint: BASE_FLAGS.concat(['session']) };

// `strict: false` lets an unknown flag through to the verb check below, which
// refuses it by name. A declared flag given no value comes back `true` rather
// than a string, and that is the refusal below: a flag typed with nothing
// after it is a mistake worth naming, not a default worth guessing at.
//
// It is given the head alone, never the whole argv — which is what stops a note
// from being read as a flag.
function parseArgs(argv, verb) {
    const options = {};
    for (const flag of Object.keys(STRING_FLAGS)) options[flag] = { type: 'string' };
    options.prefix = { type: 'boolean' };
    options.worktree = { type: 'boolean' };

    const { values } = parseArgv({ args: argv, strict: false, allowPositionals: true, options });
    const opts = {};
    for (const [flag, key] of Object.entries(STRING_FLAGS)) {
        if (values[flag] === undefined) continue;
        if (typeof values[flag] !== 'string') fail('--' + flag + ' needs a value.');
        opts[key] = values[flag];
    }
    if (values.prefix !== undefined) opts.prefix = values.prefix === true;
    if (values.worktree !== undefined) opts.worktree = values.worktree === true;
    // After the value check, so a flag left without its value is still named
    // as that — the refusal tests/ledger.test.js pins for `--root` and `--plan`.
    const allowed = VERB_FLAGS[verb] || BASE_FLAGS;
    const stray = Object.keys(values).filter((flag) => !allowed.includes(flag));
    if (stray.length) {
        fail(verb + ' takes ' + allowed.map((f) => '--' + f).join(', ') + '; refused: ' + stray.map((f) => '--' + f).join(', ') + '.');
    }
    return opts;
}

// Why a plan that grouped into nothing but singletons grouped that way, in the
// words the reader can act on. `groups` compares a task only against the open
// group, so when every group closed at one task each consecutive pair is exactly
// a comparison that closed one — asking `conflict` about those pairs re-runs the
// comparisons that produced the result rather than guessing at them. Counting
// the file the most tasks share would have been shorter and wrong: a plan
// serialised by `Consumes`/`Produces` edges has no shared file to count, and
// naming one anyway would send the reader to rewrite the wrong block.
function serialCause(tasks) {
    const shared = new Set();
    let edge = false;
    for (let i = 0; i + 1 < tasks.length; i++) {
        const [a, b] = [tasks[i], tasks[i + 1]];
        const reason = plantasks.conflict(a, b);
        if (reason === 'interface') edge = true;
        // A `Delete:` is a write, as `plantasks.conflict` counts it.
        const writes = (t) => [...t.modify, ...(t.delete || []), ...t.test];
        if (reason === 'files') {
            const owned = writes(b);
            for (const p of writes(a)) if (owned.includes(p)) shared.add(p);
        }
        if (reason === 'read') {
            for (const p of a.read || []) if (writes(b).includes(p)) shared.add(p);
            for (const p of b.read || []) if (writes(a).includes(p)) shared.add(p);
        }
    }
    if (shared.size) return 'Shared by consecutive tasks: ' + [...shared].join(', ');
    // Only when no pair shared a file at all, so this never overwrites the more
    // actionable half of a mixed answer.
    if (edge) return 'A Consumes/Produces edge joins each pair, so'
        + '\nthe order is the dependency rather than a filename.';
    // Nothing left to add: the pairs conflicted on `undeclared`, which the line
    // above has already named by task number.
    return '';
}

// `init` and `groups` both reach for this exact sentence when a plan parses to
// zero tasks, because they are the same underlying failure seen from two call
// sites: `parseTasks` requires `^##\s+Task\s+(\d+):\s*`, and a heading
// punctuated with a dash instead of a colon — which every other heading in a
// plan is free to use — matches nothing, silently. A plan with six visible
// tasks then parses to zero without an error anywhere to point at, and `init`
// still builds a ledger that looks perfectly healthy on top of it. Sharing the
// literal string is what keeps a reader who meets this from one verb and later
// from the other recognising it as the same answer, not two different guesses.
const CONFORMING_HEADING = 'A conforming heading looks like `## Task 1: name` — note the colon after the number.';

// What a dispatched implementer cannot infer and the brief must therefore
// carry: it receives this file and nothing else. Fixed text, so that every
// brief says it the same way and a reviewer can hold the return to it.
const FOOTER = [
    '## Rules you cannot infer',
    '',
    '- The files you may read are named above, under Files (Modify, Test, Read) and Interfaces. Never walk `/`, a home directory or a Temp directory. A file you need that is not named here is returned as `blocked: <the file>`, in your first turn.',
    '- A file the task text names that the Files block does not list is returned as `blocked: <the file> is named but not declared`, before anything is built.',
    '- Neighbours are editing other files in this working tree. Run only your own test command, never the full suite.',
    '- Do not commit, and do not touch the index, HEAD or branch state.',
    '- Write the failing tests first and watch them fail. Every new test must be shown red once: name the mutation that reddens it.',
    '- Return, and nothing else: a status line (`done`, `partial: <what>` or `blocked: <why>`), the paths you wrote, the `ℹ pass` and `ℹ fail` line, and one line per new test as `<test name> — red when: <the mutation>`. Never a diff, never a summary of the code: every line you return stays in a long-running parent context for the rest of the session.',
].join('\n');

// 做法 2 of docs/99-archive/2026-11-16-task-check-design.md: where the
// project declares a `task` tier, the brief's rules end on those checks, so
// the implementer runs them before it returns. Appended to FOOTER rather than
// written into it: a project with no tier keeps the bytes it always had, and
// the line depends on file content only, so a group's prefix stays identical.
function taskChecksLine(root, planOpt) {
    const tier = taskTier(root, planOpt);
    if (!tier) return '';
    return '\n- Before you return, run each check below from its directory and fix what it reports at the cause — never switch the check off: '
        + tier.task.map((e) => '`' + e.dir + '`: `' + e.run + '`').join('; ');
}

// The paragraph opening with `**Label:**`, to the next blank line: a Goal wraps.
function paragraph(header, label) {
    const lines = String(header || '').split(/\r?\n/);
    const at = lines.findIndex((l) => l.trim().startsWith('**' + label + ':**'));
    if (at === -1) return '';
    const out = [];
    for (let i = at; i < lines.length && lines[i].trim(); i++) out.push(lines[i]);
    return out.join('\n');
}

// A `## <heading>` section of the header, heading included, to the next `## `.
function section(header, heading) {
    const lines = String(header || '').split(/\r?\n/);
    const at = lines.findIndex((l) => l.trim() === '## ' + heading);
    if (at === -1) return '';
    const out = [lines[at]];
    for (let i = at + 1; i < lines.length && !/^##\s/.test(lines[i]); i++) out.push(lines[i]);
    return out.join('\n').replace(/\s+$/, '');
}

// The design a plan argues from, off its `**Spec:**` line: a bare path, or a
// markdown link, either one relative to the plan's own directory.
function specPath(planFile, header) {
    const line = paragraph(header, 'Spec');
    if (!line) return null;
    const value = line.replace(/^\s*\*\*Spec:\*\*\s*/, '').trim();
    const link = /\]\(([^)]+)\)/.exec(value);
    const rel = (link ? link[1] : value).replace(/`/g, '').trim();
    return path.resolve(path.dirname(planFile), rel);
}

// The commit a plan was written against: `**Planned at:** <sha>` in its
// header, 7 to 40 hex, backticks allowed. A plan's path:line references were
// read at that commit, and other sessions keep committing to the same
// checkout. Held of every plan dated on or after STAMP_FROM by its file name,
// and of an undated one; a plan named for an earlier day predates the rule
// (bench/add-feature's 2026-01-01 plan among them) and is left alone.
const STAMP_FROM = '2026-11-14';
const STAMP = /^\s*\*\*Planned at:\*\*\s*`?([0-9a-fA-F]{7,40})`?\s*$/m;

function plannedAt(header) {
    const m = STAMP.exec(String(header || ''));
    return m ? m[1].toLowerCase() : null;
}

function stampFinding(planFile, header) {
    const dated = /^(\d{4}-\d{2}-\d{2})-/.exec(path.basename(String(planFile)));
    if (dated && dated[1] < STAMP_FROM) return null;
    if (plannedAt(header)) return null;
    return 'the plan header has no `**Planned at:** <sha>` line — the commit the plan was written against, 7 to 40 hex, so `brief` can name a task whose files moved since';
}

// The task's files git says changed between the plan's commit and HEAD.
// `--name-only` is empty exactly when `--stat` is, and keeps whole paths
// where `--stat` would elide them. No stamp, no repository, a sha git does
// not know: [] — the brief goes out as it always did.
function movedSince(root, sha, files) {
    if (!sha || !files.length) return [];
    try {
        const out = execFileSync('git', ['-C', root, 'diff', '--name-only', sha + '..HEAD', '--', ...files], { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
        return out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    } catch (e) {
        return [];
    }
}

function readPlan(root, plan) {
    const file = path.resolve(root, plan);
    try {
        return { file, text: fs.readFileSync(file, 'utf8') };
    } catch (e) {
        return fail('No plan at ' + file);
    }
}

// gate-diagram-fix §1: the task the session running lint holds — `--session
// <id>`, else the session the environment names (lib/live.js envSession) —
// as its handoff directory names it, `task-<started>` with any same-second
// suffix (lib/handoff.js dirFor). null when neither names a session with a
// start: then an index is not judged by owner at all. An explicit --session
// that names no task stops: read as no session, the index would be written over.
function sessionTask(root, sessionOpt) {
    const id = sessionOpt || envSession(profileLib.configDirOf(process.env), process.env);
    if (!id) return null;
    const data = registry.readSession(root, id);
    const dir = data ? dirFor(root, data) : null;
    if (!dir && sessionOpt) return fail('fankeel ledger — lint: --session ' + sessionOpt + ' names no task');
    return dir ? path.basename(dir) : null;
}

// An index's frontmatter `task:`, or null when it has no frontmatter or no
// such line.
function indexTask(text) {
    const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(String(text || ''));
    const m = fm && /^task:\s*(\S+)\s*$/m.exec(fm[1]);
    return m ? m[1] : null;
}

// The name an index `<stem>-index.md` another task holds hands over to:
// `<stem>-2-index.md`, `-3-`, … the first not on disk. An index already
// numbered (`<stem>-2-index.md`) counts from its stem when `<stem>-index.md`
// sits beside it, so a topic that merely ends in a digit keeps its number.
function nextIndex(file) {
    const dir = path.dirname(file);
    let stem = path.basename(file).replace(/-index\.md$/, '');
    const numbered = /^(.*)-\d+$/.exec(stem);
    if (numbered && fs.existsSync(path.join(dir, numbered[1] + '-index.md'))) stem = numbered[1];
    for (let n = 2; ; n++) {
        const next = path.join(dir, stem + '-' + n + '-index.md');
        if (!fs.existsSync(next)) return next;
    }
}

// Whether build runs under a stage agent here (`stage.agents` names build) —
// the one case `groups` cuts by dependency depth, so `groups`, `scan` and
// `brief --prefix` number a plan's groups the same way. A profile read that
// throws reads as no stage agent: what these always printed.
function brainBuildAt(root) {
    try {
        return controlling('build', profileLib.profileFor(root, {}).values);
    } catch (e) {
        return false;
    }
}

// The whole `groups` report, as one string. `groups` prints it and `scan`
// writes it into the ledger, and both read it from here so the two can never
// drift into two different tables for the same plan.
function groupsReport(root, planOpt) {
    const file = path.resolve(root, planOpt);
    let text = '';
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        return fail('No plan at ' + file);
    }
    const tasks = plantasks.parseTasks(text);
    // A stage agent has no Workflow tool, so when build runs under one
    // (`stage.agents` names build) a group the tasks would call `workflow` is
    // sent as `agents`. A profile read that throws leaves today's answer; a
    // profile.json that does not parse never throws (profileFor drops its
    // values and lists the path), so the report names it below instead.
    let brainBuild = false;
    let unreadable = [];
    try {
        const prof = profileLib.profileFor(root, {});
        brainBuild = controlling('build', prof.values);
        unreadable = prof.unreadable || [];
    } catch (e) { /* no profile: what it always printed */ }
    const rows = plantasks.groups(tasks, { levels: brainBuild });
    // A require-edge diagnostic is listed below and leaves its group on
    // `workflow`: it says a file may be wrong, which a pipeline whose reviewers
    // read each task's own diff does not change. A group with no Interfaces
    // block still never reads as `workflow`.
    // Computed before the empty-plan check below because that check returns
    // before either `rows` or the original `surfaced` was ever used either.
    const requireHits = plantasks.requireConflicts(tasks, root, { levels: brainBuild });
    const surfaced = plantasks.surfaces(tasks, { levels: brainBuild }).map((g) => (
        g.surface === 'workflow' && brainBuild ? { tasks: g.tasks, surface: 'agents' } : g
    ));
    if (!tasks.length) {
        // "no tasks in <file>" alone reads as "this plan is empty," and the
        // far more likely cause is a heading `parseTasks` could not match —
        // the same failure `init` now names, in the same words, so a reader
        // who meets this from `groups` after already seeing it from `init`
        // recognises it rather than treating it as a second problem.
        return 'fankeel ledger — no tasks in ' + file
            + ' — more likely a heading did not match than an empty plan.'
            + '\n' + CONFORMING_HEADING;
    }
    // A task that declared no files conflicts with everything, so it lands
    // alone and the grouping looks merely unlucky rather than incomplete.
    // Naming it is what makes a missing `**Files:**` block visible at the
    // moment it costs something, rather than a plan rule nobody re-read.
    const undeclared = tasks.filter((t) => !t.modify.length && !(t.delete || []).length).map((t) => t.n);
    const noInterfaces = plantasks.missingInterfaces(tasks);
    // Every group a singleton means nothing ever runs beside anything, and
    // the disjointness sentence below is then a claim about a pair that does
    // not exist. A plan whose tasks all appended to one index file read as an
    // ordinary grouping and built serially with nothing saying so, because
    // the numbers said it and the prose underneath said the opposite. So the
    // prose goes when it stops being true, and the warning gets a paragraph
    // of its own — the first line is already the ratio, and what was missing
    // was something that contradicted rather than merely failed to mention.
    const serial = tasks.length > 1 && rows.length === tasks.length;
    const cause = serial ? serialCause(tasks) : '';
    const prose = plantasks.proseConflicts(tasks, rows).map((p) =>
        'Task ' + p.n + ' names Task ' + p.other + ' in its Consumes text, and '
        + (p.otherGroup === p.group ? 'both land in group ' + p.group : 'it lands in group ' + p.group + ' before Task ' + p.other + ' in group ' + p.otherGroup)
        + ': "' + p.text + '"');
    // A task's own `Files` requiring another task's `Files` in the same
    // group or a later one, with no `Consumes` naming what it took — the code already
    // depends on something the plan's own interfaces never said. Only ever a
    // `Modify:` file already on disk: a file a task is about to create does
    // not exist yet at plan time, so a dependency on it is invisible here.
    const requireLines = requireHits.map((r) =>
        'Task ' + r.a + ' `' + r.from + '` requires Task ' + r.b + ' `' + r.to + '` at line ' + r.line
        + ' with no Consumes naming it, '
        + (r.otherGroup === r.group ? 'both in group ' + r.group : 'in group ' + r.group + ' before group ' + r.otherGroup));
    return 'fankeel ledger — ' + rows.length + ' groups over ' + tasks.length + ' tasks\n\n'
        + surfaced.map((g, i) => '  ' + (i + 1) + ': ' + g.tasks.join(', ') + '  — ' + g.surface).join('\n')
        + (undeclared.length
            ? '\n\nNo Files block, so serialised against everything: ' + undeclared.join(', ')
            : '')
        + (noInterfaces.length
            ? '\n\nNo Interfaces block, so never ' + (brainBuild ? 'grouped as independent' : 'a workflow') + ': ' + noInterfaces.join(', ')
            : '')
        + (unreadable.length
            ? '\n\nProfile unreadable, so Workflow may be offered wrongly: ' + unreadable.join(', ')
            : '')
        // Whether this should be withheld per group rather than per report is
        // open: a clean group in a plan that carries one prose `Consumes:`
        // somewhere else loses an accurate claim about itself.
        + (prose.length
            ? '\n\nConsumes text names a task in its own group or a later one, worth a look:\n  '
                + prose.join('\n  ')
            : '')
        + (requireLines.length
            ? '\n\nA task requires another task\'s file with nothing declared to say so:\n  '
                + requireLines.join('\n  ')
            : '')
        + (serial
            ? '\n\nEvery group is one task, so nothing runs beside anything and this'
                + '\nplan builds serially.' + (cause ? ' ' + cause : '')
            : '')
        + '\n\nOne group is one surface: one dispatch, two Agents in one response' + (brainBuild ? '.' : ', or one Workflow.')
        // Still true of what the tasks declared even when `prose.length`,
        // but true is not the bar: printed three lines under a finding
        // that says "worth a look," it reads as the answer to that
        // finding rather than a claim about a different thing (declared
        // identifiers, not prose), and the reader leaves concluding the
        // warning was noise. Withheld, not reworded — the sentence itself
        // did not become false.
        + (serial || prose.length || requireLines.length ? '' : ' Their files are disjoint and neither'
            + '\nconsumes what the other produces.')
        + ' Commit them one at a time as they'
        + '\nreturn, in the order listed.';
}

// `scan`'s heading, and the shape of every other line `progress.md` already
// holds. `scan` is the only verb that ever writes a `## ` line, so the next
// one of those — or the next line that matches an ordinary ledger entry
// appended after it by `complete`, `ruling` or `fix` — is where its block
// ends; nothing else in this file has a shape to confuse it with.
// Exact equality, not a pattern. `scan` owns the first line that is exactly
// this heading and rewrites the block under it; a second copy pasted under any
// other heading is invisible to it and survives untouched, which is what makes
// a hand-kept table beside a generated one safe.
const SCAN_HEADING = '## groups';
const LEDGER_LINE = /^(Task \d+: complete\b|Ruling: |Fix: |Plan: |Time: |## )/;

// Replaces `scan`'s previous block in place, rather than appending a second
// copy below whatever was written after it. Not found is not a failure: the
// first `scan` on a plan has nothing to replace, and the block goes at the
// end like any other entry.
function withScan(existing, report) {
    const block = SCAN_HEADING + '\n\n' + String(report).trim() + '\n';
    const body = String(existing || '');
    const lines = body.replace(/\r\n/g, '\n').split('\n');
    const start = lines.findIndex((l) => l === SCAN_HEADING);
    if (start === -1) return body.replace(/\n*$/, '\n') + '\n' + block;
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
        if (LEDGER_LINE.test(lines[i])) { end = i; break; }
    }
    const before = lines.slice(0, start).join('\n').replace(/\n*$/, '\n');
    const after = lines.slice(end).join('\n');
    return before + '\n' + block + after;
}

// The commit set a range covers, for the overlap check `ranges` prints below.
// `null` for a row with no range recorded — nothing to compare, and not the
// same as a range that covers zero commits — so it never reaches this
// function: `ranges` filters those rows out before building the list, the
// same way `(no range recorded)` already tells the reader not to trust this
// report for them. `undefined` is different: a range recorded but unreadable
// — a fixture sha that was never committed, or `root` not being a git
// repository at all, both of which the test suite exercises. Both cases are
// left out of the comparison rather than defaulted to "covers nothing," which
// is what would make "the rows do not overlap" a guess dressed up as a
// finding.
function commitsFor(root, range) {
    if (!range) return null;
    try {
        const out = execFileSync('git', ['rev-list', range], { windowsHide: true,
            cwd: root,
            encoding: 'utf8',
            maxBuffer: 32 * 1024 * 1024,
            stdio: ['ignore', 'pipe', 'ignore'],
        });
        return new Set(out.split(/\r?\n/).filter(Boolean));
    } catch (e) {
        return undefined;
    }
}

// Every element of `a` is also in `b`.
const subsetOf = (a, b) => [...a].every((sha) => b.has(sha));

// The paragraph `ranges` ends its report on, computed from the ranges it
// already printed rather than asserted regardless of them. A task's range
// covers every commit between its two ends, and a fix that landed inside
// that span gets its own row for the same commits — the two rows are not
// independent verifiers, and the sentence this replaces said they were,
// unconditionally, which is how seventeen range-slots on one branch read as
// fourteen unique commits' worth of work plus three more.
function overlapNote(root, entries) {
    const resolved = entries.map((e) => ({ label: e.label, commits: commitsFor(root, e.range) }));
    const unresolved = resolved.filter((e) => e.commits === undefined);
    const known = resolved.filter((e) => e.commits instanceof Set);
    // Three shapes, because one remedy does not fit all of them. Containment
    // has a row to drop; identical ranges are one row wearing two labels;
    // crossing has neither — the reviewer's own repro was a "contains" remedy
    // printed under a pair that crosses, telling the reader to do something
    // the sentence just called impossible.
    const contained = [];
    const identical = [];
    const crossing = [];
    for (let i = 0; i < known.length; i++) {
        for (let j = i + 1; j < known.length; j++) {
            const a = known[i];
            const b = known[j];
            if (![...a.commits].some((sha) => b.commits.has(sha))) continue;
            const aInB = subsetOf(a.commits, b.commits);
            const bInA = subsetOf(b.commits, a.commits);
            if (aInB && bInA) identical.push(a.label + ' and ' + b.label);
            else if (aInB) contained.push(b.label + ' fully contains ' + a.label);
            else if (bInA) contained.push(a.label + ' fully contains ' + b.label);
            else crossing.push(a.label + ' and ' + b.label);
        }
    }
    const overlapFound = contained.length || identical.length || crossing.length;
    const notes = [];
    if (contained.length) {
        notes.push(contained.join('; ') + ' — send the containing row and drop the row it contains');
    }
    if (identical.length) {
        notes.push(identical.join('; ') + ' record the same commits — send one, not both');
    }
    if (crossing.length) {
        // Neither row covers the other, and a linear `base..head` range
        // naming their union is not always there to give: two crossing
        // ranges can share only part of their history, and inventing an
        // endpoint that is not a real diff risks a range that drops
        // commits or names a comparison nobody made. Sending both is
        // always correct, just not free — the commits where they cross
        // get reviewed twice instead of zero times.
        notes.push(crossing.join('; ') + ' cross without either containing the other — no single '
            + 'range names their union, so send both; the shared commits are reviewed twice');
    }
    // Appended rather than returned early. Whether some rows overlap and
    // whether another row could not be read at all are two independent facts
    // about the same list — an early return here is exactly the bug the
    // reviewer found: a ledger holding both reported only the overlap, and
    // the row git never resolved went unnamed.
    if (unresolved.length) {
        const plural = unresolved.length > 1;
        notes.push('Whether ' + (plural ? 'they overlap' : 'it overlaps') + ' anything could not be checked: '
            + 'git could not read ' + (plural ? 'these ranges' : 'this range') + ' — '
            + unresolved.map((e) => e.label).join(', ') + ' — so treat ' + (plural ? 'them' : 'it')
            + ' as unverified rather than assume ' + (plural ? 'they are' : 'it is') + ' disjoint from the rest');
    }
    if (notes.length) {
        const lead = overlapFound
            ? 'These rows are not independent, so pinned-at-both-ends is not the same as\ndisjoint: '
            : 'One verifier per row, pinned at both ends. ';
        return lead + notes.join('. ') + '.';
    }
    return 'One verifier per row, pinned at both ends. The rows do not overlap, so\nthey may go out in one response.';
}

// `ranges` and `show` both start here: this plan's ledger, or the one line
// saying why there is none to read.
function readOwnLedger(root, opts) {
    const file = ledger.ledgerPath(root, opts.plan);
    let contents;
    try {
        contents = fs.readFileSync(file, 'utf8');
    } catch (e) {
        return { file, refusal: 'fankeel ledger — none yet at ' + file + '\nRun `init` before the first task.' };
    }
    if (!ledger.owns(contents, opts.plan)) {
        return { file, refusal: 'fankeel ledger — ' + file + ' belongs to another plan. Leave it; `init` starts your own.' };
    }
    return { file, contents };
}

// A plan's path as the registry records a claim: relative to the root, posix.
const planRel = (root, planOpt) => posix(path.relative(root, path.resolve(root, planOpt)));

// The task this plan's facts come from. The newest active task was the old
// answer, and in a shared checkout that is whichever neighbour moved last —
// ledger-1: a group's prefix carried another group's facts. A task names the
// plan when it claims the file (the session that wrote it) or intends a path
// the plan modifies, deletes or tests (`task.js intends <plan>`); the newest of those
// wins. With none naming it, a lone active task is still this one; two or
// more are not guessed between.
function taskOfPlan(root, planOpt, tasks) {
    const rel = planRel(root, planOpt);
    const paths = new Set(tasks.flatMap((t) => t.modify.concat(t.delete || [], t.test))
        .map((p) => String(p).replace(/\\/g, '/').replace(/:\d+-\d+$/, '')));
    const active = registry.readActive(root);
    const naming = active.filter((e) => registry.claimsOf(e.data).includes(rel)
        || registry.intendsOf(e.data).some((p) => paths.has(p)))
        .sort((a, b) => String(b.data.updated || '').localeCompare(String(a.data.updated || '')));
    if (naming.length) return naming[0].data;
    return active.length === 1 ? active[0].data : null;
}

// The byte-identical prefix every implementer in one group opens with:
// the stage's slice of this task's verified facts (build's lines and those on
// the group's files), the group's Files and Interfaces (so a
// dispatched implementer learns its neighbours' names the way `brief <n>`
// already gives one task's own Consumes its producer), and the fixed
// footer every `brief <n>` already ends on. Only file content decides the
// bytes — no timestamp, no session or agent id — so two implementers
// dispatched a minute apart still share a prompt prefix a 5-minute cache
// can serve from one read.
function prefix(root, planOpt, group) {
    const { text } = readPlan(root, planOpt);
    const { tasks } = plantasks.parsePlan(text);
    const rows = plantasks.groups(tasks, { levels: brainBuildAt(root) });
    const n = Number(group);
    if (!Number.isInteger(n) || n < 1 || n > rows.length) {
        fail('brief --prefix wants --group 1..' + rows.length + ' for this plan, got ' + group);
    }
    const nums = rows[n - 1];
    const groupTasks = tasks.filter((t) => nums.includes(t.n));

    const owner = taskOfPlan(root, planOpt, tasks);
    const ctxFile = owner ? contextPath(root, owner) : null;
    let ctxText = owner || registry.readActive(root).length === 0
        ? 'No active task under ' + root + ' — nothing recorded yet.'
        : 'No active task under ' + root + ' names ' + planRel(root, planOpt) + ' — its context is not guessed.';
    if (ctxFile) {
        // The group's own files are the paths: a build implementer gets the
        // facts on what it will open, build's own, and the unstamped ones.
        const factsLib = require('../lib/facts.js');
        const paths = groupTasks.flatMap((t) => t.modify.concat(t.delete || [], t.test, t.read));
        const { kept, dropped } = factsLib.slice(factsLib.readEntries(ctxFile), { stage: 'build', paths });
        const body = kept.map(factsLib.lineOf);
        if (dropped) body.unshift('… and ' + dropped + ' older ' + (dropped === 1 ? 'fact' : 'facts') + ', in ' + ctxFile);
        ctxText = body.length ? body.join('\n') : 'context: none yet — ' + ctxFile;
    }

    const sections = groupTasks.map((t) => [
        '### Task ' + t.n + ': ' + t.name,
        paragraph(t.body, 'Files'),
        paragraph(t.body, 'Interfaces'),
    ].filter(Boolean).join('\n\n'));

    return [
        '## Task context', '',
        ctxText, '',
        '## Group ' + n + ' — Files and Interfaces', '',
        sections.join('\n\n'), '',
        FOOTER + taskChecksLine(root, planOpt), '',
    ].join('\n');
}

// The flows a `--render` return is held to: task n's `**Flows:**` in the
// plan, or every task's when n is null (a `fix` with no `--task`). No plan
// file — a `bounded` or `spike` route reaches build with none — claims none.
function claimedFlows(root, planOpt, n) {
    if (!planOpt) return [];
    let text;
    try {
        text = fs.readFileSync(path.resolve(root, planOpt), 'utf8');
    } catch (e) {
        return [];
    }
    return plantasks.flowsClaimed(text, n);
}

// `--render <file>`: the render reviewer's return. Checked whenever it is
// given, page or not — a `fix` verdict recorded beside a completion would
// read as a review that passed — and held to every flow in `claimed`
// (`claimedFlows`). Returns the note's suffix naming the file.
function renderNote(root, render, claimed) {
    if (render === undefined) return '';
    const refusal = renderFileRefusal(render, claimed);
    if (refusal) fail(refusal);
    return ' — render: ' + posix(path.relative(root, path.resolve(render)));
}

// A range that changed a file a `.fankeel/render.json` page names in `src`, or
// one `uidetect.kindOf` detects as UI under a render.json (even with no `src`),
// with no `--render`, is refused whatever ruling stands: the refusal, else null. Each changed file is read
// against the nearest render.json above it (`pagesReached`). No range at
// all, where the plan's nearest render.json or the registry root's has a
// page with `src`, is refused the same way: the range is what the check
// reads. No render.json is never refused; a range reaching no page or
// detected UI is not either (docs/90-agent/plans/2026-10-15-render-gate-design.md §1).
function renderRefusal(root, range, opts) {
    const planDir = path.dirname(path.resolve(realPath(root), opts.plan));
    // git runs where the plan sits, inside its repository: a registry root
    // holding several repositories is none itself. The plan's directory may
    // not exist yet, so its nearest existing ancestor.
    let cwd = planDir;
    while (!fs.existsSync(cwd) && path.dirname(cwd) !== cwd) cwd = path.dirname(cwd);
    const { base, git, top, stop } = renderScope(root, cwd);
    const cache = new Map();
    const near = [nearestTargets(planDir, stop, cache), nearestTargets(base, base, cache)].filter(Boolean);
    let reached = null;
    if (range === undefined) {
        const bad = near.find((n) => n.refusal);
        if (bad) return bad.refusal;
        if (!near.some((n) => n.targets.src.size)) return null;
    } else {
        let changed;
        try {
            // -z: without it git quotes a non-ASCII path, which no glob matches.
            // --no-renames: a file renamed out of a `src` glob lists its old side too.
            changed = git(['diff', '-z', '--name-only', '--no-renames', range]).split('\0').filter(Boolean);
        } catch (e) {
            if (!near.length) return null;
            return 'git could not read ' + range + ', so it cannot be checked against .fankeel/render.json.';
        }
        reached = pagesReached(changed.map((f) => path.resolve(top, f)), stop);
        if (reached.refusal) return reached.refusal;
        if (!reached.pages.length || opts.render !== undefined) return null;
    }
    if (range === undefined) {
        return 'fankeel ledger — .fankeel/render.json names the files that draw its pages, and --range <base>..<head> is what lets the render check run.'
            + '\nComplete with --range <base>..<head> and --render <file>.';
    }
    return verdictRefusal(reached, '--render <file>');
}

// The git top of the plan's directory — its nearest existing ancestor, as
// renderRefusal finds it — as renderScope gives it: { base, git, top, stop }.
function planScope(root, planOpt) {
    let cwd = path.dirname(path.resolve(realPath(root), planOpt));
    while (!fs.existsSync(cwd) && path.dirname(cwd) !== cwd) cwd = path.dirname(cwd);
    return renderScope(root, cwd);
}

// The project's `task` tier: `.fankeel/suite.json` at the git top of the
// plan's directory, in the working tree. null — no repository, no suite.json,
// one that does not parse, or no `task` entries — is the project as it was
// before the tier existed: no brief changes (2026-11-16-task-check-design.md
// 做法 11). `complete` asks completeTier, which is stricter.
function taskTier(root, planOpt) {
    const { top } = planScope(root, planOpt);
    if (!top) return null;
    const found = suite.declared(top);
    if (!found || found.error || !Array.isArray(found.task) || !found.task.length) return null;
    return { top, task: found.task };
}

const SUITE_JSON = '.fankeel/suite.json';

// entry-6 (4): whether .fankeel/suite.json declared a non-empty `task` at the
// commit `from`, read from git rather than the working tree. No such commit or
// no file there is { declared: false }; a file that does not parse is { error }.
function tierAtStart(git, from) {
    let text;
    try { text = git(['show', from + ':' + SUITE_JSON]); } catch (e) {
        // Only git's own exit — no such path, no such commit — is no tier; a git that never ran is not an answer.
        if (typeof e.status === 'number') return { declared: false };
        return { error: 'git could not read ' + SUITE_JSON + ' at ' + from.slice(0, 8) + ': ' + (e.code || e.message) };
    }
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return { error: SUITE_JSON + ' does not parse at ' + from.slice(0, 8) }; }
    // The shape rules lib/suite.js declared() holds the working tree to, for the one tier read here.
    const at = ' at ' + from.slice(0, 8);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: SUITE_JSON + ' is not an object' + at };
    if (raw.task !== undefined && !Array.isArray(raw.task)) return { error: SUITE_JSON + ': task is not an array' + at };
    return { declared: Array.isArray(raw.task) && raw.task.length > 0 };
}

// entry-6 (4): the tier `complete` holds a task to. A working-tree suite.json
// that lib/suite.js declared refuses is { error }, as scripts/suite.js refuses
// it with exit 2, never no tier. With no tier now and a --range, the tier at the
// range's start still counts, so a task commit that drops `task` is checked all
// the same. null is no tier either way; { top } is a tier.
function completeTier(root, planOpt, range) {
    const { top, git } = planScope(root, planOpt);
    if (!top) return null;
    const now = suite.declared(top);
    if (now && now.error) return { error: now.error };
    if (now && Array.isArray(now.task) && now.task.length) return { top };
    if (range === undefined) return null;
    const at = tierAtStart(git, range.split('..')[0]);
    if (at.error) return { error: at.error };
    return at.declared ? { top } : null;
}

// entry-6 (2): an ok run at the head sha is this task's check only when it was
// kept for Task n over a range starting where this one does — a run kept for
// another task, or from another base, at the same head is not. Shas of
// different lengths match when one is a prefix of the other, either way,
// whatever their case. The mismatch, said in one line, or null.
function otherTask(found, range, n) {
    const [from, head] = range.toLowerCase().split('..');
    const ran = typeof found.range === 'string' ? found.range : '';
    const ranFrom = ran.split('..')[0].toLowerCase();
    const sameStart = Boolean(ranFrom) && (ranFrom.startsWith(from) || from.startsWith(ranFrom));
    if (found.n === n && sameStart) return null;
    const m = Number.isInteger(found.n) ? found.n : '?';
    return 'the run at ' + head.slice(0, 8) + ' is for Task ' + m + ' over ' + (ran || 'no range') + ', not Task ' + n + ' over ' + range;
}

// 做法 8: where the project declares a task tier, `complete` wants --range,
// and a run recorded at the range's head sha whose `ok` is true. The refusal,
// or null. Runs are keyed by the full sha; a short head matches by prefix.
// A record that cannot be read is no run: the command that rewrites it is
// printed all the same. 做法 10: a task with no plan file on disk — a bounded
// or spike route, which reaches build with none (the `open` verb above) — is
// not held to the tier in v1, with or without --range.
function taskCheckRefusal(root, range, opts, n) {
    if (!fs.existsSync(path.resolve(root, opts.plan))) return null;
    const tier = completeTier(root, opts.plan, range);
    if (!tier) return null;
    if (tier.error) return 'fankeel ledger — ' + tier.error + '; the task check cannot be judged';
    if (range === undefined) {
        return 'fankeel ledger — this project declares a task tier in .fankeel/suite.json, and --range <base>..<head> is what the task check is recorded under.';
    }
    const head = range.split('..')[1].toLowerCase();
    const check = suite.readTaskCheck(root, opts.plan);
    const runs = check && check.runs && typeof check.runs === 'object' ? check.runs : {};
    const keys = Object.keys(runs);
    const exact = keys.find((sha) => sha.toLowerCase() === head);
    const prefixed = keys.filter((sha) => sha.toLowerCase().startsWith(head));
    const key = exact || (prefixed.length === 1 ? prefixed[0] : null);
    const found = key ? runs[key] : null;
    const runLine = 'Run: node ' + PLUGIN + '/scripts/suite.js --task ' + range + ' --plan ' + opts.plan + ' --n ' + n;
    if (found && found.ok === true) {
        const other = otherTask(found, range, n);
        return other ? 'fankeel ledger — task check: ' + other + '\n' + runLine : null;
    }
    const lines = ['fankeel ledger — task check: ' + (found ? 'red at ' : 'no run at ') + head.slice(0, 8)];
    if (found) {
        for (const e of found.entries || []) {
            if (e.verdict === 'red' || e.verdict === 'grew') lines.push('  ' + e.verdict + ' ' + e.dir + ': ' + e.run);
        }
        for (const h of (found.suppressions && found.suppressions.block) || []) {
            lines.push('  block ' + h.file + ':' + h.line + ' ' + h.kind);
        }
    }
    lines.push(runLine);
    return lines.join('\n');
}

// The R ids task n covers, off its `**Covers:**` line (pm-station design §1).
// No plan file — a bounded or spike route reaches build with none — or no
// such task covers nothing, and `complete` keeps its optional range. A plan
// that is there but cannot be read is refused: read as covering nothing, it
// would let a covering task complete with no range.
function coveredBy(root, planOpt, n) {
    const file = path.resolve(root, planOpt);
    let text;
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return [];
        fail('ledger: cannot read ' + file + ' (' + (e.code || e.message) + ') — Task ' + n + "'s Covers line decides whether --range is required");
    }
    const task = plantasks.parsePlan(text).tasks.find((t) => t.n === n);
    return task ? plantasks.coversOf(task.body) : [];
}

// pane-38: when each task went out and came back, for the Pane's per-task
// minutes (hooks/pane-status.ts ledgerTimes reads the same shape). A task's
// first brief is its start — a second brief is a re-dispatch of the same task,
// and the time counts the whole of it — and `complete` writes its end. Lines
// of their own, so `completionLine`'s shape and every reader of it stay as
// they were.
const TIME_LINE = /^Time: Task (\d+) (start|end) /;
const timeLine = (n, edge) => 'Time: Task ' + n + ' ' + edge + ' ' + new Date().toISOString();

// Only into a ledger that is already this plan's: a brief printed before
// `init` (a plan reviewer reading one) starts nothing, and neither does one
// for a task already complete.
function markStart(root, planOpt, n) {
    let text;
    try {
        text = fs.readFileSync(ledger.ledgerPath(root, planOpt), 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return;
        throw e;
    }
    if (!ledger.owns(text, planOpt) || ledger.completed(text).includes(n)) return;
    const started = text.split(/\r?\n/).some((line) => {
        const m = TIME_LINE.exec(line.trim());
        return !!m && Number(m[1]) === n && m[2] === 'start';
    });
    if (!started) ledger.append(root, planOpt, timeLine(n, 'start'));
}

// One task's brief file, written beside the ledger, and its path. `brief <n>`
// and `workflow --group <N>` both write through here, so the brief a Workflow
// implementer reads is the one `brief <n>` would have written.
function writeBrief(root, planOpt, n) {
    const { file, text: planText } = readPlan(root, planOpt);
    const { header, tasks } = plantasks.parsePlan(planText);
    const task = tasks.find((t) => t.n === n);
    if (!task) fail('brief: no Task ' + n + ' in ' + file + '. ' + CONFORMING_HEADING);
    // For every name this task consumes, the entry that produces it — the
    // exact signature, from the task that owns it, rather than a memory.
    const produced = [];
    for (const name of task.consumes) {
        for (const t of tasks) {
            if (t.n === task.n) continue;
            for (const entry of t.producesText) {
                if (entry.includes('`' + name + '`') && !produced.includes('- Task ' + t.n + ' produces: ' + entry)) {
                    produced.push('- Task ' + t.n + ' produces: ' + entry);
                }
            }
        }
    }
    // A task whose files moved after the plan's commit: its line numbers may
    // point at the wrong lines now, and the implementer is told before step 1.
    const files = [...new Set([...task.modify, ...(task.delete || []), ...task.test, ...task.read].map(plantasks.barePath))];
    const sha = plannedAt(header);
    const moved = movedSince(root, sha, files);
    const stale = moved.length
        ? ['> **Changed since the plan was written** (`' + sha + '..HEAD`): ' + moved.map((f) => '`' + f + '`').join(', ') + ' — re-read them before trusting a line number in this brief.']
        : [];
    // design-36: the cards the task names, under its body. A task naming
    // none adds nothing, so its brief keeps every byte it had, and `prefix()`
    // never sees the cards, so a group's cached prefix stays the same.
    let specs;
    try {
        specs = plantasks.componentSpecs(task.components);
    } catch (e) {
        if (e.code !== 'FANKEEL_COMPONENT') throw e;
        fail('brief: Task ' + n + ' ' + e.message);
    }
    // The ids this task covers, under its title, for `commit.js --req`. A task
    // with no `**Covers:**` line keeps every byte its brief had.
    const coversAt = plantasks.coversLine(task.body);
    const covers = coversAt ? ['Covers: ' + (coversAt.ids.length ? coversAt.ids.join(', ') : 'none')] : [];
    const out = [
        '# Task ' + n + ' — ' + task.name,
        ...covers,
        ...stale,
        '',
        planOpt + ', Task ' + n + '. This file is your whole brief.',
        '',
        paragraph(header, 'Goal'),
        '',
        paragraph(header, 'Spec'),
        '',
        section(header, 'Global Constraints'),
        '',
        task.body,
        '',
        ...specs,
        '## From the tasks this consumes',
        '',
        produced.length ? produced.join('\n') : 'Nothing consumed from an earlier task.',
        '',
        FOOTER + taskChecksLine(root, planOpt),
        '',
    ].join('\n');
    const dir = path.dirname(ledger.ledgerPath(root, planOpt));
    fs.mkdirSync(dir, { recursive: true });
    const briefFile = path.join(dir, 'task-' + n + '-brief.md');
    fs.writeFileSync(briefFile, out);
    return briefFile;
}

// `workflow --group <N>`: group N written as one Workflow script beside the
// ledger, every implementer's brief written first, and the script's path
// printed for the session holding the Workflow tool to open by `scriptPath`.
function workflowFile(root, planOpt, group) {
    const { text } = readPlan(root, planOpt);
    const tasks = plantasks.parseTasks(text);
    const rows = plantasks.surfaces(tasks, { levels: brainBuildAt(root) });
    const n = Number(group);
    if (!Number.isInteger(n) || n < 1 || n > rows.length) {
        fail('workflow wants --group 1..' + rows.length + ' for this plan, got ' + group);
    }
    const row = rows[n - 1];
    if (row.surface !== 'workflow') {
        fail('fankeel ledger — group ' + n + ' is `' + row.surface + '`, not `workflow`: send its tasks as Agents.');
    }
    const sent = tasks.filter((t) => row.tasks.includes(t.n) && t.dispatch === 'implementer');
    if (sent.length < 3) {
        fail('fankeel ledger — group ' + n + ' sends ' + sent.length + ' implementers, fewer than three: send them as Agents.');
    }
    const briefs = {};
    for (const t of sent) {
        briefs[t.n] = writeBrief(root, planOpt, t.n);
        markStart(root, planOpt, t.n);
    }
    let script;
    try {
        script = plantasks.workflowScript(tasks, row.tasks, {
            root, plan: planOpt, stem: path.basename(String(planOpt), '.md'), group: n, briefs,
        });
    } catch (e) {
        return fail('fankeel ledger — ' + e.message);
    }
    const file = path.join(path.dirname(ledger.ledgerPath(root, planOpt)), 'workflow-g' + n + '.js');
    fs.writeFileSync(file, script);
    return 'fankeel ledger — ' + file
        + '\n\nOpen it with Workflow { scriptPath }. Nothing commits while it runs; then commit each task in this order: '
        + sent.map((t) => t.n).join(', ') + '.';
}

function main(argv) {
    const { head, verb: named, text } = splitAroundVerb(argv, STRING_FLAGS, VERBS);
    const verb = String(named || 'show').toLowerCase();
    const opts = parseArgs(head, verb);
    // The registry's root, found as scripts/task.js rootOf finds it: run from
    // a worktree under it, the ledger lands beside the registry (build-9).
    const root = opts.root ? registry.resolveRoot(opts.root) : registry.rootFor({ cwd: process.cwd() });
    if (!opts.plan) fail('--plan <path to the plan file> is required.');

    if (verb === 'init') {
        // `lib/ledger.js`'s own `init()` only opens the progress file; it never
        // reads the plan, so a plan whose headings do not match `parseTasks`
        // opens a ledger that looks perfectly healthy and stays silent about
        // holding zero tasks until `groups` is run, if it is run at all — a
        // whole build can pass with no denominator. `lib/ledger.js` is off
        // limits to fix that: its return value is `append()`'s own path
        // argument and `tests/ledger.test.js` asserts on it. So the count is
        // taken here, where the plan path this verb was given is already at
        // hand and `plantasks` is already required.
        const ledgerFile = ledger.init(root, opts.plan);
        // `--range` is optional and, when given, is the plan stage's own
        // commit range — refused on the way in, the same as `complete` and
        // `fix` refuse one, so a typo never reaches the file and reads back
        // as no range at all. A ledger that already carries a `Plan:` line
        // with the same range is left in place; a different range replaces
        // the ledger, since it belongs to an earlier plan.
        let rangeNote = '';
        if (opts.range !== undefined) {
            requireRange(opts.range);
            const already = ledger.planRange(fs.readFileSync(ledgerFile, 'utf8'));
            if (already === null) {
                ledger.append(root, opts.plan, ledger.planLine(opts.range));
                rangeNote = '\n\nPlan range recorded: ' + opts.range;
            } else if (already !== opts.range) {
                // A different plan-stage range on the same plan file is a new
                // plan under an old name: its completions describe work the new
                // plan never ran, and `ready` would skip those tasks.
                fs.writeFileSync(ledgerFile, ledger.header(opts.plan) + '\n' + ledger.planLine(opts.range) + '\n');
                rangeNote = '\n\nledger of an earlier plan replaced\nPlan range recorded: ' + opts.range;
            } else {
                rangeNote = '\n\nPlan range already recorded: ' + already;
            }
        }
        const planFile = path.resolve(root, opts.plan);
        let planText = null;
        try {
            planText = fs.readFileSync(planFile, 'utf8');
        } catch (e) {
            // Not a refusal: a `bounded` or `spike` route reaches the build
            // stage with no plan file at all, and opening a ledger anyway is
            // this verb's whole job for that route. Refusing here would break
            // the one route that legitimately has nothing to be wrong about.
        }
        if (planText === null) {
            return 'fankeel ledger — ' + ledgerFile
                + '\n\nNo file at ' + planFile + '. The ledger is open regardless.' + rangeNote;
        }
        const tasks = plantasks.parseTasks(planText);
        if (!tasks.length) {
            return 'fankeel ledger — ' + ledgerFile
                + '\n\nNo task headings found in ' + planFile + '. ' + CONFORMING_HEADING + rangeNote;
        }
        return 'fankeel ledger — ' + ledgerFile
            + '\n\n' + tasks.length + ' tasks in ' + planFile + rangeNote;
    }

    if (verb === 'complete') {
        const n = Number(text[0]);
        if (!Number.isInteger(n) || n < 1) fail('complete <task number> "<what landed>"');
        const note = text.slice(1).join(' ');
        // A completion line with no note is a tick nobody can check, and this
        // file exists to be read by someone who does not remember writing it.
        if (!note.trim()) fail('Say what landed. A completion line with no note is a tick nobody can check.');
        // Refused on the way in rather than dropped on the way out. A range the
        // parser cannot read back still reaches the file, and `ranges` then
        // reports the row as a task that recorded none — naming two causes,
        // neither of which happened. The shape is `lib/ledger.js`'s own, so this
        // refuses exactly what that parser would have skipped.
        requireRange(opts.range);
        // A task covering an R id is a commit range the requirement thread
        // reads, so it needs one; ledgers written before this keep the optional
        // range (lib/ledger.js COMPLETE_RANGE). Before the render check, so a
        // covering task always gets this line.
        if (opts.range === undefined) {
            const ids = coveredBy(root, opts.plan, n);
            if (ids.length) fail('ledger: Task ' + n + ' covers ' + ids.join(', ') + ' — pass --range <base>..<head>');
        }
        const suffix = renderNote(root, opts.render, opts.render === undefined ? [] : claimedFlows(root, opts.plan, n));
        const refusal = renderRefusal(root, opts.range, opts);
        if (refusal) fail(refusal);
        // After the render check, so a page range still names its page first.
        const unchecked = taskCheckRefusal(root, opts.range, opts, n);
        if (unchecked) fail(unchecked);
        ledger.append(root, opts.plan, ledger.completionLine(n, note + suffix, opts.range));
        ledger.append(root, opts.plan, timeLine(n, 'end'));
        return 'fankeel ledger — Task ' + n + ' complete.';
    }

    if (verb === 'ruling') {
        const parts = text;
        if (parts.length < 3) fail('ruling "<what you decided>" "<why>" "<what it costs if wrong>"');
        ledger.append(root, opts.plan, ledger.rulingLine(parts[0], parts[1], parts.slice(2).join(' ')));
        return 'fankeel ledger — ruling recorded.';
    }

    if (verb === 'groups') {
        return groupsReport(root, opts.plan);
    }

    if (verb === 'ready') {
        // What the build loop sends next, asked again each time a task lands.
        // The completion set is this plan's own ledger, refused the way `show`
        // refuses one: none yet, or one belonging to another plan. A `user`
        // task is never sent, so it is never listed — `hands` lists it.
        // `--worktree`: the build brain's form, where a shared file does not hold a task back.
        // `ready` takes no other text, so a `--worktree` immediately after the
        // verb — with no `--group`/`--range` beside it to anchor the trailing
        // peel in `splitAroundVerb` — lands in `text` rather than `head`; this
        // is the one place that is read back rather than a flag dropped silently.
        const { contents, refusal } = readOwnLedger(root, opts);
        if (refusal) return refusal;
        const { text: planText } = readPlan(root, opts.plan);
        const tasks = plantasks.parseTasks(planText);
        const worktree = opts.worktree === true || text.includes('--worktree');
        const open = plantasks.ready(tasks, ledger.completed(contents), { worktree })
            .filter((n) => tasks.find((t) => t.n === n).dispatch !== 'user');
        return open.length ? open.join('\n') : 'none';
    }

    if (verb === 'hands') {
        // The tasks whose Dispatch line reads `user`: the ones the session
        // holding AskUserQuestion runs with the user, after every dispatched
        // task and before build's gate.
        const { text: planText } = readPlan(root, opts.plan);
        const mine = plantasks.parseTasks(planText).filter((t) => t.dispatch === 'user');
        return mine.length ? mine.map((t) => t.n + ' — ' + (t.dispatchNote || t.name)).join('\n') : 'none';
    }

    if (verb === 'scan') {
        // Same report `groups` prints, written into the ledger under a
        // stable heading rather than pasted in by hand — the exact thing
        // this verb exists to replace. `groupsReport` already refuses a
        // missing plan the same way `groups` does.
        const report = groupsReport(root, opts.plan);
        const file = ledger.init(root, opts.plan);
        const existing = fs.readFileSync(file, 'utf8');
        const written = withScan(existing, report);
        if (written !== existing) fs.writeFileSync(file, written);
        return 'fankeel ledger — scan recorded in ' + file;
    }

    if (verb === 'lint') {
        const { file, text: planText } = readPlan(root, opts.plan);
        // An index is linted as one: who owns what, each group's size, and
        // which names cross between groups (lib/planindex.js). A group plan
        // not written yet reads as null and is skipped; any other read error
        // stops the lint rather than letting it read clean.
        if (planindex.isIndex(planText)) {
            // An index with the same name as another task's is that task's:
            // stopped before any other finding, since the fix is a new name.
            const holder = indexTask(planText);
            const mine = holder ? sessionTask(root, opts.session) : null;
            if (holder && mine && holder !== mine) {
                const next = posix(path.join(path.dirname(opts.plan), path.basename(nextIndex(file))));
                fail('fankeel ledger — lint: index ' + posix(opts.plan) + ' belongs to ' + holder + ', use ' + next);
            }
            const read = (rel) => {
                try { return fs.readFileSync(path.resolve(path.dirname(file), rel), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
            };
            const found = planindex.lintIndex(planText, read);
            if (!found.length) return 'fankeel ledger — lint: clean';
            return fail('fankeel ledger — lint: ' + found.length + ' findings\n  ' + found.join('\n  '));
        }
        const { header } = plantasks.parsePlan(planText);
        const design = specPath(file, header);
        if (!design) fail('lint wants a **Spec:** line in the plan header naming the design file.');
        let designText = '';
        try {
            designText = fs.readFileSync(design, 'utf8');
        } catch (e) {
            return fail('No design at ' + design + ', named by the plan\'s **Spec:** line.');
        }
        const lines = plantasks.lint(planText, designText, root);
        // A plan names what could make a task wrong, even to say nothing did.
        if (!/^##\s+Risks\s*$/m.test(header)) {
            lines.push('the plan header has no `## Risks` section — one bullet per thing that could make a task wrong, or `none found`');
        }
        // And the commit it was written against, so `brief` can say what moved.
        const stamp = stampFinding(file, header);
        if (stamp) lines.push(stamp);
        // 提醒 lines and the missing-scenes-column notice are advice for an old
        // design; they are printed but never fail a gate.
        const notes = lines.filter((l) => l.startsWith('提醒：') || l.startsWith('scenes: the flow table has no '));
        const found = lines.filter((l) => !notes.includes(l));
        if (!found.length) return ['fankeel ledger — lint: clean'].concat(notes).join('\n');
        // Exit 1, so a gate that chains it stops here. The lines are the
        // report; nothing is summarised on their behalf.
        return fail('fankeel ledger — lint: ' + found.length + ' findings\n  ' + found.concat(notes).join('\n  '));
    }

    if (verb === 'brief') {
        if (opts.prefix) {
            if (opts.group === undefined) fail('brief --prefix wants --group <N>.');
            return prefix(root, opts.plan, opts.group);
        }
        const n = Number(text[0]);
        if (!Number.isInteger(n) || n < 1) fail('brief <task number>');
        const out = writeBrief(root, opts.plan, n);
        markStart(root, opts.plan, n);
        return 'fankeel ledger — ' + out;
    }

    if (verb === 'workflow') {
        if (opts.group === undefined) fail('workflow wants --group <N>, a group `groups` prints as workflow.');
        return workflowFile(root, opts.plan, opts.group);
    }

    if (verb === 'fix') {
        const what = text.join(' ');
        if (!what.trim()) fail('fix "<what the fix was>" — with --range <base>..<sha> before the verb.');
        // Required, not optional as it is on `complete`: a fix is the commit
        // that came back from verify, and a fix line with no range is the
        // unreviewed commit this verb exists to rule out.
        if (opts.range === undefined) fail('fix wants --range <base>..<sha>: a fix with no range is a commit nobody reviewed.');
        requireRange(opts.range);
        // The task this fix belongs to, when the defeated row cites one: checked
        // against the plan's own headings, so a typo never reaches the file.
        let task = null;
        if (opts.task !== undefined) {
            if (!/^[1-9]\d*$/.test(opts.task)) fail('--task wants the number of the task this fix belongs to, got "' + opts.task + '".');
            task = Number(opts.task);
            const { file, text: planText } = readPlan(root, opts.plan);
            if (!plantasks.parsePlan(planText).tasks.some((t) => t.n === task)) fail('fix: no Task ' + task + ' in ' + file + '.');
        }
        const suffix = renderNote(root, opts.render, opts.render === undefined ? [] : claimedFlows(root, opts.plan, task));
        const refusal = renderRefusal(root, opts.range, opts);
        if (refusal) fail(refusal);
        ledger.append(root, opts.plan, ledger.fixLine(what + suffix, opts.range, task));
        return 'fankeel ledger — fix recorded.';
    }

    if (verb === 'ranges') {
        const { file, contents, refusal } = readOwnLedger(root, opts);
        if (refusal) return refusal;
        const plan = ledger.planRange(contents);
        const rows = ledger.completions(contents);
        const fixed = ledger.fixes(contents);
        if (!plan && !rows.length && !fixed.length) return 'fankeel ledger — nothing complete yet at ' + file;
        const lines = (plan ? ['  plan ' + plan] : [])
            .concat(rows.map((r) => '  ' + r.n + ' ' + (r.range || '(no range recorded)')))
            .concat(fixed.map((r) => '  fix ' + (r.task ? 'task ' + r.task + ' ' : '') + (r.range || '(no range recorded)') + ' — ' + r.what));
        // A missing range is named rather than dropped. Silence here is a task
        // that landed and never got a verifier, which is the failure this verb
        // exists to prevent.
        const blind = rows.filter((r) => !r.range).length;
        // Only rows with a range are comparable at all — a blind row already
        // gets the paragraph above sending the reader to git log instead of
        // here, so it is left out rather than counted as overlapping nothing.
        const entries = (plan ? [{ label: 'the plan (' + plan + ')', range: plan }] : [])
            .concat(rows.filter((r) => r.range).map((r) => ({ label: 'Task ' + r.n + ' (' + r.range + ')', range: r.range })))
            .concat(fixed.filter((r) => r.range).map((r) => ({ label: 'the fix (' + r.range + ')', range: r.range })));
        return 'fankeel ledger — ' + file + '\n\n' + lines.join('\n')
            + (blind ? '\n\nA row with no range was completed before this field existed, or without\n--range. Read it against git log rather than here.' : '')
            + '\n\n' + overlapNote(root, entries);
    }

    if (verb === 'show') {
        const { file, contents, refusal } = readOwnLedger(root, opts);
        if (refusal) return refusal;
        const done = ledger.completed(contents);
        // The denominator is the plan's own task count, never the ledger's rows:
        // await-3, a close report that counted progress.md by hand.
        const planFile = path.resolve(root, opts.plan);
        let tally;
        try {
            const nums = new Set(plantasks.parseTasks(fs.readFileSync(planFile, 'utf8')).map((t) => t.n));
            tally = 'done ' + new Set(done.filter((n) => nums.has(n))).size + ' of ' + nums.size;
        } catch (e) {
            tally = 'done ' + new Set(done).size + ' of ? — no plan at ' + planFile;
        }
        return 'fankeel ledger — ' + file
            + '\n\n  complete: ' + (done.length ? done.join(', ') : 'nothing yet')
            + '\n  ' + tally
            + '\n\nResume at the first task not listed. Trust this and git log over what you remember.';
    }

    return fail('Verbs: ' + [...VERBS].join(', ') + '.');
}

if (require.main === module) {
    process.stdout.write(main(process.argv.slice(2)) + '\n');
}

module.exports = { withScan, SCAN_HEADING, prefix, tierAtStart };
