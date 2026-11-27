// covers: v3-review#review-overview
// covers: v3-review#rv-subnav
// covers: v3-review#rv-big
// covers: v3-review#rv-metrics
// covers: v3-review#rv-insights
// covers: v3-review#rv-chart
// station-ui/src/v3/review/Overview.test.tsx — 回顧總覽：四個大數字、重點注意在前、按一格換圖、期間與子分頁連結；只讀三個小端點。
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { getJson } from '../api';
import { goV3 } from '../route';
import { HEALTH, NOW, QUOTA, REVIEW } from './fixtures';
import { ReviewOverview } from './Overview';
vi.mock('../api', () => ({ getJson: vi.fn() }));
vi.mock('../route', () => ({ goV3: vi.fn() }));
const BODY: Record<string, unknown> = { '/station/review.json': REVIEW, '/station/docs-health': HEALTH, '/station/v3/now.json': { quota: QUOTA } };
const page = (q = '') => render(<ReviewOverview id={null} query={new URLSearchParams(q)} />);

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: NOW }); vi.mocked(getJson).mockImplementation(((p: string) => Promise.resolve(BODY[p])) as never); });
afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });
describe('ReviewOverview', () => {
  it('draws the four figures from review.json, docs-health and now.json only, and puts 注意 first in 重點', async () => {
    const { container } = page();
    expect(await screen.findByText('最嚴重是 Telung：55,170 條壞連結')).toBeTruthy();
    expect(screen.getByText('近 30 天落地 7 個，比前 30 天多 4 個')).toBeTruthy();
    expect(screen.getByText('帳號 2 已用 9%，約週日 12:00 用完')).toBeTruthy();
    expect(vi.mocked(getJson).mock.calls.map((c) => c[0]).sort()).toEqual(['/station/docs-health', '/station/review.json', '/station/v3/now.json']);
    expect(container.querySelectorAll('[data-block="review-overview"] [data-block="rv-big"] .ro-go')).toHaveLength(4);
    expect(screen.getByText('verify 失敗 等 3 項')).toBeTruthy();
    const tones = [...container.querySelectorAll('[data-block="rv-insights"] li')].map((li) => li.getAttribute('data-tone'));
    expect(tones.slice(0, 4)).toEqual(['bad', 'bad', 'bad', 'flat']);
    expect(screen.getByRole('link', { name: /^看文件健康：「2 個專案/ }).getAttribute('href')).toBe('/#/review/health');
  });
  it('a tile press swaps the chart through the hash, and the period buttons set p', async () => {
    const { container } = page('pick=landed');
    expect(await screen.findByRole('heading', { name: /每週落地幾個任務/ })).toBeTruthy();
    expect(container.querySelectorAll('.ro-col')).toHaveLength(5);
    expect(container.querySelector('.ro-ver')?.textContent).toBe('0.262.0 發版 11/17');
    fireEvent.click(screen.getByRole('button', { name: /^時長/ }));
    expect(String(vi.mocked(goV3).mock.calls[0][2])).toBe('pick=ms');
    fireEvent.click(screen.getByRole('button', { name: '7d' }));
    expect(String(vi.mocked(goV3).mock.calls[1][2])).toBe('pick=landed&p=7d');
  });
  it("links 週報, 文件健康 and 探索 to today's pages, and shows a read error with a retry", async () => {
    vi.mocked(getJson).mockImplementation(((p: string) => (p === '/station/review.json' ? Promise.reject(new Error('serve 回了 500')) : Promise.resolve(BODY[p]))) as never);
    page();
    expect((await screen.findByRole('alert')).textContent).toContain('serve 回了 500');
    expect(screen.getByRole('link', { name: '週報' }).getAttribute('href')).toBe('/#/review/weekly');
    expect(screen.getByRole('link', { name: '總覽' }).getAttribute('aria-current')).toBe('page');
    fireEvent.click(screen.getByRole('button', { name: /重新讀取/ }));
    expect(vi.mocked(getJson).mock.calls.filter((c) => c[0] === '/station/review.json')).toHaveLength(2);
  });
  it('every truncated element carries its own title', async () => {
    const { container } = page('pick=quota');
    await screen.findByText('最嚴重是 Telung：55,170 條壞連結');
    const cut = '.ro-in-t, .ro-in-n, .ro-bm-s, .ro-sm-d, .ro-gap, .ro-hb .vl small';
    expect(container.querySelector('.ro-hb .vl small')).toBeTruthy();
    for (const el of container.querySelectorAll(cut)) expect(el.getAttribute('title'), el.className).toBeTruthy();
  });
});
