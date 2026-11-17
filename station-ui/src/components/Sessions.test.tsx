import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Sessions } from './Sessions';
import type { PageProps } from '@/lib/route';

// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Sessions.css'), 'utf8');

const NOW = new Date(2026, 10, 17, 12, 0, 0).getTime();
const OK = { loading: false, hasData: true, error: null, readAt: NOW };
const mk = (i: number, over: Record<string, unknown> = {}) => ({
  id: 'sess' + String(i).padStart(4, '0') + '-x', root: 'r', task: '任務 ' + i,
  project: i % 2 ? 'Trovara' : 'fankeel', pkey: i % 2 ? 'r/Trovara' : 'r/fankeel', state: 'down', stage: 'land',
  route: ['survey', 'plan', 'land'], updated: NOW - i * 36e5, started: NOW - i * 36e5 - 6e5,
  usd: i + 1, agentUsd: 0, agents: 2, requests: 5, clock: 6e5, hasDetail: true, ...over,
});
function propsOf(sessions: unknown[], over: Record<string, unknown> = {}) {
  return {
    data: { sessions }, load: OK, now: NOW, route: { page: 'sessions', parts: [], query: new URLSearchParams() },
    go: vi.fn(), reload: vi.fn(), openGate: vi.fn(), ...over,
  } as unknown as PageProps;
}
function draw(sessions: unknown[] = Array.from({ length: 12 }, (_, i) => mk(i)), over: Record<string, unknown> = {}) {
  return render(<Sessions {...propsOf(sessions, over)} />);
}
const rows = (c: HTMLElement) => [...c.querySelectorAll('[data-block="sessions-list"] tbody tr')].map((r) => r.getAttribute('data-row'));
const rule = (sel: string) => {
  const at = css.indexOf(sel + ' {');
  return at < 0 ? '' : css.slice(at, css.indexOf('}', at));
};

describe('Sessions', () => {
  it('draws the head, four periods with 近 30 天 pressed and ten rows a page', () => {
    const { container } = draw();
    expect(screen.getByRole('heading', { level: 1, name: '最近' })).toBeTruthy();
    const pts = container.querySelectorAll('[data-block="sessions-periods"] [data-period]');
    expect([...pts].map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true', 'false']);
    expect(rows(container)).toHaveLength(10);
    expect(container.querySelector('[data-block="sessions-list"] nav')?.textContent).toContain('第 1–10 筆，共 12 筆');
    fireEvent.click(screen.getByRole('button', { name: '第 2 頁' }));
    expect(rows(container)).toEqual(['sess0010-x', 'sess0011-x']);
  });
  it('sorts by cost when its header is pressed, and a second press flips the order', () => {
    const { container } = draw();
    fireEvent.click(screen.getByRole('button', { name: '花費' }));
    expect(rows(container)[0]).toBe('sess0011-x');
    expect(container.querySelector('th[aria-sort]')?.getAttribute('aria-sort')).toBe('descending');
    fireEvent.click(screen.getByRole('button', { name: '花費' }));
    expect(rows(container)[0]).toBe('sess0000-x');
  });
  it('the project filter counts each project and keeps only its rows; 重設篩選 brings them back', () => {
    const { container } = draw();
    const sel = screen.getByLabelText('專案') as HTMLSelectElement;
    expect([...sel.options].map((o) => o.textContent)).toEqual(['全部專案（12）', 'fankeel（6）', 'Trovara（6）']);
    fireEvent.change(sel, { target: { value: 'r/Trovara' } });
    expect(rows(container)).toHaveLength(6);
    fireEvent.click(screen.getByRole('button', { name: '重設篩選' }));
    expect(rows(container)).toHaveLength(10);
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
  it('filters that leave nothing name them in a cell under the kept header, and 重設篩選 there brings the rows back', () => {
    const { container } = draw();
    fireEvent.change(screen.getByLabelText('專案'), { target: { value: 'r/Trovara' } });
    fireEvent.change(screen.getByLabelText('花費'), { target: { value: '100' } });
    const cell = container.querySelector('[data-block="sessions-list"] thead + tbody td[colspan="5"]')!;
    expect(cell.textContent).toContain('沒有 session 符合「Trovara、花費 ≥ $100、近 30 天」。放寬一個條件，或全部重設。');
    expect(container.querySelector('#ss-cap')).not.toBeNull();
    fireEvent.click(cell.querySelector('button')!);
    expect(rows(container)).toHaveLength(10);
  });
  it('when only the period leaves nothing the cell names it, and its 重設篩選 widens to 全部時間', () => {
    const { container } = draw([mk(0, { updated: NOW - 40 * 864e5, started: NOW - 40 * 864e5 })]);
    expect(container.querySelector('[data-reset]')).toBeNull();
    const cell = container.querySelector('[data-block="sessions-list"] tbody td[colspan="5"]')!;
    expect(cell.textContent).toContain('沒有 session 符合「近 30 天」');
    fireEvent.click(cell.querySelector('button')!);
    expect(rows(container)).toEqual(['sess0000-x']);
    expect(container.querySelector('[data-period=""]')?.getAttribute('aria-pressed')).toBe('true');
  });
  it('an empty registry keeps the list header and offers no reset, since nothing is filtered away', () => {
    const { container } = draw([]);
    const cell = container.querySelector('[data-block="sessions-list"] tbody td[colspan="5"]')!;
    expect(cell.textContent).toContain('還沒有任何 session');
    expect(cell.querySelector('button')).toBeNull();
    expect(container.querySelector('[data-block="sessions-list"] thead')).not.toBeNull();
  });
  it('a period whose sessions use only models the price table lacks draws its card disabled and says why', () => {
    const today = [{ day: '2026-11-17', usd: 0 }];
    const sessions = [0, 1].map((i) => mk(i, { usd: 0, unpriced: ['claude-x'], days: today }));
    const { container } = draw(sessions, { data: { sessions, pricesVerified: '2026-11-04' } });
    const card = container.querySelector('[data-block="sessions-periods"] [data-period="30"]')!;
    expect(card.tagName).toBe('DIV');
    expect(card.getAttribute('aria-disabled')).toBe('true');
    expect(card.querySelector('.ssv-pt-usd [aria-label="沒有資料"]')).not.toBeNull();
    expect(card.textContent).toContain('2 個 session');
    expect(container.querySelector('[data-period=""]')?.tagName).toBe('BUTTON');
    const alert = container.querySelector('[data-block="sessions-periods"] [role="alert"]')!;
    expect(alert.textContent).toContain('花費算不出來');
    expect(alert.textContent).toContain('價目表 2026-11-04');
    expect(alert.querySelector('a')?.getAttribute('href')).toBe('#/settings');
    fireEvent.click(screen.getByRole('button', { name: /全部時間/ }));
    expect(container.querySelector('[data-block="sessions-periods"] [role="alert"]')).toBeNull();
  });
  it('a period with any priced spend draws its figure and no alert', () => {
    const { container } = draw([mk(0, { usd: 0, unpriced: ['claude-x'] }), mk(1, { days: [{ day: '2026-11-17', usd: 2 }] })]);
    expect(container.querySelector('[data-period="30"]')?.textContent).toContain('花費 $2.00');
    expect(container.querySelector('[data-block="sessions-periods"] [role="alert"]')).toBeNull();
  });
  it('before the first read the periods and the list draw loading, and the counts are dashes', () => {
    const { container } = draw([], { data: null, load: { loading: true, hasData: false, error: null, readAt: null } });
    expect(container.querySelectorAll('[data-state="loading"]')).toHaveLength(2);
    expect(container.querySelector('[data-block="sessions-now"] [aria-label="沒有資料"]')).not.toBeNull();
  });
  it('a failed first read draws the reason in the periods and the list, the list heading kept', () => {
    const error = { why: '連不上 station serve', next: '確認 station serve 還在跑' };
    const { container } = draw([], { data: null, load: { loading: false, hasData: false, error, readAt: null } });
    const errs = container.querySelectorAll('[data-state="error"][role="alert"]');
    expect(errs).toHaveLength(2);
    expect(errs[1].closest('[data-block="sessions-list"]')).not.toBeNull();
    expect(errs[1].textContent).toContain('連不上 station serve');
    expect(container.querySelector('#ss-cap')).not.toBeNull();
  });
  it('a registry with no session draws one 近 30 天 card and how to start one', () => {
    const { container } = draw([]);
    const pts = container.querySelectorAll('[data-block="sessions-periods"] [data-period]');
    expect([...pts].map((b) => b.getAttribute('data-period'))).toEqual(['30']);
    expect(pts[0].textContent).toContain('花費 $0');
    expect(container.querySelector('[data-block="sessions-periods"]')?.textContent).toContain('還沒有任何 session');
    const now = container.querySelector('[data-block="sessions-now"]')!;
    expect(now.textContent).toContain('沒有 session 在跑');
    expect(now.textContent).toContain('沒有 gate 等你回答');
    expect(now.getAttribute('href')).toBe('#/live');
  });
  it('the now strip counts live, gated and stale sessions, the live count behind a green dot', () => {
    const { container } = draw([mk(0, { state: 'live' }), mk(1, { state: 'live', gateAt: NOW }), mk(2, { state: 'stale' })]);
    const now = container.querySelector('[data-block="sessions-now"]')!;
    expect(now.textContent).toContain('1 個在跑');
    expect(now.textContent).toContain('1 個 gate 等你回答');
    expect(now.textContent).toContain('1 個可能已停');
    expect(now.querySelector('.bg-sd-ok')).not.toBeNull();
  });
  it('extremes: thousands of sessions read with separators, the pager folds pages, missing values are dashes', () => {
    const many = Array.from({ length: 1340 }, (_, i) => mk(i, { updated: NOW - i * 6e4, started: NOW - i * 6e4 }));
    many[0] = mk(0, { task: '', usd: 0, clock: null, updated: NOW, started: NOW });
    const { container } = draw(many);
    const p30 = container.querySelector('[data-period="30"]')!;
    expect(p30.querySelector('.ssv-pt-n b')?.textContent).toBe('1,340');
    expect(container.querySelector('[data-block="sessions-list"] nav')?.textContent).toContain('共 1,340 筆');
    expect(screen.getByRole('button', { name: '第 134 頁' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '第 10 頁' })).toBeNull();
    const first = container.querySelector('[data-row="sess0000-x"]')!;
    expect(first.querySelector('.ssv-task.ssv-un')?.textContent).toBe('（未命名）');
    expect(first.querySelectorAll('[aria-label="沒有資料"]')).toHaveLength(2);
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
  it('styles: coarse pointers get 44px targets, under 640px the periods stack, long names wrap, scroll stays on .sd-scroll', () => {
    const coarse = css.slice(css.indexOf('@media (pointer: coarse)'));
    for (const sel of ['.ssv-ck', '.ssv-sel select', '.ssv-sort', '.ssv-now']) expect(coarse).toContain(sel);
    expect(coarse.slice(0, coarse.indexOf('}'))).toContain('44px');
    const narrow = css.slice(css.indexOf('@media (max-width: 639px)'));
    expect(narrow.slice(0, narrow.indexOf('}'))).toMatch(/\.ssv-pts \{ grid-template-columns: minmax\(0, 1fr\)/);
    expect(rule('.ssv-task')).toContain('overflow-wrap: anywhere');
    expect(css).not.toMatch(/overflow-x/);
    expect(narrow.slice(0, narrow.indexOf('\n'))).toMatch(/\.ssv-filters \{ grid-template-columns: minmax\(0, 1fr\)/);
    expect(rule('.ssv-list')).toMatch(/min-inline-size: \d+rem/);
    expect(rule('.ssv-list thead th')).toContain('font-weight: 500');
    expect(rule('.ssv-list thead th')).toContain('white-space: nowrap');
    expect(rule('.ssv-num .ssv-sort')).toContain('row-reverse');
    const { container } = draw();
    expect(container.querySelector('[data-block="sessions-list"] table')?.parentElement?.className).toBe('sd-scroll');
  });
});

describe('Sessions compare tray', () => {
  const tick = (c: HTMLElement, i: number) => fireEvent.click(c.querySelector(`[data-tick="sess000${i}-x"]`)!);
  const cmp = (c: HTMLElement) => c.querySelector('[data-block="sessions-compare"] [data-action="compare"]') as HTMLButtonElement;
  it('two ticks enable compare; pressing it lays the two side by side and the button says so', () => {
    const tokens = { input: 1000, output: 500, cacheRead: 1500000 };
    const { container } = draw([mk(0, { days: [{ day: '2026-11-17', usd: 1, tokens }] }), mk(1), mk(2)]);
    expect(cmp(container).disabled).toBe(true);
    expect(cmp(container).textContent).toBe('比較（已勾 0／最多 3）');
    tick(container, 0);
    expect(cmp(container).textContent).toBe('比較（已勾 1／最多 3）');
    tick(container, 1);
    expect(cmp(container).disabled).toBe(false);
    expect(cmp(container).textContent).toBe('比較 2 個 session');
    fireEvent.click(cmp(container));
    const table = container.querySelector('[data-block="sessions-compare"] table')!;
    expect(table.querySelectorAll('thead th[scope="col"]')).toHaveLength(3);
    expect(cmp(container).textContent).toBe('已並排這 2 個');
    expect(cmp(container).disabled).toBe(true);
    const row = (label: string) => [...table.querySelectorAll('tbody tr')].find((r) => r.querySelector('th')?.textContent === label)!;
    expect(row('花費').querySelector('.ssv-top')?.textContent).toContain('多 $1.00');
    expect(row('token').textContent).toContain('1.5M');
    expect(document.activeElement?.id).toBe('cmp-h');
  });
  it('the compare table head starts with a labelled column header, not an empty cell', () => {
    const { container } = draw([mk(0), mk(1)]);
    tick(container, 0);
    tick(container, 1);
    fireEvent.click(cmp(container));
    const first = container.querySelector('[data-block="sessions-compare"] thead tr')!.firstElementChild!;
    expect(first.tagName).toBe('TH');
    expect(first.getAttribute('scope')).toBe('col');
    expect(first.querySelector('.sr-only')?.textContent).toBe('項目');
  });
  it('the compare table keeps a min width so .sd-scroll scrolls at 412 instead of squeezing the columns', () => {
    expect(css).toMatch(/\.ssv-cmp \{[^}]*min-inline-size: 28rem/);
  });
  it('at 639px the tray pads 16px, the key column shrinks to 5rem and picks stack in one column', () => {
    const m = css.match(/@media \(max-width: 639px\) \{ \.ssv-tray-head[^\n]*/)?.[0] ?? '';
    expect(m).toMatch(/\.ssv-tray-head, \.ssv-tray-body \{ padding-inline: 16px/);
    expect(m).toMatch(/\.ssv-cmp-kcol \{ inline-size: 5rem/);
    expect(m).toMatch(/\.ssv-picks\[data-n="3"\] \{ grid-template-columns: minmax\(0, 1fr\)/);
  });
  it('a third tick after comparing leaves the old table marked stale; 拿掉 down to one closes it', () => {
    const { container } = draw([mk(0), mk(1), mk(2)]);
    tick(container, 0);
    tick(container, 1);
    fireEvent.click(cmp(container));
    tick(container, 2);
    expect(container.querySelector('.ssv-stale table')).not.toBeNull();
    expect(screen.getByRole('status').textContent).toContain('表上還是之前的 2 個');
    expect(cmp(container).disabled).toBe(false);
    expect(cmp(container).textContent).toBe('比較 3 個 session');
    fireEvent.click(screen.getByRole('button', { name: '拿掉「任務 0」' }));
    expect(container.querySelector('[data-block="sessions-compare"] table')).toBeNull();
    expect(container.querySelectorAll('.ssv-pick')).toHaveLength(2);
    expect(cmp(container).disabled).toBe(false);
    expect(document.activeElement?.id).toBe('cmp-h');
  });
  it('取消勾選 empties the tray and the list ticks', () => {
    const { container } = draw([mk(0), mk(1)]);
    tick(container, 0);
    tick(container, 1);
    fireEvent.click(screen.getByRole('button', { name: '取消勾選' }));
    expect(container.querySelectorAll('[data-tick]:checked')).toHaveLength(0);
    expect(container.querySelector('.ssv-tray-empty')).not.toBeNull();
    expect(document.activeElement?.id).toBe('cmp-h');
  });
  it('before two ticks the tray says why compare waits: empty, one pick beside a 再勾一個 slot, then three heads', () => {
    const { container } = draw([mk(0), mk(1), mk(2)]);
    const why = () => container.querySelector('#cmp-why')!.textContent;
    expect(container.querySelector('.ssv-tray-empty')).not.toBeNull();
    expect(why()).toBe('勾兩到三列來比較，翻頁也記得。');
    expect(screen.getByRole('button', { name: '取消勾選' })).toHaveProperty('disabled', true);
    tick(container, 0);
    expect(why()).toBe('已勾 1 個，再勾一個才能比較。');
    expect(cmp(container).disabled).toBe(true);
    expect(cmp(container).getAttribute('aria-describedby')).toBe('cmp-why');
    expect(cmp(container).textContent).toBe('比較（已勾 1／最多 3）');
    expect(container.querySelector('.ssv-pick-slot')?.textContent).toContain('再勾一個');
    tick(container, 1);
    tick(container, 2);
    expect(why()).toBe('已勾 3 個，按「比較 3 個 session」並排。');
    expect(container.querySelector('.ssv-picks')?.getAttribute('data-n')).toBe('3');
    expect(container.querySelector('.ssv-pick-slot')).toBeNull();
    expect(cmp(container).hasAttribute('aria-describedby')).toBe(false);
  });
  it('a compared session that a poll drops and brings back after a new tick is not on the table, since it is no longer ticked', () => {
    const { container, rerender } = draw([mk(0), mk(1), mk(2)]);
    tick(container, 0);
    tick(container, 1);
    fireEvent.click(cmp(container));
    rerender(<Sessions {...propsOf([mk(0), mk(2)])} />);
    tick(container, 2);
    rerender(<Sessions {...propsOf([mk(0), mk(1), mk(2)])} />);
    expect([...container.querySelectorAll('[data-tick]:checked')].map((b) => b.getAttribute('data-tick'))).toEqual(['sess0000-x', 'sess0002-x']);
    expect(container.querySelector('[data-block="sessions-compare"] table')).toBeNull();
    expect([...container.querySelectorAll('.ssv-pick .ssv-task')].map((a) => a.textContent)).toEqual(['任務 0', '任務 2']);
  });
  it('a poll that swaps data keeps the compared table', () => {
    const { container, rerender } = draw([mk(0), mk(1), mk(2)]);
    tick(container, 0);
    tick(container, 1);
    fireEvent.click(cmp(container));
    rerender(<Sessions {...propsOf([mk(0), mk(1), mk(2), mk(3)])} />);
    expect(container.querySelectorAll('[data-block="sessions-compare"] thead th[scope="col"]')).toHaveLength(3);
    expect(cmp(container).textContent).toBe('已並排這 2 個');
  });
});
