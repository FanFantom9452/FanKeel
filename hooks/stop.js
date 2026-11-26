#!/usr/bin/env node
'use strict';

// Stop, main thread only: a controller that ends its turn while its stage is
// open and nothing in the background will wake the session is refused once,
// with lib/stop.js's reason. stop_hook_active says this stop already followed
// a refusal, so it passes — a turn really waiting on the user ends on its
// second try. Handed over (lib/stop.js inHandover), stop_hook_active is not
// read: data.nudge counts the pushes at one stage and one HEAD, and the third
// writes a `by: 'stop'` stuck and lets the stop through
// (docs/99-archive/2026-11-16-away-stuck-design.md §6).
//
// Before either: a `next` that waits on a live neighbour (`等 <id8>`, lib/stop.js
// neighbourWait) with no `waitingFor` is refused once with the wait.js line
// (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §A).
//
// Then the phone (docs/99-archive/2026-10-22-mobile-session-design.md §2):
// every Stop of a registry session records the turn's reply and its
// background_tasks; while the phone has attached the session, the hook holds
// up to phone.hold seconds for its next message and returns it as a block —
// whether or not stop_hook_active is set, since every phone message is one.
// For a session whose transcript is not on disk, the hook also folds the turn's
// usage into the entry's `usage` (lib/hookusage.js, station-77).
//
// Same rules as every hook here: exit 0 on every path, and nothing at all for
// a session the registry does not know; a registry session with no active task
// still has its reply and background recorded, but is never refused. Two things
// go to stdout: the refusal, or a phone message.

const registry = require('../lib/registry.js');
const phone = require('../lib/phone.js');
const { profileFor } = require('../lib/profile.js');
const { refusal, inHandover, nudgeStep, NUDGE_WHY, neighbourWait } = require('../lib/stop.js');
const live = require('../lib/live.js');
const { headAt } = require('../lib/guard.js');
const { askReplyReason } = require('../lib/askreply.js');
const fs = require('node:fs');
const hookusage = require('../lib/hookusage.js');
const timing = require('../lib/timing.js');
const { run, parse, intercept } = require('../lib/hook.js');

const HOLD_DEFAULT = 1800;

function holdSeconds(root, mine) {
    try {
        const n = Number(profileFor(root, mine).values['phone.hold']);
        return Number.isInteger(n) && n > 0 ? n : HOLD_DEFAULT;
    } catch (e) {
        return HOLD_DEFAULT;
    }
}

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;
    if (payload.hook_event_name !== undefined && payload.hook_event_name !== 'Stop') return;
    const root = registry.rootFor(payload);
    const sid = payload.session_id;
    const mine = registry.readSession(root, sid);
    if (!mine) return;
    // 2026-11-09-parallel-session-contention: whether the hooks slow down as
    // sessions pile up. One line, and only when a run went over SLOW_MS.
    try {
        const sum = timing.summarize(root, new Date().toISOString().slice(0, 10));
        if (sum.over2s > 0) {
            process.stderr.write('fankeel timing: ' + sum.runs + ' hook runs today, ' + sum.over2s +
                ' over 2 s, median ' + sum.medianMs + ' ms, max ' + sum.maxMs + ' ms\n');
        }
    } catch (e) { /* housekeeping */ }

    // station-77: a session whose transcript is not on disk (seen on CLI
    // 2.1.319) has nothing for `hooks/leave.js` to read at the end, so the
    // turn's own usage is kept as it goes. Re-measured on CLI 2.1.332
    // (2026-11-26): `claude -p` handed Stop a transcript_path that exists,
    // with CLAUDE_CODE_CHILD_SESSION=1 and without it, so this branch did not
    // fire there; it stays for a host that starts a session with no file.
    // A session that has a transcript is left to leave.js, which reads it
    // whole and would only be doubled by this.
    try {
        const tp = payload.transcript_path;
        const hasTranscript = typeof tp === 'string' && tp !== '' && fs.existsSync(tp);
        const got = hasTranscript ? null : hookusage.fromPayload(payload);
        if (got) {
            registry.update(root, sid, (d) => {
                const next = hookusage.addTo(d.usage, got);
                if (!next) return false;
                d.usage = next;
            });
        }
    } catch (e) { /* housekeeping */ }
    const now = Date.now();
    try {
        const reply = String(payload.last_assistant_message || '');
        // A Stop that fires twice for one turn must not draw two bubbles
        // (station-46): the last spoken line already saying it is enough.
        const spoken = phone.chat(root, sid, 0).filter((x) => x.role === 'desktop' || x.role === 'phone' || x.role === 'assistant');
        const last = spoken[spoken.length - 1];
        const same = last && last.role === 'assistant' && (last.text === reply || (reply.length > 8000 && last.text === reply.slice(0, 8000) + '…'));
        if (!same) phone.append(root, sid, { role: 'assistant', text: reply, at: now });
        phone.writeBackground(root, sid, payload.background_tasks, now);
    } catch (e) { /* housekeeping */ }
    // neighbour-notify §A: refused once, with the line to run in the background.
    // stop_hook_active bounds it to one block, handed over or not. Measured on
    // CLI 2.1.332 (2026-11-26), after 2.1.326 made `"decision": "block"` hold
    // in more cases: one block keeps the turn going on its reason, and the
    // next Stop arrives with stop_hook_active true.
    if (payload.stop_hook_active !== true) {
        let wait = null;
        try { wait = neighbourWait(root, sid, mine, live.readLive(live.liveConfigDir(), sid)); } catch (e) { process.stderr.write('fankeel stop: neighbour wait check failed: ' + (e && e.message) + '\n'); }
        if (wait) {
            process.stdout.write(JSON.stringify({ decision: 'block', reason: wait }));
            intercept('neighbour-wait', 'block', { digest: wait });
            return;
        }
    }
    if (inHandover(mine)) {
        let reason = null;
        try { reason = refusal(mine, payload.transcript_path, sid); } catch (e) { /* let it through */ }
        if (reason) {
            const cwd = typeof payload.cwd === 'string' && payload.cwd ? payload.cwd : root;
            const step = nudgeStep(mine.nudge, mine.stage, headAt(cwd) || '');
            try { registry.update(root, sid, (d) => { d.nudge = step.nudge; }); } catch (e) { /* housekeeping */ }
            if (!step.release) {
                process.stdout.write(JSON.stringify({ decision: 'block', reason }));
                intercept('idle-stage', 'block', { digest: reason });
                return;
            }
            try { registry.addStuck(root, sid, { why: NUDGE_WHY, by: 'stop' }); } catch (e) { /* housekeeping */ }
            intercept('idle-stage', 'queued', { digest: NUDGE_WHY });
        } else if (payload.stop_hook_active !== true) {
            // judge-12, as below. Not a nudge: stop_hook_active bounds it to one block.
            let ask = null;
            try { ask = askReplyReason(payload.transcript_path, payload.last_assistant_message); } catch (e) { /* housekeeping */ }
            if (ask) {
                process.stdout.write(JSON.stringify({ decision: 'block', reason: ask }));
                intercept('judgement-reply', 'block', { digest: ask });
                return;
            }
        }
    } else if (payload.stop_hook_active !== true) {
        let reason = refusal(mine, payload.transcript_path, sid);
        let rule = reason ? 'idle-stage' : null;
        // judge-12: a turn that filed a judgement reports it in record's block.
        if (!reason) {
            try { reason = askReplyReason(payload.transcript_path, payload.last_assistant_message); } catch (e) { /* housekeeping */ }
            if (reason) rule = 'judgement-reply';
        }
        if (reason) {
            process.stdout.write(JSON.stringify({ decision: 'block', reason }));
            intercept(rule, 'block', { digest: reason });
            return;
        }
    }
    let got = null;
    try {
        if (!phone.isAttached(root, sid)) return;
        got = phone.hold(root, sid, holdSeconds(root, mine) * 1000);
    } catch (e) {
        process.stderr.write('fankeel stop: phone hold failed: ' + (e && e.message) + '\n');
        // Left attached, the phone would keep sending into a hook that is gone.
        try {
            phone.detach(root, sid);
        } catch (e2) { /* nothing left to do */ }
        return;
    }
    if (!got || typeof got.text !== 'string') return;
    try {
        phone.append(root, sid, { role: 'phone', text: got.text, at: Date.now() });
    } catch (e) { /* housekeeping */ }
    process.stdout.write(JSON.stringify({ decision: 'block', reason: '（手機）' + got.text }));
}

run(main);
