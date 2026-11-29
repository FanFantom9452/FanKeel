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

// A plan newer than the task's `started`, written with a future mtime so the
// order newestPlan (lib/render.js) sorts by is the order written here.
function writeAt(file, text, secondsAhead) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    const t = new Date(Date.now() + secondsAhead * 1000);
    fs.utimesSync(file, t, t);
}

test('stage plan with a plan written runs intends and lint on it, after map.js', () => {
    const dir = tmp('fankeel-stage-ran-plan-file-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'plan,build']);
    const plans = path.join(dir, 'docs', 'plans');
    writeAt(path.join(plans, '2026-11-29-x-design.md'), '# X — design\n\n## 1. One\n\n- a promise about x\n', 1);
    writeAt(path.join(plans, '2026-11-29-x.md'), '# X Implementation Plan\n\n**Spec:** 2026-11-29-x-design.md\n\n## Task 1: one\n\n**Files:**\n- Modify: `lib/x.js` — x\n', 2);
    const { out, code } = run(dir, ['stage', 'plan', '--session', A]);
    assert.equal(code, 0, out);
    assert.match(out, new RegExp('^ran: node <plugin>/scripts/task\\.js intends docs/plans/2026-11-29-x\\.md --session ' + A + '\\n  fankeel — intends: 1 path', 'm'));
    assert.match(out, /^ran: node <plugin>\/scripts\/ledger\.js --plan docs\/plans\/2026-11-29-x\.md lint\n  fankeel ledger — lint: (clean|\d+ findings)/m);
    assert.ok(out.indexOf('ran: node <plugin>/scripts/map.js') < out.indexOf('ran: node <plugin>/scripts/task.js intends'), out);
});

test('stage plan on a split plan lints the index and records intends from its design', () => {
    const dir = tmp('fankeel-stage-ran-index-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'plan,build']);
    const plans = path.join(dir, 'docs', 'plans');
    writeAt(path.join(plans, '2026-11-29-y-design.md'), '# Y — design\n\n## 1. One\n\n- a promise about y\n', 1);
    writeAt(path.join(plans, '2026-11-29-y-index.md'), [
        '# Y Implementation Plan — index',
        '',
        '**Spec:** [2026-11-29-y-design.md](2026-11-29-y-design.md)',
        '',
        '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
        '|---|---|---|---|---|---|---|',
        '| A one | [2026-11-29-y-a-one.md](2026-11-29-y-a-one.md) | §1 | `lib/y.js` | 10 | none | none |',
        '',
    ].join('\n'), 2);
    writeAt(path.join(plans, '2026-11-29-y-a-one.md'), '# Y one\n\n**Spec:** 2026-11-29-y-design.md\n\n## Task 1: one\n\n**Files:**\n- Modify: `lib/y.js` — y\n', 3);
    const { out, code } = run(dir, ['stage', 'plan', '--session', A]);
    assert.equal(code, 0, out);
    assert.match(out, new RegExp('^ran: node <plugin>/scripts/task\\.js intends docs/plans/2026-11-29-y-design\\.md --session ' + A + '$', 'm'));
    assert.match(out, /^ran: node <plugin>\/scripts\/ledger\.js --plan docs\/plans\/2026-11-29-y-index\.md lint$/m);
});
