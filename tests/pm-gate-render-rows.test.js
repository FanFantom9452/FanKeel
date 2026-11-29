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
