// covers: v3-review#review-overview
// covers: v3-review#rv-subnav
// covers: v3-review#rv-big
// covers: v3-review#rv-metrics
// covers: v3-review#rv-insights
// covers: v3-review#rv-chart
// station-ui/src/v3/review/Overview.test.tsx — 回顧總覽：四個大數字、重點注意在前、按一格換圖、期間與子分頁連結；只讀三個小端點。
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { getJson } from '../api';
import { goV3 } from '../route';
import { HEALTH, NOW, QUOTA, REVIEW, task } from './fixtures';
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
  it('a read error for review.json shows one alert with a retry, and the sub-tab row stays', async () => {
    vi.mocked(getJson).mockImplementation(((p: string) => (p === '/station/review.json' ? Promise.reject(new Error('serve 回了 500')) : Promise.resolve(BODY[p]))) as never);
    page();
    expect((await screen.findByRole('alert')).textContent).toContain('serve 回了 500');
    expect(screen.getByRole('link', { name: '總覽' }).getAttribute('aria-current')).toBe('page');
    fireEvent.click(screen.getByRole('button', { name: /重新讀取/ }));
    expect(vi.mocked(getJson).mock.calls.filter((c) => c[0] === '/station/review.json')).toHaveLength(2);
  });
  it("the sub-tab row links 花費 here and 週報, 文件健康 and 探索 to today's pages", async () => {
    page();
    const nav = within(await screen.findByRole('navigation', { name: '回顧的子分頁' }));
    const hrefs = Object.fromEntries(['總覽', '花費', '週報', '文件健康', '探索'].map((n) => [n, nav.getByRole('link', { name: n }).getAttribute('href')]));
    expect(hrefs).toEqual({ 總覽: '#/review', 花費: '#/review/spend', 週報: '/#/review/weekly', 文件健康: '/#/review/health', 探索: '/#/review/explore' });
  });
  it('pressing a big tile sets pick in the hash, and aria-pressed follows the picked tile', async () => {
    const { container } = page('pick=quota');
    await screen.findByText('最嚴重是 Telung：55,170 條壞連結');
    const big = () => [...container.querySelectorAll('[data-block="rv-big"] .ro-bm')];
    expect(big().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false', 'false']);
    expect([...container.querySelectorAll('[data-block="rv-metrics"] .ro-sm[aria-pressed]')].map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false', 'false']);
    fireEvent.click(big()[3]);
    expect(String(vi.mocked(goV3).mock.calls[0][2])).toBe('pick=total');
    fireEvent.click(big()[2]);
    expect(String(vi.mocked(goV3).mock.calls[1][2])).toBe('pick=health');
  });
  it('shows four skeleton tiles while review.json loads', () => {
    vi.mocked(getJson).mockImplementation((() => new Promise(() => {})) as never);
    const { container } = page();
    const big = container.querySelector('[data-block="rv-big"]')!;
    expect(big.getAttribute('data-state')).toBe('loading');
    expect(big.querySelectorAll('.ro-bm')).toHaveLength(4);
    expect(container.querySelector('[data-block="rv-insights"]')?.getAttribute('data-state')).toBe('loading');
    expect(container.querySelector('[data-block="rv-chart"]')?.getAttribute('data-state')).toBe('loading');
    expect(screen.getByText('讀取回顧紀錄')).toBeTruthy();
  });
  it('a period with no landed task says so under the figures and offers a longer period', async () => {
    vi.mocked(getJson).mockImplementation(((p: string) => Promise.resolve(p === '/station/review.json' ? { ...REVIEW, tasks: [] } : BODY[p])) as never);
    const { container } = page('p=7d');
    expect(await screen.findByText(/^近 7 天沒有落地的任務，所以落地和花費都是 0；額度和文件健康照常顯示/)).toBeTruthy();
    expect(container.querySelector('[data-block="rv-big"]')?.getAttribute('data-state')).toBe('empty');
    expect(container.querySelectorAll('[data-block="rv-big"] .ro-bm')).toHaveLength(4);
    fireEvent.click(screen.getByRole('button', { name: '看近 30 天' }));
    expect(String(vi.mocked(goV3).mock.calls[0][2])).toBe('p=30d');
  });
  it('the chart says there is no spend detail when no week has a priced task', async () => {
    vi.mocked(getJson).mockImplementation(((p: string) => Promise.resolve(p === '/station/review.json' ? { ...REVIEW, tasks: [task('己', 1, 0, { priced: false })] } : BODY[p])) as never);
    const { container } = page('pick=usd');
    expect(await screen.findByText(/沒有花費明細，畫不出每週花費/)).toBeTruthy();
    expect(container.querySelector('[data-block="rv-chart"]')?.getAttribute('data-state')).toBe('empty');
    expect(container.querySelectorAll('.ro-col')).toHaveLength(0);
  });
  it('重點 says nothing needs attention when nothing can be said, but never claims it while a read failed', async () => {
    const quiet = (p: string) => (p === '/station/review.json' ? { ...REVIEW, tasks: [] } : p === '/station/docs-health' ? { ...HEALTH, projects: [] } : { quota: [] });
    vi.mocked(getJson).mockImplementation(((p: string) => Promise.resolve(quiet(p))) as never);
    const { container, unmount } = page();
    expect(await screen.findByText(/^沒有要注意的事：.*把期間拉長到 90 天再看/)).toBeTruthy();
    expect(container.querySelector('[data-block="rv-insights"]')?.getAttribute('data-state')).toBe('empty');
    unmount();
    vi.mocked(getJson).mockImplementation(((p: string) => (p === '/station/docs-health' ? Promise.reject(new Error('serve 回了 500')) : Promise.resolve(quiet(p)))) as never);
    const again = page();
    await screen.findByRole('alert');
    expect(screen.queryByText(/^沒有要注意的事/)).toBeNull();
    expect(again.container.querySelector('[data-block="rv-insights"]')?.getAttribute('data-state')).toBe('error');
  });
  it('a failed docs-health read shows an error on the 文件健康 tile and in 重點, with a retry', async () => {
    vi.mocked(getJson).mockImplementation(((p: string) => (p === '/station/docs-health' ? Promise.reject(new Error('serve 回了 500')) : Promise.resolve(BODY[p]))) as never);
    const { container } = page();
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('讀不到文件健康：serve 回了 500');
    const tile = container.querySelectorAll('[data-block="rv-big"] .ro-bm')[2];
    expect(tile.textContent).toContain('讀不到文件健康');
    expect(tile.textContent).not.toContain('檢查中');
    expect(screen.getByText('帳號 2 已用 9%，約週日 12:00 用完')).toBeTruthy();
    fireEvent.click(within(alert).getByRole('button', { name: /重新讀取/ }));
    expect(vi.mocked(getJson).mock.calls.filter((c) => c[0] === '/station/docs-health')).toHaveLength(2);
  });
  it('a failed now.json read says the quota could not be read, not that there is no 7d reading', async () => {
    vi.mocked(getJson).mockImplementation(((p: string) => (p === '/station/v3/now.json' ? Promise.reject(new Error('serve 回了 502')) : Promise.resolve(BODY[p]))) as never);
    const { container } = page();
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('讀不到額度：serve 回了 502');
    const tile = container.querySelectorAll('[data-block="rv-big"] .ro-bm')[1];
    expect(tile.textContent).toContain('讀不到額度');
    expect(tile.textContent).not.toContain('還沒有 7d 讀數');
    fireEvent.click(within(alert).getByRole('button', { name: /重新讀取/ }));
    expect(vi.mocked(getJson).mock.calls.filter((c) => c[0] === '/station/v3/now.json')).toHaveLength(2);
  });
  it('every truncated element carries its own title', async () => {
    const { container } = page('pick=quota');
    await screen.findByText('最嚴重是 Telung：55,170 條壞連結');
    const cut = '.ro-in-t, .ro-in-n, .ro-bm-s, .ro-sm-d, .ro-gap, .ro-hb .vl small';
    expect(container.querySelector('.ro-hb .vl small')).toBeTruthy();
    for (const el of container.querySelectorAll(cut)) expect(el.getAttribute('title'), el.className).toBeTruthy();
  });
});
