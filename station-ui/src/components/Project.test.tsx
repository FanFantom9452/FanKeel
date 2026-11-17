import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Project, stageMedians, weeksOf } from './Project';
import type { Run } from './Projects';
import { hrefOf, parseRoute } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import { dayOf } from '@/lib/model.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const NOW = new Date(2026, 10, 17, 1, 25).getTime();
const FK = 'F:\\ymlab\\fankeel';
const day = (back: number) => dayOf(new Date(2026, 10, 17 - back, 12).getTime());
const SESSIONS = [
  { id: 'aaaa1111-0000', root: 'r', pkey: FK, task: 'TODO 全表盤點', state: 'live', stage: 'design', gateAt: NOW - 6e4, updated: NOW - 6e4,
    days: [{ day: day(0), usd: 4.21, who: 'main' }], stages: [{ stage: 'survey', from: 0, to: 6e5, waited: 2e5 }] },
  { id: 'bbbb2222-0000', root: 'r', pkey: FK, task: '上一件', state: 'down', stage: 'land', started: new Date(2026, 10, 13, 12).toISOString(), updated: new Date(2026, 10, 15, 12).getTime(),
    days: [{ day: day(2), usd: 1, who: 'agent' }], stages: [{ stage: 'survey', from: 0, to: 2e5 }, { stage: 'plan', from: 5, to: 1 }] },
];
const OPEN = [
  { id: 'station-101', state: 'ready', title: 'station v2｜全套功能還沒移植', body: '來源：survey', gap: { now: 'a', gap: '每頁搬到 v2', cost: 'c' } },
  { id: 'todo-b', state: 'ready', title: '第二條' },
  { id: 'test-19', state: 'blocked', title: '量整套', stamp: '2026-10-01', due: true, dueAt: new Date(2026, 10, 1).getTime() },
];
const DATA: StationData = {
  sessions: SESSIONS as unknown as StationData['sessions'],
  projects: [{ root: 'r', todos: [{ pkey: FK, mode: 'folder', folder: 'F:/ymlab/fankeel/docs/90-agent/todo', open: OPEN }] }],
};
const OK = { loading: false, hasData: true, error: null, readAt: NOW };
function draw(hash: string) {
  const props: PageProps = { data: DATA, load: OK, now: NOW, route: parseRoute(hash), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return { ...render(<Project {...props} />), props };
}
const row = (c: HTMLElement, id: string) => c.querySelector('[data-todo="' + id + '"]');

describe('Project', () => {
  it('the head names the project and its gate, then six KPI tiles for the last 30 days', () => {
    const { container } = draw(hrefOf('project', FK));
    expect(container.querySelector('h1')?.textContent).toBe('fankeel');
    expect(container.querySelector('.pp-now-row a')?.getAttribute('href')).toBe(hrefOf('session', 'aaaa1111-0000'));
    const kp = [...container.querySelectorAll('[data-block="project-kpis"] [data-kp]')].map((d) => [d.getAttribute('data-kp'), d.querySelector('dd')?.textContent]);
    expect(kp).toEqual([['usd', '$5.21'], ['landed', '1'], ['cpl', '$5.21'], ['dtl', '2 天'], ['todo', '3'], ['overdue', '1']]);
  });
  it('every TODO row is an open-todo link, and opening one draws the panel in place of the rail', () => {
    const { container, props, rerender } = draw(hrefOf('project', FK));
    expect(container.querySelector('[data-block="project-rail"]')).not.toBeNull();
    expect(container.querySelector('[data-block="todo-panel"]')).toBeNull();
    const link = row(container, 'station-101')!;
    expect(link.getAttribute('data-action')).toBe('open-todo');
    expect(link.getAttribute('href')).toBe(hrefOf('project', FK, 'todo', 'station-101'));
    expect(parseRoute(link.getAttribute('href')!).parts).toEqual([FK, 'todo', 'station-101']);
    rerender(<Project {...props} route={parseRoute(link.getAttribute('href')!)} />);
    expect(container.querySelector('[data-block="todo-panel"] h2')?.textContent).toBe('station v2｜全套功能還沒移植');
    expect(container.querySelector('[data-block="project-rail"]')).toBeNull();
    expect(row(container, 'station-101')?.getAttribute('aria-current')).toBe('true');
  });
  it('next opens the next entry of the same state, and Escape closes the panel', () => {
    const { container, props } = draw(hrefOf('project', FK, 'todo', 'station-101'));
    expect(container.querySelector('.pp-panel-pos')?.textContent).toBe('Ready 第 1 / 2 條');
    fireEvent.click(container.querySelector('[data-action="todo-next"]')!);
    expect(props.go).toHaveBeenCalledWith(hrefOf('project', FK, 'todo', 'todo-b'));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(props.go).toHaveBeenLastCalledWith(hrefOf('project', FK));
  });
  it('the tabs open on the entry\'s state, switch on click and on arrow keys', () => {
    const { container } = draw(hrefOf('project', FK, 'todo', 'test-19'));
    const sel = () => container.querySelector('[role="tab"][aria-selected="true"]')!;
    expect(sel().getAttribute('data-td-tab')).toBe('blocked');
    fireEvent.click(container.querySelector('[data-td-tab="ready"]')!);
    expect(row(container, 'todo-b')).not.toBeNull();
    fireEvent.keyDown(sel(), { key: 'ArrowLeft' });
    expect(sel().getAttribute('data-td-tab')).toBe('watch');
    expect(container.textContent).toContain('這個狀態沒有條目');
  });
  it('previous opens the entry before it in the same state', () => {
    const { container, props } = draw(hrefOf('project', FK, 'todo', 'todo-b'));
    expect(container.querySelector('.pp-panel-pos')?.textContent).toBe('Ready 第 2 / 2 條');
    fireEvent.click(container.querySelector('[data-action="todo-prev"]')!);
    expect(props.go).toHaveBeenCalledWith(hrefOf('project', FK, 'todo', 'station-101'));
  });
  it('ArrowRight, Home and End select a tab and move focus onto it', () => {
    const { container } = draw(hrefOf('project', FK, 'todo', 'test-19'));
    const sel = () => container.querySelector('[role="tab"][aria-selected="true"]')!;
    for (const [key, want] of [['ArrowRight', 'watch'], ['ArrowRight', 'ready'], ['End', 'watch'], ['Home', 'ready']]) {
      fireEvent.keyDown(sel(), { key });
      expect(sel().getAttribute('data-td-tab')).toBe(want);
      expect(document.activeElement).toBe(sel());
    }
  });
  it('every project-page link is 24px tall, and 44px under a coarse pointer', () => {
    const css = readFileSync(resolve(__dirname, 'Projects.css'), 'utf8');
    const at = css.indexOf('@media (pointer: coarse)');
    const rules = (s: string) => [...s.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].split(',').map((x) => x.trim()), body: m[2] }));
    const sized = (s: string, sel: string, px: number) => rules(s).some((r) => r.sel.includes(sel) && r.body.includes('min-block-size: ' + px + 'px'));
    for (const sel of ['.pp-now', '.pp-crumbs a', '.pp-land']) expect(sized(css.slice(at), sel, 44), sel).toBe(true);
    expect(sized(css.slice(0, at), '.pp-crumbs a', 24)).toBe(true);
  });
  it('Escape does nothing with no panel open, or while a dialog is up', () => {
    const { props, unmount } = draw(hrefOf('project', FK));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(props.go).not.toHaveBeenCalled();
    unmount();
    const dlg = document.body.appendChild(document.createElement('div'));
    dlg.setAttribute('role', 'dialog');
    const open = draw(hrefOf('project', FK, 'todo', 'station-101'));
    fireEvent.keyDown(window, { key: 'Escape' });
    dlg.remove();
    expect(open.props.go).not.toHaveBeenCalled();
  });
  it('a project with neither sessions nor TODO says so and links back to the list', () => {
    const { container } = draw(hrefOf('project', 'F:\\nope'));
    expect(container.querySelector('[data-block="project-head"]')?.getAttribute('data-state')).toBe('empty');
    expect(container.querySelector('a[href="' + hrefOf('projects') + '"]')?.textContent).toBe('回專案清單');
  });
  it('weeksOf puts cost and landings in four calendar weeks, stageMedians takes medians of the timed stays', () => {
    const w = weeksOf(SESSIONS as Run[], NOW);
    expect(w.map((x) => x.from)).toEqual([day(27), day(20), day(13), day(6)]);
    expect([w[3].main, w[3].agent, w[3].land]).toEqual([4.21, 1, 1]);
    expect(stageMedians(SESSIONS as Run[])).toEqual([{ g: 'survey', n: 2, work: 3e5, wait: 1e5 }]);
  });
});
