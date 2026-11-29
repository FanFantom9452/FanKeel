// station-ui/src/v3/pm/escape-layers.test.tsx — station-ui-30：詳情與「更多」同時開著，按一次 Escape 只關最上層（更多），再按一次才關詳情；
// 與兩個監聽誰先註冊無關（Shell 在 capture 階段攔，Tasks 看 defaultPrevented）。
import { fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { V3App } from '../main';
import { clearPages, registerPage } from '../pages';
import { hrefPm } from '../route';
import { rowOf, serve, threadOf } from './fixtures';
import { TasksTab } from './Tasks';

beforeEach(() => { resetApi(); clearPages(); registerPage('pm-tasks', TasksTab); });
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

const ROWS = [rowOf('T1'), rowOf('T2', { state: 'running', stage: 'build' })];
const detail = () => document.querySelector('[data-block="detail"]');
const escape = () => fireEvent.keyDown(document.body, { key: 'Escape' });

async function open() {
  serve((url) => (url.includes('/thread') ? threadOf() : { rows: ROWS, next: null }));
  location.hash = hrefPm('tasks', 'T1');
  render(<V3App />);
  await waitFor(() => expect(detail()?.querySelector('h2')?.textContent).toBe('手機推播失敗時重試三次再放棄'));
  const more = document.querySelector('.pm-nav-more') as HTMLDetailsElement;
  more.open = true;
  return more;
}

describe('Escape layers', () => {
  it('one Escape closes 更多 and leaves the detail open; the next one closes the detail', async () => {
    const more = await open();
    escape();
    expect(more.open).toBe(false);
    expect(location.hash).toBe(hrefPm('tasks', 'T1'));
    expect(detail()).not.toBeNull();
    escape();
    await waitFor(() => expect(location.hash).toBe(hrefPm('tasks')));
    await waitFor(() => expect(detail()).toBeNull());
    expect(more.open).toBe(false);
  });

  it('with 更多 shut, Escape goes straight to the detail', async () => {
    const more = await open();
    more.open = false;
    escape();
    await waitFor(() => expect(location.hash).toBe(hrefPm('tasks')));
  });

  it('with listeners on both sides of the shell and a detail open, one Escape closes 更多 only, prevented and not bubbled', async () => {
    const bubble = vi.fn();
    window.addEventListener('keydown', bubble);
    const more = await open();
    const lateCapture: boolean[] = [];
    const cap = (e: KeyboardEvent) => lateCapture.push(e.defaultPrevented);
    window.addEventListener('keydown', cap, true);
    try {
      escape();
      expect(more.open).toBe(false);
      expect(detail()).not.toBeNull();
      expect(location.hash).toBe(hrefPm('tasks', 'T1'));
      expect(lateCapture).toEqual([true]);
      expect(bubble).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('keydown', cap, true);
      window.removeEventListener('keydown', bubble);
    }
  });

  it('an Escape already prevented by another layer does not close the detail', async () => {
    const more = await open();
    more.open = false;
    const eat = (e: KeyboardEvent) => e.preventDefault();
    window.addEventListener('keydown', eat, true);
    try {
      escape();
      expect(detail()).not.toBeNull();
      expect(location.hash).toBe(hrefPm('tasks', 'T1'));
    } finally { window.removeEventListener('keydown', eat, true); }
  });
});
