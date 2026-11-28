// station-ui/src/v3/pm/shell.test.tsx — PM 外框（design §3 R11、R17、R18）：左側 tab、頂列、#/gate 與舊任務頁、沒做好的 tab、花費留在外框、讀不到。
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { V3App } from '../main';
import { clearPages, registerPage } from '../pages';
import { rowOf, serve } from './fixtures';

beforeEach(() => { resetApi(); clearPages(); });
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

describe('PmShell', () => {
  const page = { rows: [rowOf('T1'), rowOf('T2', { state: 'running', stage: 'build' })], next: 'c2' };
  const probe = () => registerPage('pm-tasks', ({ id }) => <p>任務表 {id ?? '沒選'}</p>);

  it('draws the top bar and the left tabs with 任務 selected, counts from the tasks page', async () => {
    serve(() => page);
    probe();
    location.hash = '#/';
    render(<V3App />);
    expect(document.querySelector('[data-block="shell-top"] input[type="search"]')).not.toBeNull();
    expect(document.querySelector('[data-block="shell-nav"] [data-action="pm-tasks"]')?.getAttribute('aria-current')).toBe('page');
    expect(screen.getByText('任務表 沒選')).toBeTruthy();
    await waitFor(() => expect(document.querySelector('[data-count="waiting"]')?.textContent).toBe('1'));
    const labels = [...document.querySelectorAll('.pm-nav > .pm-tab, .pm-end > .pm-tab')].map((a) => a.textContent);
    expect(labels).toEqual(['專案', '任務2+', '需求', 'Commit', '證據', '花費', '設定', '收合側欄']);
  });

  it('opens #/gate/<id> on that task, and #/task/<id>?tab= on the old task page', () => {
    serve(() => page);
    probe();
    registerPage('task', () => <p>舊任務頁</p>);
    location.hash = '#/gate/s-T1';
    const { unmount } = render(<V3App />);
    expect(screen.getByText('任務表 s-T1')).toBeTruthy();
    unmount();
    location.hash = '#/task/s-T1?tab=files';
    render(<V3App />);
    expect(screen.getByText('舊任務頁')).toBeTruthy();
    expect(document.querySelector('[data-block="shell-nav"]')).toBeNull();
  });

  it('a tab nobody registered says so inside the shell', () => {
    serve(() => page);
    location.hash = '#/pm/reqs';
    render(<V3App />);
    expect(screen.getByText('「需求」還沒做好。')).toBeTruthy();
    expect(document.querySelector('[data-action="pm-reqs"]')?.getAttribute('aria-current')).toBe('page');
  });

  it('/ focuses the search box and typing writes ?q=', () => {
    serve(() => page);
    probe();
    location.hash = '#/pm/tasks';
    render(<V3App />);
    const box = document.querySelector('#pm-q') as HTMLInputElement;
    fireEvent.keyDown(window, { key: '/' });
    expect(document.activeElement).toBe(box);
    fireEvent.change(box, { target: { value: '推播' } });
    expect(location.hash).toBe('#/pm/tasks?q=%E6%8E%A8%E6%92%AD');
  });

  it('a failed tasks read lights 連線中斷', async () => {
    serve(() => new Response(JSON.stringify({ error: 'builder threw' }), { status: 500 }));
    probe();
    location.hash = '#/pm/tasks';
    render(<V3App />);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('連線中斷'));
    expect(screen.getByRole('alert').textContent).toContain('builder threw');
  });
  it('#/review/spend draws the 花費 tab inside the shell with its query', () => {
    serve(() => page);
    registerPage('pm-spend', ({ query }) => <p>花費 {query.get('days')}</p>);
    location.hash = '#/review/spend?days=30';
    render(<V3App />);
    expect(screen.getByText('花費 30')).toBeTruthy();
    expect(document.querySelector('[data-action="pm-spend"]')?.getAttribute('aria-current')).toBe('page');
  });
});
