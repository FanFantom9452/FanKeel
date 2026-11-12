'use strict';
// audit-7: the two --cap decisions scripts/bench.js makes, here so a test can
// count runs without a claude. `batch` runs a schedule's items while
// lib/bench.js's capStop allows; `calls` runs one item's claude calls while
// CALL_FLOOR or more of that item's own cap is left; `callStop` is the line
// one failed call stops them on.
const bench = require('./bench.js');

// Under this, a call would start with too little --max-budget-usd to finish a turn.
const CALL_FLOOR = 0.5;

// run(item, left) returns the run's row; its claudeUsd is what the run spent.
function batch(schedule, cap, run) {
    let spent = 0;
    let done = 0;
    for (const item of schedule) {
        const stop = bench.capStop(spent, cap, item, done, schedule.length);
        if (stop) return { spent, done, stop };
        const row = run(item, cap - spent);
        spent += Number(row && row.claudeUsd) || 0;
        done += 1;
    }
    return { spent, done, stop: null };
}

// call(i, left) returns an error string to stop on, or null to go on;
// spent() reads what the item has cost so far.
function calls(total, cap, spent, call) {
    for (let i = 0; i < total; i++) {
        const left = cap - spent();
        if (left < CALL_FLOOR) return 'capped: $' + spent().toFixed(2) + ' spent before call ' + (i + 1) + ' of ' + total;
        const failed = call(i, left);
        if (failed) return failed;
    }
    return null;
}

// One claude call's stop line: why it did not complete (lib/bench.js
// callError), numbered among the item's calls; null when it completed.
function callStop(i, total, r) {
    const failed = bench.callError(r);
    return failed ? 'call ' + (i + 1) + ' of ' + total + ': ' + failed : null;
}

module.exports = { batch, calls, callStop };
