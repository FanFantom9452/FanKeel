'use strict';
// station-121: a task with no `project` field is filed under its root's folder name — the row's
// 專案 cell, the /threads project filter and the spend median all group by it.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const registry = require('../lib/registry.js');
const tasks = require('../lib/station-v3-tasks.js');
const tmp = require('./tmp.js');

const CLOCK = Date.parse('2026-11-28T12:00:00.000Z');
const iso = (ms) => new Date(ms).toISOString();
const uuid = (i) => 'd5000000-0000-4000-8000-' + String(i).padStart(12, '0');
const ROUTE = ['survey', 'design', 'plan'];
const day = (input) => ({ day: '2026-11-28', stage: 'survey', tokens: { input, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } });
// Task `i`, started i hours before CLOCK, with no project field; down at plan, the route's last stage, is done.
const session = (i, over) => Object.assign({
    sessionId: uuid(i), task: '任務 ' + i, stage: 'plan', route: ROUTE, state: 'down', claims: [],
    started: iso(CLOCK - i * 3600e3), updated: iso(CLOCK - i * 3600e3 + 600e3), detail: { usd: 1, days: [day(100 * i)] },
}, over || {});
const bareStamp = (i) => iso(CLOCK - i * 3600e3).replace(/[-:]/g, '').slice(0, 15);
// One single-repo project per root: alpha holds a live task and a done one, beta one done task.
const model = () => ({ generatedAt: iso(CLOCK), registries: [
    { root: '/ws/alpha', sessions: [session(1, { state: 'live', stage: 'design' }), session(2)] },
    { root: 'F:\\ws\\beta', sessions: [session(3, { detail: { usd: 1, days: [day(9000)] } })] },
] });
const oneReq = { id: 'R1', text: '', components: [], tasks: [], gaps: [], more: { commits: 0, evidence: 0 }, commits: [], evidence: [] };
const stub = { summaryOf: () => null, threadOf: (root, stamp) => ({ stamp, state: 'ok', reqs: [oneReq] }) };

test('a row with no project field reads its root\'s folder name, / or \\ separated', () => {
    const got = tasks.tasksOf(model(), {}, { thread: stub });
    assert.deepEqual(got.rows.map((r) => [r.stamp, r.project]), [[bareStamp(1), 'alpha'], [bareStamp(2), 'alpha'], [bareStamp(3), 'beta']]);
});

test('a row keeps its own project field when it has one', () => {
    const m = model();
    m.registries[0].sessions[0].project = 'named';
    assert.equal(tasks.tasksOf(m, {}, { thread: stub }).rows[0].project, 'named');
});

test('/threads filters by the folder name and labels each row with it', () => {
    const got = tasks.threadsOf(model(), { kind: 'req', project: 'beta' }, { thread: stub });
    assert.deepEqual(got.rows.map((r) => [r.stamp, r.project]), [[bareStamp(3), 'beta']]);
});

test('the spend median counts only the done tasks under the same folder name', () => {
    const root = tmp('fankeel-v3-project-');
    registry.ensureLayout(root);
    registry.writeSession(root, uuid(1), { active: true, task: '任務 1', stage: 'design', route: ROUTE,
        started: iso(CLOCK - 3600e3), claims: [], configDir: path.join(root, 'cfg') });
    const got = tasks.threadPayloadOf(root, uuid(1), { thread: stub, model: model() });
    // alpha's one done task spent 200 at survey; beta's 9000 is another project's.
    assert.deepEqual(got.spend.median, { survey: 200, design: 0, plan: 0 });
});
