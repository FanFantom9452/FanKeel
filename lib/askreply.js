'use strict';

// judge-12 (docs/90-agent/judgements/2026-11-11-agent-token-cost.md, the
// survey of task-20261111T020658): 8 of 11 judgements filed after 2026-10-28
// were reported without the block skills/fankeel-ask/SKILL.md ## Output asks
// for. `judge.js record` prints it under a `reply:` line; this says which of
// its lines the turn's last message lacks, or null.

const fs = require('node:fs');

function resultText(c) {
    if (typeof c.content === 'string') return c.content;
    if (Array.isArray(c.content)) return c.content.filter((x) => x && x.type === 'text').map((x) => x.text).join('\n');
    return '';
}

const FILED = (r) => /^reply:\r?$/m.test(r) && r.includes('judgement filed: ');

// A record that asks a person (`questions:`) and has no `decision:` after it
// yet: carried into the next turn, so the block is asked for in the turn the
// decision lands — and in no other.
function openRecord(results) {
    for (let i = results.length - 1; i >= 0; i--) {
        if (!FILED(results[i])) continue;
        if (!/^questions: /m.test(results[i])) return null;
        return results.slice(i + 1).some((r) => /^decision: /m.test(r)) ? null : results[i];
    }
    return null;
}

// The tool results since the turn opened, oldest first. A turn opens at a
// typed prompt or after the Stop hook ran (its `stop_hook_summary` system
// line); an isMeta line (a loaded skill, a reminder) is inside the turn.
function turnResults(lines) {
    let out = [];
    const reset = () => { const open = openRecord(out); out = open ? [open] : []; };
    for (const line of lines) {
        let e;
        try { e = JSON.parse(line); } catch (err) { continue; }
        if (!e) continue;
        if (e.type === 'system' && e.subtype === 'stop_hook_summary') { reset(); continue; }
        if (e.type !== 'user' || !e.message || e.isMeta === true) continue;
        const content = e.message.content;
        if (typeof content === 'string') { reset(); continue; }
        if (!Array.isArray(content)) continue;
        const results = content.filter((c) => c && c.type === 'tool_result');
        if (!results.length) {
            if (content.some((c) => c && c.type === 'text')) reset();
            continue;
        }
        for (const c of results) out.push(resultText(c));
    }
    return out;
}

function askReplyReason(transcriptPath, lastMessage) {
    let text;
    try { text = fs.readFileSync(transcriptPath, 'utf8'); } catch (e) { return null; }
    const results = turnResults(text.split('\n'));
    let at = -1;
    for (let i = results.length - 1; i >= 0; i--) {
        if (FILED(results[i])) { at = i; break; }
    }
    if (at < 0) return null;
    const out = results[at].replace(/\r/g, '');
    // A record that asks a person is reported after `judge.js answered` runs.
    if (/^questions: /m.test(out) && !results.slice(at + 1).some((r) => /^decision: /m.test(r))) return null;
    const block = out.slice(out.search(/^reply:$/m)).split('\n').slice(1);
    const fields = block.filter((l) => /^(judged|model|filed|html|station): /.test(l));
    const plainFirst = block.slice(fields.length).map((l) => l.trim()).find(Boolean);
    const said = String(lastMessage || '');
    const missing = fields.filter((l) => !said.includes(l));
    if (plainFirst && !said.includes(plainFirst)) missing.push(plainFirst);
    if (!/^accepted: \S/m.test(said)) missing.push('accepted: <what the stage now does differently, one line>');
    if (!missing.length) return null;
    return 'fankeel: this turn filed a judgement, and the reply lacks ' + missing.length
        + ' line(s) of the block `judge.js record` printed under reply:. Copy that block whole, then add one accepted: line'
        + ' (skills/fankeel-ask/SKILL.md ## Output). Missing: '
        + missing.map((l) => JSON.stringify(l.length > 120 ? l.slice(0, 120) + '…' : l)).join(', ');
}

module.exports = { askReplyReason };
