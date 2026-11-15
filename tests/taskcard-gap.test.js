'use strict';

// docs/90-agent/plans/2026-11-16-branch-gap-design.md §8: the card reads d.land.gap, written by
// task.js land, and says after the 各站 table how far the branch was from base when the task landed —
// 領先, 落後, 沒推. An entry from before the field existed says nothing.

const test = require('node:test');
const assert = require('node:assert/strict');
const tmp = require('./tmp.js');
const { cardInputs, cardMd } = require('../lib/taskcard.js');

const T0 = Date.parse('2026-11-16T01:00:00.000Z');
const M = 60000;
const entry = (land) => ({
    task: '分支距離',
    started: '2026-11-16T01:00:00.000Z',
    route: ['build', 'land'],
    moves: [['build', T0], ['land', T0 + 30 * M]],
    land: Object.assign({ integration: 'stay', branch: 'feat/x', at: new Date(T0 + 40 * M).toISOString() }, land),
});
const inputs = (data) => cardInputs(tmp('fankeel-card-gap-'), tmp('fankeel-card-gap-git-'), 'aaaaaaaa-1111', data, () => '');

test('cardInputs reads d.land.gap as the three numbers the card prints', () => {
    const got = inputs(entry({ gap: { ahead: 667, behind: 13, days: 8, unpushed: 1395 } }));
    assert.deepEqual(got.gap, { ahead: 667, behind: 13, unpushed: 1395 });
});

test('cardMd: one line after the 各站 table, a blank line before it so markdown keeps it out of the table', () => {
    const text = cardMd(inputs(entry({ gap: { ahead: 667, behind: 13, days: 8, unpushed: 1395 } })));
    assert.match(text, /\| land \| 2026-11-16 \| 10m \| — \| \[land\.md\]\(land\.md\) \|\n\n收尾距離：領先 667、落後 13、沒推 1395\n\n## 攔截/);
});

test('an unpushed count git could not give prints ?', () => {
    const text = cardMd(inputs(entry({ gap: { ahead: 2, behind: 0, days: 1, unpushed: null } })));
    assert.match(text, /^收尾距離：領先 2、落後 0、沒推 \?$/m);
});

test('an entry with no gap, or a malformed one, shows nothing', () => {
    for (const land of [{}, { gap: null }, { gap: { ahead: '3', behind: 1, unpushed: 0 } }, { gap: { ahead: -1, behind: 0, unpushed: 0 } }]) {
        const got = inputs(entry(land));
        assert.equal(got.gap, null, JSON.stringify(land));
        assert.doesNotMatch(cardMd(got), /收尾距離/);
    }
    const bare = { task: 't', ask: '', tasks: null, decisions: [], rows: [], intercepts: { total: 0, byRule: [] }, commits: [], files: [] };
    assert.doesNotMatch(cardMd(bare), /收尾距離/, 'a caller that never set gap, as tests/card-md.test.js does');
});
