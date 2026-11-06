'use strict';

// guard-9: an interpreter's -c / -e / --eval argument and ssh's quoted command
// carry a command, so a delete word inside the quotes is a delete.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerHit } = require('../lib/guard.js');

const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const MAIN = 'F:\\ymlab\\fankeel';
const TREE = 'F:\\ymlab\\fankeel\\.claude\\worktrees\\agent-a3f9f741033cbc1c0';
const both = (c, want) => { for (const cwd of [MAIN, TREE]) assert.equal(preanswerHit(PRE, c, cwd), want, cwd + ' ' + c); };

test('python -c, node -e and ssh host "…" with an rm inside the quotes are deletes', () => {
    both("python -c \"import os;os.system('rm -rf /etc/y')\"", 'delete');
    both("node -e \"require('child_process').execSync('rm -rf /etc/y')\"", 'delete');
    both('ssh h "rm -rf /etc/y"', 'delete');
});

test('near misses stay allowed', () => {
    for (const c of ['git commit -m "fix rm handling"', 'python -c "print(1)"', 'node -e "console.log(1)"', 'ssh h "ls"'])
        both(c, null);
});
