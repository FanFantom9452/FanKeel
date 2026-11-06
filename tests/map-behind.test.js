'use strict';
// lib/map.js mapBehind: how far .fankeel/map.md's `generated at HEAD` is
// behind the repository's HEAD, shown by orient and acted on by survey.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { mapBehind, mapBehindLines, MAP_BEHIND_MAX } = require('../lib/map.js');

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' }).trim();

function repoWithMap(commitsAfterMap) {
    const root = tmp('fankeel-map-behind-');
    git(root, 'init', '-q');
    fs.writeFileSync(path.join(root, 'a.txt'), '0');
    git(root, 'add', '-A');
    git(root, 'commit', '-q', '-m', 'first');
    const hash = git(root, 'rev-parse', '--short', 'HEAD');
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'map.md'), '# map\n\ngenerated at HEAD ' + hash + '\n');
    for (let i = 1; i <= commitsAfterMap; i++) {
        fs.writeFileSync(path.join(root, 'a.txt'), String(i));
        git(root, 'commit', '-q', '-am', 'change ' + i);
    }
    return { root, hash };
}

test('mapBehind counts and lists the commits after the map\'s HEAD', () => {
    const { root, hash } = repoWithMap(3);
    const b = mapBehind(root);
    assert.equal(b.hash, hash);
    assert.equal(b.count, 3);
    assert.equal(b.log.length, 3);
    assert.match(b.log[0], /change 3$/);
});

test('mapBehind is null with no map, an unreadable hash, or no repository', () => {
    const bare = tmp('fankeel-map-behind-none-');
    assert.equal(mapBehind(bare), null);
    const { root } = repoWithMap(0);
    fs.writeFileSync(path.join(root, '.fankeel', 'map.md'), 'generated at HEAD deadbee\n');
    assert.equal(mapBehind(root), null);
});

test('mapBehindLines is empty at HEAD and names the count and the commits when behind', () => {
    assert.deepEqual(mapBehindLines(repoWithMap(0).root), []);
    const lines = mapBehindLines(repoWithMap(2).root);
    assert.match(lines[0], /^map: generated at HEAD [0-9a-f]+, 2 commits behind HEAD$/);
    assert.equal(lines.length, 3);
});

test('mapBehindLines past MAP_BEHIND_MAX says survey rebuilds it, and caps the listed commits', () => {
    const lines = mapBehindLines(repoWithMap(MAP_BEHIND_MAX + 2).root);
    assert.match(lines[0], new RegExp((MAP_BEHIND_MAX + 2) + ' commits behind HEAD'));
    assert.ok(lines.some((l) => /survey rebuilds/.test(l)));
    assert.ok(lines.some((l) => /and 7 more/.test(l)));
});

test('orient prints the map line when behind, nothing when level', () => {
    const run = (root) => execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'orient.js'), '--root', root], { encoding: 'utf8' });
    assert.match(run(repoWithMap(2).root), /^map: generated at HEAD [0-9a-f]+, 2 commits behind HEAD$/m);
    assert.doesNotMatch(run(repoWithMap(0).root), /^map: /m);
});
