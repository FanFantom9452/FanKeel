'use strict';
// station-v2 design §3/§6: what v2 reads off window.STATION (station-ui/src/lib/model.js). The
// 等你 count must equal the old home's for the same station-data.js, so the old page's own
// groups() (assets/station/live-page.js) is called on the same sessions.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const live = require('../assets/station/live-page.js');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'station-ui', 'src', 'lib', 'model.js')).href);

const NOW = new Date(2026, 10, 12, 10, 0, 0).getTime();
const MIN = 60e3;
const Q = { question: '要帶著這份盤點進 design 嗎？', header: 'Survey→Design', options: [
    { label: 'Stay in Survey', description: '再盤點一輪' },
    { label: 'Go to Design (Recommended)', description: '畫 mockup' },
] };
const SESSIONS = [
    { id: 'aaaaaaaa-1', root: 'F:\\ws', project: 'fankeel', task: '等最久', state: 'live', gateAt: NOW - 14 * MIN, pending: { questions: [Q] }, updated: NOW - 14 * MIN },
    { id: 'bbbbbbbb-2', root: 'F:\\ws', project: 'Trovara', task: '剛等', state: 'stale', gateAt: NOW - 20e3, pending: null, updated: NOW - 20e3 },
    { id: 'cccccccc-3', root: 'F:\\ws', task: '關掉了', state: 'down', gateAt: NOW - 60 * MIN },
    { id: 'dddddddd-4', root: 'F:\\ws', task: '在跑', state: 'live', gateAt: null, stage: 'build', step: 4, steps: 7, running: 3, updated: NOW - 2 * MIN,
        days: [{ day: '2026-11-12', who: 'main', usd: 0.31 }, { day: '2026-11-12', who: 'agent', usd: 0.11 }, { day: '2026-11-11', who: 'main', usd: 9 }] },
    { id: 'eeeeeeee-5', root: 'F:\\ws', task: '也在跑', state: 'live', gateAt: 0, updated: NOW - 30e3, running: null,
        days: [{ day: '2026-11-12', who: 'main', usd: null }] },
    { id: 'ffffffff-6', root: 'F:\\ws', task: '停了', state: 'stale', updated: NOW - 4 * 24 * 60 * MIN },
];

test('parseStation reads the object station-data.js assigns, and nothing else', async () => {
    const M = await load();
    const text = 'window.STATION = ' + JSON.stringify({ sessions: SESSIONS, nonce: 'n1' }) + ';\n';
    assert.deepEqual(M.parseStation(text), { sessions: SESSIONS, nonce: 'n1' });
    assert.equal(M.parseStation('{"sessions":[]}'), null);
    assert.equal(M.parseStation('window.STATION = {broken;'), null);
    assert.equal(M.parseStation(''), null);
    assert.equal(M.parseStation('window.STATION = [1];'), null);
    assert.equal(M.parseStation('window.STATION = 5;'), null);
    assert.equal(M.parseStation('window.STATION = null;'), null);
});

test('the 等你 count equals the old home\'s for the same sessions', async () => {
    const M = await load();
    assert.equal(M.waitingOf(SESSIONS, NOW).length, live.groups(SESSIONS).wait.length);
    assert.deepEqual(M.waitingOf(SESSIONS, NOW).map((c) => c.id), ['aaaaaaaa-1', 'bbbbbbbb-2']);
    assert.equal(M.isWaiting({ gateAt: NOW, state: 'down' }), false);
    assert.equal(M.isWaiting({ gateAt: 0, state: 'live' }), false);
});

test('a 等你 card carries the question, the route and the wait, and no card-level recommended or option count', async () => {
    const M = await load();
    const [first, second] = M.waitingOf(SESSIONS, NOW);
    assert.equal(first.question, '要帶著這份盤點進 design 嗎？');
    // Home reads questions[].options[].recommended; a card-level copy went unread.
    assert.deepEqual(['recommended', 'optionCount'].filter((k) => k in first), []);
    assert.equal(first.route, 'Survey → Design');
    assert.equal(first.waited, '等了 14 分');
    assert.equal(first.answerable, true);
    assert.equal(second.answerable, false);
    assert.equal(second.question, null);
    assert.equal(second.waited, '等了不到 1 分');
});

test('a 等你 card carries the stage and its place on the route', async () => {
    const M = await load();
    const at = { id: 'gggggggg-7', root: 'F:\\ws', state: 'live', gateAt: NOW - MIN, stage: 'survey', step: 1, steps: 7, pending: { questions: [Q] } };
    const bare = { id: 'hhhhhhhh-8', root: 'F:\\ws', state: 'live', gateAt: NOW - 2 * MIN, pending: null };
    const [none, card] = M.waitingOf([at, bare], NOW);
    assert.deepEqual([card.stage, card.step, card.steps], ['survey', 1, 7]);
    assert.deepEqual([none.stage, none.step, none.steps], [null, null, null]);
});

test('a 等你 card lists every question\'s options in order, bare, with the recommended one marked', async () => {
    const M = await load();
    const two = { header: 'Pane', question: 'Pane 放哪？', options: [{ label: '右欄' }, { label: '經過分頁' }] };
    const s = { id: 'iiiiiiii-9', root: 'F:\\ws', state: 'live', gateAt: NOW - MIN, pending: { questions: [Q, two] } };
    const [card] = M.waitingOf([s], NOW);
    assert.deepEqual(card.questions, [
        { header: 'Survey→Design', question: '要帶著這份盤點進 design 嗎？', options: [
            { label: 'Stay in Survey', recommended: false }, { label: 'Go to Design', recommended: true }] },
        { header: 'Pane', question: 'Pane 放哪？', options: [{ label: '右欄', recommended: true }, { label: '經過分頁', recommended: false }] },
    ]);
    const [bare] = M.waitingOf([{ ...s, pending: null }], NOW);
    assert.deepEqual(bare.questions, []);
});

test('a 等你 card carries the whole route with its place, the session\'s cost and its account', async () => {
    const M = await load();
    const s = { id: 'jjjjjjjj-a', root: 'F:\\ws', state: 'live', gateAt: NOW - MIN, stage: 'design', step: 2, steps: 4,
        route: ['survey', 'design', 'plan', 'build'], usd: 3.5, agentUsd: 0.71, accountId: '1E4FEB89-aaaa-bbbb' };
    const [card] = M.waitingOf([s], NOW);
    assert.deepEqual(card.stages, ['survey', 'design', 'plan', 'build']);
    assert.equal(card.cur, 1);
    assert.ok(Math.abs(card.cost - 4.21) < 1e-9);
    assert.equal(card.account, '1e4feb89');
    // serialize writes usd 0 for a session with nothing priced: that is a missing figure, not $0.00.
    const [none] = M.waitingOf([{ ...s, route: undefined, step: 9, usd: 0, agentUsd: 0, accountId: null }], NOW);
    assert.deepEqual([none.stages, none.cur, none.cost, none.account], [[], -1, null, 'unknown']);
    // A file from before station-accounts has no accountId at all: no badge, not 帳號不明.
    const [old] = M.waitingOf([{ ...s, accountId: undefined, step: 0 }], NOW);
    assert.deepEqual([old.account, old.cur], [null, -1]);
});

test('accountsOf counts the cards per account, most first and 帳號不明 last, leaving out cards with none', async () => {
    const M = await load();
    const c = (account) => ({ account });
    assert.deepEqual(M.accountsOf([c('unknown'), c('bbbbbbbb'), c('aaaaaaaa'), c('bbbbbbbb'), c(null), c('unknown'), c('unknown')]), [
        { id: 'bbbbbbbb', n: 2 }, { id: 'aaaaaaaa', n: 1 }, { id: 'unknown', n: 3 }]);
    assert.deepEqual(M.accountsOf([]), []);
});

test('footerOf reads the shell footer\'s facts off STATION, null where the file has none', async () => {
    const M = await load();
    const at = new Date(2026, 10, 17, 1, 22, 30).toISOString();
    const f = M.footerOf({ fankeel: '0.234.0', generatedAt: at, pricesVerified: '2026-11-04', projects: [{}, {}], sessions: [{}, {}, {}], configDir: 'C:\\Users\\u\\.claude' });
    assert.deepEqual(f, { version: '0.234.0', scanned: '2026-11-17 01:22', prices: '2026-11-04', registries: 2, sessions: 3, configDir: '.claude' });
    assert.deepEqual(M.footerOf({}), { version: null, scanned: null, prices: null, registries: null, sessions: null, configDir: null });
    assert.deepEqual(M.footerOf(null), M.footerOf({}));
});

test('waitedLabel never says 等了 剛剛, and agoLabel says how long ago', async () => {
    const M = await load();
    assert.equal(M.waitedLabel(0), '等了不到 1 分');
    assert.equal(M.waitedLabel(90 * MIN), '等了 1 小時 30 分');
    assert.equal(M.waitedLabel((2 * 24 + 3) * 60 * MIN), '等了 2 天 3 小時');
    assert.equal(M.waitedLabel(NaN), null);
    assert.equal(M.agoLabel(10e3), '剛剛');
    assert.equal(M.agoLabel(5 * MIN), '5 分前');
    assert.equal(M.agoLabel(3 * 60 * MIN), '3 小時前');
    assert.equal(M.agoLabel(4 * 24 * 60 * MIN), '4 天前');
});

test('runningOf lists live sessions not waiting, newest move first; stoppedOf counts the stale ones', async () => {
    const M = await load();
    const rows = M.runningOf(SESSIONS, NOW);
    assert.deepEqual(rows.map((r) => r.id), ['eeeeeeee-5', 'dddddddd-4']);
    assert.equal(rows[1].stage, 'build');
    assert.equal(rows[1].step, 4);
    assert.equal(rows[1].agents, 3);
    assert.equal(rows[0].agents, null);
    assert.equal(rows[1].last, '2 分前');
    assert.deepEqual(M.stoppedOf(SESSIONS, NOW), { count: 1, last: '4 天前' });
});

test('spendToday splits main from agents, ranks the top three, and is null when nothing is priced', async () => {
    const M = await load();
    const s = M.spendToday(SESSIONS, '2026-11-12');
    assert.ok(Math.abs(s.total - 0.42) < 1e-9);
    assert.ok(Math.abs(s.main - 0.31) < 1e-9);
    assert.ok(Math.abs(s.agents - 0.11) < 1e-9);
    assert.deepEqual(s.top.map((t) => t.id), ['dddddddd-4']);
    assert.deepEqual(M.spendToday(SESSIONS, '2026-01-01'), { total: null, main: null, agents: null, top: [] });
    assert.equal(M.usd(0.42), '$0.42');
    assert.equal(M.usd(null), null);
    assert.equal(M.dayOf(NOW), '2026-11-12');
});

test('gateOf hands the drawer one session\'s questions, and null for an id with none', async () => {
    const M = await load();
    const g = M.gateOf(SESSIONS, 'aaaaaaaa-1', NOW);
    assert.equal(g.root, 'F:\\ws');
    assert.deepEqual(g.questions, [Q]);
    assert.equal(g.route, 'Survey → Design');
    assert.equal(M.gateOf(SESSIONS, 'bbbbbbbb-2', NOW), null);
    assert.equal(M.gateOf(SESSIONS, 'nope', NOW), null);
});

test('PAGES sends every page to a #/ hash inside v2, none to the old station', async () => {
    const M = await load();
    assert.deepEqual(M.PAGES.map((p) => p.href), ['#/', '#/live', '#/sessions', '#/list', '#/spend', '#/projects', '#/docs', '#/weekly', '#/settings']);
});
