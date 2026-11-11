'use strict';

// Fixtures that drive `task.js stage` straight through the route stand in for
// the gate each stage would have asked: a stage move needs gateAnswered on the
// record (scripts/task.js cmdStage, docs/90-agent/plans/2026-11-11-plan-handover-design.md §3).
// Raw write, no lock: a test's own record, written between two commands.

const fs = require('node:fs');
const path = require('node:path');
const { findStateRoot } = require('../lib/registry.js');

function answerGate(dir, args, session) {
    const list = Array.isArray(args) ? args : [];
    if (list.length && list[0] !== 'stage') return false;
    const at = list.indexOf('--session');
    const id = session || (at >= 0 ? list[at + 1] : null);
    if (!id) return false;
    for (const root of [dir, findStateRoot(dir)]) {
        if (!root) continue;
        const file = path.join(root, '.fankeel', 'sessions', id + '.json');
        let data;
        try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { continue; }
        if (!data.stage) return false;
        data.gateAnswered = { stage: data.stage, at: new Date().toISOString() };
        fs.writeFileSync(file, JSON.stringify(data) + '\n');
        return true;
    }
    return false;
}

module.exports = { answerGate };
