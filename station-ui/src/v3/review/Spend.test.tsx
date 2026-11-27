// covers: v3-review#review-spend
// covers: v3-review#spend-controls
// covers: v3-review#spend-table
// covers: v3-review#spend-detail
// station-ui/src/v3/review/Spend.test.tsx — 回顧・花費：hash query 組成唯一一條 /station/v3/spend、表格加其他、model 的單價收一格、選中一列的細節、Esc 回到全部、兩頁登記。
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { usePoll } from '../api';
import { registerPage } from '../pages';
import { goV3 } from '../route';
import type { SpendPayload } from '../types';
import { LONG } from './fixtures';
import { levelOf, pairOf, pathOf, ReviewSpend, specOf, topOf } from './Spend';

vi.mock('../api', () => ({ usePoll: vi.fn(), getJson: vi.fn(() => Promise.resolve({ quota: [{ key: 'a2', name: '帳號 2' }] })) }));
vi.mock('../route', () => ({ goV3: vi.fn() }));
vi.mock('../pages', () => ({ registerPage: vi.fn() }));
const DAYS = Array.from({ length: 30 }, (_, i) => new Date(2026, 9, 29 + i, 12).toISOString().slice(0, 10));
const SID = '0f3c9a1e-2b4d-4c6e-8f00-123456789abc';
const row = (key: string, label: string, usd: number, prices: SpendPayload['rows'][number]['prices'] = null) => ({ key, label, usd, pct: usd / 9673.29, main: usd * 0.4, agent: usd * 0.6, spark: DAYS.map((_, i) => (i === 20 ? 400 : 50)), prices });
const P: SpendPayload = { days: 30, by: 'task', account: null, total: 9673.29, avgPerDay: 322.44, rows: [row('t1', 'TODO 全表盤點', 3323.45), row('t2', LONG, 458.43)], other: { n: 310, usd: 5891.41 }, selected: null,
  detail: { label: '全部', daily: DAYS.map((day) => ({ day, usd: 300 })), kinds: { cacheRead: 5000, cacheWrite1h: 2500, cacheWrite5m: 1200, output: 900, input: 73.29 }, models: { 'claude-opus-4-5': 9000, 'claude-haiku-4-5': 673.29 },
    agents: { '主 session': 4000, implementer: 3000, reviewer: 1500, Explore: 700, planner: 300, verifier: 173.29 }, heat: { stages: ['build', 'plan', 'design'], days: DAYS, cells: [DAYS.map((_, i) => (i === 3 ? 80 : 10)), DAYS.map(() => 2), DAYS.map(() => 0)] } } };
const poll = (p: SpendPayload | null, error: string | null = null) => vi.mocked(usePoll).mockReturnValue({ data: p, error, loading: false });
const page = (q: string) => render(<ReviewSpend id={null} query={new URLSearchParams(q)} />);
afterEach(() => vi.clearAllMocks());

describe('ReviewSpend', () => {
  it('builds one /station/v3/spend path from the hash query; pairs, top-N plus 其他, five heat levels', () => {
    expect(pathOf(specOf(new URLSearchParams('days=90&by=model&account=a2&row=m1')))).toBe('/station/v3/spend?days=90&by=model&account=a2&row=m1');
    expect(specOf(new URLSearchParams('days=5&by=x'))).toEqual({ days: 30, by: 'task', account: null, row: null });
    expect([pairOf('kind'), pairOf('model'), pairOf('stage')]).toEqual([['models', 'agents'], ['kinds', 'agents'], ['kinds', 'models']]);
    expect(topOf({ a: 5, b: 4, c: 3, d: 2, e: 1, f: 1 }, 4).map((x) => x.key)).toEqual(['a', 'b', 'c', 'd', '其他 2 個']);
    expect([0, 0.4, 1, 2, 5, 10].map((v) => levelOf(v, 10))).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it('lists the rows plus 其他, picks a row through the hash, and offers the accounts', async () => {
    poll(P);
    const { container } = page('by=task');
    expect(vi.mocked(usePoll).mock.calls[0][0]).toBe('/station/v3/spend?days=30&by=task');
    expect(screen.getByText('$9,673.29')).toBeTruthy();
    expect(container.querySelector('[data-block="review-spend"] [data-block="spend-table"] .f4-rest')?.textContent).toMatch(/^其他 310 個/);
    expect(screen.getByText('沒選任何一列，所以是全部')).toBeTruthy();
    expect(screen.getByTitle(LONG).className).toBe('f4-name');
    fireEvent.click(screen.getByTitle('TODO 全表盤點').closest('button')!);
    expect(String(vi.mocked(goV3).mock.calls[0][2])).toBe('by=task&row=t1');
    expect(await screen.findByRole('option', { name: '帳號 2' })).toBeTruthy();
  });
  it('by model folds the five prices into one 單價 cell that opens in place', () => {
    poll({ ...P, by: 'model', rows: [row('claude-opus-4-5', 'claude-opus-4-5', 9000, { input: 5, output: 25, cacheRead: 0.5, cacheWrite5m: 6.25, cacheWrite1h: 10 }), row('kimi-k2', 'kimi-k2', 673.29)] });
    page('by=model');
    const b = screen.getByRole('button', { name: /^單價：input \$5\.00/ });
    expect(b.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(b);
    expect(document.getElementById('f4-p-claude-opus-4-5')?.textContent).toContain('cache write 1h$10.00');
    expect((screen.getByRole('button', { name: '不在價目表' }) as HTMLButtonElement).disabled).toBe(true);
  });
  it('a selected session outside the top 8 heads the detail from detail.label, links its task page, and Escape clears it', () => {
    poll({ ...P, by: 'session', selected: SID, detail: { ...P.detail, label: LONG } });
    page('by=session&row=' + SID);
    expect(screen.getByText('選中的 session · 0f3c9a1e')).toBeTruthy();
    expect(screen.getByRole('heading', { name: LONG })).toBeTruthy();
    expect(screen.getByText('主 session $4,000.00 · agent 與 workflow $5,673.29')).toBeTruthy();
    expect(screen.getByRole('link', { name: /開這個任務的任務頁/ }).getAttribute('href')).toBe('#/task/' + SID);
    expect(screen.getByText(/哪天哪個 stage 花最多/)).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(String(vi.mocked(goV3).mock.calls.at(-1)![2])).toBe('by=session');
  });
  it('says why when the spend endpoint fails, and registers both review pages', async () => {
    poll(null, 'no such session');
    page('');
    expect(screen.getByRole('alert').textContent).toContain('no such session');
    await import('./index');
    expect(vi.mocked(registerPage).mock.calls.map((c) => c[0])).toEqual(['review', 'spend']);
  });
});
