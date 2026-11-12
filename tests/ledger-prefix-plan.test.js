'use strict';
// ledger-1: `brief --group --prefix` took the newest active task's context for
// any plan, so in a shared checkout one group's prefix carried another group's
// facts. Two plans, two active tasks, each must print only its own.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { prefix } = require('../scripts/ledger.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');

const planText = (name, file) => [
    '# ' + name + ' Implementation Plan', '',
    '**Goal:** a fixture.', '**Architecture:** n/a.', '**Tech Stack:** n/a.', '**Spec:** design.md', '',
    '## Global Constraints', '', '- none', '',
    '## Task 1: ' + name, '',
    '**Files:**', '- Modify: `' + file + '` — adds a function', '- Test: `tests/' + name + '.test.js`', '',
    '**Interfaces:**', '- Consumes: none', '- Produces: none', '',
    '**Dispatch:** implementer, sonnet — mechanical.', '', '1. step', '',
].join('\n');

const SESSION_A = 'aaaaaaaa-0000-4000-8000-000000000001';
const SESSION_B = 'bbbbbbbb-0000-4000-8000-000000000002';
const SESSION_C = 'cccccccc-0000-4000-8000-000000000003';

// One active task with one build fact in its context.md, at the directory
// `contextPath` derives from `started`.
function task(root, id, fields, fact) {
    registry.writeSession(root, id, Object.assign({ active: true }, fields));
    const stamp = fields.started.replace(/[-:]/g, '').slice(0, 15);
    const dir = path.join(root, '.fankeel', 'build', 'task-' + stamp);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'context.md'), '- ' + fact + ' — lib/x.js:1 @ abcdef1 [build]\n');
}

function plans() {
    const root = tmp('fankeel-ledger-prefix-plan-');
    const dir = path.join(root, 'docs', 'plans');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'alpha.md'), planText('alpha', 'lib/alpha.js'));
    fs.writeFileSync(path.join(dir, 'beta.md'), planText('beta', 'lib/beta.js'));
    return root;
}

const cli = (root, plan) => execFileSync(process.execPath,
    [SCRIPT, '--root', root, '--plan', plan, 'brief', '--group', '1', '--prefix'], { encoding: 'utf8' });

test('two plans run one after the other each print their own task\'s facts and files', () => {
    const root = plans();
    // beta's task moved last: the newest-active rule handed its facts to alpha.
    task(root, SESSION_A, { started: '2026-11-13T10:00:00', updated: '2026-11-13T10:05:00',
        claims: ['docs/plans/alpha.md'] }, 'alpha fact');
    task(root, SESSION_B, { started: '2026-11-13T11:00:00', updated: '2026-11-13T11:05:00',
        claims: ['docs/plans/beta.md'] }, 'beta fact');

    const alpha = cli(root, 'docs/plans/alpha.md');
    const beta = cli(root, 'docs/plans/beta.md');
    assert.match(alpha, /alpha fact/);
    assert.match(alpha, /lib\/alpha\.js/);
    assert.doesNotMatch(alpha, /beta fact/);
    assert.doesNotMatch(alpha, /lib\/beta\.js/);
    assert.match(beta, /beta fact/);
    assert.match(beta, /lib\/beta\.js/);
    assert.doesNotMatch(beta, /alpha fact/);
    assert.equal(cli(root, 'docs/plans/alpha.md'), alpha, 'running beta in between changes nothing');
});

test('a task that intends a path the plan modifies names the plan too', () => {
    const root = plans();
    task(root, SESSION_C, { started: '2026-11-13T09:00:00', updated: '2026-11-13T09:05:00',
        intends: ['lib/alpha.js'] }, 'intends fact');
    task(root, SESSION_B, { started: '2026-11-13T11:00:00', updated: '2026-11-13T11:05:00',
        claims: ['docs/plans/beta.md'] }, 'beta fact');
    const out = prefix(root, 'docs/plans/alpha.md', 1);
    assert.match(out, /intends fact/);
    assert.doesNotMatch(out, /beta fact/);
});

test('two active tasks, neither naming the plan, are not guessed between', () => {
    const root = plans();
    task(root, SESSION_A, { started: '2026-11-13T10:00:00', updated: '2026-11-13T10:05:00',
        claims: ['docs/plans/other.md'] }, 'other fact');
    task(root, SESSION_B, { started: '2026-11-13T11:00:00', updated: '2026-11-13T11:05:00',
        claims: ['docs/plans/beta.md'] }, 'beta fact');
    const out = prefix(root, 'docs/plans/alpha.md', 1);
    assert.match(out, /No active task under .* names docs\/plans\/alpha\.md/);
    assert.doesNotMatch(out, /other fact|beta fact/);
});

test('a lone active task is still the plan\'s, named or not', () => {
    const root = plans();
    task(root, SESSION_A, { started: '2026-11-13T10:00:00', updated: '2026-11-13T10:05:00',
        claims: [] }, 'lone fact');
    assert.match(prefix(root, 'docs/plans/alpha.md', 1), /lone fact/);
});
