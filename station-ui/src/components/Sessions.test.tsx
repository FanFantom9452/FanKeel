import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Sessions } from './Sessions';
import type { PageProps } from '@/lib/route';

// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Sessions.css'), 'utf8');
// 清掉在 8 秒後或卸載時才 POST；這裡的 station 一律回成功。
beforeEach(() => { vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, text: async () => '{"cleared":1,"refused":[]}' }) as unknown as Response)); });
afterEach(() => { vi.unstubAllGlobals(); });

const NOW = new Date(2026, 10, 17, 12, 0, 0).getTime();
const H = 36e5;
const OK = { loading: false, hasData: true, error: null, readAt: NOW };
const mk = (i: number, over: Record<string, unknown> = {}) => ({
  id: 'sess' + String(i).padStart(4, '0') + '-x', root: 'r', task: '任務 ' + i,
  project: i % 2 ? 'Trovara' : 'fankeel', pkey: i % 2 ? 'r/Trovara' : 'r/fankeel', state: 'down', stage: 'land',
  route: ['survey', 'plan', 'land'], updated: NOW - i * H, started: NOW - i * H - 6e5,
  usd: i + 1, agentUsd: 0, agents: 2, requests: 5, clock: 6e5, hasDetail: true, ...over,
});
// 十個走到 land，兩個停了沒收超過 12 小時（整批清得掉）。
const TWELVE = Array.from({ length: 12 }, (_, i) => mk(i, i < 10 ? {} : { state: 'stale', stage: 'build', updated: NOW - (20 + i) * H, started: NOW - (20 + i) * H - 6e5 }));
function propsOf(sessions: unknown[], over: Record<string, unknown> = {}, query = '') {
  return {
    data: { sessions, serve: true, nonce: 'n1', plugin: 'P' }, load: OK, now: NOW,
    route: { page: 'work', legacy: 'sessions', parts: [], query: new URLSearchParams(query) },
    go: vi.fn(), reload: vi.fn(), openGate: vi.fn(), ...over,
  } as unknown as PageProps;
}
const draw = (sessions: unknown[] = TWELVE, over: Record<string, unknown> = {}, query = '') => render(<Sessions {...propsOf(sessions, over, query)} />);
const rows = (c: HTMLElement) => [...c.querySelectorAll('[data-block="ss-list"] tbody tr[data-row]')].map((r) => r.getAttribute('data-row'));
const block = (c: HTMLElement, b: string) => c.querySelector(`[data-block="${b}"]`);
const tick = (c: HTMLElement, i: number) => fireEvent.click(c.querySelector(`[data-tick="sess${String(i).padStart(4, '0')}-x"]`)!);
const cmp = (c: HTMLElement) => c.querySelector('[data-block="ss-list"] [data-action="compare"]') as HTMLButtonElement;

describe('Sessions', () => {
  it('opens on what needs you, four KPI tiles, and ten rows a page of the last 7 days', () => {
    const { container } = draw();
    expect(block(container, 'ss-need')!.textContent).toContain('2 個 session 停了沒收');
    const kpi = block(container, 'ss-kpi')!.textContent;
    for (const w of ['近 7 天', '停了沒收', '近 7 天花費', '近 30 天每件落地']) expect(kpi).toContain(w);
    expect((screen.getByLabelText('期間') as HTMLSelectElement).value).toBe('7');
    expect(rows(container)).toHaveLength(10);
    expect(container.querySelector('[data-block="ss-list"] nav')?.textContent).toContain('第 1–10 筆，共 12 筆');
    fireEvent.click(screen.getByRole('button', { name: '第 2 頁' }));
    expect(rows(container)).toEqual(['sess0010-x', 'sess0011-x']);
  });
  it('a clock behind the data (render freezes Date at 2026-01-01) still says how long the stale ones stopped', () => {
    const FROZEN = Date.UTC(2026, 0, 1, 12);
    const { container } = draw(TWELVE, { now: FROZEN, load: { ...OK, readAt: FROZEN } });
    expect(block(container, 'ss-kpi')?.textContent).toContain('最久停了 1 天');
    expect(block(container, 'ss-need')?.textContent).toContain('最久的停了 1 天');
    expect([...container.querySelectorAll('[data-block="ss-stale"] .ss-row-v')].map((v) => v.textContent)).toEqual(['停了 1 天', '停了 1 天']);
    expect(container.textContent).not.toContain('停了 —');
  });
  it('a row reads its state, project and stop; sorting by cost flips on a second press', () => {
    const { container } = draw();
    const first = container.querySelector('[data-row="sess0000-x"]')!;
    expect(first.getAttribute('data-need')).toBe('land');
    expect(first.textContent).toContain('走到 land：任務 0');
    expect(first.textContent).toContain('land3/3');
    fireEvent.click(screen.getByRole('button', { name: '花費' }));
    expect(rows(container)[0]).toBe('sess0011-x');
    fireEvent.click(screen.getByRole('button', { name: '花費' }));
    expect(rows(container)[0]).toBe('sess0000-x');
  });
  it('?st=stop opens on the stale rows; the state filter counts each kind; an empty match names the filters', () => {
    const { container } = draw(TWELVE, {}, 'st=stop');
    expect(rows(container)).toEqual(['sess0010-x', 'sess0011-x']);
    const sel = screen.getByLabelText('狀態') as HTMLSelectElement;
    expect([...sel.options].map((o) => o.textContent)).toEqual(['全部狀態（12）', '在跑（0）', '等你回答（0）', '停了沒收（2）', '走到 land（10）', '已結束，沒走完（0）']);
    fireEvent.change(sel, { target: { value: 'run' } });
    const cell = container.querySelector('[data-block="ss-list"] td[colspan="6"]')!;
    expect(cell.textContent).toContain('沒有 session 符合「在跑、近 7 天」');
    fireEvent.click(cell.querySelector('button')!);
    expect(rows(container)).toHaveLength(10);
  });
  it('the project filter counts each project and keeps only its rows', () => {
    const { container } = draw();
    const sel = screen.getByLabelText('專案') as HTMLSelectElement;
    expect([...sel.options].map((o) => o.textContent)).toEqual(['全部專案（12）', 'fankeel（6）', 'Trovara（6）']);
    fireEvent.change(sel, { target: { value: 'r/Trovara' } });
    expect(rows(container)).toHaveLength(6);
  });
  it('a row with no transcript cannot be ticked, and a fourth tick is refused with the reason', () => {
    const { container } = draw([mk(0), mk(1), mk(2), mk(3), mk(4, { hasDetail: false })]);
    const box = (i: number) => container.querySelector(`[data-tick="sess000${i}-x"]`) as HTMLInputElement;
    expect(box(4).disabled).toBe(true);
    expect(box(4).getAttribute('aria-label')).toContain('沒有 transcript');
    [0, 1, 2].forEach((i) => fireEvent.click(box(i)));
    expect(box(3).disabled).toBe(true);
    expect(box(3).getAttribute('aria-label')).toContain('最多比 3 個');
  });
  it('F4: two ticks enable 比較; it lays them side by side in the same card, and 回到清單 brings the list back', () => {
    const { container } = draw([mk(0), mk(1), mk(2)]);
    expect(cmp(container).disabled).toBe(true);
    tick(container, 0);
    tick(container, 1);
    expect(cmp(container).textContent).toBe('比較 2 個');
    fireEvent.click(cmp(container));
    const card = block(container, 'ss-list')!;
    expect(card.textContent).toContain('比較 2 個 session');
    expect(card.querySelectorAll('table.ssv-cmp thead th[scope="col"]')).toHaveLength(3);
    expect(document.activeElement?.getAttribute('data-action')).toBe('compare-back');
    fireEvent.click(screen.getByRole('button', { name: '回到清單' }));
    expect(rows(container)).toHaveLength(3);
    expect(document.activeElement).toBe(cmp(container));
  });
  it('拿掉 down to one closes the compare and keeps the other tick', () => {
    const { container } = draw([mk(0), mk(1), mk(2)]);
    tick(container, 0);
    tick(container, 1);
    fireEvent.click(cmp(container));
    fireEvent.click(screen.getByRole('button', { name: '拿掉「任務 0」' }));
    expect(container.querySelector('table.ssv-cmp')).toBeNull();
    expect([...container.querySelectorAll('[data-tick]:checked')].map((b) => b.getAttribute('data-tick'))).toEqual(['sess0001-x']);
  });
  it('F3: 清掉這 2 個 takes the stale card away, the banner says nothing waits, the rows read done, and 復原清除 puts them back', () => {
    const { container } = draw();
    fireEvent.click(screen.getByRole('button', { name: '清掉這 2 個' }));
    expect(block(container, 'ss-stale')).toBeNull();
    expect(block(container, 'ss-need')!.textContent).toContain('沒有要你處理的');
    fireEvent.click(screen.getByRole('button', { name: '第 2 頁' }));
    expect(container.querySelector('[data-row="sess0010-x"]')!.getAttribute('data-need')).toBe('done');
    fireEvent.click(screen.getByRole('button', { name: '復原清除' }));
    expect(block(container, 'ss-stale')!.textContent).toContain('停了沒收');
    expect(block(container, 'ss-need')!.textContent).toContain('2 個 session 停了沒收');
  });
  it('哪種做法比較貴 groups the 30-day landings by route, the dearer median first', () => {
    const full = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
    const { container } = draw([mk(0, { usd: 2 }), mk(1, { usd: 6 }), mk(2, { usd: 9, route: full })]);
    const trs = [...block(container, 'ss-routes')!.querySelectorAll('tbody tr')];
    expect(trs.map((t) => t.querySelector('[role="img"]')!.getAttribute('aria-label'))).toEqual(['走過 7 站：survey、design、plan、build、verify、audit、land', '走過 3 站：survey、plan、land']);
    expect(trs.map((t) => [...t.querySelectorAll('.ssv-num')].map((d) => d.textContent))).toEqual([['$9.00', '1'], ['$4.00', '2']]);
  });
  it('no session at all: the list says how to start one, no stale card, and the routes card says none has landed', () => {
    const { container } = draw([]);
    expect(container.querySelector('[data-block="ss-list"] td[colspan="6"]')!.textContent).toContain('還沒有任何 session');
    expect(block(container, 'ss-stale')).toBeNull();
    expect(block(container, 'ss-routes')!.textContent).toContain('近 30 天還沒有任務走到 land');
  });
  it('before the first read the list draws loading', () => {
    const { container } = draw([], { data: null, load: { loading: true, hasData: false, error: null, readAt: null } });
    expect(container.querySelector('[data-block="ss-list"] [data-state="loading"]')).not.toBeNull();
  });
  it('a poll that swaps data keeps the filter and the ticks, and drops a tick whose session left', () => {
    const box = (c: HTMLElement, i: number) => c.querySelector(`[data-tick="sess000${i}-x"]`) as HTMLInputElement;
    const { container, rerender } = draw([mk(0), mk(1), mk(2), mk(4), mk(6)]);
    fireEvent.change(screen.getByLabelText('專案'), { target: { value: 'r/fankeel' } });
    [0, 2, 4].forEach((i) => fireEvent.click(box(container, i)));
    expect(box(container, 6).disabled).toBe(true);
    rerender(<Sessions {...propsOf([mk(0), mk(1), mk(4), mk(6), mk(8)])} />);
    expect(rows(container)).toEqual(['sess0000-x', 'sess0004-x', 'sess0006-x', 'sess0008-x']);
    expect(box(container, 0).checked).toBe(true);
    expect(container.querySelectorAll('tr.is-on')).toHaveLength(2);
    expect(box(container, 6).disabled).toBe(false);
  });
  it('at 412px ss-tabs switches the three cards, one shown at a time; the others carry hidden', () => {
    vi.stubGlobal('innerWidth', 412);
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(max-width: 640px)', media: q, onchange: null, addEventListener() {}, removeEventListener() {} }));
    const { container } = draw();
    const shown = () => ['list', 'stale', 'routes'].map((k) => !(container.querySelector(`[data-pane="${k}"]`) as HTMLElement).hidden);
    const tabs = block(container, 'ss-tabs') as HTMLElement;
    expect(shown()).toEqual([true, false, false]);
    fireEvent.click(within(tabs).getByRole('tab', { name: /停了/ }));
    expect(shown()).toEqual([false, true, false]);
    fireEvent.click(within(tabs).getByRole('tab', { name: /做法/ }));
    expect(shown()).toEqual([false, false, true]);
  });
  it('a window narrowed past 640px after load folds the cards into tabs', () => {
    let narrow = false;
    const fs = new Set<() => void>();
    vi.stubGlobal('matchMedia', (q: string) => ({ get matches() { return narrow; }, media: q, onchange: null,
      addEventListener: (_: string, f: () => void) => fs.add(f), removeEventListener: (_: string, f: () => void) => fs.delete(f) }));
    const { container } = draw();
    const hidden = () => ['list', 'stale', 'routes'].map((k) => (container.querySelector(`[data-pane="${k}"]`) as HTMLElement).hidden);
    expect(hidden()).toEqual([false, false, false]);
    narrow = true;
    act(() => fs.forEach((f) => f()));
    expect(hidden()).toEqual([false, true, true]);
  });
  it('on the phone, clearing the stale rows while their tab is open drops the tab and shows the list again', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(max-width: 640px)', media: q, onchange: null, addEventListener() {}, removeEventListener() {} }));
    const { container } = draw();
    const tabs = block(container, 'ss-tabs') as HTMLElement;
    fireEvent.click(within(tabs).getByRole('tab', { name: /停了/ }));
    fireEvent.click(screen.getByRole('button', { name: '清掉這 2 個' }));
    expect(within(tabs).queryByRole('tab', { name: /停了/ })).toBeNull();
    expect((container.querySelector('[data-pane="list"]') as HTMLElement).hidden).toBe(false);
    expect(within(tabs).getByRole('tab', { name: /清單/ }).getAttribute('aria-selected')).toBe('true');
  });
  it('a later ?st=stop in the route moves the state filter to the stale rows', () => {
    const { container, rerender } = draw();
    expect(rows(container)).toHaveLength(10);
    rerender(<Sessions {...propsOf(TWELVE, {}, 'st=stop')} />);
    expect(rows(container)).toEqual(['sess0010-x', 'sess0011-x']);
    expect((screen.getByLabelText('狀態') as HTMLSelectElement).value).toBe('stop');
  });
  it('取消勾選 clears every compare tick', () => {
    const { container } = draw([mk(0), mk(1), mk(2)]);
    [0, 1, 2].forEach((i) => tick(container, i));
    expect(container.querySelectorAll('[data-tick]:checked')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: '取消勾選' }));
    expect(container.querySelectorAll('[data-tick]:checked')).toHaveLength(0);
    expect(cmp(container).disabled).toBe(true);
    expect(screen.queryByRole('button', { name: '取消勾選' })).toBeNull();
  });
  it('on a desktop no card is hidden', () => {
    const { container } = draw();
    expect([...container.querySelectorAll('[data-pane]')].map((d) => (d as HTMLElement).hidden)).toEqual([false, false, false]);
  });
  it('styles: no sideways page scroll, coarse 44px targets, the side column folds under 1360px', () => {
    expect(css).not.toMatch(/overflow-x/);
    const coarse = css.slice(css.indexOf('@media (pointer: coarse)'));
    expect(coarse.slice(0, coarse.indexOf('\n'))).toContain('44px');
    expect(css).toMatch(/@media \(max-width: 1359px\) \{ \.ss-grid \{ grid-template-columns: minmax\(0, 1fr\)/);
    const { container } = draw();
    expect(container.querySelector('[data-block="ss-list"] table')?.parentElement?.className).toBe('sd-scroll');
  });
  it('a long project name is clipped inside its cell and kept whole on hover', () => {
    const long = 'ymlab-research-notes-2026-autumn-semester-archive';
    const { container } = draw([mk(0, { project: long, pkey: 'r/' + long })]);
    expect(container.querySelector('[data-row="sess0000-x"] .ss-proj [title]')?.getAttribute('title')).toBe(long);
    const cell = css.match(/\.ss-proj \{[^}]*\}/)![0];
    for (const d of ['overflow: hidden', 'text-overflow: ellipsis', 'white-space: nowrap']) expect(cell).toContain(d);
    expect(css).toMatch(/\.ss-proj \.ssv-mid \{ max-inline-size: 100%; \}/);
  });
  it('the tick bar and the pager sit in the card foot, outside the body that scrolls', () => {
    const { container } = draw();
    const card = block(container, 'ss-list')!;
    const foot = card.querySelector(':scope > footer.sd-card-f')!;
    expect(foot.querySelector('nav[aria-label="清單的分頁"]')).not.toBeNull();
    expect(foot.querySelector('[data-action="compare"]')).not.toBeNull();
    expect(card.querySelector('[data-scroll="1"] nav, [data-scroll="1"] [data-action="compare"]')).toBeNull();
  });
  it('styles: from 1360px the grid is the viewport less the 424px around it, and the cards scroll inside', () => {
    const wide = css.slice(css.indexOf('@media (min-width: 1360px)'));
    expect(wide).toMatch(/^@media \(min-width: 1360px\) \{\n  \.ss-grid \{ block-size: max\(28rem, calc\(100dvh - 424px\)\); grid-template-rows: minmax\(0, 1fr\);/);
    expect(wide).toMatch(/\.ss-side \.sd-card-b \{ overflow-y: auto;/);
    expect(wide).toMatch(/\.ss-grid > \.ss-pane > \.sd-card \{ flex: 1; \}/);
  });
});
