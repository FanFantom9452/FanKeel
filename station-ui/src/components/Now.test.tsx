// station-ui/src/components/Now.test.tsx — 「現在」（design §0、F1，mockup.html now-*）：KPI 四磚、卡在你身上、額度、任務進度。
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { postForm } from '@/lib/fetch';
import { hrefOf, parseRoute } from '@/lib/route';
import { heldKey, holdGate, releaseGate } from './GateDrawer';
import Now, { blockedOf, inUseOf, quotaOf } from './Now';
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
