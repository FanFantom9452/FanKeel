'use strict';
// test-26 (docs/90-agent/todo/test-26.md): the spawns that only set up a
// scene moved in-process, so whether a CLI is still started as a real process
// somewhere is checked here rather than left to chance. A CLI is a
// scripts/*.js carrying `require.main === module`. It has a real-process test
// when some tests/*.test.js starts it with process.execPath: the script's
// path, or a name bound to that path, inside the call. UNSPAWNED is every CLI
// that had none at 20fa06391; it may only shrink.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const UNSPAWNED = [
    'ctx.js', 'docs-move.js', 'docs-moved.js', 'drive.js', 'escape-scan.js', 'fanout.js', 'gate-check.js',
    'input-check.js', 'limits-series.js', 'limits.js', 'memory-check.js', 'phone.js', 'profile-table.js',
    'residue.js', 'seen.js', 'slow-tag.js', 'spend.js', 'stage-registry.js', 'tmp-clean.js', 'version.js', 'weekly.js',
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SITE = /\b(?:spawnSync|spawn|execFileSync|execFile|fork)\s*\(/g;

// Whether `text` starts scripts/<cli> as a process: a spawn call whose own
// text, up to its `);` or a blank line and at most 400 characters, holds
// process.execPath and either the path or a name assigned from it.
function spawns(cli, text) {
    if (!text.includes(cli)) return false;
    const lit = "['\"`]scripts['\"`]\\s*,\\s*['\"`]" + esc(cli) + "['\"`]|scripts/" + esc(cli) + '(?![\\w.])';
    const names = [...text.matchAll(new RegExp('(\\w+)\\s*=\\s*[^;\\n]*?(?:' + lit + ')', 'g'))].map((m) => m[1]);
    const named = new RegExp('(?:' + lit + ')' + (names.length ? '|\\b(?:' + names.map(esc).join('|') + ')\\b' : ''));
    for (const m of text.matchAll(SITE)) {
        const call = text.slice(m.index, m.index + 400).split(/\)\s*;|\n\s*\n/)[0];
        if (/process\.execPath/.test(call) && named.test(call)) return true;
    }
    return false;
}

// Every CLI under scripts/, with the test files that start it as a process.
function census() {
    const dir = path.join(ROOT, 'scripts');
    const clis = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && /require\.main === module/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
    const tests = fs.readdirSync(path.join(ROOT, 'tests')).filter((f) => f.endsWith('.test.js'))
        .map((f) => [f, fs.readFileSync(path.join(ROOT, 'tests', f), 'utf8')]);
    return Object.fromEntries(clis.map((c) => [c, tests.filter(([, t]) => spawns(c, t)).map(([f]) => f)]));
}

test('spawns sees a real start through the path or a name bound to it, and not an in-process call', () => {
    const bound = "const SCRIPT = path.join(__dirname, '..', 'scripts', 'why.js');\nconst r = spawnSync(process.execPath, [SCRIPT, 'x'], { encoding: 'utf8' });\n";
    assert.equal(spawns('why.js', bound), true);
    assert.equal(spawns('why.js', "execFileSync(process.execPath, ['scripts/why.js', 'x']);\n"), true);
    const inProcess = "const SCRIPT = path.join(__dirname, '..', 'scripts', 'why.js');\nconst src = fs.readFileSync(SCRIPT, 'utf8');\nmain(['x']);\nspawnSync('git', ['log']);\n";
    assert.equal(spawns('why.js', inProcess), false);
    assert.equal(spawns('why.js', "spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'whyx.js')]);\n"), false);
    assert.equal(spawns('why.js', "spawnSync(process.execPath, ['scripts/why.json']);\n"), false);
});

test('every CLI off UNSPAWNED is started as a real process by some test, and every CLI on it still is not', () => {
    const byCli = census();
    const lost = Object.keys(byCli).filter((c) => !byCli[c].length && !UNSPAWNED.includes(c));
    assert.deepEqual(lost, [], 'no test starts these as a process any more; keep one real-process contract test each: ' + lost.join(', '));
    const gained = UNSPAWNED.filter((c) => byCli[c] && byCli[c].length);
    assert.deepEqual(gained, [], 'these now have a real-process test; take them off UNSPAWNED: ' + gained.join(', '));
    const gone = UNSPAWNED.filter((c) => !(c in byCli));
    assert.deepEqual(gone, [], 'no longer a CLI under scripts/; take them off UNSPAWNED: ' + gone.join(', '));
});

test('the five files test-26 moved in-process each still start their CLI as a process', () => {
    const byCli = census();
    for (const [cli, file] of [['tune.js', 'tune.test.js'], ['wait.js', 'wait.test.js'], ['bench.js', 'drift.test.js'], ['eval.js', 'eval.test.js'], ['why.js', 'why.test.js']]) {
        assert.ok(byCli[cli].includes(file), file + ' no longer starts scripts/' + cli + ' as a process');
    }
});
