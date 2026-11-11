'use strict';
// Minutes after --idle; 10 when the flag is absent or its value is not a number.
function idleMinutes(argv) {
    const i = argv.indexOf('--idle');
    const n = i >= 0 ? Number(argv[i + 1]) : NaN;
    return Number.isNaN(n) ? 10 : n;
}
module.exports = { idleMinutes };
