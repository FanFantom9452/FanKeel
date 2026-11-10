'use strict';

// docs/90-agent/todo/guard-10.md: `profile show` has to show the rules in
// effect, the four built-in stops with or without the user's own lines.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');

function run(dir, args) {
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg], {
        encoding: 'utf8',
        windowsHide: true,
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }),
    });
}

test('profile show names the built-in hard stops even when no rule is set', () => {
    const dir = tmp('fankeel-show-rules-');
    const shown = run(dir, ['profile', 'show']);
    assert.match(shown, /pre-answer hard stops \(built in\): push, delete, merge, launch/);
    assert.doesNotMatch(shown, /your rules/);
});

test('profile show lists each rule the profile holds, one per line', () => {
    const dir = tmp('fankeel-show-rules-');
    run(dir, ['profile', 'set', 'preanswer.rules', 'allow launch ruff\\.exe\nstop merge release/']);
    const shown = run(dir, ['profile', 'show']);
    assert.match(shown, /your rules \(preanswer\.rules\):\n {4}allow launch ruff\\\.exe\n {4}stop merge release\//);
});
