'use strict';
// spend-6: when two weeks' 1h cache write shares can be compared at all.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const sv = require('../lib/spend-verdict.js');
const tmp = require('./tmp.js');

const week = (o) => Object.assign({ label: 'w', sessions: 100, usd: 1000, agentShare: 0.4, write1hShare: 0.28 }, o);

test('the entry\'s own three measurements are not comparable', () => {
    const w1 = week({ sessions: 4307, usd: 2705.11, agentShare: 0.33, write1hShare: 0.28 });
    const w2 = week({ sessions: 475, usd: 2739.29, agentShare: 0.57, write1hShare: 0.18 });
    const w3 = week({ sessions: 89, usd: 921.11, agentShare: 0.5, write1hShare: 0.15 });
    for (const [a, b] of [[w1, w2], [w1, w3], [w2, w3]]) {
        const v = sv.verdict(a, b);
        assert.equal(v.measurable, false);
        assert.ok(v.reasons.length >= 1);
        assert.equal(v.dropPoints, null);
    }
    assert.match(sv.verdict(w1, w2).reasons.join(';'), /sessions 4307 vs 475/);
});

test('similar denominators give a measurable drop in points', () => {
    const v = sv.verdict(week({ write1hShare: 0.28 }), week({ sessions: 140, agentShare: 0.45, write1hShare: 0.15 }));
    assert.deepEqual(v, { measurable: true, reasons: [], dropPoints: 13 });
    assert.equal(sv.format(v, week({ write1hShare: 0.28 }), week({ write1hShare: 0.15 })), 'verdict: measurable, 1h cache write share 28% -> 15% (13 points)');
});

test('an empty range or zero spend is not measurable', () => {
    assert.match(sv.verdict(week({ sessions: 0, usd: 0 }), week()).reasons.join(';'), /before range has no sessions/);
    assert.match(sv.verdict(week(), week({ usd: 0 })).reasons.join(';'), /after range has no spend/);
});

test('format of a refusal joins the reasons', () => {
    const v = sv.verdict(week({ sessions: 400 }), week({ sessions: 100 }));
    assert.match(sv.format(v, week(), week()), /^verdict: cannot be measured — sessions 400 vs 100 differ by more than 2x$/);
});

test('usage-compare --verdict prints the line under the table', () => {
    const cfg = tmp('fankeel-verdict-');
    const dir = path.join(cfg, 'projects', 'p');
    fs.mkdirSync(dir, { recursive: true });
    const line = (id, d) => JSON.stringify({ type: 'assistant', timestamp: d, message: { id, model: 'claude-sonnet-5', usage: { output_tokens: 1000 } }, requestId: id }) + '\n';
    fs.writeFileSync(path.join(dir, 'a1.jsonl'), line('r1', '2026-09-02T09:00:00.000Z'));
    fs.writeFileSync(path.join(dir, 'b1.jsonl'), line('r2', '2026-09-16T09:00:00.000Z'));
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'usage-compare.js'), '--before', '2026-09-01..2026-09-07',
        '--after', '2026-09-15..2026-09-21', '--config-dir', cfg, '--verdict'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^verdict: /m);
});
