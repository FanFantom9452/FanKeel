'use strict';

// lib/eval.js's summary and compare: the regression gate, checked for free.
// Nothing here spawns claude.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const tmp = require('./tmp.js');
const ev = require('../lib/eval.js');

const g = (name, pass) => ({ name, type: 'regex', pass, detail: '' });
const run = (graders, extra) => ({ graders, error: null, cost: { costUsd: 0.1, usage: null }, denials: 0, ...extra });
const CASE = { name: 'route-typo', graders: [{ name: 'a' }, { name: 'b' }] };
const row = (name, passed) => ({ case: name, runs: 3, passed, errors: 0, denials: 0, costUsd: 0.3, failed: {} });
const doc = (cases, over) => ({ kind: 'fankeel-eval-summary', date: '2026-11-07', sha: 'abc', model: 'sonnet', runs: 3, maxBudgetUsd: '1', totalCostUsd: 0.9, excluded: [], cases, ...over });

test('denialsOf counts permission_denials on the result message, 0 without one', () => {
    const res = JSON.stringify({ type: 'result', result: 'x', permission_denials: [{ tool_name: 'Bash' }, { tool_name: 'Edit' }] });
    assert.equal(ev.denialsOf([res]), 2);
    assert.equal(ev.denialsOf([JSON.stringify({ type: 'result', result: 'x' })]), 0);
    assert.equal(ev.denialsOf([]), 0);
});

test('runPassed: no error and no failed grader; a skipped grader is not a failure', () => {
    assert.equal(ev.runPassed(run([g('a', true), g('b', null)])), true);
    assert.equal(ev.runPassed(run([g('a', true), g('b', false)])), false);
    assert.equal(ev.runPassed(run([], { error: 'timed out after 300s' })), false);
});

test('summarise counts passed runs, errors, denials, cost and each grader\'s failures', () => {
    const runs = [
        run([g('a', true), g('b', true)]),
        run([g('a', true), g('b', false)], { denials: 2 }),
        run([], { error: 'claude exited 1', cost: null }),
    ];
    assert.deepEqual(ev.summarise(CASE, runs), {
        case: 'route-typo', runs: 3, passed: 1, errors: 1, denials: 2, costUsd: 0.2, failed: { a: 0, b: 1 },
    });
});

test('listCases sorts case dirs, skips a dir with no prompt.md, and splits off exclude:', () => {
    const dir = tmp('fankeel-eval-list-');
    const mk = (name, front) => {
        fs.mkdirSync(path.join(dir, name));
        fs.writeFileSync(path.join(dir, name, 'prompt.md'), '---\nname: ' + name + '\n' + front + '---\nhello\n');
    };
    mk('zeta', '');
    mk('alpha', '');
    mk('blocked', 'exclude: headless run is refused Bash\n');
    fs.mkdirSync(path.join(dir, 'not-a-case'));
    const r = ev.listCases(dir);
    assert.deepEqual(r.run.map((c) => c.name), ['alpha', 'zeta']);
    assert.deepEqual(r.excluded, [{ case: 'blocked', why: 'headless run is refused Bash' }]);
});

test('summaryDoc stamps the kind and totals the cost', () => {
    const d = ev.summaryDoc({ date: '2026-11-07', sha: 'abc', model: 'sonnet', runs: 3, maxBudgetUsd: '1' }, [row('a', 3), row('b', 2)], []);
    assert.equal(d.kind, 'fankeel-eval-summary');
    assert.equal(d.totalCostUsd, 0.6);
    assert.deepEqual(Object.keys(d), ['kind', 'date', 'sha', 'model', 'runs', 'maxBudgetUsd', 'totalCostUsd', 'excluded', 'cases']);
});

test('compareSummaries: a drop of MAX_DROP is same-or-better, one more is a regression', () => {
    assert.equal(ev.MAX_DROP, 1);
    const ok = ev.compareSummaries(doc([row('a', 3), row('b', 1)]), doc([row('a', 2), row('b', 3)]));
    assert.equal(ok.code, 0);
    assert.deepEqual(ok.lines, ['a 3/3 → 2/3 (-1)', 'b 1/3 → 3/3 (+2)', 'compare: same-or-better — 2 cases, none dropped more than 1 of 3']);
    const bad = ev.compareSummaries(doc([row('a', 3), row('b', 2)]), doc([row('a', 1), row('b', 2)]));
    assert.equal(bad.code, 1);
    assert.deepEqual(bad.lines, ['a 3/3 → 1/3 (-2)  REGRESSION', 'b 2/3 → 2/3 (±0)', 'compare: regression — a — more than 1 of 3 runs lost, or the case is missing']);
});

test('compareSummaries: a case gone from the candidate is a regression, a new one is reported and not counted', () => {
    const r = ev.compareSummaries(doc([row('a', 0)]), doc([row('c', 3)]));
    assert.equal(r.code, 1);
    assert.deepEqual(r.lines, ['a 0/3 → missing  REGRESSION', 'c new 3/3', 'compare: regression — a — more than 1 of 3 runs lost, or the case is missing']);
});

test('compareSummaries refuses with code 2 on a different model, run count or kind', () => {
    assert.deepEqual(ev.compareSummaries(doc([]), doc([], { model: 'opus' })), { code: 2, lines: ['compare: refused — model sonnet vs opus'] });
    assert.deepEqual(ev.compareSummaries(doc([]), doc([], { runs: 1 })), { code: 2, lines: ['compare: refused — runs 3 vs 1'] });
    assert.equal(ev.compareSummaries({}, doc([])).code, 2);
    assert.equal(ev.compareSummaries(doc([]), null).code, 2);
});
