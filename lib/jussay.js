'use strict';
// Whether this computer has JUSSAY, the speech-to-text the phone's mic needs
// (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §13). How JUSSAY
// installs is not settled (docs/90-agent/todo/station-ui-22.md), so the check is
// the narrowest one an install can meet: JUSSAY_HOME naming a path that exists,
// or a `jussay` executable in a PATH directory. scripts/station.js puts the
// answer on /station/phone.json (read every 2 s) and /station/mobile.json
// (every 5 s), so it is remembered for TTL rather than looked up per read.
const fs = require('node:fs');
const path = require('node:path');

const TTL = 60e3;
let memo = null;

function detect(env = process.env, exists = fs.existsSync, platform = process.platform) {
    const home = env.JUSSAY_HOME;
    if (home && exists(home)) return { installed: true, at: home };
    const win = platform === 'win32';
    const names = win ? ['jussay.exe', 'jussay.cmd', 'jussay.bat'] : ['jussay'];
    const join = win ? path.win32.join : path.posix.join;
    const dirs = String(env.PATH || env.Path || '').split(win ? ';' : ':').filter(Boolean);
    for (const d of dirs) {
        for (const n of names) {
            const p = join(d, n);
            if (exists(p)) return { installed: true, at: p };
        }
    }
    return { installed: false, at: null };
}

// true or false; null when the check itself threw, so the phone can say it cannot tell
// instead of saying JUSSAY is missing. A null is not remembered: 重新偵測 JUSSAY looks again.
function installed(now = Date.now(), look = detect) {
    if (memo && now - memo.at < TTL) return memo.value;
    let value;
    try { value = Boolean(look().installed); } catch { value = null; }
    memo = value === null ? null : { at: now, value };
    return value;
}

function forget() { memo = null; }

module.exports = { TTL, detect, installed, forget };
