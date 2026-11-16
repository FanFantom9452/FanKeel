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
    expect(by['花費']).toMatchObject({ kind: 'each', key: true, cells: [{ text: '$5.00', top: true, more: '多 $3.00' }, { text: '$2.00', top: false, more: null }] });
    expect(by['派工']).toMatchObject({ kind: 'same', text: '$1.00', n: 2 });
    expect(by['用時'].kind).toBe('none');
    expect(stages).toEqual([{ stage: 'plan', cells: [{ usd: '$2.00', pct: 100, top: true }, { usd: '$1.00', pct: 50, top: false }] }]);
  });
});
