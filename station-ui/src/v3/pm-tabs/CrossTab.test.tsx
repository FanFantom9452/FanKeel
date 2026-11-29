// station-ui/src/v3/pm-tabs/CrossTab.test.tsx — 需求、Commit、證據 三個跨任務 tab：每列的格子、缺的那一段寫「缺」、所屬任務的連結、專案篩選送給 server、三個 tab 各自的只看缺、再載 100 列、讀不到與重試、空頁帶 next 只給再載；cross.css 不用 pm、pm- class。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { fetchThreads } from '../pm/api';
import { CrossTab } from './CrossTab';

vi.mock('../pm/api', () => ({ fetchThreads: vi.fn() }));
const own = (stamp: string, project: string) => ({ stamp, project, title: '任務 ' + stamp });
const req = (id: string, o: object = {}) => ({ ...own('t1', 'fankeel'), id, text: '需求 ' + id, components: ['lib/'], tasks: [{ n: 1, name: 'thread', why: '串起來' }], gaps: [], more: { commits: 0, evidence: 0 }, ...o });
const answer = (rows: object[], next: string | null = null) => vi.mocked(fetchThreads).mockResolvedValueOnce({ rows, next } as never);
// 一整頁 100 列：server 的 next 只有在頁滿時才表示「還有」，短頁的 next 由 usePages 自己接下去。
const filler = (kind: string, n: number) => Array.from({ length: n }, (_, i) => ({ ...own('f' + i, 'fankeel'), req: 'R9', sha: String(1000000 + i), subject: 'f' + i, why: '有', files: [], claim: '填' + i, proof: 'p' }));
const cells = (el: HTMLElement) => [...el.closest('tr')!.children].map((c) => c.textContent);
afterEach(() => vi.clearAllMocks());

describe('CrossTab', () => {
  it('需求 lists each R with its components and tasks, reads 有 or 缺 for commit and evidence from gaps, and links its task', async () => {
    answer([req('R1'), req('R2', { ...own('t2', 'lab-notes'), components: [], tasks: [{ n: 3, name: 'x', why: '' }], gaps: ['evidence'] }), req('R3', { components: [], tasks: [], gaps: ['task', 'commit', 'evidence'] })]);
    const { container } = render(<CrossTab kind="req" />);
    await screen.findByText('需求 R1');
    expect(vi.mocked(fetchThreads).mock.calls[0]).toEqual(['req', undefined, undefined]);
    expect(cells(screen.getByText('需求 R1'))).toEqual(['R1 需求 R1', 'lib/', 'T1', '有', '有', '任務 t1fankeel']);
    expect(cells(screen.getByText('需求 R2'))).toEqual(['R2 需求 R2', '未列檔案', 'T3', '有', '缺', '任務 t2lab-notes']);
    expect(cells(screen.getByText('需求 R3'))).toEqual(['R3 需求 R3', '—', '缺', '缺', '缺', '任務 t1fankeel']);
    expect(screen.getByRole('link', { name: '任務 t2' }).getAttribute('href')).toBe('#/pm/tasks/t2');
    expect([...container.querySelectorAll('thead th')].map((t) => t.textContent)).toEqual(['需求', '元件', '任務', 'commit', '證據', '所屬任務']);
    expect(container.querySelector('[data-block="tab-reqs"]')?.getAttribute('data-kind')).toBe('req');
  });
  it('the 專案 select asks the server again with project= and keeps the other projects on offer; 只看缺 keeps only R rows with a gap', async () => {
    const r2 = req('R2', { ...own('t2', 'lab-notes'), gaps: ['evidence'] });
    answer([req('R1'), r2]);
    answer([r2]);
    render(<CrossTab kind="req" />);
    await screen.findByText('需求 R1');
    fireEvent.click(screen.getByRole('button', { name: '只看缺' }));
    expect(screen.getByRole('button', { name: '只看缺' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByText('需求 R1')).toBeNull();
    expect(screen.getByText('需求 R2')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('專案'), { target: { value: 'lab-notes' } });
    await waitFor(() => expect(vi.mocked(fetchThreads).mock.calls[1]).toEqual(['req', undefined, 'lab-notes']));
    await screen.findByText('需求 R2');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['全部專案', 'fankeel', 'lab-notes']);
  });
  it('says so when 只看缺 leaves nothing, and when a tab has no row at all', async () => {
    answer([req('R1')]);
    const a = render(<CrossTab kind="req" />);
    await screen.findByText('需求 R1');
    fireEvent.click(screen.getByRole('button', { name: '只看缺' }));
    expect(screen.getByText('已載入的列裡沒有缺的。')).toBeTruthy();
    expect(a.container.querySelector('[data-block="tab-reqs"]')?.getAttribute('data-state')).toBe('filtered-empty');
    a.unmount();
    answer([]);
    const b = render(<CrossTab kind="evidence" />);
    expect(await screen.findByText('還沒有證據列。')).toBeTruthy();
    expect(b.container.querySelector('[data-block="tab-evidence"]')?.getAttribute('data-state')).toBe('empty');
    expect(screen.getByRole('button', { name: '只看缺' }).getAttribute('aria-pressed')).toBe('false');
  });
  it('Commit shows the short sha, what it did, why, and the first three path:line with a count of the rest; an empty why is 缺', async () => {
    answer([{ ...own('t1', 'fankeel'), req: 'R1', sha: 'abcdef1234567', subject: 'feat: thread', why: '把 R 串成一條線', files: ['lib/thread.js:12', 'lib/thread.js:40', 'tests/thread.test.js:3', 'lib/plantasks.js:9'] }, { ...own('t2', 'lab-notes'), req: 'R2', sha: '0123456789', subject: 'fix: x', why: '', files: [] }]);
    const { container } = render(<CrossTab kind="commit" />);
    expect(cells(await screen.findByText('abcdef1'))).toEqual(['abcdef1', 'feat: thread', '把 R 串成一條線', 'lib/thread.js:12lib/thread.js:40tests/thread.test.js:3還有 1 個', '任務 t1fankeel']);
    expect(cells(screen.getByText('0123456'))[2]).toBe('缺');
    expect(vi.mocked(fetchThreads).mock.calls[0][0]).toBe('commit');
    expect([...container.querySelectorAll('thead th')].map((t) => t.textContent)).toEqual(['commit', '做了什麼', '為什麼', '檔案', '所屬任務']);
  });
  it('Commit 只看缺 keeps only the loaded commits with no why, and 再載 100 列 stays to pull in more', async () => {
    answer([{ ...own('t1', 'fankeel'), req: 'R1', sha: 'abcdef1234567', subject: 'a', why: '有理由', files: [] }, { ...own('t2', 'lab-notes'), req: 'R2', sha: '0123456789', subject: 'b', why: '', files: [] }, ...filler('commit', 98)], 'c2');
    render(<CrossTab kind="commit" />);
    await screen.findByText('abcdef1');
    fireEvent.click(screen.getByRole('button', { name: '只看缺' }));
    expect(screen.queryByText('abcdef1')).toBeNull();
    expect(cells(screen.getByText('0123456'))[2]).toBe('缺');
    expect(screen.getByRole('button', { name: '再載 100 列' })).toBeTruthy();
    expect(fetchThreads).toHaveBeenCalledTimes(1);
  });
  it('證據 只看缺 keeps only the loaded rows with no proof', async () => {
    answer([{ ...own('t1', 'fankeel'), req: 'R1', claim: '重試三次', proof: 'tests/thread.test.js:20' }, { ...own('t2', 'lab-notes'), req: 'R2', claim: '空清單不報錯', proof: '' }]);
    const { container } = render(<CrossTab kind="evidence" />);
    await screen.findByText('重試三次');
    fireEvent.click(screen.getByRole('button', { name: '只看缺' }));
    expect(screen.queryByText('重試三次')).toBeNull();
    expect(cells(screen.getByText('空清單不報錯'))).toEqual(['空清單不報錯', '缺', '任務 t2lab-notes']);
    expect(container.querySelector('[data-block="tab-evidence"]')?.getAttribute('data-state')).toBeNull();
  });
  it('證據 pages on with 再載 100 列 and its cursor, and keeps the rows and says why when that read fails, offering no 重試', async () => {
    answer([{ ...own('t1', 'fankeel'), req: 'R1', claim: 'R1 重試三次', proof: 'tests/thread.test.js:20' }, ...filler('evidence', 99)], 'c2');
    vi.mocked(fetchThreads).mockRejectedValueOnce(new Error('503 serve down'));
    render(<CrossTab kind="evidence" />);
    expect(cells(await screen.findByText('R1 重試三次'))).toEqual(['R1 重試三次', 'tests/thread.test.js:20', '任務 t1fankeel']);
    fireEvent.click(screen.getByRole('button', { name: '再載 100 列' }));
    expect((await screen.findByRole('alert')).textContent).toContain('讀不到證據：503 serve down');
    expect(screen.getByText('R1 重試三次')).toBeTruthy();
    expect(vi.mocked(fetchThreads).mock.calls[1]).toEqual(['evidence', 'c2', undefined]);
    expect(screen.queryByRole('button', { name: '重試' })).toBeNull();
  });
  it('a failed first read offers 重試, which reads the first page of the same project again', async () => {
    vi.mocked(fetchThreads).mockRejectedValueOnce(new Error('503 serve down'));
    answer([req('R1')]);
    const { container } = render(<CrossTab kind="req" />);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('讀不到需求：503 serve down');
    expect(container.querySelector('[data-block="tab-reqs"]')?.getAttribute('data-state')).toBe('error');
    fireEvent.click(within(alert).getByRole('button', { name: '重試' }));
    await screen.findByText('需求 R1');
    expect(vi.mocked(fetchThreads).mock.calls).toEqual([['req', undefined, undefined], ['req', undefined, undefined]]);
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('an empty page that still has a next cursor offers only 再載 100 列, not 還沒有 or 沒有缺的', async () => {
    answer([], 'c2');
    answer([{ ...own('t1', 'fankeel'), req: 'R1', sha: 'abcdef1234567', subject: 'a', why: '', files: [] }]);
    const { container } = render(<CrossTab kind="commit" />);
    const more = await screen.findByRole('button', { name: '再載 100 列' });
    expect(screen.queryByText('還沒有帶需求編號的 commit。')).toBeNull();
    expect(container.querySelector('[data-block="tab-commits"]')?.getAttribute('data-state')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '只看缺' }));
    expect(screen.queryByText('已載入的列裡沒有缺的。')).toBeNull();
    fireEvent.click(more);
    await screen.findByText('abcdef1');
    expect(vi.mocked(fetchThreads).mock.calls.map((c) => c[1])).toEqual([undefined, 'c2']);
  });
  // verify 第二輪：server 讀滿 THREAD_BUILDS 個任務就收頁，3 列的一頁也帶 next；畫面不能因此寫「還有更多」、放「再載 100 列」。
  it('a short page with a next cursor is followed on its own until next is null, so 3 rows show no 還有更多 and no 再載 100 列', async () => {
    answer([req('R1'), req('R2'), req('R3')], 'c2');
    answer([], null);
    const { container } = render(<CrossTab kind="req" />);
    await waitFor(() => expect(vi.mocked(fetchThreads).mock.calls.map((c) => c[1])).toEqual([undefined, 'c2']));
    await waitFor(() => expect(container.querySelector('.pj-head p')?.textContent).toBe('已載入 3 列'));
    expect(screen.queryByRole('button', { name: '再載 100 列' })).toBeNull();
  });
  it('stops following when a later read fails, and when 100 rows are loaded leaves the rest to 再載 100 列', async () => {
    answer([req('R1')], 'c2');
    vi.mocked(fetchThreads).mockRejectedValueOnce(new Error('503 serve down'));
    render(<CrossTab kind="req" />);
    expect((await screen.findByRole('alert')).textContent).toContain('503 serve down');
    expect(fetchThreads).toHaveBeenCalledTimes(2);
    vi.clearAllMocks();
    answer(Array.from({ length: 100 }, (_, i) => req('R' + i)), 'c2');
    render(<CrossTab kind="req" />);
    await screen.findAllByRole('button', { name: '再載 100 列' });
    expect(fetchThreads).toHaveBeenCalledTimes(1);
  });
  it('puts the full text in a title on the cut-off task name and on the project select', async () => {
    answer([{ ...own('t1', 'fankeel'), req: 'R1', claim: 'c', proof: 'p' }]);
    render(<CrossTab kind="evidence" />);
    const link = await screen.findByRole('link', { name: '任務 t1' });
    expect(link.querySelector('b')?.getAttribute('title')).toBe('任務 t1');
    expect(screen.getByLabelText('專案').getAttribute('title')).toBe('全部專案');
  });
});

// 一個全域 bundle：cross.css 裡同名的 pm- class 會蓋掉 E 的任務 tab（pm.css）與外框（shell.css）。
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
describe('cross.css', () => {
  it('scopes every selector under a pj- class and names no pm or pm- class', () => {
    const mine = selectors('cross.css');
    expect(mine.length).toBeGreaterThan(5);
    expect(mine.filter((x) => !/\.pj-/.test(x))).toEqual([]);
    expect(mine.flatMap((x) => [...x.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1])).filter((c) => /^pm(-|$)/.test(c))).toEqual([]);
  });
});
