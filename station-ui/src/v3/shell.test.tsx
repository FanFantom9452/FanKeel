// covers: v3-home#shell-header
// covers: v3-home#top-tabs
// covers: v3-home#shell-bell
// covers: v3-list#screen
// covers: v3-home#gate-drawer
// covers: v3-home#cmdk-palette
// station-ui/src/v3/shell.test.tsx — v3 外框（design §3）：閘門抽屜、⌘K、外框、入口與第二個 build。
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from './api';
import { GateDrawer, waitedLabel } from './GateDrawer';
import { Palette } from './Palette';
import type { GateSummary, Row } from './types';

type Reply = { status?: number; body?: unknown; etag?: string };
// 依網址回覆的假 fetch；mock.calls 留著每次的 url 與 init。
function fakeFetch(route: (url: string) => Reply) {
  const f = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
    const r = route(String(input));
    const status = r.status ?? 200;
    const body = status === 304 || r.body === undefined ? null : JSON.stringify(r.body);
    return new Response(body, { status, headers: r.etag ? { ETag: r.etag } : {} });
  });
  vi.stubGlobal('fetch', f);
  return f;
}
const urls = (f: ReturnType<typeof fakeFetch>) => f.mock.calls.map((c) => String(c[0]));

const gateFixture = (id: string, task: string, askedAt: number): GateSummary => ({
  id,
  sid8: id.slice(0, 8),
  root: 'F:/ws',
  task,
  stage: 'design',
  next: 'plan',
  header: 'Design→Plan',
  question: '這份設計可以進 plan 嗎？',
  options: [
    { label: 'Go (Recommended)', description: '照設計走', recommended: true },
    { label: 'Stay', description: '再改一輪', recommended: false },
  ],
  plain: null,
  askedAt,
  basis: [],
  lastAnswer: null,
});
const rowFixture = (id: string, task: string): Row => ({
  id,
  sid8: id.slice(0, 8),
  root: 'F:/ws',
  project: 'fankeel',
  task,
  state: 'live',
  stage: 'build',
  route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
  usd: 1.5,
  waitedMs: null,
  endedAt: null,
  updatedAt: 1,
  flags: { stuck: false, clash: false, gate: false, ask: false },
  lastAnswer: null,
});

beforeEach(() => resetApi());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('GateDrawer', () => {
  it('says how long each gate has waited', () => {
    expect(waitedLabel(0, 30_000)).toBe('剛問');
    expect(waitedLabel(0, 5 * 60_000)).toBe('已等 5 分');
    expect(waitedLabel(0, 2 * 3_600_000)).toBe('已等 2 小時');
    expect(waitedLabel(0, 3 * 86_400_000)).toBe('已等 3 天');
  });

  it('lists the waiting gates, each a link to its gate page, and closing calls onClose', () => {
    const onClose = vi.fn();
    const now = Date.now();
    render(<GateDrawer open onClose={onClose} gates={[gateFixture('s1aaaaaaaa', '改 Station 首頁', now - 6 * 60_000), gateFixture('s2bbbbbbbb', '', now)]} />);
    const drawer = document.querySelector('[data-block="gate-drawer"]');
    expect(drawer).not.toBeNull();
    expect(screen.getByText('2 個在等你')).toBeTruthy();
    const links = [...document.querySelectorAll('[data-action="open-gate-page"]')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['#/gate/s1aaaaaaaa', '#/gate/s2bbbbbbbb']);
    expect(screen.getByText('已等 6 分')).toBeTruthy();
    expect(screen.getByText('未命名的任務')).toBeTruthy();
    fireEvent.keyDown(drawer as Element, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('closes with a 44 px button of its own, and every truncated span carries its full text as a title', () => {
    render(<GateDrawer open onClose={() => {}} gates={[gateFixture('s1aaaaaaaa', '改 Station 首頁', Date.now())]} />);
    const close = screen.getAllByRole('button', { name: /關閉|Close/ });
    expect(close).toHaveLength(1);
    expect(close[0].className).toContain('min-h-11');
    const bare = [...document.querySelectorAll('[data-block="gate-drawer"] .truncate')].filter((e) => !e.getAttribute('title'));
    expect(bare).toEqual([]);
  });

  it('says so when nothing waits', () => {
    render(<GateDrawer open onClose={() => {}} gates={[]} />);
    expect(screen.getByText('沒有關卡在等你。')).toBeTruthy();
  });
});

describe('Palette', () => {
  it('asks the server for tasks and files, and picking a task opens its page', async () => {
    const f = fakeFetch((url) =>
      url.startsWith('/station/v3/sessions')
        ? { body: { rows: [rowFixture('s1aaaaaaaa', 'pane 改版')], next: null, total: 1, counts: { all: 1, live: 1, stale: 0, down: 0 } } }
        : { body: { hits: [{ path: 'hooks/pane.ts', line: null, text: null }] } },
    );
    const onOpenChange = vi.fn();
    location.hash = '#/';
    render(<Palette open onOpenChange={onOpenChange} gates={[]} project="F:/ws/fankeel" />);
    fireEvent.change(screen.getByPlaceholderText('搜尋任務名、session id、專案或檔名'), { target: { value: 'pane' } });
    await waitFor(() => expect(screen.getByText('pane 改版')).toBeTruthy());
    expect(urls(f)).toContain('/station/v3/sessions?q=pane&limit=8');
    expect(urls(f)).toContain('/station/files/search?project=F%3A%2Fws%2Ffankeel&q=pane&kind=name');
    expect(screen.getByText('hooks/pane.ts')).toBeTruthy();
    fireEvent.click(screen.getByText('pane 改版'));
    expect(location.hash).toBe('#/task/s1aaaaaaaa');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('a failed search says so instead of 找不到符合的項目, and a new query drops the old rows at once', async () => {
    const ok = { rows: [rowFixture('s1aaaaaaaa', 'pane 改版')], next: null, total: 1, counts: { all: 1, live: 1, stale: 0, down: 0 } };
    let mode: 'ok' | 'hang' | 'fail' = 'ok';
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
      if (mode === 'hang') return new Promise<Response>(() => {});
      if (mode === 'fail') return Promise.reject(new Error('net'));
      return Promise.resolve(new Response(JSON.stringify(String(input).startsWith('/station/v3/sessions') ? ok : { hits: [{ path: 'hooks/pane.ts', line: null, text: null }] })));
    }));
    render(<Palette open onOpenChange={() => {}} gates={[]} project="F:/ws/fankeel" />);
    const box = screen.getByPlaceholderText('搜尋任務名、session id、專案或檔名');
    fireEvent.change(box, { target: { value: 'pane' } });
    await waitFor(() => expect(screen.getByText('pane 改版')).toBeTruthy());
    mode = 'hang';
    fireEvent.change(box, { target: { value: 'pan' } });
    expect(screen.queryByText('pane 改版')).toBeNull();
    expect(screen.queryByText('hooks/pane.ts')).toBeNull();
    mode = 'fail';
    fireEvent.change(box, { target: { value: 'zzz' } });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('搜尋失敗，稍後再試'));
    expect(screen.queryByText(/找不到符合的項目/)).toBeNull();
    mode = 'ok';
    fireEvent.change(box, { target: { value: '' } });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('every truncated palette span carries its full text as a title', () => {
    render(<Palette open onOpenChange={() => {}} gates={[gateFixture('s1aaaaaaaa', '', 0)]} project={null} />);
    const bare = [...document.querySelectorAll('[data-block="cmdk-palette"] .truncate')].filter((e) => !e.getAttribute('title'));
    expect(bare).toEqual([]);
  });

  it('task rows and file rows carry their full text, project · stage and path as titles', async () => {
    fakeFetch((url) =>
      url.startsWith('/station/v3/sessions')
        ? { body: { rows: [rowFixture('s1aaaaaaaa', 'pane 改版'), { ...rowFixture('s2bbbbbbbb', ''), stage: null }], next: null, total: 2, counts: { all: 2, live: 2, stale: 0, down: 0 } } }
        : { body: { hits: [{ path: 'hooks/pane-status.ts', line: null, text: null }] } },
    );
    render(<Palette open onOpenChange={() => {}} gates={[]} project="F:/ws/fankeel" />);
    fireEvent.change(screen.getByPlaceholderText('搜尋任務名、session id、專案或檔名'), { target: { value: 'pane' } });
    await waitFor(() => expect(screen.getByText('hooks/pane-status.ts')).toBeTruthy());
    expect(screen.getByText('pane 改版').getAttribute('title')).toBe('pane 改版');
    expect(screen.getByText('s2bbbbbb', { selector: '.truncate' }).getAttribute('title')).toBe('s2bbbbbb');
    expect(screen.getByText('fankeel · build').getAttribute('title')).toBe('fankeel · build');
    expect(screen.getByText('fankeel', { selector: '.truncate' }).getAttribute('title')).toBe('fankeel');
    expect(screen.getByText('hooks/pane-status.ts').getAttribute('title')).toBe('hooks/pane-status.ts');
  });

  it('找不到符合的項目 waits for the search to come back, so it does not flash while the fetch is pending', async () => {
    const answers: (() => void)[] = [];
    const f = vi.fn((input: RequestInfo | URL) => new Promise<Response>((res) => answers.push(() => res(new Response(JSON.stringify(String(input).startsWith('/station/v3/sessions') ? { rows: [], next: null, total: 0, counts: { all: 0, live: 0, stale: 0, down: 0 } } : { hits: [] }))))));
    vi.stubGlobal('fetch', f);
    render(<Palette open onOpenChange={() => {}} gates={[]} project="F:/ws/fankeel" />);
    fireEvent.change(screen.getByPlaceholderText('搜尋任務名、session id、專案或檔名'), { target: { value: 'zzz' } });
    expect(screen.queryByText(/找不到符合的項目/)).toBeNull();
    await waitFor(() => expect(f).toHaveBeenCalledTimes(2));
    expect(screen.queryByText(/找不到符合的項目/)).toBeNull();
    // 只回一半：另一個還在問，訊息還不能出。
    answers[0]();
    await act(async () => {});
    expect(screen.queryByText(/找不到符合的項目/)).toBeNull();
    answers[1]();
    await waitFor(() => expect(screen.queryByText(/找不到符合的項目/)).not.toBeNull());
  });

  it('with no project it says files need one, and the pages are always there', async () => {
    fakeFetch(() => ({ body: { rows: [], next: null, total: 0, counts: { all: 0, live: 0, stale: 0, down: 0 } } }));
    render(<Palette open onOpenChange={() => {}} gates={[]} project={null} />);
    expect(screen.getByText('回顧・花費')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('搜尋任務名、session id、專案或檔名'), { target: { value: 'x' } });
    await waitFor(() => expect(screen.getByText('先在頂列選一個專案才搜得到檔案')).toBeTruthy());
  });
});

import { execFileSync } from 'node:child_process';
import { V3App } from './main';
import { clearPages, registerPage } from './pages';
import { useGateDrawer } from './Shell';
import type { NowPayload } from './types';

const nowFixture = (waiting: GateSummary[], running: Row[]): NowPayload => ({
  at: 1,
  waiting,
  running,
  recent: [],
  counts: { all: running.length, live: running.length, stale: 0, down: 0 },
  quota: [],
  spend: { today: 0, week: 0, total30: 0, days: [] },
  landedToday: { n: 0, usdPer: null },
  stopped: { n: 0, oldestId: null, oldestMs: null },
});

describe('V3App and Shell', () => {
  const serve = () => fakeFetch(() => ({ body: nowFixture([gateFixture('g1aaaaaaaa', '改首頁', Date.now())], [rowFixture('r1aaaaaaaa', '在跑的')]), etag: 'W/"n"' }));

  it('draws the top bar, the registered page in the screen box, and the bell count from now.json', async () => {
    serve();
    clearPages();
    registerPage('list', () => <p>清單頁</p>);
    location.hash = '#/list';
    render(<V3App />);
    expect(document.querySelector('[data-v3-ready="1"]')).not.toBeNull();
    expect(document.querySelector('[data-block="shell-header"] [data-block="top-tabs"]')).not.toBeNull();
    expect(document.querySelector('[data-block="screen"]')?.textContent).toContain('清單頁');
    expect(document.querySelector('[data-action="nav-tasks"]')?.getAttribute('aria-current')).toBe('page');
    expect(document.querySelector('[data-action="nav-home"]')?.getAttribute('aria-current')).toBeNull();
    await waitFor(() => expect(document.querySelector('[data-block="shell-bell"] [data-count="waiting"]')?.textContent).toBe('1'));
    fireEvent.click(document.querySelector('[data-block="shell-bell"]') as Element);
    await waitFor(() => expect(document.querySelector('[data-block="gate-drawer"] [href="#/gate/g1aaaaaaaa"]')).not.toBeNull());
  });

  it('the bell does not count a waiting gate that has no question and no options', async () => {
    fakeFetch(() => ({ body: nowFixture([{ ...gateFixture('g2aaaaaaaa', '', Date.now()), question: '', options: [] }, gateFixture('g1aaaaaaaa', '改首頁', Date.now())], []), etag: 'W/"s"' }));
    clearPages();
    registerPage('list', () => <p>清單頁</p>);
    location.hash = '#/list';
    render(<V3App />);
    await waitFor(() => expect(document.querySelector('[data-count="waiting"]')?.textContent).toBe('1'));
  });

  it('a page opens the drawer through useGateDrawer, and Shell is drawn once around it', async () => {
    serve();
    clearPages();
    registerPage('home', function HomeProbe() {
      const drawer = useGateDrawer();
      return <button type="button" onClick={drawer.open}>去答</button>;
    });
    location.hash = '#/';
    render(<V3App />);
    expect(document.querySelectorAll('[data-block="shell-header"]')).toHaveLength(1);
    await waitFor(() => expect(document.querySelector('[data-count="waiting"]')?.textContent).toBe('1'));
    fireEvent.click(screen.getByText('去答'));
    await waitFor(() => expect(document.querySelector('[data-block="gate-drawer"] [href="#/gate/g1aaaaaaaa"]')).not.toBeNull());
  });

  it('useGateDrawer outside Shell is a no-op, so a page renders alone in its own test', () => {
    function Alone() {
      const drawer = useGateDrawer();
      return <button type="button" onClick={drawer.open}>獨自</button>;
    }
    render(<Alone />);
    fireEvent.click(screen.getByText('獨自'));
    expect(document.querySelector('[data-block="gate-drawer"]')).toBeNull();
  });

  it('a page nobody registered says it is not ready, and the gate page lights 任務', () => {
    serve();
    clearPages();
    location.hash = '#/gate/g1aaaaaaaa';
    render(<V3App />);
    expect(screen.getByText('「關卡」還沒做好。')).toBeTruthy();
    expect(document.querySelector('[data-action="nav-tasks"]')?.getAttribute('aria-current')).toBe('page');
  });

  it('Ctrl+K opens the palette', async () => {
    serve();
    clearPages();
    location.hash = '#/';
    render(<V3App />);
    act(() => {
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    });
    await waitFor(() => expect(document.querySelector('[data-block="cmdk-palette"]')).not.toBeNull());
  });

  it('⌘K opens the palette and a second ⌘K closes it', async () => {
    serve();
    clearPages();
    location.hash = '#/';
    render(<V3App />);
    act(() => {
      fireEvent.keyDown(window, { key: 'K', metaKey: true });
    });
    await waitFor(() => expect(document.querySelector('[data-block="cmdk-palette"]')).not.toBeNull());
    act(() => {
      fireEvent.keyDown(window, { key: 'k', metaKey: true });
    });
    await waitFor(() => expect(document.querySelector('[data-block="cmdk-palette"]')).toBeNull());
  });

  it('the search button opens the palette', async () => {
    serve();
    clearPages();
    location.hash = '#/';
    render(<V3App />);
    expect(document.querySelector('[data-block="cmdk-palette"]')).toBeNull();
    fireEvent.click(document.querySelector('[data-action="open-palette"]') as Element);
    await waitFor(() => expect(document.querySelector('[data-block="cmdk-palette"]')).not.toBeNull());
  });

  it('every truncated top-bar element carries its own full text as a title', async () => {
    serve();
    clearPages();
    location.hash = '#/list';
    render(<V3App />);
    await waitFor(() => expect(document.querySelector('[data-count="waiting"]')?.textContent).toBe('1'));
    const header = document.querySelector('[data-block="shell-header"]') as Element;
    const bare = [...header.querySelectorAll('.truncate')].filter((e) => !e.getAttribute('title'));
    expect(bare).toEqual([]);
    expect(header.querySelector('[data-action="switch-project"]')?.getAttribute('title')).toBe('全部專案');
    expect(header.querySelector('[data-action="nav-tasks"] .truncate')?.getAttribute('title')).toBe('任務');
    expect(header.querySelector('[data-block="shell-live"] .truncate')?.getAttribute('title')).toBe('即時');
    expect(header.querySelector('[data-block="shell-bell"] .truncate')?.getAttribute('title')).toBe('1 個在等你');
    expect(header.querySelector('kbd')?.getAttribute('title')).toBe('⌘K');
  });

  it('a ?project= no row carries shows 找不到的專案, and choosing 全部專案 drops project and that option', async () => {
    serve();
    clearPages();
    location.hash = '#/list?project=F%3A%2Fgone';
    render(<V3App />);
    const select = document.querySelector('[data-action="switch-project"]') as HTMLSelectElement;
    const options = () => [...select.options].map((o) => o.value + '=' + o.textContent);
    await waitFor(() => expect(options()).toEqual(['=全部專案', 'F:/gone=找不到的專案', 'F:/ws/fankeel=fankeel']));
    expect(select.value).toBe('F:/gone');
    fireEvent.change(select, { target: { value: '' } });
    expect(location.hash).toBe('#/list');
    await waitFor(() => expect(options()).toEqual(['=全部專案', 'F:/ws/fankeel=fankeel']));
  });

  it('the project switch lists the projects on the running rows and writes ?project= into the hash', async () => {
    serve();
    clearPages();
    location.hash = '#/list';
    render(<V3App />);
    const select = document.querySelector('[data-action="switch-project"]') as HTMLSelectElement;
    await waitFor(() => expect([...select.options].map((o) => o.value)).toContain('F:/ws/fankeel'));
    fireEvent.change(select, { target: { value: 'F:/ws/fankeel' } });
    expect(location.hash).toBe('#/list?project=F%3A%2Fws%2Ffankeel');
    // jsdom 的 hashchange 是非同步的：分頁連結等它之後才帶上 project。
    await waitFor(() => expect(document.querySelector('[data-action="nav-review"]')?.getAttribute('href')).toBe('#/review?project=F%3A%2Fws%2Ffankeel'));
  });

  it('a failed now.json read lights 連線中斷', async () => {
    fakeFetch(() => ({ status: 500, body: { error: 'builder threw' } }));
    clearPages();
    location.hash = '#/';
    render(<V3App />);
    await waitFor(() => expect(document.querySelector('[data-block="shell-live"]')?.textContent).toContain('連線中斷'));
    expect(screen.getByRole('alert').textContent).toContain('builder threw');
  });
});

// 真的跑一次 vite build，照 src/lib/lazy.test.ts 的做法：設定檔複製到 station-ui 底下的暫存資料夾，
// --outDir 指到暫存的 station-v2，v3 就寫到它旁邊的 station-v3。
describe('npm run build with a v3 entry', () => {
  const UI = path.resolve(__dirname, '..', '..');
  let tmp = '';
  afterEach(() => {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
    tmp = '';
  });
  it('writes index.html, app.js and app.css into station-v3 beside station-v2, and nothing of v3 into v2', () => {
    tmp = fs.mkdtempSync(path.join(UI, '.v3-build-'));
    const root = path.join(tmp, 'station-ui');
    const v2 = path.join(tmp, 'station-v2');
    const v3 = path.join(tmp, 'station-v3');
    fs.mkdirSync(path.join(root, 'src', 'v3'), { recursive: true });
    fs.copyFileSync(path.join(UI, 'vite.config.ts'), path.join(root, 'vite.config.ts'));
    fs.writeFileSync(path.join(root, 'src', 'main.tsx'), "import './main.css';\ndocument.title = 'fk-v2';\n");
    fs.writeFileSync(path.join(root, 'src', 'main.css'), 'body { margin: 0; }\n');
    fs.writeFileSync(path.join(root, 'src', 'v3', 'main.tsx'), "import './v3.css';\ndocument.title = 'fk-v3';\n");
    fs.writeFileSync(path.join(root, 'src', 'v3', 'v3.css'), '.fk-v3 { color: red; }\n');
    fs.mkdirSync(v3);
    fs.writeFileSync(path.join(v3, 'stale.js'), 'old\n');
    const vite = path.join(UI, 'node_modules', 'vite', 'bin', 'vite.js');
    execFileSync(process.execPath, [vite, 'build', '--config', path.join(root, 'vite.config.ts'), '--outDir', v2, '--logLevel', 'error'], {
      cwd: root,
      env: { ...process.env, NODE_ENV: 'production' },
      stdio: 'pipe',
    });
    const read = (dir: string, f: string) => fs.readFileSync(path.join(dir, f), 'utf8');
    expect(fs.readdirSync(v2).sort()).toEqual(['app.css', 'app.js', 'index.html']);
    expect(fs.readdirSync(v3).sort()).toEqual(['app.css', 'app.js', 'index.html']);
    expect(read(v3, 'app.js')).toContain('fk-v3');
    expect(read(v3, 'app.js')).not.toContain('import(');
    expect(read(v2, 'app.js')).not.toContain('fk-v3');
    expect(read(v3, 'app.css')).toContain('.fk-v3');
    const html = read(v3, 'index.html');
    expect(html).toContain('<script src="/station-v3/app.js"></script>');
    expect(html).toContain('<link rel="stylesheet" href="/station-v3/app.css">');
    expect(html).toContain('<meta name="fk-nonce" content="">');
  }, 180_000);
});
