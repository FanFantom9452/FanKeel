import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { useHeld } from '@/components/GateDrawer';
import { viewOf } from '@/components/Spend';
import { hrefOf, parseRoute } from '@/lib/route';
import type { LegacyKey, PageKey, Route } from '@/lib/route';

// Every page module App imports is wrapped: the wrapper records the props App passed under the
// page's key and draws nothing, unless h.real is on (the reachability describe) or it is always drawn.
// pages and lazy are stubbed so the test does not depend on which groups have landed their page.
const h = vi.hoisted(() => {
  const state = {
    props: new Map<string, Record<string, unknown>>(),
    real: false,
    pages: new Map<string, unknown>(),
    registered: new Map<string, unknown>(),
    lazy: { mod: null, error: null } as { mod: Record<string, unknown> | null; error: Error | null },
  };
  const wrap = async (name: string, key: string, load: () => Promise<Record<string, unknown>>, always = false) => {
    const m = await load();
    const { createElement } = await import('react');
    const Real = m[name];
    const Wrapped = (p: Record<string, unknown>) => {
      state.props.set(key, p);
      return always || state.real ? createElement(Real as never, p as never) : null;
    };
    return { ...m, [name]: Wrapped };
  };
  return Object.assign(state, { wrap });
});
vi.mock('@/lib/pages', () => ({ registerPage: (k: string, r: unknown) => { h.registered.set(k, r); }, pageOf: (k: string) => h.pages.get(k) ?? null }));
vi.mock('@/lib/lazy', () => ({ useLazy: () => h.lazy }));
vi.mock('@/components/Shell', (orig) => h.wrap('Shell', 'shell', orig, true));
vi.mock('@/components/Palette', (orig) => h.wrap('Palette', 'palette', orig, true));
vi.mock('@/components/Now', (orig) => h.wrap('default', 'now', orig));
vi.mock('@/components/Session', (orig) => h.wrap('Session', 'session', orig));
vi.mock('@/components/GatePage', (orig) => h.wrap('GatePage', 'gate', orig));
vi.mock('@/components/Sessions', (orig) => h.wrap('Sessions', 'sessions', orig));
vi.mock('@/components/Projects', (orig) => h.wrap('Projects', 'projects', orig));
vi.mock('@/components/Docs', (orig) => h.wrap('Docs', 'docs', orig));
vi.mock('@/components/Settings', (orig) => h.wrap('Settings', 'settings', orig));
vi.mock('@/components/Mobile', (orig) => h.wrap('Mobile', 'mobile', orig));

it('draws the ready marker the file:// check looks for', () => {
  const { container } = render(<App />);
  expect(container.querySelector('[data-v2-ready="1"]')).not.toBeNull();
});

const ASK = (q: string) => ({ questions: [{ question: q, header: 'Survey→Design', options: [{ label: 'Go (Recommended)' }, { label: 'Stay' }] }] });
const sessionOf = (id: string, task: string, q: string, gateAt: number) => ({ id, root: 'F:\\ws', project: 'fankeel', task, state: 'live', gateAt, pending: ASK(q) });

describe('App hold, undo and refusal', () => {
  let sessions: ReturnType<typeof sessionOf>[];
  let answer: { status: number; text: string };
  let posts: number;

  beforeEach(() => {
    vi.useFakeTimers();
    const t = Date.now();
    sessions = [sessionOf('aaaaaaaa-1', '任務甲', '甲要進 design 嗎？', t - 120e3), sessionOf('bbbbbbbb-2', '任務乙', '乙要進 design 嗎？', t - 60e3)];
    answer = { status: 201, text: '' };
    posts = 0;
    vi.stubGlobal('fetch', async (url: string) => {
      if (url === '/answer') {
        posts++;
        return { ok: answer.status === 201, status: answer.status, text: async () => answer.text };
      }
      return { ok: true, status: 200, text: async () => 'window.STATION = ' + JSON.stringify({ nonce: 'n', sessions }) + ';\n' };
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  type Card = { task: string | null; question: string | null };
  const cards = () => ((h.props.get('shell')?.waiting ?? []) as Card[]).map((c) => c.task + '：' + c.question).join('\n');
  const drawer = () => document.querySelector('[data-block="gate-drawer"]')?.textContent ?? null;
  const ID: Record<string, string> = { 任務甲: 'aaaaaaaa-1', 任務乙: 'bbbbbbbb-2' };
  const open = (task: string) => act(() => (h.props.get('now') as unknown as { openGate(id: string): void }).openGate(ID[task]));
  const send = () => fireEvent.click(document.querySelector('[data-block="gate-drawer"] [data-action="send"]')!);
  async function ready() {
    h.props.clear();
    render(<App />);
    await pass(0);
    expect(cards()).toContain('任務甲');
  }

  it('submit closes the drawer and hides that card while the answer is held', async () => {
    await ready();
    open('任務甲');
    send();
    await pass(1000);
    expect(drawer()).toBeNull();
    expect(cards()).not.toContain('任務甲');
    expect(cards()).toContain('任務乙');
    expect(posts).toBe(0);
  });

  it('undo inside the hold reopens the drawer on that gate and shows the card again', async () => {
    await ready();
    open('任務甲');
    send();
    await pass(1000);
    fireEvent.click(document.querySelector('[data-block="toast"] [data-action="undo"]')!);
    await pass(0);
    expect(drawer()).toContain('甲要進 design 嗎？');
    expect(cards()).toContain('任務甲');
    await pass(6000);
    expect(posts).toBe(0);
  });

  it('a refused POST reopens its drawer when none is open', async () => {
    answer = { status: 409, text: 'not waiting' };
    await ready();
    open('任務甲');
    send();
    await pass(5100);
    expect(posts).toBe(1);
    expect(drawer()).toContain('甲要進 design 嗎？');
    expect(cards()).toContain('任務甲');
  });

  it('a refused POST leaves a second gate the user opened since in the drawer', async () => {
    answer = { status: 409, text: 'not waiting' };
    await ready();
    open('任務甲');
    send();
    await pass(1000);
    open('任務乙');
    await pass(4100);
    expect(posts).toBe(1);
    expect(drawer()).toContain('乙要進 design 嗎？');
    expect(drawer()).not.toContain('甲要進 design 嗎？');
  });

  it('a new gate on the same session shows its card even while the old answer is still held', async () => {
    await ready();
    open('任務甲');
    send();
    await pass(5100);
    expect(posts).toBe(1);
    // The hook took the answer and the session reached its next gate before the next poll.
    sessions = [{ ...sessions[0], gateAt: Date.now(), pending: ASK('甲的下一關？') }, sessions[1]];
    await pass(3000);
    expect(cards()).toContain('甲的下一關？');
  });

  it('a gate sent from the drawer is held in the GateDrawer store that 現在 reads, and undo lets it go', async () => {
    let seen: ReadonlySet<string> = new Set();
    function Probe() {
      seen = useHeld();
      return null;
    }
    render(<Probe />);
    await ready();
    open('任務甲');
    send();
    await pass(1000);
    expect([...seen].filter((k) => k.startsWith('aaaaaaaa-1@'))).toHaveLength(1);
    fireEvent.click(document.querySelector('[data-block="toast"] [data-action="undo"]')!);
    await pass(0);
    expect([...seen].some((k) => k.startsWith('aaaaaaaa-1@'))).toBe(false);
  });
});

type Seen = { route: Route; data: { sessions: unknown[] } | null; now: number; load: unknown; go(hash: string): void; reload(): void; openGate(id: string): void };
type Pal = { onQuery?(q: string): void; groups: { heading: string; items: { kind: string; href?: string }[] }[] };
// H2 的 Docs.test.tsx 的 hit()：/station/search 回的一筆。
const HIT = { project: 'fankeel', pkey: 'F:/ymlab/fankeel', path: 'docs/a.md', title: 'A 頁', role: 'decision', count: 3, before: '… ', hit: 'Band', after: ' 第一列' };

describe('App routes location.hash to a page inside the Shell', () => {
  let reads: number;
  let searched: string[];
  let sessions: (ReturnType<typeof sessionOf> & { pkey: string })[];

  beforeEach(() => {
    vi.useFakeTimers();
    h.props.clear();
    reads = 0;
    searched = [];
    const t = Date.now();
    sessions = [sessionOf('aaaaaaaa-1', '任務甲', '甲要進 design 嗎？', t - 120e3), sessionOf('bbbbbbbb-2', '任務乙', '乙要進 design 嗎？', t - 60e3)].map((x) => ({ ...x, pkey: 'F:/fk' }));
    vi.stubGlobal('fetch', async (url: string) => {
      if (String(url).startsWith('/station/search')) {
        searched.push(String(url));
        return new Response(JSON.stringify({ q: 'Band', n: 1, hits: [HIT] }));
      }
      reads++;
      return { ok: true, status: 200, text: async () => 'window.STATION = ' + JSON.stringify({ nonce: 'n', sessions }) + ';\n' };
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    history.replaceState(null, '', '/');
  });

  const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  const at = async (url: string) => {
    history.replaceState(null, '', url);
    render(<App />);
    await pass(0);
  };
  const page = (key: string) => h.props.get(key) as unknown as Seen | undefined;
  const pal = () => h.props.get('palette') as unknown as Pal;
  const hop = (hash: string) => act(() => {
    location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });

  // [hash, the page the Shell marks, the old page that draws it under a 尚未完成 strip until that page registers]
  const ROUTES: [string, PageKey, LegacyKey][] = [
    ['', 'now', 'now'], ['#/', 'now', 'now'], ['#/live', 'now', 'now'], ['#/nope', 'now', 'now'],
    ['#/s/aaaaaaaa-1', 'work', 'session'], ['#/work/aaaaaaaa-1/chat', 'work', 'session'],
    ['#/s/aaaaaaaa-1/gate', 'work', 'gate'], ['#/work/aaaaaaaa-1/gate', 'work', 'gate'],
    ['#/sessions', 'work', 'sessions'], ['#/work', 'work', 'sessions'],
    ['#/projects/fankeel', 'work', 'projects'], ['#/work?left=todo', 'work', 'projects'],
    ['#/docs', 'files', 'docs'], ['#/files?path=docs%2Fa.md', 'files', 'docs'],
    ['#/weekly/2026-11-14', 'review', 'docs'], ['#/review/weekly', 'review', 'docs'],
  ];
  const KEYS = ['now', 'session', 'gate', 'sessions', 'projects', 'docs', 'settings', 'mobile'];

  it.each(ROUTES)('%j is %s in the Shell, drawn by the old %s under a 尚未完成 strip while nothing registers it', async (hash, page, legacy) => {
    await at('/' + hash);
    const p = h.props.get(legacy) as unknown as Seen | undefined;
    expect(p).toBeDefined();
    const want = parseRoute(hash);
    expect([p!.route.page, p!.route.legacy, p!.route.parts, p!.route.query.toString()]).toEqual([page, legacy, want.parts, want.query.toString()]);
    expect(p!.data?.sessions).toHaveLength(2);
    for (const f of ['go', 'reload', 'openGate'] as const) expect(typeof p![f]).toBe('function');
    expect(h.props.get('shell')?.current).toBe(page);
    expect(document.querySelector('[data-block="page-pending"]')).not.toBeNull();
    for (const other of KEYS.filter((k) => k !== legacy)) expect(h.props.has(other)).toBe(false);
  });

  it('a registered page draws instead of the old page, with no 尚未完成 strip', async () => {
    h.pages.set('work', (p: Record<string, unknown>) => { h.props.set('work', p); return null; });
    try {
      await at('/#/work/aaaaaaaa-1/gate');
      expect((h.props.get('work') as unknown as Seen).route.id).toBe('aaaaaaaa-1');
      expect(h.props.has('gate')).toBe(false);
      expect(document.querySelector('[data-block="page-pending"]')).toBeNull();
    } finally {
      h.pages.clear();
    }
  });

  it.each(['#/spend/quota7', '#/review', '#/review/explore'])('%j is 回顧 with only the 尚未完成 strip while review.js has not registered', async (hash) => {
    await at('/' + hash);
    expect(h.props.get('shell')?.current).toBe('review');
    expect(document.querySelector('[data-block="page-pending"]')).not.toBeNull();
    for (const k of KEYS) expect(h.props.has(k)).toBe(false);
  });

  const REVIEW: [string, typeof h.lazy, string][] = [
    ['still loading', { mod: null, error: null }, 'lazy-loading'],
    ['unable to load', { mod: null, error: new Error('讀不到 /station-v2/review.js') }, 'page-pending'],
    ['loaded', { mod: { Review: () => createElement('div', { 'data-block': 'review-page' }) }, error: null }, 'review-page'],
  ];
  it.each(REVIEW)('回顧 is the shell App registers over review.js: %s draws %s', async (_, lazy, block) => {
    h.pages.set('review', h.registered.get('review'));
    h.lazy = lazy;
    try {
      await at('/#/review');
      expect(document.querySelector('[data-block="' + block + '"]')).not.toBeNull();
    } finally {
      h.pages.clear();
      h.lazy = { mod: null, error: null };
    }
  });

  it('偏好 is Settings with no strip, and 偏好 › 關於 is the old footer', async () => {
    await at('/#/settings');
    expect(h.props.has('settings')).toBe(true);
    expect(document.querySelector('[data-block="page-pending"]')).toBeNull();
    expect(document.querySelector('[data-block="prefs-nav"]')).not.toBeNull();
    hop('#/prefs/about');
    await pass(0);
    expect(document.querySelector('[data-block="about"]')?.textContent).toContain('每 3 秒重讀一次');
  });

  it('偏好 › 關於 shows the footer facts from station-data.js, not —', async () => {
    const station = { nonce: 'n', sessions, fankeel: '0.321.0', generatedAt: new Date(2026, 10, 20, 9, 5).toISOString(), pricesVerified: '2026-11-01', projects: [{}, {}, {}], configDir: 'C:\\Users\\u\\.claude' };
    vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, text: async () => 'window.STATION = ' + JSON.stringify(station) + ';\n' }));
    await at('/#/prefs/about');
    const facts = [...document.querySelectorAll('[data-block="about-facts"] > span')].map((s) => s.textContent);
    expect(facts).toEqual(expect.arrayContaining(['fankeel 0.321.0', '掃描於 2026-11-20 09:05', '價目表 2026-11-01', '3 個 registry', '2 sessions', 'config dir .claude']));
    expect(document.querySelector('[data-block="about-facts"] [aria-label="沒有資料"]')).toBeNull();
  });

  it('#/docs/prose draws Docs with prose in parts (its 寫作風格 card), not the files page', async () => {
    h.pages.set('files', (p: Record<string, unknown>) => { h.props.set('files', p); return null; });
    try {
      await at('/#/docs/prose');
      expect(page('docs')!.route.parts).toEqual(['prose']);
      expect(h.props.has('files')).toBe(false);
      expect(h.props.get('shell')?.current).toBe('files');
    } finally {
      h.pages.clear();
    }
  });

  it('a review.js that cannot be read says so in words, and keeps the URL only in the strip title', async () => {
    h.pages.set('review', h.registered.get('review'));
    h.lazy = { mod: null, error: new Error('讀不到 http://127.0.0.1:28999/station-v2/review.js') };
    try {
      await at('/#/review');
      const strip = document.querySelector('[data-block="page-pending"]') as HTMLElement;
      expect(strip.textContent).toContain('回顧圖表沒載入，重新整理再試一次。');
      expect(strip.textContent).not.toContain('review.js');
      expect(strip.getAttribute('title')).toBe('讀不到 http://127.0.0.1:28999/station-v2/review.js');
    } finally {
      h.pages.clear();
      h.lazy = { mod: null, error: null };
    }
  });

  it('a review.js with no Review export names that in the 尚未完成 strip', async () => {
    h.pages.set('review', h.registered.get('review'));
    h.lazy = { mod: {}, error: null };
    try {
      await at('/#/review');
      expect(document.querySelector('[data-block="page-pending"]')?.textContent).toContain('review.js 沒有匯出 Review');
    } finally {
      h.pages.clear();
      h.lazy = { mod: null, error: null };
    }
  });

  it('the 外觀 button on 偏好 flips fk-v2-theme', async () => {
    await at('/#/prefs');
    const before = localStorage.getItem('fk-v2-theme');
    fireEvent.click(document.querySelector('[data-block="prefs-nav"] [data-action="theme"]')!);
    await pass(0);
    expect(localStorage.getItem('fk-v2-theme')).toBe(before === 'light' ? 'dark' : 'light');
  });

  it('the project switch puts ?project on the hash, and the bell opens the longest-waiting gate', async () => {
    await at('/#/work');
    fireEvent.change(document.querySelector('[data-action="switch-project"]')!, { target: { value: 'F:/fk' } });
    expect(location.hash).toBe('#/work?project=F%3A%2Ffk');
    fireEvent.click(document.querySelector('[data-action="open-gate"]')!);
    await pass(0);
    expect(document.querySelector('[data-block="gate-drawer"]')!.textContent).toContain('甲要進 design 嗎？');
  });

  it('the bell goes to 現在 when nothing is waiting', async () => {
    sessions = [];
    await at('/#/work');
    fireEvent.click(document.querySelector('[data-action="open-gate"]')!);
    await pass(0);
    expect(location.hash).toBe(hrefOf('now'));
    expect(document.querySelector('[data-block="gate-drawer"]')).toBeNull();
  });

  it('the old #/weekly/<until> hands Docs the weekly tab and that issue in the query', async () => {
    await at('/#/weekly/2026-11-14');
    const q = page('docs')!.route.query;
    expect([q.get('tab'), q.get('until')]).toEqual(['weekly', '2026-11-14']);
  });

  it('a hashchange moves to the next page, and go() is what a page uses to get there', async () => {
    await at('/' + hrefOf('now'));
    expect(page('now')).toBeDefined();
    hop('#/sessions');
    await pass(0);
    expect(page('sessions')).toBeDefined();
    act(() => page('sessions')!.go('#/spend'));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await pass(0);
    expect(location.hash).toBe('#/spend');
    expect(h.props.get('shell')?.current).toBe('review');
  });

  it('openGate from a page opens the gate drawer on that session', async () => {
    await at('/#/');
    act(() => page('now')!.openGate('aaaaaaaa-1'));
    await pass(0);
    expect(document.querySelector('[data-block="gate-drawer"]')!.textContent).toContain('甲要進 design 嗎？');
  });

  it('reload from a page reads station-data.js again at once', async () => {
    await at('/#/');
    const before = reads;
    act(() => page('now')!.reload());
    await pass(0);
    expect(reads).toBe(before + 1);
  });

  it('⌘K typing goes through docQuery to /station/search and the hits come back as the 文件 group', async () => {
    await at('/#/');
    const ask = pal().onQuery;
    expect(typeof ask).toBe('function');
    await pass(3000);
    expect(pal().onQuery).toBe(ask);
    act(() => ask!('Band'));
    await pass(250);
    expect(searched).toHaveLength(1);
    expect(searched[0]).toContain('q=Band');
    const docs = pal().groups.find((g) => g.heading === '文件');
    expect(docs?.items.map((i) => [i.kind, i.href])).toEqual([['href', '#/docs?path=' + encodeURIComponent('docs/a.md')]]);
  });

  it.each(['/m', '/m#/live'])('%s draws Mobile with data, load, now and reload, and no Shell', async (url) => {
    await at(url);
    const p = h.props.get('mobile')!;
    expect(p).toBeDefined();
    expect(Object.keys(p).sort()).toEqual(['data', 'load', 'now', 'reload']);
    expect((p.data as { sessions: unknown[] }).sessions).toHaveLength(2);
    for (const k of ['shell', 'palette', 'now']) expect(h.props.has(k)).toBe(false);
    expect(document.querySelector('[data-v2-ready="1"]')).toBeNull();
  });
});

// design「proves it done」第二條：flow 表的 data-action 每一個都從 App 進得去——真的頁、真的路由。
const PKEY = 'F:\\ymlab\\fankeel'; // G：TODO 的 pkey 是專案根目錄
const DOCPK = 'F:/ymlab/fankeel'; // H2：文件健康與搜尋的 pkey
function stationOf(t: number) {
  return {
    nonce: 'n1',
    generatedAt: new Date(t).toISOString(),
    serve: true,
    plugin: 'P',
    sessions: [
      { ...sessionOf('aaaaaaaa-1', '任務甲', '甲要進 design 嗎？', t - 120e3), pkey: PKEY, stage: 'design', route: ['survey', 'design', 'plan'], started: new Date(t - 3600e3).toISOString(), updated: t, hasDetail: false },
      { id: 'cccccccc-3', root: 'F:\\ws', pkey: PKEY, project: 'fankeel', task: '任務丙', state: 'stale', stage: 'build', route: ['survey', 'build'], updated: t - 30 * 3600e3, usd: 4.21, hasDetail: true },
      { id: 'dddddddd-4', root: 'F:\\ws', pkey: PKEY, project: 'fankeel', task: '任務丁', state: 'down', stage: 'land', route: ['survey', 'land'], updated: t - 4 * 86400e3, usd: 312.8, hasDetail: true },
    ],
    projects: [
      {
        root: 'F:\\ws', gone: false, unreadable: 0, build: [], mapAt: null,
        docs: [{ pkey: DOCPK, buckets: [{ label: 'current', count: 3 }], plannedNotBuilt: [], filing: null }],
        todos: [{
          pkey: PKEY, mode: 'folder', folder: 'F:/ymlab/fankeel/docs/90-agent/todo', done: [],
          open: [{ id: 'station-101', label: 'station-101', title: 'station v2｜全套功能還沒移植', description: '舊頁搬到 v2', state: 'ready', condition: '', stamp: '2026-11-16', body: '來源：survey', gap: '' }],
        }],
      },
    ],
    profiles: { machine: { values: { 'phone.hold': 600, 'ui.lang': 'zh' } }, projects: { [PKEY]: { values: { worktree: 'false', guard: 'ask' } } } },
  };
}
function mobileOf(t: number) {
  const gate = { id: 'aaaaaaaa-1', root: 'F:\\ws', task: '任務甲', project: 'fankeel', stage: 'design', route: ['survey', 'design', 'plan'], since: t - 120e3, until: t + 98e3, questions: ASK('甲要進 design 嗎？').questions };
  const task = { id: 'aaaaaaaa-1', root: 'F:\\ws', task: '任務甲', project: 'fankeel', stage: 'design', route: [], gate: true, state: 'gate', updated: t - 60e3, away: null };
  return { host: 'sh-pro6000', at: t, gates: [gate], stopped: [], rc: { live: [], ended: [] }, tasks: [task], done: [], machines: [] };
}
const REMOTE = { on: true, active: true, url: 'https://desk.tail1234.ts.net/', dnsName: 'desk.tail1234.ts.net', warning: null, code: null, until: null, pairUrl: null, devices: [] };
const REPORTS = [{ until: '2026-10-30', since: '2026-10-24', done: 13, ongoing: 0, projects: ['Trovara'], html: true }];
const QHTML = `<html><body><section class="qs" data-block="questions" aria-labelledby="h-questions"><div class="panel q-list" role="list">
<div class="q" role="listitem" data-q="q1"><span class="q-who"><span class="proj-chip"><b>Trovara</b></span></span><div class="q-body"><p class="q-text">先補哪一環？</p>
<div class="q-reply"><span class="k">回覆</span><p class="ans none">尚未回覆</p></div></div></div>
</div></section></body></html>`;
const HEALTH = { at: '2026-11-17T01:49:00.000Z', projects: [{ pkey: DOCPK, name: 'fankeel', dir: PKEY, files: 420, index: 'docs/README.md', noTree: false, last: '2026-11-17T01:20:00.000Z',
  cells: { drift: null, landed: null, index: null, diagram: null, flows: null, broken: null, unfiled: null } }] };
const json = (obj: unknown) => new Response(JSON.stringify(obj), { status: 200 });

function serve(url: string, t: number) {
  const p = new URL(url, 'http://station').pathname;
  if (p === '/station/station-data.js') return new Response('window.STATION = ' + JSON.stringify(stationOf(t)) + ';\n');
  if (p === '/station/phone.json') return json({ context: { tokens: 50000, at: t, window: 200000 }, limits: { at: t, five: 40, fiveResets: t + 3600e3, seven: 20, sevenResets: t + 86400e3 } });
  if (p === '/station/mobile.json') return json(mobileOf(t));
  if (p === '/station/remote') return json(REMOTE);
  if (p === '/station/weekly') return json({ reports: REPORTS });
  if (p === '/station/weekly/2026-10-30.html') return new Response(QHTML);
  if (p === '/station/docs-health') return json(HEALTH);
  if (p === '/station/search') return json({ q: 'Band', n: 1, hits: [HIT] });
  if (p === '/station/prose') return json({ text: '', length: 0, suggested: 550, max: 1200, rules: [] });
  // B1：沒有 detail 時 404，卡片照樣從 station-data 的 pending 畫。
  return new Response('not found', { status: 404 });
}

// page: the h.props key that must be the one drawing it.
type Reach = { flow: string; url: string; page: string; action: string; before?: () => Promise<void> };
const REACH: Reach[] = [
  { flow: 'F1', url: '/' + hrefOf('now'), page: 'now', action: 'answer' },
  { flow: 'F2', url: '/' + hrefOf('session', 'aaaaaaaa-1'), page: 'session', action: 'answer' },
  { flow: 'F3', url: '/' + hrefOf('sessions'), page: 'sessions', action: 'clear-stale' },
  { flow: 'F4', url: '/' + hrefOf('sessions'), page: 'sessions', action: 'compare' },
  { flow: 'F5', url: '/' + hrefOf('projects'), page: 'projects', action: 'open-todo' },
  // H2：結果清單要先搜尋才有 open-doc。
  { flow: 'F7', url: '/' + hrefOf('docs'), page: 'docs', action: 'open-doc', before: async () => { fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'Band' } }); } },
  { flow: 'F8', url: '/' + hrefOf('docs') + '?tab=weekly', page: 'docs', action: 'reply' },
  { flow: 'F9', url: '/' + hrefOf('settings'), page: 'settings', action: 'pair-phone' },
  { flow: 'F10', url: '/m', page: 'mobile', action: 'open-gate' },
];

describe('every flow action is reachable through App', () => {
  beforeEach(() => {
    h.real = true;
    h.props.clear();
    const t = Date.now();
    vi.stubGlobal('fetch', async (url: string) => serve(String(url), t));
  });
  afterEach(() => {
    h.real = false;
    vi.unstubAllGlobals();
    history.replaceState(null, '', '/');
  });

  it.each(REACH)('$flow: [data-action="$action"] on $url', async ({ url, page, action, before }) => {
    history.replaceState(null, '', url);
    render(<App />);
    if (before) await before();
    await waitFor(() => expect(document.querySelector('[data-action="' + action + '"]')).not.toBeNull());
    expect(h.props.has(page)).toBe(true);
  });

  it('F11: #/s/<id>/gate draws the gate page, not the session page', async () => {
    history.replaceState(null, '', '/' + hrefOf('gate', 'aaaaaaaa-1'));
    render(<App />);
    await waitFor(() => expect(h.props.get('gate')).toBeDefined());
    expect(h.props.has('session')).toBe(false);
  });
});

it('the committed app.js carries every flow action and stays a classic script', () => {
  const js = readFileSync(resolve(__dirname, '../../assets/station-v2/app.js'), 'utf8');
  for (const { action } of REACH) expect(js).toMatch(new RegExp('["\'`]' + action + '["\'`]'));
  expect(js).not.toMatch(/import\.meta/);
  expect(js).not.toMatch(/\bimport\s*\(/);
  expect(js).not.toMatch(/process\.env/);
});

// 舊 #/spend/quota7、#/spend/quota5h 打開 花費 › 用量與額度（todo station-ui-18）；?view= 照舊優先。
it.each([['#/spend/quota7', 'use'], ['#/spend/quota5h', 'use'], ['#/review/spend?view=day', 'day'], ['#/spend', 'comp']])('%j opens 花費 on the %s view', (hash, view) => {
  expect(viewOf(parseRoute(hash))).toBe(view);
});
