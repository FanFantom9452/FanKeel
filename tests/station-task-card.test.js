'use strict';
// station-74: a finished task shows its card under the six-field record; a task with none shows what it showed before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const V = require('../assets/station/station.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-2222-4222-8222-222222222222';
const FIELDS = { ask: '留一份紀錄。', did: ['寫六欄紀錄'], why: '原本沒有。', checked: '測試全過。', cost: '$1.00。', left: '沒有。' };
const CARD = { id: SID, task: '任務卡', route: ['build', 'land'], walked: ['build', 'land'], gate: { stage: 'land', header: '收工', picked: '合併' },
    stopped: [{ kind: 'push', command: 'git push origin main', queued: false }], record: { file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x' },
    merge: { sha: 'abcdef123', stat: '1 file changed, 2 insertions(+)' }, suite: { ok: true, pass: 10, fail: 0, command: 'npm test' },
    judgements: ['2026-11-06-x.md'], leftover: { branch: true, worktree: false, name: 'fk/aaaaaaaa' } };

function rows(extra) {
    const base = tmp('fankeel-task-card-');
    const cfg = path.join(base, 'cfg');
    const r = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r);
    const now = Date.now();
    registry.writeSession(r, SID, Object.assign({ task: 't', project: 'ws', stage: 'land', route: ['build', 'land'], active: true, claims: [],
        started: new Date(now - 3600e3).toISOString(), updated: new Date(now - 60e3).toISOString(), configDir: cfg }, extra));
    fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({
        pid: process.pid, sessionId: SID, cwd: r, startedAt: new Date(now - 3600e3).toISOString(),
        procStart: 0, version: '2.0.0', kind: 'interactive', entrypoint: 'cli', status: 'idle' }));
    const m = station.gather({ configDir: cfg });
    return JSON.parse(station.serialize(m, {}).replace(/^window\.STATION = /, '').replace(/;\n$/, '')).sessions;
}

test('a finished task with a recent record carries a card; one without carries null', () => {
    const rec = { at: new Date().toISOString(), file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x', fields: FIELDS };
    const got = rows({ record: rec }).find((s) => s.id === SID);
    assert.equal(got.card.task, 't');
    assert.equal(got.card.record.anchor, 'r-x');
    assert.equal(rows({}).find((s) => s.id === SID).card, null);
    const old = Object.assign({}, rec, { at: '2020-01-01T00:00:00.000Z' });
    assert.equal(rows({ record: old }).find((s) => s.id === SID).card, null);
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
