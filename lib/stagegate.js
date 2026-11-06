'use strict';

// The gate as hooks/gate.js reads it (:347): readGate with the next stage, the
// route and the pause, floor, TODO-id and patrol rules. scripts/await.js and
// scripts/gate-check.js read it here, so neither passes a gate the hook then
// refuses (TODO await 等 gate 過檢查才交接).
const { nextStage, normaliseRoute, FULL_ROUTE } = require('./stages.js');
const { readGate, patrolEntries } = require('./handoff.js');

function stageGate(root, mine, file) {
    const todo = require('./plain.js').todoIds(root);
    const gate = readGate(file, nextStage(mine.stage, mine.route), normaliseRoute(mine.route) || FULL_ROUTE,
        { pause: true, floor: mine.floor, ids: todo.ids, patrol: patrolEntries(root, mine) });
    return { gate, warning: todo.warning || null };
}

module.exports = { stageGate };
