// station-ui/src/components/Now.test.tsx — 「現在」（spec §2；synthesis.html 的 now-*）：資料函式。
import { describe, expect, it } from 'vitest';
import { clashesOf, dayOf, gatesOf, mid, pctLabel, quotaOf, ringsOf, runsOf, shareOf, staleOf, tallyOf } from './Now';
import type { NowSession } from './Now';
const MIN = 60e3;
const NOW = new Date(2026, 10, 18, 14, 2).getTime();
const DAY = dayOf(NOW);
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime();
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
const S = (o: Partial<NowSession>): NowSession => ({
  id: 'aaaaaaaa-0001', root: 'F:/r', project: 'fankeel', task: '任務', state: 'live', stage: 'build', route: ROUTE,
  started: NOW - 90 * MIN, updated: NOW - MIN, usd: 1.5, agentUsd: 0.5, ...o,
});
const ASK = (question: string, labels: string[], multiSelect = false) => ({ questions: [{ question, multiSelect, options: labels.map((label) => ({ label })) }] });
const QUOTA = { accounts: [
  { key: 'k1', windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: at(18, 14), v: 20 }, { from: at(18, 14), to: NOW, v: 38 }] }],
    forecast: { pct: 65, resets: at(21, 9), out: at(19, 22) }, out5: at(18, 17, 40) },
  { key: 'k2', windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: NOW, v: 8 }] }], forecast: { pct: 29, resets: at(21, 9), out: null }, out5: null },
] };
describe('Now — gate 卡', () => {
  it('gatesOf: longest wait first; one single-choice question goes straight from the card, anything else expands', () => {
    const ss = [
      S({ id: 'g1', task: '短', gateAt: NOW - 5 * MIN, pending: ASK('要不要進 build？', ['先改', '進 build (Recommended)']) }),
      S({ id: 'g2', task: '長', gateAt: NOW - 40 * MIN, pending: { questions: [...ASK('a', ['x']).questions, ...ASK('b', ['y']).questions] } }),
      S({ id: 'g3', task: '多選', gateAt: NOW - 20 * MIN, pending: ASK('哪些？', ['p', 'q'], true) }),
      S({ id: 'r1' }),
    ];
    const g = gatesOf(ss, NOW, new Set());
    expect(g.map((x) => [x.id, x.direct])).toEqual([['g2', false], ['g3', false], ['g1', true]]);
    expect(g[2].options.map((o) => [o.short, o.recommended])).toEqual([['進 build', true], ['先改', false]]);
    expect(g[2]).toMatchObject({ question: '要不要進 build？', waitedMs: 5 * MIN, key: 'g1@' + (NOW - 5 * MIN), stage: 'build' });
  });
  it('a gate the user just sent (held) leaves the list', () => {
    const ss = [S({ id: 'g1', gateAt: NOW - MIN, pending: ASK('q', ['a']) }), S({ id: 'g2', gateAt: NOW - 2 * MIN, pending: ASK('q', ['a']) })];
    expect(gatesOf(ss, NOW, new Set(['g2@' + (NOW - 2 * MIN)])).map((x) => x.id)).toEqual(['g1']);
  });
});
describe('Now — 撞檔與停了沒收', () => {
  it('clashesOf: a file two running sessions claim, each holder once', () => {
    const c = clashesOf([S({ id: 'c1', task: 'A', claims: ['lib/station.js', 'lib/station.js'] }), S({ id: 'c2', task: 'B', claims: ['lib/station.js', 'x.js'] }),
      S({ id: 's1', state: 'stale', claims: ['x.js'] })]);
    expect(c).toEqual([{ file: 'lib/station.js', holders: [{ id: 'c1', task: 'A' }, { id: 'c2', task: 'B' }] }]);
  });
  it('staleOf: every stopped session in one row, the longest idle named; a waiting one is not stopped', () => {
    const st = staleOf([S({ id: 's1', state: 'stale', task: '舊', updated: NOW - 180 * MIN, started: NOW - 200 * MIN }),
      S({ id: 's2', state: 'stale', task: '新', updated: NOW - 20 * MIN }), S({ id: 's3', state: 'stale', gateAt: NOW - MIN })], NOW)!;
    expect(st.list.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(st).toMatchObject({ oldest: '舊', idleMs: 180 * MIN });
    expect(staleOf([S({})], NOW)).toBeNull();
  });
});
describe('Now — 在跑與今日花費占比', () => {
  const rows = runsOf([
    S({ id: 'r1', days: [{ day: DAY, usd: 2 }] }),
    S({ id: 'r2', days: [{ day: '2026-11-10', usd: 50 }, { day: DAY, usd: 7.5 }], claims: ['a.js', 'b.js', 'a.js'] }),
    S({ id: 'q1', updated: NOW - 30 * MIN, started: NOW - 40 * MIN }),
    S({ id: 'w1', gateAt: NOW - MIN }),
    S({ id: 'd1', state: 'down' }),
  ], NOW);
  it("runsOf: gates first, then by today's spend; files are the distinct claims; a down session is not running", () => {
    expect(rows.map((r) => [r.s.id, r.need, r.today, r.files])).toEqual([['w1', 'gate', 0, 0], ['r2', 'run', 7.5, 2], ['r1', 'run', 2, 0], ['q1', 'quiet', 0, 0]]);
  });
  it("shareOf: only today's spenders, biggest first, each with its percent", () => {
    const { total, segs } = shareOf(rows);
    expect(total).toBe(9.5);
    expect(segs.map((g) => [g.id, pctLabel(g.pct)])).toEqual([['r2', '79%'], ['r1', '21%']]);
    expect([pctLabel(0.5), pctLabel(0.05)]).toEqual(['0.5%', '<0.1%']);
  });
});
describe('Now — 額度環與今日落地', () => {
  it('quotaOf: a closed 5h window is no reading; an unnamed account is 帳號 N', () => {
    const qs = quotaOf({ sessions: [], quota: { accounts: [{ key: 'old', windows: [{ end: NOW - MIN, steps: [{ from: 0, to: 1, v: 50 }] }] }, ...QUOTA.accounts] } }, NOW);
    expect(qs.map((q) => q.left5)).toEqual([null, 62, 92]);
    expect(qs.map((q) => q.name)).toEqual(['帳號 1', '帳號 2', '帳號 3']);
  });
  it('ringsOf: a ring takes colour only when it runs out before it resets, or is already out', () => {
    const qs = quotaOf({ sessions: [], quota: QUOTA, profiles: { machine: { values: { 'station.accounts': 'k1=主帳號' } } } }, NOW);
    expect(qs[0].name).toBe('主帳號');
    expect(qs.map((q) => ringsOf(q).map((r) => [r.win, r.left, r.warn]))).toEqual([[['5h', 62, true], ['7d', 35, true]], [['5h', 92, false], ['7d', 71, false]]]);
    expect(ringsOf({ ...qs[1], left5: 0 })[0].warn).toBe(true);
    expect(ringsOf({ ...qs[1], left5: null })[0]).toMatchObject({ left: null, warn: false });
  });
  it("tallyOf: today's landings, cost per landing, today's and this week's spend; no series is all null", () => {
    const series = { days: ['1', '2', '3', '4', '5', '6', '7', '8'], landed: [9, 0, 0, 0, 0, 0, 5, 3], usd: [100, 1, 1, 1, 1, 1, 40, 28.2], sessions: [1, 1, 1, 1, 1, 1, 1, 1] };
    expect(tallyOf(series)).toEqual({ landed: 3, per: 9.4, today: 28.2, week: 73.2 });
    expect(tallyOf({ ...series, landed: [0, 0, 0, 0, 0, 0, 0, 0] }).per).toBeNull();
    expect(tallyOf(null)).toEqual({ landed: null, per: null, today: null, week: null });
  });
  it('mid shortens a long path in the middle and leaves a short one alone', () => {
    expect([mid('abcdefghij', 6), mid('abc', 6)]).toEqual(['ab…hij', 'abc']);
  });
  it('dayOf is the local day (lib/detail.js:524): 00:30 and 23:30 local are the same day whatever the time zone', () => {
    expect([dayOf(new Date(2026, 10, 18, 0, 30).getTime()), dayOf(new Date(2026, 10, 18, 23, 30).getTime())]).toEqual(['2026-11-18', '2026-11-18']); });
});
