import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProjectTodos, type TodoSource } from './Project';
import type { TodoEntry } from './TodoPanel';
import { hrefOf } from '@/lib/route';

const FK = 'F:\\ymlab\\fankeel';
const OPEN: TodoEntry[] = [
  { id: 'station-101', state: 'ready', title: 'station v2｜全套功能還沒移植', body: '來源：survey', gap: { now: 'a', gap: '每頁搬到 v2', cost: 'c' } },
  { id: 'todo-b', state: 'ready', title: '第二條' },
  { id: 'test-19', state: 'blocked', title: '量整套', stamp: '2026-10-01', due: true, dueAt: new Date(2026, 10, 1).getTime() },
];
const LISTS: TodoSource[] = [{ folder: 'F:/ymlab/fankeel/docs/90-agent/todo', open: OPEN }];
function draw(todoId: string | null, lists: TodoSource[] = LISTS) {
  const go = vi.fn();
  return { ...render(<ProjectTodos pkey={FK} lists={lists} todoId={todoId} go={go} />), go };
}
const row = (c: HTMLElement, id: string) => c.querySelector('[data-todo="' + id + '"]');
const sel = (c: HTMLElement) => c.querySelector('[role="tab"][aria-selected="true"]')!;

describe('ProjectTodos', () => {
  it('lists every open entry under its state tab, each a link to the entry, with a way back to the cards', () => {
    const { container } = draw(null);
    expect(container.querySelector('[data-block="proj-todos-all"]')?.getAttribute('data-view')).toBe('list');
    expect(sel(container).getAttribute('data-td-tab')).toBe('ready');
    const link = row(container, 'station-101')!;
    expect([link.getAttribute('data-action'), link.getAttribute('href')]).toEqual(['open-todo', hrefOf('projects', FK, 'todo', 'station-101')]);
    expect(container.querySelector('[data-action="close-todos"]')?.getAttribute('href')).toBe(hrefOf('projects', FK));
    expect(container.querySelector('.pp-lists-head')?.textContent).toContain('3 條開著 · 1 條到期');
    expect(container.querySelector('[data-block="todo-panel"]')).toBeNull();
  });
  it('an id in the route draws the panel in place of the list; next opens the next entry of the same state', () => {
    const { container, go } = draw('station-101');
    expect(container.querySelector('[data-block="todo-panel"] h2')?.textContent).toBe('station v2｜全套功能還沒移植');
    expect(container.querySelector('[role="tablist"]')).toBeNull();
    expect(container.querySelector('.pp-panel-pos')?.textContent).toBe('Ready 第 1 / 2 條');
    expect(container.querySelector('[data-action="close-todo"]')?.getAttribute('href')).toBe(hrefOf('projects', FK, 'todo'));
    fireEvent.click(container.querySelector('[data-action="todo-next"]')!);
    expect(go).toHaveBeenCalledWith(hrefOf('projects', FK, 'todo', 'todo-b'));
  });
  it('previous opens the entry before it in the same state', () => {
    const { container, go } = draw('todo-b');
    expect(container.querySelector('.pp-panel-pos')?.textContent).toBe('Ready 第 2 / 2 條');
    fireEvent.click(container.querySelector('[data-action="todo-prev"]')!);
    expect(go).toHaveBeenCalledWith(hrefOf('projects', FK, 'todo', 'station-101'));
  });
  it('Escape closes the panel back to the list, and does nothing with no panel or while a dialog is up', () => {
    const a = draw('station-101');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(a.go).toHaveBeenLastCalledWith(hrefOf('projects', FK, 'todo'));
    a.unmount();
    const b = draw(null);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(b.go).not.toHaveBeenCalled();
    b.unmount();
    const dlg = document.body.appendChild(document.createElement('div'));
    dlg.setAttribute('role', 'dialog');
    const c = draw('station-101');
    fireEvent.keyDown(window, { key: 'Escape' });
    dlg.remove();
    expect(c.go).not.toHaveBeenCalled();
  });
  it('tabs switch on click and on ArrowLeft, ArrowRight, Home and End, moving focus onto the tab', () => {
    const { container } = draw(null);
    fireEvent.click(container.querySelector('[data-td-tab="blocked"]')!);
    expect(row(container, 'test-19')).not.toBeNull();
    for (const [key, want] of [['ArrowRight', 'watch'], ['ArrowRight', 'ready'], ['ArrowLeft', 'watch'], ['Home', 'ready'], ['End', 'watch']]) {
      fireEvent.keyDown(sel(container), { key });
      expect(sel(container).getAttribute('data-td-tab')).toBe(want);
      expect(document.activeElement).toBe(sel(container));
    }
    expect(container.textContent).toContain('這個狀態沒有條目');
  });
  it('a key outside ArrowLeft, ArrowRight, Home and End leaves the tab, its focus and the default alone', () => {
    const { container } = draw(null);
    const blocked = container.querySelector('[data-td-tab="blocked"]') as HTMLButtonElement;
    fireEvent.click(blocked);
    blocked.focus();
    for (const key of ['ArrowDown', 'Enter', 'a']) expect(fireEvent.keyDown(sel(container), { key })).toBe(true);
    expect([sel(container).getAttribute('data-td-tab'), document.activeElement]).toEqual(['blocked', blocked]);
  });
  it('no entries say how to add one, and an id the list no longer holds says so', () => {
    expect(draw(null, []).container.textContent).toContain('這個專案沒有 TODO 條目');
    expect(draw('gone-1').container.querySelector('[data-block="todo-panel"] h2')?.textContent).toBe('找不到 gone-1');
  });
});
