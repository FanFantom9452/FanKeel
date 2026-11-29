'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

// todo-patrol §2: `task.js stage <survey|plan|audit>` runs the commands those
// stages' rules only told the session to run, and prints each one's first
// output line under `ran: <command>` (index 共用介面, `ran:` lines).
const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function run(dir, args) {
    answerGate(dir, args);
    const cfg = path.join(dir, 'cfg');
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
            { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

test('stage survey runs map.js and prints its first line under ran:', () => {
    const dir = tmp('fankeel-stage-ran-survey-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'survey,build']);
    const { out, code } = run(dir, ['stage', 'survey', '--session', A]);
    assert.equal(code, 0, out);
    assert.match(out, /^ran: node <plugin>\/scripts\/map\.js\n  fankeel map — /m);
    assert.ok(fs.existsSync(path.join(dir, '.fankeel', 'map.md')), out);
});

test('stage audit runs docs-check.js then residue.js, one ran: line each', () => {
    const dir = tmp('fankeel-stage-ran-audit-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'audit,land']);
    const { out, code } = run(dir, ['stage', 'audit', '--session', A]);
    assert.equal(code, 0, out);
    const docsAt = out.indexOf('ran: node <plugin>/scripts/docs-check.js\n  ');
    const residueAt = out.indexOf('ran: node <plugin>/scripts/residue.js\n  ');
    assert.ok(docsAt !== -1 && residueAt > docsAt, out);
    assert.match(out, /^ran: node <plugin>\/scripts\/residue\.js\n  \S/m);
});

test('a stage with no fixed commands prints no ran: line', () => {
    const dir = tmp('fankeel-stage-ran-none-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'survey,build']);
    const { out, code } = run(dir, ['stage', 'build', '--session', A]);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /^ran: /m);
});

test('stage plan with no plan written runs map.js alone', () => {
    const dir = tmp('fankeel-stage-ran-plan-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'plan,build']);
    const { out, code } = run(dir, ['stage', 'plan', '--session', A]);
    assert.equal(code, 0, out);
    assert.match(out, /^ran: node <plugin>\/scripts\/map\.js\n  fankeel map — /m);
    assert.doesNotMatch(out, /^ran: node <plugin>\/scripts\/(task|ledger)\.js/m);
});
