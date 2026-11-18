import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOME, StaleCard, relLabel, rowOutcome, rowsOf, staleOutcome, useStale, whyWord } from './List';
import type { PageProps } from '@/lib/route';

let calls: { url: string; form: URLSearchParams }[] = [];
let reply: (url: string, form: URLSearchParams) => { status: number; body: string };
// 一個還沒回的 station：測試把它換成自己握著的 promise，send 就停在那裡。
let gate: Promise<void> = Promise.resolve();
beforeEach(() => {
  calls = [];
  gate = Promise.resolve();
  reply = (url) => ({ status: 200, body: url === '/clear' ? '{"ok":true}' : '{"cleared":1,"refused":[]}' });
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const form = new URLSearchParams(String(init?.body ?? ''));
    calls.push({ url, form });
    await gate;
    const { status, body } = reply(url, form);
    if (status === 0) throw new TypeError('Failed to fetch');
    return { ok: status >= 200 && status < 300, status, text: async () => body, json: async () => JSON.parse(body) } as unknown as Response;
  }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
async function tick(n: number) {
  for (let i = 0; i < n; i++) await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
}

const NOW =new Date(2026, 10, 17, 9, 0, 0).getTime();
const H = 3600e3;
const ses = (id: string, over: Record<string, unknown> = {}) => ({
  id, root: 'F:\\r1', project: 'fankeel', task: '任務 ' + id, state: 'live', stage: 'build', step: 4, steps: 7,
  updated: NOW - H, started: NOW - 2 * H, burn: 94889, usd: 1.5, hasDetail: true, running: 2, ...over,
});
type In = Parameters<typeof rowsOf>[0];

describe('List helpers', () => {
  it('a session becomes a row keyed by id and registry; an unknown state reads as 已結束', () => {
    const [a, b] = rowsOf([ses('a1', { record: { fields: { ask: '修 README' } } }), ses('b1', { state: 'x', project: undefined, root: 'F:\\x\\y' })] as In);
    expect(a).toMatchObject({ key: 'a1|F:\\r1', reg: 'fankeel', ask: '修 README', state: 'live', burn: 94889 });
    expect(b).toMatchObject({ state: 'down', reg: 'y', ask: '' });
  });
  it('relLabel reads the way the mockup prints it', () => {
    expect([30e3, 3 * H, 50 * H, 8 * 24 * H].map((d) => relLabel(NOW - d, NOW))).toEqual(['剛剛', '3 小時前', '2 天前', '11-09']);
  });
  it('a /clear reply is ok, refused in words, or lost; a /clear-stale reply maps refused ids to reasons', () => {
    expect(rowOutcome({ ok: true, data: '{"ok":true}' })).toEqual({ ok: true });
    expect(rowOutcome({ ok: false, status: 409, why: '{"ok":false,"why":"that session is running; nothing to clear"}' })).toEqual({ ok: false, lost: false, why: whyWord('running') });
    expect(rowOutcome({ ok: false, status: 0, why: 'network' })).toMatchObject({ ok: false, lost: true });
    expect(staleOutcome({ ok: true, data: '{"cleared":3,"refused":[]}' })).toEqual(new Map());
    expect(staleOutcome({ ok: false, status: 409, why: '{"cleared":1,"refused":["f1: fresh"]}' })).toEqual(new Map([['f1', 'fresh']]));
    expect(staleOutcome({ ok: false, status: 502, why: 'Bad Gateway' })).toEqual(new Map([['*', 'station 回了 502']]));
    expect(staleOutcome({ ok: false, status: 0, why: 'network' })).toBeNull();
    expect(whyWord('running')).toMatch(/^沒清掉：它又在跑了。/);
  });
});

const OK = { loading: false, hasData: true, error: null, readAt: NOW };
const STALE = [ses('s-old1', { state: 'stale', updated: NOW - 30 * H }), ses('s-old2', { state: 'stale', updated: NOW - 20 * H, root: 'F:\\r2', project: 'eval' }), ses('s-new', { state: 'stale', updated: NOW - H })];
const DATA = (sessions = [...STALE, ses('l1'), ses('d1', { state: 'down', updated: NOW - 5 * H })], over: Record<string, unknown> = {}) =>
  ({ serve: true, nonce: 'n1', plugin: 'P', sessions, ...over }) as unknown as PageProps['data'];
const ROUTE = { page: 'sessions' as const, parts: [], query: new URLSearchParams() };
// Sessions 頁的接法：卡、toast，與 HOME 那個狀態篩選。
function Harness(p: PageProps) {
  const s = useStale(p);
  return <><select id={HOME.slice(1)} aria-label="狀態" /><StaleCard s={s} now={p.now} />{s.act.toast}</>;
}
function draw(over: Partial<PageProps> = {}) {
  const props: PageProps = { data: DATA(), load: OK, now: NOW, route: ROUTE, go: vi.fn(), reload: vi.fn(), openGate: vi.fn(), ...over };
  return { ...render(<Harness {...props} />), props };
}
const ids = (c: HTMLElement) => [...c.querySelectorAll('[data-block="ss-stale"] li[data-key]')].map((t) => t.getAttribute('data-key')!.split('|')[0]);

describe('Stale card', () => {
  it('lists the stopped sessions longest first with how long each stopped; the bulk button counts only the old ones', () => {
    const { container } = draw();
    expect(ids(container)).toEqual(['s-old1', 's-old2', 's-new']);
    expect([...container.querySelectorAll('.ss-row-v')].map((v) => v.textContent)).toEqual(['停了 1 天', '停了 20 小時', '停了 1 小時']);
    expect(container.querySelector('[data-action="clear-stale"]')!.textContent).toBe('清掉其中 2 個');
    const fresh = container.querySelector('li[data-key^="s-new"] [data-action="clear-row"]')!;
    expect([fresh.getAttribute('data-force'), fresh.textContent]).toEqual(['1', '仍然清掉「任務 s-new」']);
    expect(screen.getByText(/1 小時前還有動作/)).toBeTruthy();
  });
  it('no stale session draws no card at all', () => {
    const { container } = draw({ data: DATA([ses('l1')]) });
    expect(container.querySelector('[data-block="ss-stale"]')).toBeNull();
  });
  it('more than five draws the five longest stopped and says how many wait behind them', () => {
    const many = Array.from({ length: 7 }, (_, i) => ses('s' + i, { state: 'stale', updated: NOW - (20 + i) * H }));
    const { container } = draw({ data: DATA(many) });
    expect(ids(container)).toEqual(['s6', 's5', 's4', 's3', 's2']);
    expect(container.querySelector('.ss-more')!.textContent).toContain('其餘 2 個');
    expect(container.querySelector('[data-action="clear-stale"]')!.textContent).toBe('清掉這 7 個');
  });
  it('clear takes the old rows off the card at once and leaves the fresh one', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-action="clear-stale"]')!);
    expect(ids(container)).toEqual(['s-new']);
  });
  it('a page saved to disk cannot post: the clear buttons are disabled and the terminal command is offered', () => {
    const { container } = draw({ data: DATA(undefined, { serve: false }) });
    expect((container.querySelector('[data-action="clear-stale"]') as HTMLButtonElement).disabled).toBe(true);
    const row = container.querySelector('li[data-key^="s-new"] [data-action="clear-row"]') as HTMLButtonElement;
    expect(row.disabled).toBe(true);
    fireEvent.click(row);
    expect([ids(container), container.querySelector('[data-block="toast-undo"]')]).toEqual([['s-old1', 's-old2', 's-new'], null]);
    expect(container.textContent).toContain('node P/scripts/task.js clear <id> --root "<registry>"');
  });
  it('複製指令 copies the command; a refused copy says so instead of staying silent', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    try {
      draw({ data: DATA(undefined, { serve: false }) });
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: '複製指令' })); });
      expect([writeText.mock.calls, screen.queryByRole('button', { name: '已複製' }) !== null]).toEqual([[['node P/scripts/task.js clear <id> --root "<registry>"']], true]);
      writeText.mockImplementation(() => Promise.reject(new Error('denied')));
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: '已複製' })); });
      expect(screen.getByRole('alert').textContent).toContain('沒複製到');
    } finally {
      Reflect.deleteProperty(navigator, 'clipboard');
    }
  });
});

describe('List clear', () => {
  const toast = (c: HTMLElement) => c.querySelector('[data-block="toast-undo"]');
  it('the bulk clear waits 8 s, posts once per registry with the nonce, ignores the fresh row it did not ask for, and reloads', async () => {
    vi.useFakeTimers();
    reply = (_url, form) => (form.get('root') === 'F:\\r1' ? { status: 409, body: '{"cleared":1,"refused":["s-new: fresh"]}' } : { status: 200, body: '{"cleared":1,"refused":[]}' });
    const { container, props } = draw();
    fireEvent.click(container.querySelector('[data-action="clear-stale"]')!);
    expect(toast(container)!.textContent).toContain('已清掉 2 個停了沒收的 session，移到「已結束」8 秒內可以復原');
    await tick(7);
    expect(calls).toEqual([]);
    await tick(1);
    expect(calls.map((c) => [c.url, c.form.get('root'), c.form.get('nonce')])).toEqual([['/clear-stale', 'F:\\r1', 'n1'], ['/clear-stale', 'F:\\r2', 'n1']]);
    expect([toast(container)!.getAttribute('data-state'), container.querySelector('.ls-err')]).toEqual(['done', null]);
    expect(toast(container)!.textContent).toContain('已送給 station（2 個 registry，各送一次），不能再復原。');
    expect(props.reload).toHaveBeenCalledTimes(1);
  });
  it('復原清除 inside the 8 s puts the rows back and posts nothing', async () => {
    vi.useFakeTimers();
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-action="clear-stale"]')!);
    await tick(3);
    fireEvent.click(screen.getByRole('button', { name: '復原清除' }));
    expect(ids(container)).toEqual(['s-old1', 's-old2', 's-new']);
    await tick(10);
    expect([calls, toast(container)]).toEqual([[], null]);
  });
  it('仍然清掉 posts that one row with force=1; a row that went live comes back on top with the reason', async () => {
    vi.useFakeTimers();
    reply = () => ({ status: 409, body: '{"ok":false,"why":"that session is running; nothing to clear"}' });
    const { container } = draw();
    fireEvent.click(container.querySelector('li[data-key^="s-new"] [data-action="clear-row"]')!);
    expect(ids(container)).toEqual(['s-old1', 's-old2']);
    await tick(8);
    expect(calls.map((c) => [c.url, c.form.get('id'), c.form.get('force')])).toEqual([['/clear', 's-new', '1']]);
    expect(ids(container)[0]).toBe('s-new');
    expect(container.querySelector('.ls-err')!.textContent).toContain('沒清掉：它又在跑了。');
    expect(toast(container)!.textContent).toContain('清掉 0 個，1 個沒清。');
  });
  it('a station that does not answer puts every row back and offers 再送一次', async () => {
    vi.useFakeTimers();
    reply = () => ({ status: 0, body: '' });
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-action="clear-stale"]')!);
    await tick(8);
    expect([toast(container)!.getAttribute('data-state'), ids(container)]).toEqual(['error', ['s-old1', 's-old2', 's-new']]);
    expect(toast(container)!.textContent).toContain('沒送到 station');
    reply = () => ({ status: 200, body: '{"cleared":1,"refused":[]}' });
    fireEvent.click(screen.getByRole('button', { name: '再送一次' }));
    await tick(8);
    expect(toast(container)!.getAttribute('data-state')).toBe('done');
  });
  const bulk = (c: HTMLElement) => fireEvent.click(c.querySelector('[data-action="clear-stale"]')!);
  const rowBtn = (c: HTMLElement, id: string) => c.querySelector(`li[data-key^="${id}"] [data-action="clear-row"]`) as HTMLElement;
  it('a pointer or focus on the toast holds the countdown; leaving it lets the countdown run on', async () => {
    vi.useFakeTimers();
    const { container } = draw();
    bulk(container);
    fireEvent.mouseEnter(toast(container)!);
    await tick(12);
    fireEvent.mouseLeave(toast(container)!);
    fireEvent.focusIn(toast(container)!);
    await tick(12);
    expect([calls, toast(container)!.textContent]).toEqual([[], expect.stringContaining('8 秒內可以復原')]);
    fireEvent.focusOut(toast(container)!);
    await tick(8);
    expect(calls.map((c) => c.url)).toEqual(['/clear-stale', '/clear-stale']);
  });
  it('a toast that went away while held does not hold the next countdown', async () => {
    vi.useFakeTimers();
    const { container } = draw();
    bulk(container);
    fireEvent.mouseEnter(toast(container)!);
    fireEvent.click(screen.getByRole('button', { name: '復原清除' }));
    bulk(container);
    await tick(8);
    expect(calls.map((c) => c.url)).toEqual(['/clear-stale', '/clear-stale']);
  });
  it('leaving the page mid-countdown sends at once', async () => {
    vi.useFakeTimers();
    const { container, unmount } = draw();
    bulk(container);
    await tick(3);
    unmount();
    await tick(0);
    expect(calls.map((c) => c.form.get('root'))).toEqual(['F:\\r1', 'F:\\r2']);
  });
  it('closing the toast mid-countdown sends at once and puts focus on the search box', async () => {
    vi.useFakeTimers();
    const { container } = draw();
    fireEvent.click(rowBtn(container, 's-new'));
    await tick(2);
    fireEvent.click(screen.getByRole('button', { name: '關閉通知' }));
    await tick(0);
    expect([calls.map((c) => [c.url, c.form.get('id')]), toast(container), document.activeElement?.id]).toEqual([[['/clear', 's-new']], null, HOME.slice(1)]);
  });
  it('clear moves focus to the next clear button, or to 復原清除 when none is left; undo puts it back on 清掉', async () => {
    vi.useFakeTimers();
    const a = draw();
    bulk(a.container);
    expect(document.activeElement).toBe(rowBtn(a.container, 's-new'));
    fireEvent.click(screen.getByRole('button', { name: '復原清除' }));
    expect(document.activeElement).toBe(a.container.querySelector('[data-action="clear-stale"]'));
    a.unmount();
    const b = draw({ data: DATA([STALE[0], ses('l1')]) });
    bulk(b.container);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '復原清除' }));
  });
  it('a row gone from the data before the send posts nothing and never says it was sent', async () => {
    vi.useFakeTimers();
    const { container, rerender, props } = draw({ data: DATA([STALE[0], STALE[2], ses('l1')]) });
    bulk(container);
    rerender(<Harness {...props} data={DATA([STALE[2], ses('l1')])} />);
    await tick(8);
    expect(calls).toEqual([]);
    expect(toast(container)!.textContent).not.toMatch(/一次|已送給/);
  });
  it('a row the bulk post refused comes back pinned on top with its reason; 看沒清掉的 scrolls to it', async () => {
    vi.useFakeTimers();
    reply = (_url, form) => (form.get('root') === 'F:\\r1' ? { status: 409, body: '{"cleared":0,"refused":["s-old1: running"]}' } : { status: 200, body: '{"cleared":1,"refused":[]}' });
    const { container } = draw();
    bulk(container);
    await tick(8);
    expect([ids(container), toast(container)!.getAttribute('data-state')]).toEqual([['s-old1', 's-new'], 'error']);
    expect(container.querySelector('.ls-err')!.textContent).toContain(whyWord('running'));
    expect(toast(container)!.textContent).toContain('清掉 1 個，1 個沒清。');
    const spy = vi.spyOn(Element.prototype, 'scrollIntoView');
    fireEvent.click(screen.getByRole('button', { name: '看沒清掉的' }));
    expect([spy.mock.contexts[0], spy.mock.calls[0]]).toEqual([container.querySelector('.ls-err'), [{ block: 'center' }]]);
  });
  it('a /clear-stale that answers 502 puts that registry\'s rows back with the status; the other registry stays cleared', async () => {
    vi.useFakeTimers();
    reply = (_url, form) => (form.get('root') === 'F:\\r1' ? { status: 502, body: 'Bad Gateway' } : { status: 200, body: '{"cleared":1,"refused":[]}' });
    const { container } = draw();
    bulk(container);
    await tick(8);
    expect([ids(container), container.querySelector('[data-block="ss-stale"] [data-key^="s-old2"]')]).toEqual([['s-old1', 's-new'], null]);
    expect(container.querySelector('.ls-err')!.textContent).toContain('沒清掉：station 回了 502');
  });
  it('a second clear while the first is still sending keeps its own countdown and undo, whatever the first send says', async () => {
    vi.useFakeTimers();
    let open = () => {};
    gate = new Promise<void>((r) => { open = r; });
    reply = () => ({ status: 0, body: '' });
    const { container } = draw();
    bulk(container);
    fireEvent.click(rowBtn(container, 's-new'));
    await act(async () => { open(); });
    await tick(0);
    expect([toast(container)!.getAttribute('data-state'), toast(container)!.textContent]).toEqual(['sent', expect.stringContaining('已清掉「任務 s-new」')]);
    gate = new Promise<void>((r) => { open = r; });
    reply = (url) => ({ status: 200, body: url === '/clear' ? '{"ok":true}' : '{"cleared":1,"refused":[]}' });
    bulk(container);
    await act(async () => { open(); });
    await tick(0);
    expect([toast(container)!.getAttribute('data-state'), screen.queryByRole('button', { name: '復原清除' }) !== null]).toEqual(['sent', true]);
  });
});
