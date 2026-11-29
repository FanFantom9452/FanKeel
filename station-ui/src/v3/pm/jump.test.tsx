// station-ui/src/v3/pm/jump.test.tsx — 詳情的跳轉鈕（station-ui-29）：只捲 .pm-detail 自己的 scrollTop，不呼叫 scrollIntoView（它會連 overflow:hidden 的外殼一起捲，整頁上移、露出黑帶）。
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { Detail } from './Detail';
import { rowOf, serve, threadOf } from './fixtures';

beforeEach(() => resetApi());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Detail jump buttons', () => {
  it.each([
    ['需求線', 'pm-th'],
    ['程式', 'pm-dc'],
    ['花費', 'pm-ds'],
  ])('%s scrolls only the detail pane to #%s', async (label, target) => {
    const into = vi.spyOn(Element.prototype, 'scrollIntoView');
    serve(() => threadOf());
    render(<Detail id="T1" row={rowOf('T1')} onClose={() => {}} />);
    await screen.findByText('推播走 lib/webpush.js，失敗時直接丟掉');
    const pane = document.querySelector('.pm-detail') as HTMLElement;
    const el = document.getElementById(target) as HTMLElement;
    let top = 40;
    Object.defineProperty(pane, 'scrollTop', { configurable: true, get: () => top, set: (v: number) => { top = v; } });
    vi.spyOn(pane, 'getBoundingClientRect').mockReturnValue({ top: 100 } as DOMRect);
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({ top: 400 } as DOMRect);
    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(into).not.toHaveBeenCalled();
    // 40 已捲 + (400 − 100) 目標離窗格頂的距離
    expect(top).toBe(340);
  });
});
