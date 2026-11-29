'use strict';
// tests/pm-gate-render-rows.test.js — station-ui-32: the wide gate-report table is checked in the PM detail at 1280 and 412
// wide, on the audit fixture session whose report holds an eight-column table (tests/fixtures/focus-station.js:111).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SID = 'f0c05000-0000-4000-8000-000000000008';
const pages = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.fankeel', 'render.json'), 'utf8')).pages;
const byName = (name) => pages.find((p) => p.name === name);

for (const [name, viewport] of [['f-gate-wide-v3', '1280,900'], ['f-gate-wide-v3-412', '412,900']]) {
    test(name + ' opens the PM detail of the audit fixture at ' + viewport + ' and waits for a table', () => {
        const p = byName(name);
        assert.ok(p, name + ' is a render.json page');
        assert.equal(p.viewport, viewport);
        assert.equal(p.url, 'http://127.0.0.1:28890/v3#/pm/tasks/' + SID);
        assert.ok(p.src.includes('station-ui/src/v3/pm/**'), 'src traces the PM detail');
        assert.ok(p.src.includes('station-ui/src/lib/mreport.ts'), 'src traces the report parser');
        const clicks = p.act.filter((a) => a.click);
        assert.ok(clicks.some((a) => a.click.includes('details.pm-rep summary')), 'opens the report fold');
        assert.ok(p.act.some((a) => a.expect && /details\.pm-rep\[open\].*\btable\b/.test(a.expect)), 'waits for a table');
    });
}

test('pm-detail-rep waits for the drawn report, not a pre', () => {
    const p = byName('pm-detail-rep');
    assert.ok(p);
    const exp = p.act.filter((a) => a.expect).map((a) => a.expect);
    assert.ok(exp.some((e) => e.includes('.pm-md')), 'waits for .pm-md');
    assert.ok(!exp.some((e) => /\bpre\b/.test(e)), 'no expect names pre');
});

// handoff-sweep K (R20): a render.json page's `exempt` binds the render reviewer — the findings it lists are skipped
// for that page, listed apart, and the matrix marks the cells that carry one.
const AGENT = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-render-reviewer.md'), 'utf8').replace(/\s+/g, ' ');

test('the render reviewer skips a page\'s exempt findings, lists them apart and marks them in the matrix', () => {
    assert.match(AGENT, /\*\*Exempt\.\*\* A page in `render\.json` may carry `exempt: \{ "why": "<reason>", "findings": \["<finding>", …\] \}`/);
    assert.match(AGENT, /whose text begins with one of `findings` is exempt/);
    assert.match(AGENT, /a `layout` entry as `overflow <entry>`, `overlap <entry>` or `clipped <entry>`/);
    assert.match(AGENT, /An exempt finding is not a fix, does not decide the disposition and does not count against `quality`, whether the base shows it or not/);
    assert.match(AGENT, /under the heading `exempt \(render\.json, not blocking\)`, one line with its cell, the finding text and the page's `why`/);
    assert.match(AGENT, /in the matrix, the cell of the block it names keeps its verdict and gains ` \(exempt\)`/);
    assert.match(AGENT, /An `exempt` with no `why` or an empty `findings` exempts nothing/);
    assert.match(AGENT, /it never lets the disposition be `ship`, except a finding the page's `exempt` lists \(\*\*Exempt\*\* below\)/);
    assert.match(AGENT, /findings decide it only as \*\*Old and new\*\* and \*\*Exempt\*\* below say/);
});

test('every render.json exempt has a why and a non-empty list of finding texts, and nothing else', () => {
    const exempt = pages.filter((p) => p.exempt !== undefined);
    for (const name of ['pane-todo', 'pane-todo-412']) assert.ok(exempt.some((p) => p.name === name), name + ' carries an exempt');
    for (const p of exempt) {
        assert.deepEqual(Object.keys(p.exempt).sort(), ['findings', 'why'], p.name);
        assert.ok(typeof p.exempt.why === 'string' && p.exempt.why.trim(), p.name + ' says why');
        assert.ok(Array.isArray(p.exempt.findings) && p.exempt.findings.length, p.name + ' lists findings');
        assert.ok(p.exempt.findings.every((f) => typeof f === 'string' && f.trim()), p.name + ' lists finding texts');
    }
});

// handoff-sweep K for group I (R15): the task card on the work page, shot from its own fixture station on 28901 —
// a port no other row of render.json uses.
const CARD_ORIGIN = 'http://127.0.0.1:28901';
const CARD_SRC = ['station-ui/src/components/Work.tsx', 'station-ui/src/components/Work.css', 'lib/gatepage.js', 'lib/station.js',
    'scripts/station.js', 'tests/fixtures/station-card/**', 'assets/station-v2/**'];

test('work-card parses, shoots the task card from the station-card fixture on 28901, and no other row uses that port', () => {
    const { parseTargets, cells } = require('../lib/shots.js');
    const text = fs.readFileSync(path.join(__dirname, '..', '.fankeel', 'render.json'), 'utf8');
    const t = parseTargets(text);
    assert.equal(t.pages.get('work-card'), CARD_ORIGIN + '/#/work/ca4d0000-0000-4000-8000-000000000001');
    assert.deepEqual(t.src.get('work-card'), CARD_SRC);
    assert.equal(t.extra.get('work-card').ready, '[data-block="card-status"][data-state="stopped"]');
    assert.deepEqual(t.origins.filter((o) => o.origin === CARD_ORIGIN), [{ origin: CARD_ORIGIN, start: 'node tests/fixtures/station-card/station.js' }]);
    assert.ok(cells(t, path.join(__dirname, '..', '.fankeel')).some((c) => c.page === 'work-card' && c.url.startsWith(CARD_ORIGIN)), 'work-card is a cell');
    const conf = JSON.parse(text);
    const on = (s) => /127\.0\.0\.1:28901\b|--port 28901\b/.test(String(s));
    assert.deepEqual(conf.pages.filter((p) => on(p.url) || Object.values(p.states || {}).some(on)).map((p) => p.name), ['work-card']);
    assert.deepEqual(conf.origins.filter((o) => on(o.origin) || on(o.start)).map((o) => o.origin), [CARD_ORIGIN]);
});
