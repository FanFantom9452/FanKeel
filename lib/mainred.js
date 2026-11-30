'use strict';
// suite-12 goal 3 (docs/90-agent/records/2026-11-28-land-test-gaps.md): how many
// tests are red on main, read from the newest base run any task recorded —
// suite.js --baseline runs the whole suite at the task's base, which is main
// when the task started (lib/suite.js recordBaseline). A `mine@` base (HEAD less
// one session's commits) and a base run of only the files red here (`files`)
// do not speak for main and are passed over. `scripts/station.js main-red`
// prints it; lib/station.js puts it on the status JSON as `mainRed`.

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { readObject } = require('./json.js');
const { parseArgsOrExit } = require('./cli.js');
const { findStateRoot } = require('./registry.js');

// { red, tests, at, sha, task, current } for the newest whole-suite base run
// under <root>/.fankeel/build, or null with none. `current` is whether that sha
// is still HEAD of `root`, null where git cannot say.
function mainRed(root) {
    const build = path.join(root, '.fankeel', 'build');
    let names;
    try {
        names = fs.readdirSync(build);
    } catch (e) {
        return null;
    }
    let best = null;
    for (const task of names) {
        const rec = readObject(path.join(build, task, 'suite.json'));
        const b = rec && rec.baseline;
        if (!b || typeof b.sha !== 'string' || typeof b.at !== 'string' || typeof b.fail !== 'number') continue;
        if ((typeof b.base === 'string' && b.base.startsWith('mine@')) || Array.isArray(b.files)) continue;
        if (!best || b.at > best.at) {
            best = { red: b.fail, tests: Array.isArray(b.failed) ? b.failed : [], at: b.at, sha: b.sha, task };
        }
    }
    if (!best) return null;
    const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', windowsHide: true });
    const sha = head.status === 0 ? head.stdout.trim() : '';
    best.current = sha ? sha.startsWith(best.sha) || best.sha.startsWith(sha) : null;
    return best;
}

// The line `station.js main-red` prints for one root.
function mainRedLine(root) {
    const r = mainRed(root);
    if (!r) return 'main-red: no base run recorded under ' + path.join(root, '.fankeel', 'build');
    return 'main-red: ' + r.red + ' at ' + r.sha.slice(0, 8) + ' (' + r.task + ', ' + r.at + ')'
        + (r.current === false ? ' — main has moved since' : '');
}

// `station.js main-red [--root <dir>]...`: one line per root, the registry the
// command runs in when none is named. Reads files, starts and writes nothing.
function mainRedCli(argv) {
    const { values, positionals } = parseArgsOrExit('station main-red', argv, { root: { type: 'string', multiple: true } });
    if (positionals.length) {
        process.stderr.write('station main-red: unknown argument ' + positionals[0] + '\n');
        process.exit(2);
    }
    const roots = values.root && values.root.length ? values.root : [findStateRoot(process.cwd()) || process.cwd()];
    for (const r of roots) process.stdout.write(mainRedLine(path.resolve(r)) + '\n');
}

module.exports = { mainRed, mainRedLine, mainRedCli };
