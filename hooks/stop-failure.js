#!/usr/bin/env node
'use strict';

// StopFailure: a turn ended on an API error (rate_limit, billing_error, …)
// instead of a Stop. Claude Code ignores this hook's output and exit code, so
// it cannot block or wake anything; it only records the stop where the user
// will look — one stuck `{ by: 'StopFailure', why: <payload.error> }` on the
// session record and one intercept row
// (docs/90-agent/plans/2026-11-16-away-stuck-design.md §8). No timed wake-up
// and no outside watcher: the user chose "record and notify only".
//
// Same rules as every hook here: exit 0 on every path, nothing on stdout, and
// nothing at all for a session the registry does not know or one with no
// active task.

const registry = require('../lib/registry.js');
const { run, parse, intercept } = require('../lib/hook.js');

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;
    if (payload.hook_event_name !== undefined && payload.hook_event_name !== 'StopFailure') return;
    const root = registry.rootFor(payload);
    const sid = payload.session_id;
    const mine = registry.readSession(root, sid);
    if (!mine || mine.active !== true) return;
    const why = String(payload.error || 'unknown');
    if (!registry.addStuck(root, sid, { why, by: 'StopFailure' })) return;
    intercept('stop-failure', 'queued', { digest: why });
}

run(main);
