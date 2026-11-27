// station-ui/src/v3/review/fixtures.ts — 回顧測試共用的資料：形狀照 lib/review.js、scripts/docs-health.js 與 NowPayload.quota，長度照真資料。
import type { ReviewData, ReviewTask } from '@/lib/review';
import type { Health, Quota } from './model';

export const NOW = new Date(2026, 10, 27, 12, 0).getTime(); // 週五
const H = 36e5, DAY = 864e5;
export const LONG = "Fix the in-session clause: the Agent tool is the default dispatch path and is not gated; only the Workflow tool needs ultracode; a user's per-session no-dispatch instruction is honoured as that session's, not the host's — four skill/doc pages and tests/skills.test.js";
export function task(name: string, daysAgo: number, usd: number, over: Partial<ReviewTask> = {}): ReviewTask {
  const ended = NOW - daysAgo * DAY;
  return { task: name, project: 'fankeel', tier: 'bounded', route: ['plan', 'build', 'land'], version: '0.262.0', started: ended - 2 * H, ended, landed: true, usd, priced: true, ms: 2 * H, gateWaitMs: 20 * 6e4, backs: 0, sessions: ['s-' + name],
    stages: [{ stage: 'build', ms: H, usd: usd * 0.6, mainUsd: usd * 0.3, agentUsd: usd * 0.3, types: { implementer: usd * 0.3 } }, { stage: 'plan', ms: H, usd: usd * 0.4, mainUsd: usd * 0.4, agentUsd: 0, types: {} }], ...over };
}
export const REVIEW: ReviewData = { at: NOW,
  tasks: [task('甲', 1, 10), task('乙', 2, 20), task('丙', 3, 30), task('丁', 4, 40), task('戊', 5, 50), task('己', 6, 0, { priced: false }), task(LONG, 8, 400),
    task('庚', 31, 10), task('辛', 32, 10), task('壬', 33, 10), task('在跑', 0, 5, { ended: null, landed: false }), task('評測停在 build', 2, 3, { route: ['build', 'verify'], landed: false })],
  versions: [{ version: '0.262.0', date: NOW - 10 * DAY }], metrics: [], missing: ['verify 失敗', '審查退回重做', '改了幾行'],
};
const cells = (c: Record<string, number>) => Object.fromEntries(['drift', 'landed', 'index', 'diagram', 'flows', 'broken', 'unfiled'].map((k) => [k, c[k] ? { n: c[k] } : null]));
export const HEALTH: Health = { at: new Date(NOW - 3 * H).toISOString(), projects: [
  { pkey: 'p1', name: 'Telung', files: 7868, cells: cells({ drift: 34, broken: 55170 }) },
  { pkey: 'p2', name: 'fankeel', files: 3763, cells: cells({ drift: 44, landed: 18, index: 1135, broken: 181 }) },
  { pkey: 'p3', name: 'claude-kit', files: 10, cells: cells({}) }] };
export const QUOTA: Quota[] = [
  { key: 'a1', name: '帳號 1', w5: { pct: null, resetAt: null, lastReadAt: NOW - 26 * DAY }, w7: { pct: 0, resetAt: NOW + 6 * DAY, runOutAt: null } },
  { key: 'a2', name: '帳號 2', w5: { pct: null, resetAt: null, lastReadAt: NOW - 27 * DAY }, w7: { pct: 9, resetAt: NOW + 5 * DAY, runOutAt: NOW + 2 * DAY } },
];
