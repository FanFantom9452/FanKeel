#!/usr/bin/env node
'use strict';

// UserPromptSubmit. Runs before every single prompt in every session on the
// machine, which fixes two things about how it is written.
//
// It exits 0 on every path. A UserPromptSubmit hook that throws blocks the prompt
// it was called for, and a plugin that can wedge your terminal is worse than no
// plugin. Anything unexpected means say nothing and get out of the way.
//
// A session not in the mode must stay cheap. No entry and an ordinary prompt, and
// the process reads two files that are not there and exits — the registry entry
// and its own statusline flag — with no directories created, no flags written and
// no output.

const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const { checkoutFor, dirFor } = require('../lib/handoff.js');
const live = require('../lib/live.js');
const badge = require('../lib/badge.js');
const station = require('../lib/station.js');
const context = require('../lib/context.js');
const { render, renderInit, renderMachine, PLUGIN_ROOT } = require('../lib/render.js');
const { pendingNote } = require('../lib/tunenote.js');
const { guardMode, sharedWith, headAt } = require('../lib/guard.js');
const { queuedOf, queuedScript, queuedLine, writeLandList } = require('../lib/queued.js');
const { positionIn, controlling, ASK } =require('../lib/stages.js');
const { claimWrites } = require('../lib/dirty.js');
const profileLib = require('../lib/profile.js');
const phone = require('../lib/phone.js');
const { run, parse } = require('../lib/hook.js');

// The one prompt trying to turn the mode on. Everything else in this hook keys
// off the registry, and at this moment there is nothing in it: `/fankeel` runs
// orient, reads the map and runs the scanner before it writes an entry, and on a
// large project that is minutes of a statusline saying nothing at all.
//
// `/fankeel-audit` deliberately does not match. It starts no task, so a badge for
// it would have nothing to become.
const startsFankeel = (prompt) =>
    /^[/@$]fankeel(:fankeel)?(\s|$)/i.test(String(prompt == null ? '' : prompt).trim());

// Flags belonging to sessions that ended a month ago are litter, not state.
const BADGE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// What a `/fankeel` prompt may spend on the probe and a station's start
// together, counted from this hook's start: four of the five seconds
// `.claude-plugin/plugin.json` gives it, the fifth being node starting and the
// block going out. The page is written only when no station serves it.
const SERVE_BUDGET_MS = 4000;

// The statusline for a session with no active entry, written once the block is
// out: the block is why this process was started, and nothing after it may
// cost it.
function initBadge(dir, sessionId, mine, starting, root) {
    if (!dir) return;
    try {
        if (!mine && starting) {
            // Step 0 of a route nobody has chosen, so there is no
            // denominator either. Seven used to go here, being what
            // `task.js start` defaults to with no class given, and a
            // `bounded` task then showed five where it had just shown
            // seven. A count the next command contradicts is worse than
            // no count: with `steps` absent the statusline draws none
            // until a route exists to draw. TokenBar's `StepDots`
            // returns nothing without a denominator and says why —
            // "inventing a denominator would draw a progress bar out of
            // nothing" — so this is its contract, not a workaround.
            // Measured 2026-08-27: seven hollow dots before, none now.
            badge.writeBadge(dir, sessionId, 'init');
            badge.writeLead(dir, sessionId, { word: 'init', step: 0, root });
        } else if (mine || badge.readBadge(dir, sessionId) === 'init') {
            // An entry that exists but is stood down means this session
            // *was* in the mode and its badge still says otherwise. An
            // `init` with no entry behind it is one this hook raised for a
            // `/fankeel` that never started anything. Only those two — a
            // session that never used the plugin is left alone, which is
            // what keeps it free.
            badge.clearBadge(dir, sessionId);
            badge.clearLead(dir, sessionId);
        }
    } catch (e) { /* housekeeping */ }
}

function main(raw) {
    const began = Date.now();
    const payload = parse(raw);
    if (!payload) return;

    const sessionId = payload.session_id;
    const launch = registry.launchRoot(payload);
    const root = registry.rootFor(payload);

    // The mode is on for this session exactly when this session owns an active
    // entry. There is no second flag to disagree with, and no way to be in the
    // mode without having said what you are working on.
    let mine = registry.readSession(root, sessionId);
    // The phone (docs/99-archive/2026-10-22-mobile-session-design.md §3):
    // a prompt typed here is the desktop's line in the conversation, and takes
    // the session back from the phone — for any registry session, so above the
    // early returns an inactive or init-only entry takes, and the one place the
    // output-first rule below does not reach. A background task notification is
    // not the user, and a Stop-hook block carrying the phone's own message
    // starts with （手機）; neither touches anything.
    try {
        const typed = String(payload.prompt || '');
        if (mine && typed.trim() && !/^\s*<task-notification>/.test(typed) && !typed.startsWith('（手機）')) {
            phone.append(root, sessionId, { role: 'desktop', text: typed, at: Date.now() });
            phone.detach(root, sessionId);
        }
    } catch (e) { /* housekeeping */ }
    // A session that has only run `/fankeel` holds an entry with no task. It is
    // visible to its neighbours and it is not yet in the mode: its prompts stay
    // on the cheap path below, and a second `/fankeel` still gets the init block.
    // ask-3: so does one that has only run `/fankeel-ask` — `judge.js open`
    // writes `{ active: true, stage: 'ask', class: 'ask', task: '' }`
    // (lib/stages.js ASK). A judge's question is not a task: no stage rules,
    // no claims, and hooks/compact.ts `compacts` leaves it out the same way.
    const noTask = Boolean(mine) && mine.active === true && !mine.task
        && (mine.stage === 'init' || mine.stage === ASK.stage);
    if (!mine || mine.active !== true || noTask) {
        const starting = startsFankeel(payload.prompt);
        const dir = profileLib.configDirOf();

        // The one prompt where the id is about to be typed into `task.js`, and
        // the only moment anything here can say what it is. Nothing else on
        // screen can be trusted to: a background task's output directory and a
        // scratch directory both carry a session id in this exact shape, and
        // they are not always this session's. One real session wrote its whole
        // entry under one of those while every hook here read the other — two
        // hours, no injections, no claims, and nothing anywhere said so, because
        // a miss is what a session that never used the plugin looks like and
        // that is the common case worth staying quiet for.
        //
        // The page, when one is written, goes before the output because the block names it;
        // the badge and lead still come after the output, in `initBadge`, in
        // the order the injection below keeps and for the same reason.
        //
        // `sessionPath` is the shape check, borrowed rather than repeated: it
        // answers null for anything that is not a session id. What it is doing
        // here is refusing to read an unvalidated payload field back into the
        // conversation — the id is Claude Code's to send, not this hook's to
        // vouch for.
        const speaks = Boolean(starting && registry.sessionPath(root, sessionId));
        // The one moment a session with no entry can be made visible. `speaks`
        // has already checked the id has the shape of a session id; the entry
        // carries no task, no route and no claims, and `task.js start` replaces it.
        if (speaks && !mine) {
            const stamp = new Date().toISOString();
            registry.replace(root, sessionId, {
                stage: 'init', active: true, configDir: live.liveConfigDir() || undefined, host: live.liveHostId() || undefined, started: stamp, updated: stamp,
            });
        }
        // What CLAUDE.md and MEMORY.md cost every turn, for the init block's
        // one warning line. input-check owns the estimate; a failure means no line.
        let input = null;
        if (speaks) try {
            const { sources } = require('../scripts/input-check.js');
            input = { tokens: sources(root, live.liveConfigDir()).reduce((n, s) => n + s.tokens, 0) };
        } catch (e) { /* a failure means no line */ }

        // The page, written only where no station serves it: `FANKEEL_SERVE=off`,
        // or a start that failed. A station renders every request from its own
        // `gather()`, so writing here too only spent this hook's five seconds
        // on a `file://` copy. `write` reads transcripts for up to
        // `DETAIL_BUDGET_MS` and is synchronous. A failure here is named on the
        // station line, with its error, rather than dropping the line
        // (inject-5), and the error is cut to 65 characters so the line stays
        // under the init cap (inject-6).
        const writePage = () => {
            if (!starting || !dir) return null;
            try {
                return station.write({ configDir: dir, cwd: launch, root, plugin: PLUGIN_ROOT });
            } catch (e) {
                return { error: String((e && e.message) || e).split('\n')[0].slice(0, 65) };
            }
        };
        const finish = (page, serve) => {
            if (speaks) {
                process.stdout.write(JSON.stringify({
                    hookSpecificOutput: {
                        hookEventName: 'UserPromptSubmit',
                        additionalContext: renderInit({ sessionId, station: page, serve, input }),
                    },
                }));
            }
            initBadge(dir, sessionId, noTask ? null : mine, starting, root);
        };

        // Whether a station is serving, asked only on the prompt whose block
        // names one; every other prompt stays two missing files. `ensureServe`
        // starts `station.js serve` detached when nothing answers, with `open: false`
        // so no browser opens; the page is one the user opens from the url, and it
        // has the whole `SERVE_BUDGET_MS`. A station that is running, started,
        // busy or still starting serves the page itself, so nothing is written;
        // only a start that failed falls back to the page. Required here rather
        // than at the top, so a prompt that never asks never loads it. It never
        // rejects; the `catch` is for `finish`, since a rejection left
        // unhandled would end this process non-zero. `FANKEEL_SERVE=off` turns
        // the asking off and writes the page — the tests run so.
        if (speaks && dir && process.env.FANKEEL_SERVE !== 'off') {
            const serveLib = require('../lib/serve.js');
            serveLib.ensureServe({ configDir: dir, plugin: PLUGIN_ROOT, open: false, until: began + SERVE_BUDGET_MS })
                .then((serve) => {
                    finish(serve && serve.state !== 'failed' ? null : writePage(), serve);
                }, () => finish(writePage(), null))
                .catch(() => {});
            return;
        }
        finish(writePage(), null);
        return;
    }

    // The writes `hooks/touch.js` never saw. It is PostToolUse on
    // Edit|Write|NotebookEdit, so a `sed`, a `node -e`, a build script or an MCP
    // write tool lands nothing on `claims` — and a claim list missing those is
    // why the scope guard is off by default. `lib/dirty.js` asks git what is
    // dirty instead of asking a hook what tool ran, so which tool wrote the file
    // stops mattering.
    //
    // Here rather than on a Bash hook because the cost is one `git status`, and
    // that cost is a process rather than a tree. Measured on Windows 2026-08-28,
    // this whole hook end to end against a 41-file repository: 185ms before,
    // 226ms after. Once a prompt is 41ms; once a Bash call would have made a
    // fifty-command build stage pay it fifty times.
    //
    // Above the render rather than below it, which is the one place the
    // output-first rule does not reach: what this finds is what the block is
    // about to describe, and reading the claim list either side of the write
    // would put two different moments in one block. The entry is re-read for the
    // same reason. It stays inside a try — if this throws, `unclaimed` is 0, the
    // entry is the one already in hand, and the injection goes out regardless.
    // A record written before `checkout` was, in a Claude Desktop worktree:
    // stored once, so every reader of the record — task.js, await.js, the
    // station — finds the handoffs where this session's stage agents write them.
    try {
        const checkout = mine.checkout ? null : checkoutFor(root, launch);
        if (checkout && registry.update(root, sessionId, (d) => { if (d.checkout) return false; d.checkout = checkout; })) {
            mine = registry.readSession(root, sessionId) || mine;
        }
    } catch (e) { /* housekeeping */ }

    let unclaimed = 0;
    try {
        const found = claimWrites(root, sessionId, mine);
        unclaimed = found.declined;
        if (found.added) mine = registry.readSession(root, sessionId) || mine;
    } catch (e) { /* housekeeping */ }

    const others = registry.readActive(root).filter((e) => e.sessionId !== sessionId);
    const now = Date.now();

    // One scan, read three times. Staleness used to soften a claim here and
    // withdraw it in the guard, and both readings were defensible while liveness
    // was a guess: a warning should err loud, a block should err quiet. It is
    // measured now, and a session whose process has exited is not in your files
    // under any reading. So the badge, the lead count and the text below are all
    // taken from this one filter, and a prompt can no longer say a neighbour is
    // in your files and gone from them at once.
    const liveState = live.readLive(live.liveConfigDir(), sessionId);
    const mineClaims = registry.claimsOf(mine);
    // neighbour-waiter: a neighbour nobody can measure and silent past 12 h is
    // presumed gone here and in task.js collisions, show and intends, so the
    // four agree.
    const alive = others.filter((o) => live.isLive(liveState, o.sessionId, o.data && o.data.configDir)
        && !live.presumedGone(liveState, o.sessionId, o.data && o.data.configDir, o.data, now));
    const overlapping = alive.filter((o) => sharedWith(mine, o, alive).clash.length > 0).length;

    // The project's standing answers. A read failure costs one line, never
    // the injection: `read` returns unreadable paths rather than throwing, but
    // `projectRootsFor` stats the disk and this stays inside a try regardless.
    let profile;
    try {
        profile = profileLib.profileFor(root, mine);
    } catch (e) { /* housekeeping */ }

    // gate.away: awayAt means hooks/gate.js held a question back from a user
    // who answered 要離開, and the session compacted. A real prompt is the user
    // back, so the held question is asked first. A background task notification
    // also fires this hook, and it is not the user: it clears nothing.
    const notice = /^\s*<task-notification>/.test(String(payload.prompt || ''));
    // away-stuck design §7: the user speaking again. Any prompt that is not a
    // background task's notification — a （手機） phone reply is the user too,
    // unlike the phone block above, which keeps it off the desktop's line —
    // stamps spokeAt below, and what got stuck while they were away is the
    // first thing the block says, one line each, oldest first. A failed read
    // costs the lines, never the injection.
    const said = String(payload.prompt || '');
    const spoke = Boolean(said.trim()) && !notice;
    let stuckLines = '';
    if (spoke) {
        // why comes from a model or an API error and run up to 4000 chars: a
        // newline in either would start a line that reads as this hook's own.
        const flat = (v) => String(v).replace(/\s+/g, ' ').trim().slice(0, 300);
        try {
            stuckLines = registry.unseenStuck(mine)
                .map((s) => 'fankeel: 你不在時卡在：' + flat(s.why) + '；要你跑：' + (s.run ? flat(s.run) : '—') + '\n')
                .join('');
        } catch (e) { /* housekeeping */ }
    }
    const back = !notice && typeof mine.awayAt === 'number';
    const BACK = 'fankeel: the user is back. Before anything else, ask again with AskUserQuestion the question held while they were away.';

    // docs/03-decisions/2026-11-06-away-queue.md: the user is back, and what was
    // queued while they were away goes to them before clearAway below forgets
    // it. A failed write costs the script and the line, never the injection.
    let queued = '';
    if (!notice) {
        let list = [];
        try {
            list = queuedOf(mine);
            const dir = list.length ? dirFor(root, mine) : null;
            if (dir) {
                const file = path.join(dir, 'queued.sh').replace(/\\/g, '/');
                // land may already have written the 收工清單 here: its later notes stay.
                writeLandList(file, mine, headAt);
                // A handover is the user away on purpose: the file waits for land's 收工清單, no ask now.
                if (!registry.handedOver(mine)) queued = '\n' + queuedLine(list.length, file);
            }
        } catch (e) {
            // clearAway below forgets the list, so a failed write puts it in the line.
            if (list.length && registry.handedOver(mine)) {
                queued = '\nfankeel: handover in force — ' + list.length + ' queued command(s) could not be written to queued.sh (' + e.message + '); do not ask the user now, list them once in the 收工清單.\n' + queuedScript(list, headAt);
            } else if (list.length) {
                queued = '\nfankeel: while the user was away, ' + list.length + ' hard-stop command(s) were queued and not run, '
                    + 'but queued.sh could not be written (' + e.message + '). They are listed here, commented out. '
                    + 'Show the user each one\'s why and command, ask with AskUserQuestion (multiSelect) which to run, '
                    + 'and run only those, each from its cwd.\n' + queuedScript(list, headAt);
            }
        }
    }

    // §6: the station's serve.json, for the gate page and phone lines. A file
    // read, never a probe; `FANKEEL_SERVE=off` (the tests) reads none.
    let serve = null;
    try {
        const cfgDir = process.env.FANKEEL_SERVE === 'off' ? null : profileLib.configDirOf();
        if (cfgDir) serve = require('../lib/serve.js').readServeRecord(cfgDir);
    } catch (e) { /* housekeeping: no links */ }

    // docs/03-decisions/2026-11-06-controller-machine-turns.md: in a stage a
    // stage agent runs, a hand-back or a task notification this hook has not
    // answered before gets the machine-turn rules only. Any doubt — a read that
    // fails, a row already answered, a new stage, a compaction — is the full block.
    let machine = null;
    let short = false;
    try {
        if (controlling(mine.stage, profile && profile.values)) {
            const seen = context.inspect(payload.transcript_path);
            const turn = context.machineState(mine.machine, context.lastPrompt(payload.transcript_path, payload.prompt), mine.stage, seen && seen.dropped);
            machine = turn.state;
            short = turn.short;
        }
    } catch (e) { /* housekeeping: the full block */ }
    const block = (short && renderMachine({ mine: { sessionId, data: mine }, profile, transcript: payload.transcript_path, root }))
        || render({ mine: { sessionId, data: mine }, others: alive, now, root, launch, transcript: payload.transcript_path, unclaimed, profile, serve });

    // docs/90-agent/todo/mockup-tune-1.md: tune requests the mockup toolbar
    // queued while this session waited on a question.
    let tune = '';
    try {
        const note = pendingNote(root, PLUGIN_ROOT, now);
        if (note) tune = '\n' + note;
    } catch (e) { /* housekeeping */ }

    // neighbour-waiter: who waits on this session, on every prompt, so the
    // holder knows its fix is someone else's wake-up.
    let waiting = '';
    try {
        const waiters = registry.waitersOn(root, sessionId, liveState, now);
        if (waiters.length) waiting = '\n' + registry.waitersLine(waiters);
    } catch (e) { /* housekeeping */ }

    // Output first, side effects after. A failure while refreshing a timestamp or
    // writing a statusline flag must not cost the injection, which is the only
    // reason this process was started. The scan above is not a side effect: it
    // reads the official registry and writes nothing anywhere.
    process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
            hookEventName: 'UserPromptSubmit',
            additionalContext: stuckLines + block + (back ? '\n' + BACK : '') + (!notice && registry.gateLeftOpen(mine) ? '\n' + registry.GATE_REOPENED : '') + queued + tune + waiting,
        },
    }));

    // Who is still running, left for the mod: hooks/pane.ts draws a clash only
    // for a neighbour in this list, and it has no pid of its own to signal.
    // `ids` is null where lib/live.js could not tell, which the mod reads as
    // "count every active neighbour" — the doubt goes to the loud side there
    // too. Written by rename, so a tick never reads half a file.
    try {
        const file = path.join(root, '.fankeel', 'build', 'live.json');
        const part = file + '.' + process.pid + '.tmp';
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(part, JSON.stringify({ at: now, ids: liveState.known === true ? alive.map((o) => o.sessionId) : null }) + '\n');
        try {
            fs.renameSync(part, file);
        } catch (e) {
            fs.unlinkSync(part);
        }
    } catch (e) { /* housekeeping */ }

    // The same transcript `render` just read, read again for the number it threw
    // away: `contextLine` says nothing below its threshold, and what a stage
    // cost is a difference between two readings taken while it was still cheap.
    // A second tail read of a file touched microseconds ago is warm, and cheaper
    // than threading the figure back out of a function that returns a string.
    try {
        const info = context.inspect(payload.transcript_path);
        registry.touch(root, sessionId, info && info.used, machine, live.sightOf(payload.transcript_path));
        if (!notice) registry.clearAway(root, sessionId);
    } catch (e) { /* housekeeping */ }

    // Output first: spokeAt and the seen marks are side effects of a prompt
    // already answered. lib/stop.js reads spokeAt against handoverAt and
    // leavingAt to tell a user who came back from one still away.
    if (spoke) {
        try {
            registry.update(root, sessionId, (d) => { d.spokeAt = Date.now(); });
            if (stuckLines) registry.markStuckSeen(root, sessionId);
        } catch (e) { /* housekeeping */ }
    }

    const cfg = profileLib.configDirOf();
    if (cfg) {
        try {
            badge.writeBadge(cfg, sessionId, badge.badgeWord(mine.stage, overlapping > 0));
            // The lead line, kept current from here because only this hook sees
            // a collision that appeared after the task was last touched. The
            // count is of live sessions actually overlapping, not of live
            // sessions — a number nobody can act on is decoration.
            //
            // The badge collapses to `clash` because a shared line has room for
            // one word and at that moment the collision outranks the stage. The
            // lead line has no such shortage: it states the collision in its own
            // field, and `others` is where a reader already looks for it. Sending
            // the collapsed word here too would say the same thing twice while
            // destroying the one fact with nowhere else on the line to live.
            const at = positionIn(mine.route, mine.stage) || {};
            badge.writeLead(cfg, sessionId, {
                word: badge.badgeWord(mine.stage, false),
                step: at.step,
                steps: at.steps,
                title: mine.task,
                where: mineClaims.join(' '),
                // The mode, not the field. They were the same thing while an
                // absent field meant off; since the default became `ask` the
                // field is empty on exactly the sessions the guard is loudest
                // on, and a statusline reading it raw would say off while the
                // prompts were landing.
                guard: guardMode(mine) || '',
                others: overlapping > 0 ? overlapping : '',
                root,
            });
            badge.pruneBadges(cfg, sessionId, BADGE_TTL_MS);
        } catch (e) { /* housekeeping */ }
    }
}

// Deliberately silent. Whatever went wrong, the prompt still has to go
// through.
run(main);
