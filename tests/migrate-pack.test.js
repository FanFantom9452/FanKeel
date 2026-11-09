'use strict';
// lib/migrate-pack.js (record-3, docs/90-agent/judgements/2026-11-08-whole-project-migrate.md §三
// and 2026-11-08-synology-blacklist-migrate.md): the ZIP a project travels in.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const zip = require('../lib/zip.js');
const registry = require('../lib/registry.js');
const { projectSlug } = require('../lib/slug.js');
const mp = require('../lib/migrate-pack.js');
const tmp = require('./tmp.js');

const ID = '11111111-2222-3333-4444-555555555555';

function put(base, rel, text) {
    const file = path.join(base, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

function fixture() {
    const base = path.resolve(tmp('fankeel-migrate-pack-'));
    const root = path.join(base, 'a', 'proj');
    const cfg = path.join(base, 'a', 'cfg');
    registry.ensureLayout(root);
    registry.writeSession(root, ID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-11-01T10:20:30.000Z', updated: '2026-11-01T11:00:00.000Z', configDir: 'C:\\Users\\Owner\\.claude',
        host: 'OLD-PC', version: '0.100.0', worktree: 'D:\\wt' });
    put(root, '.fankeel/build/task-20261101T102030/plan.md', 'plan body');
    put(root, '.fankeel/bundles/b1.jsonl.gz', 'gz');
    put(root, '.fankeel/cards/c1.json', '{}');
    put(root, '.fankeel/remote.json', 'secret');
    put(root, '.fankeel/peers.json', 'secret');
    put(root, '.fankeel/serve.json', 'secret');
    put(root, '.fankeel/station/x.js', 'x');
    put(root, '.fankeel/tmp/y', 'y');
    put(root, '.fankeel/worktrees/w/z', 'z');
    put(cfg, '.credentials.json', 'secret');
    put(cfg, 'projects/some-other-slug/' + ID + '.jsonl', '{"a":1}\n');
    put(cfg, 'projects/some-other-slug/' + ID + '/subagents/agent-1.jsonl', '{"b":2}\n');
    put(cfg, 'projects/' + projectSlug(root) + '/memory/MEMORY.md', '- note');
    return { base, root, cfg };
}

test('collect carries sessions, build, transcripts, memory and the archives, and nothing machine-bound', () => {
    const f = fixture();
    const names = mp.collect(f.root, f.cfg).entries.map((e) => e.name).sort();
    assert.deepEqual(names, [
        'build/task-20261101T102030/plan.md', 'fankeel/bundles/b1.jsonl.gz', 'fankeel/cards/c1.json', 'memory/MEMORY.md',
        'sessions/' + ID + '.json', 'transcripts/' + ID + '.jsonl', 'transcripts/' + ID + '/subagents/agent-1.jsonl',
    ]);
    const zipNames = zip.read(mp.pack(f.root, f.cfg, new Date('2026-11-09T00:00:00Z'))).map((e) => e.name);
    assert.equal(zipNames[0], 'manifest.json');
    for (const bad of ['remote.json', 'peers.json', '.credentials.json', 'serve.json', 'station/', 'tmp/', 'worktrees/']) {
        assert.ok(!zipNames.some((n) => n.includes(bad)), bad);
    }
});

test('the session entry travels without configDir, host, version or worktree', () => {
    const f = fixture();
    const e = mp.collect(f.root, f.cfg).entries.find((x) => x.name === 'sessions/' + ID + '.json');
    const data = JSON.parse(e.data.toString('utf8'));
    for (const k of ['configDir', 'host', 'version', 'worktree']) assert.ok(!(k in data), k);
    assert.equal(data.task, 't');
});

test('unpack on another machine: counts, sha256, inactive entries, transcripts under the new slug', () => {
    const a = fixture();
    const buf = mp.pack(a.root, a.cfg, new Date('2026-11-09T00:00:00Z'));
    const manifest = JSON.parse(zip.read(buf).find((e) => e.name === 'manifest.json').data.toString('utf8'));
    for (const row of manifest.files) {
        const data = zip.read(buf).find((e) => e.name === row.name).data;
        assert.equal(crypto.createHash('sha256').update(data).digest('hex'), row.sha256, row.name);
    }
    const base = path.resolve(tmp('fankeel-migrate-b-'));
    const root = path.join(base, 'elsewhere', 'proj');
    const cfg = path.join(base, 'cfgB');
    fs.mkdirSync(root, { recursive: true });
    const r = mp.unpack(buf, root, cfg, new Date('2026-11-09T01:00:00Z'));
    assert.deepEqual(r, { sessions: 1, files: manifest.files.length, skipped: 0 });
    const moved = registry.readSession(root, ID);
    assert.equal(moved.active, false);
    assert.equal(moved.ended.reason, 'migrated');
    assert.equal(moved.configDir, cfg);
    assert.equal(fs.readFileSync(path.join(cfg, 'projects', projectSlug(root), ID + '.jsonl'), 'utf8'), '{"a":1}\n');
    assert.equal(fs.readFileSync(path.join(cfg, 'projects', projectSlug(root), 'memory', 'MEMORY.md'), 'utf8'), '- note');
    assert.equal(fs.readFileSync(path.join(root, '.fankeel', 'build', 'task-20261101T102030', 'plan.md'), 'utf8'), 'plan body');
    assert.equal(fs.readFileSync(path.join(root, '.fankeel', 'bundles', 'b1.jsonl.gz'), 'utf8'), 'gz');
    assert.equal(mp.unpack(buf, root, cfg, new Date('2026-11-09T02:00:00Z')).skipped, manifest.files.length, 'a second unpack skips what is there');
});

test('a damaged entry stops unpack before anything is written', () => {
    const a = fixture();
    const entries = zip.read(mp.pack(a.root, a.cfg, new Date('2026-11-09T00:00:00Z')));
    const i = entries.findIndex((e) => e.name === 'memory/MEMORY.md');
    entries[i] = { name: entries[i].name, data: Buffer.from('tampered') };
    const root = path.resolve(tmp('fankeel-migrate-bad-'));
    assert.throws(() => mp.unpack(zip.write(entries), root, path.join(root, 'cfg'), new Date()), /memory\/MEMORY\.md.*sha256/);
    assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
});

test('an entry under a name that is not ours is counted skipped and written nowhere', () => {
    const body = Buffer.from('x');
    const manifest = { format: 1, project: 'p', slug: 's', created: '2026-11-09T00:00:00.000Z',
        files: [{ name: 'foo/x', bytes: 1, sha256: crypto.createHash('sha256').update(body).digest('hex') }] };
    const buf = zip.write([{ name: 'manifest.json', data: Buffer.from(JSON.stringify(manifest)) }, { name: 'foo/x', data: body }]);
    const base = path.resolve(tmp('fankeel-migrate-foo-'));
    const root = path.join(base, 'proj');
    fs.mkdirSync(root, { recursive: true });
    const r = mp.unpack(buf, root, path.join(base, 'cfg'), new Date());
    assert.ok(r.skipped >= 1);
    assert.equal(r.files, 0);
    assert.deepEqual(fs.readdirSync(base).sort(), ['proj']);
    assert.deepEqual(fs.readdirSync(root), []);
});

test('criterion 8: the ZIP payload is within 10% of what plan counts', () => {
    const f = fixture();
    const { spawnSync } = require('node:child_process');
    const out = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'migrate.js'), 'plan', '--root', f.root, '--config-dir', f.cfg], { encoding: 'utf8' });
    const planned = Number(/^total \d+ files (\d+) bytes$/m.exec(out.stdout)[1]);
    const { payload } = mp.collect(f.root, f.cfg);
    assert.ok(Math.abs(payload - planned) / planned < 0.1, planned + ' vs ' + payload);
});

test('synologyRoot finds the nearest ancestor holding .SynologyWorkingDirectory', () => {
    const base = path.resolve(tmp('fankeel-syn-'));
    fs.mkdirSync(path.join(base, 'sync', 'a', 'proj'), { recursive: true });
    assert.equal(mp.synologyRoot(path.join(base, 'sync', 'a', 'proj')), null);
    fs.writeFileSync(path.join(base, 'sync', '.SynologyWorkingDirectory'), '');
    assert.equal(mp.synologyRoot(path.join(base, 'sync', 'a', 'proj')), path.join(base, 'sync'));
});
