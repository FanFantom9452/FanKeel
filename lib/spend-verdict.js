'use strict';
// spend-6: whether two weeks' 1h cache write shares can be compared. A share is
// a ratio over that week's total, so it only means something against another
// when the weeks did a similar amount of the same kind of work. 2026-10-27 and
// 2026-11-03 measured 28% -> 18% -> 15% over 4307 -> 475 -> 89 sessions and
// could attribute none of it. The gates here are for that one line: installing
// fankeel raises the subagent share by itself (59% -> 73% in the 2026-11-18
// before-after judgement §7), so the grouped rows of lib/compare.js's table
// are never held to them.
const MAX_SESSION_RATIO = 2;
const MAX_AGENT_SHARE_GAP = 0.10;

function verdict(before, after) {
    const reasons = [];
    if (!before.sessions) reasons.push('before range has no sessions');
    if (!after.sessions) reasons.push('after range has no sessions');
    if (before.sessions && !before.usd) reasons.push('before range has no spend');
    if (after.sessions && !after.usd) reasons.push('after range has no spend');
    if (!reasons.length) {
        const hi = Math.max(before.sessions, after.sessions);
        const lo = Math.min(before.sessions, after.sessions);
        if (hi / lo > MAX_SESSION_RATIO) reasons.push('sessions ' + before.sessions + ' vs ' + after.sessions + ' differ by more than ' + MAX_SESSION_RATIO + 'x');
        if (Math.abs(before.agentShare - after.agentShare) > MAX_AGENT_SHARE_GAP) {
            reasons.push('subagent share ' + Math.round(before.agentShare * 100) + '% vs ' + Math.round(after.agentShare * 100) + '% differs by more than ' + Math.round(MAX_AGENT_SHARE_GAP * 100) + ' points'
                + ' — this gate is for the 1h cache write share line only; installing fankeel raises the subagent share, so the grouped rows do not use it');
        }
    }
    if (reasons.length) return { measurable: false, reasons, dropPoints: null };
    return { measurable: true, reasons: [], dropPoints: Math.round((before.write1hShare - after.write1hShare) * 100) };
}

const pct = (x) => Math.round(x * 100) + '%';

function format(v, before, after) {
    if (!v.measurable) return 'verdict: cannot be measured — ' + v.reasons.join('; ');
    return 'verdict: measurable, 1h cache write share ' + pct(before.write1hShare) + ' -> ' + pct(after.write1hShare) + ' (' + v.dropPoints + ' points)';
}

module.exports = { verdict, format };
