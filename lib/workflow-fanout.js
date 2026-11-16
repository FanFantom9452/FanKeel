'use strict';

// dispatch.workflow (docs/90-agent/plans/2026-11-16-dispatch-workflow-design.md §3,
// which named it lib/fanout.js before that name turned out to be the git-walk
// worker lib/tracked.js spawns): the reader fan-out a stage agent or a judge
// would have sent as Agent calls, written as the text of a Workflow script for
// the session holding the Workflow tool to open by `scriptPath`, the shape
// lib/plantasks.js's `workflowScript` gives a build group. The host takes no
// concurrency per call (its own cap is min(16, CPU - 2)), so the script cuts
// the items into batches of `inflight` and awaits each batch whole.

// The body of every generated script: a function here so a test can run it
// under a stub `agent`, carried into the script by `toString()`, so it closes
// over nothing. Plain Promise.all, because `agent` is the one host global this
// repository has run a script with. A failed or empty agent is `result: null`,
// never dropped, and `log`, where the host has one, names which.
async function fanRun(ITEMS, SIZE, agent, log) {
    const out = [];
    for (let at = 0; at < ITEMS.length; at += SIZE) {
        const batch = ITEMS.slice(at, at + SIZE);
        const got = await Promise.all(batch.map(async (it) => {
            const opts = Object.assign({ label: it.label, phase: it.phase, agentType: it.agentType, model: it.model }, it.effort ? { effort: it.effort } : {});
            try {
                const r = await agent(it.prompt, opts);
                return r == null ? null : r;
            } catch (e) {
                return null;
            }
        }));
        batch.forEach((it, i) => out.push({ label: it.label, result: got[i] }));
    }
    const lost = out.filter((r) => r.result === null).map((r) => r.label);
    if (lost.length && log) log('no result from: ' + lost.join(', '));
    return out;
}

// `items` is `[{ label, prompt, agentType, model, effort? }]`. Every item names
// its model for the reason workflowScript refuses a task without one: a
// Workflow agent that names none inherits the main session's. The meta line
// is JSON because the host reads it as a pure literal.
function fanoutScript(items, opts) {
    const o = opts || {};
    if (!Array.isArray(items) || !items.length) throw new Error('fanout: no items — give a JSON array of { label, prompt, agentType, model }');
    const size = o.inflight === 'unlimited' || o.inflight === Infinity ? Infinity : Number(o.inflight);
    if (size !== Infinity && !(Number.isInteger(size) && size >= 1)) throw new Error('fanout: inflight is a whole number from 1, or unlimited, got ' + o.inflight);
    const label = (it, i) => (it && typeof it.label === 'string' && it.label) || '#' + (i + 1);
    const unnamed = items.map((it, i) => (it && it.model ? null : label(it, i))).filter(Boolean);
    if (unnamed.length) throw new Error('fanout: no model on ' + unnamed.join(', ') + ': a Workflow agent that names none inherits the session\'s');
    const bare = items.map((it, i) => (typeof it.prompt === 'string' && it.prompt && typeof it.agentType === 'string' && it.agentType ? null : label(it, i))).filter(Boolean);
    if (bare.length) throw new Error('fanout: no prompt or agentType on ' + bare.join(', '));
    const phase = o.phase || 'Read';
    const list = items.map((it, i) => Object.assign({ label: label(it, i), prompt: it.prompt, agentType: it.agentType, model: String(it.model), phase }, it.effort ? { effort: String(it.effort) } : {}));
    const meta = { name: o.name || 'fankeel-fanout', description: o.description || 'fan-out of ' + list.length + ' agents', phases: [{ title: phase }] };
    return [
        'export const meta = ' + JSON.stringify(meta) + ';',
        '',
        'const ITEMS = ' + JSON.stringify(list, null, 2) + ';',
        'const SIZE = ' + (size === Infinity ? 'Infinity' : String(size)) + ';',
        '',
        'return await (' + fanRun.toString() + ')(ITEMS, SIZE, agent, typeof log === \'function\' ? log : null);',
        '',
    ].join('\n');
}

module.exports = { fanoutScript, fanRun };
