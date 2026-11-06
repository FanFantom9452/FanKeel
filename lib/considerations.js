'use strict';
// A survey report's considerations row: what the task will run into that
// reading the code does not show. Hard-stop classes (guard denies), whether
// it runs while the user is away, and the paths a live neighbour holds.
// One row, three `key=value` fields separated by `;`.
const FIELDS = ['stops', 'away', 'neighbours'];
const ROW = /^\s*(?:[-*]\s*)?(?:considerations|考量點)\s*[:：]/i;

function considerationsProblem(report) {
    const text = String(report);
    const gate = text.search(/`{3}json gate/);
    const body = gate < 0 ? text : text.slice(0, gate);
    const line = body.split(/\r?\n/).find((l) => ROW.test(l));
    if (!line) return 'no considerations row — add `considerations: stops=<hard-stop classes or none>; away=<yes|no>; neighbours=<live neighbours\' paths or none>`';
    const missing = FIELDS.filter((k) => !new RegExp('\\b' + k + '\\s*[=:：]\\s*[^;；\\s]').test(line));
    return missing.length ? 'considerations row is missing a value for: ' + missing.join(', ') : null;
}

module.exports = { considerationsProblem, FIELDS };
