import { StrictMode } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import overview from '../../../lib/overview-fields.json';
import type { StationData } from '@/lib/route';
import { FIELDS, Mobile, answersOf, clashOf, clashesOf, codeIn, deviceName, dotsOf, kilo, kpisOf, leftOf, leftWords, outWords, paceOf, progressOf, quotaLeft, sayRefusal, sessionHref, sessionOf, stageMedians, stopSession, stopWhy, swipeOf, tabOf, whereOf } from './Mobile';
import { hrefOf } from '@/lib/route';

// K2's Composer keeps its own draft, so the stand-in does too: a remount (key={sessionId}) is what empties it.
vi.mock('@/components/MobileMedia', async () => {
  const { useState } = await import('react');
  return {
    Composer: (p: { sessionId: string; onSend(text: string): void }) => {
      const [draft, setDraft] = useState('');
      return <form data-block="m-detail-att" data-session={p.sessionId}>
        <input aria-label="草稿" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button type="button" onClick={() => p.onSend('下一句')}>送出下一句</button>
      </form>;
    },
    ScanQr: (p: { onCode(text: string): void; onCancel(): void }) => <div data-block="m-pair-camera">
      <button type="button" onClick={() => p.onCode('https://pc.tail.ts.net/m#/pair/ab12cd34')}>掃到了</button>
      <button type="button" onClick={() => p.onCancel()}>取消</button>
    </div>,
  };
});

// J2's session page; here only which id it was handed and its back.
vi.mock('@/components/MobileSession', () => ({
  MobileSession: (p: { id: string; back(): void }) => <div data-block="m-session" data-id={p.id}><button type="button" onClick={p.back}>返回現在</button></div>,
}));

// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Mobile.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const T0 = Date.now();
const Q = 'Design -> Plan | fankeel : TODO 全表盤點，照這份設計進 plan？';
const GATE = {
  id: '1f5af144-0000-4000-8000-000000000001', root: 'F:\\ymlab\\fankeel', task: 'TODO 全表盤點', project: 'fankeel', stage: 'design',
  route: ['survey', 'design', 'plan'], since: T0 - 4 * 60e3, until: T0 + 98e3,
  questions: [{ header: 'Design -> Plan', question: Q, options: [{ label: '再改設計', description: '留在 design' }, { label: 'Go to Plan (Recommended)', description: '照 design.md 拆任務' }, { label: '收工' }] }],
};
const row = (id: string, task: string, state: string, more: object = {}) => ({ id, root: 'F:\\ymlab\\fankeel', task, project: 'fankeel', stage: 'build', route: [], gate: false, state, updated: T0 - 60e3, away: null, ...more });
const model = (more: object = {}) => ({
  host: 'sh-pro6000', at: T0, gates: [GATE], stopped: [], rc: { live: [], ended: [] },
  tasks: [row(GATE.id, 'TODO 全表盤點', 'gate', { gate: true, stage: 'design' }), row('529b3329', '合成聲音資料', 'running')],
  done: [{ id: 'ee045276', task: '桌機 ZIP 轉換', kind: 'end', stage: 'land', at: T0 - 3600e3, usd: 4.21 }], ...more,
});
type Hit = { url: string; init?: RequestInit };
function stub(routes: Record<string, () => Response | Promise<Response>>) {
  const hits: Hit[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    hits.push({ url, init });
    const key = Object.keys(routes).find((k) => url.startsWith(k));
    return key ? routes[key]() : new Response('no route', { status: 404 });
  }));
  return hits;
}
const json = (v: unknown, status = 200) => () => new Response(JSON.stringify(v), { status });
const text = (t: string, status: number) => () => new Response(t, { status });
const LOAD = { loading: false, hasData: false, error: null, readAt: null };
const mount = (reload = () => {}, data: { sessions: never[]; nonce?: string } | null = null) => render(<Mobile data={data} load={LOAD} now={T0} reload={reload} />);
const hash = (h: string) => act(() => { window.location.hash = h; window.dispatchEvent(new HashChangeEvent('hashchange')); });
// The overview repeats the gate's question and the picked session's name, so list assertions read their own block.
const inGates = () => within(document.querySelector('[data-block="m-gates"]') as HTMLElement);
const inSessions = () => within(document.querySelector('[data-block="m-sessions"]') as HTMLElement);

beforeEach(() => { window.location.hash = ''; document.documentElement.classList.remove('dark'); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('Mobile helpers', () => {
  it('seconds left, wait words, tabs, answersOf', () => {
    expect([leftOf(T0 + 98_400, T0), leftOf(T0 - 5, T0)]).toEqual([98, 0]);
    expect(['', '#/', '#/ask', '#/rc', '#/quota', '#/progress', '#/pair/AB12CD34', '#/done', '#/s/abc', '#/s/a%2Fb', '#/s/abc/gate', '#/s/abc/x'].map(tabOf)).toEqual(['home', 'home', 'home', 'home', 'home', 'home', 'home', 'done', 'session', 'session', 'session', 'home']);
    expect([sessionOf('#/s/a%2Fb'), sessionOf('#/s/a%2Fb/gate'), sessionOf('#/s/abc/x'), sessionOf('#/done'), sessionHref('a/b')]).toEqual(['a/b', 'a/b', null, null, '#/s/a%2Fb']);
    const qs = [{ question: 'a', options: [] }, { question: 'b', options: [], multiSelect: true }];
    expect(answersOf(qs, { 0: ['x'], 1: ['p', 'q'] }, { 0: ' 自己寫 ', 1: 'r' })).toEqual({ a: '自己寫', b: 'p, q, r' });
    expect([answersOf(qs, { 0: ['x'] }, {}), answersOf([], {}, {})]).toEqual([null, null]);
  });
  it('route dots, where-words and swipes', () => {
    expect(dotsOf(['a', 'b', 'c'], 'b')).toEqual(['done', 'cur', 'next']);
    expect(dotsOf(['a', 'b'], 'zz')).toEqual(['next', 'next']);
    expect([whereOf(['a', 'b', 'c'], 'c'), whereOf([], 'build')]).toEqual(['c 第 3 站，共 3 站', 'build']);
    expect([swipeOf(-64, 0), swipeOf(63, 0), swipeOf(100, 51), swipeOf(120, 10)]).toEqual(['next', null, null, 'prev']);
  });
});

describe('Mobile — 現在／完成（2026-11-19 m-redesign）', () => {
  const rich = () => render(<Mobile data={STN} load={LOAD} now={T0} reload={() => {}} />);
  it('gate cards come first, each a link into its session saying where it is and how long is left', async () => {
    stub({ '/station/mobile.json': json(model()) });
    mount();
    const link = await screen.findByRole('link', { name: /^打開「TODO 全表盤點」的對話/ });
    expect(link.getAttribute('href')).toBe('#/s/' + GATE.id);
    expect(link.getAttribute('aria-label')).toBe('打開「TODO 全表盤點」的對話：' + Q + '（design 第 2 站，共 3 站，還 98 秒 可以從手機答）');
    expect([...link.querySelectorAll('.msx-dots > span')].map((d) => d.getAttribute('data-d'))).toEqual(['done', 'cur', 'next']);
    expect(document.querySelector('[data-block="m-gates"] .mg-count')!.textContent).toBe('1 個 session 在等你');
    expect(document.querySelector('main > [data-block]')!.getAttribute('data-block')).toBe('m-gates');
    expect(screen.getByRole('link', { name: '現在：1 個在等你' }).getAttribute('aria-current')).toBe('page');
    expect(document.querySelectorAll('[data-block="m-tabbar"] a')).toHaveLength(2);
  });
  it('a gate past its time reads 交回終端 on the card and still opens the session', async () => {
    stub({ '/station/mobile.json': json(model({ gates: [{ ...GATE, until: T0 - 1000 }] })) });
    mount();
    await screen.findByText('交回終端');
    const link = document.querySelector('[data-block="m-gates"] a.mg-card')!;
    expect(link.getAttribute('aria-label')).toContain('已交回終端，要在電腦上答');
    expect(link.getAttribute('href')).toBe('#/s/' + GATE.id);
  });
  it('with 11 waiting gates 3 cards show; 再顯示 8 張 opens the rest and 收起 folds them', async () => {
    const gates = Array.from({ length: 11 }, (_, i) => ({ ...GATE, id: 'g' + i, task: '關卡' + i }));
    stub({ '/station/mobile.json': json(model({ gates })) });
    mount();
    await screen.findAllByText(Q);
    const cards = () => document.querySelectorAll('[data-block="m-gates"] a.mg-card');
    expect(cards()).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: '再顯示 8 張' }));
    expect(cards()).toHaveLength(11);
    fireEvent.click(screen.getByRole('button', { name: '收起' }));
    expect(cards()).toHaveLength(3);
  });
  it('session rows: one link each into the session page, a state icon, route dots; past eight they fold', async () => {
    const stuck = { since: T0, minutes: 5, preanswered: [], stopped: { kind: 'verify', command: 'npm test' } };
    const many = Array.from({ length: 9 }, (_, i) => row('s' + i, '第 ' + i + ' 個', i === 0 ? 'idle' : 'running', { route: ['build', 'verify'], away: i === 1 ? stuck : null }));
    stub({ '/station/mobile.json': json(model({ gates: [], tasks: many })) });
    mount();
    await inSessions().findByText('第 0 個');
    const links = () => [...document.querySelectorAll('[data-block="m-sessions"] a.msx-row')];
    expect(links()).toHaveLength(8);
    expect([links()[0].getAttribute('href'), links()[0].getAttribute('aria-label')]).toEqual(['#/s/s0', '第 0 個：停下來，build 第 1 站，共 2 站，1 分前有動靜。點開看對話']);
    expect([...document.querySelectorAll('[data-block="m-sessions"] .msx-item')].slice(0, 3).map((li) => li.getAttribute('data-state'))).toEqual(['idle', 'stuck', 'run']);
    fireEvent.click(screen.getByRole('button', { name: '再顯示 1 個' }));
    expect(links()).toHaveLength(9);
    expect(screen.getByRole('button', { name: '只看前 8 個' }).getAttribute('aria-expanded')).toBe('true');
  });
  it('#/s/<id> draws MobileSession for that id with no tab bar; its back returns to 現在', async () => {
    stub({ '/station/mobile.json': json(model()) });
    rich();
    await inGates().findByText(Q);
    await hash('#/s/' + GATE.id);
    expect(document.querySelector('[data-block="m-session"]')!.getAttribute('data-id')).toBe(GATE.id);
    expect(document.querySelector('[data-block="m-tabbar"]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '返回現在' }));
    await screen.findByRole('heading', { level: 1, name: '現在' });
    expect(window.location.hash).toBe('#/');
  });
  it('with no station-data yet the session page says 讀取中… and links back', async () => {
    stub({ '/station/mobile.json': json(model()) });
    window.location.hash = '#/s/' + GATE.id;
    mount();
    expect(screen.getByRole('status').textContent).toBe('讀取中…');
    expect(screen.getByRole('link', { name: '回到現在' }).getAttribute('href')).toBe('#/');
  });
  it('a sideways swipe moves 現在 → 完成 and back; a short or mostly vertical one does not', async () => {
    stub({ '/station/mobile.json': json(model()) });
    mount();
    await inGates().findByText(Q);
    const main = document.querySelector('main')!;
    const swipe = (dx: number, dy: number) => {
      fireEvent.touchStart(main, { touches: [{ clientX: 200, clientY: 300 }] });
      fireEvent.touchEnd(main, { changedTouches: [{ clientX: 200 + dx, clientY: 300 + dy }] });
    };
    swipe(-40, 0);
    swipe(-120, 80);
    expect(window.location.hash).toBe('');
    swipe(-120, 10);
    await screen.findByRole('heading', { level: 1, name: '完成' });
    swipe(120, 0);
    await screen.findByRole('heading', { level: 1, name: '現在' });
  });
  it('撞檔 and 停了沒收 fold into one line; opened, it names the file, who is on it, and links the desktop 工作 page', async () => {
    stub({ '/station/mobile.json': json(model()) });
    rich();
    await inGates().findByText(Q);
    const fold = document.querySelector('[data-block="m-blocked"]') as HTMLDetailsElement;
    expect([fold.open, fold.querySelector('summary')!.textContent]).toEqual([false, '1 個檔撞了 · 1 個停了沒收']);
    expect(fold.textContent).toMatch(/lib\/station\.js[\s\S]*設計、發版 都在改[\s\S]*1 個 session 停了沒收/);
    expect(within(fold).getByRole('link', { name: '到桌機 工作 清掉' }).getAttribute('href')).toBe('/?full=1' + hrefOf('work'));
  });
  it('遠端與配對 opens a sheet with the RC sessions, live first, and the pairing section; 關閉 closes it', async () => {
    stub({ '/station/mobile.json': json(model({ rc: { live: [{ id: 'r1', task: '連著的', name: '', machine: 'sh-pro6000' }], ended: [{ id: 'r2', task: '', name: '舊的', machine: 'sh-pro6000' }] } })) });
    mount();
    fireEvent.click(await screen.findByRole('button', { name: '遠端與配對' }));
    await screen.findByText('連著的');
    const sheet = document.querySelector('[data-block="m-remote-sheet"]') as HTMLElement;
    expect(sheet.querySelector('[data-block="m-rc"]')!.textContent).toMatch(/連著的[\s\S]*連著[\s\S]*舊的[\s\S]*已結束/);
    expect(sheet.querySelector('[data-block="m-pair"]')).not.toBeNull();
    fireEvent.click(within(sheet).getByRole('button', { name: '關閉' }));
    expect(document.querySelector('[data-block="m-remote-sheet"]')).toBeNull();
  });
  it('while the first read is out: busy skeletons, and neither list claims to be empty', async () => {
    stub({ '/station/mobile.json': () => new Promise<Response>(() => {}) });
    mount();
    const gates = document.querySelector('[data-block="m-gates"]')!;
    expect([gates.getAttribute('aria-busy'), gates.querySelectorAll('.m-sk').length]).toEqual(['true', 2]);
    expect(screen.queryByText('沒有人在等你')).toBeNull();
    expect(document.querySelector('[data-block="m-sessions"]')!.textContent).not.toContain('沒有 session 開著');
  });
  it('nothing waiting and nothing open: 沒有人在等你, 沒有 session 開著, and no count on 現在', async () => {
    stub({ '/station/mobile.json': json(model({ gates: [], tasks: [] })) });
    mount();
    await screen.findByText('沒有人在等你');
    expect(screen.getByText('沒有 session 開著。')).toBeTruthy();
    expect(screen.getByRole('link', { name: '現在' }).querySelector('.m-tab-n')).toBeNull();
  });
});

describe('Mobile — list, errors, tabs', () => {
  it('the options line wraps to two lines instead of one ellipsis line', () => {
    expect(css).toMatch(/\.m-card-opts\s*\{[^}]*-webkit-line-clamp: 2/);
    expect(css).not.toMatch(/\.m-card-opts[^{]*\{[^}]*white-space: nowrap/);
  });
  it('a 500 says when the computer last answered; a 401 says to pair', async () => {
    stub({ '/station/mobile.json': text('boom', 500) });
    const { unmount } = mount();
    expect((await screen.findByRole('alert')).textContent).toContain('連不到電腦：station 上次回應在 —。');
    expect(document.querySelector('[data-block="m-topbar"]')!.textContent).toContain('連不到電腦');
    unmount();
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    mount();
    expect((await screen.findByRole('alert')).textContent).toContain('這支手機還沒配對');
  });
  it('re-reads every 5 seconds; a failed read keeps the cards, and retry reconnects', async () => {
    let down = false;
    const hits = stub({ '/station/mobile.json': () => (down ? new Response('boom', { status: 500 }) : json(model())()) });
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    mount();
    await inGates().findByText(Q);
    down = true;
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(hits.filter((h) => h.url === '/station/mobile.json')).toHaveLength(2);
    const alert = await inGates().findByRole('alert');
    expect(alert.textContent).toMatch(/連不到電腦：sh-pro6000 上次回應在 \d\d:\d\d。/);
    expect(document.querySelector('[data-gate="' + GATE.id + '"]')).toBeTruthy();
    expect(document.querySelector('.m-live-dot[data-off]')).not.toBeNull();
    down = false;
    fireEvent.click(within(alert).getByRole('button', { name: '重新連到電腦' }));
    await act(async () => {});
    expect(hits.filter((h) => h.url === '/station/mobile.json')).toHaveLength(3);
    expect(inGates().queryByRole('alert')).toBeNull();
    expect(document.querySelector('[data-block="m-topbar"]')!.textContent).toContain('電腦連著');
  });
  it('完成 while the first read is out: 讀取中…, and it does not claim to be empty', async () => {
    stub({ '/station/mobile.json': () => new Promise<Response>(() => {}) });
    window.location.hash = '#/done';
    mount();
    const done = document.querySelector('[data-block="m-done"]')!;
    expect(done.textContent).toContain('讀取中…');
    expect(done.textContent).not.toMatch(/沒有完成的|0 筆/);
  });
  it('完成 on a 500 says when, on a 401 says to pair, and does not claim to be empty', async () => {
    stub({ '/station/mobile.json': text('boom', 500) });
    window.location.hash = '#/done';
    const { unmount } = mount();
    expect((await screen.findByRole('alert')).textContent).toContain('連不到電腦：station 上次回應在 —。');
    expect(document.querySelector('[data-block="m-done"]')!.textContent).not.toMatch(/沒有完成的|0 筆/);
    unmount();
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    mount();
    expect((await screen.findByRole('alert')).textContent).toContain('這支手機還沒配對');
  });
  it('the 完成 tab lists what finished', async () => {
    stub({ '/station/mobile.json': json(model({ done: [...model().done, { id: 'aa', task: '別的', kind: 'stage', stage: 'design', at: T0, usd: null }] })) });
    window.location.hash = '#/done';
    mount();
    await screen.findByText('桌機 ZIP 轉換');
    expect(document.querySelector('[data-block="m-done"]')!.textContent).toMatch(/任務結束[\s\S]*\$4\.21/);
    expect(document.querySelector('[data-block="m-done"]')!.textContent).toMatch(/design 完成[\s\S]*—/);
  });
  it('an empty 完成 says so; the remote sheet with no RC sessions says so', async () => {
    stub({ '/station/mobile.json': json(model({ done: [] })) });
    window.location.hash = '#/done';
    mount();
    await screen.findByText('48 小時內沒有完成的');
    fireEvent.click(screen.getByRole('button', { name: '遠端與配對' }));
    expect(await screen.findByText('沒有開過 Remote Control 的 session')).toBeTruthy();
  });
  it('theme toggles the dark class', async () => {
    stub({ '/station/mobile.json': json(model()) });
    mount();
    const theme = screen.getByRole('button', { name: '切換深淺色' });
    fireEvent.click(theme);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    fireEvent.click(theme);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});

describe('Mobile — 412px frame, 44px targets, focus rings', () => {
  // Innermost blocks only, so a rule inside @media is read as its own selector list.
  const split = (sels: string) => sels.split(/,(?![^()]*\))/).map((x) => x.trim());
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: split(m[1]), body: m[2] }));
  const block = (sel: string) => {
    const body = rules.filter((r) => r.sel.includes(sel)).map((r) => r.body).join(';');
    expect(body, sel).not.toBe('');
    return body;
  };
  it('phone and sheet are 412px wide at most; the tab bar is two columns', () => {
    expect(block('.m-phone')).toMatch(/max-inline-size:\s*412px/);
    expect(block('.m-sheet')).toMatch(/max-inline-size:\s*412px/);
    expect(block('.m-tabs')).toMatch(/grid-template-columns:\s*repeat\(2,/);
  });
  it('every tap target class is at least 44px tall', () => {
    for (const sel of ['.m-btn', '.m-send', '.m-own', ':is(.m-phone, .m-sheet) .sd-link', ':is(.m-phone, .m-sheet) .sd-opt']) expect(block(sel), sel).toMatch(/min-block-size:\s*44px/);
    expect(block('.m-icon-btn')).toMatch(/inline-size:\s*44px;\s*block-size:\s*44px/);
    for (const sel of ['.m-tab', '.m-row', '.msx-row']) expect(block(sel), sel).toMatch(/min-block-size:\s*56px/);
  });
  it('the option input is a 44px box with its 20px mark inside (todo station-ui-9)', () => {
    const input = block(':is(.m-phone, .m-sheet) .sd-opt input');
    expect(input).toMatch(/appearance:\s*none/);
    expect(input).toMatch(/inline-size:\s*44px;\s*block-size:\s*44px/);
    expect(input).not.toMatch(/inline-size:\s*20px/);
    expect(block(':is(.m-phone, .m-sheet) .sd-opt input::before')).toMatch(/inline-size:\s*20px;\s*block-size:\s*20px/);
    expect(block(':is(.m-phone, .m-sheet) .sd-opt input[type="radio"]::before')).toMatch(/border-radius:\s*999px/);
    expect(block(':is(.m-phone, .m-sheet) .sd-opt input:checked::before')).toMatch(/border-color:\s*var\(--primary\)/);
    // Two stacked 44px inputs need GAP = 8 between them (lib/probes/a11y.js:12): 12px padding makes a one-line option 52px.
    expect(block(':is(.m-phone, .m-sheet) .sd-opt')).toMatch(/padding:\s*12px 8px/);
  });
  it('keyboard focus draws a ring in the phone and in the portalled sheet', () => {
    expect(block(':is(.m-phone, .m-sheet) :focus-visible')).toMatch(/outline:\s*2px solid var\(--ring\)/);
    expect(block(':is(.m-phone, .m-sheet) .sd-opt:has(input:focus-visible)')).toMatch(/outline:\s*2px solid/);
  });
  it('no shared sd- rule leaks out of the phone page', () => {
    const selectors = rules.flatMap((r) => r.sel);
    expect(selectors.length).toBeGreaterThan(40);
    expect(selectors.filter((s) => /^\.sd-/.test(s))).toEqual([]);
  });
  it('the sheet options are a ruled list, not boxed cards', () => {
    const opt = block(':is(.m-phone, .m-sheet) .sd-opt');
    expect(opt).toMatch(/border:\s*0/);
    expect(opt).toMatch(/border-radius:\s*0/);
    expect(block(':is(.m-phone, .m-sheet) .sd-opts')).toMatch(/gap:\s*0/);
    expect(block(':is(.m-phone, .m-sheet) .sd-opt:has(input:checked)')).toMatch(/border-color:\s*var\(--border\)/);
  });
  it('gate chip is filled primary, the active tab has a bar, inert rows do not press', () => {
    const gate = block('.m-state[data-state="gate"]');
    expect(gate).toMatch(/background:\s*var\(--primary\)/);
    expect(gate).toMatch(/color:\s*var\(--primary-foreground\)/);
    const bar = block('.m-tab[aria-current="page"]::before');
    expect(bar).toMatch(/content:\s*""/);
    expect(bar).toMatch(/block-size:\s*2px/);
    expect(block('.m-row')).not.toMatch(/cursor/);
    expect(block('button.m-row')).toMatch(/cursor:\s*pointer/);
    const selectors = rules.flatMap((r) => r.sel);
    expect(selectors).toContain('button.m-row:active');
    expect(selectors.filter((x) => /(^|\s)\.m-row:(active|hover)/.test(x))).toEqual([]);
  });
  it('every control on 現在 and in the remote sheet carries a class that makes it a 44px target', async () => {
    const many = Array.from({ length: 9 }, (_, i) => row('s' + i, '第 ' + i + ' 個', 'running'));
    stub({ '/station/mobile.json': json(model({ tasks: many, gates: Array.from({ length: 4 }, (_, i) => ({ ...GATE, id: 'g' + i })) })) });
    render(<Mobile data={STN} load={LOAD} now={T0} reload={() => {}} />);
    await inGates().findAllByText(Q);
    fireEvent.click(screen.getByRole('button', { name: '遠端與配對' }));
    await screen.findByRole('textbox', { name: '8 位配對碼' });
    const tap = ['m-btn', 'm-icon-btn', 'm-tab', 'sd-link', 'm-own', 'm-fold-h', 'mg-card', 'msx-row', 'mqb'];
    const controls = [...document.querySelectorAll('button, a[href], textarea, input, summary')];
    expect(controls.length).toBeGreaterThan(15);
    expect(controls.filter((el) => !tap.some((c) => el.classList.contains(c))).map((el) => el.outerHTML.slice(0, 80))).toEqual([]);
  });
});

const FIVE = 5 * 3600e3;
const SEVEN = 7 * 864e5;
const PHONE = {
  id: GATE.id, root: GATE.root, task: GATE.task, project: 'fankeel', stage: 'design', route: GATE.route, state: 'gate', attached: false,
  gate: { questions: GATE.questions, since: GATE.since, until: GATE.until },
  background: [{ id: 'a1', type: 'local_agent', status: 'running', description: 'reviewer', command: '', since: T0 }, { id: 'b1', type: 'local_bash', status: 'running', description: '', command: 'npm test', since: T0 }],
  context: { tokens: 412000, at: 800000, window: null },
  limits: { at: T0, five: 38, fiveResets: T0 + 0.48 * FIVE, seven: 61, sevenResets: T0 + 0.47 * SEVEN },
};
const DATA = { sessions: [
  { id: GATE.id, state: 'live', task: 'TODO 全表盤點', stage: 'design', claims: ['station-ui/src/App.tsx', 'lib/mobile.js'], notes: ['design：Band 拿掉'], next: '等你回答 design 的關卡', model: 'opus 5.5', effort: 'high', bridge: true, version: '0.234.0', usd: 2.57, agentUsd: 1.64 },
  { id: '529b3329', state: 'live', task: '合成聲音資料', stage: 'build', claims: ['station-ui/src/App.tsx'] },
] } as unknown as StationData;
const pairBlock = () => document.querySelector('[data-block="m-pair"]') as HTMLElement;
const codeBox = () => within(pairBlock()).getByRole('textbox', { name: '8 位配對碼' }) as HTMLInputElement;
const waitBox = () => screen.findByRole('textbox', { name: '8 位配對碼' });

describe('Mobile helpers — overview fields, pace, kilo, clash, pairing code, refusals', () => {
  it('FIELDS is the shared list read from lib/overview-fields.json', () => {
    expect(FIELDS).toEqual(overview.fields);
    expect(overview.fields).toEqual(['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot']);
  });
  it('helpers: window pace, kilo, clash, pairing code, say refusals', () => {
    expect([paceOf(T0 + 0.48 * FIVE, FIVE, T0), paceOf(null, FIVE, T0)]).toEqual([52, null]);
    expect([kilo(412000), kilo(1_250_000)]).toEqual(['412k', '1.3M']);
    const all = DATA.sessions as unknown as Parameters<typeof clashOf>[1];
    expect(clashOf(all[0], all)).toEqual([{ file: 'station-ui/src/App.tsx', holders: [all[1]] }]);
    expect([codeIn('https://x/m#/pair/ab12cd34'), codeIn(' zz99yy88 '), codeIn('short')]).toEqual(['AB12CD34', 'ZZ99YY88', null]);
    expect(sayRefusal(400, 'a message is at most 4000 characters')).toBe('訊息超過 4000 個字，所以沒送出。刪短或拆成兩則再送。');
  });
  it('helpers: device names, refusals with no known reason, an ended holder is no clash', () => {
    expect(['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', 'Mozilla/5.0 (iPad; CPU OS 18_0)', 'Mozilla/5.0 (Linux; Android 15)', 'curl/8'].map(deviceName)).toEqual(['iPhone', 'iPad', 'Android', '手機']);
    expect(sayRefusal(0, 'network')).toBe('送不到 station serve：確認電腦醒著，再送一次。');
    expect(sayRefusal(500, 'boom')).toBe('測站沒收下（500）：boom');
    const lone = [{ id: 'x', state: 'live', claims: ['a'] }, { id: 'y', state: 'ended', claims: ['a'] }];
    expect(clashOf(lone[0], lone)).toEqual([]);
  });
});

describe('Mobile — Composer and pairing', () => {
  const openRemote = async () => { mount(); fireEvent.click(await screen.findByRole('button', { name: '遠端與配對' })); };
  it('the 遠端 tab scans a QR and pairs with its code', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/station/remote/pair': json({ device: { id: 'd1' } }, 201) });
    await openRemote();
    fireEvent.click(await screen.findByRole('button', { name: '掃桌機測站上的 QR' }));
    fireEvent.click(screen.getByRole('button', { name: '掃到了' }));
    await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
    expect(new URLSearchParams(hits.find((h) => h.url === '/station/remote/pair')!.init!.body as string).get('code')).toBe('AB12CD34');
  });
  it('while scanning only the camera shows; 取消 or a camera that will not open falls back to the typed code, focused', async () => {
    stub({ '/station/mobile.json': json(model()) });
    await openRemote();
    fireEvent.click(await screen.findByRole('button', { name: '掃桌機測站上的 QR' }));
    expect(within(pairBlock()).queryByRole('textbox')).toBeNull();
    expect(within(pairBlock()).queryByRole('button', { name: '掃桌機測站上的 QR' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(document.querySelector('[data-block="m-pair-camera"]')).toBeNull();
    expect(document.activeElement).toBe(codeBox());
    expect(pairBlock().textContent).toContain('沒用相機：打桌機 設定 › 手機遠端 上的 8 位配對碼');
  });
  it('a typed code pairs on submit, upper-cased and named for the phone', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/station/remote/pair': json({ device: { id: 'd1' } }, 201) });
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)');
    await openRemote();
    fireEvent.change(await waitBox(), { target: { value: ' zz99yy88 ' } });
    fireEvent.submit(codeBox().closest('form')!);
    await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
    const body = new URLSearchParams(hits.find((h) => h.url === '/station/remote/pair')!.init!.body as string);
    expect([body.get('code'), body.get('name')]).toEqual(['ZZ99YY88', 'iPhone']);
    vi.restoreAllMocks();
  });
  it('a malformed code is refused on the field without posting', async () => {
    const hits = stub({ '/station/mobile.json': json(model()) });
    await openRemote();
    fireEvent.change(await waitBox(), { target: { value: 'short' } });
    fireEvent.click(within(pairBlock()).getByRole('button', { name: '配對這支手機' }));
    const err = await within(pairBlock()).findByRole('alert');
    expect(err.textContent).toBe('配對碼是 8 個英文字母或數字');
    expect([codeBox().getAttribute('aria-invalid'), codeBox().getAttribute('aria-describedby')]).toEqual(['true', err.id]);
    expect(hits.some((h) => h.url === '/station/remote/pair')).toBe(false);
  });
  it('a refused pairing says why and what to do', async () => {
    stub({ '/station/mobile.json': json(model()), '/station/remote/pair': text('code expired', 403) });
    await openRemote();
    fireEvent.change(await waitBox(), { target: { value: 'ab12cd34' } });
    fireEvent.submit(codeBox().closest('form')!);
    expect((await within(pairBlock()).findByRole('alert')).textContent).toBe('配對沒成功（403）：code expired。到桌機 設定 › 手機遠端 拿新的碼再試。');
  });
  it('opening /m#/pair/<code> on an unpaired phone pairs once on 首頁 and leaves the pairing hash', async () => {
    let paired = false;
    const hits = stub({
      '/station/mobile.json': () => (paired ? json(model())() : text('pair this phone first', 401)()),
      '/station/remote/pair': () => { paired = true; return json({ device: { id: 'd1' } }, 201)(); },
    });
    window.location.hash = '#/pair/ab12cd34';
    // StrictMode runs the mount effect twice; a spent code must still be posted once.
    render(<StrictMode><Mobile data={null} load={LOAD} now={T0} reload={() => {}} /></StrictMode>);
    await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('現在');
    expect(hits.filter((h) => h.url === '/station/remote/pair')).toHaveLength(1);
    expect(window.location.hash).toBe('#/');
    expect(within(pairBlock()).queryByRole('textbox')).toBeNull();
  });
  it('an already-paired phone opening a pairing URL does not post the code', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/station/phone.json': json(PHONE), '/station/remote/pair': json({ device: { id: 'd1' } }, 201) });
    window.location.hash = '#/pair/ab12cd34';
    mount();
    await inGates().findByText(Q);
    await act(async () => {});
    expect(hits.some((h) => h.url === '/station/remote/pair')).toBe(false);
    expect(pairBlock()).toBeNull();
  });
  it('after a pairing URL paired, leaving 現在 and coming back never posts the spent code again', async () => {
    let paired = false;
    const hits = stub({
      '/station/mobile.json': () => (paired ? json(model())() : text('pair this phone first', 401)()),
      '/station/remote/pair': () => { paired = true; return json({ device: { id: 'd1' } }, 201)(); },
    });
    window.location.hash = '#/pair/ab12cd34';
    mount();
    await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
    await hash('#/done');
    await hash('#/');
    await inGates().findByText(Q);
    expect(hits.filter((h) => h.url === '/station/remote/pair')).toHaveLength(1);
    expect(pairBlock()).toBeNull();
  });
  it('a refused pairing URL is spent: leaving 首頁 and coming back still unpaired does not post it again', async () => {
    const hits = stub({ '/station/mobile.json': text('pair this phone first', 401), '/station/remote/pair': text('code expired', 403) });
    window.location.hash = '#/pair/ab12cd34';
    mount();
    await screen.findByText(/配對沒成功（403）/);
    await hash('#/done');
    await hash('#/');
    await waitBox();
    await act(async () => {});
    expect(hits.filter((h) => h.url === '/station/remote/pair')).toHaveLength(1);
  });
  it('while a pairing POST is out the submit is disabled', async () => {
    let answer: (r: Response) => void = () => {};
    stub({ '/station/mobile.json': json(model()), '/station/remote/pair': () => new Promise<Response>((r) => { answer = r; }) });
    await openRemote();
    fireEvent.change(await waitBox(), { target: { value: 'ab12cd34' } });
    fireEvent.submit(codeBox().closest('form')!);
    await screen.findByText('配對中…');
    expect((within(pairBlock()).getByRole('button', { name: '配對這支手機' }) as HTMLButtonElement).disabled).toBe(true);
    await act(async () => { answer(new Response(JSON.stringify({ device: { id: 'd1' } }), { status: 201 })); });
    await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
  });
  it('a successful pairing reads mobile.json again and moves focus to the note that says so', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/station/remote/pair': json({ device: { id: 'd1' } }, 201) });
    await openRemote();
    fireEvent.change(await waitBox(), { target: { value: 'ab12cd34' } });
    const reads = () => hits.filter((h) => h.url === '/station/mobile.json').length;
    const before = reads();
    within(pairBlock()).getByRole('button', { name: '配對這支手機' }).focus();
    fireEvent.submit(codeBox().closest('form')!);
    const note = await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
    await act(async () => {});
    expect(reads()).toBe(before + 1);
    expect(note.getAttribute('role')).toBe('status');
    expect(document.activeElement).toBe(note);
  });
  it('現在 on a 401 offers the pairing section right under the gates, and again after 完成 and back', async () => {
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    mount();
    await screen.findByText('這支手機還沒配對，或配對失效了。');
    expect([...document.querySelectorAll('main > [data-block]')].slice(0, 2).map((b) => b.getAttribute('data-block'))).toEqual(['m-gates', 'm-pair']);
    await hash('#/done');
    await hash('#/');
    expect(within(pairBlock()).getByRole('button', { name: '掃桌機測站上的 QR' })).toBeTruthy();
  });
});

describe('Mobile — dark radios', () => {
  it('sets color-scheme dark on the phone and sheet under .dark so radios keep the conventional look', () => {
    expect(css).toMatch(/:root\.dark :is\(\.m-phone, \.m-sheet\)\s*\{[^}]*color-scheme: dark/);
    expect(css).toMatch(/\.sd-opt \{[^}]*min-block-size: 44px/);
  });
});

// 現在頁（mockup.html screen-phone）讀的 station-data：兩個在跑的任務都在 design，舊的那個走完 design 用了 8 分，
// 所以 design 的中位是 8 分；發版在本站 14 分（逾時），設計 3 分。帳號 1 是使用中的，帳號 2 的 5h 窗已重設。
const H = 3600e3;
const M = 60e3;
const STN = {
  nonce: 'n0',
  series: { days: ['2026-11-17', '2026-11-18'], landed: [5, 3], usd: [40, 28.2], sessions: [9, 7] },
  quota: { accounts: [
    { key: '4 12:00', windows: [{ end: T0 + 2 * H, steps: [{ v: 20 }, { v: 38 }] }], forecast: { at: T0, pct: 65, out: T0 + 30 * H }, out5: T0 + 3 * H },
    { key: '5 03:00', windows: [{ end: T0 - H, steps: [{ v: 90 }] }], forecast: { at: T0 - H, pct: 29, out: null }, out5: null },
  ] },
  sessions: [
    { id: GATE.id, state: 'live', task: '設計', project: 'fankeel', stage: 'design', route: ['survey', 'design', 'plan'], usd: 3, agentUsd: 0.42, account: '4 12:00', updated: T0, claims: ['lib/station.js'],
      stages: [{ stage: 'survey', from: T0 - 50 * M, to: T0 - 40 * M }, { stage: 'design', from: T0 - 3 * M, to: T0 }] },
    { id: '529b3329', state: 'live', task: '發版', project: 'fankeel-dist', stage: 'design', route: ['design', 'build'], usd: 1, agentUsd: 0, account: '5 03:00', updated: T0 - H, claims: ['lib/station.js'],
      stages: [{ stage: 'design', from: T0 - 14 * M, to: T0 }] },
    { id: 'c0', state: 'ended', task: '舊的', stage: 'land', route: ['design', 'land'], stages: [{ stage: 'design', from: T0 - 10 * H, to: T0 - 10 * H + 8 * M }] },
    { id: 'd0', state: 'stale', task: '停了', stage: 'build', route: ['build'], updated: T0 - 3 * H, stages: [] },
  ],
} as unknown as StationData;

describe('Mobile 現在 — data from station-data', () => {
  it('stage medians count finished stages only; progress puts the overdue task first', () => {
    expect(stageMedians(STN.sessions as never)).toEqual({ survey: 10 * M, design: 8 * M });
    const rows = progressOf(STN, T0);
    expect(rows.map((r) => [r.task, r.stage, r.spent, r.median, r.over])).toEqual([['發版', 'design', 14 * M, 8 * M, true], ['設計', 'design', 3 * M, 8 * M, false]]);
    expect(rows[1].usd).toBeCloseTo(3.42);
    expect(progressOf(null, T0)).toEqual([]);
  });
  it('quota left: the account in use first, a 5h window past its end reads full, 7d from the forecast', () => {
    expect(quotaLeft(STN, T0).map((a) => [a.name, a.inUse, a.left5, a.left7, a.out5, a.out7])).toEqual([
      ['帳號 1', true, 62, 35, T0 + 3 * H, T0 + 30 * H],
      ['帳號 2', false, 100, 71, null, null],
    ]);
    expect(quotaLeft(null, T0)).toEqual([]);
  });
  it('kpis: gates and the oldest wait, stopped sessions, the account in use, today landed and per landing', () => {
    const k = kpisOf(STN, [GATE], T0);
    expect([k.gates, k.oldest, k.stopped, k.quota?.left5, k.landed, k.spark]).toEqual([1, 4 * M, 1, 62, 3, [5, 3]]);
    expect(k.each).toBeCloseTo(9.4);
    expect(kpisOf(null, [], T0)).toEqual({ gates: 0, oldest: null, stopped: 0, quota: null, landed: null, each: null, spark: [] });
  });
  it('clashes are files two live sessions claim; out words say the time, the weekday when not today, or that it lasts', () => {
    expect(clashesOf(STN)).toEqual([{ file: 'lib/station.js', tasks: ['設計', '發版'] }]);
    const noon = new Date(2026, 10, 18, 12, 0).getTime();
    expect([outWords(noon + 3 * H, noon), outWords(new Date(2026, 10, 19, 22, 0).getTime(), noon), outWords(null, noon)]).toEqual(['約 15:00 用完', '約 週四 22:00 用完', '重設前用不完']);
  });
  it('stopSession posts session and nonce; a refusal comes back in Chinese, a 403 says why and to reload', async () => {
    const hits = stub({ '/station/stop': text(JSON.stringify({ ok: false, reason: 'that session is not running: its entry is down' }), 409) });
    expect(await stopSession('s1', 'n0')).toEqual({ ok: false, why: '這個 session 已經沒在跑了，不用再停。重新整理看它現在的狀態。' });
    const body = new URLSearchParams(hits[0].init!.body as string);
    expect([body.get('session'), body.get('nonce')]).toEqual(['s1', 'n0']);
    stub({ '/station/stop': text('wrong nonce: open the page this server printed and try again', 403) });
    expect(await stopSession('s1', undefined)).toEqual({ ok: false, why: '測站不收這一頁的要求（403）：這一頁帶的通行碼（nonce）對不上，多半是 station 重開過。重新整理再按一次。' });
    stub({ '/station/stop': json({ ok: true }) });
    expect(await stopSession('s1', 'n0')).toEqual({ ok: true });
  });
  it('stopWhy: every reason /station/stop sends reads in Chinese; an unknown one is never shown raw', () => {
    const reasons: [number, string][] = [
      [409, 'no such session on this page'], [409, 'that session is not running: no live process'], [409, 'that process is the station itself'],
      [409, 'could not end process 4242'], [500, 'process 4242 ended but its entry could not be marked stopped'],
      [403, 'wrong nonce: open the page this server printed and try again'], [0, 'network'], [418, 'something new'],
    ];
    for (const [status, why] of reasons) {
      const said = stopWhy(status, why);
      expect(said).not.toContain(why);
      expect(said).toMatch(/[\u4e00-\u9fff]/);
    }
    expect(stopWhy(418, 'something new')).toBe('測站沒停下它（418）。重新整理再試一次；一直這樣，到那個終端自己結束它。');
  });
});
