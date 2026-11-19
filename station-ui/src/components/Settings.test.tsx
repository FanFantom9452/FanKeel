// station-ui/src/components/Settings.test.tsx — 設定頁（F9，mockup-settings.html）：要你做的事、KPI、四張卡；配對手機到
// 「已配對」、解除配對 8 秒可復原、機器設定改了就存、看全部的 view（profile、devices、peers）、這頁沒有 prose 編輯器。
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Settings } from './Settings';
import { parseRoute } from '@/lib/route';
import type { PageProps } from '@/lib/route';

// ProfileSetup（十一題）換成替身；同檔的 SuggestCard、useSuggest 用真的。real.on 時換回真的，好數它自己的 /station/suggest。
const real = vi.hoisted(() => ({ on: false }));
vi.mock('@/components/ProfileSetup', async (importOriginal) => {
  const { createElement: h } = await import('react');
  const orig = await importOriginal<typeof import('./ProfileSetup')>();
  return {
    ...orig,
    ProfileSetup: (p: Parameters<typeof orig.ProfileSetup>[0]) => real.on ? h(orig.ProfileSetup, p) :
      h('div', { 'data-block': 'profile-stub', id: 'st-profile' }, h('span', null, 'nonce=' + p.nonce + ' data=' + (p.data?.nonce ?? 'none')), h('button', { type: 'button', onClick: p.reload }, 'stub-reload')),
  };
});

const LOAD = { loading: false, hasData: true, error: null, readAt: 1 };
const DATA = { sessions: [], nonce: 'n1', profiles: { machine: { values: { 'phone.hold': 600, 'ui.lang': 'zh' } }, projects: {} } };
const DEV = (id: string, name: string) => ({ id, name, paired: new Date(2026, 10, 2).getTime(), seen: Date.now() });
const REMOTE = { on: true, active: true, url: 'https://desk.tail1234.ts.net/', dnsName: 'desk.tail1234.ts.net', warning: null, code: 'K7Q4MZ2P', until: Date.now() + 600000, pairUrl: null, devices: [DEV('a', 'iPhone')] };
const NOPEERS = { '/station/mobile.json': [{ body: { machines: [] } }] };
type Reply = { status?: number; body: unknown };
let calls: { url: string; body: URLSearchParams | null }[] = [];
function serve(table: Record<string, Reply[]>, hang: string[] = []) {
  calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), body: (init?.body as URLSearchParams) ?? null });
    if (hang.includes(String(url).split('?')[0])) return new Promise<Response>(() => {});
    const q = table[String(url).split('?')[0]] ?? [{ status: 404, body: 'no such route' }];
    const r = q.length > 1 ? q.shift()! : q[0];
    if (r.body instanceof Error) throw r.body;
    const text = typeof r.body === 'string' ? r.body : JSON.stringify(r.body);
    return { ok: (r.status ?? 200) < 300, status: r.status ?? 200, text: async () => text, json: async () => JSON.parse(text) } as Response;
  }));
}
const draw = (over: Partial<PageProps> = {}) => render(<Settings data={DATA} load={LOAD} now={Date.now()} route={parseRoute('#/settings')} go={vi.fn()} reload={vi.fn()} openGate={vi.fn()} {...over} />);
const at = (view: string, over: Partial<PageProps> = {}) => draw({ route: parseRoute('#/settings?view=' + view), ...over });
const atPeers = () => at('peers');
const stateOf = (c: HTMLElement, block: string) => c.querySelector('[data-block="' + block + '"] [data-state]')?.getAttribute('data-state');
const DIRS = ['F:\\a', 'F:\\b', 'F:\\c'];
const THREE = { ...DATA, profiles: { ...DATA.profiles, projects: Object.fromEntries(DIRS.map((d) => [d, { values: {} }])) } };
const sugUrl = (d: string) => '/station/suggest?project=' + encodeURIComponent(d);
const asked = () => calls.filter((c) => c.url.startsWith('/station/suggest')).map((c) => c.url);
const posts = (url: string) =>calls.filter((c) => c.url === url).map((c) => c.body!);
afterEach(() => { real.on = false; vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('Settings', () => {
  it('F9: a phone that pairs while the QR waits turns the card to 已配對, and data-action="new-qr" mints a fresh QR', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const both = [DEV('a', 'iPhone'), DEV('b', 'Pixel 9')];
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }, { body: { ...REMOTE, code: 'W3HN8RTA', devices: both } }, { body: { ...REMOTE, code: 'R2VQ7KHM', devices: both } }],
      '/station/remote/code': [{ status: 201, body: { code: 'R2VQ7KHM', until: 1 } }] });
    const { container } = draw();
    await screen.findByText('K7Q4MZ2P');
    expect(container.querySelector('[data-block="settings-pair"] img')?.getAttribute('src')).toBe('/station/remote/qr.svg?c=K7Q4MZ2P');
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(await screen.findByText('Pixel 9 已配對，可以在手機開 /m')).toBeTruthy();
    expect(container.querySelector('[data-block="settings-pair"]')!.textContent).toContain('已配對');
    fireEvent.click(container.querySelector('[data-action="new-qr"]')!);
    expect(await screen.findByText('R2VQ7KHM')).toBeTruthy();
    expect(calls.find((c) => c.url === '/station/remote/code')?.body?.get('nonce')).toBe('n1');
  });
  it('解除配對 waits 8 s with 復原: undo sends nothing, letting it run posts revoke with the id', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/station/remote/revoke': [{ body: 'revoked\n' }] });
    const { container } = draw();
    const btn = await screen.findByRole('button', { name: '解除配對「iPhone」（配對於 2026-11-02）' });
    // 時鐘不跟著真實時間走，7999 ms 才量得準。
    vi.useFakeTimers();
    fireEvent.click(btn);
    expect(screen.getByText(/8 秒內可以復原/)).toBeTruthy();
    fireEvent.click(container.querySelector('[data-action="undo-revoke"]')!);
    await act(() => vi.advanceTimersByTimeAsync(8000));
    expect(calls.some((c) => c.url === '/station/remote/revoke')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /解除配對「iPhone」/ }));
    await act(() => vi.advanceTimersByTimeAsync(7999));
    expect(posts('/station/remote/revoke')).toHaveLength(0);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(posts('/station/remote/revoke').map((b) => b.get('id'))).toEqual(['a']);
  });
  it('the remote switch writes station.remote on this machine at once, with no dialog', async () => {
    const off = { ...REMOTE, on: false, active: false, code: null, devices: [] };
    serve({ ...NOPEERS, '/station/remote': [{ body: off }, { body: REMOTE }, { body: off }], '/profile': [{ body: 'written\n' }] });
    const { container } = draw();
    await screen.findByText('只在這台電腦看得到（127.0.0.1）');
    fireEvent.click(container.querySelector('[data-action="remote-switch"]')!);
    await screen.findByText('K7Q4MZ2P');
    const post = calls.find((c) => c.url === '/profile')!.body!;
    expect([post.get('scope'), post.getAll('key'), post.getAll('value'), post.get('nonce')]).toEqual(['machine', ['station.remote'], ['true'], 'n1']);
    expect(container.querySelector('dialog, [role="dialog"]')).toBeNull();
    await waitFor(() => expect((container.querySelector('[data-action="remote-switch"]') as HTMLInputElement).disabled).toBe(false));
    fireEvent.click(container.querySelector('[data-action="remote-switch"]')!);
    await screen.findByText('手機遠端關著');
    expect(posts('/profile').map((b) => b.get('key') + '=' + b.get('value'))).toEqual(['station.remote=true', 'station.remote=false']);
  });
  it('phone.hold and ui.lang are saved the moment they change; seconds outside 1–1800 are not', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/profile': [{ body: 'written\n' }] });
    draw();
    fireEvent.click(screen.getByLabelText('English'));
    await screen.findByText('已存進這台機器：English');
    fireEvent.click(screen.getByLabelText('自訂秒數'));
    const secs = screen.getByLabelText('秒數');
    fireEvent.change(secs, { target: { value: '4000' } });
    fireEvent.blur(secs);
    expect(screen.getByText('要 1 到 1800 之間的整數秒；1800 秒就是 30 分鐘。')).toBeTruthy();
    fireEvent.change(secs, { target: { value: '900' } });
    fireEvent.blur(secs);
    await screen.findByText('已存進這台機器：900 秒');
    expect(calls.filter((c) => c.url === '/profile').map((c) => c.body!.get('key') + '=' + c.body!.get('value'))).toEqual(['ui.lang=en', 'phone.hold=900']);
  });
  it('another computer pairs by its code through /station/peers/pair; a refused code says what to do next', async () => {
    serve({ '/station/remote': [{ body: REMOTE }], '/station/mobile.json': [{ body: { machines: [{ me: true, name: 'desk', url: null }, { name: 'lab-pc', url: 'https://lab-pc.tail1234.ts.net/m', state: 'unpaired' }] } }],
      '/station/peers/pair': [{ status: 403, body: 'wrong pairing code\n' }, { status: 201, body: { name: 'lab-pc' } }] });
    const { container } = atPeers();
    fireEvent.change(await screen.findByLabelText('lab-pc 手機遠端卡上的代碼'), { target: { value: 'k7q4mz2b' } });
    fireEvent.click(container.querySelector('[data-action="peer-pair"]')!);
    await screen.findByText(/代碼不對或已過期/);
    fireEvent.click(container.querySelector('[data-action="peer-pair"]')!);
    await waitFor(() => expect(container.querySelector('[data-block="settings-peers"] [data-paired]')).not.toBeNull());
    expect(calls.filter((c) => c.url === '/station/peers/pair').map((c) => c.body!.get('dnsName') + ' ' + c.body!.get('code'))).toEqual(['lab-pc.tail1234.ts.net K7Q4MZ2B', 'lab-pc.tail1234.ts.net K7Q4MZ2B']);
  });
  it('another computer that cannot be reached says so with the why, not that the code is wrong', async () => {
    serve({ '/station/remote': [{ body: REMOTE }], '/station/mobile.json': [{ body: { machines: [{ name: 'lab-pc', url: 'https://lab-pc.tail1234.ts.net/m', state: 'unpaired' }] } }],
      '/station/peers/pair': [{ status: 502, body: 'lab-pc did not answer\n' }, { body: new TypeError('Failed to fetch') }] });
    const { container } = atPeers();
    fireEvent.change(await screen.findByLabelText('lab-pc 手機遠端卡上的代碼'), { target: { value: 'K7Q4MZ2B' } });
    fireEvent.click(container.querySelector('[data-action="peer-pair"]')!);
    const err = await screen.findByText(/連不到 lab-pc 的監控站，或那台不肯配對（lab-pc did not answer）/);
    expect(err.textContent).not.toContain('代碼不對');
    fireEvent.click(container.querySelector('[data-action="peer-pair"]')!);
    await screen.findByText(/連不到 lab-pc 的監控站，或那台不肯配對（network）/);
    expect(screen.queryByText(/代碼不對/)).toBeNull();
  });
  it('the page is the ask line, four KPI tiles and four cards in the mockup order, with no ProfileSetup on it', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }] });
    const { container } = draw();
    await screen.findByText('K7Q4MZ2P');
    const order = [...container.querySelectorAll('[data-block="settings-todo"], [data-block="settings-kpi"], [data-block="settings-pair"], [data-block="settings-suggest"], [data-block="settings-devices"], [data-block="settings-phone-more"]')].map((e) => e.getAttribute('data-block'));
    expect(order).toEqual(['settings-todo', 'settings-kpi', 'settings-pair', 'settings-suggest', 'settings-devices', 'settings-phone-more']);
    expect(container.querySelector('[data-block="profile-stub"]')).toBeNull();
    await waitFor(() => expect(container.querySelector('[data-block="settings-todo"]')!.textContent).toContain('沒有要你處理的。手機遠端開著、已配對 1 支；0 個專案的設定都跟建議一樣。'));
    const kpi = container.querySelector('[data-block="settings-kpi"]')!;
    expect([...kpi.querySelectorAll('[role="group"]')].map((g) => g.getAttribute('aria-label'))).toEqual(['手機遠端', '已配對的手機', '介面語言', '專案設定建議']);
    await waitFor(() => expect(kpi.textContent).toContain('已連上 Tailscale · tailnet 上 1 台電腦'));
    expect(screen.getByRole('link', { name: '看全部：已配對的手機' }).getAttribute('href')).toBe('#/settings?view=devices');
    expect(container.querySelector('[data-action="open-peers"]')!.getAttribute('href')).toBe('#/settings?view=peers');
  });
  it('suggestions waiting put a line in 要你做的事 and a count on the KPI tile', async () => {
    const data = { ...DATA, profiles: { ...DATA.profiles, projects: { 'F:\\p': { values: { worktree: 'false' } } } } };
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/station/suggest': [{ body: { front: false, recs: {}, commitFormat: null } }] });
    const { container } = draw({ data });
    await waitFor(() => expect(container.querySelector('[data-block="settings-todo"]')!.textContent).toContain('7 項專案設定建議等你套用，在 p'));
    expect(container.querySelector('[data-block="settings-kpi"]')!.textContent).toContain('7 項');
  });
  it('看全部 at view=profile is J2 ProfileSetup with data, nonce and reload, a link back, and no cards', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }] });
    const reload = vi.fn();
    const { container } = at('profile', { reload });
    expect(screen.getByText('nonce=n1 data=n1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'stub-reload' }));
    expect(reload).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: '回設定' }).getAttribute('href')).toBe('#/settings');
    expect(container.querySelector('[data-block="settings-pair"], [data-block="settings-kpi"]')).toBeNull();
  });
  it('view=profile asks /station/suggest only for the project ProfileSetup shows, not once per project', async () => {
    real.on = true;
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/station/suggest': [{ body: { front: true, recs: {}, commitFormat: null } }] });
    at('profile', { data: THREE });
    await waitFor(() => expect(asked().length).toBeGreaterThan(0));
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(asked()).toEqual([sugUrl(DIRS[0])]);
  });
  it('the settings page itself still asks /station/suggest for every project', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/station/suggest': [{ body: { front: false, recs: {}, commitFormat: null } }] });
    draw({ data: THREE });
    await waitFor(() => expect(asked().sort()).toEqual(DIRS.map(sugUrl).sort()));
  });
  it('the devices card lists five phones; 看全部 at view=devices lists every one', async () => {
    const seven = Array.from({ length: 7 }, (_, i) => DEV('d' + i, 'Phone ' + i));
    serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, devices: seven } }] });
    const { container, unmount } = draw();
    await screen.findByRole('button', { name: /解除配對「Phone 0」/ });
    expect(container.querySelectorAll('[data-block="settings-devices"] .st-dev')).toHaveLength(5);
    unmount();
    const all = at('devices');
    await screen.findByRole('button', { name: /解除配對「Phone 6」/ });
    expect(all.container.querySelectorAll('[data-block="settings-devices"] .st-dev')).toHaveLength(7);
  });
  it('no paired phone draws the empty list with 0 支', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, devices: [] } }] });
    const { container } = draw();
    await screen.findByText('還沒有配對的手機。');
    expect(stateOf(container, 'settings-devices')).toBe('empty');
    expect(container.querySelector('[data-block="settings-kpi"]')!.textContent).toContain('0 支');
  });
  it('a QR past its until goes back to 產生配對 QR and says when the old one ran out', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, until: Date.now() - 1000 } }] });
    const { container } = draw();
    await screen.findByText(/失效了/);
    expect(stateOf(container, 'settings-pair')).toBe('idle');
    expect(screen.queryByText('K7Q4MZ2P')).toBeNull();
    expect(container.querySelector('[data-action="pair-phone"]')).not.toBeNull();
  });
  it('F9: with no code the card waits on 產生配對 QR; data-action="pair-phone" mints one and the QR appears', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, code: null } }, { body: REMOTE }], '/station/remote/code': [{ status: 201, body: {} }] });
    const { container } = draw();
    await screen.findByText('還沒有產生 QR');
    expect(container.querySelector('[data-block="settings-pair"] img')).toBeNull();
    fireEvent.click(container.querySelector('[data-action="pair-phone"]')!);
    await screen.findByText('K7Q4MZ2P');
    expect(container.querySelector('[data-block="settings-pair"] img')?.getAttribute('src')).toBe('/station/remote/qr.svg?c=K7Q4MZ2P');
    expect(posts('/station/remote/code').map((b) => b.get('nonce'))).toEqual(['n1']);
    await waitFor(() => expect(document.activeElement?.getAttribute('data-action')).toBe('new-qr'));
  });
  it('a station that cannot be read says so with a retry, and the page holds no prose editor (that is the docs page)', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ status: 500, body: 'boom\n' }, { body: REMOTE }] });
    const { container } = draw();
    fireEvent.click(await screen.findByRole('button', { name: '再讀一次手機遠端' }));
    await screen.findByText('K7Q4MZ2P');
    expect(container.querySelector('textarea')).toBeNull();
    expect(container.textContent).not.toContain('prose.md');
    expect(calls.some((c) => c.url.startsWith('/station/prose'))).toBe(false);
  });

  // 以下補 mockup-F9 畫的其餘狀態，與每個動作走自己的事件。
  it('while /station/remote is still answering, the QR card and the phone list draw loading, and the switch waits', async () => {
    serve({ ...NOPEERS }, ['/station/remote']);
    const { container } = draw();
    expect(container.querySelector('[data-block="settings-pair"] [data-state]')!.getAttribute('data-state')).toBe('loading');
    expect(container.querySelector('[data-block="settings-devices"] [data-state="loading"]')).not.toBeNull();
    expect((container.querySelector('[data-action="remote-switch"]') as HTMLInputElement).disabled).toBe(true);
  });
  it('a failed read draws the phone list error with its own retry, which reads /station/remote again', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ status: 500, body: 'boom\n' }, { body: REMOTE }] });
    const { container } = draw();
    const btn = await screen.findByRole('button', { name: '重新讀取已配對的手機' });
    expect(container.querySelector('[data-block="settings-devices"] [data-state="error"]')!.textContent).toContain('讀不到已配對的手機');
    fireEvent.click(btn);
    expect(await screen.findByRole('button', { name: /解除配對「iPhone」/ })).toBeTruthy();
    expect(calls.filter((c) => c.url === '/station/remote')).toHaveLength(2);
  });
  it('remote off: the card says what to set up first, the Tailscale badge and the other-computer list are gone, the switch reads 關', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, on: false, active: false, code: null, devices: [] } }] });
    const { container } = draw();
    await screen.findByText('手機遠端關著');
    expect(container.querySelector('[data-block="settings-pair"] [data-state]')!.getAttribute('data-state')).toBe('empty');
    expect(screen.getByText('開之前要先完成')).toBeTruthy();
    expect(screen.queryByText('Tailscale 已連上')).toBeNull();
    expect(container.querySelector('.st-switch-word')!.textContent).toBe('關');
    expect(calls.some((c) => c.url === '/station/mobile.json')).toBe(false);
  });
  it('remote on but Tailscale not serving: the warning shows and 重新檢查 Tailscale reads the remote again', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, active: false, warning: 'tailscale serve 沒有指到 127.0.0.1:28888' } }, { body: REMOTE }] });
    const { container } = draw();
    await screen.findByText('Tailscale 沒有替監控站開門');
    expect(screen.getByText('tailscale serve 沒有指到 127.0.0.1:28888')).toBeTruthy();
    expect(container.querySelector('[data-block="settings-pair"] [data-state]')!.getAttribute('data-state')).toBe('error');
    fireEvent.click(screen.getByRole('button', { name: '重新檢查 Tailscale' }));
    await screen.findByText('K7Q4MZ2P');
    expect(screen.getByText('Tailscale 已連上')).toBeTruthy();
  });
  it('remote on but Tailscale not serving puts it in 要你做的事 and the 手機遠端 tile reads warn', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, active: false } }] });
    const { container } = draw();
    await screen.findByText('Tailscale 沒有替監控站開門');
    const ask = container.querySelector('[data-block="settings-todo"] [data-block="ask"]')!;
    expect(ask.hasAttribute('data-none')).toBe(false);
    expect(within(ask as HTMLElement).getByText('Tailscale 沒有替監控站開門，手機連不進來')).toBeTruthy();
    expect(screen.getByRole('group', { name: '手機遠端' }).getAttribute('data-tone')).toBe('warn');
  });
  it('a /station/remote that cannot be read is in 要你做的事, not 沒有要你處理的', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ status: 500, body: 'boom\n' }] });
    const { container } = draw();
    await screen.findByRole('button', { name: '再讀一次手機遠端' });
    const ask = container.querySelector('[data-block="settings-todo"] [data-block="ask"]')!;
    expect(ask.hasAttribute('data-none')).toBe(false);
    expect(ask.textContent).toContain('讀不到手機遠端的狀態：boom');
    expect(ask.textContent).not.toContain('沒有要你處理的');
  });
  it('the 手機接上之後 card counts the computers on the tailnet and the paired ones', async () => {
    serve({ '/station/remote': [{ body: REMOTE }], '/station/mobile.json': [{ body: { machines: [{ me: true, name: 'desk', url: null },
      { name: 'lab-pc', url: 'https://lab-pc.tail1234.ts.net/m', state: 'paired' }, { name: 'nas', url: 'https://nas.tail1234.ts.net/m', state: 'unpaired' }] } }] });
    const { container } = draw();
    await waitFor(() => expect(container.querySelector('[data-block="settings-phone-more"]')!.textContent).toContain('tailnet 上 2 台 · 1 台已配對'));
  });
  it('a failed /station/mobile.json read says why on the 手機接上之後 card, not to turn the remote on', async () => {
    serve({ '/station/remote': [{ body: REMOTE }], '/station/mobile.json': [{ status: 502, body: 'tailscale status timed out\n' }] });
    const { container } = draw();
    const card = container.querySelector('[data-block="settings-phone-more"]')!;
    await waitFor(() => expect(card.textContent).toContain('讀不到 tailnet 上的監控站：tailscale status timed out'));
    expect(card.textContent).not.toContain('手機遠端打開、Tailscale 連上之後才找得到');
  });
  it('the freshly paired phone is marked 剛配好 in the list', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }, { body: { ...REMOTE, devices: [DEV('a', 'iPhone'), DEV('b', 'Pixel 9')] } }] });
    const { container } = draw();
    await screen.findByText('K7Q4MZ2P');
    await act(() => vi.advanceTimersByTimeAsync(3000));
    await screen.findByText('剛配好');
    expect(screen.getByText('剛配好').closest('.st-dev')!.textContent).toContain('Pixel 9');
    expect(container.querySelectorAll('.st-dev-new')).toHaveLength(1);
  });
  it('after 換一個 QR the focus lands on the new card’s pair button', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }, { body: { ...REMOTE, code: 'R2VQ7KHM' } }], '/station/remote/code': [{ status: 201, body: {} }] });
    const { container } = draw();
    await screen.findByText('K7Q4MZ2P');
    fireEvent.click(container.querySelector('[data-action="new-qr"]')!);
    await screen.findByText('R2VQ7KHM');
    await waitFor(() => expect(document.activeElement?.getAttribute('data-action')).toBe('new-qr'));
  });
  it('a refused 換一個 QR says why', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/station/remote/code': [{ status: 409, body: 'remote is off\n' }] });
    const { container } = draw();
    await screen.findByText('K7Q4MZ2P');
    fireEvent.click(container.querySelector('[data-action="new-qr"]')!);
    expect(await screen.findByText('沒換成新的 QR：remote is off')).toBeTruthy();
  });
  it('a refused switch says why and stays where the station is', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, on: false, active: false, code: null, devices: [] } }], '/profile': [{ status: 400, body: 'bad value\n' }] });
    const { container } = draw();
    await screen.findByText('手機遠端關著');
    fireEvent.click(container.querySelector('[data-action="remote-switch"]')!);
    expect(await screen.findByText('手機遠端沒改成：bad value')).toBeTruthy();
    expect((container.querySelector('[data-action="remote-switch"]') as HTMLInputElement).checked).toBe(false);
  });
  it('copy-url writes the url to the clipboard, and says so when the clipboard refuses', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }] });
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    const { container } = draw();
    await screen.findByText('K7Q4MZ2P');
    fireEvent.click(container.querySelector('[data-action="copy-url"]')!);
    await screen.findByText('已複製');
    expect(writeText).toHaveBeenCalledWith('https://desk.tail1234.ts.net/');
    fireEvent.click(container.querySelector('[data-action="copy-url"]')!);
    await screen.findByText('沒複製到，請手動選取網址');
  });
  it('revoke moves focus to 復原, and 復原 moves it back to the revoke button', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }] });
    draw();
    fireEvent.click(await screen.findByRole('button', { name: /解除配對「iPhone」/ }));
    await waitFor(() => expect(document.activeElement?.getAttribute('data-action')).toBe('undo-revoke'));
    fireEvent.click(document.activeElement!);
    await waitFor(() => expect(document.activeElement?.getAttribute('data-action')).toBe('revoke'));
  });
  it('a revoke still waiting when the page closes is sent, not dropped', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/station/remote/revoke': [{ body: 'revoked\n' }] });
    const { unmount } = draw();
    fireEvent.click(await screen.findByRole('button', { name: /解除配對「iPhone」/ }));
    unmount();
    expect(posts('/station/remote/revoke').map((b) => b.get('id') + ' ' + b.get('nonce'))).toEqual(['a n1']);
  });
  it('a refused revoke says why and the phone row comes back', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/station/remote/revoke': [{ status: 404, body: 'no such device\n' }] });
    draw();
    fireEvent.click(await screen.findByRole('button', { name: /解除配對「iPhone」/ }));
    await act(() => vi.advanceTimersByTimeAsync(8000));
    expect(await screen.findByText('沒解除配對：no such device')).toBeTruthy();
    expect(screen.getByRole('button', { name: /解除配對「iPhone」/ })).toBeTruthy();
  });
  it('when the 8 s run out with focus on 復原, a refused revoke puts it back on that row’s revoke button', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, devices: [DEV('a', 'iPhone'), DEV('b', 'Pixel 9')] } }], '/station/remote/revoke': [{ status: 404, body: 'no such device\n' }] });
    draw();
    fireEvent.click(await screen.findByRole('button', { name: /解除配對「iPhone」/ }));
    await waitFor(() => expect(document.activeElement?.getAttribute('data-action')).toBe('undo-revoke'));
    await act(() => vi.advanceTimersByTimeAsync(8000));
    await screen.findByText('沒解除配對：no such device');
    await waitFor(() => expect([document.activeElement?.getAttribute('data-action'), document.activeElement?.getAttribute('data-id')]).toEqual(['revoke', 'a']));
  });
  it('when the 8 s run out with focus on 復原, a done revoke leaves focus on the phone list heading, not the page body', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }, { body: { ...REMOTE, devices: [] } }], '/station/remote/revoke': [{ body: 'revoked\n' }] });
    const { container } = draw();
    fireEvent.click(await screen.findByRole('button', { name: /解除配對「iPhone」/ }));
    await waitFor(() => expect(document.activeElement?.getAttribute('data-action')).toBe('undo-revoke'));
    await act(() => vi.advanceTimersByTimeAsync(8000));
    await screen.findByText('還沒有配對的手機。');
    expect(document.activeElement).toBe(container.querySelector('[data-block="settings-devices"] [data-focus]'));
  });
  it('the off card says 概覽, as the mockup does', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, on: false, active: false, code: null, devices: [] } }] });
    const { container } = draw();
    await screen.findByText('手機遠端關著');
    expect(container.querySelector('[data-block="settings-pair"]')!.textContent).toContain('在外面看概覽、回 gate');
  });
  it('the hold chips save 600 and unset, and 自訂秒數 puts the cursor in the seconds box', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/profile': [{ body: 'written\n' }] });
    draw();
    expect((screen.getByLabelText('10 分鐘') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByLabelText(/30 分鐘/));
    await screen.findByText('已存進這台機器：30 分鐘');
    fireEvent.click(screen.getByLabelText('10 分鐘'));
    await screen.findByText('已存進這台機器：10 分鐘');
    fireEvent.click(screen.getByLabelText('自訂秒數'));
    expect(document.activeElement).toBe(screen.getByLabelText('秒數'));
    expect(posts('/profile').map((b) => b.get('key') + '=' + b.get('value'))).toEqual(['phone.hold=', 'phone.hold=600']);
  });
  it('a hold already set to its own seconds opens on 自訂秒數 with the value in the box', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }] });
    draw({ data: { ...DATA, profiles: { machine: { values: { 'phone.hold': 900 } }, projects: {} } } });
    expect((screen.getByLabelText('自訂秒數') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('秒數') as HTMLInputElement).value).toBe('900');
  });
  it('a refused save says why and the choice goes back to what the machine holds', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/profile': [{ status: 400, body: 'bad lang\n' }] });
    draw();
    fireEvent.click(screen.getByLabelText('English'));
    await screen.findByText('沒存進去：bad lang');
    expect((screen.getByLabelText('中文') as HTMLInputElement).checked).toBe(true);
  });
  it('a saved value gives way once the station data catches up, so a later change elsewhere shows', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/profile': [{ body: 'written\n' }] });
    const { rerender } = draw();
    fireEvent.click(screen.getByLabelText('English'));
    await screen.findByText('已存進這台機器：English');
    const at = (lang: string) => ({ ...DATA, profiles: { machine: { values: { 'phone.hold': 600, 'ui.lang': lang } }, projects: {} } });
    const again = (data: typeof DATA) => <Settings data={data} load={LOAD} now={Date.now()} route={parseRoute('#/settings')} go={vi.fn()} reload={vi.fn()} openGate={vi.fn()} />;
    rerender(again(at('en')));
    rerender(again(at('zh')));
    expect((screen.getByLabelText('中文') as HTMLInputElement).checked).toBe(true);
  });
  it('不設 unsets ui.lang on this machine', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/profile': [{ body: 'written\n' }] });
    draw();
    fireEvent.click(screen.getByLabelText('跟瀏覽器'));
    await screen.findByText('已存進這台機器：跟瀏覽器');
    expect(posts('/profile').map((b) => [b.get('scope'), b.get('key'), b.get('value')])).toEqual([['machine', 'ui.lang', '']]);
  });
  it('other computers: loading, then a failed read with retry, then the empty list', async () => {
    serve({ '/station/remote': [{ body: REMOTE }], '/station/mobile.json': [{ status: 502, body: 'tailscale status timed out\n' }, { body: { machines: [{ me: true, name: 'desk', url: null }] } }] });
    const { container } = atPeers();
    await screen.findByText('讀不到 tailnet 上的監控站：tailscale status timed out');
    fireEvent.click(screen.getByRole('button', { name: '再讀一次 tailnet 的監控站' }));
    await screen.findByText(/tailnet 上沒有別台開著監控站的電腦/);
    expect(container.querySelector('[data-block="settings-peers"] [data-state="empty"]')).not.toBeNull();
  });
  it('other computers still loading draw a busy row', async () => {
    serve({ '/station/remote': [{ body: REMOTE }] }, ['/station/mobile.json']);
    const { container } = atPeers();
    expect(container.querySelector('[data-block="settings-peers"] [data-state="loading"]')).not.toBeNull();
  });
  it('an already paired computer shows 已配對 with no code box; an empty code is not sent', async () => {
    serve({ '/station/remote': [{ body: REMOTE }], '/station/mobile.json': [{ body: { machines: [{ name: 'home-nas', url: 'https://home-nas.tail1234.ts.net/m', state: 'paired' }, { name: 'lab-pc', url: 'https://lab-pc.tail1234.ts.net/m', state: 'unpaired' }] } }] });
    const { container } = atPeers();
    await screen.findByLabelText('lab-pc 手機遠端卡上的代碼');
    expect(screen.queryByLabelText('home-nas 手機遠端卡上的代碼')).toBeNull();
    expect(container.querySelectorAll('[data-block="settings-peers"] [data-paired]')).toHaveLength(1);
    fireEvent.click(container.querySelector('[data-action="peer-pair"]')!);
    expect(await screen.findByText('先輸入 lab-pc 手機遠端卡上的代碼。')).toBeTruthy();
    expect(calls.some((c) => c.url === '/station/peers/pair')).toBe(false);
  });
  it('narrow: SegTabs settings-tabs carries four tabs, one card on at a time, 配對 first', async () => {
    serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }] });
    const { container } = draw();
    await screen.findByText('K7Q4MZ2P');
    const bar = container.querySelector('[data-block="settings-tabs"]') as HTMLElement;
    expect(bar).not.toBeNull();
    for (const label of ['配對', '手機', '建議', '其他']) expect(bar.textContent).toContain(label);
    const on = () => [...container.querySelectorAll('.st-panel[data-on]')].map((p) => p.id);
    expect(on()).toEqual(['st-panel-pair']);
    fireEvent.click(within(bar).getByText('建議'));
    expect(on()).toEqual(['st-panel-suggest']);
    expect(container.querySelector('#st-panel-suggest [data-block="settings-suggest"]')).not.toBeNull();
    fireEvent.click(within(bar).getByText('其他'));
    expect(on()).toEqual(['st-panel-more']);
    expect(container.querySelectorAll('.st-panel')).toHaveLength(4);
  });
});
