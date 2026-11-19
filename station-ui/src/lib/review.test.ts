// station-ui/src/lib/review.test.ts — 回顧資料的純函式：期間與版本段、指標×拆分以任務為單位、逐站並排、路線花費、組成各層。
import { describe, expect, it, vi } from 'vitest';
import { aggregate, cmpVersion, compareTasks, fetchReview, groupBy, inRange, partsOf, prevRange, routeCost, splittable, valueOf } from './review';
import type { ReviewMetric, ReviewTask } from './review';

const H = 36e5, DAY = 864e5, D0 = new Date(2026, 10, 1).getTime();
const st = (stage: string, usd: number, types: Record<string, number> = {}) => {
  const agent = Object.values(types).reduce((a, b) => a + b, 0);
  return { stage, ms: H, usd, mainUsd: usd - agent, agentUsd: agent, types };
};
const task = (name: string, version: string | null, usd: number, day: number, over: Partial<ReviewTask> = {}): ReviewTask => ({
  task: name, project: 'fankeel', tier: 'bounded', route: ['plan', 'build', 'land'], version, started: D0 + day * DAY, ended: D0 + day * DAY + H,
  usd, priced: true, ms: 2 * H, gateWaitMs: null, backs: 0, sessions: ['s-' + name], stages: [st('build', usd / 2, { implementer: usd / 4 }), st('plan', usd / 2)], ...over,
});
const USD: ReviewMetric = { key: 'usd', label: '$/任務', agg: 'median', unit: 'usd' };
const TASKS = [task('甲', '0.245.0', 10, 1), task('乙', '0.245.0', 30, 2), task('丙', '0.246.0', 8, 3), task('丁', null, 0, 4, { priced: false })];
const R = { from: D0, to: D0 + 30 * DAY };

describe('review', () => {
  it('cmpVersion compares part by part and puts null last; inRange keeps the version band inclusive', () => {
    expect([cmpVersion('0.246.0', '0.25.1') > 0, cmpVersion(null, '0.1.0'), cmpVersion('1.0', '1.0.0')]).toEqual([true, 1, 0]);
    expect(inRange(TASKS, { ...R, versions: ['0.246.0', '0.245.0'] }).map((t) => t.task)).toEqual(['甲', '乙', '丙']);
    expect(inRange(TASKS, { from: D0 + 2 * DAY, to: D0 + 3 * DAY }).map((t) => t.task)).toEqual(['乙', '丙']);
    expect(prevRange(R)).toEqual({ from: D0 - 30 * DAY - 1, to: D0 - 1 });
  });
  it('an unpriced task or a null gate wait has no value, so it stays out of the median', () => {
    expect([valueOf(TASKS[3], 'usd'), valueOf(TASKS[0], 'gateWaitMs'), valueOf(TASKS[0], 'backs')]).toEqual([null, null, 0]);
    expect(groupBy(TASKS, USD, null)).toMatchObject([{ key: '全部', value: 10, n: 3 }]);
    expect([aggregate([], 'median'), aggregate([1, 2, 3, 4], 'median'), aggregate([1, 2], 'mean'), aggregate([1, 2], 'sum')]).toEqual([null, 2.5, 1.5, 3]);
  });
  it('by version the newest comes first and an unversioned group goes last', () => {
    const v = groupBy([...TASKS.slice(0, 3), task('戊', null, 5, 5)], USD, 'version');
    expect(v.map((g) => [g.key, g.value, g.n])).toEqual([['0.246.0', 8, 1], ['0.245.0', 20, 2], ['（沒有）', 5, 1]]);
  });
  it('by 站 the stages follow the route; by agent 類型 a task counts once', () => {
    expect(groupBy(TASKS, USD, 'stage').map((g) => [g.key, g.value])).toEqual([['plan', 5], ['build', 5]]);
    expect(groupBy(TASKS, USD, 'type').map((g) => [g.key, g.value, g.n])).toEqual([['implementer', 2.5, 3]]);
    expect([splittable('gateWaitMs', 'stage'), splittable('ms', 'stage'), splittable('ms', 'type'), splittable('backs', 'version')]).toEqual([false, true, false, true]);
  });
  it('compareTasks lays two tasks side by side by stage, a stage one did not run is null', () => {
    const b = task('乙', '0.245.0', 30, 2, { stages: [st('build', 30)] });
    expect(compareTasks([TASKS[0], b])).toEqual([{ stage: 'plan', usd: [5, null], ms: [H, null] }, { stage: 'build', usd: [5, 30], ms: [H, H] }]);
  });
  it('routeCost groups landed tasks by the stops they went through, the median per task', () => {
    expect(routeCost([...TASKS, task('己', '0.246.0', 99, 6, { ended: null })])).toEqual([{ stops: [false, false, true, true, false, false, true], each: 10, n: 3, pct: 100 }]);
  });
  it('partsOf drills 全部 › 任務 › 站 › agent', () => {
    expect(partsOf(TASKS).map((p) => [p.label, p.usd, p.agent])).toEqual([['乙', 30, 7.5], ['甲', 10, 2.5], ['丙', 8, 2]]);
    expect(partsOf(TASKS, TASKS[0]).map((p) => p.label)).toEqual(['plan', 'build']);
    expect(partsOf(TASKS, TASKS[0], 'build').map((p) => [p.label, p.usd])).toEqual([['主 session', 2.5], ['implementer', 2.5]]);
  });
  it('fetchReview reads /station/review.json', async () => {
    const f = vi.fn(async (_url: string) => ({ ok: true, status: 200, text: async () => '{"tasks":[],"versions":[],"metrics":[],"missing":[]}' }) as unknown as Response);
    expect(await fetchReview(f as unknown as typeof fetch)).toEqual({ ok: true, data: { tasks: [], versions: [], metrics: [], missing: [] } });
    expect(f.mock.calls[0][0]).toBe('/station/review.json');
  });
});
