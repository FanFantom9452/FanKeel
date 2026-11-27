// covers: v3-list#screen-list
// covers: v3-list#list-filter
// covers: v3-list#task-list
// covers: v3-list#list-pager
// station-ui/src/v3/home/TaskList.test.tsx — v3 任務清單（spec §4、mockup.html?frame=list）：搜尋、四個狀態分頁、一頁 50 列、捲到底抓下一頁；載入、讀不到、沒結果、極長字串各一個狀態。
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Row, SessionsPage } from '../types';
vi.mock('../api', () => ({ getJson: vi.fn(), usePoll: vi.fn(), postForm: vi.fn(), postAnswer: vi.fn() }));
import { getJson } from '../api';
import TaskList, { listPath } from './TaskList';

const F = { stuck: false, clash: false, gate: false, ask: false };
const R = (i: number, o: Partial<Row> = {}): Row => ({ id: 'id' + i, sid8: 'id' + i, root: 'F:/r', project: 'ils-bench', task: '盤點已 LINK 資料 ' + i, state: 'down', stage: 'land', route: [],
  usd: 6.2, waitedMs: null, endedAt: new Date(2026, 10, 18, 13, 9).getTime(), updatedAt: 0, flags: F, lastAnswer: null, ...o });
const P = (rows: Row[], next: string | null = null): SessionsPage => ({ rows, next, total: 959, counts: { all: 987, live: 1, stale: 27, down: 959 } });
const get = vi.mocked(getJson);
const open = (state = 'down') => render(<TaskList id={null} query={new URLSearchParams({ state })} />);
const asked = () => get.mock.calls.map((c) => new URL('http://x' + String(c[0])).searchParams);
// 照真瀏覽器的樣子：observe() 一呼叫就回報目標此刻的交會狀態；有 root 時，只有 root 裡面、且 root 捲到了底的目標才算進畫面，沒 root 就看整個視窗（永遠在）
type Cb = (es: { isIntersecting: boolean }[]) => void;
let live: { cb: Cb; root: Element | null; target: Element | null }[] = [];
let scrolledToEnd = false;
const inView = (t: { root: Element | null; target: Element | null }) => !t.root || (t.root.contains(t.target) && scrolledToEnd);
const scrollToEnd = async () => { scrolledToEnd = true; await act(async () => { for (const t of live) t.cb([{ isIntersecting: inView(t) }]); }); };
const fakeObserver = () => vi.stubGlobal('IntersectionObserver', class {
  t: (typeof live)[number];
  constructor(cb: Cb, o?: { root?: Element | null }) { this.t = { cb, root: o?.root ?? null, target: null }; }
  observe(el: Element) { this.t.target = el; live.push(this.t); queueMicrotask(() => { if (live.includes(this.t)) this.t.cb([{ isIntersecting: inView(this.t) }]); }); }
  disconnect() { live = live.filter((x) => x !== this.t); }
});
beforeEach(() => { get.mockReset(); live = []; scrolledToEnd = false; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('v3 task list', () => {
  it('listPath asks for 50 rows of one state, with the search and the cursor', () => {
    const p = new URL('http://x' + listPath('down', 'scenes 表', 'c2'));
    expect(p.pathname).toBe('/station/v3/sessions');
    expect(Object.fromEntries(p.searchParams)).toEqual({ limit: '50', state: 'down', q: 'scenes 表', cursor: 'c2' });
  });
  it('shows the rows, the tab counts with the current one marked, a dash for no cost', async () => {
    get.mockResolvedValue(P([R(1), R(2, { usd: null, stage: 'build', task: '' })]));
    const { container } = open();
    expect(await screen.findByText('盤點已 LINK 資料 1')).toBeTruthy();
    expect((container.firstElementChild as HTMLElement).dataset.block).toBe('screen-list');
    expect(screen.getByText(/沒有任務名/).textContent).toContain('id2 · build');
    expect(screen.getByRole('link', { name: '已結束 959' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: '全部 987' }).getAttribute('href')).toBe('#/list');
    expect(document.querySelectorAll('[data-block="task-list"] tbody tr')).toHaveLength(2);
    expect(document.querySelector('tbody [aria-label="沒有花費紀錄"]')).toBeTruthy();
    expect(screen.getByText(/已結束 1–2，共 959 個/)).toBeTruthy();
  });
  it('while the first page loads the list says it is busy and no row shows', () => {
    get.mockReturnValue(new Promise(() => {}));
    open();
    expect(document.querySelector('[data-block="task-list"]')?.getAttribute('aria-busy')).toBe('true');
    expect(document.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(screen.getByRole('link', { name: /全部/ })).toBeTruthy();
  });
  it('each state tab links to its own state and the query picks the marked one', async () => {
    get.mockResolvedValue(P([R(1)]));
    for (const [k, w, href] of [['all', '全部 987', '#/list'], ['live', '在跑 1', '#/list?state=live'], ['stale', '停了沒收 27', '#/list?state=stale'], ['down', '已結束 959', '#/list?state=down']] as const) {
      cleanup();
      render(<TaskList id={null} query={new URLSearchParams(k === 'all' ? '' : { state: k })} />);
      await screen.findByText('盤點已 LINK 資料 1');
      expect(screen.getByRole('link', { name: w }).getAttribute('href')).toBe(href);
      expect(screen.getByRole('link', { name: w }).getAttribute('aria-current')).toBe('page');
      expect(document.querySelectorAll('nav [aria-current="page"]')).toHaveLength(1);
      expect(asked().at(-1)!.get('state')).toBe(k);
    }
  });
  it('a row opens its task through a link to #/task/<id>', async () => {
    get.mockResolvedValue(P([R(7)]));
    open();
    expect((await screen.findByRole('link', { name: /盤點已 LINK 資料 7/ })).getAttribute('href')).toBe('#/task/id7');
  });
  it('下一頁 asks for the next cursor and appends', async () => {
    get.mockResolvedValueOnce(P([R(1)], 'c2')).mockResolvedValueOnce(P([R(51)]));
    open();
    fireEvent.click(await screen.findByRole('button', { name: '下一頁 ›' }));
    expect(await screen.findByText('盤點已 LINK 資料 51')).toBeTruthy();
    expect(asked()[1].get('cursor')).toBe('c2');
    expect(document.querySelectorAll('tbody tr')).toHaveLength(2);
  });
  it('a first page whose end is out of view does not load the next page, and scrolling it into view does', async () => {
    fakeObserver();
    get.mockResolvedValueOnce(P([R(1)], 'c2')).mockResolvedValueOnce(P([R(51)]));
    open();
    await screen.findByText('盤點已 LINK 資料 1');
    await waitFor(() => expect(live).toHaveLength(1));
    expect(live[0].root).toBe(document.querySelector('[data-block="task-list"]'));
    expect(live[0].root!.contains(live[0].target)).toBe(true);
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(get).toHaveBeenCalledTimes(1);
    await scrollToEnd();
    expect(await screen.findByText('盤點已 LINK 資料 51')).toBeTruthy();
    expect(asked()[1].get('cursor')).toBe('c2');
  });
  it('a failed next page is not retried on its own, only by the 下一頁 button', async () => {
    fakeObserver();
    get.mockResolvedValueOnce(P([R(1)], 'c2')).mockRejectedValue(new Error('回 503'));
    open();
    await screen.findByText('盤點已 LINK 資料 1');
    await waitFor(() => expect(live).toHaveLength(1));
    await scrollToEnd();
    expect((await screen.findByRole('alert')).textContent).toContain('下一頁沒讀到：回 503');
    await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
    expect(get).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: '下一頁 ›' }));
    await waitFor(() => expect(get).toHaveBeenCalledTimes(3));
  });
  it('changing the tab after a failed next page drops the old error while the new state loads', async () => {
    get.mockResolvedValueOnce(P([R(1)], 'c2')).mockRejectedValueOnce(new Error('回 503')).mockReturnValue(new Promise(() => {}));
    const { rerender } = open('all');
    fireEvent.click(await screen.findByRole('button', { name: '下一頁 ›' }));
    await screen.findByText(/下一頁沒讀到/);
    rerender(<TaskList id={null} query={new URLSearchParams({ state: 'live' })} />);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(3));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.querySelector('[data-block="task-list"]')?.getAttribute('aria-busy')).toBe('true');
  });
  it('typing searches after a pause; nothing found says what was searched', async () => {
    get.mockResolvedValueOnce(P([R(1)])).mockResolvedValue(P([]));
    open('all');
    fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'scenes 表' } });
    await waitFor(() => expect(asked().some((s) => s.get('q') === 'scenes 表')).toBe(true));
    expect(await screen.findByText(/沒有任務名、session id 或專案含「scenes 表」/)).toBeTruthy();
    expect(document.querySelectorAll('tbody tr')).toHaveLength(0);
  });
  it('an empty state with no search says that class has no session', async () => {
    get.mockResolvedValue(P([]));
    open('live');
    expect(await screen.findByText('這一類目前沒有 session。')).toBeTruthy();
  });
  it('a failed read says so and retries this page only', async () => {
    get.mockRejectedValueOnce(new Error('/station/v3/sessions 回 500')).mockResolvedValueOnce(P([R(1)]));
    open();
    expect((await screen.findByRole('alert')).textContent).toContain('回 500');
    fireEvent.click(screen.getByRole('button', { name: '重新讀取任務清單' }));
    expect(await screen.findByText('盤點已 LINK 資料 1')).toBeTruthy();
  });
  it('a failed search drops the old rows and says why, never showing the earlier list as the result', async () => {
    get.mockResolvedValueOnce(P([R(1)])).mockRejectedValue(new Error('回 500'));
    open('all');
    await screen.findByText('盤點已 LINK 資料 1');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zz' } });
    expect((await screen.findByRole('alert')).textContent).toContain('回 500');
    expect(screen.queryByText('盤點已 LINK 資料 1')).toBeNull();
  });
  it('a failed next page keeps the rows already read and says the next page failed', async () => {
    get.mockResolvedValueOnce(P([R(1)], 'c2')).mockRejectedValueOnce(new Error('回 503'));
    open();
    fireEvent.click(await screen.findByRole('button', { name: '下一頁 ›' }));
    expect((await screen.findByRole('alert')).textContent).toContain('下一頁沒讀到：回 503');
    expect(screen.getByText('盤點已 LINK 資料 1')).toBeTruthy();
  });
  it('extreme text: a 120-char name, a 9,201-char last answer and a long project each carry their own title, the tip capped at 400', async () => {
    const name = '長'.repeat(120);
    get.mockResolvedValue(P([R(1, { task: name, lastAnswer: '答'.repeat(9201), project: 'p'.repeat(80) })]));
    open();
    await screen.findByText(name);
    expect(screen.getByText(name).getAttribute('title')).toBe(name);
    const last = screen.getByText(/^最後答 /);
    expect(last.getAttribute('title')!.length).toBeLessThan(420);
    expect(document.querySelector('.tl-proj')?.getAttribute('title')).toBe('p'.repeat(80));
  });
});
