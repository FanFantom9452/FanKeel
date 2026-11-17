'use strict';
// account-record design §3 and §4 (docs/90-agent/plans/2026-11-16-account-record.md Task 3):
// each account carries the uuids its 7d reset was read with, the 花費 overview shows the
// first eight of each beside the reset, and a name given there is written under the reset
// key and each uuid's first eight, so 進行中's badge shows the same name.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const quota = require('../lib/quota.js');
const tmp = require('./tmp.js');

const A = '904971ae-67f6-40eb-839b-7a71c3008edd';
const B = '1e4feb89-d534-453c-933a-d6fdfabaec86';
const FRI = new Date(2026, 10, 20, 12, 0, 0).getTime(); // a Friday 12:00
const THU = new Date(2026, 10, 19, 19, 0, 0).getTime(); // a Thursday 19:00

test('accountsOf lists the uuids each 7d reset was read with, most readings first', () => {
    const at = new Date(2026, 10, 16, 9, 0).getTime();
    const r = (m, session, account, sevenResets) => ({ at: at + m * 60e3, session, account, five: 1, fiveResets: null, seven: 10 + m, sevenResets });
    const { accounts } = quota.accountsOf([r(0, 's1', B, FRI), r(1, 's1', A, FRI), r(2, 's2', A, FRI), r(3, 's3', null, FRI), r(4, 's4', null, THU)]);
    assert.deepEqual(accounts.map((a) => [a.key, a.uuids]), [['4 19:00', []], ['5 12:00', [A, B]]]);
});

test('quotaOf carries each account\'s uuids to the page', () => {
    const root = tmp('fankeel-account-record-');
    const dir = path.join(root, '.fankeel', 'build', 'limits');
    fs.mkdirSync(dir, { recursive: true });
    const line = (m, account, reset) => JSON.stringify(Object.assign({ at: new Date(2026, 10, 16, 9, m).toISOString(), task: 'x', stage: 'build', five: 10,
        fiveResets: new Date(2026, 10, 16, 12, 0).toISOString(), seven: 20 + m, sevenResets: new Date(reset).toISOString() }, account ? { account } : {})) + '\n';
    fs.writeFileSync(path.join(dir, 's1.jsonl'), line(0, A, FRI) + line(1, A, FRI));
    fs.writeFileSync(path.join(dir, 's2.jsonl'), line(2, null, THU));
    const q = quota.quotaOf([root], new Date(2026, 10, 16, 10, 0).getTime());
    assert.deepEqual(q.accounts.map((a) => [a.key, a.uuids]), [['4 19:00', []], ['5 12:00', [A]]]);
});
