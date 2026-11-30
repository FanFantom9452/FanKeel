// station-ui/src/v3/pm/Tasks-age.test.tsx — station-123：在跑的列在狀態格寫「在跑 N 分前」，N 從列的 updatedAt（ms）算到現在；
// 等你批准、停了，和沒有 updatedAt 的列（舊 server）照舊只寫狀態。
import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { rowOf, serve } from './fixtures';
import { ageOf, TasksTab } from './Tasks';

beforeEach(() => resetApi());
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

const CLOCK = Date.parse('2026-11-28T12:00:00.000Z');
const MIN = 60e3;
const cells = () => [...document.querySelectorAll('[data-block="task-table"] tbody tr')].map((tr) => tr.children[0].textContent);

describe('ageOf', () => {
  it('counts whole minutes, then hours, then days', () => {
    expect(ageOf(CLOCK - 30e3, CLOCK)).toBe('剛剛');
    expect(ageOf(CLOCK - 5 * MIN, CLOCK)).toBe('5 分前');
    expect(ageOf(CLOCK - 59 * MIN - 59e3, CLOCK)).toBe('59 分前');
    expect(ageOf(CLOCK - 60 * MIN, CLOCK)).toBe('1 小時前');
    expect(ageOf(CLOCK - 3 * 60 * MIN, CLOCK)).toBe('3 小時前');
    expect(ageOf(CLOCK - 2 * 24 * 60 * MIN, CLOCK)).toBe('2 天前');
  });

  it('a clock behind updatedAt says 剛剛, not a negative count', () => {
    expect(ageOf(CLOCK + 5 * MIN, CLOCK)).toBe('剛剛');
  });
});

describe('TasksTab age', () => {
  it('a running row says 在跑 N 分前; gate, stopped and a row with no updatedAt do not', async () => {
    // 減掉多 1 秒：render 比這裡晚幾毫秒，整數分鐘仍是 7。
    const at = Date.now() - 7 * MIN - 1000;
    serve(() => ({ rows: [
      { ...rowOf('T1', { state: 'running', stage: 'build' }), updatedAt: at },
      { ...rowOf('T2', { state: 'gate' }), updatedAt: at },
      { ...rowOf('T3', { state: 'stopped', stage: 'design' }), updatedAt: at },
      rowOf('T4', { state: 'running', stage: 'build' }),
    ], next: null }));
    render(<TasksTab id={null} query={new URLSearchParams('seg=all')} />);
    await waitFor(() => expect(cells()).toHaveLength(4));
    expect(cells()).toEqual(['在跑 7 分前', '等你批准', '停了', '在跑']);
    expect(document.querySelectorAll('tbody [data-age]')).toHaveLength(1);
  });
});
