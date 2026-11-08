'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const gatepage = require('../lib/gatepage.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function seed(withStation) {
    const root = tmp('fankeel-judge-station-');
    const cfg = path.join(root, 'cfg');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'pick', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString(), configDir: cfg });
    if (withStation) {
        fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
        fs.writeFileSync(path.join(cfg, 'fankeel', 'serve.json'), JSON.stringify({ pid: 1, port: 28888, url: 'http://127.0.0.1:28888/', started: 'x' }));
    }
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n');
    fs.writeFileSync(path.join(root, 'brief.md'), '# Which ramp?\n\noptions: a, b\n');
    fs.writeFileSync(path.join(root, 'answer.md'), 'pick: b\nwhy: fewer stops\n');
    return root;
}

function record(root) {
    return execFileSync(process.execPath, [SCRIPT, 'record', '--session', A, '--brief', path.join(root, 'brief.md'),
        '--answer', path.join(root, 'answer.md'), '--slug', 'ramp', '--root', root], { encoding: 'utf8' });
}

test('record without html: yes still writes the page and prints the station url', () => {
    const root = seed(true);
    const out = record(root);
    const html = fs.readdirSync(path.join(root, 'docs', 'judgements')).find((f) => f.endsWith('-ramp.html'));
    assert.ok(html, 'the page sits beside the record');
    assert.ok(!/^html:/m.test(out), 'html: is still only for a brief that asked');
    const want = 'http://127.0.0.1:28888' + gatepage.pagePath(A, 'docs/judgements/' + html);
    assert.ok(out.split('\n').includes('station: ' + want), out);
});

test('with no station recorded the line carries the route alone', () => {
    const root = seed(false);
    const out = record(root);
    assert.match(out, /^station: \/station\/page\/aaaaaaaa-1111-2222-3333-444444444444\/docs\/judgements\/.+-ramp\.html$/m);
});

test('pageFile serves an .html in a judgements directory and nothing else outside build', () => {
    const root = seed(false);
    record(root);
    const html = fs.readdirSync(path.join(root, 'docs', 'judgements')).find((f) => f.endsWith('.html'));
    assert.ok(gatepage.pageFile(root, 'docs/judgements/' + html), 'the judgement page');
    fs.writeFileSync(path.join(root, 'docs', 'other.html'), '<p>x</p>');
    assert.equal(gatepage.pageFile(root, 'docs/other.html'), null);
    assert.equal(gatepage.pageFile(root, 'docs/judgements/' + html.replace(/\.html$/, '.md')), null);
    fs.mkdirSync(path.join(root, '.git', 'judgements'), { recursive: true });
    fs.writeFileSync(path.join(root, '.git', 'judgements', 'x.html'), '<p>x</p>');
    assert.equal(gatepage.pageFile(root, '.git/judgements/x.html'), null);
});
