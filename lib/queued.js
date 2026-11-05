'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: what hooks/guard.js refused while
// the user was away, written out for them as a script with every command
// commented, and the line that asks the controller to go through it with them.
// hooks/inject.js writes both on the user's next real prompt, before clearAway.

const { stoppedOf } = require('./registry.js');

const queuedOf = (data) => stoppedOf(data).filter((e) => e.queued === true);

function stamp(at) {
    const d = new Date(at);
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

// headOf(cwd) is the short HEAD there now, or null: a HEAD that moved since the
// command was queued is named beside it.
function queuedScript(entries, headOf) {
    const out = [
        '#!/usr/bin/env bash',
        '# fankeel — ' + entries.length + ' command(s) queued while you were away. Every one is commented out:',
        '# read it, take the # off the ones to run, then run this file.',
        '',
    ];
    entries.forEach((e, i) => {
        out.push('# ' + (i + 1) + '. ' + stamp(e.at) + ' · ' + e.kind + ' · ' + (e.why || '(no description)'));
        if (e.cwd) {
            const now = e.head ? headOf(e.cwd) : null;
            const moved = now && now !== e.head ? ', now ' + now + ' — check before running' : '';
            out.push('#    cwd: ' + e.cwd + (e.head ? '   HEAD then ' + e.head + moved : ''));
        }
        String(e.command).split('\n').forEach((line, j) => {
            out.push('# ' + (j === 0 && e.cwd ? 'cd ' + JSON.stringify(e.cwd) + ' && ' : '') + line);
        });
        out.push('');
    });
    return out.join('\n');
}

function queuedLine(count, file) {
    return 'fankeel: while the user was away, ' + count + ' hard-stop command(s) were queued and not run; every one is in '
        + file + ', commented out. Before anything else, show the user each one\'s why and command, ask with '
        + 'AskUserQuestion (multiSelect) which to run, and run only those, each from its cwd.';
}

module.exports = { queuedOf, queuedScript, queuedLine };
