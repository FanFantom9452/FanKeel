'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: the Pane draws the newest entry of `stopped`, now a list, with +N for the rest.

const test = require('node:test');
const assert = require('node:assert/strict');

const NOW = Date.UTC(2026, 10, 6, 4, 0);
const LIST = [{ kind: 'delete', command: 'git clean -fd', at: NOW - 2000 }, { kind: 'push', command: 'git push origin main', at: NOW - 1000 }];

test('lastStopped: newest of a list, an older single object, nothing', async () => {
    const { lastStopped } = await import('../hooks/pane-status.ts');
    assert.deepEqual(lastStopped(LIST), Object.assign({}, LIST[1], { more: 1 }));
    assert.deepEqual(lastStopped(LIST[0]), Object.assign({}, LIST[0], { more: 0 }));
    assert.equal(lastStopped(undefined), null);
    assert.equal(lastStopped([]), null);
});

test('awaySegs and the Pane say +1 beside the newest stop', async () => {
    const { awaySegs } = await import('../hooks/pane-status.ts');
    const { awayBlock } = await import('../hooks/pane-status.ts');
    const entry = { leavingAt: NOW - 7 * 60000, preanswered: {}, stopped: LIST };
    const band = awaySegs(entry, NOW, 'en').map((s) => s.text).join(' ');
    assert.match(band, /stopped at push: git push origin main \+1/);
    const pane = awayBlock(entry, 80, NOW, 'en').map((r) => JSON.stringify(r)).join('\n');
    assert.match(pane, /stopped at push: git push origin main \+1/);
});

// away-stuck design §7: a handover alone is away too, and an unseen stuck is
// one more row of the away block — the newest, with +N for the rest.
const HANDED = new Date(NOW - 30 * 60000).toISOString();
const STUCKS = [
    { at: HANDED, why: '舊的', run: null, by: 'model', seen: HANDED },
    { at: HANDED, why: '刪檔不在清單', run: 'git clean -fd', by: 'model' },
    { at: HANDED, why: '交棒中推了 3 次沒有進展', run: null, by: 'stop' },
];

test('awaySince: leavingAt first, then handoverAt, else nothing', async () => {
    const { awaySince } = await import('../hooks/pane-status.ts');
    assert.equal(awaySince({ leavingAt: NOW - 1000, handoverAt: HANDED }), NOW - 1000);
    assert.equal(awaySince({ handoverAt: HANDED }), NOW - 30 * 60000);
    assert.equal(awaySince({ handoverAt: 'not a date' }), undefined);
    assert.equal(awaySince({}), undefined);
});

test('unseenStuck: only the ones without seen, in order', async () => {
    const { unseenStuck } = await import('../hooks/pane-status.ts');
    assert.deepEqual(unseenStuck({ stuck: STUCKS }), [{ why: '刪檔不在清單', run: 'git clean -fd' }, { why: '交棒中推了 3 次沒有進展', run: null }]);
    assert.deepEqual(unseenStuck({}), []);
    assert.deepEqual(unseenStuck({ stuck: 'x' }), []);
});

test('a handover alone draws the away block, and the newest unseen stuck its own row', async () => {
    const { awayBlock } = await import('../hooks/pane-status.ts');
    const entry = { handoverAt: HANDED, preanswered: {}, stuck: STUCKS };
    const zh = awayBlock(entry, 80, NOW, 'zh').map((r) => JSON.stringify(r)).join('\n');
    assert.match(zh, /離開中 30 分/);
    assert.match(zh, /卡住：交棒中推了 3 次沒有進展 · — \+1/);
    const en = awayBlock(entry, 80, NOW, 'en').map((r) => JSON.stringify(r)).join('\n');
    assert.match(en, /stuck: 交棒中推了 3 次沒有進展 · — \+1/);
    const one = awayBlock({ handoverAt: HANDED, preanswered: {}, stuck: STUCKS.slice(0, 2) }, 80, NOW, 'zh').map((r) => JSON.stringify(r)).join('\n');
    assert.match(one, /卡住：刪檔不在清單 · git clean -fd"/);
});

test('every stuck seen, or none at all: no stuck row', async () => {
    const { awayBlock } = await import('../hooks/pane-status.ts');
    const seen = awayBlock({ handoverAt: HANDED, preanswered: {}, stuck: STUCKS.slice(0, 1) }, 80, NOW, 'zh');
    assert.ok(seen.length >= 2, 'the away block is drawn');
    assert.ok(!seen.some((r) => JSON.stringify(r).includes('卡住')));
    assert.deepEqual(awayBlock({ preanswered: {}, stuck: STUCKS }, 80, NOW, 'zh'), [], 'not away: no block at all');
});

test('paneRecord: a handover alone is an away record dated from handoverAt', async () => {
    globalThis.h = globalThis.h || ((tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() }));
    const { paneRecord } = await import('../hooks/pane.ts');
    const entry = { task: 'pane task', stage: 'build', active: true, route: ['plan', 'build', 'land'], started: HANDED, claims: [],
        handoverAt: HANDED, preanswered: {}, stuck: STUCKS };
    const rec = paneRecord({ id: 'abcdef12-0000-4000-8000-000000000001', entry, others: [], plan: null, cols: 30, room: 3, now: NOW, folded: {} }, NOW);
    assert.deepEqual(rec.away, { since: NOW - 30 * 60000, passed: [], stopped: [] });
    assert.ok(rec.rows.some((r) => r.block === 'away' && r.text.includes('卡住：')), 'the stuck row is in the record');
});

test('awaySegs: a handover alone yields the away group', async () => {
    const { awaySegs } = await import('../hooks/pane-status.ts');
    const band = awaySegs({ handoverAt: HANDED, preanswered: {} }, NOW, 'en').map((s) => s.text).join(' ');
    assert.match(band, /away 30/);
    assert.deepEqual(awaySegs({ preanswered: {} }, NOW, 'en'), []);
});

// F12: the band is gone. The names it shared live in hooks/pane-status.ts, and bandRows is nowhere.
test('pane-status keeps the band\'s colours, stageColor, since and clashes, and exports no bandRows', async () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const m = await import('../hooks/pane-status.ts');
    assert.deepEqual(m.RAMP, { survey: '#5f5f87', design: '#5f5fd7', plan: '#5f87af', build: '#5f87d7', verify: '#5fafff', audit: '#5fd787', land: '#5fd7ff' });
    assert.deepEqual([m.TODO, m.GUARD, m.FLAG, m.WHERE, m.CLASH, m.INK, m.CONNECTED], ['#878787', '#d7af5f', '#ff5f5f', '#8a8a8a', '#ff0000', '#000000', '#87af5f']);
    assert.equal(m.stageColor('verify'), '#5fafff');
    assert.equal(m.stageColor('init'), '#8a8a8a');
    assert.equal(m.stageColor('constructor'), '#8a8a8a');
    const entry = { stage: 'build', claims: ['a.ts', 'b.ts'], clock: { build: [NOW - 98 * 60000, NOW - 60000] }, moves: [['plan', NOW - 120 * 60000], ['build', NOW - 38 * 60000]] };
    assert.equal(m.since(entry, 'build'), NOW - 38 * 60000);
    assert.equal(m.since(Object.assign({}, entry, { moves: undefined }), 'build'), NOW - 98 * 60000);
    assert.equal(m.since({ stage: 'build' }, 'build'), null);
    const other = { id: 'o1', entry: { claims: ['a.ts'] } };
    const apart = { id: 'o2', entry: { claims: ['z.ts'] } };
    assert.equal(m.clashes(entry, [other, apart, other]), 2);
    assert.deepEqual(m.claimsOf({ scope: ['s.ts'] }), ['s.ts']);
    assert.equal(m.bandRows, undefined);
    assert.equal(fs.existsSync(path.join(__dirname, '..', 'hooks', 'pane-band.ts')), false, 'hooks/pane-band.ts is still there');
});
