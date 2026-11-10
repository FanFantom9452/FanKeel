'use strict';

// docs/90-agent/todo/guard-15.md: a commit whose message names profile.json
// is not a write to it. Drop the git commit line in readOnlyProfile and the
// first test goes red.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerHit } = require('../lib/guard.js');

const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['rules'], at: 1 } };
const MAIN = 'F:\\ymlab\\fankeel';

test('a commit message that names profile.json runs', () => {
    for (const c of [
        'git commit -m "fix: .fankeel/profile.json keeps its rules"',
        `git commit -m 'docs: profile.json note'`,
        'git add lib/guard.js && git commit -m "guard: profile.json"',
    ]) assert.equal(preanswerHit(PRE, c, MAIN), null, c);
});

test('a commit whose message carries a substitution or redirect that writes profile.json still stops', () => {
    for (const c of [
        'git commit -m "$(echo {} > .fankeel/profile.json)"',
        'git commit -m "`echo {} > .fankeel/profile.json`"',
    ]) assert.equal(preanswerHit(PRE, c, MAIN), 'rules', c);
});

test('a commit that reads its message from profile.json, or writes it beside, still stops', () => {
    for (const c of [
        'git commit -F .fankeel/profile.json',
        'git commit -m "x" && echo {} > .fankeel/profile.json',
    ]) assert.equal(preanswerHit(PRE, c, MAIN), 'rules', c);
});
