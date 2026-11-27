// covers: v3-review#review-overview
// covers: v3-review#rv-subnav
// covers: v3-review#rv-big
// covers: v3-review#rv-metrics
// covers: v3-review#rv-insights
// covers: v3-review#rv-chart
// station-ui/src/v3/review/Overview.test.tsx — 回顧總覽：四個大數字、重點注意在前、按一格換圖、期間與子分頁連結；只讀三個小端點。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { getJson } from '../api';
import { goV3 } from '../route';
import { HEALTH, NOW, QUOTA, REVIEW, task } from './fixtures';
const DAY = 864e5;
// Vite 會改寫字面的 new URL('…', import.meta.url)；經過變數才保留 file:。
const here = import.meta.url;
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
  it("counts the period back from review.json's at (the server clock now.json uses), not the browser's Date", async () => {
    // render.js freezes the page's Date at 2026-01-01; the home's 今日落地 still counts by the server, so this page must too.
    vi.setSystemTime(Date.UTC(2026, 0, 1, 12));
    page();
    expect(await screen.findByText('近 30 天落地 7 個，比前 30 天多 4 個')).toBeTruthy();
    expect(screen.queryByText(/沒有落地的任務/)).toBeNull();
  });
  it('a task that ended without reaching land is not counted as landed', async () => {
    vi.mocked(getJson).mockImplementation(((p: string) => Promise.resolve(p === '/station/review.json' ? { ...REVIEW, tasks: [task('評測停在 build', 1, 3, { landed: false }), task('甲', 1, 10)] } : BODY[p])) as never);
    page();
    expect(await screen.findByText(/^近 30 天落地 1 個，/)).toBeTruthy();
  });
  it('the version chip lists the bands newest first, filters every figure to the picked ones, and clears with 全部版本', async () => {
    const data = { ...REVIEW, versions: [{ version: '0.250.0', date: NOW - 40 * DAY }, { version: '0.255.0', date: NOW - 20 * DAY }, ...REVIEW.versions], tasks: [...REVIEW.tasks, task('舊線', 2, 5, { version: '0.251.3' })] };
    vi.mocked(getJson).mockImplementation(((p: string) => Promise.resolve(p === '/station/review.json' ? data : BODY[p])) as never);
    const { unmount } = page('v=0.25x');
    expect(await screen.findByText(/^近 30 天落地 1 個，/)).toBeTruthy();
    const chip = screen.getByRole('button', { name: /0\.25x/ });
    expect(chip.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(chip);
    const box = within(screen.getByRole('listbox', { name: '版本線' }));
    expect(box.getAllByRole('option').map((o) => [o.textContent, o.getAttribute('aria-selected')])).toEqual([['全部版本', 'false'], ['0.26x', 'false'], ['0.25x', 'true']]);
    fireEvent.click(box.getByRole('option', { name: '0.26x' }));
    expect(String(vi.mocked(goV3).mock.calls[0][2])).toBe('v=0.25x%2C0.26x');
    fireEvent.click(box.getByRole('option', { name: '全部版本' }));
    expect(String(vi.mocked(goV3).mock.calls[1][2])).toBe('');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    unmount();
    page();
    expect(await screen.findByText(/^近 30 天落地 8 個，/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /全部版本/ })).toBeTruthy();
  });
  it('the coverage chip counts the landed tasks of the period whose agent spend splits by type', async () => {
    const bare = task('沒有類型', 3, 9, { stages: [{ stage: 'build', ms: 36e5, usd: 9, mainUsd: 4, agentUsd: 5, types: {} }] });
    vi.mocked(getJson).mockImplementation(((p: string) => Promise.resolve(p === '/station/review.json' ? { ...REVIEW, tasks: [...REVIEW.tasks, bare] } : BODY[p])) as never);
    const { container } = page();
    await screen.findByText(/^近 30 天落地 8 個，/);
    const cov = container.querySelector('[data-block="rv-subnav"] .rv-cov')!;
    expect(cov.textContent).toContain('明細涵蓋 7/8 任務');
    expect(cov.getAttribute('title')).toMatch(/transcript 還在時/);
  });
  it('the 重點 heading does not grow: only the chart heading takes the spare width, so no blank band sits above the 重點 rows', async () => {
    // jsdom has no layout; the cascade of review.css is what put flex: 1 on the column-flex 重點 heading (about 230px at 1440x900).
    const css = document.createElement('style');
    css.textContent = readFileSync(fileURLToPath(new URL('./review.css', here)), 'utf8');
    document.head.appendChild(css);
    try {
      const { container } = page();
      await screen.findByText('最嚴重是 Telung：55,170 條壞連結');
      const grow = (sel: string) => getComputedStyle(container.querySelector(sel)!).flexGrow;
      expect([grow('[data-block="rv-insights"] > .ro-h2'), grow('[data-block="rv-insights"] > ul'), grow('.ro-chart-h > .ro-h2')]).toEqual(['0', '1', '1']);
    } finally { css.remove(); }
  });
  it('every truncated element carries its own title', async () => {
    const { container } = page('pick=quota');
    await screen.findByText('最嚴重是 Telung：55,170 條壞連結');
    const cut = '.ro-in-t, .ro-in-n, .ro-bm-s, .ro-sm-d, .ro-gap, .ro-hb .vl small';
    expect(container.querySelector('.ro-hb .vl small')).toBeTruthy();
    for (const el of container.querySelectorAll(cut)) expect(el.getAttribute('title'), el.className).toBeTruthy();
  });
});
