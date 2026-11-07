'use strict';
// A ceiling for a "no gather() behind it" timing check that means 200 ms on an
// idle machine and no more than a plain request on the same server has stretched
// to when the suite runs files in parallel. A route that scans (hundreds of ms
// beside a control of a few) still fails; a loaded runner that slows every
// request alike does not. Measured 2026-11-07: the same pair that takes under
// 200 ms alone took 336-1334 ms inside `npm test`.
const http = require('node:http');

const SOLO_CEILING_MS = 200;
const FACTOR = 25;

const roundTrip = (url) => new Promise((resolve, reject) => {
    http.get(url, { agent: false }, (res) => {
        res.resume();
        res.on('end', resolve);
    }).on('error', reject);
});

// Two 404 round trips to `base`, timed after one that is not. The warm-up is
// the cold first request; the two timed ones are the machine's speed right now.
async function control(base) {
    const url = base + 'station/timing-control-none';
    await roundTrip(url);
    const t0 = performance.now();
    await roundTrip(url);
    await roundTrip(url);
    return performance.now() - t0;
}

const ceilingFor = (controlMs) => Math.max(SOLO_CEILING_MS, FACTOR * controlMs);

module.exports = { control, ceilingFor, SOLO_CEILING_MS, FACTOR };
