// station-ui/src/lib/layout.test.ts — 面板位置 store、PanelMenu 與 worktabs 註冊表。
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { createElement } from 'react';
import { FileDiff } from 'lucide-react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { toast } from 'sonner';
import { PanelMenu, machineUi, resetLayoutForTest, saveUi, useLayoutSync, usePanel } from './layout';
import { registerWorkTab, workTab, workTabs } from './worktabs';
import type { StationData } from './route';
import type { postForm } from './fetch';

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
const ok = () => Promise.resolve({ ok: true as const, data: '' });
const data = (panels: unknown, nonce = 'n1'): StationData => ({ sessions: [], nonce, profiles: { machine: { values: { 'ui.panels': panels, 'ui.files.mode': 'tree' } } } });

let post: Mock<typeof postForm>;
beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); post = vi.fn<typeof postForm>(ok); resetLayoutForTest(post); });
afterEach(() => { vi.useRealTimers(); vi.mocked(toast.error).mockClear(); });
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(400); });

describe('usePanel', () => {
  it('starts on the fallback, moves at once, and saves one merged POST after 400 ms', async () => {
    renderHook(() => useLayoutSync(data(undefined)));
    const { result } = renderHook(() => usePanel('changes', 'right'));
    expect(result.current.side).toBe('right');
    act(() => result.current.setSide('left'));
    act(() => result.current.setSide('bottom'));
    expect(result.current.side).toBe('bottom');
    expect(JSON.parse(localStorage.getItem('fk.panels')!)).toEqual({ changes: 'bottom' });
    expect(post).not.toHaveBeenCalled();
    await settle();
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/profile', { nonce: 'n1', scope: 'machine', key: 'ui.panels', value: 'changes:bottom' });
  });
  it('drops the key when a panel goes back to its fallback', async () => {
    const { result } = renderHook(() => usePanel('changes', 'right'));
    act(() => result.current.setSide('hidden'));
    await settle();
    act(() => result.current.setSide('right'));
    await settle();
    expect(post).toHaveBeenLastCalledWith('/profile', expect.objectContaining({ value: '' }));
  });
  it('reverts to the last saved place and says so when the save fails', async () => {
    resetLayoutForTest(vi.fn(() => Promise.resolve({ ok: false as const, status: 409, why: 'does not parse' })));
    const { result } = renderHook(() => usePanel('changes', 'right'));
    act(() => result.current.setSide('left'));
    await settle();
    expect(result.current.side).toBe('right');
    expect(toast.error).toHaveBeenCalledWith('面板位置沒有存起來，已退回', { description: 'does not parse' });
  });
  it('takes ui.panels from the first poll only, so an open page is not rearranged by another window', () => {
    const sync = renderHook(({ d }) => useLayoutSync(d), { initialProps: { d: data({ sessions: 'right' }) } });
    const { result } = renderHook(() => usePanel('sessions', 'left'));
    expect(result.current.side).toBe('right');
    sync.rerender({ d: data({ sessions: 'bottom' }) });
    expect(result.current.side).toBe('right');
  });
  it('adopts a first poll whose machine profile has no ui.panels over a stale mirror, but leaves the mirror when there is no machine profile', () => {
    localStorage.setItem('fk.panels', JSON.stringify({ changes: 'bottom' }));
    resetLayoutForTest(post);
    renderHook(() => useLayoutSync({ sessions: [], nonce: 'n1' }));
    const { result } = renderHook(() => usePanel('changes', 'right'));
    expect(result.current.side).toBe('bottom');
    resetLayoutForTest(post);
    renderHook(() => useLayoutSync({ sessions: [], nonce: 'n1', profiles: { machine: { values: {} } } }));
    expect(result.current.side).toBe('right');
    expect(JSON.parse(localStorage.getItem('fk.panels')!)).toEqual({});
  });
  it('leaves a stale mirror in place when the first poll says the machine profile file is unreadable', () => {
    localStorage.setItem('fk.panels', JSON.stringify({ changes: 'bottom' }));
    resetLayoutForTest(post);
    renderHook(() => useLayoutSync({ sessions: [], nonce: 'n1', profiles: { machine: { values: {}, sources: {}, unreadable: ['C:/cfg/profile.json'] } } }));
    const { result } = renderHook(() => usePanel('changes', 'right'));
    expect(result.current.side).toBe('bottom');
    expect(JSON.parse(localStorage.getItem('fk.panels')!)).toEqual({ changes: 'bottom' });
  });
  it('adopts a first poll whose machine profile lists no unreadable file over a stale mirror', () => {
    localStorage.setItem('fk.panels', JSON.stringify({ changes: 'bottom' }));
    resetLayoutForTest(post);
    renderHook(() => useLayoutSync({ sessions: [], nonce: 'n1', profiles: { machine: { values: {}, unreadable: [] } } }));
    const { result } = renderHook(() => usePanel('changes', 'right'));
    expect(result.current.side).toBe('right');
    expect(JSON.parse(localStorage.getItem('fk.panels')!)).toEqual({});
  });
  it('keeps the width in localStorage only, clamped to 160–720', () => {
    const { result } = renderHook(() => usePanel('changes', 'right'));
    act(() => result.current.setWidth(1000));
    expect(result.current.width).toBe(720);
    expect(localStorage.getItem('fk.panel.changes.w')).toBe('720');
    expect(post).not.toHaveBeenCalled();
  });
});

describe('machineUi and saveUi', () => {
  it('reads the machine ui.* values, falling back to the builtins', () => {
    expect(machineUi(data({ changes: 'left', x: 'top' }))).toEqual({ panels: { changes: 'left' }, filesMode: 'tree', landing: 'now' });
    expect(machineUi(null)).toEqual({ panels: {}, filesMode: 'changes', landing: 'now' });
  });
  it('posts one machine key with the nonce it is given', async () => {
    expect(await saveUi('ui.landing', 'work', 'n9')).toEqual({ ok: true, data: '' });
    expect(post).toHaveBeenCalledWith('/profile', { nonce: 'n9', scope: 'machine', key: 'ui.landing', value: 'work' });
  });
});

describe('PanelMenu', () => {
  it('offers the four places and reset, ticks the current one, and closes after a pick', () => {
    renderHook(() => usePanel('changes', 'right'));
    render(createElement(PanelMenu, { id: 'changes', label: '改的檔' }));
    fireEvent.click(screen.getByRole('button', { name: '改的檔 面板選單' }));
    const items = screen.getAllByRole('menuitemradio');
    expect(items.map((i) => i.textContent)).toEqual(['移到左側', '移到右側', '移到下方', '隱藏']);
    expect(items[1].getAttribute('aria-checked')).toBe('true');
    expect((screen.getByRole('menuitem', { name: '放回預設位置' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('位置會自動記住')).toBeTruthy();
    fireEvent.click(items[2]);
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '改的檔 面板選單' }));
    expect(screen.getAllByRole('menuitemradio')[2].getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('menuitem', { name: '放回預設位置' }));
    fireEvent.click(screen.getByRole('button', { name: '改的檔 面板選單' }));
    expect(screen.getAllByRole('menuitemradio')[1].getAttribute('aria-checked')).toBe('true');
  });
});

describe('worktabs', () => {
  it('puts diff first, then the rest in registration order; re-registering a key keeps its place', () => {
    const r = () => null;
    registerWorkTab({ key: 'gate', icon: FileDiff, label: 'x', render: r });
    registerWorkTab({ key: 'chat', icon: FileDiff, label: '對話', render: r });
    registerWorkTab({ key: 'gate', icon: FileDiff, label: 'Gate', render: r });
    registerWorkTab({ key: 'diff', icon: FileDiff, label: 'diff', render: r });
    expect(workTabs().map((t) => t.label)).toEqual(['diff', 'Gate', '對話']);
    expect(workTab('chat')?.label).toBe('對話');
    expect(workTab('nope')).toBeNull();
  });
});
