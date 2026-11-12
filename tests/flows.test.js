'use strict';

// docs-1: the four generated pipeline diagrams, each against its snapshot
// under tests/fixtures/flows/. A change to CLASSES, the plugin manifest's
// hooks, agentsFor or gateErrors changes a snapshot on purpose: regenerate it
// with `node -e` over flow(name) and read the diff before committing it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { FULL_ROUTE } = require('../lib/stages.js');
const { stageGate, gateErrors } = require('../lib/stagegate.js');
const { FLOW_NAMES, flow, drill, gateKeys } = require('../lib/flows.js');

const FIX = path.join(__dirname, 'fixtures', 'flows');
const snap = (name) => fs.readFileSync(path.join(FIX, name + '.mmd'), 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');

test('FLOW_NAMES is the four diagrams, in the order the docs place them', () => {
    assert.deepEqual(FLOW_NAMES, ['route', 'hooks', 'agents', 'gate']);
});

for (const name of FLOW_NAMES) {
    test('flow(' + name + ') matches its snapshot', () => {
        const out = flow(name);
        assert.equal(out.split('\n')[0], '%% flow:' + name);
        assert.equal(out, snap(name));
    });
}

test('drill(stage) opens one stage: its dispatch hooks, its agents, its gate hooks', () => {
    for (const stage of FULL_ROUTE) {
        const out = drill(stage);
        assert.equal(out.split('\n')[0], '%% flow:drill:' + stage);
        assert.match(out, /SubagentStart · brief\.js/);
        assert.match(out, /PreToolUse · gate\.js/);
        assert.match(out, /fankeel-reader · sonnet/);
    }
    assert.equal(drill('build'), snap('drill-build'));
    assert.match(drill('build'), /fankeel-implementer/);
    assert.doesNotMatch(drill('survey'), /fankeel-implementer/);
    assert.equal(drill(' Build '), drill('build'));
});

test('an unknown flow or stage throws rather than drawing nothing', () => {
    assert.throws(() => flow('nope'), /unknown flow "nope"/);
    assert.throws(() => drill('nope'), /unknown stage "nope"/);
});

test('gateKeys throws when gateErrors drops a check the gate diagram draws', () => {
    const errors = gateErrors.toString().replace('unreturned(file)', 'stillOut(file)');
    assert.throws(() => gateKeys(errors, stageGate.toString()), /no longer contains `unreturned\(file\)`/);
});

test('gateKeys throws when stageGate no longer passes readGate an options object', () => {
    assert.deepEqual(gateKeys(gateErrors.toString(), stageGate.toString()), ['pause', 'plain', 'floor', 'ids', 'patrol']);
    const bare = stageGate.toString().replace(/\{\s*pause:[^}]*\}/, 'opts');
    assert.throws(() => gateKeys(gateErrors.toString(), bare), /stageGate options not found/);
});

// The region scanner and the CLI over tests/fixtures/flows/page.md, copied to
// a scratch root so gen never writes into the fixture or the real
// assets/station/flows.json.
const { spawnSync } = require('node:child_process');
const { regionsIn, renderRegions, modelOf } = require('../lib/flows.js');
const { main, flowsJson } = require('../scripts/flows.js');
const tmp = require('./tmp.js');

const PAGE = () => fs.readFileSync(path.join(FIX, 'page.md'), 'utf8').replace(/\r\n/g, '\n');

function fixtureRoot() {
    const dir = tmp('fankeel-flows-');
    fs.writeFileSync(path.join(dir, 'page.md'), PAGE());
    return dir;
}

test('regionsIn lists each region at its marker line, hand included, fenced examples skipped', () => {
    const regions = regionsIn(PAGE());
    assert.deepEqual(regions.map((r) => [r.name, r.line]), [['route', 5], ['hand', 14], ['gate', 30]]);
    assert.equal(regions[1].body, '```mermaid\nflowchart LR\n  idea --> sketch\n```');
    assert.equal(regions[2].body, '');
    assert.deepEqual(regionsIn('<!-- flow:route -->\nno closer\n'), []);
});

test('renderRegions rewrites generated regions only, keeps line endings, and is idempotent', () => {
    const text = PAGE();
    const out = renderRegions(text);
    const regions = regionsIn(out);
    assert.equal(regions[0].body, '```mermaid\n' + flow('route') + '\n```');
    assert.equal(regions[1].body, regionsIn(text)[1].body);
    assert.equal(regions[2].body, '```mermaid\n' + flow('gate') + '\n```');
    assert.ok(out.includes('```md\n<!-- flow:gate -->\n<!-- /flow -->\n```'));
    assert.equal(renderRegions(out), out);
    assert.equal(renderRegions(text.replace(/\n/g, '\r\n')), out.replace(/\n/g, '\r\n'));
    assert.throws(() => renderRegions('<!-- flow:nope -->\n<!-- /flow -->\n'), /unknown flow "nope" at line 1/);
});

test('check names each stale region and writes nothing; gen rewrites them and writes flows.json; check then passes', () => {
    const dir = fixtureRoot();
    const file = path.join(dir, 'page.md');
    let r = main(['check', '--root', dir, 'page.md']);
    assert.deepEqual(r, { code: 1, lines: ['flows: page.md:5 route stale', 'flows: page.md:30 gate stale'] });
    assert.equal(fs.readFileSync(file, 'utf8'), PAGE());
    assert.equal(fs.existsSync(path.join(dir, 'assets', 'station', 'flows.json')), false);

    r = main(['gen', '--root', dir, 'page.md']);
    assert.deepEqual(r, { code: 0, lines: ['flows: page.md 2 region(s) written', 'flows: assets/station/flows.json written'] });
    assert.equal(fs.readFileSync(file, 'utf8'), renderRegions(PAGE()));

    r = main(['check', '--root', dir, 'page.md']);
    assert.deepEqual(r, { code: 0, lines: ['flows: 2 region(s) current'] });

    const json = JSON.parse(fs.readFileSync(path.join(dir, 'assets', 'station', 'flows.json'), 'utf8'));
    assert.equal(json.version, 1);
    assert.equal(json.route, flow('route'));
    assert.deepEqual(Object.keys(json.stages), FULL_ROUTE);
    assert.equal(json.stages.build, drill('build'));
});

test('the CLI exits 1 on an unknown region name and 2 with no subcommand', () => {
    const dir = tmp('fankeel-flows-');
    fs.writeFileSync(path.join(dir, 'bad.md'), '<!-- flow:nope -->\n<!-- /flow -->\n');
    const cli = path.join(__dirname, '..', 'scripts', 'flows.js');
    let r = spawnSync(process.execPath, [cli, 'check', '--root', dir, 'bad.md'], { encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.equal(r.stdout, 'flows: bad.md unknown flow "nope" at line 1\n');
    r = spawnSync(process.execPath, [cli], { encoding: 'utf8' });
    assert.equal(r.status, 2);
    assert.match(r.stdout, /^usage: node scripts\/flows\.js gen/);
});

test('the committed assets/station/flows.json is what gen writes now', () => {
    const file = path.join(__dirname, '..', 'assets', 'station', 'flows.json');
    assert.equal(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), flowsJson());
});

// A missing agent file must fail the draw, not label the node '?'.
test('modelOf reads an agent model and throws when the agent file is missing', () => {
    assert.throws(() => modelOf('fankeel-nope-missing'), /ENOENT/);
    const model = modelOf('fankeel-reader');
    assert.equal(typeof model, 'string');
    assert.notEqual(model, '?');
});
