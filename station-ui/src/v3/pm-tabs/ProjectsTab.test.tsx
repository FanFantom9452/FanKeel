// station-ui/src/v3/pm-tabs/ProjectsTab.test.tsx — 專案 tab：依專案分組、組標題的任務數、n/m 與 token 加總、收合一組、再載 100 列、讀取中／讀不到與重試／還沒有任務、空頁帶 next 只給再載；tabs.css 不用 E 的 pm、pm- class（pm.css、shell.css）。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { fetchTasks } from '../pm/api';
import type { TaskRow } from './model';
import { ProjectsTab } from './ProjectsTab';

vi.mock('../pm/api', () => ({ fetchTasks: vi.fn() }));
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const task = (stamp: string, project: string, o: Partial<TaskRow> = {}): TaskRow => ({ stamp, title: '任務 ' + stamp, project, root: 'F:/p/' + project, stage: 'build', route: ROUTE, state: 'running', planDone: 1, planTotal: 3, gaps: 0, tokens: 980_000, sessions: ['s-' + stamp], ...o });
const answer = (rows: TaskRow[], next: string | null = null) => vi.mocked(fetchTasks).mockResolvedValueOnce({ rows, next } as never);
const tab = (c: HTMLElement) => c.querySelector('[data-block="tab-projects"]')!;
afterEach(() => vi.clearAllMocks());

describe('ProjectsTab', () => {
  it('groups the tasks by project, heads each group with its count, n/m sum and token sum, and links each task into the shell', async () => {
    answer([task('t1', 'fankeel'), task('t2', 'lab-notes', { state: 'gate', planDone: 0, planTotal: 0, gaps: 2, tokens: 0 }), task('t3', 'fankeel', { planDone: 2, planTotal: 5, tokens: 20_000 })]);
    const { container } = render(<ProjectsTab />);
    await waitFor(() => expect(container.querySelectorAll('tbody')).toHaveLength(2));
    expect([...container.querySelectorAll('.pj-gh button')].map((b) => b.textContent)).toEqual(['fankeel2 個任務 · plan 3/8 · 1,000K', 'lab-notes1 個任務 · plan — · 0']);
    expect(container.querySelector('.pj-head')?.textContent).toBe('專案2 個專案 · 3 個任務');
    expect(screen.getByRole('link', { name: '任務 t3' }).getAttribute('href')).toBe('#/pm/tasks/t3');
    const t2 = screen.getByRole('link', { name: '任務 t2' }).closest('tr')!;
    expect(within(t2).getByText('等你批准')).toBeTruthy();
    expect(t2.textContent).toContain('缺 2');
    expect(t2.querySelectorAll('.pj-steps i')).toHaveLength(7);
    expect(t2.querySelector('.pj-steps i.c')).not.toBeNull();
    expect(fetchTasks).toHaveBeenCalledTimes(1);
  });
  it('a task with no stage shows — beside its stage bar', async () => {
    answer([task('t1', 'fankeel', { stage: '' })]);
    const { container } = render(<ProjectsTab />);
    await waitFor(() => expect(container.querySelector('.pj-stage')).not.toBeNull());
    expect(container.querySelector('.pj-stage > span:last-child')?.textContent).toBe('—');
  });
  it('folds a group away and back from its head', async () => {
    answer([task('t1', 'fankeel'), task('t2', 'lab-notes')]);
    render(<ProjectsTab />);
    const head = await screen.findByRole('button', { name: /^fankeel/ });
    expect(head.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(head);
    expect(head.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('link', { name: '任務 t1' })).toBeNull();
    expect(screen.getByRole('link', { name: '任務 t2' })).toBeTruthy();
    fireEvent.click(head);
    expect(screen.getByRole('link', { name: '任務 t1' })).toBeTruthy();
  });
  it('再載 100 列 reads the next page with its cursor and folds it into the groups; the head says the sums cover only what is loaded', async () => {
    answer([task('t1', 'fankeel')], 'c2');
    answer([task('t2', 'fankeel', { tokens: 20_000 })]);
    const { container } = render(<ProjectsTab />);
    const more = await screen.findByRole('button', { name: '再載 100 列' });
    expect(container.querySelector('.pj-head p')?.textContent).toBe('1 個專案 · 1 個任務，只算已載入的列');
    fireEvent.click(more);
    await screen.findByRole('link', { name: '任務 t2' });
    expect(vi.mocked(fetchTasks).mock.calls.map((c) => c[0])).toEqual([undefined, 'c2']);
    expect(container.querySelector('.pj-gh button')?.textContent).toBe('fankeel2 個任務 · plan 2/6 · 1,000K');
    expect(screen.queryByRole('button', { name: '再載 100 列' })).toBeNull();
  });
  it('shows a grey block while loading, says why when the read fails, and says 還沒有任務 when there are none', async () => {
    vi.mocked(fetchTasks).mockReturnValueOnce(new Promise(() => {}) as never);
    const a = render(<ProjectsTab />);
    expect(tab(a.container).getAttribute('data-state')).toBe('loading');
    expect(tab(a.container).getAttribute('aria-busy')).toBe('true');
    a.unmount();
    vi.mocked(fetchTasks).mockRejectedValueOnce(new Error('503 serve down'));
    const b = render(<ProjectsTab />);
    expect((await screen.findByRole('alert')).textContent).toContain('讀不到任務：503 serve down');
    expect(tab(b.container).getAttribute('data-state')).toBe('error');
    b.unmount();
    answer([]);
    const c = render(<ProjectsTab />);
    expect(await screen.findByText('還沒有任務。')).toBeTruthy();
    expect(tab(c.container).getAttribute('data-state')).toBe('empty');
  });
  it('an empty page that still has a next cursor offers only 再載 100 列, not 還沒有任務', async () => {
    answer([], 'c2');
    answer([task('t1', 'fankeel')]);
    const { container } = render(<ProjectsTab />);
    const more = await screen.findByRole('button', { name: '再載 100 列' });
    expect(screen.queryByText('還沒有任務。')).toBeNull();
    expect(tab(container).getAttribute('data-state')).toBeNull();
    fireEvent.click(more);
    await screen.findByRole('link', { name: '任務 t1' });
    expect(vi.mocked(fetchTasks).mock.calls.map((c) => c[0])).toEqual([undefined, 'c2']);
    expect(tab(container).getAttribute('data-state')).toBeNull();
  });
  it('a failed later page keeps the loaded rows and offers only 再載 100 列, not 重試 that would drop them', async () => {
    answer([task('t1', 'fankeel')], 'c2');
    vi.mocked(fetchTasks).mockRejectedValueOnce(new Error('503 serve down'));
    render(<ProjectsTab />);
    fireEvent.click(await screen.findByRole('button', { name: '再載 100 列' }));
    expect((await screen.findByRole('alert')).textContent).toContain('讀不到任務：503 serve down');
    expect(screen.getAllByRole('button', { name: /^(再載 100 列|重試)$/ }).map((b) => b.textContent)).toEqual(['再載 100 列']);
    expect(screen.getByRole('link', { name: '任務 t1' })).toBeTruthy();
  });
  it('a failed first read offers 重試, which reads the first page again', async () => {
    vi.mocked(fetchTasks).mockRejectedValueOnce(new Error('503 serve down'));
    answer([task('t1', 'fankeel')]);
    render(<ProjectsTab />);
    const alert = await screen.findByRole('alert');
    fireEvent.click(within(alert).getByRole('button', { name: '重試' }));
    await screen.findByRole('link', { name: '任務 t1' });
    expect(vi.mocked(fetchTasks).mock.calls.map((c) => c[0])).toEqual([undefined, undefined]);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

// 一個全域 bundle：tabs.css 後載入，同名 class 會蓋掉 E 的任務 tab（pm.css）與外框（shell.css）。
const selectors = (file: string): string[] => {
  const style = document.createElement('style');
  style.textContent = readFileSync(resolve(__dirname, file), 'utf8');
  document.head.append(style);
  const out: string[] = [];
  const walk = (rules: CSSRuleList) => { for (const r of rules) { if (r instanceof CSSStyleRule) out.push(...r.selectorText.split(',').map((x) => x.trim())); else if (r instanceof CSSGroupingRule) walk(r.cssRules); } };
  walk((style.sheet as CSSStyleSheet).cssRules);
  style.remove();
  return out;
};
const classesOf = (sels: string[]) => new Set(sels.flatMap((x) => [...x.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1])));
describe('tabs.css', () => {
  it('scopes every selector under a pj- class and names no pm or pm- class, which pm.css and shell.css own', () => {
    const mine = selectors('tabs.css');
    expect(mine.length).toBeGreaterThan(10);
    expect(mine.filter((x) => !/\.pj-/.test(x))).toEqual([]);
    expect([...classesOf(mine)].filter((c) => /^pm(-|$)/.test(c))).toEqual([]);
  });
});
