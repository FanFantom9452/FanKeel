import { describe, expect, it } from 'vitest';
import { FRESH, compareOf, itemsOf, pageOf, pagesShown, quotaParts, tokensOf, view } from './sessions';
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
    expect(v.list.map((s) => s.id)).toEqual(['id0', 'id3', 'id10']);
    expect(view(all, { ...FRESH, sort: 'usd' }, NOW).list.map((s) => s.id)).toEqual(['id10', 'id3', 'id0']);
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
    expect(by['用時']).toMatchObject({ kind: 'each', cells: [{ text: '1 時 30 分', top: true, more: '多 1 時' }, { text: '30 分', top: false, more: null }] });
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
