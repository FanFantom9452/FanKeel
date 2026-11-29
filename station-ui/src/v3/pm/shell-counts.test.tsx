// station-ui/src/v3/pm/shell-counts.test.tsx — station-ui-33 畫面那半：/station/v3/tasks 的 counts 餵進殼層，專案、需求、Commit、證據四個 tab 各顯示對應數字；
// 舊 server 沒送 counts 時這四個 tab 不畫數字（不寫 0）。
import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { V3App } from '../main';
import { clearPages, registerPage } from '../pages';
import { rowOf, serve } from './fixtures';

beforeEach(() => { resetApi(); clearPages(); registerPage('pm-tasks', () => <p>任務表</p>); });
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

const ROWS = [rowOf('T1'), rowOf('T2', { state: 'running', stage: 'build' })];
const labels = () => [...document.querySelectorAll('.pm-nav > .pm-nav-tab, .pm-end > .pm-nav-tab')].map((a) => a.textContent);
const count = (tab: string) => document.querySelector(`.pm-nav > [data-action="pm-${tab}"] [data-count="${tab}"]`)?.textContent;

describe('PmShell tab counts', () => {
  it('draws each of the four counts on its tab, with thousands separators', async () => {
    serve(() => ({ rows: ROWS, next: null, counts: { projects: 9, reqs: 612, commits: 1284, evidence: 506 } }));
    location.hash = '#/pm/tasks';
    render(<V3App />);
    await waitFor(() => expect(count('projects')).toBe('9'));
    expect([count('reqs'), count('commits'), count('evidence')]).toEqual(['612', '1,284', '506']);
    expect(labels()).toEqual(['專案9', '任務2', '需求612', 'Commit1,284', '證據506', '花費', '設定', '側欄']);
    const menu = document.querySelector('.pm-menu [data-action="pm-commits"] [data-count="commits"]');
    expect(menu?.textContent).toBe('1,284');
  });

  it('a response with no counts draws no number on those four tabs', async () => {
    serve(() => ({ rows: ROWS, next: null }));
    location.hash = '#/pm/tasks';
    render(<V3App />);
    await waitFor(() => expect(document.querySelector('[data-count="tasks"]')?.textContent).toBe('2'));
    expect(['projects', 'reqs', 'commits', 'evidence'].map(count)).toEqual([undefined, undefined, undefined, undefined]);
    expect(labels()).toEqual(['專案', '任務2', '需求', 'Commit', '證據', '花費', '設定', '側欄']);
  });
});
