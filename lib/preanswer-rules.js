'use strict';

// The profile key `preanswer.rules`: the user's own allow and stop lines for
// the four hard stops lib/guard.js raises while a task's gates are
// pre-answered (docs/03-decisions/2026-11-03-preanswered-gate.md). One rule is
//   allow|stop <push|delete|merge|launch> <JavaScript regular expression>
// kept as that one line. `allow` excuses a command segment the built-in
// pattern of that kind caught; `stop` adds a pattern that asks even where the
// built-in one would not. The regular expression is case-insensitive.
// Editing `preanswer.rules`, `land.integration` or `land.push` is a fifth, fixed hard stop while pre-answered
// (lib/guard.js HARD_STOPS.rules): no kind here can name it, no `allow` excuses it.

const KINDS = ['push', 'delete', 'merge', 'launch'];
const RULE_MAX = 200;
const RULES_MAX = 30;
const RULE = /^(allow|stop)\s+(push|delete|merge|launch)\s+(\S.*)$/;

function parseRule(text) {
    const s = String(text).trim();
    const bad = { error: 'a rule is "allow|stop <' + KINDS.join('|') + '> <regex>", one line of at most ' + RULE_MAX + ' characters' };
    if (!s || /[\r\n]/.test(s) || [...s].length > RULE_MAX) return bad;
    const m = RULE.exec(s);
    if (!m) return bad;
    let re;
    try { re = new RegExp(m[3], 'i'); } catch (e) { return { error: 'the regex does not compile: ' + m[3] }; }
    return { action: m[1], kind: m[2], pattern: m[3], re, text: m[1] + ' ' + m[2] + ' ' + m[3] };
}

// Typed as lines (`task.js profile set`) or read back as the array `write` stored.
function parseList(raw) {
    const lines = (Array.isArray(raw) ? raw : String(raw).split(/\r?\n/)).map((l) => String(l).trim()).filter(Boolean);
    if (!lines.length || lines.length > RULES_MAX) {
        return { error: 'preanswer.rules is 1 to ' + RULES_MAX + ' lines, each "allow|stop <' + KINDS.join('|') + '> <regex>"' };
    }
    const value = [];
    for (const line of lines) {
        const r = parseRule(line);
        if (r.error) return { error: 'preanswer.rules: ' + r.error + ' — ' + line };
        value.push(r.text);
    }
    return { value };
}

function compile(list) {
    const out = { allow: {}, stop: {} };
    for (const k of KINDS) { out.allow[k] = []; out.stop[k] = []; }
    for (const line of Array.isArray(list) ? list : []) {
        const r = parseRule(line);
        if (!r.error) out[r.action][r.kind].push(r.re);
    }
    return out;
}

function effectiveLines(list) {
    const lines = ['  pre-answer hard stops (built in): ' + KINDS.join(', ')];
    const mine = Array.isArray(list) ? list : [];
    if (mine.length) lines.push('  your rules (preanswer.rules):', ...mine.map((l) => '    ' + l));
    return lines;
}

module.exports = { KINDS, parseRule, parseList, compile, effectiveLines };
