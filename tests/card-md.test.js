'use strict';

// docs/90-agent/plans/2026-11-12-todo-batch-design.md §4 合成與時間: card.md
// in the shape the batch index's 共用介面 table fixes, dates and spans only.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { stageRows, cardMd, cardInputs } = require('../lib/taskcard.js');
const { fileClosing } = require('../scripts/record.js');
const handoff = require('../lib/handoff.js');
const { dirFor } = handoff;

const T0 = Date.parse('2026-11-12T01:00:00.000Z');
const M = 60000;
const DATA = {
    task: '任務卡測試',
    started: '2026-11-12T01:00:00.000Z',
    route: ['survey', 'design', 'plan', 'build', 'land'],
    moves: [['survey', T0], ['design', T0 + 12 * M], ['plan', T0 + 57 * M], ['design', T0 + 87 * M], ['plan', T0 + 95 * M], ['build', T0 + 100 * M], ['land', T0 + 195 * M]],
    burn: { survey: [1000, 41000] },
    spend: { design: { requests: 3, models: {} } },
    land: { integration: 'keep', at: new Date(T0 + 203 * M).toISOString() },
    record: { fields: { ask: '收工時留一張卡' } },
};
const toMin = (s) => { const m = /^(?:(\d+)h)?(\d+)m$/.exec(s); return Number(m[1] || 0) * 60 + Number(m[2]); };
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

test('stageRows: one row per visit, laps named like the handoffs, minutes to the next move', () => {
    const rows = stageRows(DATA, Date.parse(DATA.land.at));
    assert.deepEqual(rows.map((r) => r.report), ['survey.md', 'design.md', 'plan.md', 'design-2.md', 'plan-2.md', 'build.md', 'land.md']);
    assert.deepEqual(rows.map((r) => r.minutes), [12, 45, 30, 8, 5, 95, 8]);
    assert.equal(rows[0].date, '2026-11-12');
    assert.equal(rows[0].cost, '40k tok');
    assert.equal(rows[1].cost, '$0.00');
    assert.equal(rows[3].cost, '—', 'a later visit of a stage carries no figure of its own');
    assert.equal(rows[5].cost, '—');
});

test('stageRows: a visit near midnight is dated by the local day, as the session page dates it', () => {
    // Deleting TZ leaves node on the last zone set, so the machine's zone is set back by name.
    const was = Intl.DateTimeFormat().resolvedOptions().timeZone;
    try {
        for (const [tz, at, day] of [['Asia/Taipei', '2026-11-11T16:30:00.000Z', '2026-11-12'], ['America/New_York', '2026-11-12T03:30:00.000Z', '2026-11-11']]) {
            process.env.TZ = tz;
            assert.equal(stageRows({ moves: [['build', Date.parse(at)]] }, Date.parse(at) + M)[0].date, day, tz);
        }
    } finally {
        process.env.TZ = was;
    }
});

test('cardMd: the sections in order, the table shape, no HH:MM, the spans add up to the head', () => {
    const text = cardMd({
        task: DATA.task, ask: '收工 10:30 前', tasks: 3,
        decisions: [{ stage: 'design', question: '照這個切分嗎？', answer: 'Go (Recommended)' }],
        rows: stageRows(DATA, Date.parse(DATA.land.at)),
        intercepts: { total: 2, byRule: [{ hook: 'guard', rule: 'away-hold', n: 2, decisions: { ask: 2 } }], recent: [] },
        commits: [{ sha: 'abc1234', subject: 'feat: lands at 10:30' }],
        files: ['lib/taskcard.js', 'scripts/record.js', 'tests/card-md.test.js'],
    });
    const lines = text.split('\n');
    assert.equal(lines[0], '# 任務卡：任務卡測試');
    const heads = lines.filter((l) => l.startsWith('## '));
    assert.deepEqual(heads, ['## 要求', '## 做到了沒', '## 還欠', '## 決定', '## 各站', '## 攔截', '## Commit', '## 檔案']);
    assert.ok(lines.includes('| 站 | 日期 | 耗時 | 花費 | 報告 |'));
    assert.ok(lines.includes('| design | 2026-11-12 | 8m | — | [design-2.md](design-2.md) |'));
    assert.ok(lines.includes('| build | 2026-11-12 | 1h35m | — | [build.md](build.md) |'));
    assert.doesNotMatch(text, /\d{1,2}:\d{2}/);
    const head = /^總耗時：(\S+)　拆出任務：3 個$/m.exec(text);
    assert.ok(head, 'the head line');
    const spans = lines.filter((l) => /^\| [a-z]+ \| \d{4}-\d{2}-\d{2} \|/.test(l)).map((l) => toMin(l.split(' | ')[2]));
    assert.equal(spans.reduce((a, b) => a + b, 0), toMin(head[1]));
    assert.match(text, /^- 共 2 次$/m);
    assert.match(text, /^- guard away-hold：2 次$/m);
    assert.match(text, /^- `abc1234` feat: lands at 10∶30$/m);
    assert.match(text, /^- lib\/\n  - `taskcard\.js`$/m);
});

test('cardInputs: answers, the plan count, this task\'s intercepts and its commits', () => {
    const dir = tmp('fankeel-card-md-');
    const hand = dirFor(dir, DATA);
    fs.mkdirSync(hand, { recursive: true });
    fs.writeFileSync(path.join(hand, 'design-answer.md'), JSON.stringify({ questions: [{ question: '照這個切分嗎？' }], answers: { '照這個切分嗎？': 'Go (Recommended)' } }));
    fs.writeFileSync(path.join(hand, 'plan-2.md'), 'docs/plans/x.md — 4 tasks\n');
    const log = path.join(dir, '.fankeel', 'build', 'intercepts');
    fs.mkdirSync(log, { recursive: true });
    const row = (task) => JSON.stringify({ at: '2026-11-12T02:00:00.000Z', hook: 'guard', rule: 'away-hold', decision: 'ask', task });
    fs.writeFileSync(path.join(log, '2026-11-12.jsonl'), [row('task-20261112T010000'), row('task-20261112T010000'), row('task-other')].join('\n') + '\n');
    const asked = [];
    const run = (where, args) => {
        asked.push(args);
        if (args.includes('--merges')) return '';
        if (args[0] === 'branch') return '';
        if (args.includes('--name-only')) return 'lib/taskcard.js\n\nscripts/record.js\nlib/taskcard.js\n';
        return 'abc1234\tfeat: card\n';
    };
    const got = cardInputs(dir, dir, 'aaaaaaaa-1111', DATA, run);
    assert.equal(got.ask, '收工時留一張卡');
    assert.deepEqual(got.decisions, [{ stage: 'design', question: '照這個切分嗎？', answer: 'Go (Recommended)' }]);
    assert.equal(got.tasks, 4);
    assert.equal(got.intercepts.total, 2);
    assert.deepEqual(got.commits, [{ sha: 'abc1234', subject: 'feat: card' }]);
    assert.deepEqual(got.files, ['lib/taskcard.js', 'scripts/record.js']);
    assert.ok(asked.some((a) => a[0] === 'log' && a[1] === 'HEAD' && a.includes('--grep=Fankeel-Task: task-20261112T010000')), 'no merge, no branch: HEAD, by trailer');
});

test('cardMd: an HH:MM:SS in a subject or an answer leaves no digit-colon-digit', () => {
    const text = cardMd({
        task: DATA.task, ask: '', tasks: null,
        decisions: [{ stage: 'plan', question: '幾點？', answer: '01:00:00 開始' }],
        rows: [], intercepts: { total: 0, byRule: [] },
        commits: [{ sha: 'abc1234', subject: 'fix: stamp 10:30:45' }], files: [],
    });
    assert.doesNotMatch(text, /\d:\d/);
    assert.match(text, /10∶30∶45/);
});

test('cardInputs: a failed git read says 讀不到 under Commit and 檔案, not 無', () => {
    const dir = tmp('fankeel-card-md-');
    const got = cardInputs(dir, dir, 'aaaaaaaa-1111', DATA, () => null);
    assert.equal(typeof got.commitsError, 'string');
    const text = cardMd(got);
    assert.match(text, /^## Commit\n\n- 讀不到 commit 紀錄$/m);
    assert.match(text, /^## 檔案\n\n- 讀不到檔案紀錄$/m);
});

test('cardInputs: a plan report that cannot be read says 讀不到 in the head', () => {
    const dir = tmp('fankeel-card-md-');
    fs.mkdirSync(handoff.handoffPath(dir, DATA, 'plan'), { recursive: true });
    const got = cardInputs(dir, dir, 'aaaaaaaa-1111', DATA, () => '');
    assert.match(cardMd(got), /^總耗時：\S+　拆出任務：讀不到$/m);
    const none = cardInputs(tmp('fankeel-card-md-'), dir, 'aaaaaaaa-1111', DATA, () => '');
    assert.equal(none.tasks, null, 'no plan report at all is still 無');
});

test('fileClosing: card.md and context.md committed together; a second run is unchanged', () => {
    const dir = tmp('fankeel-card-md-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');
    const hand = dirFor(dir, DATA);
    fs.mkdirSync(hand, { recursive: true });
    fs.writeFileSync(path.join(hand, 'context.md'), '- 一條事實\n');
    const first = fileClosing({ root: dir, projectRoot: dir, sessionId: 'aaaaaaaa-1111', data: DATA });
    assert.ok(first.includes('record: docs/records/task-20261112T010000/card.md committed'), first.join('\n'));
    assert.ok(first.includes('record: docs/records/task-20261112T010000/context.md committed'));
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'docs: task-20261112T010000 task card');
    assert.match(fs.readFileSync(path.join(dir, 'docs', 'records', 'task-20261112T010000', 'card.md'), 'utf8'), /^# 任務卡：任務卡測試$/m);
    const again = fileClosing({ root: dir, projectRoot: dir, sessionId: 'aaaaaaaa-1111', data: DATA });
    assert.ok(again.includes('record: docs/records/task-20261112T010000/card.md unchanged'), again.join('\n'));
});
