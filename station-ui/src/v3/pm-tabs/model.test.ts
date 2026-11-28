// station-ui/src/v3/pm-tabs/model.test.ts — 純函式與 usePages：token 寫成 K、plan n/m、七段站條、依專案分組加總、一頁一頁接、換 key 從頭讀、舊回應丟掉、讀不到留著已有的列、第一頁讀不到 reload 重讀。
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { files3, fmtK, groupByProject, planCell, stageSegs, taskHref, usePages } from './model';
import type { Page, TaskRow } from './model';

const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const task = (stamp: string, project: string, o: Partial<TaskRow> = {}): TaskRow => ({ stamp, title: '任務 ' + stamp, project, root: 'F:/p/' + project, stage: 'build', route: ROUTE, state: 'running', planDone: 1, planTotal: 3, gaps: 0, tokens: 980_000, sessions: ['s-' + stamp], ...o });

describe('model', () => {
  it('writes tokens in K, plan as n/m or —, a task link into the shell, and the first three files', () => {
    expect([0, 420, 980_000, 12_400_000].map(fmtK)).toEqual(['0', '<1K', '980K', '12,400K']);
    expect([planCell(3, 5), planCell(0, 20), planCell(0, 0)]).toEqual(['3/5', '0/20', '—']);
    expect(taskHref('task-20261127T225042')).toBe('#/pm/tasks/task-20261127T225042');
    expect(files3(['a:1', 'b:2', 'c:3', 'd:4', 'e:5'])).toEqual({ shown: ['a:1', 'b:2', 'c:3'], rest: 2 });
  });
  it('marks earlier stations done, the current one c, and all of them done once the task landed', () => {
    expect(stageSegs(ROUTE, 'build', 'running')).toEqual(['d', 'd', 'd', 'c', '', '', '']);
    expect(stageSegs(ROUTE, 'land', 'done')).toEqual(['d', 'd', 'd', 'd', 'd', 'd', 'd']);
    expect(stageSegs(['survey', 'build', 'land'], 'nowhere', 'running')).toEqual(['', '', '']);
  });
  it('groups by project in first-seen order and sums count, plan and tokens', () => {
    const g = groupByProject([task('a', 'fankeel'), task('b', 'lab-notes', { planDone: 0, planTotal: 0, tokens: 0 }), task('c', 'fankeel', { planDone: 2, planTotal: 5, tokens: 20_000 })]);
    expect(g.map((x) => [x.project, x.count, x.planDone, x.planTotal, x.tokens])).toEqual([['fankeel', 2, 3, 8, 1_000_000], ['lab-notes', 1, 0, 0, 0]]);
    expect(g[0].rows.map((r) => r.stamp)).toEqual(['a', 'c']);
  });
});

describe('usePages', () => {
  it('reads the first page, appends the next on more(), and stops when next is null', async () => {
    const load = vi.fn((c?: string): Promise<Page<number>> => Promise.resolve(c ? { rows: [3], next: null } : { rows: [1, 2], next: 'p2' }));
    const { result } = renderHook(() => usePages(load, 'k'));
    await waitFor(() => expect(result.current.rows).toEqual([1, 2]));
    expect(result.current.next).toBe('p2');
    act(() => result.current.more());
    await waitFor(() => expect(result.current.rows).toEqual([1, 2, 3]));
    expect(result.current.next).toBeNull();
    expect(load.mock.calls.map((c) => c[0])).toEqual([undefined, 'p2']);
  });
  it('starts over when the key changes and drops the answer to the old key', async () => {
    const answers: Record<string, (p: Page<string>) => void> = {};
    const { result, rerender } = renderHook(({ k }) => usePages((_c?: string) => new Promise<Page<string>>((r) => { answers[k] = r; }), k), { initialProps: { k: 'a' } });
    rerender({ k: 'b' });
    expect(result.current.rows).toEqual([]);
    expect(result.current.loading).toBe(true);
    await act(async () => { answers.b({ rows: ['b1'], next: null }); });
    await act(async () => { answers.a({ rows: ['a1'], next: null }); });
    expect(result.current.rows).toEqual(['b1']);
  });
  it('keeps the rows it has and says why when a later page fails', async () => {
    const load = vi.fn((c?: string): Promise<Page<number>> => (c ? Promise.reject(new Error('503 serve down')) : Promise.resolve({ rows: [1], next: 'p2' })));
    const { result } = renderHook(() => usePages(load, 'k'));
    await waitFor(() => expect(result.current.rows).toEqual([1]));
    act(() => result.current.more());
    await waitFor(() => expect(result.current.error).toBe('503 serve down'));
    expect(result.current.rows).toEqual([1]);
    expect(result.current.loading).toBe(false);
    expect(result.current.next).toBe('p2');
  });
  it('reload() reads the first page again after the first read failed', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('503 serve down')).mockResolvedValueOnce({ rows: [1], next: 'p2' });
    const { result } = renderHook(() => usePages<number>(load, 'k'));
    await waitFor(() => expect(result.current.error).toBe('503 serve down'));
    expect([result.current.rows, result.current.next]).toEqual([[], null]);
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.rows).toEqual([1]));
    expect([result.current.error, result.current.next]).toEqual([null, 'p2']);
    expect(load.mock.calls.map((c) => c[0])).toEqual([undefined, undefined]);
  });
});
