'use strict';

// guard-8: `S=$(mktemp -d) && … && rm -rf "$S"` runs; every rewrite of the
// variable, every scope trick and every `;` join the five earlier review
// rounds found still hits delete.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerHit } = require('../lib/guard.js');

const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['delete'], at: 1 } };
const TREE = 'F:\\ymlab\\fankeel\\.claude\\worktrees\\agent-a3f9f741033cbc1c0';
const MAIN = 'F:\\ymlab\\fankeel';
const kind = (command, cwd) => preanswerHit(PRE, command, cwd);
const every = (cmds, want) => {
    for (const c of cmds) for (const cwd of [MAIN, TREE]) assert.equal(kind(c, cwd), want, cwd + ' ' + c);
};

test('rm of a variable that this line made with mktemp, joined by &&, runs', () => {
    every([
        'S=$(mktemp -d) && rm -rf "$S"',
        'S=$(mktemp -d) && rm -rf $S',
        'S=$(mktemp) && rm -f "$S"',
        'S=$(mktemp -d /tmp/x.XXXX) && rm -rf $S/sub',
        'S=$(mktemp -d) && cp a "$S" && rm -rf "$S"',
        'S=$(mktemp -d) && node a.js "$S" && rm -rf "$S/x"',
    ], null);
});

test('a rewritten variable still hits delete', () => {
    every([
        'S=$(mktemp -d) && S=/ && rm -rf "$S"',
        'S=$(mktemp -d) && read S && rm -rf $S',
        'S=$(mktemp -d) && read -r S && rm -rf $S',
        'S=$(mktemp -d) && printf -v S / && rm -rf $S',
        'S=$(mktemp -d) && mapfile S && rm -rf $S',
        'S=$(mktemp -d) && getopts x S && rm -rf $S',
        'S=$(mktemp -d) && cd $S/.. && rm -rf "$S"',
    ], 'delete');
});

test('an assignment that is quoted, conditional, late, or in a subshell, pipe or if still hits delete', () => {
    every([
        "echo 'S=$(mktemp -d)' && rm -rf $S/sub",
        'false && S=$(mktemp -d) && rm -rf $S/sub',
        'false || S=$(mktemp -d) && rm -rf $S/sub',
        'rm -rf $S && S=$(mktemp -d)',
        'rm -rf $S/sub; S=$(mktemp -d)',
        'S=$(mktemp -d) && rm -rf "$S" && S=/',
        '(S=$(mktemp -d)) && rm -rf $S/',
        'S=$(mktemp -d) | cat && rm -rf $S/',
        'echo x | S=$(mktemp -d) && rm -rf $S/',
        'if false; then S=$(mktemp -d); fi && rm -rf $S/',
        'S=$(mktemp -d) && (rm -rf $S)',
    ], 'delete');
});

test('a command inside the brackets, a wrong-case name, $S/$X and $S/.. still hit delete', () => {
    every([
        'S=$(mktemp -d; echo /) && rm -rf $S',
        'S=$(mktemp -d && echo /) && rm -rf $S',
        'S=$(mktemp -d | cat) && rm -rf $S',
        'S=$(mktemp -d) && rm -rf $s',
        'S=$(mktemp -d) && rm -rf $s/sub',
        'S=$(mktemp -d) && rm -rf "$S/$X"',
        'S=$(mktemp -d) && rm -rf $S/$X',
        'S=$(mktemp -d) && rm -rf $S/../x',
        'S=$(mktemp -d) && rm -rf $S/..',
        'S=$(mktemp -d) && rm -rf $OTHER',
        'S=$(mktemp -d) && rm -rf "$S/`pwd`"',
        'S=$(mktemp -d) && rm -rf /etc',
        'S=$(mktemp -d) && rm -rf "$S',
    ], 'delete');
});

test('joined by ; or ||, where a failed mktemp leaves $S empty, still hits delete', () => {
    every([
        'S=$(mktemp -d); rm -rf "$S"',
        'S=$(mktemp -d); rm -rf $S/etc',
        'S=$(mktemp -d /tmp/x.XXXX); rm -rf ${S}/sub',
        'S=$(mktemp -d) || rm -rf $S',
        'A=$(mktemp -d); B=$(mktemp -d) && rm -rf $A $B/x',
    ], 'delete');
});

test('another delete in the chain, or a shell that reads text, is not covered by the variable', () => {
    every([
        'S=$(mktemp -d) && git reset --hard',
        'S=$(mktemp -d) && git branch -D main && rm -rf "$S"',
        'S=$(mktemp -d) && bash -c rm',
        'S=$(mktemp -d) && node -e x && rm -rf "$S"',
        'S=$(mktemp -d) && eval x && rm -rf "$S"',
    ], 'delete');
});
