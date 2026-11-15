'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: what hooks/guard.js refused while
// the user was away, written out for them as a script with every command
// commented, and the line that asks the controller to go through it with them.
// hooks/inject.js writes both on the user's next real prompt, before clearAway.

const fs = require('node:fs');
const path = require('node:path');
const { stoppedOf, notesOf, laterOf, stuckOf } = require('./registry.js');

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
        // One line: a why's newline would leave a live line in a file the user runs.
        out.push('# ' + (i + 1) + '. ' + stamp(e.at) + ' · ' + e.kind + ' · ' + (String(e.why || '').replace(/\s+/g, ' ').trim() || '(no description)'));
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

// docs/99-archive/2026-11-11-plan-handover-design.md §3: the 收工清單.
// What was queued (hooks/guard.js) and what the user chose to do by hand
// later, written when the task enters land — not only when the user comes
// back and types. `later` is the registry's own field since the 2026-11-12
// batch (§1); a record from before it still holds `later: ` notes, read first.
const LATER = /^later: /;
function landList(data) {
    const legacy = notesOf(data).filter((n) => LATER.test(n)).map((n) => n.replace(LATER, ''));
    const later = legacy.concat(laterOf(data).filter((l) => !legacy.includes(l)));
    // docs/90-agent/plans/2026-11-16-away-stuck-design.md §5: every stuck
    // entry, seen or not — land is where the user reads all of them at once.
    return { queued: queuedOf(data), later, stuck: stuckOf(data) };
}

// One line whatever the why or run held: a newline here would put a live
// line into a file the user runs.
const oneLine = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const stuckLine = (e) => oneLine(e.why) + ' · ' + (oneLine(e.run) || '—');

// The entries a queued.sh already holds, read back from queuedScript's lines.
// hooks/inject.js writes the file and clearAway then drops `stopped`, while the
// handover keeps queueing: the file is the only copy of what came before.
function queuedIn(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return []; }
    const out = [];
    let e = null;
    for (const line of text.split('\n')) {
        const head = /^# \d+\. (\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d) · (\S+) · (.*)$/.exec(line);
        if (head) {
            e = { kind: head[6], at: new Date(+head[1], head[2] - 1, +head[3], +head[4], +head[5]).getTime(), queued: true, lines: [] };
            if (head[7] !== '(no description)') e.why = head[7];
            out.push(e);
        } else if (!e || !line.startsWith('#')) {
            e = null;
        } else if (!e.lines.length && /^# {4}cwd: /.test(line)) {
            const m = /^# {4}cwd: (.*?)(?: {3}HEAD then ([^\s,]+).*)?$/.exec(line);
            e.cwd = m[1];
            if (m[2]) e.head = m[2];
        } else {
            e.lines.push(line.replace(/^# ?/, ''));
        }
    }
    return out.map(({ lines, ...entry }) => {
        const lead = entry.cwd ? 'cd ' + JSON.stringify(entry.cwd) + ' && ' : '';
        if (lead && lines[0] && lines[0].startsWith(lead)) lines[0] = lines[0].slice(lead.length);
        return Object.assign(entry, { command: lines.join('\n') });
    });
}

function writeLandList(file, data, headOf) {
    const list = landList(data);
    const key = (e) => [stamp(e.at), e.kind, e.cwd || '', e.command].join('\0');
    const fresh = new Set(list.queued.map(key));
    list.queued = queuedIn(file).filter((e) => !fresh.has(key(e))).concat(list.queued);
    if (!list.queued.length && !list.later.length && !list.stuck.length) return null;
    const later = list.later.length
        ? ['', '# 晚點親手做（hands，已記 TODO）:'].concat(list.later.map((l, i) => '# h' + (i + 1) + '. ' + l)).join('\n') + '\n'
        : '';
    // Rebuilt from the record every time; the blank line ahead of it is what
    // keeps queuedIn from reading it back as the last queued entry's command.
    const stuck = list.stuck.length
        ? ['', '# 交棒中卡住過（stuck）:'].concat(list.stuck.map((e, i) => '# s' + (i + 1) + '. ' + stuckLine(e))).join('\n') + '\n'
        : '';
    fs.mkdirSync(path.dirname(file), { recursive: true });
    // A list of later notes alone is not "0 command(s) queued while you were away".
    fs.writeFileSync(file, (list.queued.length ? queuedScript(list.queued, headOf) : '#!/usr/bin/env bash\n') + later + stuck);
    return list;
}

function landLines(file, list) {
    if (!list) return '收工清單：沒有排隊的動作';
    const stuck = Array.isArray(list.stuck) ? list.stuck : [];
    const out = ['收工清單：' + file.replace(/\\/g, '/') + '（' + list.queued.length + ' 條排隊、' + list.later.length + ' 條親手做'
        + (stuck.length ? '、' + stuck.length + ' 筆卡住' : '') + '）— land 的報告逐條列出：'];
    list.queued.forEach((e, i) => out.push('  ' + (i + 1) + '. ' + e.kind + ' · ' + String(e.command).split('\n')[0]));
    list.later.forEach((l, i) => out.push('  h' + (i + 1) + '. ' + l));
    stuck.forEach((e, i) => out.push('  s' + (i + 1) + '. ' + stuckLine(e)));
    return out.join('\n');
}

module.exports = { queuedOf, queuedScript, queuedLine, landList, writeLandList, landLines };
