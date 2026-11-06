'use strict';
// station-78: station.write() is what the short-lived hooks run; a task finished in the last 14 days must have its card on that static page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const taskcard = require('../lib/taskcard.js');
const tmp = require('./tmp.js');

const SID = 'cccccccc-3333-4333-8333-333333333333';

function seed(at) {
    const base = tmp('fankeel-taskcard-static-');
    const cfg = path.join(base, 'cfg');
    const r = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(r, { recursive: true });
    const git = (...a) => execFileSync('git', ['-C', r, ...a], { encoding: 'utf8' });
    git('init', '-q', '-b', 'main');
    git('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'base');
    registry.ensureLayout(r);
    const now = Date.now();
    registry.writeSession(r, SID, { task: 't', project: 'ws', stage: 'land', route: ['build', 'land'], active: false, claims: [],
        started: new Date(now - 3600e3).toISOString(), updated: new Date(now - 60e3).toISOString(), configDir: cfg,
        record: { at: at || new Date().toISOString(), file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x', fields: {} } });
    fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({
        pid: process.pid, sessionId: SID, cwd: r, startedAt: new Date(now - 3600e3).toISOString(),
        procStart: 0, version: '2.0.0', kind: 'interactive', entrypoint: 'cli', status: 'idle' }));
    return { cfg, r };
}

// The static page the hooks leave behind: station/station-data.js beside the index.html write() returns.
function cardOnPage(written) {
    const text = fs.readFileSync(path.join(path.dirname(written.file), 'station', 'station-data.js'), 'utf8');
    const sessions = JSON.parse(text.replace(/^window\.STATION = /, '').replace(/;\n$/, '')).sessions;
    return sessions.find((s) => s.id === SID).card;
}

test('write(): the first page has no card, the card is left on disk, the next write() carries it', async () => {
    const { cfg, r } = seed();
    assert.equal(cardOnPage(station.write({ configDir: cfg })), null);
    await taskcard.settled();
    assert.ok(fs.existsSync(path.join(r, '.fankeel', 'cards', SID + '.json')));
    assert.equal(cardOnPage(station.write({ configDir: cfg })).task, 't');
});

test('a card file made for another record is not served', () => {
    const { r } = seed();
    const file = path.join(r, '.fankeel', 'cards', SID + '.json');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ at: '2026-11-06T12:00:00.000Z', card: { task: 'stale' } }));
    assert.equal(taskcard.cardFor(r, SID, registry.readSession(r, SID)), null);
});
