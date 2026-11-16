import { describe, expect, it } from 'vitest';
import {
  accounts, acctNames, agentsOf, ago, byGate, byLast, clock, costOf, dur, entries, groupsOf, idOf, interceptsOf, pageOf, places, stamp, unregOf, usdText, whyOf,
} from './live';
import type { LiveSession } from './live';
const NOW = new Date(2026, 10, 17, 10, 0).getTime();
const S = (o: Partial<LiveSession>): LiveSession => ({ id: 'aaaaaaaa-1', root: 'r', state: 'live', task: 't', updated: NOW, ...o });
describe('live', () => {
  it('a session sits in one group: an open gate first, then live, then stale; down and ended rows are left out', () => {
    const g = groupsOf([S({ id: 'w', gateAt: NOW, state: 'stale' }), S({ id: 'r' }), S({ id: 's', state: 'stale' }), S({ id: 'd', gateAt: NOW, state: 'down' })]);
    expect([g.wait, g.run, g.stop].map((l) => l.map((s) => s.id))).toEqual([['w'], ['r'], ['s']]);
  });
  it('elapsed time reads in minutes, hours and days, and last move reads as an age', () => {
    expect([dur(30e3), dur(42 * 60e3), dur(90 * 60e3), dur(26 * 3600e3)]).toEqual(['不到 1 分', '42 分', '1 時 30 分', '1 天 2 時']);
    expect([ago(NOW - 60e3, NOW), ago(NOW - 5 * 60e3, NOW), ago(NOW - 3 * 3600e3, NOW), ago(NOW - 2 * 864e5, NOW)]).toEqual(['剛剛', '5 分前', '3 時前', '2 天前']);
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
  it('waiting rows by the oldest gate first; clock, stamp and dollars read as the old page did', () => {
    const rows = [S({ id: 'n', gateAt: NOW - 60e3 }), S({ id: 'o', gateAt: NOW - 3600e3 }), S({ id: 'm', gateAt: NOW - 600e3 })];
    expect(rows.sort(byGate).map((s) => s.id)).toEqual(['o', 'm', 'n']);
    expect(clock(new Date(2026, 0, 2, 7, 5).getTime())).toBe('07:05');
    expect([stamp(NOW - 3600e3, NOW), stamp(NOW - 2 * 864e5, NOW)]).toEqual(['09:00', '11-15 10:00']);
    expect([usdText(1234.5), usdText(0)]).toEqual(['$1,234.50', '$0.00']);
  });
  it('named rows by last move; one unnamed stays a row, two or more fold into one', () => {
    const a = S({ id: 'a', updated: NOW - 2 }), b = S({ id: 'b', updated: NOW - 1 }), u1 = S({ id: 'u1', task: null }), u2 = S({ id: 'u2', task: null });
    expect(entries([a, b, u1], byLast).map((e) => ('row' in e ? e.row.id : 'fold'))).toEqual(['b', 'a', 'u1']);
    const folded = entries([a, u1, u2], byLast);
    expect(folded).toHaveLength(2);
    expect('fold' in folded[1] && folded[1].fold.map((s) => s.id)).toEqual(['u1', 'u2']);
  });
  it('accounts: the first eight of the uuid, most rows first, unknown last; names come from station.accounts', () => {
    expect([idOf({}), idOf({ accountId: null }), idOf({ accountId: 'ABCDEF12-9' })]).toEqual(['none', 'unknown', 'abcdef12']);
    expect(accounts([{ accountId: null }, { accountId: null }, { accountId: null }, { accountId: 'bbbbbbbb-1' }, { accountId: 'aaaaaaaa-1' }, { accountId: 'aaaaaaaa-2' }])).toEqual([
      { id: 'aaaaaaaa', n: 2 }, { id: 'bbbbbbbb', n: 1 }, { id: 'unknown', n: 3 },
    ]);
    expect(acctNames({ profiles: { machine: { values: { 'station.accounts': 'aaaaaaaa=工作;nothex=x' } } } })).toEqual({ aaaaaaaa: '工作' });
  });
  it('what runs under a live row: the stage agent in flight and every other subagent, counted by type', () => {
    const sub = (id: string, agentType: string, startedAt: number) => ({ id, agentType, description: 'd', model: null, ranModel: null, effort: null, startedAt });
    const s = S({ stage: 'build', inflight: { stage: 'build', at: NOW - 600e3, agentId: 'x' },
      subagents: [sub('x', 'fankeel:fankeel-implementer', NOW - 600e3), sub('y', 'fankeel:fankeel-reviewer', NOW - 60e3), sub('z', 'fankeel:fankeel-reviewer', NOW - 30e3)] });
    const a = agentsOf(s)!;
    expect(a.subs.map((x) => x.id)).toEqual(['y', 'z']);
    expect(a.summary).toBe('stage agent 1 個 · subagent 2 個：fankeel-reviewer 2');
    expect(a.oldest).toBe(NOW - 600e3);
    expect(agentsOf(S({ state: 'stale', subagents: s.subagents }))).toBeNull();
    expect(agentsOf(S({}))).toBeNull();
  });
  it('pages hold 100 entries and a page past the end is the last one', () => {
    expect(pageOf(250, 9)).toEqual({ p: 3, pages: 3, from: 200, to: 250 });
    expect(pageOf(0, 1)).toEqual({ p: 1, pages: 1, from: 0, to: 0 });
  });
  it('unregistered rows: newest first, named by their own name or the last folder of the cwd', () => {
    const u = unregOf({ unregistered: [{ id: 'u1', cwd: 'F:\\ymlab\\x', entrypoint: 'cli', status: 'busy', started: 1 }, { id: 'u2', name: '我的', cwd: '/a', entrypoint: 'claude-desktop', started: 2 }] });
    expect(u.map((x) => [x.label, x.via, x.busy])).toEqual([['我的', 'Desktop', false], ['x', 'CLI', true]]);
  });
  it("today's intercepts: a count, still reading, or the log's error", () => {
    expect(interceptsOf({ gates: { todayIntercepts: 3 } })).toEqual({ n: 3, error: null });
    expect(interceptsOf({})).toEqual({ n: null, error: null });
    expect(interceptsOf({ gates: { todayIntercepts: 0, interceptsError: 'EACCES' } })).toEqual({ n: null, error: 'EACCES' });
  });
  it("a refusal's reason comes out of the JSON body, or is the text itself", () => {
    expect(whyOf('{"ok":false,"why":"not cleared: recent"}')).toBe('not cleared: recent');
    expect(whyOf('network')).toBe('network');
  });
});
