'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { execFileSync, spawnSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const RECORD = path.join(__dirname, '..', 'scripts', 'record.js');
const LEAVE = path.join(__dirname, '..', 'hooks', 'leave.js');
const SID = 'abcd1234-1111-4111-8111-111111111111';
const ID8 = SID.slice(0, 8);
const DAY = new Date().toISOString().slice(0, 10);

// A registry root with one entry, a secret word list, and a fake Claude config
// dir holding the main transcript plus one subagent transcript.
function fixture(entry) {
    const base = tmp('fankeel-autopack-');
    const root = path.join(base, 'ws');
    const cfg = path.join(base, 'cfg');
    registry.ensureLayout(root);
    fs.writeFileSync(path.join(root, '.fankeel', 'sensitive.txt'), 'Trovara\n');
    const now = new Date().toISOString();
    registry.writeSession(root, SID, Object.assign({ started: now, updated: now, configDir: cfg, claims: [] }, entry));
    const dir = path.join(cfg, 'projects', 'p');
    fs.mkdirSync(path.join(dir, SID, 'subagents'), { recursive: true });
    const main = path.join(dir, SID + '.jsonl');
    const line = (t) => JSON.stringify({ type: 'user', timestamp: now, message: { role: 'user', content: t } }) + '\n';
    fs.writeFileSync(main, line('main talks about trovara'));
    fs.writeFileSync(path.join(dir, SID, 'subagents', 'a.jsonl'), line('subagent line'));
    return { base, root, cfg, main };
}

const bundles = (root) => path.join(root, '.fankeel', 'bundles');
const bundleOf = (root) => {
    try { return fs.readdirSync(bundles(root)).filter((n) => n.endsWith('-' + ID8 + '.jsonl.gz')); } catch (e) { return []; }
};
const logOf = (root) => {
    try { return fs.readFileSync(path.join(bundles(root), 'autopack.log'), 'utf8'); } catch (e) { return ''; }
};

// Bounded poll on an explicit condition; the assertion is the condition, never the wait.
async function until(cond, what) {
    const end = Date.now() + 20000;
    while (Date.now() < end) {
        if (cond()) return;
        await new Promise((r) => setTimeout(r, 50));
    }
    assert.fail('timed out waiting for ' + what);
}
const settled = (root) => () => /\b(ok|skip|fail) /.test(logOf(root)) && !fs.existsSync(path.join(bundles(root), ID8 + '.lock'));
const count = (root, word) => (logOf(root).match(new RegExp(' ' + ID8 + ' ' + word, 'g')) || []).length;

function leave(f, extra) {
    execFileSync(process.execPath, [LEAVE], {
        input: JSON.stringify({ session_id: SID, transcript_path: f.main, cwd: f.root, reason: 'other', hook_event_name: 'SessionEnd', ...extra }),
        env: { ...process.env, CLAUDE_CONFIG_DIR: f.cfg }, encoding: 'utf8',
    });
}

test('task.js down with no record packs a masked bundle that record.js lists', async () => {
    const f = fixture({ task: 'survey work', stage: 'survey', route: ['survey', 'design'], active: true });
    execFileSync(process.execPath, [TASK, 'down', '--session', SID, '--root', f.root], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: f.cfg } });
    const name = DAY + '-' + ID8 + '.jsonl.gz';
    await until(() => fs.existsSync(path.join(bundles(f.root), name)), name);
    const text = zlib.gunzipSync(fs.readFileSync(path.join(bundles(f.root), name))).toString('utf8');
    assert.match(text, /subagent line/);
    assert.match(text, /main talks about/);
    assert.doesNotMatch(text, /trovara/i);
    await until(settled(f.root), 'pack to settle');
    const out = execFileSync(process.execPath, [RECORD, 'sessions', '--list', '--root', f.root], { encoding: 'utf8' });
    assert.ok(out.includes(ID8), out);
});

test('autoPack logs a start line before the result line', async () => {
    const f = fixture({ active: false });
    assert.equal(require('../lib/autopack.js').autoPack(f.root, SID), true);
    assert.equal(count(f.root, 'start'), 1);
    await until(settled(f.root), 'pack to settle');
    const log = logOf(f.root);
    assert.ok(log.indexOf(' ' + ID8 + ' start') < log.search(/ (ok|skip|fail) /), log);
});

test('packing twice leaves one bundle and never touches records/sessions', async () => {
    const f = fixture({ task: 'x', stage: 'survey', route: ['survey'], active: false });
    fs.mkdirSync(bundles(f.root), { recursive: true });
    const old = path.join(bundles(f.root), '2020-01-01-' + ID8 + '.jsonl.gz');
    fs.writeFileSync(old, 'old');
    fs.utimesSync(old, new Date(2020, 0, 1), new Date(2020, 0, 1));
    const kept = path.join(f.root, 'docs', '90-agent', 'records', 'sessions', '2020-01-01-' + ID8 + '.jsonl.gz');
    fs.mkdirSync(path.dirname(kept), { recursive: true });
    fs.writeFileSync(kept, 'committed');
    const pack = () => execFileSync(process.execPath, [RECORD, 'session', '--auto', '--session', SID, '--root', f.root], { encoding: 'utf8' });
    pack();
    pack();
    assert.deepEqual(bundleOf(f.root), [DAY + '-' + ID8 + '.jsonl.gz']);
    assert.equal(fs.readFileSync(kept, 'utf8'), 'committed');
});

test('leave.js packs an ask entry once, skips an unchanged transcript, repacks a touched one', async () => {
    const f = fixture({ active: false });
    leave(f);
    await until(() => bundleOf(f.root).length === 1 && settled(f.root)(), 'first bundle');
    const file = path.join(bundles(f.root), bundleOf(f.root)[0]);
    const first = fs.statSync(file).mtimeMs;
    assert.equal(count(f.root, 'ok'), 1);

    leave(f);
    await until(() => count(f.root, 'skip') === 1 && settled(f.root)(), 'skip line');
    assert.equal(fs.statSync(file).mtimeMs, first);
    assert.equal(count(f.root, 'ok'), 1);

    const later = new Date(Date.now() + 5000);
    fs.utimesSync(f.main, later, later);
    leave(f);
    await until(() => count(f.root, 'ok') === 2 && settled(f.root)(), 'repack');
    assert.ok(fs.statSync(path.join(bundles(f.root), bundleOf(f.root)[0])).mtimeMs > first);
    assert.equal(bundleOf(f.root).length, 1);
});

test('a fresh lock makes --auto skip; a lock older than ten minutes is taken over', () => {
    const f = fixture({ active: false });
    fs.mkdirSync(bundles(f.root), { recursive: true });
    const lock = path.join(bundles(f.root), ID8 + '.lock');
    fs.writeFileSync(lock, '');
    const pack = () => execFileSync(process.execPath, [RECORD, 'session', '--auto', '--session', SID, '--root', f.root], { encoding: 'utf8' });
    assert.match(pack(), /^skip: another pack/);
    assert.deepEqual(bundleOf(f.root), []);
    assert.ok(fs.existsSync(lock));
    const stale = new Date(Date.now() - 11 * 60 * 1000);
    fs.utimesSync(lock, stale, stale);
    assert.match(pack(), /^bundle: /);
    assert.equal(bundleOf(f.root).length, 1);
    assert.equal(fs.existsSync(lock), false);
});

const packAuto = (f, flag) => execFileSync(process.execPath, [RECORD, 'session', flag || '--auto', '--session', SID, '--root', f.root], { encoding: 'utf8' });

test('--auto packs the sessions it adopted and deletes their older bundles', () => {
    const other = 'eeeeeeee-2222-4222-8222-222222222222';
    const f = fixture({ active: false, sessions: [other] });
    fs.mkdirSync(bundles(f.root), { recursive: true });
    const old = path.join(bundles(f.root), '2020-01-01-eeeeeeee.jsonl.gz');
    fs.writeFileSync(old, 'old');
    fs.utimesSync(old, new Date(2020, 0, 1), new Date(2020, 0, 1));
    packAuto(f);
    assert.equal(fs.existsSync(old), false);
    assert.equal(bundleOf(f.root).length, 1);
});

test('a record-less --auto pack leaves the registry entry without a record', () => {
    const f = fixture({ active: false });
    packAuto(f);
    assert.equal(bundleOf(f.root).length, 1);
    assert.equal(registry.readSession(f.root, SID).record, undefined);
});

test('--closed is --auto: no record needed, one log line, lock freed', () => {
    const f = fixture({ active: false });
    assert.match(packAuto(f, '--closed'), /^bundle: /);
    assert.equal(bundleOf(f.root).length, 1);
    assert.equal(count(f.root, 'ok'), 1);
    assert.equal(fs.existsSync(path.join(bundles(f.root), ID8 + '.lock')), false);
});

test('a pack that bails frees its lock, so the next run is not skipped', () => {
    const f = fixture({ active: false });
    fs.rmSync(f.main);
    fs.rmSync(path.join(path.dirname(f.main), SID), { recursive: true });
    const run = () => spawnSync(process.execPath, [RECORD, 'session', '--auto', '--session', SID, '--root', f.root], { encoding: 'utf8' });
    const first = run();
    assert.notEqual(first.status, 0);
    assert.equal(fs.existsSync(path.join(bundles(f.root), ID8 + '.lock')), false);
    const second = run();
    assert.doesNotMatch(second.stdout, /skip: another pack/);
    assert.match(second.stderr + second.stdout, /no transcript/);
    assert.equal(count(f.root, 'fail'), 2);
});

test('a repack on a later day leaves one 對話紀錄 line, pointing at the new bundle', () => {
    const f = fixture({ active: false, record: { at: new Date().toISOString(), file: 'records/2020-01.md', anchor: 'r-x', fields: {} } });
    const month = path.join(f.root, 'records', '2020-01.md');
    fs.mkdirSync(path.dirname(month), { recursive: true });
    fs.writeFileSync(month, '# m\n\n<a id="r-x"></a>\n\n## one\n\n- 對話紀錄：.fankeel/bundles/2020-01-01-' + ID8 + '.jsonl.gz（0.1 MB，local）\n');
    packAuto(f);
    const lines = fs.readFileSync(month, 'utf8').split('\n').filter((l) => l.startsWith('- 對話紀錄：'));
    assert.equal(lines.length, 1);
    assert.ok(lines[0].includes(DAY + '-' + ID8), lines[0]);
});
