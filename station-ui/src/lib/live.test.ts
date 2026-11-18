import { describe, expect, it } from 'vitest';
import { accounts, clock, costOf, dur, entries, idOf, lastOf, pageOf, places, stamp, usdText, whyOf } from './live';
import * as live from './live';
import { dur as sharedDur } from './format';
import type { LiveSession } from './live';
const NOW = new Date(2026, 10, 17, 10, 0).getTime();
const S = (o: Partial<LiveSession>): LiveSession => ({ id: 'aaaaaaaa-1', root: 'r', state: 'live', task: 't', updated: NOW, ...o });
describe('live', () => {
  it('dur is the shared one from format.ts, kept here until every page imports it from there', () => {
    expect(dur).toBe(sharedDur);
  });
  it('the dead exports left over from the rework are gone', () => {
    for (const name of ['groupsOf', 'ago', 'byLast', 'byGate', 'acctNames', 'agentsOf', 'unregOf', 'interceptsOf']) expect(live).not.toHaveProperty(name);
  });
  it('the route marks walked, current or gate, and ahead; a stage off the route is no route', () => {
    expect(places(['plan', 'build', 'verify'], 'build', false)).toEqual(['done', 'cur', 'todo']);
    expect(places(['plan', 'build', 'verify'], 'build', true)).toEqual(['done', 'gate', 'todo']);
    expect(places([], 'build', false)).toBeNull();
    expect(places(['plan'], 'init', false)).toBeNull();
  });
  it('cost adds main and agents; a row with no usd is missing, not zero', () => {
    expect(costOf(S({ usd: 1.5, agentUsd: 0.5 }))).toEqual({ all: 2, main: 1.5, agents: 0.5 });
    expect(costOf(S({}))).toBeNull();
  });
  it('clock, stamp and dollars read as the old page did', () => {
    expect(clock(new Date(2026, 0, 2, 7, 5).getTime())).toBe('07:05');
    expect([stamp(NOW - 3600e3, NOW), stamp(NOW - 2 * 864e5, NOW)]).toEqual(['09:00', '11-15 10:00']);
    expect([usdText(1234.5), usdText(0)]).toEqual(['$1,234.50', '$0.00']);
  });
  it('named rows by last move; one unnamed stays a row, two or more fold into one', () => {
    const byLast = (a: LiveSession, b: LiveSession) => lastOf(b) - lastOf(a);
    const a = S({ id: 'a', updated: NOW - 2 }), b = S({ id: 'b', updated: NOW - 1 }), u1 = S({ id: 'u1', task: null }), u2 = S({ id: 'u2', task: null });
    expect(entries([a, b, u1], byLast).map((e) => ('row' in e ? e.row.id : 'fold'))).toEqual(['b', 'a', 'u1']);
    const folded = entries([a, u1, u2], byLast);
    expect(folded).toHaveLength(2);
    expect('fold' in folded[1] && folded[1].fold.map((s) => s.id)).toEqual(['u1', 'u2']);
  });
  it('accounts: the first eight of the uuid, most rows first, unknown last', () => {
    expect([idOf({}), idOf({ accountId: null }), idOf({ accountId: 'ABCDEF12-9' })]).toEqual(['none', 'unknown', 'abcdef12']);
    expect(accounts([{ accountId: null }, { accountId: null }, { accountId: null }, { accountId: 'bbbbbbbb-1' }, { accountId: 'aaaaaaaa-1' }, { accountId: 'aaaaaaaa-2' }])).toEqual([
      { id: 'aaaaaaaa', n: 2 }, { id: 'bbbbbbbb', n: 1 }, { id: 'unknown', n: 3 },
    ]);
  });
  it('pages hold 100 entries and a page past the end is the last one', () => {
    expect(pageOf(250, 9)).toEqual({ p: 3, pages: 3, from: 200, to: 250 });
    expect(pageOf(0, 1)).toEqual({ p: 1, pages: 1, from: 0, to: 0 });
  });
  it("a refusal's reason comes out of the JSON body, or is the text itself", () => {
    expect(whyOf('{"ok":false,"why":"not cleared: recent"}')).toBe('not cleared: recent');
    expect(whyOf('network')).toBe('network');
  });
});
