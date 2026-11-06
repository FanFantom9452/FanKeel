'use strict';
// lib/considerations.js: a survey report owes one row naming the hard-stop
// classes the task will meet, whether it runs while the user is away, and the
// paths a live neighbour session holds (2026-11-05-slim-quality-away-stops-review.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { considerationsProblem } = require('../lib/considerations.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'survey.js');
const GOOD = 'class: bounded\nconsiderations: stops=delete,push; away=no; neighbours=lib/guard.js\nthen AskUserQuestion';

test('a report with the row and all three fields is clean', () => {
    assert.equal(considerationsProblem(GOOD), null);
    assert.equal(considerationsProblem('- 考量點: stops=none; away=yes; neighbours=none'), null);
});

test('a report with no row, or a row missing a field, is refused with the reason', () => {
    assert.match(considerationsProblem('class: bounded'), /no considerations row/);
    assert.match(considerationsProblem('considerations: stops=none; away=no'), /neighbours/);
    assert.match(considerationsProblem('considerations: stops=; away=no; neighbours=none'), /stops/);
});

test('a row below the gate block is not the report', () => {
    const text = 'class: bounded\n```json gate\n{}\n```\nconsiderations: stops=none; away=no; neighbours=none';
    assert.match(considerationsProblem(text), /no considerations row/);
});

test('survey.js prints the map line, and past MAP_BEHIND_MAX rebuilds map.md', () => {
    const { execFileSync } = require('node:child_process');
    const { MAP_BEHIND_MAX } = require('../lib/map.js');
    const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd, encoding: 'utf8' }).trim();
    const repo = (after) => {
        const root = tmp('fankeel-survey-map-');
        git(root, 'init', '-q');
        fs.writeFileSync(path.join(root, 'a.txt'), '0');
        git(root, 'add', '-A');
        git(root, 'commit', '-q', '-m', 'first');
        fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
        fs.writeFileSync(path.join(root, '.fankeel', 'map.md'), 'generated at HEAD ' + git(root, 'rev-parse', '--short', 'HEAD') + '\n');
        for (let i = 1; i <= after; i++) { fs.writeFileSync(path.join(root, 'a.txt'), String(i)); git(root, 'commit', '-q', '-am', 'change ' + i); }
        return root;
    };
    const run = (root) => execFileSync(process.execPath, [SCRIPT, '--root', root], { encoding: 'utf8' });
    assert.match(run(repo(2)), /^map: generated at HEAD [0-9a-f]+, 2 commits behind HEAD$/m);
    const far = repo(MAP_BEHIND_MAX + 1);
    assert.match(run(far), /^map: was 11 commits behind HEAD .* rebuilt/m);
    assert.match(fs.readFileSync(path.join(far, '.fankeel', 'map.md'), 'utf8'), new RegExp('generated at HEAD ' + git(far, 'rev-parse', '--short', 'HEAD')));
});

test('survey.js --check-report exits 1 without the row and 0 with it', () => {
    const dir = tmp('fankeel-considerations-');
    const bad = path.join(dir, 'bad.md');
    const good = path.join(dir, 'good.md');
    fs.writeFileSync(bad, 'class: bounded\n');
    fs.writeFileSync(good, GOOD);
    const rb = spawnSync(process.execPath, [SCRIPT, '--check-report', bad], { encoding: 'utf8' });
    assert.equal(rb.status, 1);
    assert.match(rb.stdout, /no considerations row/);
    const rg = spawnSync(process.execPath, [SCRIPT, '--check-report', good], { encoding: 'utf8' });
    assert.equal(rg.status, 0);
});
