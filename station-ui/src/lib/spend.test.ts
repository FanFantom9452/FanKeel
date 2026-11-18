// station-ui/src/lib/spend.test.ts — 花費頁的純函式：區間、facts、每一種分段都加回同一個合計。
import { describe, expect, it } from 'vitest';
import { accountsOf, activeOf, askOf, cents, clock, dailyOf, factsOf, kindsOf, kpiOf, namesValue, parseNames, pick, quotaRows, rangeOf, seriesOf, stacksOf, topOf, total, typesOf } from './spend';
import type { Fact } from './spend';
import type { StationData } from './route';

const NOW = new Date(2026, 10, 17, 9).getTime();
const five = (cr: number, out: number) => ({ cacheRead: cr, cacheWrite1h: 0, cacheWrite5m: 0, output: out, input: 0 });
const row = (day: string, who: string, cost: ReturnType<typeof five> | null) =>
  ({ day, stage: 'build', model: 'claude-opus-5-5', who, type: who === 'main' ? null : 'planner', tokens: cost ? five(1e6, 1e4) : null, cost, usd: cost ? null : 0.4 });
const DATA = {
  sessions: [
    { id: 'a', task: '甲', project: 'p', account: '4 12:00', days: [row('2026-11-17', 'main', five(1.25, 2.5)), row('2026-11-16', 'agent', five(0.5, 0.75)), row('2026-09-01', 'main', five(3, 0))],
      spans: [{ day: '2026-11-17', stage: 'build', who: 'main', ms: 72e5 }] },
    { id: 'b', task: null, project: 'q', account: null, days: [row('2026-11-15', 'main', null), row('2026-10-01', 'main', five(10, 0))] },
  ],
  quota: { accounts: [{ key: '4 12:00', wd: 4, hm: '12:00', uuids: ['1e4feb89ffff'], forecast: { pct: 100, resets: NOW + 864e5, out: null }, windows: [{ end: NOW - 36e5 }], pp7: 12 },
    { key: '5 03:00', wd: 5, hm: '03:00', forecast: null }] },
  profiles: { machine: { values: { 'station.accounts': '4 12:00=實驗室' } } },
} as unknown as StationData;
const { facts, spans } = factsOf(DATA);
const R30 = rangeOf('30', NOW);
const W = rangeOf('week', NOW);
const fact = (day: string, usd: number, more: Partial<Fact> = {}): Fact => ({ day, acc: 'a', model: 'm', who: 'main', stage: 's', type: '主 session', task: 't', project: 'p', id: 'i', usd, usdBy: null, tok: null, ...more });

describe('spend', () => {
  it('rangeOf: 本週 and its prev, a backwards 自訂 is 近 30 天, a forward one its own days', () => {
    const w = rangeOf('week', NOW);
    expect([w.days[0], w.days[6], w.prev[0], w.prev[6]]).toEqual(['2026-11-11', '2026-11-17', '2026-11-04', '2026-11-10']);
    expect([rangeOf('custom', NOW, '2026-11-10', '2026-11-01').kind, R30.days.length, R30.days[0]]).toEqual(['30', 30, '2026-10-19']);
    expect(rangeOf('custom', NOW, '2026-11-01', '2026-11-03').days).toEqual(['2026-11-01', '2026-11-02', '2026-11-03']);
  });
  it('a row with no cost keeps its usd unsplit, and a session with no account is the unknown one', () => {
    const kept = facts.find((f) => f.id === 'b' && f.day === '2026-11-15')!;
    expect([kept.usd, kept.usdBy, kept.acc, kept.task]).toEqual([0.4, null, 'unknown', '未命名的任務']);
    expect(spans).toEqual([{ day: '2026-11-17', acc: '4 12:00', stage: 'build', who: 'main', ms: 72e5 }]);
  });
  it('every split adds back to the range total, the unsplit dollars a series of their own under 依成分', () => {
    const acc = accountsOf(DATA), want = total(pick(facts, R30.days, 'all')).toFixed(9);
    for (const dim of ['acc', 'model', 'who', 'kind', 'stage', 'type'] as const) {
      const st = stacksOf({ days: R30.days, acc: 'all', metric: 'usd', dim }, facts, spans, acc);
      expect([st.total, Object.values(st.sums).reduce((a, b) => a + b, 0)].map((x) => x.toFixed(9))).toEqual([want, want]);
    }
    expect(stacksOf({ days: R30.days, acc: 'all', metric: 'usd', dim: 'kind' }, facts, spans, acc).series.map((s) => s.key)).toContain('unsplit');
    expect(stacksOf({ days: R30.days, acc: 'all', metric: 'time', dim: 'model' }, facts, spans, acc)).toMatchObject({ dim: 'stage', total: 2 });
  });
  it('more than six keys draw five and 其他; cents gives the leftover cent to the largest part or the one named', () => {
    const many = facts.flatMap((f, i) => Array.from({ length: 8 }, (_, j) => ({ ...f, model: 'm' + (i * 8 + j) })));
    const keys = seriesOf(many, [], 'usd', 'model', []).map((s) => s.key);
    expect([keys.length, keys[5]]).toEqual([6, 'other']);
    expect([cents([0.333, 0.333, 0.334], 1), cents([0.333, 0.333, 0.334], 1, 0)]).toEqual([[0.33, 0.33, 0.34], [0.34, 0.33, 0.33]]);
  });
  it('kpi compares with the range before when the data reaches it, and says it cannot otherwise', () => {
    const k = kpiOf(facts, R30, 'all');
    expect([k.total, k.prev, k.dir, Math.round(k.delta * 100) / 100, k.pct, k.maxDay?.day]).toEqual([5.4, 10, 'down', -4.6, 46, '2026-11-17']);
    expect(kpiOf(facts.filter((f) => f.day > '2026-10-18'), R30, 'all')).toMatchObject({ prev: null, dir: null, since: '2026-11-15' });
  });
  it('a rename writes the reset key and every uuid, an empty name clears them, and quota rows say out or none', () => {
    const base = parseNames('4 12:00=實驗室;x=y');
    expect(namesValue(base, ['4 12:00', '1e4feb89'], ' Lab;1 ')).toBe('4 12:00=Lab 1;x=y;1e4feb89=Lab 1');
    expect(namesValue(base, ['4 12:00'], '')).toBe('x=y');
    expect(accountsOf(DATA).map((a) => [a.key, a.name, a.reset])).toEqual([['4 12:00', '實驗室', '週四 12:00 重置'], ['5 03:00', '週五 03:00 重置的帳號', '週五 03:00 重置'], ['unknown', '未知帳號', '']]);
    const twin = { quota: { accounts: [{ key: '1 09:00', wd: 1, hm: '09:00', uuids: ['AAAAAAAA-1', 'bbbbbbbb-2', 'bbbbbbbb-3', 'zz'] }, { key: '2 09:00', wd: 2, hm: '09:00', uuids: ['aaaaaaaa-9'] }] }, sessions: [] } as unknown as StationData;
    expect(accountsOf(twin).map((x) => x.uuids)).toEqual([['bbbbbbbb'], [], []]);
    expect(quotaRows(DATA, accountsOf(DATA)).map((x) => [x.name, x.state, x.pct7, x.last5])).toEqual([['實驗室', 'out', 100, NOW - 36e5], ['週五 03:00 重置的帳號', 'none', null, null]]);
  });
  it('an account nobody named is called by its reset weekday and time; a given name and 未知帳號 stay', () => {
    const one = { sessions: [], quota: { accounts: [{ key: '4 12:00', wd: 4, hm: '12:00' }, { key: '9 08:00', wd: 9, hm: '08:00' }] } } as unknown as StationData;
    expect(accountsOf(one).map((a) => [a.name, a.fallback])).toEqual([['週四 12:00 重置的帳號', '週四 12:00 重置的帳號'], ['週9 08:00 重置的帳號', '週9 08:00 重置的帳號'], ['未知帳號', '未知帳號']]);
    expect(accountsOf(one, { '4 12:00': '實驗室' }).map((a) => [a.name, a.fallback])[0]).toEqual(['實驗室', '週四 12:00 重置的帳號']);
  });
  it('quota rows carry the uuid8s, and a forecast that runs out is warn, one that does not ok', () => {
    expect(quotaRows(DATA, accountsOf(DATA)).map((x) => x.uuids)).toEqual([['1e4feb89'], []]);
    const q = { sessions: [], quota: { accounts: [{ key: 'w', wd: 1, hm: '09:00', forecast: { pct: 50, resets: NOW + 864e5, out: NOW + 36e5 } }, { key: 'o', wd: 2, hm: '09:00', forecast: { pct: 40, resets: NOW + 864e5, out: null } }] } } as unknown as StationData;
    expect(quotaRows(q, accountsOf(q)).map((x) => x.state)).toEqual(['warn', 'ok']);
  });
  it('kpi is up on a rise, flat under a cent, and has no percent against a range that cost nothing', () => {
    expect(kpiOf([fact('2026-11-04', 1), fact('2026-11-12', 3)], W, 'all')).toMatchObject({ prev: 1, dir: 'up', delta: 2, pct: 200 });
    expect(kpiOf([fact('2026-11-04', 2), fact('2026-11-12', 2.001)], W, 'all')).toMatchObject({ dir: 'flat', delta: 0, pct: 0 });
    expect(kpiOf([fact('2026-11-01', 1), fact('2026-11-12', 2)], W, 'all')).toMatchObject({ prev: 0, dir: 'up', pct: null });
  });
  it('rangeOf: 上週 is the seven days before this week, and a 自訂 range stops at 400 days', () => {
    const l = rangeOf('lastweek', NOW);
    expect([l.kind, l.days.length, l.days[0], l.days[6], l.prev[0]]).toEqual(['lastweek', 7, '2026-11-04', '2026-11-10', '2026-10-28']);
    const long = rangeOf('custom', NOW, '2020-01-01', '2026-11-17');
    expect([long.kind, long.days.length, long.days[0]]).toEqual(['custom', 400, '2020-01-01']);
  });
  it('token bars add tokens, not dollars, and split by kind with no unsplit series', () => {
    const acc = accountsOf(DATA);
    expect(stacksOf({ days: R30.days, acc: 'all', metric: 'tok', dim: 'acc' }, facts, spans, acc).total).toBe(2.02e6);
    const k = stacksOf({ days: R30.days, acc: 'all', metric: 'tok', dim: 'kind' }, facts, spans, acc);
    expect([k.series.map((s) => s.key), k.sums.cacheRead, k.sums.output]).toEqual([['cacheRead', 'output'], 2e6, 2e4]);
  });
  it('past six models the bars put the rest in 其他 and still add to the total', () => {
    const many = facts.flatMap((f, i) => Array.from({ length: 8 }, (_, j) => ({ ...f, model: 'm' + (i * 8 + j) })));
    const st = stacksOf({ days: R30.days, acc: 'all', metric: 'usd', dim: 'model' }, many, [], []);
    expect([st.series.map((s) => s.key), st.sums.other.toFixed(9), st.total.toFixed(9)]).toEqual([['other'], (43.2).toFixed(9), (43.2).toFixed(9)]);
  });
  it('cents with an into past either end gives the cent to the first part, and no parts are no cents', () => {
    expect([cents([0.333, 0.333, 0.334], 1, 7), cents([0.333, 0.333, 0.334], 1, -1), cents([], 5)]).toEqual([[0.34, 0.33, 0.33], [0.34, 0.33, 0.33], []]);
  });
  it('no data and no rows are no facts, a zero kpi and empty accounts at zero', () => {
    const blank = factsOf({ sessions: [{ id: 'x', days: null, spans: null }] } as unknown as StationData);
    expect([factsOf(null), blank]).toEqual([{ facts: [], spans: [] }, { facts: [], spans: [] }]);
    expect(kpiOf([], R30, 'all')).toEqual({ total: 0, prev: null, since: null, delta: 0, dir: null, pct: null, avg: 0, maxDay: null });
    const st = stacksOf({ days: R30.days, acc: 'all', metric: 'usd', dim: 'acc' }, [], [], accountsOf(DATA));
    expect([st.total, st.series.map((s) => s.key)]).toEqual([0, ['4 12:00', '5 03:00']]);
  });
  it('kinds split main from agent and unsplit from the kinds; types and the top list drop sub-cent rows and break ties by key', () => {
    const k = kindsOf(pick(facts, R30.days, 'all'));
    expect([k.usd.cacheRead, k.usd.output, k.unsplit, k.main.toFixed(9), k.agent, k.U.toFixed(9), k.T]).toEqual([1.75, 3.25, 0.4, (4.15).toFixed(9), 1.25, (5.4).toFixed(9), 2.02e6]);
    const ty = typesOf([...pick(facts, R30.days, 'all'), fact('2026-11-17', 0.004, { type: 'tiny' })]);
    expect(ty.map((t) => [t.type, t.big])).toEqual([['主 session', 'output'], ['planner', 'output']]);
    const rows = [fact('2026-11-17', 1, { task: 'b', id: '1' }), fact('2026-11-17', 0.5, { task: 'a', id: '2', acc: 'x' }), fact('2026-11-17', 0.5, { task: 'a', id: '3' }), fact('2026-11-17', 0.004, { task: 'c', id: '4' })];
    expect(topOf(rows, 'task').map((t) => [t.name, t.n, t.accs])).toEqual([['a', 2, ['x', 'a']], ['b', 1, ['a']]]);
    expect(topOf(rows, 'session').map((t) => t.key)).toEqual(['1', '2', '3']);
  });
});

describe('spend — the overview (F6)', () => {
  const H = 36e5;
  const Q = {
    sessions: [
      { id: 'x', state: 'live', account: '1 09:00', updated: NOW - H, days: [] },
      { id: 'y', state: 'live', account: '2 09:00', updated: NOW - 60e3, days: [] },
      { id: 'z', state: 'stale', account: '3 09:00', updated: NOW, days: [] },
    ],
    quota: { accounts: [
      { key: '1 09:00', wd: 1, hm: '09:00', forecast: { pct: 30, resets: NOW + 3 * 864e5, out: null }, steps7: [{ from: 0, to: 1, v: 10 }, { from: 1, to: 2, v: 30 }],
        windows: [{ start: NOW - 2 * H, end: NOW + 3 * H, steps: [{ from: NOW - 2 * H, to: NOW - H, v: 20 }, { from: NOW - H, to: NOW, v: 38 }] }], out5: NOW + 2 * H },
      { key: '2 09:00', wd: 2, hm: '09:00', forecast: { pct: 50, resets: NOW + 864e5, out: null },
        windows: [{ start: NOW - 6 * H, end: NOW - H, steps: [{ from: NOW - 6 * H, to: NOW - H, v: 90 }] }], out5: NOW - 2 * H },
      { key: '3 09:00', wd: 3, hm: '09:00', forecast: { pct: 40, resets: NOW + 864e5, out: null },
        windows: [{ start: NOW - H, end: NOW + 4 * H, steps: [{ from: NOW - H, to: NOW, v: 104 }] }] },
    ] },
  } as unknown as StationData;
  const rows = quotaRows(Q, accountsOf(Q), NOW);
  it('5h is the window covering now; a spent one first, a running-out one next, a passed window no reading', () => {
    expect(rows.map((q) => [q.key, q.tone, q.used5, q.out5, q.resets5, q.spark5, q.spark7])).toEqual([
      ['3 09:00', 'out', 104, null, NOW + 4 * H, [104], []],
      ['1 09:00', 'low', 38, NOW + 2 * H, NOW + 3 * H, [20, 38], [10, 30]],
      ['2 09:00', 'ok', null, null, null, [], []],
    ]);
    expect(quotaRows(Q, accountsOf(Q)).map((q) => [q.key, q.used5, q.out5])).toEqual([['1 09:00', null, null], ['2 09:00', null, null], ['3 09:00', null, null]]);
  });
  it('the account in use is the newest live session\'s; clock is HH:MM today and 週X HH:MM after', () => {
    expect([activeOf(Q), activeOf(null), clock(NOW + 2 * H, NOW), clock(NOW + 864e5, NOW)]).toEqual(['2 09:00', null, '11:00', '週三 09:00']);
  });
  it('要你做的事 names the spent and the running-out accounts, then where to switch or when to wait', () => {
    expect(askOf(rows, '2 09:00', NOW)).toBe('週三 09:00 重置的帳號 已用完（5h 用了 104%）；週一 09:00 重置的帳號 會在重設前用完：5h 約 11:00（估）。沒有別的帳號可換，放慢或等 12:00 重設。');
    expect(askOf(rows, '1 09:00', NOW)).toBe('週三 09:00 重置的帳號 已用完（5h 用了 104%）；週一 09:00 重置的帳號 會在重設前用完：5h 約 11:00（估）。可以換到「週二 09:00 重置的帳號」。');
    expect(askOf(rows.filter((q) => q.tone === 'ok'), null, NOW)).toBeNull();
  });
  it('dailyOf is one amount per day of the range, narrowed to the account', () => {
    expect(dailyOf(facts, W.days, 'all')).toEqual([0, 0, 0, 0, 0.4, 1.25, 3.75]);
    expect(dailyOf(facts, W.days, '4 12:00')).toEqual([0, 0, 0, 0, 0, 1.25, 3.75]);
  });
  const acc = (key: string, pct: number, more: Record<string, unknown> = {}) => ({ key, wd: 1, hm: '09:00', forecast: { pct, resets: NOW + 864e5, out: null }, windows: [], ...more });
  const win = (start: number | undefined, end: number, v: number) => ({ ...(start === undefined ? {} : { start }), end, steps: [{ from: end - H, to: end, v }] });
  const byKey = (accounts: unknown[]) => { const d = { sessions: [], quota: { accounts } } as unknown as StationData; return new Map(quotaRows(d, accountsOf(d), NOW).map((q) => [q.key, q])); };
  it('100% is spent and 99% is not, on 7d and on 5h; an out5 at now has passed and a window ending at now is over', () => {
    const m = byKey([acc('p100', 100), acc('p99', 99), acc('u100', 10, { windows: [win(NOW - H, NOW + H, 100)] }), acc('u99', 10, { windows: [win(NOW - H, NOW + H, 99)] }),
      acc('o0', 10, { out5: NOW }), acc('o1', 10, { out5: NOW + 1 }), acc('end0', 10, { windows: [win(NOW - 5 * H, NOW, 40)] }), acc('start0', 10, { windows: [win(NOW, NOW + 5 * H, 40)] })]);
    expect([...m.values()].sort((a, b) => (a.key < b.key ? -1 : 1)).map((q) => [q.key, q.tone, q.used5, q.out5, q.resets5])).toEqual([
      ['end0', 'ok', null, null, null], ['o0', 'ok', null, null, null], ['o1', 'low', null, NOW + 1, null], ['p100', 'out', null, null, null], ['p99', 'ok', null, null, null],
      ['start0', 'ok', 40, null, NOW + 5 * H], ['u100', 'out', 100, null, NOW + H], ['u99', 'ok', 99, null, NOW + H]]);
    expect(askOf([m.get('u100')!], null, NOW)).toContain('（5h 用了 100%）');
  });
  it('a window with no start began five hours before its end', () => {
    const m = byKey([acc('w', 10, { windows: [win(undefined, NOW + 6 * H, 70), win(undefined, NOW + 4 * H, 50)] })]);
    expect([m.get('w')!.used5, m.get('w')!.resets5]).toEqual([50, NOW + 4 * H]);
  });
  it('要你做的事 says 7d for a spent 7d with no 5h reading and for a low 7d, and with no 5h reset just says wait', () => {
    const m = byKey([acc('o', 100), { ...acc('l', 60), wd: 2, forecast: { pct: 60, resets: NOW + 864e5, out: NOW + 2 * H } }]);
    expect(askOf([...m.values()], null, NOW)).toBe('週一 09:00 重置的帳號 已用完（7d 用了 100%）；週二 09:00 重置的帳號 會在重設前用完：7d 11:00。沒有別的帳號可換，放慢或等重設。');
  });
  it('the account in use reads an ISO updated and skips a live session with no account', () => {
    const s = { sessions: [{ state: 'live', account: 'a', updated: new Date(NOW - H).toISOString() }, { state: 'live', account: 'b', updated: new Date(NOW - 60e3).toISOString() },
      { state: 'live', account: null, updated: NOW }] } as unknown as StationData;
    expect(activeOf(s)).toBe('b');
  });
});
