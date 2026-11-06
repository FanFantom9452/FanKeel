'use strict';
// station-74: a finished task shows its card under the six-field record; a task with none shows what it showed before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const V = require('../assets/station/station.js');
const taskcard = require('../lib/taskcard.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-2222-4222-8222-222222222222';
const FIELDS = { ask: '留一份紀錄。', did: ['寫六欄紀錄'], why: '原本沒有。', checked: '測試全過。', cost: '$1.00。', left: '沒有。' };
const CARD = { id: SID, task: '任務卡', route: ['build', 'land'], walked: ['build', 'land'], gate: { stage: 'land', header: '收工', picked: '合併' },
    stopped: [{ kind: 'push', command: 'git push origin main', queued: false }], record: { file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x' },
    merge: { sha: 'abcdef123', stat: '1 file changed, 2 insertions(+)' }, suite: { ok: true, pass: 10, fail: 0, command: 'npm test' },
    judgements: ['2026-11-06-x.md'], leftover: { branch: true, worktree: false, name: 'fk/aaaaaaaa' } };

// A finished task is not active; the card's git calls run off the gather, so the first gather starts them and a later one has the card.
async function rows(extra) {
    const base = tmp('fankeel-task-card-');
    const cfg = path.join(base, 'cfg');
    const r = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r);
    cp.execFileSync('git', ['-C', r, 'init', '-q', '-b', 'main']);
    cp.execFileSync('git', ['-C', r, '-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'base']);
    const now = Date.now();
    registry.writeSession(r, SID, Object.assign({ task: 't', project: 'ws', stage: 'land', route: ['build', 'land'], active: false, claims: [],
        started: new Date(now - 3600e3).toISOString(), updated: new Date(now - 60e3).toISOString(), configDir: cfg }, extra));
    fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({
        pid: process.pid, sessionId: SID, cwd: r, startedAt: new Date(now - 3600e3).toISOString(),
        procStart: 0, version: '2.0.0', kind: 'interactive', entrypoint: 'cli', status: 'idle' }));
    const out = () => JSON.parse(station.serialize(station.gather({ configDir: cfg }), {}).replace(/^window\.STATION = /, '').replace(/;\n$/, '')).sessions;
    out();
    await taskcard.settled();
    return out();
}

test('a finished task with a recent record carries a card; one without carries null', async () => {
    const rec = { at: new Date().toISOString(), file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x', fields: FIELDS };
    const got = (await rows({ record: rec })).find((s) => s.id === SID);
    assert.equal(got.card.task, 't');
    assert.equal(got.card.record.anchor, 'r-x');
    assert.equal((await rows({})).find((s) => s.id === SID).card, null);
    const old = Object.assign({}, rec, { at: '2020-01-01T00:00:00.000Z' });
    assert.equal((await rows({ record: old })).find((s) => s.id === SID).card, null);
});

test('the record page draws the card in its own section, below the six fields', () => {
    const html = V.recordPageHtml({ id: 'a', state: 'down', record: { file: 'f', anchor: 'r', fields: FIELDS }, card: CARD });
    assert.match(html, /data-block="record-page"/);
    assert.match(html, /data-block="task-card"/);
    for (const s of ['build → land', '收工', '合併', 'git push origin main', 'abcdef123', '1 file changed', 'npm test', '2026-11-06-x.md', 'fk/aaaaaaaa']) assert.ok(html.includes(s), s);
    assert.equal([...html.split('data-block="task-card"')[0].matchAll(/<dt>/g)].length, 6);
});

test('with no card the record page is what it was, and card text is escaped', () => {
    const plain = V.recordPageHtml({ id: 'a', record: { file: 'f', fields: FIELDS }, card: null });
    assert.doesNotMatch(plain, /task-card/);
    const bad = V.recordPageHtml({ id: 'a', record: { file: 'f', fields: FIELDS }, card: Object.assign({}, CARD, { judgements: ['<script>x</script>'] }) });
    assert.doesNotMatch(bad, /<script>/);
});

test('cardFor never runs git while the gather waits: the first ask answers null, a later one has the card', async () => {
    const cp = require('node:child_process');
    const spawnSync = cp.spawnSync;
    delete require.cache[require.resolve('../lib/taskcard.js')];
    let calls = 0;
    cp.spawnSync = (...a) => { calls++; return spawnSync(...a); };
    try {
        const fresh = require('../lib/taskcard.js');
        const root = tmp('fankeel-task-card-async-');
        const gitIn = (...a) => require('node:child_process').execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
        gitIn('init', '-q', '-b', 'main');
        gitIn('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'base');
        registry.ensureLayout(root);
        const data = { task: 't', route: [], active: false, claims: [], started: new Date().toISOString(), updated: new Date().toISOString(),
            record: { at: new Date().toISOString(), file: 'f', anchor: 'a' } };
        registry.writeSession(root, SID, data);
        calls = 0;
        assert.equal(fresh.cardFor(root, SID, data), null);
        assert.equal(calls, 0);
        await fresh.settled();
        assert.equal(calls, 0);
        assert.equal(fresh.cardFor(root, SID, data).task, 't');
    } finally {
        cp.spawnSync = spawnSync;
        delete require.cache[require.resolve('../lib/taskcard.js')];
    }
});
