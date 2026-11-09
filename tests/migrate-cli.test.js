'use strict';
// scripts/migrate.js pack / unpack and the plan's Synology warning.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const zip = require('../lib/zip.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'migrate.js');
const ID = '11111111-2222-3333-4444-555555555555';
const run = (args, env) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', env: Object.assign({}, process.env, env) });

function project(base, name) {
    const root = path.join(base, name);
    registry.ensureLayout(root);
    registry.writeSession(root, ID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-11-01T10:20:30.000Z', updated: '2026-11-01T11:00:00.000Z', configDir: 'C:\\old' });
    fs.mkdirSync(path.join(root, '.fankeel', 'build', 'task-20261101T102030'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'build', 'task-20261101T102030', 'plan.md'), 'plan');
    return root;
}

test('pack without --to and without a synced ancestor refuses', () => {
    const base = path.resolve(tmp('fankeel-mig-cli-'));
    const root = project(base, 'proj');
    const r = run(['pack', '--root', root, '--config-dir', path.join(base, 'cfg')]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /pack needs --to <dir>: no \.SynologyWorkingDirectory above /);
});

test('pack under a synced folder lands in _fankeel-migrate/<name>/, atomically, and unpack reads it back', () => {
    const base = path.resolve(tmp('fankeel-mig-cli-'));
    fs.writeFileSync(path.join(base, '.SynologyWorkingDirectory'), '');
    const root = project(base, 'proj');
    const cfg = path.join(base, 'cfg');
    const out = run(['pack', '--root', root, '--config-dir', cfg]);
    assert.equal(out.status, 0, out.stderr);
    const drop = path.join(base, '_fankeel-migrate', 'proj');
    const names = fs.readdirSync(drop);
    assert.equal(names.length, 1);
    assert.match(names[0], /^migrate-proj-\d{8}T\d{6}-.+\.zip$/);
    assert.match(out.stdout, /^packed: /m);
    assert.ok(zip.read(fs.readFileSync(path.join(drop, names[0]))).some((e) => e.name === 'sessions/' + ID + '.json'));

    const base2 = path.resolve(tmp('fankeel-mig-cli-b-'));
    const root2 = path.join(base2, 'proj');
    fs.mkdirSync(root2, { recursive: true });
    const un = run(['unpack', '--root', root2, '--config-dir', path.join(base2, 'cfg'), '--from', drop]);
    assert.equal(un.status, 0, un.stderr);
    assert.match(un.stdout, /^unpacked: 1 sessions 2 files 0 skipped$/m);
    assert.equal(registry.readSession(root2, ID).ended.reason, 'migrated');
});

test('unpack of a ZIP with a changed byte exits 1 and writes nothing', () => {
    const base = path.resolve(tmp('fankeel-mig-cli-'));
    const root = project(base, 'proj');
    const to = path.join(base, 'drop');
    assert.equal(run(['pack', '--root', root, '--config-dir', path.join(base, 'cfg'), '--to', to]).status, 0);
    const file = path.join(to, fs.readdirSync(to)[0]);
    const entries = zip.read(fs.readFileSync(file)).map((e) => (e.name === 'build/task-20261101T102030/plan.md' ? { name: e.name, data: Buffer.from('changed') } : e));
    fs.writeFileSync(file, zip.write(entries));
    const root2 = path.join(base, 'elsewhere');
    fs.mkdirSync(root2);
    const un = run(['unpack', '--root', root2, '--config-dir', path.join(base, 'cfg2'), '--from', file]);
    assert.equal(un.status, 1);
    assert.match(un.stderr, /plan\.md does not match its sha256/);
    assert.equal(fs.existsSync(path.join(root2, '.fankeel')), false);
});

test('plan warns when Synology syncs .fankeel live, and stays quiet once the blacklist names it', () => {
    const base = path.resolve(tmp('fankeel-mig-cli-'));
    fs.writeFileSync(path.join(base, '.SynologyWorkingDirectory'), '');
    const root = project(base, 'proj');
    const local = path.join(base, 'local');
    const filter = path.join(local, 'SynologyDrive', 'data', 'session', '1', 'conf', 'blacklist.filter');
    fs.mkdirSync(path.dirname(filter), { recursive: true });
    fs.writeFileSync(filter, '[Common]\nblack_ext = "tmp"\n[Directory]\nblack_name = ""\n');
    const env = { LOCALAPPDATA: local };
    const args = ['plan', '--root', root, '--config-dir', path.join(base, 'cfg')];
    assert.match(run(args, env).stdout, /^warn: \.fankeel is being synced live by Synology Drive/m);
    fs.writeFileSync(filter, '[Common]\nblack_ext = "tmp"\n[Directory]\nblack_name = ".git,.fankeel"\n');
    assert.doesNotMatch(run(args, env).stdout, /^(warn|note):/m);
});

const NOTE = /^note: could not read the Synology blacklist, check that "\.fankeel" is on it$/m;

test('plan notes an unreadable Synology config instead of staying silent, and still exits 0', () => {
    const base = path.resolve(tmp('fankeel-mig-cli-'));
    fs.writeFileSync(path.join(base, '.SynologyWorkingDirectory'), '');
    const root = project(base, 'proj');
    const args = ['plan', '--root', root, '--config-dir', path.join(base, 'cfg')];
    const r = run(args, { LOCALAPPDATA: path.join(base, 'no-such-local') });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, NOTE);
    const unset = run(args, { LOCALAPPDATA: '' });
    assert.equal(unset.status, 0, unset.stderr);
    assert.match(unset.stdout, NOTE);
});

test('plan notes a blacklist.filter it cannot read instead of crashing', () => {
    const base = path.resolve(tmp('fankeel-mig-cli-'));
    fs.writeFileSync(path.join(base, '.SynologyWorkingDirectory'), '');
    const root = project(base, 'proj');
    const local = path.join(base, 'local');
    fs.mkdirSync(path.join(local, 'SynologyDrive', 'data', 'session', '1', 'conf', 'blacklist.filter'), { recursive: true });
    const r = run(['plan', '--root', root, '--config-dir', path.join(base, 'cfg')], { LOCALAPPDATA: local });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, NOTE);
});
