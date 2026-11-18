// station-ui/src/components/Now.test.tsx — 「現在」（design §0、F1，mockup.html now-*）：KPI 四磚、卡在你身上、額度、任務進度。
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { postForm } from '@/lib/fetch';
import { hrefOf, parseRoute } from '@/lib/route';
import { heldKey, holdGate, releaseGate } from './GateDrawer';
import Now, { blockedOf, inUseOf, progressOf, quotaOf } from './Now';
import type { NowSession } from './Now';

vi.mock('@/lib/fetch', () => ({ postForm: vi.fn() }));
const post = vi.mocked(postForm);
const MIN = 60e3;
const NOW = new Date(2026, 10, 18, 14, 2).getTime();
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime();
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
const S = (o: Partial<NowSession>): NowSession => ({
  id: 'aaaaaaaa-0001', root: 'F:/r', project: 'fankeel', task: '任務', state: 'live', stage: 'build', route: ROUTE,
  started: NOW - 90 * MIN, updated: NOW - MIN, usd: 1.5, agentUsd: 0.5, ...o,
});
type L = { loading: boolean; hasData: boolean; error: null; readAt: number | null };
const LOAD: L = { loading: false, hasData: true, error: null, readAt: NOW };
function draw(sessions: NowSession[], extra: Record<string, unknown> = {}, load: L = LOAD) {
  const props = { data: { sessions, nonce: 'n1', ...extra }, load, now: NOW, route: parseRoute('#/now'), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return { ...render(<Now {...props} />), props };
}
const block = (c: HTMLElement, b: string) => c.querySelector(`[data-block="${b}"]`) as HTMLElement;
const GATES = [S({ id: 'g1', task: '週報改讀 token', gateAt: NOW - 48 * MIN }), S({ id: 'g2', task: '把 groupsOf 拆三組', gateAt: NOW - 72 * MIN })];
const QUOTA = { accounts: [
  { key: 'k1', windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: at(18, 14), v: 20 }, { from: at(18, 14), to: NOW, v: 38 }] }],
    forecast: { pct: 65, resets: at(21, 9), out: at(19, 22) }, out5: at(18, 17, 40) },
  { key: 'k2', windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: NOW, v: 8 }] }], forecast: { pct: 29, resets: at(21, 9), out: null }, out5: null },
] };
beforeEach(() => post.mockReset());

describe('Now — 卡在你身上 (F1)', () => {
  it('orders gates longest-waiting first, then files two running sessions claim, then one row for every stopped session', () => {
    const rows = blockedOf([...GATES, S({ id: 'c1', task: 'A', claims: ['lib/station.js'] }), S({ id: 'c2', task: 'B', claims: ['lib/station.js', 'x.js'] }),
      S({ id: 's1', state: 'stale', task: '舊', updated: NOW - 180 * MIN, started: NOW - 200 * MIN, claims: ['x.js'] })], NOW, new Set());
    expect(rows.map((r) => r.kind)).toEqual(['gate', 'gate', 'clash', 'stop']);
    expect(rows[0]).toMatchObject({ id: 'g2', waitedMs: 72 * MIN, meta: 'fankeel · build' });
    expect(rows[2]).toMatchObject({ file: 'lib/station.js', holders: [{ id: 'c1', task: 'A' }, { id: 'c2', task: 'B' }] });
    expect(rows[3]).toMatchObject({ oldest: '舊', idleMs: 180 * MIN });
  });
  it('done when: 回答 opens the gate page, the longest-waiting one solid; a held gate leaves the card', () => {
    const { container, props } = draw(GATES);
    const answer = [...block(container, 'now-card-blocked').querySelectorAll('[data-action="answer"]')];
    expect(answer).toHaveLength(2);
    expect(answer[0].className).toContain('bg-primary');
    expect(answer[1].className).not.toContain('bg-primary');
    fireEvent.click(answer[0]);
    expect(props.go).toHaveBeenCalledWith(hrefOf('gate', 'g2'));
    act(() => holdGate(heldKey(GATES[1])));
    expect(block(container, 'now-card-blocked').querySelectorAll('[data-action="answer"]')).toHaveLength(1);
    act(() => releaseGate(heldKey(GATES[1])));
    expect(block(container, 'now-card-blocked').querySelectorAll('[data-action="answer"]')).toHaveLength(2);
  });
  it('lists at most five rows and counts every one', () => {
    const many = Array.from({ length: 7 }, (_, i) => S({ id: 'w' + i, task: 't' + i, gateAt: NOW - (i + 1) * MIN }));
    const card = block(draw(many).container, 'now-card-blocked');
    expect(card.querySelectorAll('li[data-kind]')).toHaveLength(5);
    expect(card.textContent).toContain('7');
  });
  it('清掉這 N 個 posts /clear for each stopped session, says how many went and reloads', async () => {
    post.mockResolvedValue({ ok: true, data: '{"ok":true}' });
    const { container, props } = draw([S({ id: 's1', state: 'stale' }), S({ id: 's2', state: 'stale', root: 'F:/q' })]);
    const btn = block(container, 'now-card-blocked').querySelector('[data-action="clear-stale"]')!;
    expect(btn.textContent).toBe('清掉這 2 個');
    await act(async () => { fireEvent.click(btn); });
    expect(post.mock.calls).toEqual([['/clear', { root: 'F:/r', id: 's1', nonce: 'n1' }], ['/clear', { root: 'F:/q', id: 's2', nonce: 'n1' }]]);
    await waitFor(() => expect(container.querySelector('[data-clear-said]')!.textContent).toBe('清掉 2 個停了的 session；全部清單裡仍查得到。'));
    expect(props.reload).toHaveBeenCalled();
  });
  it('a refused clear says why the first one failed, and a lost connection says station serve is unreachable', async () => {
    post.mockResolvedValueOnce({ ok: true, data: '{"ok":true}' }).mockResolvedValueOnce({ ok: false, status: 409, why: 'session 還在跑' });
    const a = draw([S({ id: 's1', state: 'stale' }), S({ id: 's2', state: 'stale' })]);
    await act(async () => { fireEvent.click(block(a.container, 'now-card-blocked').querySelector('[data-action="clear-stale"]')!); });
    await waitFor(() => expect(a.container.querySelector('[data-clear-said]')!.textContent).toBe('清掉 1 個，1 個沒清掉：session 還在跑'));
    a.unmount();
    post.mockResolvedValueOnce({ ok: false, status: 0, why: 'network' });
    const b = draw([S({ id: 's3', state: 'stale' })]);
    await act(async () => { fireEvent.click(block(b.container, 'now-card-blocked').querySelector('[data-action="clear-stale"]')!); });
    await waitFor(() => expect(b.container.querySelector('[data-clear-said]')!.textContent).toBe('清掉 0 個，1 個沒清掉：連不上 station serve；確認它還在跑再試一次'));
  });
  it('a name or path cut short to fit the card keeps its whole text on hover', () => {
    const long = '非常長的任務名稱 '.repeat(8);
    const path = 'F:/一個非常長的專案資料夾名稱/packages/very-long-package-name/src';
    const { container } = draw([S({ id: 'g1', task: long, project: path, gateAt: NOW - MIN, account: 'k1' })],
      { quota: QUOTA, profiles: { machine: { values: { 'station.accounts': 'k1=' + '很長的帳號名稱'.repeat(5) } } } });
    const row = block(container, 'now-card-blocked').querySelector('li[data-kind="gate"]')!;
    expect(row.querySelector(`[title="${long}"]`)).not.toBeNull();
    expect(row.querySelector(`[title="${path} · build"]`)!.textContent).toBe(`關卡 · ${path} · build`);
    expect(block(container, 'now-card-quota').querySelector('tbody th [title]')!.getAttribute('title')).toBe('很長的帳號名稱'.repeat(5));
    expect(block(container, 'now-card-progress').querySelector(`a[title="${long}"]`)).not.toBeNull();
  });
  it('with nothing on you the card says so', () => {
    expect(block(draw([S({})]).container, 'now-card-blocked').querySelector('[data-state="empty"]')!.textContent).toContain('沒有在等你的');
  });
});

describe('Now — KPI 四磚', () => {
  it('等你 counts gates, the longest wait and the stopped ones', () => {
    const k = block(draw([...GATES, S({ id: 's1', state: 'stale' })]).container, 'now-kpi').textContent;
    for (const t of ['2 個關卡', '最久 1 時 12 分', '另有 1 個停了']) expect(k).toContain(t);
  });
  it('5h and 7d read the account in use: what is left, when it runs out, when it resets', () => {
    const k = block(draw([S({ account: 'k1' })], { quota: QUOTA }).container, 'now-kpi').textContent;
    for (const t of ['剩 62%', '約 17:40 用完', '18:00 重設', '剩 35%', '約週四 22:00 用完', '週六 09:00 重設']) expect(k).toContain(t);
  });
  it('5h and 7d tiles take the desktop tone: 62% left is ok, 35% warn, 15% and 10% bad', () => {
    const tones = (c: HTMLElement) => ['5h 額度', '7d 額度'].map((l) => block(c, 'now-kpi').querySelector(`[aria-label="${l}"]`)!.getAttribute('data-tone'));
    const a = draw([S({ account: 'k1' })], { quota: QUOTA });
    expect(tones(a.container)).toEqual(['ok', 'warn']);
    a.unmount();
    const low = { accounts: [{ ...QUOTA.accounts[0], windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: NOW, v: 85 }] }], forecast: { pct: 90, resets: at(21, 9), out: at(19, 22) } }] };
    expect(tones(draw([S({ account: 'k1' })], { quota: low }).container)).toEqual(['bad', 'bad']);
  });
  it("今日落地 is today's count, its cost per landing and yesterday's", () => {
    const series = { days: ['2026-11-17', '2026-11-18'], landed: [5, 3], usd: [40, 28.2], sessions: [9, 6] };
    expect(block(draw([], { series }).container, 'now-kpi').textContent).toMatch(/3 件.*每件 \$9\.40.*昨天 5 件/);
  });
  it('before the first read every tile is a dash, never 0', () => {
    const k = block(draw([], {}, { loading: true, hasData: false, error: null, readAt: null }).container, 'now-kpi').textContent!;
    expect(k).not.toContain('0 個關卡');
    expect(k.match(/—/g)!.length).toBeGreaterThanOrEqual(4);
  });
  it('quotaOf: a closed 5h window is no reading; inUseOf falls back to the first account that has one', () => {
    const qs = quotaOf({ sessions: [], quota: { accounts: [{ key: 'old', windows: [{ end: NOW - MIN, steps: [{ from: 0, to: 1, v: 50 }] }] }, ...QUOTA.accounts] } }, NOW);
    expect(qs.map((q) => q.left5)).toEqual([null, 62, 92]);
    expect(qs.map((q) => q.name)).toEqual(['帳號 1', '帳號 2', '帳號 3']);
    expect(inUseOf([], qs)!.key).toBe('k1');
  });
});

describe('Now — 額度 5h 與任務進度', () => {
  it('the quota card lists every account, marks the one in use and draws its projection to 100%', () => {
    const card = block(draw([S({ account: 'k1' })], { quota: QUOTA }).container, 'now-card-quota');
    expect([...card.querySelectorAll('tbody tr')].map((r) => r.textContent)).toEqual(['帳號 1使用中62%35%約 17:40 用完', '帳號 292%71%重設前用不完']);
    expect(card.querySelector('svg[role="img"]')!.getAttribute('aria-label')).toBe('帳號 1 這個 5 小時窗已用 38%，照最近 1 小時的速度約 17:40 用到 100%，18:00 重設');
    expect(card.querySelector('[data-proj]')).not.toBeNull();
  });
  it('progressOf: medians come from finished stages; a task over its median goes first', () => {
    const done = { stage: 'build', from: NOW - 1000 * MIN, to: NOW - 990 * MIN, waited: 0 };
    const rows = progressOf([
      S({ id: 'r1', stages: [{ stage: 'build', from: NOW - 3 * MIN }] }),
      S({ id: 'r2', stages: [done, { stage: 'build', from: NOW - 44 * MIN }] }),
      S({ id: 'q1', stage: 'plan', updated: NOW - 30 * MIN, started: NOW - 40 * MIN }),
      S({ id: 'w1', gateAt: NOW - MIN }),
      S({ id: 'd1', state: 'down' }),
    ], NOW);
    expect(rows.map((r) => [r.s.id, r.need, r.over])).toEqual([['r2', 'run', true], ['r1', 'run', false], ['q1', 'quiet', false], ['w1', 'wait', false]]);
    expect(rows[0]).toMatchObject({ spentMs: 44 * MIN, median: 10 * MIN });
  });
  it('the progress card lists every task with no cap: route, time against median, cost; a down session is not a task', () => {
    const list = Array.from({ length: 15 }, (_, i) => S({ id: 'p' + i, task: 't' + i }));
    const card = block(draw([...list, S({ id: 'gone', state: 'down' })]).container, 'now-card-progress');
    expect(card.querySelectorAll('tbody tr')).toHaveLength(15);
    const first = card.querySelector('tbody tr')!;
    expect(first.querySelector('[data-route]')!.getAttribute('aria-label')).toBe('第 4 站，共 6 站：survey（完成）、design（完成）、plan（完成）、build（目前）、verify、land');
    expect(first.textContent).toContain('$2.00');
    expect(first.querySelector('a')!.getAttribute('href')).toBe(hrefOf('session', 'p0'));
  });
  it('an over-median row carries the warning, spoken as well as drawn', () => {
    const done = { stage: 'build', from: NOW - 1000 * MIN, to: NOW - 990 * MIN };
    const row = block(draw([S({ stages: [done, { stage: 'build', from: NOW - 44 * MIN }] })]).container, 'now-card-progress').querySelector('tr[data-over]')!;
    expect(row.textContent).toContain('超過這站的中位，44 分 / 10 分');
  });
});
