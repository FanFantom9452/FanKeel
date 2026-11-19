import { describe, expect, it } from 'vitest';
import * as sessions from './sessions';
import { median } from '@/lib/format';
import { FRESH, NEED_WORD, clockOf, compareOf, itemsOf, kpisOf, needOf, pageOf, pagesShown, quotaParts, routesOf, since, staleOf, tokensOf, view } from './sessions';
import type { Sess } from './sessions';

const NOW = new Date(2026, 10, 17, 12, 0, 0).getTime();
const DAY = 864e5;
const mk = (i: number, over: Partial<Sess> = {}): Sess => ({
  id: 'id' + i, task: '任務 ' + i, project: i % 2 ? 'Trovara' : 'fankeel', pkey: i % 2 ? 'r/Trovara' : 'r/fankeel',
  state: 'down', stage: 'land', route: ['survey', 'plan', 'land'], updated: NOW - i * DAY, usd: i, agentUsd: 0, hasDetail: true, ...over,
});

describe('sessions lib', () => {
  it('tokensOf adds every count of an object-shaped day (the old page added the object as a number)', () => {
    const days = [{ day: '2026-11-17', usd: 1, tokens: { input: 10, output: 5, cacheRead: 100 } }, { day: '2026-11-16', usd: 1, tokens: 7 }];
    expect(tokensOf(mk(1, { days }))).toBe(122);
    expect(tokensOf(mk(1, { days: [{ day: '2026-11-17', usd: 1 }] }))).toBeNull();
    expect(tokensOf(mk(1, { days: null }))).toBeNull();
  });
  it('periods count by last move; the list keeps the 30 days, sorts and filters', () => {
    const all = [mk(0), mk(3), mk(10), mk(40, { stage: 'plan' })];
    const v = view(all, FRESH, NOW);
    expect(v.periods.map((p) => [p.d, p.n, p.landed, p.mid])).toEqual([['1', 1, 1, 0], ['7', 2, 2, 0], ['30', 3, 3, 0], ['', 4, 3, 1]]);
    expect(v.periods[3].usd).toBeNull();
    expect(v.list.map((s) => s.id)).toEqual(['id0', 'id3']);
    expect(view(all, { ...FRESH, sort: 'usd' }, NOW).list.map((s) => s.id)).toEqual(['id3', 'id0']);
    expect(view(all, { ...FRESH, p: 'r/Trovara' }, NOW).list.map((s) => s.id)).toEqual(['id3']);
  });
  it('filter items count what the other filters leave, the busiest project first', () => {
    const all = [mk(0), mk(1), mk(2, { stage: 'plan' })];
    expect(itemsOf('p', all, FRESH, NOW)).toEqual([
      { v: '', label: '全部專案', n: 3 }, { v: 'r/fankeel', label: 'fankeel', n: 2 }, { v: 'r/Trovara', label: 'Trovara', n: 1 },
    ]);
    expect(itemsOf('g', all, FRESH, NOW).map((it) => it.v + ':' + it.n)).toEqual([':3', 'land:2', 'mid:1', 'plan:1']);
  });
  it('pages hold ten rows, clamp past the end and elide the far pages', () => {
    const list = Array.from({ length: 23 }, (_, i) => i);
    expect(pageOf(list, 9)).toMatchObject({ pg: 2, pages: 3, from: 21, to: 23 });
    expect(pageOf([], 0)).toMatchObject({ pg: 0, pages: 1, from: 0, to: 0 });
    expect(pagesShown(20, 10)).toEqual([0, 'gap', 9, 10, 11, 'gap', 19]);
  });
  it('quota parts come from the session account dollars per point, and nothing without one', () => {
    const acc = [{ key: 'a', pp7: 20, pp5: 2 }];
    expect(quotaParts(10, 'a', acc)).toEqual(['週 0.5%', '5H 5%']);
    expect(quotaParts(10, 'b', acc)).toEqual([]);
    expect(quotaParts(10, null, acc)).toEqual([]);
  });
  it('compare marks the larger figure, counts equal ones once, and dashes what none has', () => {
    const a = mk(1, { usd: 4, agentUsd: 1, agents: 3, stages: [{ stage: 'plan', usd: 2 }] });
    const b = mk(2, { usd: 1, agentUsd: 1, agents: 3, stages: [{ stage: 'plan', usd: 1 }] });
    const { lines, stages } = compareOf([a, b]);
    const by = Object.fromEntries(lines.map((l) => [l.label, l]));
    expect(lines.map((l) => l.label)).toEqual(['花費', '主 session', '派工', '派出 agent', '派工 API 請求', 'token', '用時', '等你回答', '退回上一站']);
    expect(by['花費']).toMatchObject({ kind: 'each', key: true, cells: [{ text: '$5.00', top: true, more: '多 $3.00' }, { text: '$2.00', top: false, more: null }] });
    expect(by['派工']).toMatchObject({ kind: 'same', text: '$1.00', n: 2 });
    expect(by['用時'].kind).toBe('none');
    expect(stages).toEqual([{ stage: 'plan', cells: [{ usd: '$2.00', pct: 100, top: true }, { usd: '$1.00', pct: 50, top: false }] }]);
  });
  it('compare formats each row with its own formatter, through each and same', () => {
    const a = mk(1, { clock: 90 * 6e4, requests: 12, waited: 25 * 36e5, backtracks: 2 });
    const b = mk(2, { clock: 30 * 6e4, requests: 1200, waited: 25 * 36e5, backtracks: 2 });
    const by = Object.fromEntries(compareOf([a, b]).lines.map((l) => [l.label, l]));
    expect(by['用時']).toMatchObject({ kind: 'each', cells: [{ text: '1 時 30 分', top: true, more: '多 1 時 0 分' }, { text: '30 分', top: false, more: null }] });
    expect(by['派工 API 請求']).toMatchObject({ kind: 'each', cells: [{ text: '12', top: false, more: null }, { text: '1,200', top: true, more: '多 1,188' }] });
    expect(by['等你回答']).toMatchObject({ kind: 'same', text: '1 天 1 時', n: 2 });
    expect(by['退回上一站']).toMatchObject({ kind: 'same', text: '2 次', n: 2 });
    const three = Object.fromEntries(compareOf([a, b, mk(3, { clock: 5 * 6e4 })]).lines.map((l) => [l.label, l]));
    expect(three['用時']).toMatchObject({ kind: 'each', cells: [{ text: '1 時 30 分', more: '最多' }, { more: null }, { text: '5 分', more: null }] });
  });
  it('period spend adds the days inside each period, rounded, and skips a usd that is not a number', () => {
    const days = [
      { day: '2026-11-17', usd: 1.004 }, { day: '2026-11-17', usd: '7' as unknown as number }, { day: '2026-11-12', usd: 2.003 },
      { day: '2026-11-05', usd: 0.5 }, { day: '2026-10-01', usd: 5 }, { day: null, usd: 9 },
    ];
    const v = view([mk(0, { days })], FRESH, NOW);
    expect(v.periods.map((p) => [p.d, p.usd])).toEqual([['1', 1], ['7', 3.01], ['30', 3.51], ['', null]]);
  });
  it('a period is unpriced when its spend is 0 and a session in it names a model the price table lacks', () => {
    const lost = mk(0, { usd: 0, unpriced: ['claude-x'], days: [{ day: '2026-11-17', usd: 0 }] });
    expect(view([lost, mk(10)], FRESH, NOW).periods.map((p) => p.unpriced)).toEqual([true, true, true, false]);
    expect(view([lost, mk(1, { updated: NOW, days: [{ day: '2026-11-17', usd: 2 }] })], FRESH, NOW).periods.map((p) => p.unpriced)).toEqual([false, false, false, false]);
    expect(view([mk(0, { usd: 0 })], FRESH, NOW).periods[0].unpriced).toBe(false);
  });
  it('a session on a route with no stage yet counts as midway, in the filter as in the counts', () => {
    const all = [mk(0), mk(1, { stage: null })];
    expect(view(all, FRESH, NOW).periods[3]).toMatchObject({ landed: 1, mid: 1 });
    expect(view(all, { ...FRESH, g: 'mid' }, NOW).list.map((s) => s.id)).toEqual(['id1']);
    expect(view(all, { ...FRESH, g: 'init' }, NOW).list).toEqual([]);
    expect(itemsOf('g', all, FRESH, NOW).map((it) => it.v + ':' + it.n)).toEqual([':2', 'land:1', 'mid:1']);
  });
});

describe('sessions page parts', () => {
  it('needOf reads stale before a gate, then gate, live, land and the rest', () => {
    expect([
      mk(0, { state: 'stale', gateAt: NOW }), mk(1, { state: 'live', gateAt: NOW }), mk(2, { state: 'live' }),
      mk(3), mk(4, { stage: 'plan' }),
    ].map(needOf)).toEqual(['stop', 'wait', 'run', 'land', 'done']);
    expect(NEED_WORD.done).toBe('已結束，沒走完');
  });
  it('the state filter keeps one kind and its items count each kind', () => {
    const all = [mk(0, { state: 'stale' }), mk(1, { state: 'live' }), mk(2)];
    expect(view(all, { ...FRESH, st: 'stop' }, NOW).list.map((s) => s.id)).toEqual(['id0']);
    expect(itemsOf('st', all, FRESH, NOW).map((it) => it.v + ':' + it.n)).toEqual([':3', 'run:1', 'wait:0', 'stop:1', 'land:1', 'done:0']);
  });
  it('staleOf puts the longest stopped first; median and since read plainly', () => {
    expect(staleOf([mk(1, { state: 'stale' }), mk(5, { state: 'stale' }), mk(2)]).map((s) => s.id)).toEqual(['id5', 'id1']);
    expect([median([]), median([3, 1, 2]), median([4, 1])]).toEqual([null, 2, 2.5]);
    expect(sessions).not.toHaveProperty('dur');
    expect([30e3, 5 * 6e4, 15 * 36e5, 3 * DAY, -1].map(since)).toEqual(['1 分', '5 分', '15 小時', '3 天', null]);
  });
  it('since turns minutes into hours at one hour and hours into days at one day', () => {
    expect([36e5, DAY, DAY - 1, 0].map(since)).toEqual(['1 小時', '1 天', '23 小時', '1 分']);
    expect([null as unknown as number, NaN].map(since)).toEqual([null, null]);
  });
  it('kpisOf counts the last 7 days, the stale, the 7-day spend and median, and the 30-day cost per landing', () => {
    const all = [
      mk(0, { state: 'live', stage: 'build', usd: 2, days: [{ day: '2026-11-17', usd: 2 }] }),
      mk(1, { usd: 4, days: [{ day: '2026-11-16', usd: 4 }] }),
      mk(3, { state: 'stale', stage: 'plan', usd: 0 }),
      mk(20, { usd: 10 }),
    ];
    const series = { days: [], landed: [], usd: [1, 2, 3, 4, 5, 6, 7, 8], sessions: [9, 8, 7, 6, 5, 4, 3, 2] };
    expect(kpisOf(all, series, NOW)).toEqual({
      n7: 3, land7: 1, run: 1, stale: 1, oldest: 3 * DAY, usd7: 6, med7: 3, each30: 7,
      sparkN: [8, 7, 6, 5, 4, 3, 2], sparkUsd: [2, 3, 4, 5, 6, 7, 8],
    });
    expect(kpisOf([], null, NOW)).toMatchObject({ n7: 0, oldest: null, usd7: null, med7: null, each30: null, sparkN: [], sparkUsd: [] });
  });
  it('a clock behind the data makes the stale age negative and since null; clockOf lifts it to the newest move', () => {
    const FROZEN = Date.UTC(2026, 0, 1, 12);
    const all = [mk(0, { updated: NOW }), mk(1, { state: 'stale' })];
    expect(kpisOf(all, null, FROZEN).oldest).toBeLessThan(0);
    expect(since(kpisOf(all, null, FROZEN).oldest as number)).toBeNull();
    expect(clockOf(all, FROZEN)).toBe(NOW);
    expect(since(kpisOf(all, null, clockOf(all, FROZEN)).oldest as number)).toBe('1 天');
  });
  it('clockOf leaves a clock ahead of the data alone, and a list with no usable time too', () => {
    const FROZEN = Date.UTC(2026, 0, 1, 12);
    expect(clockOf([mk(0, { updated: NOW })], NOW + DAY)).toBe(NOW + DAY);
    expect(clockOf([], FROZEN)).toBe(FROZEN);
    expect(clockOf([mk(2, { updated: null, started: 'x' })], FROZEN)).toBe(FROZEN);
  });
  it('kpisOf and routesOf keep 6 days in the week, 29 in the month, and leave 7 and 30 out', () => {
    const all = [mk(6, { usd: 6 }), mk(7, { usd: 7 }), mk(29, { usd: 29 }), mk(30, { usd: 30 })];
    expect(kpisOf(all, null, NOW)).toMatchObject({ n7: 1, land7: 1, med7: 6, each30: 14 });
    expect(routesOf(all, NOW)).toEqual([{ stops: [true, false, true, false, false, false, true], each: 7, n: 3, pct: 100 }]);
  });
  it('routesOf groups 30-day landings by the stops they went through, the dearer median first', () => {
    const full = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
    const all = [mk(0, { usd: 2 }), mk(1, { usd: 6 }), mk(2, { usd: 8, route: full }), mk(3, { stage: 'plan', usd: 50 }), mk(40, { usd: 99 })];
    expect(routesOf(all, NOW)).toEqual([
      { stops: [true, true, true, true, true, true, true], each: 8, n: 1, pct: 100 },
      { stops: [true, false, true, false, false, false, true], each: 4, n: 2, pct: 50 },
    ]);
  });
});
