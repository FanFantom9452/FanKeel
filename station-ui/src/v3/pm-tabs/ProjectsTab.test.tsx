// station-ui/src/v3/pm-tabs/ProjectsTab.test.tsx — 專案 tab：依專案分組、組標題的任務數、n/m 與 token 加總、收合一組、再載 100 列、讀取中／讀不到／還沒有任務。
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
    expect([...container.querySelectorAll('.pm-gh button')].map((b) => b.textContent)).toEqual(['fankeel2 個任務 · plan 3/8 · 1,000K', 'lab-notes1 個任務 · plan — · 0']);
    expect(container.querySelector('.pm-head')?.textContent).toBe('專案2 個專案 · 3 個任務');
    expect(screen.getByRole('link', { name: '任務 t3' }).getAttribute('href')).toBe('#/pm/tasks/t3');
    const t2 = screen.getByRole('link', { name: '任務 t2' }).closest('tr')!;
    expect(within(t2).getByText('等你批准')).toBeTruthy();
    expect(t2.textContent).toContain('缺 2');
    expect(t2.querySelectorAll('.pm-steps i')).toHaveLength(7);
    expect(t2.querySelector('.pm-steps i.c')).not.toBeNull();
    expect(fetchTasks).toHaveBeenCalledTimes(1);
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
    expect(container.querySelector('.pm-head p')?.textContent).toBe('1 個專案 · 1 個任務，只算已載入的列');
    fireEvent.click(more);
    await screen.findByRole('link', { name: '任務 t2' });
    expect(vi.mocked(fetchTasks).mock.calls.map((c) => c[0])).toEqual([undefined, 'c2']);
    expect(container.querySelector('.pm-gh button')?.textContent).toBe('fankeel2 個任務 · plan 2/6 · 1,000K');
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
});
