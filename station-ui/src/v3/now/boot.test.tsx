// station-ui/src/v3/now/boot.test.tsx — station-118：v3 分頁輪詢打到重啟後的 station（boot 換了）或程式已換（stale），頂列下出現橫幅。
import { fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { Shell } from '../Shell';
import { bootState, RestartBanner } from './boot';

// Shell 只讀 waiting、running、recent；其餘欄位照 NowPayload 給空的。
const nowBody = (boot: string, stale = false) => ({
  at: 1, waiting: [], running: [], recent: [], counts: {}, quota: [],
  spend: { today: 0, week: 0, total30: 0, days: [] }, boot, stale,
});

// now.json 依序回 bodies 裡的每一份，用完就一直回最後一份。
function nowSequence(bodies: unknown[]) {
  let n = 0;
  const f = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (!url.startsWith('/station/v3/now.json')) return new Response('{}', { status: 200 });
    const body = bodies[Math.min(n, bodies.length - 1)];
    n += 1;
    return new Response(JSON.stringify(body), { status: 200 });
  });
  vi.stubGlobal('fetch', f);
  return f;
}
const banner = () => document.querySelector('[data-block="shell-restart"]');

beforeEach(() => {
  resetApi();
  location.hash = '#/';
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('bootState', () => {
  it('is same until a boot other than the first arrives, and stale when the disk moved', () => {
    expect(bootState(null, null)).toBe('same');
    expect(bootState('1-aaaaaaaaaaaa', { boot: '1-aaaaaaaaaaaa', stale: false })).toBe('same');
    expect(bootState('1-aaaaaaaaaaaa', { boot: '1-bbbbbbbbbbbb', stale: false })).toBe('restarted');
    expect(bootState('1-aaaaaaaaaaaa', { boot: '1-aaaaaaaaaaaa', stale: true })).toBe('stale');
    expect(bootState('1-aaaaaaaaaaaa', { boot: '1-bbbbbbbbbbbb', stale: true })).toBe('restarted');
    expect(bootState('1-aaaaaaaaaaaa', {})).toBe('same');
  });
});

describe('Shell restart banner', () => {
  it('shows no banner while every poll names the boot the page first saw', async () => {
    const f = nowSequence([nowBody('7-aaaaaaaaaaaa')]);
    render(<Shell><p>頁</p></Shell>);
    await waitFor(() => expect(f).toHaveBeenCalled());
    await waitFor(() => expect(document.querySelector('[data-count="waiting"]')?.textContent).toBe('0'));
    expect(banner()).toBeNull();
  });

  it('shows the restarted banner once a poll reaches a station with another boot', async () => {
    nowSequence([nowBody('7-aaaaaaaaaaaa'), nowBody('9-bbbbbbbbbbbb')]);
    render(<Shell><p>頁</p></Shell>);
    await waitFor(() => expect(banner()).not.toBeNull(), { timeout: 5000 });
    expect(banner()?.getAttribute('data-state')).toBe('restarted');
    expect(banner()?.getAttribute('role')).toBe('alert');
  });

  it('shows the stale banner when the station says its code changed on disk', async () => {
    nowSequence([nowBody('7-aaaaaaaaaaaa', true)]);
    render(<Shell><p>頁</p></Shell>);
    await waitFor(() => expect(banner()?.getAttribute('data-state')).toBe('stale'));
  });
});

describe('RestartBanner', () => {
  it('draws nothing for same, and a 44 px reload button that calls onReload otherwise', () => {
    const { container } = render(<RestartBanner state="same" />);
    expect(container.innerHTML).toBe('');
    const onReload = vi.fn();
    render(<RestartBanner state="restarted" onReload={onReload} />);
    const button = document.querySelector('[data-action="reload"]') as HTMLElement;
    const classes = button.className.split(/\s+/);
    expect(classes).toContain('min-h-11');
    expect(classes).toContain('min-w-11');
    expect(document.querySelector('[data-block="shell-restart"]')?.textContent).toContain('station 重新啟動過了');
    fireEvent.click(button);
    expect(onReload).toHaveBeenCalledTimes(1);
  });
});
