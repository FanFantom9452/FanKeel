import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hrefOf, parseRoute, type PageProps, type StationData } from '@/lib/route';
import { Session, stageMedians, stepViews } from './Session';
const seen = vi.hoisted(() => ({ onMore: null as null | (() => void) }));
const reg = vi.hoisted(() => [] as { key: string; label: string; icon: unknown; render(s: never, p: PageProps): unknown }[]);
vi.mock('@/lib/worktabs', () => ({ registerWorkTab: (t: (typeof reg)[number]) => { reg.push(t); } }));
vi.mock('@/components/GatePage', () => ({}));
vi.mock('@/components/SessionTabs', () => ({
  SessionTimeline: () => '經過分頁', SessionCost: () => '花費分頁', SessionDispatch: () => '派工分頁',
  TimelineRows: () => '經過卡', TalkRecent: () => '對話卡', DispatchRows: () => '派工卡',
  SessionTalk: (p: { talk?: { total: number; turns: unknown[] } | null; onMore?(): void }) => {
    seen.onMore = p.onMore ?? null;
    return p.talk ? '對話 ' + p.talk.turns.length + '/' + p.talk.total + (p.onMore ? ' 還有' : '') : '對話分頁';
  },
}));
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// vitest blanks every .css import, ?raw included, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Session.css'), 'utf8');

const ID = '1f5af144-0c0f-4025-9cec-3eaa2275ed4f', NOW = Date.parse('2026-11-17T01:25:00'), MIN = 60e3;
const Q = 'Design -> Plan | fankeel : TODO 全表盤點，照這份設計進 plan？';
const ROW = {
  id: ID, root: 'F:\\ymlab\\fankeel', project: 'fankeel', task: 'TODO 全表盤點', state: 'live', stage: 'design',
  route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], started: '2026-11-17T00:12:00', model: 'opus 5.5', effort: 'high',
  usd: 3.1, agentUsd: 1.11, agents: 3, running: 1, gateAt: NOW - 4 * MIN, hasDetail: false, updated: NOW,
  stages: [{ stage: 'survey', from: NOW - 73 * MIN, to: NOW - 54 * MIN, usd: 2.94, waited: 0 }, { stage: 'design', from: NOW - 54 * MIN, to: NOW, usd: 1.27, waited: 4 * MIN }],
  pending: { questions: [{ question: Q, header: 'Design -> Plan', options: [
    { label: '再改設計', description: '留在 design' }, { label: 'Go to Plan (Recommended)', description: '照 design.md 拆任務' }, { label: '收工', description: '停在這裡' }] }] },
};
const props = (rows: object[] = [ROW], hash = '#/s/' + ID): PageProps => ({
  data: { sessions: rows, nonce: 'n1' } as unknown as StationData, load: { loading: false, hasData: true, error: null, readAt: NOW },
  now: NOW, route: parseRoute(hash), go: vi.fn(), reload: vi.fn(), openGate: vi.fn(),
});
let detailBody: string | null = null, talkPages: Record<string, object> = {};
let talkFail: Record<string, number> = {}, talkHang: string | null = null;
let stopStatus = 200, stopBody: object = { ok: true };
const stopNet = (url: string) => (url === '/station/stop' ? new Response(JSON.stringify(stopBody), { status: stopStatus }) : null);
const net = vi.fn(async (url: string, _opts?: RequestInit) => {
  const stop = stopNet(url); if (stop) return stop;
  if (url.startsWith('/station/detail/') && detailBody !== null) return new Response(detailBody, { status: 200 });
  if (talkHang && url.endsWith(talkHang)) return new Promise<Response>(() => {});
  if (url.startsWith('/station/talk/') && talkFail[url.split('from=')[1]]) return new Response('boom', { status: talkFail[url.split('from=')[1]] });
  const talk = url.startsWith('/station/talk/') ? talkPages[url.split('from=')[1]] : undefined;
  if (talk) return new Response(JSON.stringify(talk), { status: 200 });
  return new Response('not found', { status: 404 });
});
beforeEach(() => { detailBody = null; talkPages = {}; talkFail = {}; talkHang = null; stopStatus = 200; stopBody = { ok: true }; net.mockClear(); vi.stubGlobal('fetch', net); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const head = () => document.querySelector('[data-block="session-head"]') as HTMLElement;
const ask = () => document.querySelector('[data-block="session-ask"]') as HTMLElement;
const OTHER = { ...ROW, id: 'c'.repeat(8), state: 'down', gateAt: null, pending: null,
  stages: [{ stage: 'design', from: NOW - 30 * MIN, to: NOW - 20 * MIN, usd: 1, waited: 0 }] };
const LIVE = { ...ROW, gateAt: null, pending: null };

describe('Session head and route (F2)', () => {
  it('names the task, crumbs back to 現在, and marks each stage done, now or todo', () => {
    render(<Session {...props()} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('TODO 全表盤點');
    for (const t of ['fankeel', '1f5af144', 'opus 5.5 · high']) expect(head().textContent).toContain(t);
    expect(head().querySelector('a[href="' + hrefOf('now') + '"]')).not.toBeNull();
    const steps = [...document.querySelectorAll('[data-block="session-route"] li')];
    expect(steps.map((li) => li.getAttribute('data-at'))).toEqual(['done', 'now', 'todo', 'todo', 'todo', 'todo']);
  });
  it('a stage over this project\'s median carries data-over and shows took / median · cost', () => {
    render(<Session {...props([ROW, OTHER])} />);
    const design = document.querySelectorAll('[data-block="session-route"] li')[1];
    expect(design.hasAttribute('data-over')).toBe(true);
    expect(design.textContent).toContain('54 分 / 10 分 · $1.27');
  });
  it('stepViews and stageMedians: no other session of the project means no median and no over', () => {
    const steps = stepViews(ROW as never, stageMedians([ROW] as never, ROW as never));
    expect(steps[1]).toMatchObject({ name: 'design', at: 'now', took: 54 * MIN, med: null, over: false });
  });
  it('stageMedians counts only this project\'s other runs', () => {
    const run = (id: string, project: string, mins: number) => ({ ...OTHER, id, project, stages: [{ stage: 'design', from: NOW - mins * MIN, to: NOW }] });
    const med = stageMedians([ROW, run('a', 'fankeel', 10), run('b', 'elsewhere', 100)] as never, ROW as never);
    expect(med.get('design')).toBe(10 * MIN);
  });
  it('stageMedians over an even number of runs is the mean of the middle two', () => {
    const run = (id: string, mins: number) => ({ ...OTHER, id, stages: [{ stage: 'design', from: NOW - mins * MIN, to: NOW }] });
    const med = stageMedians([run('a', 70), run('b', 10), run('c', 40), run('d', 20)] as never, ROW as never);
    expect(med.get('design')).toBe(30 * MIN);
  });
  it('an id the station does not list says so and points to Sessions', () => {
    render(<Session {...props([], '#/s/deadbeef')} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('找不到這個 session');
    expect(head().querySelector('a[href="' + hrefOf('work') + '"]')).not.toBeNull();
  });
});

describe('Session ask banner and KPI', () => {
  it('a waiting gate is the one thing asked, linking to the gate page', () => {
    render(<Session {...props()} />);
    expect(ask().textContent).toContain('design 關卡等你回答');
    expect(ask().querySelector('a[href="' + hrefOf('work', ID, 'gate') + '"]')).not.toBeNull();
  });
  it('a live stage over its median asks you to look and decide whether to stop it', () => {
    render(<Session {...props([LIVE, OTHER])} />);
    expect(ask().textContent).toContain('決定要不要停它');
  });
  it('a stopped session has nothing to ask and says it stopped', () => {
    render(<Session {...props([{ ...LIVE, state: 'down' }])} />);
    expect(ask().textContent).toContain('已停止');
    expect(document.querySelector('[data-action="stop-session"]')).toBeNull();
  });
  it('four tiles: 狀態, 本站耗時, 花費 with the total, 派工', () => {
    render(<Session {...props()} />);
    const kpi = document.querySelector('[data-block="session-kpi"]')!;
    for (const t of ['狀態', '本站耗時', '花費', '$4.21', '派工', '3 個 agent']) expect(kpi.textContent).toContain(t);
  });
  it('durations read the same as every other page: a session that just moved is 不到 1 分, not 0 分', () => {
    render(<Session {...props([LIVE])} />);
    const state = document.querySelector('[data-block="session-kpi"] [aria-label="狀態"]')!;
    expect(state.textContent).toContain('不到 1 分');
    expect(state.textContent).not.toContain('0 分');
  });
  it('the overview draws the three cards; a tab in the route draws the tablist instead', () => {
    const { unmount } = render(<Session {...props()} />);
    for (const b of ['session-timeline', 'session-talk', 'session-dispatch']) expect(document.querySelector('[data-block="' + b + '"]')).not.toBeNull();
    expect(document.querySelectorAll('[data-pane][hidden]')).toHaveLength(0);
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    unmount();
    render(<Session {...props([ROW], '#/s/' + ID + '/talk')} />);
    expect(document.querySelector('[data-block="session-cards"]')).toBeNull();
    expect(screen.getAllByRole('tab')).toHaveLength(5);
  });
});

describe('Session stop (F2)', () => {
  beforeEach(() => vi.useRealTimers());
  const stopBtn = () => document.querySelector('[data-action="stop-session"]') as HTMLButtonElement;
  it('停止 session opens the consequence card with focus on 不要停; Escape closes it', () => {
    render(<Session {...props([LIVE])} />);
    fireEvent.click(stopBtn());
    expect(stopBtn().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('dialog').textContent).toContain('停了就收不回來');
    expect(document.activeElement!.getAttribute('data-action')).toBe('stop-cancel');
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(stopBtn());
  });
  it('confirm posts session and nonce, then shows 已停止, the toast, and reloads', async () => {
    const p = props([LIVE]);
    render(<Session {...p} />);
    fireEvent.click(stopBtn());
    fireEvent.click(document.querySelector('[data-action="stop-confirm"]')!);
    await waitFor(() => expect(document.querySelector('[data-block="toast-stop"]')).not.toBeNull());
    const call = net.mock.calls.find(([u]) => u === '/station/stop')!;
    const body = call[1]!.body as URLSearchParams;
    expect([body.get('session'), body.get('nonce')]).toEqual([ID, 'n1']);
    expect(head().textContent).toContain('已停止');
    expect(p.reload).toHaveBeenCalled();
  });
  it('a refused stop keeps the card open and says why in Chinese, never the English reason', async () => {
    stopStatus = 409;
    stopBody = { ok: false, reason: 'that session is not running: no live process' };
    render(<Session {...props([LIVE])} />);
    fireEvent.click(stopBtn());
    fireEvent.click(document.querySelector('[data-action="stop-confirm"]')!);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('沒停下來：這個 session 已經沒在跑了，不用再停。重新整理看它現在的狀態。');
    expect(alert.textContent).not.toContain('not running');
    expect(screen.getByRole('dialog')).not.toBeNull();
  });
  it('a 403 says the page is out of date and to reload, not just the status code', async () => {
    stopStatus = 403;
    stopBody = 'wrong nonce: open the page this server printed and try again' as unknown as object;
    render(<Session {...props([LIVE])} />);
    fireEvent.click(stopBtn());
    fireEvent.click(document.querySelector('[data-action="stop-confirm"]')!);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('沒停下來：測站不收這一頁的要求（403）：這一頁帶的通行碼（nonce）對不上，多半是 station 重開過。重新整理再按一次。');
    expect(alert.textContent).not.toContain('wrong nonce');
  });
  it('a stop the network never delivers says station serve cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string, o?: RequestInit) => (url === '/station/stop' ? Promise.reject(new TypeError('Failed to fetch')) : net(url, o))));
    render(<Session {...props([LIVE])} />);
    fireEvent.click(stopBtn());
    fireEvent.click(document.querySelector('[data-action="stop-confirm"]')!);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('送不到 station serve');
    expect(screen.getByRole('dialog')).not.toBeNull();
  });
  it('a click inside the card keeps it open; a click outside closes it', () => {
    render(<Session {...props([LIVE])} />);
    fireEvent.click(stopBtn());
    fireEvent.click(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).not.toBeNull();
    fireEvent.click(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(stopBtn().getAttribute('aria-expanded')).toBe('false');
  });
  it('after a stop focus moves to the title, and the toast closes on its close button', async () => {
    render(<Session {...props([LIVE])} />);
    fireEvent.click(stopBtn());
    fireEvent.click(document.querySelector('[data-action="stop-confirm"]')!);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 })));
    fireEvent.click(document.querySelector('[data-toast-close]')!);
    expect(document.querySelector('[data-block="toast-stop"]')).toBeNull();
    expect(head().textContent).toContain('已停止');
  });
});

describe('Session on a phone (412px, mockup-session.html ?frame=phone)', () => {
  const real = window.matchMedia;
  const realW = window.innerWidth;
  beforeEach(() => {
    window.innerWidth = 412;
    window.matchMedia = ((query: string) => ({
      matches: query === '(max-width: 640px)', media: query, onchange: null,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = real;
    window.innerWidth = realW;
  });
  const pane = (b: string) => document.querySelector('[data-block="' + b + '"]')!.closest('[data-pane]') as HTMLElement;
  const BLOCKS = ['session-kpi', 'session-timeline', 'session-talk', 'session-dispatch'];
  it('session-tabs shows one block at a time: 概要 first, the other three carry hidden', () => {
    render(<Session {...props()} />);
    expect(document.querySelector('[data-block="session-tabs"]')).not.toBeNull();
    expect(BLOCKS.map((b) => pane(b).hidden)).toEqual([false, true, true, true]);
  });
  it('picking 派工 shows only the dispatch card', () => {
    render(<Session {...props()} />);
    const tabs = document.querySelector('[data-block="session-tabs"]')!;
    const pick = [...tabs.querySelectorAll('button')].find((b) => (b.textContent ?? '').startsWith('派工'))!;
    fireEvent.click(pick);
    expect(BLOCKS.map((b) => pane(b).hidden)).toEqual([true, true, true, false]);
  });
});

describe('Session styles', () => {
  it('the stop card floats under its button and the cards sit three across from 1024px', () => {
    expect(css).toMatch(/\.sd-stop-pop \{[^}]*position:\s*absolute/);
    expect(css).toMatch(/@media \(min-width: 1024px\) \{ \.sd-cards \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \} \}/);
  });
  it('from 1024px a card body stops at the viewport and scrolls inside, so typical fits 1440x900', () => {
    expect(css).toMatch(/@media \(min-width: 1024px\) \{ \[data-block="session-cards"\] \.sd-card-b \{[^}]*max-block-size:[^;]*100dvh[^}]*overflow-y:\s*auto/);
  });
  it('at 640px and under the stop card sits in the flow under its button, not anchored off the left edge', () => {
    expect(css).toMatch(/@media \(max-width: 640px\) \{[^@]*\.sd-stop-pop \{[^}]*position:\s*static[^}]*inline-size:\s*auto/);
  });
  it('at 640px and under a KPI value wraps at 24px instead of truncating', () => {
    expect(css).toMatch(/@media \(max-width: 640px\) \{ \[data-block="session-kpi"\] \.sd-kt-n \{[^}]*font-size:\s*24px[^}]*white-space:\s*normal/);
  });
  it('a stage keeps its time and cost whole, and at 640px the route goes two a row', () => {
    expect(css).toMatch(/\.sd-step-t > :is\(b, span\) \{ white-space: nowrap; \}/);
    expect(css).toMatch(/@media \(max-width: 640px\) \{ \.sd-route \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \} \}/);
  });
  it('the route drops the home rail look: own font, start-aligned, no joiner before a stage', () => {
    expect(css).toMatch(/\n\.sd-step \{[^}]*align-items:\s*flex-start[^}]*font-family:\s*inherit/);
    expect(css).toMatch(/\.sd-route \.sd-step::before \{ content: none; \}/);
  });
  it('已停止 is sized like the stop button, not stretched to the title block', () => {
    expect(css).toMatch(/\.sd-chip\[data-tone='stop'\] \{[^}]*align-self:\s*flex-start[^}]*min-block-size:\s*36px/);
  });
});

const DETAIL = { events: [{ t: NOW - 70 * MIN, kind: 'out', text: 'station parity inventory' }] };
// 細節檔照 lib/station.js:1280-1281 寫兩句：先保證全域物件在，再放這個 id 那一筆。
const script = (id: string, d: object) =>
  'window.STATION_DETAIL = window.STATION_DETAIL || {};\nwindow.STATION_DETAIL[' + JSON.stringify(id) + '] = ' + JSON.stringify(d) + ';';
const withDetail = { ...ROW, hasDetail: true };
const panel = () => document.querySelector('[role="tabpanel"]') as HTMLElement;
const talkCalls = () => net.mock.calls.map(([u]) => u).filter((u) => u.startsWith('/station/talk/'));
const TALK = (from: number, n: number) => ({ total: 3, from, counts: { user: 2, claude: 1, compact: 0 }, skipped: {}, turns: Array.from({ length: n }, () => ({ kind: 'user', text: '開始' })) });

describe('Session tabs', () => {
  beforeEach(() => { vi.useRealTimers(); seen.onMore = null; });
  it('shows five tabs with 經過 selected, and a click or ArrowRight goes to that tab', () => {
    const p = props([ROW], '#/s/' + ID + '/timeline');
    render(<Session {...p} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['經過', '花費', '派工', '對話', '任務卡']);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    fireEvent.click(tabs[3]);
    expect(p.go).toHaveBeenCalledWith('#/s/' + ID + '/talk');
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(p.go).toHaveBeenLastCalledWith('#/s/' + ID + '/cost');
  });
  it('經過 reads the two-statement detail script, mounts SessionTimeline, and keeps 攔截 under it', async () => {
    detailBody = script(ID, DETAIL);
    render(<Session {...props([withDetail], '#/s/' + ID + '/timeline')} />);
    await waitFor(() => expect(panel().textContent).toContain('經過分頁'));
    expect(net.mock.calls.some(([u]) => u === '/station/detail/' + ID + '.js')).toBe(true);
    expect(panel().querySelector('[data-block="intercepts"]')).not.toBeNull();
  });
  it('a detail script that does not carry this id is a failed read with a retry', async () => {
    detailBody = script('someone-else', DETAIL);
    render(<Session {...props([withDetail], '#/s/' + ID + '/cost')} />);
    await screen.findByRole('button', { name: '重新讀取細節' });
    expect(panel().textContent).toContain('細節檔裡沒有這個 session');
  });
  it('no transcript: 花費 says why it is empty', () => {
    render(<Session {...props([ROW], '#/s/' + ID + '/cost')} />);
    expect(panel().id).toBe('panel-cost');
    expect(panel().textContent).toContain('沒有這個 session 的 transcript');
  });
  it('a detail that cannot be read says why, and 重新讀取細節 hands the new read to the B2 component', async () => {
    render(<Session {...props([withDetail], '#/s/' + ID + '/dispatch')} />);
    const again = await screen.findByRole('button', { name: '重新讀取細節' });
    detailBody = script(ID, DETAIL);
    fireEvent.click(again);
    await waitFor(() => expect(panel().textContent).toBe('派工分頁'));
  });
  it('對話 reads the first page of turns, hands it to SessionTalk, and onMore asks from the turns held', async () => {
    detailBody = script(ID, DETAIL);
    talkPages = { 0: TALK(0, 2), 2: TALK(2, 1) };
    render(<Session {...props([withDetail], '#/s/' + ID + '/talk')} />);
    await waitFor(() => expect(panel().textContent).toBe('對話 2/3 還有'));
    act(() => seen.onMore!());
    await waitFor(() => expect(panel().textContent).toBe('對話 3/3'));
    expect(talkCalls()).toEqual(['/station/talk/' + ID + '?from=0', '/station/talk/' + ID + '?from=2']);
  });
  it('no talk page (404) still draws 對話 from the detail', async () => {
    detailBody = script(ID, DETAIL);
    render(<Session {...props([withDetail], '#/s/' + ID + '/talk')} />);
    await waitFor(() => expect(panel().textContent).toBe('對話分頁'));
    expect(talkCalls()).toHaveLength(1);
    expect(panel().querySelector('[role="alert"]')).toBeNull();
  });
  it('a talk page that fails for another reason than 404 is an alert, and 重新讀取對話 reads it again', async () => {
    detailBody = script(ID, DETAIL);
    talkFail = { 0: 500 };
    render(<Session {...props([withDetail], '#/s/' + ID + '/talk')} />);
    const again = await screen.findByRole('button', { name: '重新讀取對話' });
    expect(panel().querySelector('[role="alert"]')!.textContent).toContain('對話讀不到');
    expect(panel().textContent).toContain('對話分頁');
    talkFail = {};
    talkPages = { 0: TALK(0, 3) };
    fireEvent.click(again);
    await waitFor(() => expect(panel().textContent).toBe('對話 3/3'));
  });
  it('a failed 更多 keeps the turns already read and retries from them', async () => {
    detailBody = script(ID, DETAIL);
    talkPages = { 0: TALK(0, 2) };
    talkFail = { 2: 503 };
    render(<Session {...props([withDetail], '#/s/' + ID + '/talk')} />);
    await waitFor(() => expect(panel().textContent).toBe('對話 2/3 還有'));
    act(() => seen.onMore!());
    const again = await screen.findByRole('button', { name: '重新讀取對話' });
    expect(panel().textContent).toContain('對話 2/3 還有');
    talkFail = {};
    talkPages[2] = TALK(2, 1);
    fireEvent.click(again);
    await waitFor(() => expect(panel().textContent).toBe('對話 3/3'));
    expect(talkCalls().at(-1)).toBe('/station/talk/' + ID + '?from=2');
  });
  it('a talk read still out for one session does not stop the next session reading its own', async () => {
    talkHang = ID + '?from=0';
    const B = { ...withDetail, id: 'b'.repeat(8), task: 'B 任務' };
    const { rerender } = render(<Session {...props([withDetail, B], '#/s/' + ID + '/talk')} />);
    await waitFor(() => expect(talkCalls()).toHaveLength(1));
    rerender(<Session {...props([withDetail, B], '#/s/' + B.id + '/talk')} />);
    await waitFor(() => expect(talkCalls()).toContain('/station/talk/' + B.id + '?from=0'));
  });
  it('each detail tab carries its count from the detail, the talk total once read, and none while unread', async () => {
    const row = (usd: number, who: string) => ({ day: '2026-11-17', stage: 'design', model: null, who, type: null, tokens: {}, cost: null, usd, estimated: false });
    const d = { ...DETAIL, events: [...DETAIL.events, { t: NOW - 60 * MIN, kind: 'prompt', text: '開始' }],
      days: [row(3.1, 'main'), row(1.11, 'agent')], rows: [{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }] };
    let open!: () => void;
    net.mockImplementationOnce(() => new Promise<Response>((r) => { open = () => r(new Response(script(ID, d), { status: 200 })); }));
    const { rerender } = render(<Session {...props([withDetail], '#/s/' + ID + '/timeline')} />);
    const tabs = () => screen.getAllByRole('tab').map((t) => t.textContent);
    expect(tabs()).toEqual(['經過', '花費', '派工', '對話', '任務卡']);
    open();
    await waitFor(() => expect(tabs()).toEqual(['經過2', '花費$4.21', '派工3', '對話1', '任務卡']));
    detailBody = script(ID, d);
    talkPages = { 0: { ...TALK(0, 2), total: 26 } };
    rerender(<Session {...props([withDetail], '#/s/' + ID + '/talk')} />);
    await waitFor(() => expect(tabs()[3]).toBe('對話26'));
  });
  it('an unpriced detail draws the 花費 count as a dash', async () => {
    detailBody = script(ID, DETAIL);
    render(<Session {...props([withDetail], '#/s/' + ID + '/timeline')} />);
    await waitFor(() => expect(panel().textContent).toContain('經過分頁'));
    expect(screen.getAllByRole('tab')[1].querySelector('[aria-label="沒有資料"]')).not.toBeNull();
  });
  it('任務卡 lists each stage with its gate answer and report, and a dash for a decision not made', () => {
    const rec = { dir: '.fankeel/build/task-20261117T001200', files: ['survey.md', 'survey-answer.md'], error: null, card: null,
      answers: { survey: { head: 'Survey -> Design', answer: 'Go to Design (Recommended)', more: 0 } } };
    render(<Session {...props([{ ...ROW, taskRecord: rec }], '#/s/' + ID + '/card')} />);
    const rows = panel().querySelectorAll('tbody tr');
    expect(rows[0].textContent).toContain('Go to Design (Recommended)');
    expect(rows[0].querySelector('a')!.getAttribute('href')).toBe('/station/page/' + ID + '/.fankeel/build/task-20261117T001200/survey.md');
    expect(rows[1].textContent).toContain('進行中');
    expect(panel().querySelector('dd [aria-label="沒有資料"]')).not.toBeNull();
  });
  it('攔截 tells an unreadable log from an empty one', () => {
    const { rerender } = render(<Session {...props([{ ...ROW, intercepts: { error: 'EACCES' } }], '#/s/' + ID + '/timeline')} />);
    expect(document.querySelector('[data-block="intercepts"] [role="alert"]')!.textContent).toContain('EACCES');
    rerender(<Session {...props([{ ...ROW, intercepts: { total: 0 } }], '#/s/' + ID + '/timeline')} />);
    expect(document.querySelector('[data-block="intercepts"]')!.textContent).toContain('沒有攔截');
  });
});

// mockup.html 的 state sheet 與控制項列：分頁鈕的載入與錯誤、任務卡的等你回答與 commit 列。
describe('Session tabs, the mockup states', () => {
  beforeEach(() => { vi.useRealTimers(); seen.onMore = null; });
  it('while the detail is read the panel and the four detail tabs are busy, and a failed read marks them 讀取失敗', async () => {
    let open!: () => void;
    net.mockImplementationOnce(() => new Promise<Response>((r) => { open = () => r(new Response('gone', { status: 500 })); }));
    render(<Session {...props([withDetail], '#/s/' + ID + '/cost')} />);
    const tabs = () => screen.getAllByRole('tab');
    expect(panel().querySelector('[aria-busy="true"]')!.textContent).toBe('讀取細節…');
    expect(tabs().map((t) => t.getAttribute('aria-busy'))).toEqual(['true', 'true', 'true', 'true', null]);
    open();
    await screen.findByRole('button', { name: '重新讀取細節' });
    expect(tabs().map((t) => t.hasAttribute('data-error'))).toEqual([true, true, true, true, false]);
    expect(tabs()[1].textContent).toBe('花費讀取失敗');
    expect(tabs()[1].getAttribute('aria-busy')).toBeNull();
  });
  it('任務卡 marks the stage stopped at a gate 等你回答 and lists the commits of a card', () => {
    const rec = { dir: '.fankeel/build/t', files: [], error: null, answers: {},
      card: { ask: '全表盤點', decide: '照 design 拆 27 組', stops: [], commits: [{ sha: 'c8cd8ed78abc', subject: 'feat: tray' }], files: ['a.ts'] } };
    render(<Session {...props([{ ...ROW, taskRecord: rec }], '#/s/' + ID + '/card')} />);
    const rows = panel().querySelectorAll('tbody tr');
    expect(rows[1].textContent).toContain('等你回答');
    expect(rows[0].textContent).toContain('19 分');
    expect(panel().textContent).toContain('照 design 拆 27 組');
    expect(panel().textContent).toContain('commit 1 · 改了的檔 1');
    expect(panel().querySelector('ol li')!.textContent).toBe('c8cd8ed feat: tray');
  });
  it('任務卡 lists each promise with its state and what is still owed, and an old card draws neither', () => {
    const card = { ask: '任務卡改版', decide: '照 A 畫', stops: [], commits: [], files: [],
      promises: [{ r: 'R1', state: 'run' as const, text: '卡頭寫狀態', evidence: 'verify.md' }, { r: 'R2', state: 'none' as const, text: '還欠一節', evidence: '沒有 commit' }],
      owed: [{ who: 'you' as const, text: '到 verify 關卡決定 R2', link: 'gate' }] };
    const rec = { dir: '.fankeel/build/t', files: [], error: null, answers: {}, card };
    const { unmount } = render(<Session {...props([{ ...ROW, taskRecord: rec }], '#/s/' + ID + '/card')} />);
    expect([...panel().querySelectorAll('[data-block="card-promises"] li')].map((li) => li.textContent)).toEqual(['有實跑 R1 卡頭寫狀態 verify.md', '沒做 R2 還欠一節 沒有 commit']);
    expect(panel().querySelector('[data-block="card-owed"] li')!.textContent).toBe('你 到 verify 關卡決定 R2 gate');
    unmount();
    const none = render(<Session {...props([{ ...ROW, taskRecord: { ...rec, card: { ...card, promises: [], owed: [] } } }], '#/s/' + ID + '/card')} />);
    expect(panel().querySelector('[data-block="card-promises"]')!.textContent).toContain('這個任務沒有列出承諾');
    expect(panel().querySelector('[data-block="card-owed"]')!.textContent).toContain('沒有還欠');
    none.unmount();
    render(<Session {...props([{ ...ROW, taskRecord: { ...rec, card: { ...card, promises: undefined, owed: undefined } } }], '#/s/' + ID + '/card')} />);
    expect(panel().querySelector('[data-block="card-promises"]')).toBeNull();
    expect(panel().querySelector('[data-block="card-owed"]')).toBeNull();
  });
  it('任務卡 shows why the promise evidence could not be read, not "no promises"', () => {
    const card = { ask: 'x', decide: '', stops: [], commits: [], files: [], promises: [], promisesError: 'ENOENT verify.md', owed: [] };
    render(<Session {...props([{ ...ROW, taskRecord: { dir: 'd', files: [], error: null, answers: {}, card } }], '#/s/' + ID + '/card')} />);
    const t = panel().querySelector('[data-block="card-promises"]')!.textContent!;
    expect(t).toContain('讀不到承諾的證據：ENOENT verify.md');
    expect(t).not.toContain('這個任務沒有列出承諾');
  });
  it('攔截 with hits counts them by hook and rule and lists the latest', () => {
    const m = { total: 3, byRule: [{ hook: 'guard', rule: 'no-stash', n: 3 }], recent: [{ at: '2026-11-17T01:20:00', hook: 'guard', rule: 'no-stash', digest: 'git stash', decision: 'deny' }] };
    render(<Session {...props([{ ...ROW, intercepts: m }], '#/s/' + ID + '/timeline')} />);
    const ic = document.querySelector('[data-block="intercepts"]')!;
    expect(ic.querySelector('h3')!.textContent).toBe('攔截 3');
    expect(ic.querySelector('tbody tr')!.textContent).toBe('guardno-stash3');
    expect(ic.querySelector('ol li')!.textContent).toContain('01:20 guard · no-stash');
  });
});

describe('Session tab styles', () => {
  const rule = (sel: string) => { const i = css.lastIndexOf('\n' + sel + ' {'); return i < 0 ? '' : css.slice(i, css.indexOf('}', i)); };
  it('a tab has hover, focus, pressed and selected looks, and is 44px under a coarse pointer', () => {
    expect(css).toMatch(/\.sd-tab:hover[^{]*\{[^}]*color:\s*var\(--foreground\)/);
    expect(rule('.sd-tab:focus-visible')).toMatch(/outline:\s*2px solid var\(--ring\)/);
    expect(rule('.sd-tab:active')).toMatch(/background:\s*var\(--accent\)/);
    expect(rule(".sd-tab[aria-selected='true']")).toMatch(/border-block-end-color:\s*var\(--primary\)/);
    expect(css).toMatch(/@media \(pointer: coarse\) \{ \.sd-tab \{ min-block-size: 44px; \} \}/);
  });
  it('the tab row stays one line and scrolls sideways instead of wrapping', () => {
    expect(rule('.sd-tablist')).toMatch(/flex-wrap:\s*nowrap/);
    expect(rule('.sd-tablist')).toMatch(/overflow-x:\s*auto/);
    expect(rule('.sd-tab')).toMatch(/flex-shrink:\s*0/);
  });
  it('at 640px and under the tab row wraps with no scrollbar', () => {
    expect(css).toMatch(/@media \(max-width: 640px\) \{ \.sd-tablist \{[^}]*flex-wrap:\s*wrap[^}]*overflow-x:\s*visible/);
  });
});

describe('工作頁的中央分頁（spec §3）', () => {
  beforeEach(() => { vi.useRealTimers(); seen.onMore = null; });
  const tab = (key: string) => reg.find((t) => t.key === key)!;
  const draw = (key: string, row: object) => render(tab(key).render(row as never, props([row])) as ReactElement);
  const block = (b: string) => document.querySelector('[data-block="' + b + '"]') as HTMLElement;
  it('registers 派工, 經過 and 對話 in that order, each with an icon', () => {
    expect(reg.map((t) => [t.key, t.label])).toEqual([['dispatch', '派工'], ['trail', '經過'], ['chat', '對話']]);
    for (const t of reg) expect(t.icon).toBeTruthy();
  });
  it('the cards on the old page link to the work tabs by WorkTab key', () => {
    render(<Session {...props([ROW], '#/s/' + ID)} />);
    for (const k of ['trail', 'chat', 'dispatch']) expect(document.querySelector('a[href="' + hrefOf('work', ID, k) + '"]')).not.toBeNull();
  });
  it('經過 reads the detail, draws the timeline, and keeps 攔截 under it', async () => {
    detailBody = script(ID, DETAIL);
    draw('trail', { ...withDetail, intercepts: { total: 0 } });
    await waitFor(() => expect(block('work-trail').textContent).toContain('經過分頁'));
    expect(net.mock.calls.some(([u]) => u === '/station/detail/' + ID + '.js')).toBe(true);
    expect(block('work-trail').querySelector('[data-block="intercepts"]')!.textContent).toContain('沒有攔截');
  });
  it('派工 mounts SessionDispatch once the detail is read, and says why with no transcript', async () => {
    detailBody = script(ID, DETAIL);
    const { unmount } = draw('dispatch', withDetail);
    await waitFor(() => expect(block('work-dispatch').textContent).toBe('派工分頁'));
    unmount();
    draw('dispatch', ROW);
    expect(block('work-dispatch').textContent).toContain('沒有這個 session 的 transcript');
  });
  it('a detail that cannot be read is an alert with 重新讀取細節 in the tab', async () => {
    draw('dispatch', withDetail);
    const again = await screen.findByRole('button', { name: '重新讀取細節' });
    detailBody = script(ID, DETAIL);
    fireEvent.click(again);
    await waitFor(() => expect(block('work-dispatch').textContent).toBe('派工分頁'));
  });
  it('對話 reads the first page of turns as the tab opens, and onMore asks from the turns held', async () => {
    detailBody = script(ID, DETAIL);
    talkPages = { 0: TALK(0, 2), 2: TALK(2, 1) };
    draw('chat', withDetail);
    await waitFor(() => expect(block('work-chat').textContent).toBe('對話 2/3 還有'));
    act(() => seen.onMore!());
    await waitFor(() => expect(block('work-chat').textContent).toBe('對話 3/3'));
    expect(talkCalls()).toEqual(['/station/talk/' + ID + '?from=0', '/station/talk/' + ID + '?from=2']);
  });
  it('對話 that fails for another reason than 404 keeps the outline and offers 重新讀取對話', async () => {
    detailBody = script(ID, DETAIL);
    talkFail = { 0: 500 };
    draw('chat', withDetail);
    const again = await screen.findByRole('button', { name: '重新讀取對話' });
    expect(block('work-chat').textContent).toContain('對話分頁');
    talkFail = {};
    talkPages = { 0: TALK(0, 3) };
    fireEvent.click(again);
    await waitFor(() => expect(block('work-chat').textContent).toBe('對話 3/3'));
  });
  it('at 412 經過 and 派工 sit 16px in from the edge like 對話; 對話 is not padded twice', () => {
    draw('trail', ROW);
    expect(block('work-trail').className.split(' ')).toContain('max-sm:px-4');
    cleanup();
    draw('dispatch', ROW);
    expect(block('work-dispatch').className.split(' ')).toContain('max-sm:px-4');
    cleanup();
    draw('chat', ROW);
    expect(block('work-chat').className).not.toMatch(/px-4/);
  });
  it('對話 never reads /station/talk for a session with no transcript', () => {
    draw('chat', ROW);
    expect(talkCalls()).toHaveLength(0);
    expect(block('work-chat').textContent).toContain('沒有這個 session 的 transcript');
  });
});
