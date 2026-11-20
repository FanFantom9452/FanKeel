import { StrictMode } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { dur } from '@/lib/format';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { StationData } from '@/lib/route';
import { Mobile, answersOf, clashesOf, codeIn, deviceName, dotsOf, leftOf, leftWords, machineOf, outWords, quotaLeft, sayRefusal, sessionHref, sessionOf, stageMedians, stopSession, stopWhy, swipeOf, tabOf, whereOf, awayWords, paintOf, resetWords, usedOf } from './Mobile';
import { hrefOf } from '@/lib/route';

vi.mock('@/components/MobileMedia', () => ({
  ScanQr: (p: { onCode(text: string): void; onCancel(): void }) => <div data-block="m-pair-camera">
    <button type="button" onClick={() => p.onCode('https://pc.tail.ts.net/m#/pair/ab12cd34')}>掃到了</button>
    <button type="button" onClick={() => p.onCancel()}>取消</button>
  </div>,
}));

// J2's session page; here only which id it was handed and its back.
vi.mock('@/components/MobileSession', () => ({
  MobileSession: (p: { id: string; machine?: string; back(): void }) => <div data-block="m-session" data-id={p.id} data-machine={p.machine}><button type="button" onClick={p.back}>返回現在</button></div>,
}));

// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Mobile.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** Every declaration of the rules that list sel as one of their selectors. */
const rule = (sel: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(/,(?![^()]*\))/).map((x) => x.trim()).includes(sel)).map((m) => m[2]).join(';');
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
// A waiting gate is also a session row, and a failed read speaks in both lists, so list assertions read their own block.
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
  it('a session hash may carry ?m=<machine>; the plain #/s/<id> stays this computer\'s', () => {
    expect(['#/s/abc?m=lab', '#/s/abc/gate?m=lab', '#/s/abc?x=1'].map(tabOf)).toEqual(['session', 'session', 'home']);
    expect([sessionOf('#/s/a%2Fb?m=lab-pc'), machineOf('#/s/a%2Fb?m=lab-pc'), machineOf('#/s/abc'), machineOf('#/done')]).toEqual(['a/b', 'lab-pc', null, null]);
    expect([sessionHref('a/b', 'lab-pc'), sessionHref('a/b', undefined)]).toEqual(['#/s/a%2Fb?m=lab-pc', '#/s/a%2Fb']);
  });
  it('a gate card or a row on another computer links #/s/<id>?m=<machine>; one stamped with this host stays #/s/<id>', async () => {
    const theirs = { ...GATE, id: 'lab-gate-1', task: '別台的', machine: 'lab' };
    stub({ '/station/mobile.json': json(model({ gates: [{ ...GATE, machine: 'sh-pro6000' }, theirs], tasks: [row('lab-run-1', '別台在跑', 'running', { machine: 'lab' }), row('mine', '本機在跑', 'running', { machine: 'sh-pro6000' })] })) });
    mount();
    await inSessions().findByText('別台在跑');
    expect([...document.querySelectorAll('[data-block="m-gates"] a.mg-card')].map((a) => a.getAttribute('href'))).toEqual(['#/s/' + GATE.id, '#/s/lab-gate-1?m=lab']);
    expect([...document.querySelectorAll('[data-block="m-sessions"] a.msx-row')].map((a) => a.getAttribute('href'))).toEqual(['#/s/lab-run-1?m=lab', '#/s/mine']);
  });
  it('#/s/<id>?m=<machine> hands the machine to MobileSession; #/s/<id> hands none', async () => {
    stub({ '/station/mobile.json': json(model()) });
    rich();
    await inGates().findByText(Q);
    await hash('#/s/lab-gate-1?m=lab');
    const s = () => document.querySelector('[data-block="m-session"]')!;
    expect([s().getAttribute('data-id'), s().getAttribute('data-machine')]).toEqual(['lab-gate-1', 'lab']);
    await hash('#/s/' + GATE.id);
    expect([s().getAttribute('data-id'), s().getAttribute('data-machine')]).toEqual([GATE.id, null]);
  });
  it('#/remote opens 遠端與配對 (the session page links there when the phone is not paired); 關閉 goes back to #/', async () => {
    stub({ '/station/mobile.json': json(model()) });
    window.location.hash = '#/remote';
    mount();
    expect(await screen.findByRole('heading', { name: '遠端與配對' })).toBeTruthy();
    fireEvent.click(within(document.querySelector('[data-block="m-remote-sheet"]') as HTMLElement).getByRole('button', { name: '關閉' }));
    expect(document.querySelector('[data-block="m-remote-sheet"]')).toBeNull();
    expect(window.location.hash).toBe('#/');
  });
  it('the card counts down on the station\'s clock: a browser clock 322 days behind still reads 22 分, not 7747 時', async () => {
    // lib/stable.js freezes the render browser's Date at 2026-01-01T12:00Z while the fixture station runs on the real clock.
    const ahead = T0 + 322 * 24 * H + 18 * H;
    stub({ '/station/mobile.json': json(model({ at: ahead, gates: [{ ...GATE, since: ahead - 4 * M, until: ahead + 22 * M }] })) });
    mount();
    const card = await inGates().findByRole('link', { name: /^打開「TODO 全表盤點」的對話/ });
    expect(card.querySelector('.mg-left')!.textContent).toBe('22 分');
    expect(card.getAttribute('aria-label')).toContain('還 22 分 可以從手機答');
  });
  it('a session row\'s 前有動靜 is on the station\'s clock too: a browser 322 days behind still reads 3 分, not a negative', async () => {
    const ahead = T0 + 322 * 24 * H + 18 * H;
    stub({ '/station/mobile.json': json(model({ at: ahead, gates: [], tasks: [row('s0', '第 0 個', 'running', { updated: ahead - 3 * M })] })) });
    mount();
    const link = await inSessions().findByRole('link', { name: /^第 0 個：/ });
    expect(link.getAttribute('aria-label')).toContain('，3 分前有動靜');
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
  it('when the first read fails, 開著的 session says why instead of standing empty, and its retry reads again', async () => {
    const hits = stub({ '/station/mobile.json': text('boom', 500) });
    const { unmount } = mount();
    const alert = await inSessions().findByRole('alert');
    expect(alert.textContent).toContain('讀不到 session 清單');
    fireEvent.click(within(alert).getByRole('button', { name: '重新讀取清單' }));
    await act(async () => {});
    expect(hits.filter((h) => h.url === '/station/mobile.json')).toHaveLength(2);
    unmount();
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    mount();
    expect((await inSessions().findByRole('alert')).textContent).toContain('這支手機還沒配對');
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
  it('a 500 says when the computer last answered; a 401 says to pair', async () => {
    stub({ '/station/mobile.json': text('boom', 500) });
    const { unmount } = mount();
    expect((await inGates().findByRole('alert')).textContent).toContain('連不到電腦：station 上次回應在 —。');
    expect(document.querySelector('[data-block="m-topbar"]')!.textContent).toContain('連不到電腦');
    unmount();
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    mount();
    expect((await inGates().findByRole('alert')).textContent).toContain('這支手機還沒配對');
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
    for (const sel of ['.m-btn', '.m-own', ':is(.m-phone, .m-sheet) .sd-link']) expect(block(sel), sel).toMatch(/min-block-size:\s*44px/);
    expect(block('.m-icon-btn')).toMatch(/inline-size:\s*44px;\s*block-size:\s*44px/);
    for (const sel of ['.m-tab', '.m-row', '.msx-row']) expect(block(sel), sel).toMatch(/min-block-size:\s*56px/);
  });
  it('keyboard focus draws a ring in the phone and in the portalled sheet', () => {
    expect(block(':is(.m-phone, .m-sheet) :focus-visible')).toMatch(/outline:\s*2px solid var\(--ring\)/);
  });
  it('no shared sd- rule leaks out of the phone page', () => {
    const selectors = rules.flatMap((r) => r.sel);
    expect(selectors.length).toBeGreaterThan(40);
    expect(selectors.filter((s) => /^\.sd-/.test(s))).toEqual([]);
  });
  it('the active tab has a bar, inert rows do not press', () => {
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

const pairBlock = () => document.querySelector('[data-block="m-pair"]') as HTMLElement;
const codeBox = () => within(pairBlock()).getByRole('textbox', { name: '8 位配對碼' }) as HTMLInputElement;
const waitBox = () => screen.findByRole('textbox', { name: '8 位配對碼' });

describe('Mobile helpers — pairing code, device names, refusals', () => {
  it('helpers: pairing code, say refusals', () => {
    expect([codeIn('https://x/m#/pair/ab12cd34'), codeIn(' zz99yy88 '), codeIn('short')]).toEqual(['AB12CD34', 'ZZ99YY88', null]);
    expect(sayRefusal(400, 'a message is at most 4000 characters')).toBe('訊息超過 4000 個字，所以沒送出。刪短或拆成兩則再送。');
  });
  it('helpers: device names, refusals with no known reason', () => {
    expect(['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', 'Mozilla/5.0 (iPad; CPU OS 18_0)', 'Mozilla/5.0 (Linux; Android 15)', 'curl/8'].map(deviceName)).toEqual(['iPhone', 'iPad', 'Android', '手機']);
    expect(sayRefusal(0, 'network')).toBe('送不到 station serve：確認電腦醒著，再送一次。');
    expect(sayRefusal(500, 'boom')).toBe('測站沒收下（500）：boom');
  });
});

describe('Mobile — pairing', () => {
  const openRemote = async () => { mount(); fireEvent.click(await screen.findByRole('button', { name: '遠端與配對' })); };
  it('the 遠端與配對 sheet scans a QR and pairs with its code', async () => {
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
  it('opening /m#/pair/<code> on an unpaired phone pairs once on 現在 and leaves the pairing hash', async () => {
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
    const hits = stub({ '/station/mobile.json': json(model()), '/station/remote/pair': json({ device: { id: 'd1' } }, 201) });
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
  it('a refused pairing URL is spent: leaving 現在 and coming back still unpaired does not post it again', async () => {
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
  it('unpaired with 遠端與配對 open, the two pairing sections share no id and each points at its own heading and note', async () => {
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    mount();
    await screen.findByText('這支手機還沒配對，或配對失效了。');
    fireEvent.click(screen.getByRole('button', { name: '遠端與配對' }));
    await screen.findByRole('heading', { name: 'RC 對話' });
    const blocks = () => [...document.querySelectorAll('[data-block="m-pair"]')] as HTMLElement[];
    expect(blocks()).toHaveLength(2);
    // The open drawer hides the page behind it from the accessibility tree, so the inline copy is reached by selector.
    for (const b of blocks()) {
      fireEvent.change(b.querySelector('input')!, { target: { value: 'short' } });
      fireEvent.click(b.querySelector('[data-action="pair"]')!);
    }
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    for (const b of blocks()) {
      expect(document.getElementById(b.getAttribute('aria-labelledby')!)!.closest('[data-block="m-pair"]')).toBe(b);
      const box = b.querySelector('input')!;
      expect(document.getElementById(box.getAttribute('aria-describedby')!)!.closest('[data-block="m-pair"]')).toBe(b);
    }
  });
});

describe('Mobile — dark form controls', () => {
  it('sets color-scheme dark on the phone and sheet under .dark so native controls follow it', () => {
    expect(css).toMatch(/:root\.dark :is\(\.m-phone, \.m-sheet\)\s*\{[^}]*color-scheme: dark/);
  });
});

// 現在頁（mockup.html screen-phone）讀的 station-data：兩個在跑的任務都在 design，舊的那個走完 design 用了 8 分，
// 所以 design 的中位是 8 分；兩個在跑的還在 design，不算。帳號 1 是使用中的，帳號 2 的 5h 窗已重設。
const H = 3600e3;
const M = 60e3;
const STN = {
  nonce: 'n0',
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
  it('stage medians count finished stages only', () => {
    expect(stageMedians(STN.sessions as never)).toEqual({ survey: 10 * M, design: 8 * M });
  });
  it('quota left: the account in use first, a 5h window past its end reads full, 7d from the forecast', () => {
    expect(quotaLeft(STN, T0).map((a) => [a.name, a.inUse, a.left5, a.left7, a.out5, a.out7])).toEqual([
      ['帳號 1', true, 62, 35, T0 + 3 * H, T0 + 30 * H],
      ['帳號 2', false, 100, 71, null, null],
    ]);
    expect(quotaLeft(null, T0)).toEqual([]);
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

describe('Mobile 額度 — 頂列量表與面板（mockup m-quota、m-quota-sheet）', () => {
  const page = (data: StationData | null, load = LOAD) => render(<Mobile data={data} load={load} now={T0} reload={() => {}} />);
  const btn = () => document.querySelector('[data-block="m-topbar"] [data-block="m-quota"]') as HTMLElement;
  const sheet = () => document.querySelector('[data-block="m-quota-sheet"]') as HTMLElement;
  it('helpers: paint lines at 80 and 95, used from left, reset words', () => {
    expect([null, 0, 79, 80, 94, 95].map(paintOf)).toEqual(['none', 'ok', 'ok', 'warn', 'warn', 'over']);
    expect([usedOf(62), usedOf(null)]).toEqual([38, null]);
    const noon = new Date(2026, 10, 18, 12, 0).getTime();
    expect([resetWords(noon + 2 * H, noon, false), resetWords(new Date(2026, 10, 20, 9, 0).getTime(), noon, true), resetWords(null, noon, true)]).toEqual([dur(2 * H) + '後重置', '週五 09:00 重置', '重置時間未知']);
    expect(awayWords({ since: T0, minutes: 37, preanswered: ['survey'], stopped: { kind: 'verify', command: 'npm test' }, stuck: { why: 'lint', run: null, more: 2 } })).toBe('離開中 37 分 · 代答 1 站 · 停在 verify：npm test · 卡住：lint（另 2 個）');
  });
  const [ACC1, ACC2] = (STN as unknown as { quota: { accounts: { forecast: object }[] } }).quota.accounts;
  const withAcc1 = (more: object, sessions?: object[]) => ({ ...STN, ...(sessions && { sessions }), quota: { accounts: [{ ...ACC1, ...more }, ACC2] } }) as unknown as StationData;
  it('the top bar gauge reads the account in use and names it: 5h used as the number, painted by the higher of 5h and 7d', async () => {
    stub({ '/station/mobile.json': json(model()) });
    const first = page(STN);
    await inGates().findByText(Q);
    expect([btn().textContent, btn().getAttribute('data-paint'), btn().getAttribute('aria-label')]).toEqual(['38%', 'ok', '額度（帳號 1）：5 小時用了 38%，7 天用了 65%。點開看何時重置']);
    first.unmount();
    page(withAcc1({ forecast: { ...ACC1.forecast, pct: 85 } }));
    await inGates().findByText(Q);
    expect([btn().textContent, btn().getAttribute('data-paint')]).toEqual(['38%', 'warn']);
  });
  it('with no live session carrying an account the gauge is the first account, named; an unknown 7d says it has no reading', async () => {
    stub({ '/station/mobile.json': json(model()) });
    page(withAcc1({ forecast: null }, []));
    await inGates().findByText(Q);
    expect(btn().getAttribute('aria-label')).toBe('額度（帳號 1）：5 小時用了 38%，7 天還沒有讀數。點開看何時重置');
  });
  it('the 7d reset comes from the forecast and reads 週X HH:MM 重置; one already past reads unknown', async () => {
    const at = T0 + 50 * H;
    expect([quotaLeft(withAcc1({ forecast: { ...ACC1.forecast, resets: at } }), T0)[0].reset7, quotaLeft(withAcc1({ forecast: { ...ACC1.forecast, resets: T0 - H } }), T0)[0].reset7]).toEqual([at, null]);
    stub({ '/station/mobile.json': json(model()) });
    const first = page(withAcc1({ forecast: { ...ACC1.forecast, resets: at } }));
    await inGates().findByText(Q);
    fireEvent.click(btn());
    expect(sheet().textContent).toMatch(/7 天[\s\S]*剩 35% · 週[日一二三四五六] \d\d:\d\d 重置 · 照現在速度/);
    expect(sheet().textContent).toContain('剩 35% · ' + resetWords(at, T0, true));
    first.unmount();
    page(withAcc1({ forecast: { ...ACC1.forecast, resets: T0 - H } }));
    await inGates().findByText(Q);
    fireEvent.click(btn());
    expect(sheet().textContent).toContain('剩 35% · 重置時間未知');
  });
  it('tapping it opens the sheet: each account, 5 小時 and 7 天, what is left, when it resets, when it runs out', async () => {
    stub({ '/station/mobile.json': json(model()) });
    page(STN);
    await inGates().findByText(Q);
    fireEvent.click(btn());
    const text = sheet().textContent!;
    expect(text).toMatch(/帳號 1[\s\S]*使用中[\s\S]*5 小時[\s\S]*用了 38%/);
    expect(text).toContain('剩 62% · ' + dur(2 * H) + '後重置 · 照現在速度' + outWords(T0 + 3 * H, T0));
    expect(text).toMatch(/7 天[\s\S]*用了 65%[\s\S]*剩 35% · 重置時間未知 · 照現在速度/);
    expect(text).toMatch(/帳號 2[\s\S]*剩 100% · 重置時間未知 · 照現在速度重置前用不完/);
    expect(within(sheet()).getByRole('link', { name: '到桌機 回顧 › 花費 看各帳號' }).getAttribute('href')).toBe('/?full=1' + hrefOf('review', undefined, 'spend'));
    fireEvent.click(within(sheet()).getByRole('button', { name: '關閉' }));
    expect(sheet()).toBeNull();
  });
  it('a populated account (the render fixture has none): gauge 38%, both windows used, left, reset and run-out in the sheet', async () => {
    const at7 = T0 + 50 * H;
    stub({ '/station/mobile.json': json(model()) });
    page(withAcc1({ forecast: { ...ACC1.forecast, resets: at7 } }));
    await inGates().findByText(Q);
    expect([btn().textContent, btn().getAttribute('data-paint')]).toEqual(['38%', 'ok']);
    fireEvent.click(btn());
    const acc = within(sheet()).getByRole('region', { name: '帳號 1' });
    const rows = [...acc.querySelectorAll('.mqs-win')].map((w) => [w.querySelector('.mqs-name')!.textContent, w.querySelector('.mqs-v')!.textContent, w.querySelector('.mqs-sub')!.textContent]);
    expect(rows).toEqual([
      ['5 小時', '用了 38%', '剩 62% · ' + resetWords(T0 + 2 * H, T0, false) + ' · 照現在速度' + outWords(T0 + 3 * H, T0)],
      ['7 天', '用了 65%', '剩 35% · ' + resetWords(at7, T0, true) + ' · 照現在速度' + outWords(T0 + 30 * H, T0)],
    ]);
    expect([...acc.querySelectorAll('.m-meter-fill')].map((f) => (f as HTMLElement).style.inlineSize)).toEqual(['38%', '65%']);
  });
  it('over 95% the gauge turns over and carries an alert mark', async () => {
    const [a, b] = (STN as unknown as { quota: { accounts: object[] } }).quota.accounts;
    const hot = { ...STN, quota: { accounts: [{ ...a, windows: [{ end: T0 + 2 * H, steps: [{ v: 97 }] }] }, b] } } as unknown as StationData;
    stub({ '/station/mobile.json': json(model()) });
    page(hot);
    await inGates().findByText(Q);
    expect([btn().getAttribute('data-paint'), btn().querySelector('.mqb-alert')]).toEqual(['over', expect.anything()]);
  });
  it('loading, empty and error: a busy placeholder, a dash that opens 還沒有讀數, an alert that opens 重新讀取額度', async () => {
    stub({ '/station/mobile.json': json(model()) });
    const first = page(null, { ...LOAD, loading: true });
    expect([btn().getAttribute('data-state'), btn().getAttribute('aria-busy')]).toEqual(['loading', 'true']);
    first.unmount();
    const second = page({ sessions: [] } as unknown as StationData);
    await inGates().findByText(Q);
    expect([btn().getAttribute('data-state'), btn().textContent]).toEqual(['empty', '—%']);
    fireEvent.click(btn());
    expect(sheet().textContent).toContain('還沒有讀數。');
    second.unmount();
    const reload = vi.fn();
    render(<Mobile data={null} load={{ ...LOAD, error: { why: 'boom', next: 'x' } }} now={T0} reload={reload} />);
    await inGates().findByText(Q);
    expect([btn().getAttribute('data-state'), btn().getAttribute('aria-label')]).toEqual(['error', '額度讀不到，點開看原因']);
    fireEvent.click(btn());
    fireEvent.click(within(sheet()).getByRole('button', { name: '重新讀取額度' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });
  it("with no reading the gauge reads —% in the number's slot, not a lone dash beside the icon, and says 還沒有讀數", async () => {
    stub({ '/station/mobile.json': json(model()) });
    page({ sessions: [] } as unknown as StationData);
    await inGates().findByText(Q);
    expect([btn().querySelector('svg') !== null, btn().querySelector('.mqb-v')!.textContent, btn().getAttribute('aria-label')]).toEqual([true, '—%', '額度：還沒有讀數，點開看原因']);
  });
  it('a sheet taller than 305x568 scrolls its body to the last line: header fixed, body flexes down to 0 and scrolls', () => {
    expect(rule('.m-sheet')).toMatch(/max-block-size:\s*92dvh/);
    const body = rule('.m-sheet-body');
    expect(body).toMatch(/(?<![-\w])flex:\s*1/);
    expect(body).toMatch(/(?<![-\w])min-block-size:\s*0/);
    expect(body).toMatch(/overflow-y:\s*auto/);
  });
  it("the sheet body's last line clears the home indicator (viewport-fit=cover)", () => {
    expect(rule('.m-sheet-body')).toMatch(/padding-block-end:\s*max\(16px, env\(safe-area-inset-bottom\)\)/);
  });
  it('while a sheet is open the page behind is hidden from screen readers and takes no taps', async () => {
    stub({ '/station/mobile.json': json(model()) });
    page(STN);
    await inGates().findByText(Q);
    fireEvent.click(screen.getByRole('button', { name: '遠端與配對' }));
    const phone = document.querySelector('[data-block="m-phone"]') as HTMLElement;
    expect([phone.closest('[aria-hidden="true"]') !== null, document.body.style.pointerEvents]).toEqual([true, 'none']);
    fireEvent.click(within(document.querySelector('[data-block="m-remote-sheet"]') as HTMLElement).getByRole('button', { name: '關閉' }));
    expect(phone.closest('[aria-hidden="true"]')).toBeNull();
  });
  it('a session away from the desk carries one more line saying what happened while away', async () => {
    const away = { since: T0, minutes: 37, preanswered: ['survey'], stopped: { kind: 'verify', command: 'npm-run-a-very-long-command-name-with-no-spaces-at-all' } };
    stub({ '/station/mobile.json': json(model({ gates: [], tasks: [row('a1', '離開中的', 'running', { away })] })) });
    mount();
    const line = await screen.findByText(/^離開中 37 分/);
    expect([line.className, line.closest('a')!.getAttribute('aria-label')]).toEqual(['m-away-sum', expect.stringContaining('離開中 37 分 · 代答 1 站 · 停在 verify：npm-run-a-very-long')]);
  });
  it('at 305px the top bar fits: 現在 never wraps per character, and below 360px the live text is read but not drawn', async () => {
    // 24 padding + 4 gaps of 8 + h1 32 + 連不到電腦 76 + gauge up to 88 + two 44px buttons = 340 > 305; the dot alone is 8.
    expect(rule('[data-block="m-topbar"] > h1')).toMatch(/white-space:\s*nowrap/);
    expect(rule('[data-block="m-topbar"] > h1')).toMatch(/flex-shrink:\s*0/);
    expect(css).toMatch(/@media \(max-width: 359px\)\s*\{\s*\.m-live-t\s*\{[^}]*position:\s*absolute;[^}]*clip-path:\s*inset\(50%\)/);
    stub({ '/station/mobile.json': json(model()) });
    mount();
    await inGates().findByText(Q);
    expect(document.querySelector('[data-block="m-topbar"] .m-live[role="status"] > .m-live-t')!.textContent).toBe('電腦連著');
  });
  it('the gate pin sits under the bar\'s one rule: no top border or radius of its own, J2\'s 50dvh cap kept, the mockup\'s 16px padding', () => {
    const pin = rule('[data-block="m-gate-pin"]');
    expect(pin).not.toMatch(/border-block-start|border-radius|max-block-size/);
    expect(pin).toMatch(/(?<![-\w])padding:\s*16px/);
  });
  it('rows sit 16px apart, the away line wraps at 305px instead of overflowing, the gauge is a 44px target', () => {
    expect(rule('.m-rows')).toMatch(/(?<![-\w])gap:\s*16px/);
    expect(rule('.m-rows')).not.toMatch(/(?<![-\w])gap:\s*4px/);
    expect(rule('.m-away-sum')).toMatch(/overflow-wrap:\s*anywhere/);
    expect(rule('.m-away-sum')).toMatch(/min-inline-size:\s*0/);
    expect(rule('.mqb')).toMatch(/min-inline-size:\s*44px;[\s\S]*block-size:\s*44px/);
  });
  it('J2 ships no CSS: its session page and file screens are styled here by data-block (mockup screen-session, mockup-D6)', () => {
    const sels = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => m[1].split(/,(?![^()]*\))/).map((x) => x.trim()));
    const body = (needle: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].includes(needle)).map((m) => m[2]).join(';');
    // A property each block really gets, so a leftover rule that restates J2's own value cannot stand in for it.
    const frame = /max-inline-size:\s*412px/;
    const real: Record<string, RegExp> = {
      'm-session': frame, 'm-files': frame, 'm-file-view': frame, 'm-file-blocked': frame, 'm-session-head': /min-block-size:\s*60px/,
      'm-chat': /overscroll-behavior:\s*contain/, 'm-session-bar': /padding-block-end:\s*max\(8px, env\(safe-area-inset-bottom\)\)/, 'm-gate-pin': /overflow-y:\s*auto/,
    };
    for (const [b, want] of Object.entries(real)) expect(body('[data-block="' + b + '"]'), b).toMatch(want);
    expect(body('[data-action="stop"][data-armed]')).toMatch(/background:\s*var\(--destructive\)/);
    expect(body('[data-action="stop"][data-armed]')).toMatch(/min-block-size:\s*44px/);
    expect(body('[data-who="user"]')).toMatch(/background:\s*color-mix/);
    expect(body('[data-who="ai"]')).toMatch(/align-self:\s*flex-start/);
    expect(body('[data-block="m-session-head"] [data-d="cur"]')).toMatch(/inline-size:\s*16px/);
    expect(sels.filter((x) => /^\.sd-/.test(x))).toEqual([]);
  });
});
