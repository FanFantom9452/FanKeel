'use strict';
// Claude Code's own directory name for a project: every character that is not
// a letter or a digit becomes `-` (read off ~/.claude/projects on 2026-09-24,
// where `_` and `.` are replaced too). An absolute path of either OS is taken
// as written, so a Windows path gives the same slug on a Linux machine.
const path = require('node:path');

function projectSlug(abs) {
    const given = String(abs);
    const absolute = /^([A-Za-z]:[\\/]|[\\/])/.test(given) ? given : path.resolve(given);
    return absolute.replace(/[^A-Za-z0-9]/g, '-');
}

module.exports = { projectSlug };
