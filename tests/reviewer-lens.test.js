'use strict';

// docs/90-agent/todo/stage-agents-19.md: a security lens that ends in the
// single word `none` cannot tell a range with no hole from a range nobody
// read. Its ending now says what was traced and what was not opened.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { securitySection, candidates } = require('../scripts/security-local.js');

const lens = securitySection(fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-reviewer.md'), 'utf8'));
const flat = (lens || '').replace(/\s+/g, ' ');

const LOOKED = '`looked: inject <n> sinks, access <n>, file <n>, secret <n>`';
const NOT_LOOKED = '`not looked: <path> — <why>`';
const COUNT = '`security: <N> findings.`';

test('the security lens ends in looked:, not looked: and the count, in that order', () => {
    assert.ok(lens, 'agents/fankeel-reviewer.md has no ## Security section');
    const a = flat.indexOf(LOOKED);
    const b = flat.indexOf(NOT_LOOKED);
    const c = flat.indexOf(COUNT);
    assert.ok(a !== -1, 'no ' + LOOKED);
    assert.ok(b > a, NOT_LOOKED + ' is missing or before looked:');
    assert.ok(c > b, COUNT + ' is missing or before not looked:');
    assert.match(flat, /`not looked: none`/);
});

test('the single word none is no longer an ending of the lens', () => {
    assert.doesNotMatch(flat, /or the single word `none`/);
    assert.match(flat, /The single word `none` is not an ending/);
});

test('the two new lines never reach security-local\'s candidates file', () => {
    const reply = ['looked: inject 2 sinks, access 0, file 1, secret 0', 'not looked: lib/x.js — generated', 'security: 0 findings.'].join('\n');
    assert.deepEqual(candidates(reply), []);
});
