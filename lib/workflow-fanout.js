'use strict';

// dispatch.workflow (docs/99-archive/2026-11-16-dispatch-workflow-design.md §3,
// which named it lib/fanout.js before that name turned out to be the git-walk
// worker lib/tracked.js spawns): the reader fan-out a stage agent or a judge
// would have sent as Agent calls, written as the text of a Workflow script for
// the session holding the Workflow tool to open by `scriptPath`, the shape
// lib/plantasks.js's `workflowScript` gives a build group. The host takes no
// concurrency per call (its own cap is min(16, CPU - 2)), so the script cuts
// the items into batches of `inflight` and awaits each batch whole.

// fanout-length (2026-11-29 todo-patrol §6): the items reach scripts/fanout.js
// as one Bash heredoc, and the Bash tool cuts a long command before the script
// runs. In task-20261129T020731 every `fanout.js write` call up to 7,129
// characters ran, six from 13,478 to 22,072 died with "unexpected EOF while
// looking for matching", and one of 41,628 with ENAMETOOLONG (Windows' 32,767
// limit). Measured in one session on 2026-11-29, with a Bash wrapper of about
// 652 characters; nothing in the repository reproduces the wrapper, and the
// real cut varies by session. Raw `bash -c` from node (the probe in
// tests/fanout-length.test.js) runs 8,187 characters and cuts at 8,188. Through
// the Bash tool that session ran 7,584 and cut 7,585. Inside `eval '...'`
// every single quote becomes '"'"', four characters more. PART_MAX therefore
// leaves a wide margin under MEASURED_MAX for a longer wrapper and for the
// command line in front of the items, so each `fanout.js add` call stays whole.
const MEASURED_MAX = 7584;
const PART_MAX = 6000;

function tooLongHint(chars) {
    return 'a Bash command over about ' + MEASURED_MAX + ' characters (measured in one session; the cut varies) may be cut before fanout.js reads it (this one read ' + chars
        + '); send the items in parts of at most ' + PART_MAX + ' characters with `fanout.js add`, then `fanout.js write --pending`'
        + ' (each single quote in them counts as 5)';
}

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

const labelOf = (it, i) => (it && typeof it.label === 'string' && it.label) || '#' + (i + 1);

// The rules every fan-out item meets, whichever form it is written in: an
// array, every item a prompt, an agentType and a model.
function checkItems(items) {
    if (!Array.isArray(items) || !items.length) throw new Error('fanout: no items — give a JSON array of { label, prompt, agentType, model }');
    const unnamed = items.map((it, i) => (it && it.model ? null : labelOf(it, i))).filter(Boolean);
    if (unnamed.length) throw new Error('fanout: no model on ' + unnamed.join(', ') + ': a Workflow agent that names none inherits the session\'s');
    const bare = items.map((it, i) => (typeof it.prompt === 'string' && it.prompt && typeof it.agentType === 'string' && it.agentType ? null : labelOf(it, i))).filter(Boolean);
    if (bare.length) throw new Error('fanout: no prompt or agentType on ' + bare.join(', '));
}

// `items` is `[{ label, prompt, agentType, model, effort? }]`. Every item names
// its model for the reason workflowScript refuses a task without one: a
// Workflow agent that names none inherits the main session's. The meta line
// is JSON because the host reads it as a pure literal.
function fanoutScript(items, opts) {
    const o = opts || {};
    checkItems(items);
    const size = o.inflight === 'unlimited' || o.inflight === Infinity ? Infinity : Number(o.inflight);
    if (size !== Infinity && !(Number.isInteger(size) && size >= 1)) throw new Error('fanout: inflight is a whole number from 1, or unlimited, got ' + o.inflight);
    const phase = o.phase || 'Read';
    const list = items.map((it, i) => Object.assign({ label: labelOf(it, i), prompt: it.prompt, agentType: it.agentType, model: String(it.model), phase }, it.effort ? { effort: String(it.effort) } : {}));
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

module.exports = { fanoutScript, fanRun, checkItems, tooLongHint, MEASURED_MAX, PART_MAX };
