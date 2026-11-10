'use strict';

// docs/90-agent/todo/guard-10.md: the user's own allow and stop lines for the
// four pre-answer hard stops, kept in the profile as `preanswer.rules`.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const rules = require('../lib/preanswer-rules.js');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('parseRule reads action, kind and a case-insensitive regex', () => {
    const r = rules.parseRule('allow launch ruff\\.exe');
    assert.equal(r.action, 'allow');
    assert.equal(r.kind, 'launch');
    assert.equal(r.pattern, 'ruff\\.exe');
    assert.ok(r.re.test('C:/venv/RUFF.EXE check'));
    assert.equal(r.text, 'allow launch ruff\\.exe');
    assert.equal(rules.parseRule('  stop delete   prod-db  ').pattern, 'prod-db');
});

test('parseRule refuses an unknown action or kind, a missing or broken regex, a long or multi-line rule', () => {
    for (const bad of ['', 'allow', 'allow launch', 'permit launch x', 'allow copy x', 'allow launch (', 'allow launch ' + 'x'.repeat(200), 'allow launch a\nstop push b']) {
        assert.ok(rules.parseRule(bad).error, JSON.stringify(bad));
    }
});

test('parseRule and parseList accept exactly 200 characters and 30 rules, and refuse one more', () => {
    const at = 'allow launch ' + 'x'.repeat(187);
    assert.equal(at.length, 200);
    assert.equal(rules.parseRule(at).error, undefined);
    assert.ok(rules.parseRule(at + 'x').error);
    assert.equal(rules.parseList(Array.from({ length: 30 }, (_, i) => 'allow launch t' + i)).value.length, 30);
    assert.ok(rules.parseList(Array.from({ length: 31 }, (_, i) => 'allow launch t' + i)).error);
});

test('parseList takes lines or an array, keeps each rule as written, and refuses an empty or oversize list', () => {
    assert.deepEqual(rules.parseList('allow launch ruff\\.exe\nstop merge release/').value, ['allow launch ruff\\.exe', 'stop merge release/']);
    assert.deepEqual(rules.parseList(['allow push origin docs']).value, ['allow push origin docs']);
    assert.ok(rules.parseList('  \n ').error);
    assert.ok(rules.parseList(Array.from({ length: 31 }, (_, i) => 'allow launch t' + i)).error);
    const bad = rules.parseList('allow launch ok\nallow zap nope');
    assert.ok(bad.error.includes('allow zap nope'), bad.error);
});

test('compile files each regex under its action and kind, and skips a malformed line', () => {
    const c = rules.compile(['allow launch ruff\\.exe', 'stop delete prod', 'garbage']);
    assert.equal(c.allow.launch.length, 1);
    assert.equal(c.stop.delete.length, 1);
    for (const k of rules.KINDS) assert.ok(Array.isArray(c.allow[k]) && Array.isArray(c.stop[k]), k);
    assert.deepEqual(rules.compile(null).allow.launch, []);
});

test('effectiveLines always names the four built-in stops and lists the user rules under them', () => {
    assert.deepEqual(rules.effectiveLines(null), ['  pre-answer hard stops (built in): push, delete, merge, launch']);
    const lines = rules.effectiveLines(['allow launch ruff\\.exe']);
    assert.equal(lines[1], '  your rules (preanswer.rules):');
    assert.equal(lines[2], '    allow launch ruff\\.exe');
});

test('preanswer.rules is a free-text profile key: validated, written, read back, not a wizard key', () => {
    assert.ok(profile.KEYS['preanswer.rules']);
    assert.ok(!Object.keys(profile.WIZARD_KEYS).includes('preanswer.rules'));
    assert.ok(profile.parseValue('preanswer.rules', 'allow zap x').error);
    const root = tmp('fankeel-preanswer-rules-');
    const cfg = tmp('fankeel-preanswer-rules-cfg-');
    const res = profile.write(profile.projectFile(root), 'preanswer.rules', 'allow launch ruff\\.exe\nstop merge release/');
    assert.equal(res.ok, true, res.reason);
    assert.deepEqual(JSON.parse(fs.readFileSync(profile.projectFile(root), 'utf8'))['preanswer.rules'], ['allow launch ruff\\.exe', 'stop merge release/']);
    assert.deepEqual(profile.read(root, cfg).values['preanswer.rules'], ['allow launch ruff\\.exe', 'stop merge release/']);
    assert.equal(profile.read(tmp('fankeel-preanswer-rules-none-'), cfg).values['preanswer.rules'], undefined);
});
