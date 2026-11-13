'use strict';
// The one place fankeel writes what belongs to this machine and to no
// project: docs/90-agent/plans/2026-11-14-browser-recorder-design.md §3.
// It sits with Claude, `<config dir>/fankeel/`, so it moves when
// CLAUDE_CONFIG_DIR does; the machine profile's `local.dir` points it
// anywhere else. Nothing here writes: each caller makes the directory it uses.
const os = require('node:os');
const path = require('node:path');
const profile = require('./profile.js');

// env: where CLAUDE_CONFIG_DIR and the home directory are read (process.env
// when omitted). from: 'local.dir' when the machine profile names the place,
// 'config' when it is the config dir's own fankeel/.
function localWhere(env) {
    const configDir = profile.configDirOf(env || process.env) || path.join(os.homedir(), '.claude');
    const set = profile.read(null, configDir).values['local.dir'];
    if (set) return { dir: set, from: 'local.dir' };
    return { dir: path.join(configDir, 'fankeel'), from: 'config' };
}

function localDir(...sub) {
    return path.join(localWhere().dir, ...sub);
}

module.exports = { localDir, localWhere };
