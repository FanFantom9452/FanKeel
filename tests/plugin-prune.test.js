'use strict';

// plugin-1 (docs/90-agent/todo/plugin-1.md): the cache under
// <config>/plugins/cache/fankeel/fankeel had grown to 172 version folders,
// every one of them read by recursive greps and Defender scans. Pruning keeps
// the installed version and every version a live session still runs from, and
// nothing else. The live check is what these tests pin: take it away and the
// gone session's 0.4.0 survives, or the live sessions' 0.2.0 and 0.3.0 go.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { prune, installedVersions, liveVersions } = require('../scripts/plugin-prune.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'plugin-prune.js');
const LIVE_A = 'aaaaaaaa-0000-4000-8000-000000000001';
const LIVE_B = 'bbbbbbbb-0000-4000-8000-000000000002';
const GONE = 'cccccccc-0000-4000-8000-000000000003';
const VERSIONS = ['0.1.0', '0.2.0', '0.3.0', '0.4.0', '0.5.0'];

// Five version folders: 0.5.0 installed, 0.2.0 and 0.3.0 run by live
// sessions, 0.4.0 by a session whose process is gone, 0.1.0 by nobody.
function machine() {
    const cfg = tmp('fankeel-prune-cfg-');
    const root = tmp('fankeel-prune-root-');
    const cache = path.join(cfg, 'plugins', 'cache', 'fankeel', 'fankeel');
    for (const v of VERSIONS) {
        fs.mkdirSync(path.join(cache, v, 'hooks'), { recursive: true });
        fs.writeFileSync(path.join(cache, v, 'package.json'), JSON.stringify({ version: v }) + '\n');
    }
    fs.mkdirSync(path.join(cache, 'not-a-version'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'plugins', 'installed_plugins.json'), JSON.stringify({
        version: 2,
        plugins: { 'fankeel@fankeel': [{ scope: 'user', installPath: path.join(cache, '0.5.0'), version: '0.5.0' }] },
    }) + '\n');
    // Claude Code's own liveness files; this test's process is the running pid.
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'sessions', '101.json'), JSON.stringify({ sessionId: LIVE_A, pid: process.pid }) + '\n');
    fs.writeFileSync(path.join(cfg, 'sessions', '102.json'), JSON.stringify({ sessionId: LIVE_B, pid: process.pid }) + '\n');
    const sessions = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    const now = new Date().toISOString();
    for (const [id, version] of [[LIVE_A, '0.2.0'], [LIVE_B, '0.3.0'], [GONE, '0.4.0']]) {
        fs.writeFileSync(path.join(sessions, id + '.json'), JSON.stringify({
            task: 't', stage: 'build', active: true, version, configDir: cfg, started: now, updated: now,
        }) + '\n');
    }
    return { cfg, root, cache };
}

const left = (cache) => fs.readdirSync(cache).sort();

test('keeps the installed version and the two live sessions\' versions, removes the rest', () => {
    const { cfg, root, cache } = machine();
    const out = prune({ configDir: cfg, roots: [root] });
    assert.equal(out.ok, true);
    assert.deepEqual(left(cache), ['0.2.0', '0.3.0', '0.5.0', 'not-a-version']);
    assert.deepEqual(out.removed, ['0.1.0', '0.4.0']);
    assert.deepEqual(out.kept, ['0.2.0', '0.3.0', '0.5.0']);
    assert.match(out.text, /0\.2\.0 \(live: aaaaaaaa\)/);
    assert.match(out.text, /0\.5\.0 \(installed\)/);
});

test('a session whose process is gone does not keep its version, however fresh its entry', () => {
    const { cfg, root } = machine();
    const { live, seen } = liveVersions([root], cfg, Date.now());
    assert.deepEqual([...live.keys()].sort(), ['0.2.0', '0.3.0']);
    assert.deepEqual(live.get('0.2.0'), ['aaaaaaaa']);
    assert.equal(seen.size, 3);
});

test('where the liveness scan cannot be read, an entry that is not stale keeps its version', () => {
    const { cfg, root, cache } = machine();
    const elsewhere = tmp('fankeel-prune-other-cfg-');
    const sessions = path.join(root, '.fankeel', 'sessions');
    const old = new Date(Date.now() - 13 * 60 * 60 * 1000).toISOString();
    fs.writeFileSync(path.join(sessions, 'dddddddd-0000-4000-8000-000000000004.json'), JSON.stringify({
        task: 't', active: true, version: '0.1.0', configDir: elsewhere, updated: new Date().toISOString(),
    }) + '\n');
    fs.writeFileSync(path.join(sessions, 'eeeeeeee-0000-4000-8000-000000000005.json'), JSON.stringify({
        task: 't', active: true, version: '0.4.0', configDir: elsewhere, updated: old,
    }) + '\n');
    prune({ configDir: cfg, roots: [root] });
    assert.deepEqual(left(cache), ['0.1.0', '0.2.0', '0.3.0', '0.5.0', 'not-a-version']);
});

test('--dry-run removes nothing and says what it would remove', () => {
    const { cfg, root, cache } = machine();
    const out = prune({ configDir: cfg, roots: [root], dryRun: true });
    assert.deepEqual(left(cache), VERSIONS.concat('not-a-version'));
    assert.match(out.text, /would remove 2 — 0\.1\.0, 0\.4\.0/);
});

test('with no installed version and no --keep it refuses and removes nothing', () => {
    const { cfg, root, cache } = machine();
    fs.rmSync(path.join(cfg, 'plugins', 'installed_plugins.json'));
    assert.deepEqual(installedVersions(cfg), []);
    const out = prune({ configDir: cfg, roots: [root] });
    assert.equal(out.ok, false);
    assert.deepEqual(left(cache), VERSIONS.concat('not-a-version'));
    const kept = prune({ configDir: cfg, roots: [root], keep: '0.1.0' });
    assert.equal(kept.ok, true);
    assert.deepEqual(left(cache), ['0.1.0', '0.2.0', '0.3.0', 'not-a-version']);
});

test('the CLI prunes with --config-dir and --root, and a bad flag exits 2', () => {
    const { cfg, root, cache } = machine();
    const out = execFileSync(process.execPath, [SCRIPT, '--config-dir', cfg, '--root', root], { encoding: 'utf8' });
    assert.match(out, /removed 2 — 0\.1\.0, 0\.4\.0/);
    assert.deepEqual(left(cache), ['0.2.0', '0.3.0', '0.5.0', 'not-a-version']);
    const bad = spawnSync(process.execPath, [SCRIPT, '--bogus'], { encoding: 'utf8' });
    assert.equal(bad.status, 2);
    assert.match(bad.stderr, /usage: plugin-prune\.js/);
});
