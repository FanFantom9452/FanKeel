'use strict';
// lib/filetimes.js: a node --test reporter (test-19). node --test runs a file's
// tests one after another, so the sum of a file's top-level test durations is
// that file's time in the run — what decides the whole suite's wall-clock,
// since the run ends when its longest file does. Writes one JSON object,
// { <file>: ms }, to its --test-reporter-destination when the run ends.
// lib/suite.js runSuite loads it by file URL beside the tap reporter.
module.exports = async function* fileTimes(source) {
    const per = {};
    for await (const ev of source) {
        if (ev.type !== 'test:pass' && ev.type !== 'test:fail') continue;
        const d = ev.data || {};
        if (d.nesting !== 0 || !d.file) continue;
        per[d.file] = (per[d.file] || 0) + ((d.details && d.details.duration_ms) || 0);
    }
    yield JSON.stringify(per) + '\n';
};
