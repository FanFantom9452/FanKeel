'use strict';

// docs/90-agent/todo/speed-7.md, fixed in 563a0809c: the read-only git chain a
// controller runs before land is no merge, no delete and no write, with or
// without a leading cd; a real git merge in the same chain still stops.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerHit, writesFiles } = require('../lib/guard.js');

const PRE = { started: '2026-11-11T23:22:50', preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const MAIN = 'F:/ymlab/fankeel';
const CHAIN = 'git merge-base --is-ancestor fk/605f7e5a main; git cherry -v main fk/605f7e5a; git worktree list; git status --short';
const kind = (command) => preanswerHit(PRE, command, MAIN);

test('the reported read-only chain hits no pre-answer stop and writes nothing', () => {
    for (const c of [
        CHAIN,
        'cd F:/ymlab/fankeel && ' + CHAIN,
        CHAIN.split('; ').join(' && '),
        'git -C F:/ymlab/fankeel merge-base --is-ancestor HEAD main && git -C F:/ymlab/fankeel cherry -v main fk/605f7e5a',
    ]) {
        assert.equal(kind(c), null, c);
        assert.equal(writesFiles(c), false, c);
    }
});

test('git merge still stops, alone or after the chain', () => {
    for (const c of [
        'git merge br',
        'git merge --no-ff fk/605f7e5a',
        CHAIN + '; git merge br',
        'cd F:/ymlab/fankeel && git merge-base --is-ancestor a b && git merge br',
    ]) assert.equal(kind(c), 'merge', c);
});
