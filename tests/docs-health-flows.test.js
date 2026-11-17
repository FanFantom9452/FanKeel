'use strict';
// docs-16: the 文件 page's health row carries a flows cell — docs-audit already
// counts a stale or unknown generated flow region as a defect — and the two
// reference pages this batch left behind say what the code does.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const docs = require('../lib/docs.js');
const flows = require('../lib/flows.js');
const station = require('../lib/station.js');
const health = require('../scripts/docs-health.js');
const tmp = require('./tmp.js');

const REPO = path.join(__dirname, '..');
const NOW = Date.UTC(2026, 10, 13, 12, 0, 0);
const HEAD = '---\nstatus: current\nlast_verified: 2026-11-13\n---\n\n# Guide\n\n';
const region = (name, body) => ['<!-- flow:' + name + ' -->', body, '<!-- /flow -->'].join('\n');
const STALE = '```mermaid\nflowchart TB\n  old --> route\n```';
const page = (...rel) => fs.readFileSync(path.join(REPO, ...rel), 'utf8');

function project(files) {
    const root = tmp('fankeel-docs-health-flows-');
    for (const [rel, body] of Object.entries(files)) {
        const full = path.join(root, ...rel.split('/'));
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, body);
    }
    docs.write(root, docs.PRESETS.flat);
    return root;
}

test('a stale generated region and an unknown one fill the flows cell, path:line and name each', () => {
    const stale = HEAD + region('route', STALE) + '\n';
    const unknown = HEAD + region('routes', STALE) + '\n';
    const root = project({ 'docs/README.md': '# docs\n\n- [a](a.md)\n- [b](b.md)\n', 'docs/a.md': stale, 'docs/b.md': unknown });
    const p = health.health([{ pkey: 'f', name: 'flows', dir: root }], NOW).projects[0];
    assert.equal(p.cells.flows.n, 2);
    assert.deepEqual(p.cells.flows.items.slice().sort((x, y) => x.path.localeCompare(y.path)), [
        { path: 'docs/a.md:' + flows.regionsIn(stale)[0].line, name: 'route', unknown: false },
        { path: 'docs/b.md:' + flows.regionsIn(unknown)[0].line, name: 'routes', unknown: true },
    ]);
});

test('a region matching what lib/flows.js draws leaves the flows cell null', () => {
    const root = project({ 'docs/README.md': '# docs\n\n- [a](a.md)\n', 'docs/a.md': HEAD + flows.renderRegions(region('route', '')) + '\n' });
    assert.equal(health.health([{ pkey: 'g', name: 'fresh', dir: root }], NOW).projects[0].cells.flows, null);
});

test('drive.md says the handover answer writes handoverAt through registry.handover', () => {
    const text = page('docs', '90-agent', 'reference', 'drive.md');
    assert.match(text, /`handoverAt`/);
    assert.match(text, /`registry\.handover`/);
    assert.match(text, /`registry\.gateClose`/);
});

test('registry.md counts no station files by hand: EMITTED is the list', () => {
    const text = page('docs', '90-agent', 'reference', 'registry.md');
    for (const stale of [/five files/, /four siblings/, /sixth `EMITTED`/, /excludes all five/, /three assets/]) assert.doesNotMatch(text, stale);
    assert.match(text, /every name in `EMITTED`/);
    assert.ok(station.EMITTED.length >= 6, 'index.html, app.js, app.css, station-data.js, flows.json and detail all stay emitted');
    assert.ok(station.EMITTED.includes('station/detail'), 'the one directory the detail row names');
});
