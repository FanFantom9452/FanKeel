// station-ui/src/components/Board.test.tsx — Board 的 vitest（lib/board.test.ts 由 vite.config.ts 的 include 自己收，不在這裡 import）。
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Board } from '@/components/Board';
import { stationNonce } from '@/lib/board';
import type { BoardState, RawChange } from '@/lib/board';

const css = readFileSync(resolve(__dirname, 'Board.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// stationNonce 把讀到的 nonce 存在模組裡，換不回空的；包一層讓單一測試能讓它讀不到。
vi.mock('@/lib/board', async (orig) => {
  const real = await orig<typeof import('@/lib/board')>();
  return { ...real, stationNonce: vi.fn(real.stationNonce) };
});

const SRC = '/station/board/s1/plan.json';
const MAIN = '<svg viewBox="0 0 400 200"><g data-id="a" data-type="node"><rect class="cr-shape"></rect><text class="cr-label">甲</text></g>'
  + '<g data-id="b" data-type="node" transform="translate(1 2)"><rect class="cr-shape"></rect></g>'
  + '<g data-id="e7" data-type="edge"><path d="M0 0h10"></path></g><g data-label-for="e7"><text class="cr-label">線</text></g><g data-badge="a" data-view="d1"><circle r="8"></circle></g></svg>';
const DETAIL = '<svg viewBox="0 0 200 100"><g data-id="c" data-type="node"><rect class="cr-shape"></rect></g></svg>';
const change = (kind: string, text: string, o: Partial<RawChange> = {}): RawChange => ({ at: 1, kind, text, target: null, inverse: null, sent: false, dropped: false, ...o });
const RENAMED = change('edit', '改名 a：甲 → 乙', { inverse: { ops: [{ op: 'set', id: 'a' }] } });
const MOVED = change('edit', '移動 b', { dropped: true });
const state = (o: Partial<BoardState> = {}): BoardState => ({
  svg: MAIN, check: { ok: true, problems: [] }, editable: true, root: 'main', dir: 'LR', categories: [{ id: 'service', name: '服務' }, { id: 'store', name: '資料' }], changes: [RENAMED, MOVED],
  views: [
    { id: 'main', title: '總覽圖', dir: 'LR', nodes: 2, lanes: 0, forks: 0, details: 1, legend: { rows: [] }, svg: MAIN },
    { id: 'd1', title: '細節', dir: 'LR', nodes: 1, lanes: 0, forks: 0, details: 0, legend: null, svg: DETAIL },
  ],
  viewsError: null,
  ...o,
});

let calls: { url: string; body: URLSearchParams | null }[];
let next: BoardState;
// 設了就是 POST 的回應（讀白板與 nonce 照常）。
let reply: { ok: boolean; status: number; text(): Promise<string> } | null;
beforeEach(() => {
  calls = [];
  next = state();
  reply = null;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, body: (init?.body as URLSearchParams | undefined) ?? null });
    if (init?.body && reply) return reply as unknown as Response;
    const text = url === '/station/station-data.js' ? 'window.STATION = {"nonce":"n0","sessions":[]};' : JSON.stringify(next);
    return { ok: true, status: 200, text: async () => text } as unknown as Response;
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  delete (SVGElement.prototype as unknown as { getBBox?: unknown }).getBBox;
});
const withBBox = () => Object.defineProperty(SVGElement.prototype, 'getBBox', { configurable: true, value: () => ({ x: 0, y: 0, width: 100, height: 40 }) });
const svgEl = () => document.querySelector('.bd-canvas svg') as Element;
const node = (id: string) => document.querySelector('[data-id="' + id + '"] rect, [data-id="' + id + '"] path') as Element;
const editor = () => document.querySelector('#bd-ed') as HTMLInputElement | null;
const menuOpen = () => document.querySelector('[role="menu"]') !== null;
function dragB(to = { clientX: 30, clientY: 10 }) {
  const r = node('b');
  fireEvent.pointerDown(r, { pointerId: 1, button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(r, { pointerId: 1, ...to });
  fireEvent.pointerUp(r, { pointerId: 1, ...to });
}
const posts = () => calls.filter((c) => c.body);
const sent = (i: number) => Object.fromEntries(posts()[i].body as URLSearchParams);
const batch = (i: number) => JSON.parse(sent(i).batch ?? 'null');
const view = () => document.querySelector('[data-block="board"]') as HTMLElement;
const btn = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
async function mount(readOnly = false) {
  const onChange = vi.fn();
  render(<Board src={SRC} readOnly={readOnly} onChange={onChange} />);
  await screen.findByText('總覽圖');
  return onChange;
}

describe('Board', () => {
  it('draws the pane with three tools and a menu, and reports only the live changes', async () => {
    const onChange = await mount();
    expect(document.querySelector('[data-block="board-pane"] [data-block="board-toolbar"]')).not.toBeNull();
    expect(btn('選取').getAttribute('aria-pressed')).toBe('true');
    expect([btn('標記給 AI'), btn('復原，還有 1 個改動'), btn('更多工具')]).toHaveLength(3);
    expect([screen.getByText('plan.board'), screen.getByText('session 停在關卡，可以改圖')]).toHaveLength(2);
    // onChange 在 passive effect 裡送出，可能比畫面晚一拍。
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith([{ node: 'a', kind: 'edit', text: '改名 a：甲 → 乙' }]));
  });

  it('changes the layout from the submenu, and the board and its change rows update', async () => {
    const onChange = await mount();
    fireEvent.click(btn('更多工具'));
    expect(screen.getAllByRole('menuitem')).toHaveLength(4);
    fireEvent.click(screen.getByRole('menuitem', { name: /排版方向/ }));
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(4);
    next = state({ dir: 'TB', changes: [RENAMED, MOVED, change('edit', '排版改成由上往下', { inverse: { ops: [{ op: 'set', id: 'main' }] } })] });
    fireEvent.click(screen.getByRole('menuitemradio', { name: /由上往下/ }));
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith([
      { node: 'a', kind: 'edit', text: '改名 a：甲 → 乙' }, { node: 'main', kind: 'edit', text: '排版改成由上往下' },
    ]));
    expect(posts()[0].url).toBe('/station/board/s1/plan');
    expect(sent(0)).toMatchObject({ nonce: 'n0', op: 'edit', text: '排版改成由上往下' });
    expect(batch(0)).toEqual({ ops: [{ op: 'set', id: 'main', f: { dir: 'TB', flip: false } }] });
    expect(btn('復原，還有 2 個改動')).toBeTruthy();
  });

  it('marks a node for the AI', async () => {
    await mount();
    fireEvent.click(btn('標記給 AI'));
    fireEvent.click(document.querySelector('[data-id="a"] rect') as Element);
    const box = screen.getByLabelText('標記 a 給 AI');
    fireEvent.change(box, { target: { value: '這裡要拆開' } }); fireEvent.submit(box.closest('form') as HTMLFormElement);
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(sent(0)).toMatchObject({ op: 'mark', target: 'a', note: '這裡要拆開' });
  });

  it('undoes the last live change and adds a node from the menu', async () => {
    await mount();
    fireEvent.click(btn('復原，還有 1 個改動'));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(sent(0)).toMatchObject({ op: 'drop', at: '0' });
    fireEvent.click(btn('更多工具'));
    fireEvent.click(screen.getByRole('menuitem', { name: '新增節點' }));
    expect(btn('更多：新增節點')).toBeTruthy();
    fireEvent.click(document.querySelector('.bd-canvas svg') as Element, { clientX: 10, clientY: 20 });
    await waitFor(() => expect(posts()).toHaveLength(2));
    expect(batch(1).ops[0].rec).toMatchObject({ node: 'n1', in: 'main', icon: 'fk:service', x: 10, y: 20 });
  });

  it('drags a node to move it', async () => {
    withBBox();
    await mount();
    dragB();
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(batch(0)).toEqual({ ops: [{ op: 'set', id: 'b', f: { x: 30, y: 10, w: 100, h: 40 } }] });
    expect(sent(0).text).toBe('移動 b');
  });

  it('opens a detail view from its badge, goes back on Esc, zooms and takes tool keys', async () => {
    await mount();
    fireEvent.click(document.querySelector('[data-badge] circle') as Element);
    expect(screen.getByText('細節', { selector: '.bd-here' })).toBeTruthy();
    fireEvent.keyDown(view(), { key: 'Escape' });
    expect(screen.getByText('總覽', { selector: '.bd-here' })).toBeTruthy();
    expect(btn('目前依寬度縮放，回到 100%').textContent).toBe('依寬度');
    fireEvent.click(btn('放大（+）'));
    expect(document.querySelector('.bd-canvas svg')?.getAttribute('viewBox')).toBe('0 0 320 160');
    expect(btn('目前 125%，回到 100%')).toBeTruthy();
    fireEvent.keyDown(view(), { key: 'm' });
    expect(btn('標記給 AI').getAttribute('aria-pressed')).toBe('true');
  });

  it('is read-only when told so: no tool is enabled and a click writes nothing', async () => {
    await mount(true);
    expect(btn('選取').disabled).toBe(true);
    expect([screen.getByText('唯讀：session 不在關卡'), screen.getByText('關卡停下時才能改圖；現在可以平移、縮放、進細節圖')]).toHaveLength(2);
    expect(screen.getByText('關卡停下時才能改圖；現在可以平移、縮放、進細節圖').querySelector('.bd-hint-touch')?.textContent).toBe('，往右滑看更多');
    fireEvent.click(node('a'));
    fireEvent.doubleClick(node('a'));
    expect(editor()).toBeNull();
    fireEvent.keyDown(view(), { key: 'n' });
    expect(btn('選取').getAttribute('aria-pressed')).toBe('true');
    expect(posts()).toHaveLength(0);
  });

  it('a board that turns read-only keeps the tool and selection but writes nothing', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<Board src={SRC} readOnly={false} onChange={onChange} />);
    await screen.findByText('總覽圖');
    fireEvent.click(node('a'));
    fireEvent.click(btn('更多工具'));
    fireEvent.click(screen.getByRole('menuitem', { name: '新增節點' }));
    rerender(<Board src={SRC} readOnly onChange={onChange} />);
    await screen.findByText('唯讀：session 不在關卡');
    fireEvent.click(svgEl(), { clientX: 10, clientY: 20 });
    fireEvent.keyDown(view(), { key: 'Delete' });
    fireEvent.keyDown(view(), { key: 'z', ctrlKey: true });
    await new Promise((r) => setTimeout(r, 20));
    expect(posts()).toHaveLength(0);
  });

  it('writes nothing and says why when the nonce cannot be read', async () => {
    vi.mocked(stationNonce).mockResolvedValueOnce('');
    await mount();
    fireEvent.click(btn('復原，還有 1 個改動'));
    expect((await screen.findByRole('alert')).textContent).toBe('讀不到 station 的通行碼，改動沒有寫進去；重新整理頁面再試');
    expect(posts()).toHaveLength(0);
  });

  it('puts a dragged node back and says so when the reply body cannot be read', async () => {
    withBBox();
    reply = { ok: true, status: 200, text: async () => { throw new Error('reset'); } };
    await mount();
    dragB();
    expect((await screen.findByRole('alert')).textContent).toBe('連不到 station，改動沒有寫進去');
    expect(document.querySelector('[data-id="b"]')?.getAttribute('transform')).toBe('translate(1 2)');
  });

  it('puts a dragged node back when the station refuses the move', async () => {
    withBBox();
    reply = { ok: false, status: 409, text: async () => 'not at a gate' };
    await mount();
    dragB();
    expect(document.querySelector('[data-id="b"]')?.getAttribute('transform')).toBe('translate(30 10) translate(1 2)');
    expect((await screen.findByRole('alert')).textContent).toBe('沒有寫進去：not at a gate');
    expect(document.querySelector('[data-id="b"]')?.getAttribute('transform')).toBe('translate(1 2)');
  });

  it('says the detail views could not be drawn', async () => {
    next = state({ views: null, viewsError: 'chartroom 爆了' });
    render(<Board src={SRC} readOnly={false} onChange={vi.fn()} />);
    expect((await screen.findByRole('alert')).textContent).toBe('細節圖畫不出來：chartroom 爆了');
  });

  it('adds an edge with two clicks, ignores the same node twice, and draws a loop when asked', async () => {
    await mount();
    fireEvent.click(btn('更多工具'));
    fireEvent.click(screen.getByRole('menuitem', { name: '新增連線' }));
    fireEvent.click(node('a'));
    fireEvent.click(node('a'));
    await new Promise((r) => setTimeout(r, 20));
    expect(posts()).toHaveLength(0);
    fireEvent.click(node('b'));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(batch(0)).toEqual({ ops: [{ op: 'add', rec: { edge: 'e1', in: 'main', from: 'a', to: 'b', arrow: 'end' } }] });
    expect(sent(0).text).toBe('新增連線 a → b');
    fireEvent.click(btn('回圈（虛線）'));
    fireEvent.click(node('b'));
    fireEvent.click(node('a'));
    await waitFor(() => expect(posts()).toHaveLength(2));
    expect(batch(1).ops[0].rec).toMatchObject({ from: 'b', to: 'a', dash: true });
    expect(sent(1).text).toBe('新增回圈 b → a');
  });

  it('renames a node on double click; an unchanged name posts nothing', async () => {
    await mount();
    fireEvent.doubleClick(node('a'));
    expect([editor()?.value, editor()?.placeholder]).toEqual(['甲', '節點名稱']);
    fireEvent.submit(editor()?.closest('form') as HTMLFormElement);
    expect(editor()).toBeNull();
    fireEvent.doubleClick(node('a'));
    fireEvent.change(screen.getByLabelText('改名 a'), { target: { value: '乙' } });
    fireEvent.submit(editor()?.closest('form') as HTMLFormElement);
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(batch(0)).toEqual({ ops: [{ op: 'set', id: 'a', f: { label: '乙' } }] });
    expect(sent(0).text).toBe('改名 a：甲 → 乙');
    await waitFor(() => expect(editor()).toBeNull());
  });

  it('renames an edge on double click with the edge wording', async () => {
    await mount();
    fireEvent.doubleClick(node('e7'));
    const box = screen.getByLabelText('連線 e7 的文字') as HTMLInputElement;
    expect([box.value, box.placeholder]).toEqual(['線', '連線上的文字']);
    fireEvent.change(box, { target: { value: '新線' } });
    fireEvent.submit(box.closest('form') as HTMLFormElement);
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(batch(0)).toEqual({ ops: [{ op: 'set', id: 'e7', f: { label: '新線' } }] });
    expect(sent(0).text).toBe('改連線 e7 文字：線 → 新線');
  });

  it('keeps the rename editor and the typed text when the save fails', async () => {
    reply = { ok: false, status: 409, text: async () => 'not at a gate' };
    await mount();
    fireEvent.doubleClick(node('a'));
    fireEvent.change(screen.getByLabelText('改名 a'), { target: { value: '乙' } });
    fireEvent.submit(editor()?.closest('form') as HTMLFormElement);
    expect((await screen.findByRole('alert')).textContent).toBe('沒有寫進去：not at a gate');
    expect(editor()?.value).toBe('乙');
  });

  it('deletes the selection on Delete and Backspace, and drops the last change on Ctrl+Z', async () => {
    await mount();
    fireEvent.click(node('a'));
    fireEvent.keyDown(view(), { key: 'Delete' });
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect([batch(0), sent(0).text]).toEqual([{ ops: [{ op: 'del', id: 'a' }] }, '刪除 a']);
    fireEvent.click(node('b'));
    fireEvent.keyDown(view(), { key: 'Backspace' });
    await waitFor(() => expect(posts()).toHaveLength(2));
    expect(batch(1)).toEqual({ ops: [{ op: 'del', id: 'b' }] });
    fireEvent.keyDown(view(), { key: 'z', ctrlKey: true });
    await waitFor(() => expect(posts()).toHaveLength(3));
    expect(sent(2)).toMatchObject({ op: 'drop', at: '0' });
  });

  it('gives a new node the chosen category', async () => {
    await mount();
    fireEvent.keyDown(view(), { key: 'n' });
    fireEvent.change(screen.getByLabelText('類別'), { target: { value: 'store' } });
    fireEvent.click(svgEl(), { clientX: 5, clientY: 6 });
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(batch(0).ops[0].rec).toMatchObject({ icon: 'fk:store' });
  });

  it('shows a chevron-down on the 更多工具 button', async () => {
    await mount();
    expect(btn('更多工具').querySelector('svg.lucide-chevron-down[aria-hidden="true"]')).not.toBeNull();
  });

  it('gives the zoom group its own row and lets the view title wrap at 412', () => {
    const at412 = css.match(/@media \(max-width: 520px\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(at412).toMatch(/\.bd-crumbs, \.bd-zoom \{[^}]*flex-basis: 100%/);
    expect(at412).toMatch(/\.bd-vtitle \{[^}]*white-space: normal/);
  });

  it('swaps the Ctrl+wheel wording for a swipe cue at 412, both tails in one span', async () => {
    await mount();
    const mouse = document.querySelector('.bd-hint .bd-hint-mouse');
    const touch = document.querySelector('.bd-hint .bd-hint-touch');
    expect(mouse?.textContent).toBe('，Ctrl+滾輪縮放');
    expect(touch?.textContent).toBe('，往右滑看更多');
    expect(touch?.parentElement).toBe(mouse?.parentElement);
    expect(mouse?.parentElement?.parentElement?.className).toBe('bd-hint');
    expect(css).toMatch(/^\.bd-hint-touch \{ display: none; \}/m);
    const at412 = css.match(/@media \(max-width: 520px\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(at412).toMatch(/\.bd-hint-mouse \{ display: none; \}/);
    expect(at412).toMatch(/\.bd-hint-touch \{ display: inline; \}/);
  });

  it('keeps drag-pan from selecting node text', () => {
    expect(css).toMatch(/^\.bd-view \{[^}]*user-select: none;/m);
  });

  it('gives toolbar, menu and zoom buttons a 44px touch height on coarse pointers and at 412', () => {
    expect(css).toMatch(/@media \(pointer: coarse\), \(max-width: 520px\) \{ \.bd-tool, \.bd-mi, \.bd-zoom button \{ min-block-size: 44px;/);
  });

  it('closes the menu on an outside press and on Esc, and Esc in the editor cancels', async () => {
    await mount();
    fireEvent.click(btn('更多工具'));
    fireEvent.pointerDown(document.body);
    expect(menuOpen()).toBe(false);
    fireEvent.click(btn('更多工具'));
    fireEvent.keyDown(screen.getByRole('menuitem', { name: '新增節點' }), { key: 'Escape' });
    expect(menuOpen()).toBe(false);
    fireEvent.doubleClick(node('a'));
    fireEvent.keyDown(editor() as HTMLInputElement, { key: 'Escape' });
    expect(editor()).toBeNull();
    expect(posts()).toHaveLength(0);
  });

  it('pans on a drag over empty space and zooms on Ctrl+wheel without zooming the page', async () => {
    await mount();
    fireEvent.pointerDown(svgEl(), { pointerId: 1, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(svgEl(), { pointerId: 1, clientX: 40, clientY: 20 });
    fireEvent.pointerUp(svgEl(), { pointerId: 1, clientX: 40, clientY: 20 });
    expect(svgEl().getAttribute('viewBox')).toBe('-40 -20 400 200');
    const plain = new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true });
    act(() => { view().dispatchEvent(plain); });
    expect(plain.defaultPrevented).toBe(false);
    const pinch = new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, bubbles: true, cancelable: true });
    act(() => { view().dispatchEvent(pinch); });
    expect(pinch.defaultPrevented).toBe(true);
    expect(svgEl().getAttribute('viewBox')).not.toBe('-40 -20 400 200');
  });
});
