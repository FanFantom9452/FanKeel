import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Mobile, deviceName, dotsOf, machineOf, pageOf, sessionHref, sessionOf, tabOf, whereOf } from './Mobile';
import * as mobile from './Mobile';
import { codeIn } from '@/lib/scan';
import { sayRefusal, stopWhy } from '@/lib/phoneWhy';
import { hrefOf } from '@/lib/route';

vi.mock('@/components/MobileMedia', () => ({
  ScanQr: (p: { onCode(text: string): void; onCancel(): void }) => <div data-block="m-pair-camera">
    <button type="button" onClick={() => p.onCode('https://pc.tail.ts.net/m#/pair/ab12cd34')}>掃到了</button>
    <button type="button" onClick={() => p.onCancel()}>取消</button>
  </div>,
}));

// J2's session page; here only which id it was handed, its back, and the link it gives an unpaired phone (MobileSession.tsx:421).
vi.mock('@/components/MobileSession', () => ({
  MobileSession: (p: { id: string; machine?: string; back(): void }) => <div data-block="m-session" data-id={p.id} data-machine={p.machine}><button type="button" onClick={p.back}>返回現在</button>
    <a href="#/remote">到「遠端與配對」配對這支手機</a></div>,
}));
// Group B's panel (MobileInbox draws it for a one-tap ask); one button per option of the first question.
vi.mock('@/components/MobileAsk', () => ({
  MobileAsk: (p: { questions: { question: string; options: { label: string }[] }[]; onSend(a: Record<string, string>): void }) => <div data-block="m-ask">
    {p.questions[0].options.map((o) => <button key={o.label} type="button" onClick={() => p.onSend({ [p.questions[0].question]: o.label })}>{o.label}</button>)}</div>,
}));
// Group E's list; it reads /station/todos.json itself, so here it only shows what the shell handed it.
vi.mock('@/components/MobileTodos', async (real) => ({
  ...(await real<typeof import('./MobileTodos')>()),
  MobileTodos: (p: { base?: string; root: string | null; machine?: string; empty: string }) => <div data-block="m-todo" data-root={String(p.root)} data-base={p.base ?? ''} data-machine={p.machine ?? ''}>{p.empty}</div>,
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

beforeEach(() => { window.location.hash = ''; document.documentElement.classList.remove('dark'); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('Mobile helpers', () => {
  it('exports none of the names only its own tests used (todo station-ui-19)', () => {
    for (const name of ['answersOf', 'stageMedians', 'stopSession', 'codeIn', 'sayRefusal', 'stopWhy']) expect(mobile, name).not.toHaveProperty(name);
  });
});

const ASK = { plain: [], questions: GATE.questions };
const shell = (more: object = {}) => model({ tasks: [row(GATE.id, 'TODO 全表盤點', 'gate', { gate: true, stage: 'design', machine: 'sh-pro6000', ask: ASK }),
  row('529b3329', '合成聲音資料', 'running', { machine: 'sh-pro6000' }), row('idle1', '停著的', 'idle', { machine: 'sh-pro6000', project: 'thesis', root: 'F:\\ymlab\\thesis' })], ...more });
const h1 = () => screen.getByRole('heading', { level: 1 }).textContent;
const tabs = () => [...document.querySelectorAll('[data-block="m-tabbar"] a')] as HTMLAnchorElement[];

describe('Mobile — shell (2026-11-22 prototype, design §1)', () => {
  it('routes: 等你 home, Sessions, TODO, 回顧 (#/done too), the session page, the ☰ pages', () => {
    expect(['', '#/', '#/ask', '#/pair/AB12CD34', '#/sessions', '#/todo', '#/review', '#/done', '#/s/abc', '#/s/abc/gate?m=lab', '#/set/pair', '#/remote', '#/about', '#/files'].map(tabOf))
      .toEqual(['inbox', 'inbox', 'inbox', 'inbox', 'sessions', 'todo', 'review', 'review', 'session', 'session', 'page', 'page', 'page', 'page']);
    expect([pageOf('#/set/pair'), pageOf('#/remote'), pageOf('#/about')]).toEqual(['pair', 'pair', 'about']);
    expect([sessionOf('#/s/a%2Fb/gate'), machineOf('#/s/a%2Fb?m=lab-pc'), sessionHref('a/b', 'lab-pc')]).toEqual(['a/b', 'lab-pc', '#/s/a%2Fb?m=lab-pc']);
    expect([dotsOf(['a', 'b', 'c'], 'b'), whereOf([], 'build')]).toEqual([['done', 'cur', 'next'], 'build']);
  });
  it('four tabs at the bottom, 等你 first and current; it holds the inbox, its count and the way to the rest', async () => {
    stub({ '/station/mobile.json': json(shell()) });
    mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    expect(tabs().map((a) => a.textContent)).toEqual(['等你1，1 個在等你', 'Sessions', 'TODO', '回顧']);
    expect(tabs()[0].getAttribute('aria-current')).toBe('page');
    expect(h1()).toBe('等你');
    expect(screen.getByRole('link', { name: /^其他 session/ }).textContent).toBe('其他 session：1 個在跑、1 個停著');
  });
  it('from 等你 a tab pushes one history entry, between other tabs it replaces, and 等你 goes back', async () => {
    stub({ '/station/mobile.json': json(shell()) });
    mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    const n = window.history.length;
    fireEvent.click(tabs()[1]);
    expect([h1(), window.location.hash, window.history.length]).toEqual(['Sessions', '#/sessions', n + 1]);
    fireEvent.click(tabs()[2]);
    expect([h1(), window.location.hash, window.history.length]).toEqual(['TODO', '#/todo', n + 1]);
    fireEvent.click(tabs()[0]);
    await waitFor(() => expect(h1()).toBe('等你'));
  });
  it('an answer held on 等你 survives a trip to Sessions and the session page: the row stays answered and 復原 still cancels it', async () => {
    const hits = stub({ '/station/mobile.json': json(shell()) });
    mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    fireEvent.click(screen.getByRole('button', { name: 'Go to Plan (Recommended)' }));
    fireEvent.click(tabs()[1]);
    fireEvent.click(screen.getByRole('link', { name: /^合成聲音資料：/ }));
    fireEvent.click(screen.getByRole('button', { name: '返回現在' }));
    await waitFor(() => expect(h1()).toBe('Sessions'));
    fireEvent.click(tabs()[0]);
    await waitFor(() => expect(h1()).toBe('等你'));
    expect([screen.getByText(/^已回答 · /).textContent, screen.queryByRole('button', { name: 'Go to Plan (Recommended)' })]).toEqual(['已回答 · Go to Plan', null]);
    fireEvent.click(screen.getByRole('button', { name: '復原' }));
    expect(screen.getByRole('button', { name: 'Go to Plan (Recommended)' })).toBeTruthy();
    expect(hits.some((h) => h.url.endsWith('/answer'))).toBe(false);
  });
  it("a held answer's 已回答 and 復原 stay in view on Sessions, the answered row's own session page and a ☰ page, and 復原 there takes it back", async () => {
    const hits = stub({ '/station/mobile.json': json(shell()) });
    mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    fireEvent.click(screen.getByRole('button', { name: 'Go to Plan (Recommended)' }));
    const inView = () => screen.getByText('已回答「TODO 全表盤點」：Go to Plan').closest('[hidden]') === null;
    fireEvent.click(tabs()[1]);
    expect(inView()).toBe(true);
    fireEvent.click(screen.getByRole('link', { name: /^TODO 全表盤點：/ }));
    expect([document.querySelector('[data-block="m-session"]')!.getAttribute('data-id'), inView()]).toEqual([GATE.id, true]);
    await hash('#/set/pair');
    expect(inView()).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '復原' }));
    expect(screen.queryByText(/^已回答「/)).toBeNull();
    expect(hits.some((h) => h.url.endsWith('/answer'))).toBe(false);
  });
  it('answered on the row, then its session link opened: the answer goes out from there with its 已送出 note in view, once', async () => {
    const hits = stub({ '/station/mobile.json': json(shell()), '/answer': text('answered 1 question', 201) });
    mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(screen.getByRole('button', { name: 'Go to Plan (Recommended)' }));
    fireEvent.click(screen.getByRole('link', { name: /^TODO 全表盤點/ }));
    expect(screen.getByRole('button', { name: '復原' })).toBeTruthy();
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(screen.getByText('已送出「TODO 全表盤點」：Go to Plan').closest('[hidden]')).toBeNull();
    expect(hits.filter((h) => h.url.endsWith('/answer')).map((h) => new URLSearchParams(h.init!.body as string).get('id'))).toEqual([GATE.id]);
  });
  it('Sessions groups 等你, 在跑, 停著 with project and machine tags and an online dot on each row; a row pushes the session page and its back returns here', async () => {
    stub({ '/station/mobile.json': json(shell({ tasks: [...shell().tasks, row('lab1', '別台的', 'running', { machine: 'lab' }), row('off1', '關機那台的', 'running', { machine: 'laptop', was: true, seen: 0 })] })) });
    window.location.hash = '#/sessions';
    mount();
    await screen.findByText('別台的');
    expect([...document.querySelectorAll('[data-block="m-sessions"] h2')].map((h) => h.textContent)).toEqual(['等你 1 個', '在跑 3 個', '停著 1 個']);
    const off = screen.getByRole('link', { name: /^關機那台的：/ });
    expect([off.textContent, off.querySelector('.m-live-dot')!.getAttribute('data-off')]).toEqual([expect.stringContaining('fankeel · laptop · 離線'), '']);
    const lab = screen.getByRole('link', { name: /^別台的：/ });
    expect([lab.getAttribute('href'), lab.textContent, lab.querySelector('.m-live-dot')!.getAttribute('data-off')]).toEqual(['#/s/lab1?m=lab', expect.stringContaining('fankeel · lab'), null]);
    fireEvent.click(lab);
    expect(document.querySelector('[data-block="m-session"]')!.getAttribute('data-machine')).toBe('lab');
    expect(document.querySelector('[data-block="m-tabbar"]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '返回現在' }));
    await waitFor(() => expect(h1()).toBe('Sessions'));
  });
  it('a session page opened straight from a link has nothing behind it: back lands on 等你 at #/', async () => {
    stub({ '/station/mobile.json': json(shell()) });
    window.location.hash = '#/s/' + GATE.id;
    mount();
    expect(document.querySelector('[data-block="m-session"]')!.getAttribute('data-id')).toBe(GATE.id);
    fireEvent.click(screen.getByRole('button', { name: '返回現在' }));
    expect([h1(), window.location.hash]).toEqual(['等你', '#/']);
  });
  it("an unpaired phone: a session page's 到「遠端與配對」 and the pair page's 返回 land back on that session page", async () => {
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    mount();
    await screen.findByText('這支手機還沒配對，或配對失效了。');
    await hash('#/s/lab1?m=lab');
    fireEvent.click(screen.getByRole('link', { name: '到「遠端與配對」配對這支手機' }));
    await waitFor(() => expect(h1()).toBe('配對'));
    fireEvent.click(screen.getByRole('button', { name: '返回' }));
    await waitFor(() => expect(document.querySelector('[data-block="m-session"]')?.getAttribute('data-machine')).toBe('lab'));
    expect(window.location.hash).toBe('#/s/lab1?m=lab');
  });
  it('a session page opened straight from a link, after a trip to 遠端與配對 and back, still has nothing behind it', async () => {
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    window.location.hash = '#/s/lab1?m=lab';
    mount();
    fireEvent.click(screen.getByRole('link', { name: '到「遠端與配對」配對這支手機' }));
    await waitFor(() => expect(h1()).toBe('配對'));
    fireEvent.click(screen.getByRole('button', { name: '返回' }));
    await waitFor(() => expect(document.querySelector('[data-block="m-session"]')).not.toBeNull());
    fireEvent.click(screen.getByRole('button', { name: '返回現在' }));
    expect([h1(), window.location.hash]).toEqual(['等你', '#/']);
  });
  it('/m reads /station/mobile.json only: with no station-data the session page draws at once', async () => {
    const hits = stub({ '/station/mobile.json': json(shell()) });
    mount(() => {}, null);
    await screen.findByRole('heading', { name: '1 個在等你' });
    await hash('#/s/' + GATE.id);
    expect([document.querySelector('[data-block="m-session"]') !== null, screen.queryByText('讀取中…')]).toEqual([true, null]);
    expect([...new Set(hits.map((h) => h.url))]).toEqual(['/station/mobile.json']);
  });
  it('回顧 lists what finished in 48 hours with project and machine tags and an online dot, #/done included; TODO lists every project\'s open TODOs, the full list a line below', async () => {
    const done = [{ id: 'ee045276', task: '桌機 ZIP 轉換', kind: 'end', stage: 'land', at: T0 - 3600e3, usd: 4.21, project: 'fankeel', machine: 'sh-pro6000' },
      { id: 'lp1', task: '筆電上完成的', kind: 'stage', stage: 'build', at: T0, usd: null, project: 'thesis', machine: 'laptop' }];
    const machines = [{ name: 'sh-pro6000', state: 'on', me: true, seen: T0, n: 3 }, { name: 'laptop', state: 'off', me: false, seen: T0, n: 1 }];
    stub({ '/station/mobile.json': json(shell({ done, machines })) });
    window.location.hash = '#/done';
    mount();
    await screen.findByText('桌機 ZIP 轉換');
    expect(h1()).toBe('回顧');
    expect([...document.querySelectorAll('[data-block="m-done"] .m-row')].map((r) => [r.querySelector('[data-block="m-tags"]')!.textContent, r.querySelector('.m-live-dot')!.getAttribute('data-off')]))
      .toEqual([['fankeel · sh-pro6000', null], ['thesis · laptop · 離線', '']]);
    await hash('#/todo');
    expect(document.querySelectorAll('[data-block="m-todo"]')).toHaveLength(1);
    const todos = document.querySelector('[data-block="m-todo"]')!;
    expect([todos.getAttribute('data-root'), todos.getAttribute('data-base'), todos.getAttribute('data-machine'), todos.textContent]).toEqual(['null', '', '', '沒有開著的 TODO。']);
    expect(screen.getByRole('link', { name: '到桌機看 TODO 全表' }).getAttribute('href')).toBe('/?full=1' + hrefOf('work'));
  });
  it('a failed read says when the computer last answered, in the top bar too, and retry reads again', async () => {
    const hits = stub({ '/station/mobile.json': text('boom', 500) });
    mount();
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('連不到電腦：station 上次回應在 —。');
    expect(document.querySelector('[data-block="m-topbar"]')!.textContent).toContain('連不到電腦');
    fireEvent.click(within(alert).getByRole('button', { name: '重新連到電腦' }));
    await act(async () => {});
    expect(hits.filter((h) => h.url === '/station/mobile.json')).toHaveLength(2);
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
  it('phone and sheet are 412px wide at most', () => {
    expect(block('.m-phone')).toMatch(/max-inline-size:\s*412px/);
    expect(block('.m-sheet')).toMatch(/max-inline-size:\s*412px/);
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
  const openRemote = async () => { window.location.hash = '#/set/pair'; mount(); };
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
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('等你');
    expect(hits.filter((h) => h.url === '/station/remote/pair')).toHaveLength(1);
    expect(window.location.hash).toBe('#/');
    expect(within(pairBlock()).queryByRole('textbox')).toBeNull();
  });
  it('an already-paired phone opening a pairing URL does not post the code', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/station/remote/pair': json({ device: { id: 'd1' } }, 201) });
    window.location.hash = '#/pair/ab12cd34';
    mount();
    await screen.findByRole('heading', { level: 1, name: '等你' });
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
    await screen.findByRole('heading', { level: 1, name: '等你' });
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
    expect([...document.querySelectorAll('main > [data-block]')].slice(0, 2).map((b) => b.getAttribute('data-block'))).toEqual(['m-pair']);
    await hash('#/done');
    await hash('#/');
    expect(within(pairBlock()).getByRole('button', { name: '掃桌機測站上的 QR' })).toBeTruthy();
  });
});

describe('Mobile — dark form controls', () => {
  it('sets color-scheme dark on the phone and sheet under .dark so native controls follow it', () => {
    expect(css).toMatch(/:root\.dark :is\(\.m-phone, \.m-sheet\)\s*\{[^}]*color-scheme: dark/);
  });
});

describe('Mobile 現在 — data from station-data', () => {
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
  it('station-ui-25: under 2.5x text the top bar title, the live status and a row state word wrap instead of widening m-phone past 305px', () => {
    const h1 = rule('[data-block="m-topbar"] > h1');
    expect(h1).not.toMatch(/white-space:\s*nowrap/);
    expect(h1).not.toMatch(/flex-shrink:\s*0/);
    expect(h1).toMatch(/min-inline-size:\s*0/);
    const live = rule('.m-live');
    expect(live).not.toMatch(/white-space:\s*nowrap/);
    expect(live).toMatch(/min-inline-size:\s*0/);
    expect(live).toMatch(/overflow-wrap:\s*anywhere/);
    const state = rule('.m-state');
    expect(state).not.toMatch(/white-space:\s*nowrap/);
    expect(state).toMatch(/overflow-wrap:\s*anywhere/);
    expect(state).toMatch(/max-inline-size:\s*50%/);
    const chip = rule('[data-block="m-scope"] [data-action="open-scope"] > span');
    expect(chip).toMatch(/white-space:\s*normal/);
    expect(chip).toMatch(/min-inline-size:\s*0/);
    expect(chip).toMatch(/overflow-wrap:\s*anywhere/);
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

const MACHINES = [{ name: 'sh-pro6000', state: 'on', me: true, seen: T0, n: 3 }, { name: 'laptop', state: 'off', me: false, seen: T0 - 3600e3, n: 1 }, { name: 'lab', state: 'unpaired', me: false, seen: null, n: 0 }];
const menu = () => document.querySelector('[data-block="m-drawer"]') as HTMLElement | null;
const scopeSheet = () => document.querySelector('[data-block="m-scope-sheet"]') as HTMLElement | null;
const home = async () => { stub({ '/station/mobile.json': json(shell({ machines: MACHINES })), '/profile': text('ok', 200) }); mount(); await screen.findByRole('heading', { name: '1 個在等你' }); };
const openMenu = () => fireEvent.click(screen.getByRole('button', { name: '選單：範圍、檔案、設定、關於' }));

describe('Mobile — ☰ and 範圍 (design §1)', () => {
  // A test that ends with a sheet open leaves its layer in history.state, and an unchanged hash keeps that entry for the next mount.
  beforeEach(() => { localStorage.removeItem('fankeel.m.pins'); window.history.replaceState(null, ''); });
  it('☰ holds only the secondary: 範圍, 檔案, 設定, 關於; back closes it and nothing else', async () => {
    await home();
    openMenu();
    expect([...menu()!.querySelectorAll('.m-row')].map((x) => x.querySelector('span')!.textContent)).toEqual(['範圍', '檔案', '配對', '機器', '從手機答', '語音 JUSSAY', '深淺色', '關於']);
    act(() => window.history.back());
    await waitFor(() => expect(menu()).toBeNull());
    expect(h1()).toBe('等你');
  });
  it.each([
    [true, '已裝', '這台電腦裝了 JUSSAY'],
    [false, '還沒裝', 'JUSSAY 還沒裝'],
    [null, '看不出裝了沒有', '還看不出這台電腦裝了 JUSSAY 沒有'],
  ])('語音 JUSSAY with jussay %s: the ☰ row says %s and its page says what that means', async (jussay, word, page) => {
    stub({ '/station/mobile.json': json(shell({ machines: MACHINES, jussay })), '/profile': text('ok', 200) });
    mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    openMenu();
    const link = within(menu()!).getByRole('link', { name: /^語音 JUSSAY/ });
    expect(link.textContent).toBe('語音 JUSSAY' + word);
    fireEvent.click(link);
    await waitFor(() => expect(menu()).toBeNull());
    expect([h1(), window.location.hash]).toEqual(['語音 JUSSAY', '#/set/voice']);
    expect(document.body.textContent).toContain(page);
    if (jussay !== true) expect(document.body.textContent).not.toContain('這台電腦裝了 JUSSAY：');
  });
  it("a page from ☰ takes the menu's place: 機器 lists each machine and its state; back returns to 等你", async () => {
    await home();
    openMenu();
    fireEvent.click(within(menu()!).getByRole('link', { name: /^機器/ }));
    await waitFor(() => expect(menu()).toBeNull());
    expect([h1(), window.location.hash]).toEqual(['機器', '#/set/machines']);
    expect([...document.querySelectorAll('[data-block="m-machines"] .m-row')].map((r) => r.textContent)).toEqual([
      expect.stringMatching(/^sh-pro6000（這台）開著3 個 session/), expect.stringMatching(/^laptop離線1 個 session · 最後看到 \d\d:\d\d/), expect.stringMatching(/^lab未配對在 lab 的 station/)]);
    fireEvent.click(screen.getByRole('button', { name: '返回' }));
    await waitFor(() => expect(h1()).toBe('等你'));
  });
  it('範圍 in ☰ swaps the menu for the 範圍 sheet in the same history entry: back closes the sheet onto 等你, the menu gone too', async () => {
    await home();
    openMenu();
    const n = window.history.length;
    fireEvent.click(within(menu()!).getByRole('button', { name: /^範圍/ }));
    await waitFor(() => expect([menu(), scopeSheet() !== null]).toEqual([null, true]));
    expect(window.history.length).toBe(n);
    act(() => window.history.back());
    await waitFor(() => expect(scopeSheet()).toBeNull());
    expect([menu(), h1()]).toEqual([null, '等你']);
  });
  it('the 範圍 chip opens a sheet of machines, recent projects and a search; a pick filters 等你 and names itself on the chip', async () => {
    await home();
    fireEvent.click(screen.getByRole('button', { name: /^範圍/ }));
    expect(scopeSheet()!.textContent).toMatch(/全部機器 · 全部專案[\s\S]*最近[\s\S]*fankeel[\s\S]*thesis[\s\S]*機器[\s\S]*sh-pro6000 · 全部專案[\s\S]*開著[\s\S]*laptop · 全部專案[\s\S]*離線[\s\S]*lab[\s\S]*未配對/);
    fireEvent.change(within(scopeSheet()!).getByRole('searchbox', { name: '搜尋專案或機器' }), { target: { value: 'thes' } });
    expect(within(scopeSheet()!).queryByRole('button', { name: /^fankeel/ })).toBeNull();
    fireEvent.click(within(scopeSheet()!).getByRole('button', { name: /^thesis/ }));
    await waitFor(() => expect(scopeSheet()).toBeNull());
    expect(screen.getByRole('button', { name: /^範圍/ }).textContent).toContain('sh-pro6000 · thesis');
    expect(screen.getByRole('heading', { name: '都處理完了' })).toBeTruthy();
  });
  it('a pinned project is kept under 釘選', async () => {
    await home();
    fireEvent.click(screen.getByRole('button', { name: /^範圍/ }));
    fireEvent.click(screen.getByRole('button', { name: '釘選 thesis' }));
    expect(JSON.parse(localStorage.getItem('fankeel.m.pins')!)).toEqual(['sh-pro6000 · thesis']);
    expect(within(screen.getByRole('region', { name: '釘選' })).getByRole('button', { name: /^thesis/ })).toBeTruthy();
  });
  it('TODO follows the 範圍: the chip is there too, and a picked project hands its root to MobileTodos', async () => {
    await home();
    fireEvent.click(screen.getByRole('button', { name: /^範圍/ }));
    fireEvent.click(within(scopeSheet()!).getByRole('button', { name: /^thesis/ }));
    await waitFor(() => expect(scopeSheet()).toBeNull());
    fireEvent.click(tabs()[2]);
    const todos = document.querySelector('[data-block="m-todo"]')!;
    expect([todos.getAttribute('data-root'), todos.getAttribute('data-base'), todos.getAttribute('data-machine'), todos.textContent]).toEqual(['F:\\ymlab\\thesis', '', 'sh-pro6000', '「sh-pro6000 · thesis」沒有開著的 TODO。']);
    expect(screen.getByRole('button', { name: /^範圍/ }).textContent).toContain('sh-pro6000 · thesis');
  });
  it('TODO of a picked project whose session sets project reads root/<project>, not the registry root', async () => {
    stub({ '/station/mobile.json': json(shell({ machines: MACHINES, tasks: [...shell().tasks, row('sub1', '子專案的', 'running', { machine: 'sh-pro6000', project: 'sub' })] })) });
    mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    fireEvent.click(screen.getByRole('button', { name: /^範圍/ }));
    fireEvent.click(within(scopeSheet()!).getByRole('button', { name: /^sub/ }));
    await waitFor(() => expect(scopeSheet()).toBeNull());
    fireEvent.click(tabs()[2]);
    expect(document.querySelector('[data-block="m-todo"]')!.getAttribute('data-root')).toBe('F:\\ymlab\\fankeel\\sub');
  });
  it('TODO keeps a picked project once its last session is gone from the list: never every project under its label', async () => {
    let data = shell({ machines: MACHINES });
    stub({ '/station/mobile.json': () => new Response(JSON.stringify(data), { status: 200 }) });
    mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    fireEvent.click(screen.getByRole('button', { name: /^範圍/ }));
    fireEvent.click(within(scopeSheet()!).getByRole('button', { name: /^thesis/ }));
    await waitFor(() => expect(scopeSheet()).toBeNull());
    data = shell({ machines: MACHINES, tasks: shell().tasks.filter((r) => r.project !== 'thesis') });
    await hash('#/s/x');
    await hash('#/sessions');
    await screen.findByText('沒有開著的 session。');
    await hash('#/todo');
    const todos = document.querySelector('[data-block="m-todo"]')!;
    expect([todos.getAttribute('data-root'), todos.getAttribute('data-machine'), todos.textContent]).toEqual(['F:\\ymlab\\thesis', 'sh-pro6000', '「sh-pro6000 · thesis」沒有開著的 TODO。']);
  });
  it('從手機答 writes a project whose session sets project into root/<project>, where hooks/gate.js reads gate.station', async () => {
    const hits = stub({ '/station/mobile.json': json(shell({ machines: MACHINES, tasks: [...shell().tasks, row('sub1', '子專案的', 'running', { machine: 'sh-pro6000', project: 'sub' })] })), '/profile': text('ok', 200) });
    window.location.hash = '#/set/answer';
    mount();
    fireEvent.click(within(await screen.findByRole('group', { name: 'sub 從手機答' })).getByRole('button', { name: '2 分' }));
    await screen.findByText('已開：gate 先等手機 120 秒');
    expect(new URLSearchParams(hits.find((h) => h.url === '/profile')!.init!.body as string).get('project')).toBe('F:\\ymlab\\fankeel\\sub');
  });
  it('從手機答 writes gate.station for a project on this computer through POST /profile', async () => {
    const hits = stub({ '/station/mobile.json': json(shell({ machines: MACHINES })), '/profile': text('ok', 200) });
    window.location.hash = '#/set/answer';
    mount();
    fireEvent.click(within(await screen.findByRole('group', { name: 'fankeel 從手機答' })).getByRole('button', { name: '2 分' }));
    await screen.findByText('已開：gate 先等手機 120 秒');
    expect([...new URLSearchParams(hits.find((h) => h.url === '/profile')!.init!.body as string)]).toEqual([['scope', 'project'], ['project', 'F:\\ymlab\\fankeel'], ['key', 'gate.station'], ['value', '120']]);
  });
  it('深淺色 in ☰ toggles the dark class and says which', async () => {
    await home();
    openMenu();
    const theme = within(menu()!).getByRole('button', { name: /^深淺色/ });
    fireEvent.click(theme);
    expect([document.documentElement.classList.contains('dark'), theme.textContent]).toEqual([true, '深淺色深色']);
  });
  it("深淺色 survives a reload: it writes fk-v2-theme with App.tsx's useTheme values", async () => {
    localStorage.removeItem('fk-v2-theme');
    await home();
    openMenu();
    const theme = within(menu()!).getByRole('button', { name: /^深淺色/ });
    fireEvent.click(theme);
    const first = localStorage.getItem('fk-v2-theme');
    fireEvent.click(theme);
    expect([first, localStorage.getItem('fk-v2-theme')]).toEqual(['dark', 'light']);
  });
  it('the ☰ panel scrolls its lists past a short screen: every row sits in .m-sheet-body, and the bottom sheet\'s width and 92dvh cap are undone for a left panel', async () => {
    await home();
    openMenu();
    const body = menu()!.querySelector('.m-sheet-body')!;
    expect([...menu()!.querySelectorAll('.m-row')].every((r) => body.contains(r))).toBe(true);
    expect(rule('[data-block="m-drawer"].m-sheet')).toMatch(/max-block-size:\s*none/);
  });
  it('the ☰ header keeps the title and 關上選單 on one line: both sit in .m-sheet-top, as .m-sheet-head stacks its children', async () => {
    await home();
    openMenu();
    const top = menu()!.querySelector('.m-sheet-head > .m-sheet-top')!;
    expect([within(top as HTMLElement).getByText('station') !== null, within(top as HTMLElement).getByRole('button', { name: '關上選單' }) !== null]).toEqual([true, true]);
  });
  it("the 範圍 sheet's title carries m-sheet-h, as MobileSession's sheets do, so vaul's centred title does not win", async () => {
    await home();
    fireEvent.click(screen.getByRole('button', { name: /^範圍/ }));
    expect(within(scopeSheet()!).getByRole('heading', { name: '範圍' }).classList.contains('m-sheet-h')).toBe(true);
  });
  it('an answer held on 等你 keeps its 復原 inside the open ☰ and the 範圍 sheet, and 復原 there takes it back', async () => {
    const hits = stub({ '/station/mobile.json': json(shell({ machines: MACHINES })) });
    mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    fireEvent.click(screen.getByRole('button', { name: 'Go to Plan (Recommended)' }));
    openMenu();
    expect(within(menu()!).getByText('已回答「TODO 全表盤點」：Go to Plan')).toBeTruthy();
    fireEvent.click(within(menu()!).getByRole('button', { name: /^範圍/ }));
    await waitFor(() => expect(scopeSheet()).not.toBeNull());
    fireEvent.click(within(scopeSheet()!).getByRole('button', { name: '復原' }));
    expect(screen.queryByText(/^已回答「/)).toBeNull();
    expect(hits.some((h) => h.url.endsWith('/answer'))).toBe(false);
  });
});

// notify-3: a stand-in AudioContext that starts suspended, as a browser's does before a tap, and counts each chime.
class FakeAC {
  static made: FakeAC[] = [];
  state: AudioContextState = 'suspended';
  currentTime = 0;
  destination = {};
  rings = 0;
  onstatechange: (() => void) | null = null;
  constructor() { FakeAC.made.push(this); }
  set(s: AudioContextState) { this.state = s; this.onstatechange?.(); }
  resume() { this.set('running'); return Promise.resolve(); }
  createOscillator() { this.rings += 1; return { frequency: { value: 0 }, connect: (n: unknown) => n, start() {}, stop() {} }; }
  createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (n: unknown) => n }; }
}
describe('Mobile — chime for a gate it has not seen (notify-3)', () => {
  const Q2 = 'Plan -> Build | thesis : 照這份 plan 開工？';
  const chimeHint = () => document.querySelector('[data-block="m-chime"]');
  let vibrate: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    FakeAC.made = [];
    vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    document.title = 'fankeel';
    // The 範圍 sheet test above leaves layer: 'scope' in history.state, and useNav would open this mount on that sheet.
    window.history.replaceState(null, '');
  });
  afterEach(() => { delete (navigator as { vibrate?: unknown }).vibrate; });
  it('the first poll rings for nothing already open; a new gate rings, vibrates and titles once; a tap after does not wipe the title', async () => {
    vi.stubGlobal('AudioContext', FakeAC);
    let cur = shell();
    stub({ '/station/mobile.json': () => new Response(JSON.stringify(cur)) });
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    expect([vibrate.mock.calls.length, document.title, chimeHint()]).toEqual([0, 'fankeel', expect.anything()]);
    fireEvent.pointerDown(window);
    await waitFor(() => expect(chimeHint()).toBeNull());
    expect(FakeAC.made).toHaveLength(1);
    cur = shell({ tasks: [...shell().tasks, row('g2', '論文 plan', 'gate', { gate: true, stage: 'plan', ask: { plain: [], questions: [{ question: Q2, options: [] }] } })] });
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect([FakeAC.made[0].rings, vibrate.mock.calls.length, document.title]).toEqual([1, 1, Q2]);
    await act(() => vi.advanceTimersByTimeAsync(5000));
    fireEvent.pointerDown(window);
    expect([FakeAC.made.length, FakeAC.made[0].rings, vibrate.mock.calls.length, document.title]).toEqual([1, 1, 1, Q2]);
    cur = shell();
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(document.title).toBe('fankeel');
  });
  it('the hint stays when no AudioContext can be made, and comes back when the context is suspended', async () => {
    vi.stubGlobal('AudioContext', class { constructor() { throw new Error('no audio'); } });
    stub({ '/station/mobile.json': json(shell()) });
    const { unmount } = mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    fireEvent.pointerDown(window);
    await act(async () => {});
    expect(chimeHint()).not.toBeNull();
    unmount();
    vi.stubGlobal('AudioContext', FakeAC);
    mount();
    await screen.findByRole('heading', { name: '1 個在等你' });
    fireEvent.keyDown(window);
    await waitFor(() => expect(chimeHint()).toBeNull());
    act(() => FakeAC.made[0].set('suspended'));
    expect(chimeHint()).not.toBeNull();
    fireEvent.pointerDown(window);
    await waitFor(() => expect(chimeHint()).toBeNull());
    expect(FakeAC.made).toHaveLength(1);
  });
});
