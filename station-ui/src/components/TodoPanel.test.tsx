import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Due, TodoPanel, ageOf, todoOrder, todoTone, type TodoEntry } from './TodoPanel';
import { dayOf } from '@/lib/model.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// vitest 讀不到原始碼字串，直接從磁碟讀：TodoPanel 的字、註解都不該再有英文 Blocked。
const src = readFileSync(resolve(__dirname, 'TodoPanel.tsx'), 'utf8');

const ENTRY: TodoEntry = {
  id: 'station-101', label: 'station', title: 'station v2｜**全套**功能還沒移植', description: '一行說明', state: 'ready',
  condition: '', stamp: '2026-11-16', body: '來源：survey 盤點\n要做：把 `assets/station/` 每頁搬到 React',
  gap: { now: '舊頁還在 /', gap: '每頁搬到 v2', cost: '兩套一起維護' }, due: false, dueAt: null,
};
function draw(over: Partial<Parameters<typeof TodoPanel>[0]> = {}) {
  const props = { id: 'station-101', entry: ENTRY, folder: 'F:/ymlab/fankeel/docs/90-agent/todo', closeHref: '#/p/x', index: 1, count: 3, onStep: vi.fn(), ...over };
  return { ...render(<TodoPanel {...props} />), props };
}

const CLIP = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
afterEach(() => { if (CLIP) Object.defineProperty(navigator, 'clipboard', CLIP); else delete (navigator as { clipboard?: unknown }).clipboard; });

describe('TodoPanel', () => {
  it('shows the whole entry — the title without **, the gap rows, every body paragraph, the file — and focuses the title', () => {
    const { container } = draw();
    expect(container.querySelector('h2')?.textContent).toBe('station v2｜全套功能還沒移植');
    expect([...container.querySelectorAll('[data-block="todo-gap"] dt')].map((d) => d.textContent)).toEqual(['現在', '缺什麼', '不補會怎樣']);
    const paras = container.querySelectorAll('.pp-body-text p');
    expect(paras).toHaveLength(2);
    expect(paras[0].querySelector('b')?.textContent).toBe('來源：');
    expect(paras[1].querySelector('code')?.textContent).toBe('assets/station/');
    expect(screen.getByText('F:/ymlab/fankeel/docs/90-agent/todo/station-101.md')).toBeTruthy();
    expect(screen.getByText('2026-11-16')).toBeTruthy();
    expect(document.activeElement).toBe(container.querySelector('h2'));
  });
  it('prev is disabled on the first entry, next steps forward, and close links back', () => {
    const { container, props } = draw();
    expect((container.querySelector('[data-action="todo-prev"]') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(container.querySelector('[data-action="todo-next"]')!);
    expect(props.onStep).toHaveBeenCalledWith(1);
    expect(container.querySelector('[data-action="close-todo"]')?.getAttribute('href')).toBe('#/p/x');
    expect(container.querySelector('.pp-panel-pos')?.textContent).toBe('Ready 第 1 / 3 條');
  });
  it('copy writes the title and id and says so', async () => {
    const clipboard = { writeText: vi.fn(() => Promise.resolve()) };
    const { container } = draw({ clipboard });
    fireEvent.click(container.querySelector('[data-action="copy-todo"]')!);
    expect(clipboard.writeText).toHaveBeenCalledWith('station v2｜全套功能還沒移植（station-101）');
    expect(await screen.findByText('已複製：station v2｜全套功能還沒移植（station-101）')).toBeTruthy();
  });
  it('a refused clipboard says how to copy by hand', async () => {
    const { container } = draw({ clipboard: { writeText: vi.fn(() => Promise.reject(new Error('no'))) } });
    fireEvent.click(container.querySelector('[data-action="copy-todo"]')!);
    expect(await screen.findByText('瀏覽器擋下剪貼簿：選取上面的 id 自己複製。')).toBeTruthy();
  });
  it('an entry with no gap draws its description, one with no body says why', () => {
    const { container } = draw({ entry: { ...ENTRY, gap: null, body: '' } });
    expect(container.querySelector('[data-block="todo-gap"]')).toBeNull();
    expect(container.querySelector('.pp-desc')?.textContent).toBe('一行說明');
    expect(screen.getByText(/沒有 body/)).toBeTruthy();
  });
  it('next is disabled on the last entry, and prev and next step by one', () => {
    const { container, props } = draw({ index: 3, count: 3 });
    expect((container.querySelector('[data-action="todo-next"]') as HTMLButtonElement).disabled).toBe(true);
    const onStep = vi.fn();
    const mid = draw({ index: 2, count: 3, onStep }).container;
    fireEvent.click(mid.querySelector('[data-action="todo-prev"]')!);
    fireEvent.click(mid.querySelector('[data-action="todo-next"]')!);
    expect(onStep.mock.calls).toEqual([[-1], [1]]);
    expect(props.onStep).not.toHaveBeenCalled();
  });
  it('a Blocked entry draws its condition and the full due date; Due in a row is month-day, bold with a clock once due', () => {
    const at = new Date(2026, 10, 1).getTime();
    const { container } = draw({ entry: { ...ENTRY, state: 'blocked', condition: '等 `todo.js` 改完', dueAt: at, due: false } });
    const cond = container.querySelector('.pp-cond');
    expect(cond?.querySelector('code')?.textContent).toBe('todo.js');
    expect(cond?.querySelector('.pp-todo-due')?.textContent).toBe(dayOf(at) + ' 到期');
    expect(cond?.querySelector('.pp-todo-due')?.className).not.toContain('is-due');
    const row = render(<Due entry={{ ...ENTRY, due: true, dueAt: at }} />).container.querySelector('.pp-todo-due');
    expect([row?.textContent, row?.className, Boolean(row?.querySelector('svg'))]).toEqual([dayOf(at).slice(5) + ' 到期', 'pp-todo-due is-due', true]);
    expect(draw().container.querySelector('.pp-cond')).toBeNull();
  });
  it('copy is disabled for an entry with no id', () => {
    const { container } = draw({ entry: { ...ENTRY, id: null } });
    expect((container.querySelector('[data-action="copy-todo"]') as HTMLButtonElement).disabled).toBe(true);
  });
  it('with no clipboard prop it uses navigator.clipboard, and with none at all says how to copy by hand', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const { container, unmount } = draw();
    fireEvent.click(container.querySelector('[data-action="copy-todo"]')!);
    expect(writeText).toHaveBeenCalledWith('station v2｜全套功能還沒移植（station-101）');
    expect(await screen.findByText(/^已複製：/)).toBeTruthy();
    unmount();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    fireEvent.click(draw().container.querySelector('[data-action="copy-todo"]')!);
    expect(screen.getByText('瀏覽器擋下剪貼簿：選取上面的 id 自己複製。')).toBeTruthy();
  });
  it('a new id clears the copy message and focuses the new title', async () => {
    const clipboard = { writeText: vi.fn(() => Promise.resolve()) };
    const { container, props, rerender } = draw({ clipboard });
    fireEvent.click(container.querySelector('[data-action="copy-todo"]')!);
    await screen.findByText(/^已複製：/);
    (container.querySelector('[data-action="todo-next"]') as HTMLButtonElement).focus();
    rerender(<TodoPanel {...props} id="todo-b" entry={{ ...ENTRY, id: 'todo-b', title: '第二條' }} />);
    expect(container.querySelector('.pp-copy-said')?.textContent).toBe('');
    expect(document.activeElement).toBe(container.querySelector('h2'));
  });
  it('an id the list no longer holds says so and links back', () => {
    const { container } = draw({ entry: null, id: 'gone-1' });
    expect(container.querySelector('[data-block="todo-panel"]')?.getAttribute('data-state')).toBe('empty');
    expect(container.querySelector('h2')?.textContent).toBe('找不到 gone-1');
    expect(container.querySelector('a[href="#/p/x"]')?.textContent).toBe('回 TODO 清單');
  });
});

describe('todo order and tone', () => {
  const NOW = new Date(2026, 10, 17, 9).getTime();
  const e = (id: string, state: string, more: Partial<TodoEntry> = {}): TodoEntry => ({ id, state, title: id, ...more });
  it('todoOrder puts due first (earliest due on top), then Blocked oldest first, then 待決定, Ready, Watch', () => {
    const list = [e('w', 'watch'), e('r', 'ready'), e('b-new', 'blocked', { stamp: '2026-11-15' }), e('d', 'decision'),
      e('b-old', 'blocked', { stamp: '2026-10-01' }), e('due-2', 'blocked', { due: true, dueAt: new Date(2026, 10, 16).getTime() }),
      e('due-1', 'blocked', { due: true, dueAt: new Date(2026, 10, 1).getTime() })];
    expect([...list].sort(todoOrder).map((x) => x.id)).toEqual(['due-1', 'due-2', 'b-old', 'b-new', 'd', 'r', 'w']);
  });
  it('todoTone says the due day, the stuck age in Chinese, and marks 待決定', () => {
    expect(todoTone(e('a', 'blocked', { due: true, dueAt: new Date(2026, 10, 15).getTime() }), NOW)).toEqual({ tone: 'stop', text: '11-15 到期' });
    expect(todoTone(e('b', 'blocked', { stamp: '2026-11-12' }), NOW)).toEqual({ tone: '', text: '卡住 5 天' });
    expect(todoTone(e('c', 'blocked', { stamp: '2026-11-17' }), NOW)).toEqual({ tone: '', text: '今天起卡住' });
    expect(todoTone(e('d', 'decision'), NOW)).toEqual({ tone: 'wait', text: '待決定' });
    expect(todoTone(e('r', 'ready'), NOW)).toEqual({ tone: '', text: 'Ready' });
    expect([ageOf(undefined, NOW), ageOf('2026-10-01', NOW)]).toEqual([null, 47]);
  });
  it('todoTone near misses: one day stuck, stuck with no stamp, due with no date, and a due 待決定 is stop', () => {
    expect(todoTone(e('b1', 'blocked', { stamp: '2026-11-16' }), NOW)).toEqual({ tone: '', text: '卡住 1 天' });
    expect(todoTone(e('b0', 'blocked'), NOW)).toEqual({ tone: '', text: '卡住' });
    expect(todoTone(e('bf', 'blocked', { stamp: '2026-11-20' }), NOW)).toEqual({ tone: '', text: '今天起卡住' });
    expect(todoTone(e('nd', 'blocked', { stamp: '2026-11-12', due: true, dueAt: null }), NOW)).toEqual({ tone: '', text: '卡住 5 天' });
    expect(todoTone(e('dd', 'decision', { due: true, dueAt: new Date(2026, 10, 15).getTime() }), NOW)).toEqual({ tone: 'stop', text: '11-15 到期' });
  });
  it('the panel names a stuck entry 卡住 and the source has no English Blocked left', () => {
    const { container } = draw({ entry: { ...ENTRY, state: 'blocked' } });
    expect(container.querySelector('.pp-state')?.textContent).toBe('卡住');
    expect(container.textContent).not.toContain('Blocked');
    expect(src).not.toContain('Blocked');
  });
  it('todoOrder keeps two entries due the same day tied, puts an unstamped Blocked last and an unknown state after Watch', () => {
    const at = new Date(2026, 10, 1).getTime();
    const a = e('due-a', 'blocked', { due: true, dueAt: at, stamp: '2026-11-10' }), b = e('due-b', 'blocked', { due: true, dueAt: at, stamp: '2026-10-01' });
    expect([todoOrder(a, b), todoOrder(b, a)]).toEqual([0, 0]);
    expect([e('b-none', 'blocked'), e('b-stamped', 'blocked', { stamp: '2026-11-15' })].sort(todoOrder).map((x) => x.id)).toEqual(['b-stamped', 'b-none']);
    expect([e('odd', 'someday'), e('w', 'watch')].sort(todoOrder).map((x) => x.id)).toEqual(['w', 'odd']);
    expect(todoOrder(e('odd', 'someday'), e('w', 'watch'))).toBe(1);
  });
  it('ageOf counts calendar days: a future stamp is 0, yesterday is 1 and today is 0 even late at night', () => {
    expect(ageOf('2026-11-20', NOW)).toBe(0);
    const late = new Date(2026, 10, 17, 23, 30).getTime();
    expect([ageOf('2026-11-16', late), ageOf('2026-11-17', late)]).toEqual([1, 0]);
  });
});

it('Project.tsx has no English Blocked left', () => {
  expect(readFileSync(resolve(__dirname, 'Project.tsx'), 'utf8')).not.toContain('Blocked');
});
