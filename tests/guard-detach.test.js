'use strict';

// guard-4 (user, 2026-11-06): the guard stays strict. Implementers align their
// worktree to the brain's HEAD with `git checkout --detach <sha>`, which git
// itself refuses on a dirty tree, instead of `git reset --hard <sha>`.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { preanswerHit } = require('../lib/guard.js');

const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const MAIN = 'F:\\ymlab\\fankeel';
const TREE = 'F:\\ymlab\\fankeel\\.claude\\worktrees\\agent-a3f9f741033cbc1c0';

test('git checkout --detach <sha> is not a delete, in the main checkout or a worktree', () => {
    for (const cwd of [MAIN, TREE]) {
        assert.equal(preanswerHit(PRE, 'git checkout --detach 5eb09857de54d669d3b6aa2a2e0cb69e66056b24', cwd), null, cwd);
        assert.equal(preanswerHit(PRE, 'git checkout --detach 5eb0985', cwd), null, cwd);
    }
});

test('the delete rule is unchanged: reset --hard in the main checkout still stops', () => {
    assert.equal(preanswerHit(PRE, 'git reset --hard 5eb0985', MAIN), 'delete');
});

test('the brain agent file and the build skill tell implementers to use checkout --detach', () => {
    for (const rel of [['agents', 'fankeel-brain.md'], ['skills', 'fankeel-build', 'SKILL.md']]) {
        const text = fs.readFileSync(path.join(__dirname, '..', ...rel), 'utf8');
        assert.match(text, /`git checkout --detach <that sha>`/, rel.join('/'));
        assert.doesNotMatch(text, /`git reset --hard <that sha>`/, rel.join('/'));
    }
});
