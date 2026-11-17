import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { List, START, countsOf, filterWords, relLabel, rowOutcome, rowsOf, staleOutcome, tok, viewOf, whyWord } from './List';
import { hrefOf } from '@/lib/route';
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
  it('stale rows are their own group, the rest newest first, and a cleared stale row joins the rest as 已結束', () => {
    const rows = rowsOf([ses('s1', { state: 'stale', updated: NOW - 20 * H }), ses('l1', { updated: NOW - 3 * H }), ses('d1', { state: 'down', updated: NOW - H })] as In);
    const none = new Set<string>(), gone = new Set(['s1|F:\\r1']);
    expect([viewOf(rows, START, none).stale, viewOf(rows, START, none).rest].map((g) => g.map((r) => r.id))).toEqual([['s1'], ['d1', 'l1']]);
    expect([viewOf(rows, START, gone).stale, viewOf(rows, START, gone).rest].map((g) => g.map((r) => r.id))).toEqual([[], ['d1', 'l1', 's1']]);
    expect(countsOf(rows, gone)).toMatchObject({ all: 3, live: 1, stale: 0, down: 2 });
    expect(viewOf(rows, { ...START, state: 'stale' }, none).rest).toEqual([]);
  });
  it('the empty message names every filter; numbers and dates read the way the mockup prints them', () => {
    expect(filterWords({ ...START, q: 'x', state: 'stale', reg: 'F:\\r1', stage: 'plan' }, () => 'fankeel'))
      .toBe('目前的篩選是搜尋「x」、狀態「停了沒收」、registry「fankeel」、停在「plan」；換個關鍵字，或清掉篩選。');
    expect([tok(null), tok(940), tok(94889), tok(2_300_000)]).toEqual([null, '940', '95k', '2.3M']);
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
const PROJECTS = [{ root: 'F:\\r1', gone: false, unreadable: 2, mapAt: null, build: [{ name: 'task-1', files: 3 }] }, { root: 'F:\\r2', gone: false, unreadable: 0, build: [] }, { root: 'F:\\gone', gone: true }];
const DATA = (sessions = [...STALE, ses('l1'), ses('d1', { state: 'down', updated: NOW - 5 * H })], over: Record<string, unknown> = {}) =>
  ({ serve: true, nonce: 'n1', plugin: 'P', projects: PROJECTS, sessions, ...over }) as unknown as PageProps['data'];
const LIST = { page: 'list' as const, parts: [], query: new URLSearchParams() };
function draw(over: Partial<PageProps> = {}) {
  const props: PageProps = { data: DATA(), load: OK, now: NOW, route: LIST, go: vi.fn(), reload: vi.fn(), openGate: vi.fn(), ...over };
  return { ...render(<List {...props} />), props };
}
const ids = (c: HTMLElement, block: string) => [...c.querySelectorAll(`[data-block="${block}"] tr[data-key]`)].map((t) => t.getAttribute('data-key')!.split('|')[0]);

describe('List', () => {
  it('stale rows are pinned above the rest; the bulk button counts only the old ones, the fresh one asks for 仍然清掉; a header sorts', () => {
    const { container } = draw();
    expect([ids(container, 'list-stale'), ids(container, 'list-rows')]).toEqual([['s-new', 's-old2', 's-old1'], ['l1', 'd1']]);
    expect(container.querySelector('[data-action="clear"]')!.textContent).toBe('清掉其中 2 個');
    const fresh = container.querySelector('tr[data-key^="s-new"] [data-action="clear-row"]')!;
    expect([fresh.getAttribute('data-force'), fresh.textContent]).toEqual(['1', '仍然清掉「任務 s-new」']);
    expect(screen.getByText(/1 小時前還有動作/)).toBeTruthy();
    const on = () => container.querySelector('th[aria-sort]:not([aria-sort="none"])')!;
    expect(on().textContent).toBe('最後動作');
    fireEvent.click(screen.getByRole('button', { name: '任務' }));
    expect([on().getAttribute('aria-sort'), ids(container, 'list-rows')]).toEqual(['ascending', ['d1', 'l1']]);
  });
  it('clear takes the old stale rows out of 停了沒收 at once and they read 已結束 in the rest', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-action="clear"]')!);
    expect([ids(container, 'list-stale'), ids(container, 'list-rows')]).toEqual([['s-new'], ['l1', 'd1', 's-old2', 's-old1']]);
    expect(container.querySelector('tr[data-key^="s-old1"]')!.getAttribute('data-st')).toBe('down');
  });
  it('a search with no match names the filter and one button puts every filter back', () => {
    const { container } = draw();
    fireEvent.change(screen.getByLabelText('找 session'), { target: { value: 'zzz' } });
    expect(container.querySelector('[data-block="list-stale"]')).toBeNull();
    expect(screen.getByText(/目前的篩選是搜尋「zzz」/)).toBeTruthy();
    fireEvent.click(screen.getByText('清掉篩選，看全部'));
    expect(ids(container, 'list-rows')).toEqual(['l1', 'd1']);
  });
  it('picking a registry narrows the list and shows its card; a gone registry says how to forget it', () => {
    const a = draw();
    fireEvent.click(screen.getByRole('button', { name: /Registry/ }));
    fireEvent.click(screen.getByRole('option', { name: /fankeel/ }));
    expect(a.container.querySelector('[data-block="list-registry"]')!.textContent).toContain('解析不了的 session 檔2 個');
    expect(ids(a.container, 'list-stale')).toEqual(['s-new', 's-old1']);
    a.unmount();
    const b = draw({ route: { ...LIST, query: new URLSearchParams({ reg: 'F:\\gone' }) } });
    expect(b.container.querySelector('[data-block="list-registry"]')!.getAttribute('data-state')).toBe('gone');
    expect(screen.getByText(/station\.js --forget "F:\\gone"/)).toBeTruthy();
  });
  it('ticking rows opens the compare tray, two at most, the oldest tick dropped', () => {
    const { container } = draw();
    const box = (id: string) => container.querySelector(`tr[data-key^="${id}"] input[type="checkbox"]`)!;
    fireEvent.click(box('l1'));
    expect(screen.getByText('再勾一個才能比較')).toBeTruthy();
    fireEvent.click(box('d1'));
    fireEvent.click(box('s-new'));
    const go = container.querySelector('[data-block="list-selbar"] [data-action="compare"]')!;
    expect(go.getAttribute('href')).toBe(hrefOf('sessions') + '?cmp=' + encodeURIComponent('d1,s-new'));
  });
  it('more than 100 rows page by 100', () => {
    const { container } = draw({ data: DATA(Array.from({ length: 150 }, (_, i) => ses('r' + i, { updated: NOW - i * 60e3 }))) });
    expect(ids(container, 'list-rows')).toHaveLength(100);
    fireEvent.click(screen.getByRole('button', { name: '第 2 頁' }));
    expect(ids(container, 'list-rows')[0]).toBe('r100');
    expect(container.querySelector('nav[aria-label="清單的分頁"]')!.textContent).toContain('第 101–150 個，共 150 個');
  });
  it('loading, a lost station with nothing read, and no sessions at all each say what they are', () => {
    const state = (c: HTMLElement) => c.querySelector('[data-block="list-table"]')!.getAttribute('data-state');
    const a = draw({ data: null, load: { loading: true, hasData: false, error: null, readAt: null } });
    expect(state(a.container)).toBe('loading');
    a.unmount();
    const b = draw({ data: null, load: { loading: false, hasData: false, error: { why: '連不上 station serve', next: '確認它還在跑' }, readAt: null } });
    fireEvent.click(screen.getByRole('button', { name: '重新讀取清單' }));
    expect(b.props.reload).toHaveBeenCalled();
    b.unmount();
    const c = draw({ data: DATA([]) });
    expect([state(c.container), screen.getByText('還沒有 session。').tagName]).toEqual(['empty', 'B']);
  });
  it('a page saved to disk cannot post: the clear buttons are disabled and the terminal command is offered', () => {
    const { container } = draw({ data: DATA(undefined, { serve: false }) });
    expect((container.querySelector('[data-action="clear"]') as HTMLButtonElement).disabled).toBe(true);
    const row = container.querySelector('tr[data-key^="s-old1"] [data-action="clear-row"]') as HTMLButtonElement;
    expect(row.disabled).toBe(true);
    fireEvent.click(row);
    expect([ids(container, 'list-stale'), container.querySelector('[data-block="list-undo"]')]).toEqual([['s-new', 's-old2', 's-old1'], null]);
    expect(container.textContent).toContain('node P/scripts/task.js clear <id> --root "<registry>"');
  });
  it('the 狀態 chips narrow to one state; 在跑 hides the pinned group', () => {
    const { container } = draw();
    fireEvent.click(screen.getByRole('radio', { name: /在跑/ }));
    expect([ids(container, 'list-stale'), ids(container, 'list-rows')]).toEqual([[], ['l1']]);
    fireEvent.click(screen.getByRole('radio', { name: /已結束/ }));
    expect(ids(container, 'list-rows')).toEqual(['d1']);
  });
  it('停在哪一站 keeps only the rows stopped at that stage', () => {
    const { container } = draw({ data: DATA([...STALE, ses('l1'), ses('p1', { stage: 'plan' })]) });
    fireEvent.click(screen.getByRole('button', { name: /停在哪一站/ }));
    fireEvent.click(screen.getByRole('option', { name: /^plan/ }));
    expect([ids(container, 'list-stale'), ids(container, 'list-rows')]).toEqual([[], ['p1']]);
  });
  it('a pick list closes on a press outside it and when focus leaves it', () => {
    draw();
    const open = () => fireEvent.click(screen.getByRole('button', { name: /Registry/ }));
    open();
    fireEvent.pointerDown(screen.getByRole('option', { name: /eval/ }));
    expect(screen.queryByRole('listbox')).not.toBeNull();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();
    open();
    fireEvent.focusOut(screen.getByRole('button', { name: /Registry/ }), { relatedTarget: screen.getByLabelText('找 session') });
    expect(screen.queryByRole('listbox')).toBeNull();
  });
  it('取消勾選 empties the compare tray', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('tr[data-key^="l1"] input[type="checkbox"]')!);
    fireEvent.click(screen.getByRole('button', { name: '取消勾選' }));
    expect([container.querySelector('[data-block="list-selbar"]'), (container.querySelector('tr[data-key^="l1"] input') as HTMLInputElement).checked]).toEqual([null, false]);
  });
  it('a ticked row is marked data-picked, not aria-selected', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('tr[data-key^="l1"] input[type="checkbox"]')!);
    const tr = container.querySelector('tr[data-key^="l1"]')!;
    expect([tr.hasAttribute('data-picked'), tr.hasAttribute('aria-selected')]).toEqual([true, false]);
  });
  it('下一頁 and 上一頁 step one page', () => {
    const { container } = draw({ data: DATA(Array.from({ length: 150 }, (_, i) => ses('r' + i, { updated: NOW - i * 60e3 }))) });
    fireEvent.click(screen.getByRole('button', { name: '下一頁' }));
    expect(ids(container, 'list-rows')[0]).toBe('r100');
    fireEvent.click(screen.getByRole('button', { name: '上一頁' }));
    expect(ids(container, 'list-rows')[0]).toBe('r0');
  });
  it('the header 清掉篩選 puts the filters back while rows still match', () => {
    const { container } = draw();
    fireEvent.change(screen.getByLabelText('找 session'), { target: { value: 'old1' } });
    fireEvent.click(screen.getByRole('button', { name: '清掉篩選' }));
    expect([(screen.getByLabelText('找 session') as HTMLInputElement).value, ids(container, 'list-rows')]).toEqual(['', ['l1', 'd1']]);
  });
  it('data kept after a failed read says it is old and when it was read', () => {
    const { container } = draw({ load: { ...OK, error: { why: '連不上 station serve', next: '確認它還在跑' } } });
    expect(container.querySelector('[data-block="list-table"] p[data-state="stale"]')!.textContent).toMatch(/^連不上 station serve · 最後讀到 .+，下面是那時的資料$/);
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
  const toast = (c: HTMLElement) => c.querySelector('[data-block="list-undo"]');
  it('the bulk clear waits 8 s, posts once per registry with the nonce, ignores the fresh row it did not ask for, and reloads', async () => {
    vi.useFakeTimers();
    reply = (_url, form) => (form.get('root') === 'F:\\r1' ? { status: 409, body: '{"cleared":1,"refused":["s-new: fresh"]}' } : { status: 200, body: '{"cleared":1,"refused":[]}' });
    const { container, props } = draw();
    fireEvent.click(container.querySelector('[data-action="clear"]')!);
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
    fireEvent.click(container.querySelector('[data-action="clear"]')!);
    await tick(3);
    fireEvent.click(screen.getByRole('button', { name: '復原清除' }));
    expect(ids(container, 'list-stale')).toEqual(['s-new', 's-old2', 's-old1']);
    await tick(10);
    expect([calls, toast(container)]).toEqual([[], null]);
  });
  it('仍然清掉 posts that one row with force=1; a row that went live comes back on top with the reason', async () => {
    vi.useFakeTimers();
    reply = () => ({ status: 409, body: '{"ok":false,"why":"that session is running; nothing to clear"}' });
    const { container } = draw();
    fireEvent.click(container.querySelector('tr[data-key^="s-new"] [data-action="clear-row"]')!);
    expect(ids(container, 'list-stale')).toEqual(['s-old2', 's-old1']);
    await tick(8);
    expect(calls.map((c) => [c.url, c.form.get('id'), c.form.get('force')])).toEqual([['/clear', 's-new', '1']]);
    expect(ids(container, 'list-stale')[0]).toBe('s-new');
    expect(container.querySelector('.ls-err')!.textContent).toContain('沒清掉：它又在跑了。');
    expect(toast(container)!.textContent).toContain('清掉 0 個，1 個沒清。');
  });
  it('a filtered bulk clear posts each row, since /clear-stale would also clear the rows the filter hides', async () => {
    vi.useFakeTimers();
    const { container } = draw({ data: DATA([...STALE, ses('s-old3', { state: 'stale', updated: NOW - 40 * H })]) });
    fireEvent.change(screen.getByLabelText('找 session'), { target: { value: 'old1' } });
    fireEvent.click(container.querySelector('[data-action="clear"]')!);
    // 沒有別的清掉按鈕，焦點落在 toast 的復原清除上，倒數停住；焦點離開才走。
    act(() => screen.getByLabelText('找 session').focus());
    await tick(8);
    expect(calls.map((c) => [c.url, c.form.get('id'), c.form.get('force')])).toEqual([['/clear', 's-old1', null]]);
  });
  it('a station that does not answer puts every row back and offers 再送一次', async () => {
    vi.useFakeTimers();
    reply = () => ({ status: 0, body: '' });
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-action="clear"]')!);
    await tick(8);
    expect([toast(container)!.getAttribute('data-state'), ids(container, 'list-stale')]).toEqual(['error', ['s-new', 's-old2', 's-old1']]);
    expect(toast(container)!.textContent).toContain('沒送到 station');
    reply = () => ({ status: 200, body: '{"cleared":1,"refused":[]}' });
    fireEvent.click(screen.getByRole('button', { name: '再送一次' }));
    await tick(8);
    expect(toast(container)!.getAttribute('data-state')).toBe('done');
  });
  const bulk = (c: HTMLElement) => fireEvent.click(c.querySelector('[data-action="clear"]')!);
  const rowBtn = (c: HTMLElement, id: string) => c.querySelector(`tr[data-key^="${id}"] [data-action="clear-row"]`) as HTMLElement;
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
    fireEvent.click(rowBtn(container, 's-old1'));
    await tick(2);
    fireEvent.click(screen.getByRole('button', { name: '關閉通知' }));
    await tick(0);
    expect([calls.map((c) => [c.url, c.form.get('id')]), toast(container), document.activeElement?.id]).toEqual([[['/clear', 's-old1']], null, 'list-q']);
  });
  it('clear moves focus to the next clear button, or to 復原清除 when none is left; undo puts it back on the first row', async () => {
    vi.useFakeTimers();
    const a = draw();
    bulk(a.container);
    expect(document.activeElement).toBe(rowBtn(a.container, 's-new'));
    fireEvent.click(screen.getByRole('button', { name: '復原清除' }));
    expect(document.activeElement).toBe(rowBtn(a.container, 's-old2'));
    a.unmount();
    const b = draw({ data: DATA([STALE[0], ses('l1')]) });
    fireEvent.click(rowBtn(b.container, 's-old1'));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '復原清除' }));
  });
  it('a cleared row leaves the compare tray', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('tr[data-key^="s-old1"] input[type="checkbox"]')!);
    fireEvent.click(container.querySelector('tr[data-key^="l1"] input[type="checkbox"]')!);
    bulk(container);
    expect([container.querySelector('[data-block="list-selbar"] b')!.textContent, (container.querySelector('tr[data-key^="s-old1"] input') as HTMLInputElement).checked]).toEqual(['1', false]);
  });
  it('a row gone from the data before the send posts nothing and never says it was sent', async () => {
    vi.useFakeTimers();
    const { container, rerender, props } = draw();
    fireEvent.click(rowBtn(container, 's-old1'));
    rerender(<List {...props} data={DATA([STALE[1], STALE[2], ses('l1')])} />);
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
    expect([ids(container, 'list-stale'), toast(container)!.getAttribute('data-state')]).toEqual([['s-old1', 's-new'], 'error']);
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
    expect([ids(container, 'list-stale'), container.querySelector('tr[data-key^="s-old2"]')!.getAttribute('data-st')]).toEqual([['s-old1', 's-new'], 'down']);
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
