'use strict';

// The generated half of the docs' diagrams. A region between a `flow:<name>`
// opening comment and its `/flow` closer is lib/flows.js's output pasted in by
// `scripts/flows.js gen`; docs-audit regenerates it and names every region that
// no longer matches. `hand` marks a diagram somebody drew, and is left alone.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const docs = require('../lib/docs.js');
const flows = require('../lib/flows.js');
const audit = require('../scripts/docs-audit.js');
const tmp = require('./tmp.js');

const REPO = path.join(__dirname, '..');
const NOW = Date.UTC(2026, 10, 12, 12, 0, 0);
const HEAD = '---\nstatus: current\nlast_verified: 2026-11-12\n---\n\n# Guide\n\n';
const CLOSE = '<!-- /flow -->';
const region = (name, body) => ['<!-- flow:' + name + ' -->', body, CLOSE].join('\n');
const fresh = (name) => flows.renderRegions(region(name, ''));

function page(files) {
    const root = tmp('fankeel-flows-audit-');
    for (const [rel, body] of Object.entries(files)) {
        const full = path.join(root, ...rel.split('/'));
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, body);
    }
    docs.write(root, docs.PRESETS.flat);
    return root;
}

const STALE_BODY = '```mermaid\nflowchart TB\n  old --> route\n```';

test('a region that matches what lib/flows.js draws is no defect', () => {
    const root = page({ 'docs/guide.md': HEAD + fresh('route') + '\n' });
    const r = audit.sweep(root, 14, NOW);
    assert.deepEqual(r.flows, []);
});

test('a stale region is a defect naming its page, line and the command that fixes it', () => {
    const text = HEAD + region('route', STALE_BODY) + '\n';
    const root = page({ 'docs/guide.md': text });
    const r = audit.sweep(root, 14, NOW);
    const line = flows.regionsIn(text)[0].line;
    assert.deepEqual(r.flows, [{ file: 'docs/guide.md', line, name: 'route', unknown: false }]);
    assert.ok(audit.defects(r) >= 1);
    assert.ok(audit.report(r).includes('flow region docs/guide.md:' + line
        + ' route is stale — run node scripts/flows.js gen docs/guide.md'));
});

test('a hand region is never compared', () => {
    const text = HEAD + region('hand', '```mermaid\nflowchart TD\n  A --> B\n```') + '\n';
    assert.deepEqual(audit.staleFlows(text), []);
    const r = audit.sweep(page({ 'docs/guide.md': text }), 14, NOW);
    assert.deepEqual(r.flows, []);
});

test('a name lib/flows.js does not draw is named as such, not as stale', () => {
    const text = HEAD + region('routes', STALE_BODY) + '\n';
    const r = audit.sweep(page({ 'docs/guide.md': text }), 14, NOW);
    assert.equal(r.flows.length, 1);
    assert.equal(r.flows[0].unknown, true);
    assert.ok(audit.report(r).includes(' routes is not one of route, hooks, agents, gate'));
});

test('only current reference pages are read: a plan quoting a stale region is not', () => {
    const root = page({ 'docs/plans/2026-11-12-x.md': '# plan\n\n' + region('route', STALE_BODY) + '\n' });
    const r = audit.sweep(root, 14, NOW);
    assert.deepEqual(r.flows, []);
});

test('a fence inside a generated region is left out of the directory inventory', () => {
    const fence = '```mermaid\nflowchart LR\n  a["a.js"] --> b["b.js"] --> c["c.js"]\n```';
    const hooks = {};
    for (const n of ['a', 'b', 'c', 'd', 'e']) hooks['hooks/' + n + '.js'] = '// ' + n + '\n';
    const loose = audit.sweep(page({ ...hooks, 'docs/guide.md': HEAD + fence + '\n' }), 14, NOW);
    assert.equal(loose.diagrams.length, 1, 'the control: the same fence outside a region is an inventory');
    const wrapped = audit.sweep(page({ ...hooks, 'docs/guide.md': HEAD + region('hooks', fence) + '\n' }), 14, NOW);
    assert.deepEqual(wrapped.diagrams, []);
});

test('a route changed in CLASSES is a stale region until flows.js gen runs again', () => {
    const root = tmp('fankeel-flows-copy-');
    for (const dir of ['lib', 'scripts', 'hooks', 'agents', '.claude-plugin']) {
        fs.cpSync(path.join(REPO, dir), path.join(root, dir), { recursive: true });
    }
    fs.mkdirSync(path.join(root, 'assets', 'station'), { recursive: true });
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'guide.md'), HEAD + region('route', '') + '\n');
    docs.write(root, docs.PRESETS.flat);
    const node = (script, ...args) => {
        try {
            return execFileSync(process.execPath, [path.join(root, 'scripts', script), ...args], { cwd: root, encoding: 'utf8' });
        } catch (e) {
            return String(e.stdout || '');
        }
    };
    const STALE = /flow region docs\/guide\.md:\d+ route is stale — run node scripts\/flows\.js gen docs\/guide\.md/;

    assert.match(node('flows.js', 'gen', '--root', root, 'docs/guide.md'), /flows: docs\/guide\.md 1 region\(s\) written/);
    assert.doesNotMatch(node('docs-audit.js', '--root', root), STALE);

    const stages = path.join(root, 'lib', 'stages.js');
    const before = fs.readFileSync(stages, 'utf8');
    const SPIKE = "route: ['survey', 'build'],";
    assert.ok(before.includes(SPIKE), 'the copy of lib/stages.js no longer spells the spike route this way');
    fs.writeFileSync(stages, before.replace(SPIKE, "route: ['survey', 'design', 'build'],"));
    assert.match(node('docs-audit.js', '--root', root), STALE);

    node('flows.js', 'gen', '--root', root, 'docs/guide.md');
    assert.doesNotMatch(node('docs-audit.js', '--root', root), STALE);
});

test('the three architecture pages: every mermaid fence sits in a flow region, none is stale', () => {
    const pages = ['docs/02-architecture/pipeline.md', 'docs/02-architecture/layout.md', 'docs/01-guide/design.md'];
    const isFence = (l) => /^ {0,3}```+\s*mermaid\b/i.test(l);
    let hand = 0;
    let generated = 0;
    for (const rel of pages) {
        const text = fs.readFileSync(path.join(REPO, ...rel.split('/')), 'utf8');
        const regions = flows.regionsIn(text);
        const fences = text.split(/\r?\n/).filter(isFence).length;
        const inside = regions.reduce((n, r) => n + String(r.body).split(/\r?\n/).filter(isFence).length, 0);
        assert.equal(inside, fences, rel + ' has a mermaid fence outside every flow region');
        assert.deepEqual(audit.staleFlows(text), [], rel);
        for (const r of regions) if (r.name === 'hand') hand++; else generated++;
    }
    assert.equal(hand, 18, '19 drawn diagrams: one replaced by the hooks region, 18 kept as hand');
    assert.equal(generated, 4, 'route, hooks, agents and gate, once each');
});
