'use strict';

// Where a stage agent leaves its report, and where the user's answer to its
// gate is left for it. One directory per task, keyed by `started`: `task.js
// adopt` carries it over (`started: source.started`) and `task` keeps it, so a
// renamed or adopted task keeps its handoffs. docs/archive/2026-09-19-survey-brain-design.md §5.
// Two sessions in one second are told apart by `dirFor` (handoff-4).

const fs = require('node:fs');
const path = require('node:path');
const { readObject } = require('./json.js');
const { isDeepStrictEqual } = require('node:util');

// A session Claude Desktop opened in a worktree, `<root>/.claude/worktrees/<name>`,
// finds the registry by walking up to `root`, but its stage agents may not write
// outside the worktree. 2026-10-18: survey.md and build.md were written under the
// worktree's `.fankeel/build/`, hooks/resume.js looked under the root's, and
// every answer was lost. So the handoffs live in the session's own checkout, which
// the record carries as `checkout`, relative to the root.
const CHECKOUT = /^(\.claude\/worktrees\/[^/]+)(?:\/|$)/;

// The `checkout` a session launched at `launch` records: its worktree's path
// relative to `root`, or null for a session on the main tree.
function checkoutFor(root, launch) {
    if (!root || !launch) return null;
    const rel = path.relative(path.resolve(root), path.resolve(launch)).replace(/\\/g, '/');
    const hit = CHECKOUT.exec(rel);
    return hit ? hit[1] : null;
}

// `data` with the `checkout` its launch directory implies, for a record written
// before `checkout` was: hooks know where the session runs from their payload.
function withCheckout(root, data, launch) {
    if (!data || typeof data !== 'object' || data.checkout) return data;
    const checkout = checkoutFor(root, launch);
    return checkout ? Object.assign({}, data, { checkout }) : data;
}

// The directory a session's handoffs hang off: its worktree, else the root.
function baseFor(root, data) {
    const rel = data && typeof data.checkout === 'string' ? data.checkout : '';
    return root && CHECKOUT.test(rel) ? path.join(root, rel).replace(/\\/g, '/') : root;
}

// handoff-4: two sessions started within one second shared `task-<stamp>`,
// and with it every handoff and the land-log. The session whose `started`
// sorts first among this root's records in that second keeps the plain name,
// the one every existing directory already has; a later one gets
// `task-<stamp>-<ms>`, and keeps it once that directory exists, whatever
// happens to the earlier record. Two records with the very same `started` —
// an adopted task and its source — share one directory, as adopt means them
// to. A later session whose earlier neighbour is shelved before its own
// directory was ever made goes back to the plain name: a known limit.
// The records' `started` values, per sessions directory, read again only
// when that directory's mtime moves (a record added or removed).
const STARTS = new Map();
function startsOf(root) {
    const dir = path.join(root, '.fankeel', 'sessions');
    let at;
    try { at = fs.statSync(dir).mtimeMs; } catch (e) { return []; }
    const seen = STARTS.get(dir);
    if (seen && seen.at === at) return seen.starts;
    let names = [];
    try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.json')); } catch (e) { names = []; }
    const starts = [];
    for (const n of names) {
        const rec = readObject(path.join(dir, n));
        if (rec && typeof rec.started === 'string') starts.push(rec.started);
    }
    STARTS.set(dir, { at, starts });
    return starts;
}

const stampOf = (started) => started.replace(/[-:]/g, '').slice(0, 15);

function sameSecondSuffix(root, build, started, stamp) {
    const ms = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.(\d{1,3})/.exec(started);
    if (!ms) return '';
    const suffix = '-' + ms[1];
    if (fs.existsSync(path.join(build, 'task-' + stamp + suffix))) return suffix;
    const earlier = startsOf(root).some((s) => s !== started && s < started && stampOf(s) === stamp);
    return earlier ? suffix : '';
}

function dirFor(root, data) {
    const started = data && typeof data.started === 'string' ? data.started : '';
    const stamp = stampOf(started);
    if (!root || !/^\d{8}T\d{6}$/.test(stamp)) return null;
    const build = path.join(baseFor(root, data), '.fankeel', 'build');
    return path.join(build, 'task-' + stamp + sameSecondSuffix(root, build, started, stamp)).replace(/\\/g, '/');
}

// Where an agent writes a file nobody asked to keep — a probe script, a fetched
// page, a commit message draft (judgement 76: with no answer given, scratch went
// to the system temp and to self-named build/ folders, and nothing cleaned
// either). An active task's is `scratch/` in its handoff directory, so it
// follows a worktree and land removes it; a session with no task gets
// `.fankeel/tmp/<session id8>/`, which SessionEnd removes.
// A task's own scratch, active or not: what land and tmp-clean remove.
function taskScratch(root, data) {
    const dir = dirFor(root, data);
    return dir ? dir + '/scratch' : null;
}

function scratchDir(root, data, sessionId) {
    const dir = data && data.active !== false ? taskScratch(root, data) : null;
    if (dir) return dir;
    const id8 = String(sessionId || '').replace(/[^0-9A-Za-z]/g, '').slice(0, 8);
    return root && id8 ? path.join(root, '.fankeel', 'tmp', id8).replace(/\\/g, '/') : null;
}

// A rename keeps `started`, so the new task's files sit in the old task's directory.
// `lapped` is the highest lap the old task used, written by `task.js task`; the new
// task's laps are numbered from there. 0 for a task that was never renamed.
const lappedOf = (data) => (data && Number.isInteger(data.lapped) && data.lapped > 0 ? data.lapped : 0);

// How many times a task has entered `stage`, counted from the registry's `moves` — the
// order it entered stages in, stamped by `task.js stage` before anything is dispatched,
// so the visit in progress is already in it.
const visitsOf = (data, stage) => (data && Array.isArray(data.moves) ? data.moves : [])
    .filter((m) => Array.isArray(m) && m[0] === stage).length;

// The lap of a stage: `lapped` plus its visits, and at least the first. `moves` keeps the
// newest 60, so a stage entered more often than that within them repeats a number: a
// known limit, not handled.
function lapOf(data, stage) {
    return lappedOf(data) + Math.max(1, visitsOf(data, stage));
}

// The highest lap number this record has used, for `task.js task` to store as `lapped`
// before it forgets `moves`. At least 1: a record with no moves may still have written
// the first lap of its stage.
function lapsUsed(data) {
    const moves = data && Array.isArray(data.moves) ? data.moves : [];
    const most = Math.max(0, ...moves.filter(Array.isArray).map((m) => visitsOf(data, m[0])));
    return lappedOf(data) + Math.max(1, most);
}

// The first visit keeps the name a stage has always had; the n-th, n >= 2, is
// `<stage>-<n>`, so a return to a stage is a file of its own and never the last lap's.
// `lap`, when given, is used as it is rather than recomputed from `moves`: the
// lap a stage agent was briefed with, read back off its in-flight mark, stays
// the lap its files carry even after `moves` gains an entry. `group`, when a
// positive integer, adds `-g<N>` after the lap suffix and before the
// extension: a build running several brains at once names each one's file
// for it (`build-g2.md`), and the closing brain's own report, with no
// group, keeps the plain name every other stage already uses.
function fileFor(root, data, stage, suffix, lap, group, plan) {
    const dir = dirFor(root, data);
    if (!dir || !stage) return null;
    const n = Number.isInteger(lap) && lap > 0 ? lap : lapOf(data, stage);
    const g = Number.isInteger(group) && group > 0 ? '-g' + group : '';
    // Two plans each have a group 1; the plan's stem keeps their files apart.
    const stem = g && plan ? path.basename(String(plan), '.md') : '';
    return dir + '/' + stage + (n > 1 ? '-' + n : '') + g + (stem ? '-' + stem : '') + suffix;
}

// build-20: a group's report carries its plan's stem (`build-g1-<stem>.md`), as
// its commit file does, so two plans' group 1 no longer write one report. A
// reader that knows the group and not the plan — liveMarks, hooks/agent-end.js,
// hooks/gate-write.js — gets the newest such report on disk, else the plain name.
function handoffPath(root, data, stage, lap, group, plan) {
    const file = fileFor(root, data, stage, '.md', lap, group, plan);
    if (!file || plan || !(Number.isInteger(group) && group > 0)) return file;
    return newestStemmed(file) || file;
}

// The commit, failure and answer files beside a group report share its prefix
// (`build-g1-<stem>-commit.md`, `build-g1-failed.md`) and are not reports.
const NOT_REPORT = /(?:^|-)(?:commit|failed|answer)$/;

// The newest `<base>-<stem>.md` beside `<base>.md`, or null when there is none.
function newestStemmed(file) {
    const dir = path.dirname(file);
    const base = path.basename(file, '.md');
    let names;
    // Every error, not just ENOENT: liveMarks reaches here from render's controlBlock
    // on each hooks/inject.js turn, and a throw would drop that turn's whole
    // injection; the plain name returned instead fails to stat as no report does.
    try { names = fs.readdirSync(dir); } catch (e) { return null; }
    let best = null;
    let at = -Infinity;
    for (const name of names) {
        if (!name.startsWith(base + '-') || !name.endsWith('.md')) continue;
        const stem = name.slice(base.length + 1, -3);
        if (!stem || NOT_REPORT.test(stem)) continue;
        const t = mtimeOf(dir + '/' + name);
        if (t !== null && t > at) {
            at = t;
            best = dir + '/' + name;
        }
    }
    return best;
}

function commitPath(root, data, stage, lap, group, plan) {
    return fileFor(root, data, stage, '-commit.md', lap, group, plan);
}

function answerPath(root, data, stage, lap) {
    return fileFor(root, data, stage, '-answer.md', lap);
}

// The task's exchange of verified facts — `scripts/context.js` is its only
// writer. Beside the handoffs and not per stage: a fact read in build is as
// true in verify, until HEAD moves past the sha it was read at.
function contextPath(root, data) {
    const dir = dirFor(root, data);
    return dir ? dir + '/context.md' : null;
}

// Where hooks/budget.js tells a subagent nearing HARD to write its progress
// before every further tool call is refused, and where the brain that
// dispatched it looks for that file to hand the rest of the task to a fresh
// agent (design §3). One file per agent, not per task: two subagents in the
// same task hitting HARD at once must not overwrite each other's relay.
function relayPath(root, data, agentId) {
    const dir = dirFor(root, data);
    const id = String(agentId || '').trim();
    return dir && id ? dir + '/relay-' + id + '.md' : null;
}

// Where hooks/gate.js leaves the questions it is holding for the station, for
// as long as it holds them. `gate.station` in lib/profile.js.
function pendingPath(root, data, stage) {
    return fileFor(root, data, stage, '-pending.json');
}

// The questions a hook is holding for this session's current stage, or null:
// no file, one that does not parse, or one whose `until` has passed — a hook
// killed mid-wait leaves its file behind, and a stale one is no gate.
function readPending(root, data, now) {
    const file = pendingPath(root, data, data && data.stage);
    if (!file) return null;
    const got = readObject(file);
    if (!got || !Array.isArray(got.questions) || !(got.until > (now || Date.now()))) return null;
    return { questions: got.questions, until: got.until, at: Number.isFinite(got.at) ? got.at : null };
}

// The `answers` written to `file` after `since`, or null. hooks/resume.js
// writes the same file after every controlled gate, so one older than the
// wait is an earlier gate's answer, never this one's.
function answersSince(file, since) {
    const at = mtimeOf(file);
    if (at === null || at <= since) return null;
    const got = readAnswer(file);
    const a = got && got.answers;
    return a && typeof a === 'object' && !Array.isArray(a) && Object.keys(a).length ? a : null;
}

// Every question an earlier stage's gate put to the user, with what the user
// answered, read from the `<stage>-answer.md` files hooks/resume.js writes on
// this task's route. Route order, then lap order; only the newest lap of the
// stage being worked is left out, since that gate has not been answered yet;
// that stage's earlier laps are still read. `stale` is true when that lap's handoff file is newer than its answer:
// the stage agent rewrote its report after the user answered, so the gate may
// be a different question now. An answer file that is not JSON, or holds no
// `answers` object, contributes nothing.
// `lead` is true for the routing question a gate opened with beside others
// (`questions[0]` of a file with more than one question). A gate that asked
// one question has no routing question: its re-ask is a repeat.
function answeredOf(root, data) {
    const { stripPlain } = require('./plain.js');
    const route = data && Array.isArray(data.route) ? data.route.filter((s) => typeof s === 'string') : [];
    const out = [];
    for (const stage of [...new Set(route)]) {
        const last = lapOf(data, stage);
        for (let lap = 1; lap <= last; lap++) {
            if (stage === data.stage && lap === last) continue;
            const file = answerPath(root, data, stage, lap);
            const at = file ? mtimeOf(file) : null;
            if (at === null) continue;
            const got = readAnswer(file);
            const answers = got && got.answers;
            if (!answers || typeof answers !== 'object' || Array.isArray(answers)) continue;
            const report = mtimeOf(handoffPath(root, data, stage, lap));
            const stale = report !== null && report > at;
            // The question the gate opened with: its routing question, about
            // that gate's moment and nothing a later gate asks. Both sides
            // without the four plain lines hooks/gate.js puts under it.
            const head = Array.isArray(got.questions) && got.questions.length > 1 && got.questions[0] && typeof got.questions[0].question === 'string'
                ? stripPlain(got.questions[0].question) : null;
            for (const [key, value] of Object.entries(answers)) {
                const question = stripPlain(key);
                out.push({ stage, question, answer: Array.isArray(value) ? value.join(', ') : String(value), stale, lead: question === head });
            }
        }
    }
    return out;
}

// The page's 「交給終端／手機」: `{ "handoff": "terminal" }` written to the
// answer file after `since`. hooks/gate.js stops waiting on it, and the
// question reaches the terminal as it would on a timeout.
function handedOffSince(file, since) {
    const at = mtimeOf(file);
    if (at === null || at <= since) return false;
    const got = readAnswer(file);
    return !!got && got.handoff === 'terminal';
}

// The build stage's own ledger directory — `.fankeel/build/<plan file's
// basename>/`, the same path `ledgerPath` in lib/ledger.js keys `progress.md`
// under — with `<stage>-commit.md` in it instead. A stage agent following the
// build skill's own convention (that is where its task briefs, `progress.md`
// and every `task-N-brief.md` already live) can write its commit file there
// out of habit rather than at the exact path `commitPath()` named. On
// 2026-09-23 the build stage's brain did exactly that, four times in a row,
// and `scripts/await.js` never once caught the `commit` state because it only
// ever looked at `commitPath()`'s task-stamp directory.
// docs/reports/2026-09-23-brain-wakeup.md.
function ledgerCommitPath(root, planFile, stage) {
    if (!root || !planFile || !stage) return null;
    const base = path.basename(String(planFile), '.md');
    if (!base) return null;
    return path.join(root, '.fankeel', 'build', base, stage + '-commit.md').replace(/\\/g, '/');
}

// The last `json gate` block in the report. The last, because a stage agent
// sent back rewrites its report, and a stale block above the new one must not
// win. Null for anything that is not a list of questions: the gate hook then
// leaves the question alone, which is all it did before this file existed.
const BLOCK = /`{3}json gate\r?\n([\s\S]*?)\r?\n`{3}/g;

// Terminal columns rather than characters: a CJK or full-width character takes
// two. Moved here from scripts/todo-check.js so readGate can hold a gate's
// header to AskUserQuestion's cap; todo-check imports it back.
const WIDE = /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/;

function width(s) {
    let n = 0;
    for (const c of String(s).replace(/`/g, '')) n += WIDE.test(c) ? 2 : 1;
    return n;
}

// AskUserQuestion's own cap: twelve characters, six in CJK.
const MAX_HEADER_WIDTH = 12;

// MAX_LABEL_WIDTH used to live here: a cap on option label width, bounding a
// hook `updatedInput` substitution that this file no longer performs (commits
// 77c3d767..b3b7e1a8). The width that mattered only to that mechanism is gone;
// substitution came back in 0.218.0 as fixGate below, which mends header and
// option-one case and caps nothing.

// And its other cap: four questions in one call.
const MAX_QUESTIONS = 4;

// design 2026-11-08 §2: today's gates ran p50 99, p90 156, max 232 characters per description;
// a list or background past this goes in the report, and the gate page folds the rest past 60.
const MAX_DESCRIPTION = 100;
// design 2026-11-27 gate-diagram-fix §4: a question's `short` is the gate
// board's diamond (lib/gateflow.js shortOf); a CJK character counts one.
const MAX_SHORT = 20;

// gate-2, docs/90-agent/plans/2026-09-30-init-design.md §6. A gate the user
// can stop at names a pause among its options, and a gate on a task started at
// a class offers no lighter one: going lighter is a new task the user starts.
// Both are asked only when a caller passes `rules`. Today only
// hooks/gate-write.js and hooks/gate.js (:199) do, so a
// pause read back by `task.js next` is unchanged.
const PAUSE = /暫停|pause|停下|先停/i;
// Lightest first, the order lib/stages.js's CLASSES lists them in.
const CLASS_ORDER = ['spike', 'bounded', 'architectural'];
// gate-4: the stage rule (lib/stages.js ALWAYS[0]) asks three options at least
// on the gate's own question — the approval, the open decision or none, and the
// pause. Only the first question: a survey's per-entry questions keep 2 to 4
// (skills/fankeel-survey/SKILL.md). Asked only with `rules`, after the pause.
const MIN_FIRST_OPTIONS = 3;

// gate-19 (docs/90-agent/todo/gate-19.md): a stage gate reads the same at every
// stage — the move and the task at the head of the question, and a verb on the
// first two options. Only the first question: a patrol's per-entry questions
// after it keep their own. The all-capitals form was retired on 2026-10-30; it
// is refused so there is one format.
const stageWord = (name) => {
    const s = String(name || '');
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
};
const STAGE_WORDS = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'].map(stageWord);
const WRAP_UP = 'Wrap up — 收工';

// The header was the finished stage alone until 2026-10-31, when the user asked
// for the move: the Claude desktop sidebar shows a waiting question's header
// beside "Waiting", and `Survey` there did not read as the question's own
// `Survey -> Plan`. So the header is the question's move with `→` between the
// stages and, past AskUserQuestion's twelve columns (`Survey→Design` is 13),
// the destination alone — the user chose `→Design` over abbreviating stages.
const ARROW = '→';
function gateHeader(from, to) {
    const full = stageWord(from) + ARROW + stageWord(to);
    return width(full) <= MAX_HEADER_WIDTH ? full : ARROW + stageWord(to);
}

// gate-19's opening, `<This> -> <Next> | <project> : <task>`: read by
// formatProblems to check a gate and by fixGate to mend one.
const GATE19 = /^([A-Z][a-z]+) -> ([A-Z][a-z]+|收工) \| [^:]+ : \S/;

function formatProblems(gate, next, route, rules) {
    const q = gate.questions[0];
    const at = 'questions[0].';
    const out = [];
    const header = String(q.header || '').trim();
    const options = Array.isArray(q.options) ? q.options : [];
    const two = String((options[1] && options[1].label) || '');
    const first = String((options[0] && options[0].label) || '');
    // The handover gate's option two is `Go to <Next> — 每站照問` (lib/stages.js handoverLabels).
    const handing = /^Go to [A-Z][a-z]+ — 交棒/.test(first);
    const twoOk = /^(Stay in|Back to) [A-Z][a-z]+\b/.test(two) || (handing && two.startsWith(first.slice(0, first.indexOf(' — ')) + ' — '));
    const twoBad = twoOk ? null
        : { at: at + 'options[1].label', detail: 'option two "' + two + '" must open "Stay in <Stage>" or "Back to <Stage>", or "Go to <Next> — " when option one is the handover "Go to <Next> — 交棒…"' };
    const m = GATE19.exec(String(q.question || ''));
    if (!m || !STAGE_WORDS.includes(m[1])) {
        out.push({ at: at + 'question', detail: 'question must open "<This> -> <Next> | <project> : <task>", <This> the finished stage with only its first letter capital — one of ' + STAGE_WORDS.join(', ') });
        if (twoBad) out.push(twoBad);
        return out;
    }
    const from = m[1];
    const want = gateHeader(from, m[2]);
    if (header !== want) {
        out.push({ at: at + 'header', detail: 'header "' + q.header + '" must be "' + want + '": the question\'s move with ' + ARROW + ' between its stages, or ' + ARROW + '<Next> alone past ' + MAX_HEADER_WIDTH + ' columns' });
    }
    // A gate the main session typed comes here unchecked for shape (hooks/gate.js),
    // where a throw is caught and lets the gate out.
    const label = String((options[0] && options[0].label) || '');
    const stages = Array.isArray(route) ? route.map(stageWord) : [];
    const earlier = stages.slice(0, Math.max(stages.indexOf(from), 0));
    const forward = next === null ? label.startsWith(WRAP_UP) : label.startsWith('Go to ' + stageWord(next));
    const one = forward || earlier.some((s) => label.startsWith('Back to ' + s));
    if (!one) {
        out.push({ at: at + 'options[0].label', detail: 'option one "' + label + '" must read "' + (next ? 'Go to ' + stageWord(next) : WRAP_UP) + '" or "Back to <a stage earlier than ' + from + '>"' });
    }
    if (twoBad) out.push(twoBad);
    // design 2026-11-08 §1: the station shows the clause after the task as the gate's heading.
    if (!/ : [^\uff0c]+\uff0c\s*\S.*\uff1f$/.test(String(q.question))) {
        out.push({ at: at + 'question', detail: 'question carries no decision: after "<project> : <task>" write "，<決定>？" — the clause after the task, ending in ？, is the gate page\'s heading' });
    }
    // design 2026-11-16 §2 (index 共用介面「交棒題 option one 的說明長度」):
    // the handover gate's option one carries the plan's whole Delete: list,
    // so the label a caller names in `rules.roomy` (lib/stagegate.js
    // roomyFor) lets that one description past the cap. Every other option,
    // and option one under any other label, keeps it.
    const roomy = rules && typeof rules.roomy === 'string' && rules.roomy ? rules.roomy : null;
    for (const [i, x] of gate.questions.entries()) {
        for (const [j, o] of (Array.isArray(x && x.options) ? x.options : []).entries()) {
            if (roomy && i === 0 && j === 0 && String((o && o.label) || '') === roomy) continue;
            const n = Array.from(String((o && o.description) || '')).length;
            if (n > MAX_DESCRIPTION) {
                out.push({ at: 'questions[' + i + '].options[' + j + '].description', detail: 'option ' + (j + 1) + ' description is ' + n + ' characters, ' + MAX_DESCRIPTION + ' is the cap (a CJK character counts one): say the consequence first and move lists and background into the report' });
            }
        }
    }
    return out;
}

// design 2026-11-13 gate-first-try §2: a session's own gate, with the two
// slips a script can mend mended before formatProblems runs — the header that
// is not gateHeader(This, Next), and option one reading `Go to <next>` or
// `Back to <a stage before This>` in the wrong case. A copy: the input is
// untouched. `fixed` names each field changed.
function fixGate(questions, next, route) {
    if (!Array.isArray(questions) || !questions[0] || typeof questions[0] !== 'object') return { questions, fixed: [] };
    const out = JSON.parse(JSON.stringify(questions));
    const q = out[0];
    const fixed = [];
    const m = GATE19.exec(String(q.question || ''));
    if (!m || !STAGE_WORDS.includes(m[1])) return { questions: out, fixed };
    const from = m[1];
    const want = gateHeader(from, m[2]);
    if (String(q.header || '').trim() !== want) {
        q.header = want;
        fixed.push('questions[0].header');
    }
    const one = Array.isArray(q.options) && q.options[0] && typeof q.options[0] === 'object' ? q.options[0] : null;
    if (one && typeof one.label === 'string') {
        // The stages option one may go back to, as formatProblems reads them.
        const stages = Array.isArray(route) ? route.map(stageWord) : [];
        const earlier = stages.slice(0, Math.max(stages.indexOf(from), 0));
        const heads = (next ? ['Go to ' + stageWord(next)] : []).concat(earlier.map((s) => 'Back to ' + s));
        if (!heads.some((h) => one.label.startsWith(h))) {
            const hit = heads.find((h) => one.label.slice(0, h.length).toLowerCase() === h.toLowerCase());
            if (hit) {
                one.label = hit + one.label.slice(hit.length);
                fixed.push('questions[0].options[0].label');
            }
        }
    }
    return { questions: out, fixed };
}

function formatProblem(gate, next, route) {
    return formatProblems(gate, next, route)[0] || null;
}

function ruleProblems(gate, rules) {
    const out = [];
    if (rules.pause && !gate.questions.some((q) => q.options.some((o) => PAUSE.test(o.label)))) {
        out.push({ at: 'questions', detail: 'no option says pause (暫停, pause, 停下 or 先停), so the user cannot stop at this gate' });
    }
    const first = gate.questions[0].options.length;
    if (first < MIN_FIRST_OPTIONS) {
        out.push({ at: 'questions[0].options', detail: 'the first question has ' + first + ' options, ' + MIN_FIRST_OPTIONS + ' at least: the approval, the open decision or none, and the pause' });
    }
    const floorAt = rules.floor ? CLASS_ORDER.indexOf(String(rules.floor).toLowerCase()) : -1;
    const lighter = floorAt > 0 ? CLASS_ORDER.slice(0, floorAt) : [];
    for (const [i, q] of gate.questions.entries()) {
        for (const [j, o] of q.options.entries()) {
            const hit = lighter.find((c) => new RegExp('(^|[^a-z])' + c + '([^a-z]|$)', 'i').test(o.label));
            if (hit) {
                out.push({
                    at: 'questions[' + i + '].options[' + j + '].label',
                    detail: 'option "' + o.label + '" names ' + hit + ', below this task\'s floor ' + rules.floor + ' — a lighter route is a new task the user starts',
                });
            }
        }
    }
    // design 2026-11-16 §2: twelve Delete: paths in one list run past the
    // 160-column sentence cap as surely as past MAX_DESCRIPTION, so under
    // rules.roomy the prose check reads option one without its file paths.
    // Only ASCII path tokens go — one holding a slash or ending in an
    // extension — so a CJK word, `v2.0` or full-width punctuation next to a
    // path stays in the sentence the cap measures.
    const strip = (text) => text.replace(/[A-Za-z0-9_.\-\\/]+/g, (t) => (/[\\/]/.test(t) || /\.[A-Za-z][A-Za-z0-9]*\.?$/.test(t) ? '' : t));
    const lifted = typeof rules.roomy === 'string' && rules.roomy && gate.questions[0] && Array.isArray(gate.questions[0].options)
        && gate.questions[0].options[0] && gate.questions[0].options[0].label === rules.roomy;
    const proseGate = !lifted ? gate : Object.assign({}, gate, { questions: gate.questions.map((q, i) => (i ? q : Object.assign({}, q, {
        options: q.options.map((o, j) => (j ? o : Object.assign({}, o, { description: strip(String(o.description || '')) }))),
    }))) });
    const prose = require('./plain.js').proseProblem(proseGate, rules.ids || []);
    if (prose) out.push(prose);
    if (rules.plain) {
        const plain = require('./plain.js').plainProblem(gate.plain, rules.ids || []);
        if (plain) out.push(plain);
    }
    return out;
}

function ruleProblem(gate, rules) {
    return ruleProblems(gate, rules)[0] || null;
}

// A patrol is the task `/fankeel`'s INIT rule starts on this route; at survey
// its report owes one line to every open TODO entry. 2026-10-17: a patrol
// survey wrote `entries: 29 listed, 29 in TODO` over seven Ready lines and a
// paragraph saying the other 22 were seen by title, and its gate went out.
const PATROL_ROUTE = 'survey,plan,build,verify,land';
const DISPOSITIONS = ['do now', 'needs the user', 'waiting on', 'keep'];

function isPatrol(entry) {
    return !!entry && entry.stage === 'survey' && Array.isArray(entry.route) && entry.route.join(',') === PATROL_ROUTE;
}

// 2026-11-25 todo-patrol (pane-35): a patrol on a route that also carried
// design — survey,design,plan,build,verify,land — wrote a do-now line that
// nothing linted. The do-now line is read on any route that starts at
// survey and carries plan and build; the line per open entry stays the
// exact patrol route's (isPatrol).
function isPatrolRoute(route) {
    return Array.isArray(route) && route[0] === 'survey' && route.includes('plan') && route.includes('build');
}

// The open entries a patrol's survey report must name, or null when this is
// not one, or the TODO cannot be read — a check that cannot read its list
// checks nothing rather than refusing everything. A hand-written TODO.md has
// no ids: its bullets under the four headings are named by the title
// `migrate` would give them, the ellipsis a long one is cut to dropped.
// Off the exact patrol route (isPatrolRoute, not isPatrol) the list carries
// `doNowOnly`, not enumerable: only its do-now line is owed (owedProblem).
function patrolEntries(root, entry) {
    const full = isPatrol(entry);
    if (!full && !(entry && entry.stage === 'survey' && isPatrolRoute(entry.route))) return null;
    try {
        const todo = require('./todo.js');
        const loaded = todo.load(root);
        if (!loaded) return null;
        let list;
        if (loaded.mode === 'file') {
            list = loaded.entries.filter((e) => todo.SECTIONS.includes(e.section))
                .map((e) => ({ id: null, title: todo.fromLine(e.text).title.replace(/…$/, '') })).filter((e) => e.title);
        } else {
            if (!Array.isArray(loaded.all)) return null;
            list = loaded.all.filter((e) => e && e.id && e.state !== 'done').map((e) => ({ id: e.id, title: e.title || '' }));
        }
        return full ? list : Object.defineProperty(list, 'doNowOnly', { value: true });
    } catch (e) {
        return null;
    }
}

// A report line with the markdown a hand-written title was cut without — link
// syntax, backticks, runs of spaces — so a bullet copied as written still
// names it.
function plain(line) {
    return line.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/`/g, '').replace(/\s+/g, ' ');
}

// Every entry needs one line naming it, by id or by title, with a
// disposition beside it. An id is matched whole: `docs-1` is not in `docs-12`.
// A line counts for one entry only — a line naming two, a title inside a
// longer one, or two ids sharing a title would otherwise clear both — so
// entries are matched to lines (Kuhn's augmenting paths), and the ones left
// without a line are missing.
function patrolProblem(report, entries) {
    const lines = String(report).split(/\r?\n/);
    // The disposition is looked for in what is left once the name is taken
    // out, so a title like "Keep docs in sync" does not supply its own.
    const says = (rest) => DISPOSITIONS.some((d) => rest.toLowerCase().includes(d));
    const named = (line, e) => {
        const id = e.id && new RegExp('(^|[^A-Za-z0-9_-])' + e.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-Za-z0-9_-]|$)', 'g');
        const without = (l) => (e.title ? l.split(e.title).join(' ') : l).replace(id || /$^/, ' ');
        return [line, plain(line)].some((l) => ((id && l.search(id) >= 0) || (e.title && l.includes(e.title))) && says(without(l)));
    };
    const options = entries.map((e) => lines.map((line, i) => (named(line, e) ? i : -1)).filter((i) => i >= 0));
    const owner = new Array(lines.length).fill(-1);
    const take = (n, tried) => options[n].some((i) => {
        if (tried.has(i)) return false;
        tried.add(i);
        if (owner[i] < 0 || take(owner[i], tried)) { owner[i] = n; return true; }
        return false;
    });
    const left = [];
    entries.forEach((e, n) => { if (!take(n, new Set())) left.push(n); });
    if (!left.length) return null;
    const name = (n) => entries[n].id || entries[n].title;
    // Named, with a disposition, but only on lines another entry already
    // holds: one line listing several entries (739fa960, 2026-10-21).
    const shared = left.filter((n) => options[n].length > 0);
    return {
        at: 'report',
        detail: left.length + ' of ' + entries.length + ' open TODO entries have no line naming them with a disposition ('
            + DISPOSITIONS.join(', ') + '): ' + left.map(name).join(', ')
            + (shared.length ? ' — ' + shared.map(name).join(', ') + ' only share a line with another entry: one line counts for one entry, so split it, one line per entry (一行只算一條，請拆開)' : '')
            + ' — a patrol checks Blocked and Watch too, one line each',
    };
}

// The group lines a patrol's report carries (`patrolOf`, lib/gatereport.js,
// reads the same ones): `- do now：<id> <title>；<id> <title>` and its two
// siblings. Each item opens with its entry's id (pane-35, 2026-11-25): the
// Pane's TODO tab and the station gate page open an item by it.
const DO_NOW_GROUP = /^\s*-\s*do now\s*[：:]\s*(.*)$/i;
const OTHER_GROUP = /^\s*-\s*(?:needs the user|waiting on)\s*[：:]/i;

// gate-28: the survey gate has to show which entries were caught as do now
// without anyone opening the report. An entry is do now when the words after
// its line's last colon start with `do now` — how `patrolOf` counts it, so the
// station's count and this list agree. Each such entry needs an item on a
// `- do now：` line above the first `## ` heading and the first entry bullet:
// an item opening with its id (pane-35: a title alone, reworded for the line,
// opens nothing on the Pane), or its title when it has no id (TODO.md). Null
// when nothing is do now, or the line is complete.
function doNowProblem(report, entries) {
    const lines = String(report).split(/\r?\n/);
    const isGroup = (l) => DO_NOW_GROUP.test(l) || OTHER_GROUP.test(l);
    const isBullet = (l) => /^\s*-\s/.test(l) && !isGroup(l);
    const tail = (l) => {
        const at = Math.max(l.lastIndexOf('：'), l.lastIndexOf(':'));
        return at >= 0 ? l.slice(at + 1).trim().toLowerCase() : '';
    };
    const idIn = (id) => new RegExp('(^|[^A-Za-z0-9_-])' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-Za-z0-9_-]|$)');
    const owed = entries.filter((e) => lines.some((l) => isBullet(l) && tail(l).startsWith('do now')
        && (e.id ? idIn(e.id).test(l) : !!e.title && plain(l).includes(e.title))));
    if (!owed.length) return null;
    const name = (e) => e.id || e.title;
    const at = lines.findIndex((l) => DO_NOW_GROUP.test(l));
    const top = lines.findIndex((l) => isBullet(l) || /^##\s/.test(l));
    const shape = ' — write one "- do now：<id> <title>；<id> <title>" line above the first "## " heading and the first entry line, one item per do-now entry, each opening with its entry id (do now 每項以條目 id 開頭，列在報告上方，Pane 與 station 才點得開)';
    if (at < 0 || (top >= 0 && at > top)) {
        return { at: 'report', detail: owed.length + ' do-now entries (' + owed.map(name).join(', ') + ') have no item on a do-now line above the entries' + shape };
    }
    const raw = DO_NOW_GROUP.exec(lines[at])[1];
    const group = plain(raw);
    // An entry with an id is named only by an item that opens with it; a
    // hand-written TODO.md has no ids, so there the title names it.
    const leads = new Set(raw.split(/[；;]/).map((item) => (/^([a-z][a-z0-9-]*-\d+)(?:\s|$)/.exec(item.split('`').join('').trim()) || [])[1]).filter(Boolean));
    const missing = owed.filter((e) => (e.id ? !leads.has(e.id) : !group.includes(plain(e.title))));
    if (!missing.length) return null;
    const titled = missing.filter((e) => e.id && e.title && group.includes(plain(e.title)));
    const byTitle = titled.length ? ' — ' + titled.map(name).join(', ') + (titled.length > 1 ? ' are' : ' is') + ' named by title only: open each item with its entry id' : '';
    return { at: 'report', detail: 'the do-now line leaves out ' + missing.map(name).join(', ') + byTitle + shape };
}

// What a patrol's report owes: on the exact patrol route a line per open
// entry, then the do-now line; a list marked doNowOnly owes the do-now line
// alone (patrolEntries).
function owedProblem(body, entries) {
    return (entries.doNowOnly ? null : patrolProblem(body, entries)) || doNowProblem(body, entries);
}

// A patrol survey run in session has no stage agent to write its report, so
// it writes one itself at the handoff path before its gate: the problem with
// that file, or null. Whatever sits below a gate block, if one was written,
// is not the report. Off the exact route a missing report is not this
// check's: hooks/gate.js names it with the other gate problems.
function reportProblem(file, entries) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) {
        return entries && entries.doNowOnly ? null : { at: 'file', detail: 'no report at ' + file };
    }
    const at = text.search(/`{3}json gate/);
    const body = at < 0 ? text : text.slice(0, at);
    return owedProblem(body, entries);
}

// The first field of a gate AskUserQuestion would reject, as a path into it
// with the measured reason beside it, or null. `next` undefined skips option
// one; a string is the stage option one must name; null is the route's end,
// where option one stands the task down. The reason is what the deny quotes:
// "missing or wrong" sent a stage agent back twice on 2026-09-23 for a header
// that was sixteen columns wide. `route`, when given, is the task's own route,
// and option one may name any stage on it.
function shapeProblem(gate) {
    if (gate.questions.length > MAX_QUESTIONS) {
        return { at: 'questions', detail: gate.questions.length + ' questions, ' + MAX_QUESTIONS + ' is the cap' };
    }
    for (const [i, q] of gate.questions.entries()) {
        const at = 'questions[' + i + '].';
        if (!q || typeof q.header !== 'string' || !q.header.trim()) return { at: at + 'header', detail: 'header is missing or empty' };
        const w = width(q.header);
        if (w > MAX_HEADER_WIDTH) {
            return { at: at + 'header', detail: 'header "' + q.header + '" is ' + w + ' columns, ' + MAX_HEADER_WIDTH + ' is the cap (a CJK character counts two)' };
        }
        if (typeof q.question !== 'string' || !q.question.trim()) return { at: at + 'question', detail: 'question is missing or empty' };
        if (/[\r\n]/.test(q.question)) return { at: at + 'question', detail: 'question has a line break: the stem is one line, and background goes in the option descriptions' };
        if ('short' in q) {
            const n = typeof q.short === 'string' ? Array.from(q.short.trim()).length : 0;
            if (n < 1 || n > MAX_SHORT) {
                return { at: at + 'short', detail: 'short is ' + n + ' characters: write 1 to ' + MAX_SHORT + ' (a CJK character counts one), or leave it out and the gate board takes the clause after the last ，' };
            }
        }
        if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) {
            return { at: at + 'options', detail: 'options must be 2 to 4, found ' + (Array.isArray(q.options) ? q.options.length : 'none') };
        }
        for (const [j, o] of q.options.entries()) {
            if (!o || typeof o.label !== 'string' || !o.label.trim() || typeof o.description !== 'string') {
                return { at: at + 'options[' + j + ']', detail: 'option ' + (j + 1) + ' needs a label and a description' };
            }
            // `preview` is what the host shows beside a single-select option
            // while it is being considered; a multiSelect question shows none,
            // so a gate carrying one there is a gate written for a different
            // question. 2026-09-24 design §2.
            if ('preview' in o) {
                if (q.multiSelect === true) return { at: at + 'options[' + j + '].preview', detail: 'preview is not supported on a multiSelect question' };
                if (typeof o.preview !== 'string' || !o.preview.trim()) return { at: at + 'options[' + j + '].preview', detail: 'preview must be a non-empty string' };
            }
        }
        if ('multiSelect' in q && typeof q.multiSelect !== 'boolean') return { at: at + 'multiSelect', detail: 'multiSelect must be true or false' };
    }
    // A gate the user cannot pause on: `task.js next --from-gate` takes the
    // pause line from `next`, and none is nothing to take.
    if (typeof gate.next !== 'string' || !gate.next.trim()) return { at: 'next', detail: 'no pause option' };
    return null;
}

function gateProblems(gate, next, route, rules) {
    const shape = shapeProblem(gate);
    if (shape) return [shape];
    const found = [];
    const add = (p) => { if (p && !found.some((f) => f.at === p.at)) found.push(p); };
    if (next !== undefined) {
        const label = gate.questions[0].options[0].label;
        const want = next ? [String(next).toLowerCase()] : ['down', '收工'];
        // A route-back: option one may name any stage on this task's own route,
        // verify sending the work back to build, but never a stage the route
        // does not have. 2026-09-23's "退回 build" was refused without this.
        const back = Array.isArray(route) ? route.map((s) => String(s).toLowerCase()) : [];
        const ok = [...want, ...back.filter((s) => !want.includes(s))];
        if (!ok.some((w) => label.toLowerCase().includes(w))) {
            add({ at: 'questions[0].options[0].label', detail: 'option one "' + label + '" names none of: ' + ok.join(', ') });
        }
        for (const p of formatProblems(gate, next, route, rules)) add(p);
    }
    if (rules) for (const p of ruleProblems(gate, rules)) add(p);
    return found;
}

function gateProblem(gate, next, route, rules) {
    return gateProblems(gate, next, route, rules)[0] || null;
}

function readGate(file, next, route, rules) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
    let last = null;
    let lastAt = 0;
    for (const m of text.matchAll(BLOCK)) { last = m[1]; lastAt = m.index; }
    if (last === null) return null;
    let gate;
    try { gate = JSON.parse(last); } catch (e) { return null; }
    if (!gate || !Array.isArray(gate.questions) || !gate.questions.length) return null;
    // `next` rides along so a pause (`task.js next --from-gate`) still works on
    // a gate the user cannot be shown.
    const problems = gateProblems(gate, next, route, rules);
    if (!problems.length && rules && Array.isArray(rules.patrol) && rules.patrol.length) {
        const body = text.slice(0, lastAt);
        const owed = owedProblem(body, rules.patrol);
        if (owed) problems.push(owed);
    }
    if (problems.length) {
        const bad = { invalid: problems[0].at, detail: problems[0].detail, next: gate.next };
        // Not enumerable: callers that compare the refusal by value (tests/handoff.test.js) see the shape they always did.
        return Object.defineProperty(bad, 'problems', { value: problems });
    }
    // A question filed with no `multiSelect` is asked single-select, and the
    // host sends `multiSelect: false` with it — so the filed side reads as
    // that. The asked side is never filled: gateMatches still tells a value
    // dropped in transit from one that was sent (tests/handoff.test.js).
    gate.questions = gate.questions.map((q) => (q && typeof q === 'object' && !('multiSelect' in q)
        ? Object.assign({}, q, { multiSelect: false }) : q));
    return gate;
}

// Deep-equal by value, not by serialized key order. `asked` came off the
// tool call the host actually saw — a model reconstructing an
// AskUserQuestion call from the handoff file, which reproduces every value
// but is not a byte-for-byte copy — and `filed` off a fresh `readGate`, so
// keys inside one question or option can land in a different order on each
// side and still be the same gate. Node's own `isDeepStrictEqual` already
// gives what a hand-rolled walk here used to: order-insensitive object keys,
// order-sensitive arrays, and a key present with value `undefined` treated
// as different from the key being absent — that last distinction is what
// keeps a dropped `multiSelect` from matching a present `multiSelect: false`.
// An option's `preview` is compared the same way, with nothing added for it:
// a copy that drops or rewords one does not match.
// `short` is the gate board's and the host may drop it from the call, so it
// is left out on both sides (design 2026-11-27 gate-diagram-fix §4).
const withoutShort = (qs) => qs.map((q) => {
    if (!q || typeof q !== 'object' || !Object.hasOwn(q, 'short')) return q;
    const rest = Object.assign({}, q);
    delete rest.short;
    return rest;
});
function gateMatches(asked, filed) {
    if (!Array.isArray(asked) || !Array.isArray(filed)) return false;
    return isDeepStrictEqual(withoutShort(asked), withoutShort(filed));
}

// Position match, for the answer file only. A controller may reword the
// brain's gate questions and still put the same choices in front of the user,
// so this compares nothing but the shape: same number of questions (at least
// one), and at each index the same number of options. Labels, text and header
// are not compared; hooks/gate.js keeps the strict gateMatches for substitution.
function answersGate(asked, filed) {
    if (!Array.isArray(asked) || !Array.isArray(filed)) return false;
    if (asked.length < 1 || asked.length !== filed.length) return false;
    return asked.every((q, i) => {
        const a = q && q.options, f = filed[i] && filed[i].options;
        return Array.isArray(a) && Array.isArray(f) && a.length === f.length;
    });
}

// Why hooks/gate.js left a question as the controller wrote it, or null when
// nothing about the session makes that worth saying. Four cases, the first
// found on 2026-09-23: a fankeel-brain running for a stage `stage.agents` does
// not name, so nothing is validated and the user reads whatever the
// controller sent; a controlled stage whose question does not copy the
// handoff's gate word for word (2026-09-24); a controlled stage with no
// handoff file yet; and one whose file holds no gate `readGate` can read. A
// host still running a hook process registered before this file changed is a
// fourth cause no file here can confirm or rule out.
function skipReason(o) {
    const stage = String((o && o.stage) || '');
    if (!o || !o.controlled) {
        const mark = o && o.inflight;
        if (mark && typeof mark === 'object' && mark.stage === stage) {
            return 'a fankeel-brain was dispatched for `' + stage + '`, but stage.agents (' + (o.agents || 'unset')
                + ') does not name `' + stage + '`, so its gate is not substituted and this question goes out as the controller wrote it';
        }
        return null;
    }
    if (o.matches === false) {
        return 'stage.agents names `' + stage + '`, but this does not copy the handoff\'s gate word for word, so it goes out as the controller wrote it';
    }
    if (!o.handoff) return 'stage.agents names `' + stage + '`, but this task has no handoff path (no readable `started`)';
    if (!fs.existsSync(o.handoff)) return 'stage.agents names `' + stage + '`, but ' + o.handoff + ' does not exist yet';
    return 'stage.agents names `' + stage + '`, but ' + o.handoff + ' holds no readable `json gate` block (none, unparseable, or no questions)';
}

// The `reads:` block a report ends with: one `<path> — <why>` per line, from the last
// line that is exactly `reads:` to the next blank line or fence. The last, for the reason
// `readGate` reads the last block: a rewritten report can carry an older one above it.
function readsOf(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return []; }
    const marks = [...text.matchAll(/^reads:[ \t]*$/gm)];
    if (!marks.length) return [];
    const out = [];
    for (const raw of text.slice(marks[marks.length - 1].index).split(/\r?\n/).slice(1)) {
        const l = raw.trim();
        if (!l || l.startsWith('```')) break;
        out.push(l.replace(/^[-*]\s+/, ''));
    }
    return out;
}

// The script a build group report hands its controller: the last line that
// reads `workflow: <path>`, taken last for the reason `readsOf` takes the last
// `reads:` block. A brain that cannot run Workflow writes it once the script
// is written, and leaves it out when it rewrites the report after the run, so
// the controller never opens one run twice.
// await-27: a line inside a ``` or ~~~ fence is evidence a report quotes —
// a fanout.js run pasted into verify.md — not the report's own hand-over.
function workflowOf(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
    let fence = null;
    let found = null;
    for (const line of text.split(/\r?\n/)) {
        const f = /^ {0,3}(`{3,}|~{3,})/.exec(line);
        if (f) {
            if (!fence) fence = f[1];
            else if (f[1][0] === fence[0] && f[1].length >= fence.length && !line.trim().slice(f[1].length).trim()) fence = null;
            continue;
        }
        if (fence) continue;
        const m = /^workflow:[ \t]+(.+?)[ \t]*$/.exec(line);
        if (m) found = m[1];
    }
    return found;
}

// cache-3 (task-20261118T155556 design): the items file a stage agent hands
// its controller instead of waiting on its own subagents — the last
// `fanout: <path>` line outside a ``` or ~~~ fence, read exactly as
// workflowOf reads `workflow:` (await-27: a fenced line is quoted evidence).
function fanoutOf(file) {
    return lastMarked(file, /^fanout:[ \t]+(.+?)[ \t]*$/);
}

function lastMarked(file, re) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
    let fence = null;
    let found = null;
    for (const line of text.split(/\r?\n/)) {
        const f = /^ {0,3}(`{3,}|~{3,})/.exec(line);
        if (f) {
            if (!fence) fence = f[1];
            else if (f[1][0] === fence[0] && f[1].length >= fence.length && !line.trim().slice(f[1].length).trim()) fence = null;
            continue;
        }
        if (fence) continue;
        const m = re.exec(line);
        if (m) found = m[1];
    }
    return found;
}

// The newest report an earlier stage left for the stage being entered: walk `moves` back
// from the entry before the current one and take the first stage whose report is on disk.
// Each entry is judged as of its own lap, so `moves` is cut at that entry. Null when
// nothing exists — a route whose earlier stages ran in the session itself.
function previousHandoff(root, data) {
    const moves = (data && Array.isArray(data.moves) ? data.moves : []).filter((m) => Array.isArray(m) && typeof m[0] === 'string');
    for (let i = moves.length - 2; i >= 0; i--) {
        const file = handoffPath(root, { started: data.started, lapped: data.lapped, moves: moves.slice(0, i + 1) }, moves[i][0]);
        if (file && fs.existsSync(file)) return file;
    }
    return null;
}

// R23: `<stage>-answer.md` keeps every answer a stage's gate got. Each write
// is a set of sections, one per question answered — its time, header,
// question, options, the label picked and who picked it — then the text the
// caller passed, verbatim, in a `~~~json answer` block. The latest block's
// text is what the whole file used to be, so `readAnswer` returns what
// `readObject` did. A file with no such block is the old single write.
const ANSWER_FILE = /-answer\.md$/;
const RAW_OPEN = '~~~json answer';
const RAW_CLOSE = '~~~';
const BY = new Set(['handover', 'away', 'preanswer']);
const oneLine = (s) => String(s == null ? '' : s).replace(/\s*\r?\n\s*/g, ' ').trim();

// The JSON object a write holds: the whole text, else the part before its
// first blank line — hooks/resume.js puts a board note after the JSON.
function objectOf(raw) {
    const text = String(raw == null ? '' : raw).replace(/^﻿/, '');
    for (const chunk of [text, text.split(/\r?\n\r?\n/)[0]]) {
        try {
            const v = JSON.parse(chunk);
            if (v && typeof v === 'object' && !Array.isArray(v)) return v;
        } catch (e) { /* the next reading */ }
    }
    return null;
}

// Who answered each question, from the `-answer.by.json` hooks/gate.js
// markAnswered writes before hooks/resume.js files the answer; a question with
// no entry there is the user's.
function byOf(file) {
    const got = readObject(String(file).replace(ANSWER_FILE, '-answer.by.json'));
    const out = {};
    for (const a of got && Array.isArray(got.answers) ? got.answers : []) {
        if (a && typeof a.question === 'string' && BY.has(a.answeredBy)) out[a.question] = a.answeredBy;
    }
    return out;
}

// One section per answered question of a write's text, at `at` (ISO).
function sectionsOf(raw, by, at) {
    const { stripPlain } = require('./plain.js');
    const got = objectOf(raw);
    const answers = got && got.answers;
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return [];
    const qs = Array.isArray(got.questions) ? got.questions : [];
    return Object.entries(answers).map(([key, value]) => {
        const q = qs.find((x) => x && x.question === key) || null;
        const question = oneLine(stripPlain(key));
        return {
            at,
            header: oneLine(q && typeof q.header === 'string' && q.header ? q.header : question.slice(0, 40)),
            question,
            options: (q && Array.isArray(q.options) ? q.options : []).map((o) => oneLine(o && o.label)).filter(Boolean),
            picked: oneLine(Array.isArray(value) ? value.join(', ') : value),
            by: by[question] || 'user',
        };
    });
}

function blockText(block) {
    const lines = [];
    for (const s of block.sections) {
        lines.push('## ' + s.at + ' ' + s.header, 'question: ' + s.question, 'options: ' + s.options.join('｜'), 'picked: ' + s.picked, 'by: ' + s.by, '');
    }
    lines.push(RAW_OPEN, String(block.raw).replace(/\r?\n$/, ''), RAW_CLOSE, '');
    return lines.join('\n');
}

// The writes in an answer file, oldest first, each `{ sections, raw }`. An old
// single-write file is one block, its sections at the file's mtime. Nothing
// to read is no blocks.
function answerBlocks(file) {
    const { readText } = require('./json.js');
    const text = file ? readText(file) : null;
    if (text === null) return [];
    const lines = text.split(/\r?\n/);
    if (!lines.includes(RAW_OPEN)) {
        const at = mtimeOf(file);
        return [{ sections: sectionsOf(text, byOf(file), at === null ? '' : new Date(at).toISOString()), raw: text }];
    }
    const out = [];
    let sections = [];
    let cur = null;
    let raw = null;
    for (const line of lines) {
        if (raw !== null) {
            if (line === RAW_CLOSE) {
                out.push({ sections, raw: raw.join('\n') });
                sections = [];
                raw = null;
            } else raw.push(line);
            continue;
        }
        if (line === RAW_OPEN) {
            cur = null;
            raw = [];
            continue;
        }
        const h = /^## (\S+) ?(.*)$/.exec(line);
        if (h) {
            cur = { at: h[1], header: h[2], question: '', options: [], picked: '', by: 'user' };
            sections.push(cur);
            continue;
        }
        const f = cur ? /^(question|options|picked|by): ?(.*)$/.exec(line) : null;
        if (!f) continue;
        if (f[1] === 'options') cur.options = f[2] ? f[2].split('｜') : [];
        else cur[f[1]] = f[2];
    }
    return out;
}

// What the latest write held, parsed: the object every reader of the file
// used to get from `readObject(file)`. Null as readObject was.
function readAnswer(file) {
    const blocks = answerBlocks(file);
    return blocks.length ? objectOf(blocks[blocks.length - 1].raw) : null;
}

// Every answered question in the file, oldest first.
function answerEntries(file) {
    return answerBlocks(file).flatMap((b) => b.sections);
}

// Every gate this task's route has answered: each stage, each lap, each
// section, newest first, as `{ at, stage, header, question, picked, by,
// report }`. `report` is that lap's handoff relative to `root`, null when it
// is not on disk. The station's detail carries it as `history` (station-ui
// GatePage 過去的關卡).
function gateHistory(root, data) {
    const route = data && Array.isArray(data.route) ? data.route.filter((s) => typeof s === 'string') : [];
    const out = [];
    for (const stage of [...new Set(route)]) {
        for (let lap = 1; lap <= lapOf(data, stage); lap++) {
            const file = answerPath(root, data, stage, lap);
            if (!file) continue;
            const report = handoffPath(root, data, stage, lap);
            const rel = report && fs.existsSync(report) ? path.relative(root, report).replace(/\\/g, '/') : null;
            for (const s of answerEntries(file)) out.push({ at: s.at, stage, header: s.header, question: s.question, picked: s.picked, by: s.by, report: rel });
        }
    }
    return out.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

// An answer file gains this write's block; every other file is overwritten as
// before. The station files a web answer as `{ answers }` and hooks/resume.js
// then files the tool's `{ questions, answers }` for the same answer: that
// second write replaces the first rather than adding a section.
function writeAnswer(file, text) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!ANSWER_FILE.test(String(file))) {
        fs.writeFileSync(file, String(text));
        return;
    }
    const raw = String(text);
    const blocks = answerBlocks(file);
    const fresh = objectOf(raw);
    const last = blocks.length ? objectOf(blocks[blocks.length - 1].raw) : null;
    if (last && fresh && last.answers && !Array.isArray(last.questions) && Array.isArray(fresh.questions) && isDeepStrictEqual(last.answers, fresh.answers)) blocks.pop();
    blocks.push({ sections: sectionsOf(raw, byOf(file), new Date().toISOString()), raw });
    fs.writeFileSync(file, blocks.map(blockText).join('\n'));
}

// A file's mtime in milliseconds, or null when there is no such file.
function mtimeOf(file) {
    try { return fs.statSync(file).mtimeMs; } catch (e) { return null; }
}

// One or more candidate commit files, flattened and with the empty ones dropped —
// `commit` is a bare path everywhere this file predates 2026-09-23, an array
// where a caller also has a ledger-convention candidate to watch for, and a
// function returning either where the candidates can change during a wait
// (scripts/await.js: the brain's prompt names its plan once it is on disk).
function commitFiles(commit) {
    const got = typeof commit === 'function' ? commit() : commit;
    return (Array.isArray(got) ? got : [got]).filter(Boolean);
}

// The newest of a set of candidate commit files with mtime strictly after `since`,
// or null when none qualifies. This is what actually landed, so a caller that only
// knows the state is `commit` can still name the one file to run `commit.js` on.
function newestCommit(commit, since) {
    let best = null;
    for (const file of commitFiles(commit)) {
        const at = mtimeOf(file);
        if (at !== null && at > (since || 0) && (!best || at > best.at)) best = { file, at };
    }
    return best ? best.file : null;
}

// The newest of `started` and every file's mtime: when the stage agent, or an
// agent it dispatched, last wrote a line. Its own transcript alone stands still
// while it waits on a child — 52 seconds without a tool call on 2026-09-23 —
// so the caller passes the whole subagents directory, not one file.
function lastActivity(files, started) {
    return Math.max(started || 0, ...files.map(mtimeOf).filter((t) => t !== null));
}

// A foreground tool call can run up to the Bash tool's ten-minute ceiling with
// nothing written to any transcript, and the agent is alive the whole time.
// While any activity file ends in an unanswered tool_use, `lost` waits this
// long instead of `idleMs`: ten minutes and one more. await-4.
const BUSY_MS = 11 * 60 * 1000;
// await-19: a shell the agent started with run_in_background keeps running
// after the agent ends its turn to wait for it, and a suite takes longer than
// BUSY_MS. While such a shell has no <task-notification>, `lost` waits this
// long; its notification wakes the agent, which writes the transcript again.
const SHELL_BUSY_MS = 45 * 60 * 1000;

// A stage agent that ended its turn on background shells of its own, all of
// them ended since, with no file moving for this long: the wake the harness
// owed it did not come (2026-11-04, three build closes left for two 30-minute
// timeouts each). `parked` says so long before the timeout does.
const PARK_MS = 5 * 60 * 1000;
const parkMsOf = (o) => (Number.isFinite(o.parkMs) ? o.parkMs : PARK_MS);
const HANDBACK_POLL_MS = 2000;
const PENDING_TAIL = 256 * 1024;

// The parsed lines at the end of a transcript, at most PENDING_TAIL bytes of
// it: its first line may be cut, and a line that does not parse is skipped.
// `[]` for a file that is not there; null for one that is there and could not
// be read (briefly locked, or unreadable).
function tailEntries(file) {
    let text;
    try {
        const fd = fs.openSync(file, 'r');
        try {
            const size = fs.fstatSync(fd).size;
            const len = Math.min(size, PENDING_TAIL);
            const buf = Buffer.alloc(len);
            fs.readSync(fd, buf, 0, len, size - len);
            text = buf.toString('utf8');
        } finally {
            fs.closeSync(fd);
        }
    } catch (e) {
        return e && e.code === 'ENOENT' ? [] : null;
    }
    const entries = [];
    for (const l of text.split('\n')) {
        if (!l.trim()) continue;
        try { entries.push(JSON.parse(l)); } catch (e) { /* cut or half-written */ }
    }
    return entries;
}

// Whether a transcript's last assistant message holds a tool_use that no line
// after it answers with a tool_result: the agent is waiting on a tool, not
// stopped. Claude Code writes one line per content block, so one message can
// span several lines sharing `message.id`, and every tool_use among them
// counts. A file that is there and cannot be read must not read as idle, or a
// live agent is reported lost: a call is assumed out, and busyMs still ends
// the hold.
function pendingTool(file) {
    const entries = tailEntries(file);
    if (entries === null) return true;
    const blocks = (e) => (e && e.message && Array.isArray(e.message.content) ? e.message.content : []);
    let last = null;
    for (let i = entries.length - 1; i >= 0 && !last; i--) {
        if (entries[i] && entries[i].type === 'assistant') last = entries[i];
    }
    if (!last) return false;
    const mid = last.message && last.message.id;
    const uses = entries
        .filter((e) => e && e.type === 'assistant' && (e === last || (mid && e.message && e.message.id === mid)))
        .flatMap(blocks)
        .filter((b) => b && b.type === 'tool_use' && b.id)
        .map((b) => b.id);
    if (!uses.length) return false;
    const answered = new Set(entries.filter((e) => e && e.type === 'user').flatMap(blocks)
        .filter((b) => b && b.type === 'tool_result').map((b) => b.tool_use_id));
    return uses.some((id) => !answered.has(id));
}

// await-6: whether the last turn in a transcript is the user's — a tool result
// the agent has not answered yet, or the SendMessage that woke it — so it owes
// a reply and is composing one. A long reply writes no line until it is whole:
// on 2026-10-02 a plan brain woken by SendMessage was read `lost` three times
// while ListAgents still showed it running. A file that cannot be read owes
// nothing here; pendingTool already holds it.
function owesReply(file) {
    const entries = tailEntries(file) || [];
    for (let i = entries.length - 1; i >= 0; i--) {
        const type = entries[i] && entries[i].type;
        if (type === 'assistant') return false;
        if (type === 'user') return true;
    }
    return false;
}

// The tool_use ids a transcript's `<task-notification>` blocks name: a
// background child or shell whose result already came back, in a user text
// block or an attachment prompt. launched() and backgroundedShell() both
// subtract these.
function notifiedIds(entries) {
    const blocks = (e) => (e.message && Array.isArray(e.message.content) ? e.message.content : []);
    const done = new Set();
    for (const e of entries) {
        if (!e) continue;
        const texts = e.attachment && typeof e.attachment.prompt === 'string' ? [e.attachment.prompt] : [];
        if (e.type === 'user') for (const b of blocks(e)) if (b && b.type === 'text' && typeof b.text === 'string') texts.push(b.text);
        for (const t of texts) if (t.includes('<task-notification>')) for (const m of t.matchAll(/<tool-use-id>([^<]+)<\/tool-use-id>/g)) done.add(m[1].trim());
    }
    return done;
}

// await-17: Claude Code 2.1.311 answers a foreground shell command that
// reached its timeout with the output so far and a line saying it still runs
// in the background. The tool_use is answered, so pendingTool() is false, yet
// the shell is out: an agent waiting on it writes nothing, and `lost` would
// fire at idleMs. True while such a result has had no <task-notification>. The
// wording was not observed when this was written (docs/90-agent/reference/
// subagents.md, "How the controller waits"), so the match is loose; the
// worst a false match does is keep `lost` back until busyMs. A result whose
// tool_use is in the tail and is not a shell does not count (a file read can
// quote the phrase); one whose tool_use fell out of the tail does.
const BACKGROUNDED = /\b(?:running|continu\w*|moved|sent)\b[^.\n]{0,40}\bbackground\b/i;
function backgroundedShell(file) {
    const entries = tailEntries(file) || [];
    const blocks = (e) => (e && e.message && Array.isArray(e.message.content) ? e.message.content : []);
    const names = new Map(entries.filter((e) => e && e.type === 'assistant').flatMap(blocks)
        .filter((b) => b && b.type === 'tool_use' && b.id).map((b) => [b.id, b.name]));
    const done = notifiedIds(entries);
    return entries.filter((e) => e && e.type === 'user').flatMap(blocks).some((b) => {
        if (!b || b.type !== 'tool_result' || done.has(b.tool_use_id)) return false;
        const name = names.get(b.tool_use_id);
        if (name !== undefined && name !== 'Bash' && name !== 'PowerShell') return false;
        const text = Array.isArray(b.content) ? b.content.map((c) => (c && c.text) || '').join('\n') : String(b.content || '');
        return BACKGROUNDED.test(text);
    });
}

function backgroundRun(file) {
    const entries = tailEntries(file) || [];
    const blocks = (e) => (e && e.message && Array.isArray(e.message.content) ? e.message.content : []);
    const started = entries.filter((e) => e && e.type === 'assistant').flatMap(blocks)
        .filter((b) => b && b.type === 'tool_use' && b.id && (b.name === 'Bash' || b.name === 'PowerShell') && b.input && b.input.run_in_background === true)
        .map((b) => b.id);
    if (!started.length) return false;
    const done = notifiedIds(entries);
    return started.some((id) => !done.has(id));
}

// The hold `awaitState` and the re-check timer in `awaitHandoff` share, so the
// timer never asks for a wake-up in the past.
function busyFor(activity, busyMs) {
    const base = Number.isFinite(busyMs) ? busyMs : BUSY_MS;
    return (activity || []).some((f) => backgroundRun(f)) ? Math.max(base, SHELL_BUSY_MS) : base;
}

// await-16: the children a brain dispatched in the background, read off its
// own transcript, in order, once each. A result counts only as a background
// launch: its tool_use is an Agent call with run_in_background, or its text
// opens `Async agent launched` (the tool_use may have fallen out of the tail).
// A foreground result also ends in `agentId: <id>`, and so can code a tool read,
// and neither is a child still running; nor is one whose `<task-notification>` already came back. A brain that stopped after launching
// some says it is waiting on them; that is `stalled`, not `lost`, and the line
// for it names them.
function launched(file) {
    const entries = tailEntries(file) || [];
    const blocks = (e) => (e.message && Array.isArray(e.message.content) ? e.message.content : []);
    const background = new Set(entries.filter((e) => e && e.type === 'assistant').flatMap(blocks)
        .filter((b) => b && b.type === 'tool_use' && b.name === 'Agent' && b.input && b.input.run_in_background === true)
        .map((b) => b.id));
    const done = notifiedIds(entries);
    const ids = [];
    for (const b of entries.filter((e) => e && e.type === 'user').flatMap(blocks)) {
        if (!b || b.type !== 'tool_result' || done.has(b.tool_use_id)) continue;
        const text = Array.isArray(b.content) ? b.content.map((c) => (c && c.text) || '').join('\n') : String(b.content || '');
        if (!background.has(b.tool_use_id) && !/^\s*Async agent launched/.test(text)) continue;
        for (const m of text.matchAll(/\bagentId: ([0-9a-z]+)/g)) if (!ids.includes(m[1])) ids.push(m[1]);
    }
    return ids;
}

// TODO await 等 gate 過檢查才交接: the brain's own hand-back — a
// SubagentHandback whose tool_result says success, stamped after `since` (a
// SendMessage resumes the same transcript, so an earlier turn's does not count).
// SubagentStop is not the signal: whether it fires on a `waiting` turn end was
// never measured (docs/90-agent/reference/subagents.md).
function handedBack(file, since) {
    const entries = tailEntries(file) || [];
    const blocks = (e) => (e && e.message && Array.isArray(e.message.content) ? e.message.content : []);
    const ids = new Set(entries.filter((e) => e && e.type === 'assistant').flatMap(blocks)
        .filter((b) => b && b.type === 'tool_use' && b.name === 'SubagentHandback').map((b) => b.id));
    if (!ids.size) return false;
    return entries.some((e) => e && e.type === 'user' && Date.parse(e.timestamp) > (since || 0)
        && blocks(e).some((b) => b && b.type === 'tool_result' && ids.has(b.tool_use_id) && b.is_error !== true
            && /"success"\s*:\s*true/.test(Array.isArray(b.content) ? b.content.map((c) => (c && c.text) || '').join('\n') : String(b.content || ''))));
}

// await-28: an agent woken by a SendMessage after it had already handed back
// replies in its own transcript and stops: no newer hand-back, report or
// commit file, so `returned` never held and the wait ran out at 30 minutes.
// A brain given its gate answer has handed back too and is still working, so
// all three must hold: the hand-back came before the mark (the SendMessage
// re-sets it), a stop is recorded at or after the mark (`endedAt`,
// lib/agentends.js readEnds; SubagentStart clears the earlier one), and
// nothing is still out — a tool call, a reply owed, a background shell, a
// background child, or a dispatched agent not back (`children`,
// lib/children.js outstanding()).
function wokenAndStopped(own, markAt, endedAt, children) {
    if (!own || !Number.isFinite(markAt) || !Number.isFinite(endedAt) || endedAt < markAt) return false;
    if (!handedBack(own, 0) || handedBack(own, markAt)) return false;
    if (pendingTool(own) || owesReply(own) || backgroundRun(own) || backgroundedShell(own) || launched(own).length) return false;
    return !(Array.isArray(children) && children.length);
}

// What a controller waiting on its stage agent does next, read off the disk
// alone, or null while none of it holds. In order: `commit` — a commit file
// written after `since` (scripts/commit.js renames the file once it has
// committed it, so one on disk is a commit nobody has made yet) — `commit` may
// be a bare path or an array of candidate paths, so a stage agent that wrote to
// a different convention than the exact one it was told still wakes the
// controller; `handoff` — the report written after `since`, once the brain has also
// handed back (`o.handedBack`), or `o.workflow`, or a transcript quiet past
// `idleMs` / none to read; `lost` — neither,
// and nothing in `activity` has moved for `idleMs`, or `stalled` instead when
// `waiting` (the background children the agent launched, await-16) is not
// empty. An empty `activity` is an agent nobody can see, and never reads as
// either.
// `returned` — the agent handed back after the wait began (`o.returned`) with
// nothing newer written: checked after `handoff`, before `parked`.
// Past idleMs, a tool call still
// out, a reply still owed, or a shell result saying it still runs in the background (await-17), in any activity file holds it off until busyMs (BUSY_MS by default).
// `now` and `started` are passed in, so a test sets the clock rather than
// waiting two minutes for it.
// docs/plans/2026-09-23-controller-await-design.md §1.
function awaitState(o) {
    const since = o.since || 0;
    if (newestCommit(o.commit, since)) return 'commit';
    const handoff = mtimeOf(o.handoff);
    const activity = o.activity || [];
    if (handoff !== null && handoff > since) {
        // Written is not handed back: the brain may still run gate-check and
        // rewrite its gate. Quiet past idleMs, or no transcript to read, is the
        // old reading, so a brain that never hands back still reaches the user.
        if (o.handedBack !== false || o.workflow) return 'handoff';
        if (!activity.length || o.now - lastActivity(activity, o.started) >= o.idleMs) return 'handoff';
        return null;
    }
    // await-26: the agent handed back while this wait ran and wrote nothing
    // newer: no report and no commit file are coming, so the wait ends here
    // rather than at its timeout.
    if (o.returned === true) return 'returned';
    // `parked`: o.parked() (scripts/await.js) is when a stage agent that
    // stopped on background shells of its own last saw one move; once that and
    // every activity file are parkMs old, the wake it was owed never came.
    const parked = typeof o.parked === 'function' ? o.parked() : null;
    if (parked) {
        const last = Math.max(parked.last || 0, ...activity.map(mtimeOf).filter((t) => t !== null));
        if (o.now - last >= parkMsOf(o)) return 'parked';
    }
    if (!activity.length) return null;
    const idle = o.now - lastActivity(activity, o.started);
    if (idle < o.idleMs) return null;
    const busyMs = busyFor(activity, o.busyMs);
    if (idle < busyMs && activity.some((f) => pendingTool(f) || owesReply(f) || backgroundedShell(f) || backgroundRun(f))) return null;
    return Array.isArray(o.waiting) && o.waiting.length ? 'stalled' : 'lost';
}

// await-26: how often a wait with the agent's transcript to read looks for its
// hand-back. A transcript write wakes no fs.watch on the handoff's directory.
const RETURN_POLL_MS = 5000;

// Resolves with what `awaitState` says, or `timeout` (`busy` if an activity file other than `o.own` moved meanwhile) after `timeoutMs`. Nothing
// here loops: a change in the handoff's directory, or any commit candidate's
// directory, wakes it (fs.watch), and so does one timer set for the moment the
// agent would count as lost — which reads the disk again and re-arms rather
// than trusting its own arithmetic. The first check runs before anything is
// watched, because the file may already be there. `activity` is a function
// returning paths, so an agent the stage agent dispatches after the wait began
// is counted too. When `o.returned` is given it also polls every
// `o.returnPollMs` for the agent's hand-back and ends `returned`.
function awaitHandoff(o) {
    const started = Date.now();
    const files = () => (o.activity ? o.activity() : []);
    // Only a hand-back after this wait began ends it: an earlier turn's is what this wait follows, not its answer.
    const returned = () => Boolean(o.returned && o.returned(started));
    return new Promise((resolve) => {
        const watchers = [];
        let idle = null;
        let poll = null;
        let done = false;
        const finish = (state) => {
            if (done) return;
            done = true;
            for (const w of watchers) w.close();
            clearTimeout(idle);
            clearTimeout(hard);
            clearInterval(poll);
            resolve(state);
        };
        const stateOf = (activity) => awaitState({ handoff: o.handoff, commit: o.commit, since: o.since, activity, idleMs: o.idleMs, busyMs: o.busyMs, started, now: Date.now(), waiting: o.waiting ? o.waiting() : [], handedBack: o.handedBack ? o.handedBack() : undefined, returned: returned(), workflow: Boolean(o.workflow && o.workflow()), parked: o.parked, parkMs: o.parkMs });
        const check = () => {
            if (done) return;
            const activity = files();
            const state = stateOf(activity);
            if (state) return finish(state);
            // A transcript write does not wake fs.watch on the handoff's
            // directory: a handoff waiting on its hand-back is looked at again soon.
            if (o.handedBack && (mtimeOf(o.handoff) || 0) > (o.since || 0)) {
                clearTimeout(idle);
                idle = setTimeout(check, HANDBACK_POLL_MS);
                return;
            }
            clearTimeout(idle);
            // Not yet idleMs: wake when it would be. Already past it with no
            // verdict: a tool call is out, so look again one idleMs later, or
            // when busyMs falls due if that comes first.
            if (activity.length) {
                const last = lastActivity(activity, started);
                const due = last + o.idleMs - Date.now();
                let wait = due > 0 ? due : o.idleMs;
                if (due <= 0) {
                    const busy = busyFor(activity, o.busyMs);
                    wait = Math.min(wait, Math.max(0, last + busy - Date.now()));
                }
                // A parked brain is due at its last sign plus parkMs, which can
                // fall before the next idle mark.
                const parked = typeof o.parked === 'function' ? o.parked() : null;
                if (parked) wait = Math.min(wait, Math.max(0, Math.max(parked.last || 0, last) + parkMsOf(o) - Date.now()));
                idle = setTimeout(check, wait + 1);
            }
        };
        // A hand-back the poll has not seen yet still beats the timeout, but
        // only by awaitState's rule: a newer report not yet handed back is not `returned`.
        // Otherwise an activity file new or rewritten since the wait began is not a
        // stuck agent: say so (busy) rather than timeout, which writes a failure handoff.
        // await-29: the stage agent's own transcript is left out. It moving
        // alone is the agent writing in a loop of its own — the stuck case the
        // timeout exists for — and busy says its subagents are writing.
        const mine = o.own ? path.resolve(o.own) : null;
        const others = () => files().filter((f) => path.resolve(f) !== mine);
        const before = new Map(others().map((f) => [f, mtimeOf(f)]));
        const moved = () => others().some((f) => !before.has(f) || mtimeOf(f) !== before.get(f));
        const hard = setTimeout(() => finish(stateOf(files()) === 'returned' ? 'returned' : moved() ? 'busy' : 'timeout'), o.timeoutMs);
        if (o.returned) poll = setInterval(() => { if (returned()) check(); }, Number.isFinite(o.returnPollMs) ? o.returnPollMs : RETURN_POLL_MS);
        const dirs = new Set([path.dirname(o.handoff), ...commitFiles(o.commit).map((f) => path.dirname(f))]);
        for (const dir of dirs) {
            fs.mkdirSync(dir, { recursive: true });
            const w = fs.watch(dir, check);
            w.on('error', () => finish('timeout'));
            watchers.push(w);
        }
        check();
    });
}

// The commit file candidates: `commitPath()`, the exact path a stage agent's
// brief names, and — on `build` only — the plan-stem ledger directory
// `lib/ledger.js` already uses for `progress.md` and every task brief, which is
// where a stage agent writes out of habit when it does not follow the exact
// path. Both are watched; whichever lands first is the commit found.
// docs/90-agent/reports/2026-09-23-brain-wakeup.md. `plan` is lib/render.js's
// newestPlan, passed in: render.js requires this file.
function commitCandidates(root, data, lap, group, plan) {
    const candidates = [commitPath(root, data, data.stage, lap, group, plan)];
    if (data.stage === 'build') {
        const ledger = ledgerCommitPath(root, plan, data.stage);
        if (ledger) candidates.push(ledger);
    }
    return candidates.filter(Boolean);
}

// build-19: the plan a build brain was sent with, read off its dispatch
// prompt — `--plan <file>` first, else the first dated `<YYYY-MM-DD>-<topic>.md`
// path that is neither a design nor an index. Null when it names none.
const PLAN_FLAG = /--plan[=\s]+["'`]?([^\s"'`]+\.md)(?![\w.-])/;
const PLAN_PATH = /[^\s"'`()<>[\]]*\d{4}-\d{2}-\d{2}-[^\s"'`()<>[\]]+\.md(?![\w.-])/g;
function planOfPrompt(text) {
    const s = String(text || '');
    const flag = PLAN_FLAG.exec(s);
    if (flag) return flag[1];
    for (const m of s.matchAll(PLAN_PATH)) if (!/-(?:design|index)\.md$/.test(m[0])) return m[0];
    return null;
}

// The plan a brain's own transcript names on line 1, or null: no transcript
// yet, or a prompt naming none.
function planOfAgent(own) {
    if (!own || !fs.existsSync(own)) return null;
    return planOfPrompt(promptOf(own));
}

// What a build group brain's brief names in place of its plan's stem. The
// brief is written before the brain's prompt is on disk (hooks/brief.js), so
// the brain fills in the plan its prompt names, and markFiles reads the same
// one back off the brain's transcript. `<` and `>` cannot be in a file name on
// Windows, so the hole is never written as it stands.
const PLAN_HOLE = '<plan>.md';

// The files a stage agent's in-flight mark owes the controller — its handoff
// and its commit candidates — with the lap, kind and group they were read
// for. scripts/await.js watches them; hooks/agent-end.js asks whether any was
// written before it lets a brain stop with a shell still running.
// Only build's brief names a `-g<n>` handoff (lib/render.js, renderBrainBrief),
// and only for a group brain: a `close` mark watches the plain one whatever
// number `markInflight` gave it, so the mark's `kind` decides, not its `group`.
// A build mark with no `kind` is one hooks/brief.js could not read the case
// for: on 09-30 a live `build close` brain's mark carried `group: 6` and no
// `kind` (TODO 〔await〕). By the time anyone reads it, its transcript `own`
// is there, so the case is read off line 1. A group brain keeps the mark's
// number: that is the one its brief named, whatever its prompt says.
function markFiles(root, data, mark, own, plan) {
    const lap = mark && Number.isInteger(mark.lap) && mark.lap > 0 ? mark.lap : undefined;
    let kind = mark && (mark.kind === 'group' || mark.kind === 'close') ? mark.kind : undefined;
    if (data.stage === 'build' && mark && !kind && own) {
        const sent = caseOfPrompt(promptOf(own));
        if (sent) kind = sent.kind;
    }
    const group = data.stage === 'build' && mark && kind !== 'close' && Number.isInteger(mark.group) ? mark.group : undefined;
    // build-20: the report follows the plan the brain was sent with, as the commit file does (build-19).
    const named = planOfAgent(own) || plan;
    return { lap, kind, group, handoff: handoffPath(root, data, data.stage, lap, group, named), commit: commitCandidates(root, data, lap, group, named) };
}

// Which case a build brain was sent for, read off its dispatch prompt: `build
// group <n>` or `build close`, whichever the prompt names first. A prompt whose
// first line is `build` and nothing else — the controller's plain dispatch
// line, which is what a verify rework sends — is `close`: its brief tells it to
// close the way `build close` does (lib/render.js), so the mark has to watch
// the plain handoff too. Null when it names none of these. hooks/brief.js asks
// at SubagentStart, and scripts/await.js asks again when the mark it reads has
// no `kind` (TODO 〔await〕).
function caseOfPrompt(text) {
    const s = String(text || '');
    const m = /\bbuild (?:close|group (\d+))\b/.exec(s);
    if (m) return m[1] ? { kind: 'group', group: Number(m[1]) } : { kind: 'close' };
    return /^\s*build\s*$/.test(s.split(/\r?\n/, 1)[0]) ? { kind: 'close' } : null;
}

// Line 1 of a subagent's own transcript is its dispatch prompt: that prompt as
// text, or null when the file cannot be read or line 1 is not a transcript line.
function promptOf(file) {
    try {
        const fd = fs.openSync(file, 'r');
        let line;
        try {
            const buf = Buffer.alloc(65536);
            const n = fs.readSync(fd, buf, 0, buf.length, 0);
            line = buf.toString('utf8', 0, n).split(/\r?\n/, 1)[0];
        } finally {
            fs.closeSync(fd);
        }
        const content = JSON.parse(line).message.content;
        return typeof content === 'string' ? content : (Array.isArray(content) ? content.map((p) => (p && p.text) || '').join('\n') : '');
    } catch (e) {
        process.stderr.write('promptOf: cannot read ' + file + ': ' + (e && e.message) + '\n');
        return null;
    }
}

// The in-flight marks still standing, for the controller's block: a build
// group mark whose own group handoff is newer than the mark is finished, by
// whatever path that handoff reached the controller — `scripts/await.js`
// clears a group mark only when it is the one reporting the handoff. A close
// mark, and every other stage's, stays for hooks/gate.js.
function liveMarks(root, data) {
    const raw = data && data.inflight;
    const marks = (Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : []).filter((m) => m && typeof m === 'object');
    return marks.filter((m) => {
        if (m.stage !== 'build' || m.kind === 'close' || !Number.isInteger(m.group)) return true;
        const at = mtimeOf(handoffPath(root, data, 'build', m.lap, m.group));
        return !(at !== null && at > (Number(m.at) || 0));
    });
}

// controller-1 / await-5: a waiter is the pid in `<handoff>.await`, alive,
// and on this agent — a marker for another agent is no waiter for this one,
// and either side with no agentId reads as a match. Moved here from
// scripts/await.js so hooks/guard.js asks the same question.
// Not suitelock's `alive`: requiring suitelock here closes a longer import cycle on the map.
function pidAlive(pid) {
    if (!Number.isInteger(pid) || pid <= 0) return false;
    try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}
function holder(file, agentId) {
    const m = readObject(file);
    if (!m || !pidAlive(m.pid)) return null;
    return m.agentId && agentId && m.agentId !== agentId ? null : m;
}

// Where Claude Code files a subagent's own transcript: beside the session's,
// `<session>.jsonl` → `<session>/subagents/agent-<id>.jsonl` (lib/usage.js
// sessionDirOf, inlined: hooks/guard.js requires this file on every tool call).
function agentTranscript(transcriptPath, agentId) {
    if (typeof transcriptPath !== 'string' || !transcriptPath.endsWith('.jsonl') || typeof agentId !== 'string' || !agentId) return null;
    return path.join(transcriptPath.slice(0, -'.jsonl'.length), 'subagents', 'agent-' + agentId + '.jsonl');
}

// await-25: a waiter whose agent has handed back since its marker was written
// is on its way out (awaitHandoff's `returned`), so it is no reason to refuse
// the next await: refusing it only sent the controller back to try again. No
// transcript to read (`own` null): `holder`'s answer, as before.
function waiterOf(file, agentId, own) {
    const m = holder(file, agentId);
    if (!m || !own) return m;
    const since = mtimeOf(file);
    return since !== null && handedBack(own, since) ? null : m;
}

// TODO 已有 await 時別再開一個: any live waiter on this agent among the task's
// `.await` markers — survey.md.await, build-g2.md.await, a lap's — so the
// guard need not work out which handoff the await would pick.
function liveAwait(root, data, agentId, own) {
    const dir = dirFor(root, data);
    if (!dir) return null;
    let names;
    try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.await')); } catch (e) { return null; }
    for (const n of names) {
        const m = waiterOf(path.join(dir, n), agentId, own);
        if (m) return m;
    }
    return null;
}

module.exports = { waiterOf, agentTranscript, handedBack, wokenAndStopped, liveAwait, tailEntries, checkoutFor, withCheckout, baseFor, dirFor, taskScratch, scratchDir, handoffPath, commitPath, answerPath, contextPath, relayPath, pendingPath, readPending, answersSince, answeredOf, readAnswer, answerEntries, gateHistory, handedOffSince, ledgerCommitPath, readGate, isPatrol, isPatrolRoute, patrolEntries, patrolProblem, doNowProblem, reportProblem, formatProblem, gateProblem, formatProblems, fixGate, gateProblems, PAUSE, stageWord, gateHeader, skipReason, gateMatches, answersGate, writeAnswer, lapOf, lapsUsed, readsOf, workflowOf, fanoutOf, previousHandoff, width, awaitState, awaitHandoff, newestCommit, pendingTool, owesReply, backgroundedShell, backgroundRun, busyFor, SHELL_BUSY_MS, launched, caseOfPrompt, planOfPrompt, PLAN_HOLE, markFiles, liveMarks, NOT_REPORT };
