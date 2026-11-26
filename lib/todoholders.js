'use strict';

const live = require('./live.js');
const registry = require('./registry.js');

// TODO ids that a session other than `selfId` has taken: a live one's linked
// ids (`task.js start --todo`), or any handed-off entry's, which waits for a
// pickup with no process. Liveness that cannot be measured counts nobody as
// live — a refusal over a guess is the wrong way round for a claim.
function todoHolders(root, selfId, configDir) {
    const held = {};
    try {
        const scans = new Map();
        const running = (dir) => {
            if (!dir) return null; // no config dir known: never scan a relative sessions/
            if (!scans.has(dir)) {
                try { scans.set(dir, live.runningIds(dir)); } catch (e) { scans.set(dir, null); }
            }
            return scans.get(dir);
        };
        for (const e of registry.readActive(root)) {
            if (selfId && e.sessionId === selfId) continue;
            const ids = registry.todosOf(e.data);
            if (!ids.length) continue;
            const dir = String(e.data.configDir || configDir || '');
            const set = running(dir);
            // A measured set that holds the id is live by fact, so no staleness
            // check applies; an unmeasured one never reaches here.
            if (!registry.handoffOf(e.data) && !(set && set.has(e.sessionId))) continue;
            const task = (typeof e.data.task === 'string' && e.data.task.trim()) || 'untitled';
            for (const id of ids) if (!(id in held)) held[id] = { sessionId: e.sessionId, task, handoff: !!registry.handoffOf(e.data) };
        }
    } catch (e) {
        // never throw: the caller is an entry path
    }
    return held;
}

module.exports = { todoHolders };
