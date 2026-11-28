// station-ui/src/v3/pm-tabs/index.test.tsx — 五個 tab 的登記名：pm-<tab> 各畫自己的 tab；花費 tab 把外框給的 query 原樣交給現有的花費頁；換跨任務 tab 時只看缺與專案選單從頭來。
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { fetchTasks, fetchThreads } from '../pm/api';
import { registerPage } from '../pages';
import type { PageView } from '../pages';

vi.mock('../pages', () => ({ registerPage: vi.fn() }));
vi.mock('../pm/api', () => ({ fetchTasks: vi.fn(() => new Promise(() => {})), fetchThreads: vi.fn(() => new Promise(() => {})) }));
vi.mock('../review/Spend', () => ({ ReviewSpend: ({ query }: { id: string | null; query: URLSearchParams }) => <p data-testid="spend">{query.toString()}</p> }));

// index.ts 只在第一次 import 時登記：登記表在那時抄一次，之後的測試共用。
const registered = import('./index').then(() => new Map(vi.mocked(registerPage).mock.calls as [string, PageView][]));
const pages = () => registered;

describe('pm tabs', () => {
  it('registers pm-projects, pm-reqs, pm-commits, pm-evidence and pm-spend, each drawing its own tab', async () => {
    const got = await pages();
    expect([...got.keys()]).toEqual(['pm-projects', 'pm-reqs', 'pm-commits', 'pm-evidence', 'pm-spend']);
    const draw = (k: string, q = '') => render(got.get(k)!({ id: null, query: new URLSearchParams(q) })).container;
    expect(draw('pm-projects').querySelector('[data-block="tab-projects"]')).not.toBeNull();
    for (const [k, kind] of [['pm-reqs', 'req'], ['pm-commits', 'commit'], ['pm-evidence', 'evidence']]) expect(draw(k).querySelector('[data-block="tab-' + k.slice(3) + '"]')?.getAttribute('data-kind')).toBe(kind);
    expect(draw('pm-spend', 'days=7&by=model').querySelector('[data-block="tab-spend"] [data-testid="spend"]')?.textContent).toBe('days=7&by=model');
  });
  it('switching from 需求 to Commit in the same slot carries neither 只看缺 nor the 專案 list over', async () => {
    const got = await pages();
    const own = { stamp: 't1', title: '任務 t1' };
    vi.mocked(fetchThreads).mockImplementation(((kind: string) => Promise.resolve(kind === 'req'
      ? { rows: [{ ...own, project: 'alpha', id: 'R1', text: '需求 R1', components: [], tasks: [], gaps: ['task'], more: { commits: 0, evidence: 0 } }], next: null }
      : { rows: [{ ...own, project: 'beta', req: 'R1', sha: 'abcdef1234', subject: '做了 x', why: '', files: [] }], next: null })) as never);
    const q = new URLSearchParams();
    // 外框把 PageView 當函式呼叫時，同一個位置換 tab 只剩 key 能讓 CrossTab 重新掛上。
    const { rerender } = render(got.get('pm-reqs')!({ id: null, query: q }));
    await screen.findByText('需求 R1');
    fireEvent.click(screen.getByRole('button', { name: '只看缺' }));
    expect(screen.getByRole('button', { name: '只看缺' }).getAttribute('aria-pressed')).toBe('true');
    rerender(got.get('pm-commits')!({ id: null, query: q }));
    await screen.findByText('做了 x');
    expect(screen.getByRole('button', { name: '只看缺' }).getAttribute('aria-pressed')).toBe('false');
    expect([...(screen.getByLabelText('專案') as HTMLSelectElement).options].map((o) => o.value)).toEqual(['', 'beta']);
  });
  // 外框把 ?project= 抄到 專案、需求、Commit、證據 的連結上：tab 要照它篩，不然連結帶的專案沒有作用。
  it('a ?project= in the query starts Commit filtered to that project, sent to the server', async () => {
    const got = await pages();
    vi.mocked(fetchThreads).mockClear();
    vi.mocked(fetchThreads).mockImplementation((() => Promise.resolve({ rows: [{ stamp: 't2', title: '任務 t2', project: 'beta', req: 'R1', sha: 'abcdef1234', subject: '做了 y', why: '', files: [] }], next: null })) as never);
    render(got.get('pm-commits')!({ id: null, query: new URLSearchParams('project=beta') }));
    await screen.findByText('做了 y');
    expect(vi.mocked(fetchThreads).mock.calls.map((c) => c[2])).toEqual(['beta']);
    expect((screen.getByLabelText('專案') as HTMLSelectElement).value).toBe('beta');
  });
  it('a ?project= in the query shows only that project in 專案, with a way back to all', async () => {
    const got = await pages();
    const row = (stamp: string, project: string) => ({ stamp, title: '任務 ' + stamp, project, root: 'F:/ws', stage: 'build', route: [], state: 'running', planDone: 1, planTotal: 2, gaps: 0, tokens: 1000, sessions: ['s-' + stamp] });
    vi.mocked(fetchTasks).mockImplementation((() => Promise.resolve({ rows: [row('t1', 'alpha'), row('t2', 'beta')], next: null })) as never);
    const { container } = render(got.get('pm-projects')!({ id: null, query: new URLSearchParams('project=beta') }));
    await screen.findByText('任務 t2');
    expect([...container.querySelectorAll('tbody[data-project]')].map((t) => t.getAttribute('data-project'))).toEqual(['beta']);
    expect(screen.queryByText('任務 t1')).toBeNull();
    expect(container.querySelector('.pj-head p')?.textContent).toBe('1 個專案 · 1 個任務');
    expect(screen.getByRole('link', { name: '看全部專案' }).getAttribute('href')).toBe('#/pm/projects');
  });
});
