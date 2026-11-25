import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ADVANCE_MS, MobileSession, dispatchesOf, shortOfAnswers, itemsOf, leftSecs, paneSwipe, posOf, sayWhy, toolSum } from './MobileSession';
import type { Line } from './MobileSession';
import { HOLD_MS } from '@/lib/answer.js';

// mounts counts Composer instances (a remount drops a draft); results keeps what each onSend returned.
const media = vi.hoisted(() => ({ mounts: 0, results: [] as unknown[] }));
vi.mock('@/components/MobileMedia', async () => {
  const { useState } = await import('react');
  return {
    Composer: (p: { sessionId: string; base?: string; voice?: boolean | null; onRetry?(): void; onSend(text: string): unknown }) => {
      const [n] = useState(() => ++media.mounts);
      return <form data-block="m-detail-att" data-session={p.sessionId} data-base={p.base} data-voice={String(p.voice)} data-mount={n}><button type="button" onClick={() => { media.results.push(p.onSend('下一句')); }}>送出下一句</button><button type="button" onClick={() => p.onRetry?.()}>重新偵測 JUSSAY</button></form>;
    },
  };
});
// changed.calls keeps each useChanged call's project, session and peer prefix.
const changed = vi.hoisted(() => ({ calls: [] as unknown[][] }));
vi.mock('@/components/MobileFiles', () => ({
  useChanged: (project: string, session: string, base?: string) => {
    changed.calls.push([project, session, base]);
    return { session, files: project ? [{ path: 'lib/a.js' }, { path: 'lib/b.js' }] : null, error: false, retry: () => {} };
  },
  MobileFiles: (p: { project: string; embedded?: boolean }) => <section data-block="m-files" data-project={p.project} data-embedded={String(Boolean(p.embedded))} />,
}));
// MobileTodos (group E) fetches on its own; the stub only shows the props this page hands it.
vi.mock('@/components/MobileTodos', () => ({
  MobileTodos: (p: { base?: string; root: string | null; task?: string; empty: string }) => <section data-block="m-task-todo" data-base={p.base ?? ''} data-root={p.root ?? ''} data-task={p.task ?? ''} data-empty={p.empty} />,
}));

const T0 = Date.now();
const ROOT = 'F:\\ymlab\\fankeel';
const TASK = 'lib/handoff.js 計畫檔名';
const CHAT: Line[] = [
  { role: 'desktop', text: 'group handoff 的檔名要帶計畫 stem', at: T0 }, { role: 'assistant', text: '好，先看 fileFor。', at: T0 },
  { role: 'tool', tool: 'Read', label: 'lib/handoff.js', at: T0 }, { role: 'tool-end', at: T0 }, { role: 'tool', tool: 'Read', label: 'lib/render.js', at: T0 },
  { role: 'tool', tool: 'Grep', label: 'handoffPath', at: T0 }, { role: 'assistant', text: '兩處一起改。', at: T0 },
];
const view = (more: object = {}) => ({ id: 's1', root: ROOT, task: TASK, stage: 'build', route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], state: 'running', attached: false, gate: null, chat: CHAT, ...more });
type Hit = { url: string; init?: RequestInit };
function stub(routes: Record<string, () => Response>) {
  const hits: Hit[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    hits.push({ url, init });
    const key = Object.keys(routes).find((k) => url.startsWith(k));
    return key ? routes[key]() : new Response('no route', { status: 404 });
  }));
  return hits;
}
const json = (v: unknown, status = 200) => () => new Response(JSON.stringify(v), { status });
const bodyOf = (hits: Hit[], url: string) => new URLSearchParams(hits.find((h) => h.url === url)!.init!.body as URLSearchParams);
const mount = (back = () => {}) => render(<MobileSession id="s1" back={back} />);
const phoneHits = (hits: Hit[]) => hits.filter((h) => h.url.startsWith('/station/phone.json')).length;
// Under fake timers findBy/waitFor never tick, so time and the fetch promises are flushed by hand.
const tick = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('MobileSession', () => {
  it('a poll that fails says so, and 重新讀取對話 asks again', async () => {
    let up = false;
    const hits = stub({ '/station/phone.json': () => (up ? json(view())() : new Response('boom', { status: 500 })) });
    mount();
    expect((await screen.findByRole('alert')).textContent).toContain('電腦沒回應');
    up = true;
    fireEvent.click(screen.getByRole('button', { name: '重新讀取對話' }));
    expect(await screen.findByText('兩處一起改。')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(phoneHits(hits)).toBe(2);
  });

  it('this station\'s own 401 or 403 is a failed read, not 這支手機還沒配對', async () => {
    for (const status of [401, 403]) {
      stub({ '/station/phone.json': () => new Response('no', { status }) });
      const r = mount();
      expect((await screen.findByRole('alert')).textContent).toContain('讀不到對話：電腦沒回應。');
      expect(screen.queryByText('這支手機還沒配對')).toBeNull();
      expect(screen.queryByText(/被拒絕/)).toBeNull();
      r.unmount();
    }
  });

  it('a 200 that is not JSON, or is JSON null, says so, not a blank log', async () => {
    stub({ '/station/phone.json': () => new Response('<html>login</html>', { status: 200 }) });
    const first = mount();
    expect((await screen.findByRole('alert')).textContent).toContain('電腦沒回應');
    first.unmount();
    stub({ '/station/phone.json': json(null) });
    mount();
    expect((await screen.findByRole('alert')).textContent).toContain('電腦沒回應');
  });

  it('reads phone.json every 2 s and stops when unmounted', async () => {
    vi.useFakeTimers();
    let cur = view();
    const hits = stub({ '/station/phone.json': () => json(cur)() });
    const { unmount } = mount();
    await tick();
    expect(phoneHits(hits)).toBe(1);
    cur = view({ chat: [...CHAT, { role: 'assistant', text: '測試過了。' }] });
    await tick(2000);
    expect(phoneHits(hits)).toBe(2);
    expect(screen.getByText('測試過了。')).toBeTruthy();
    unmount();
    await tick(6000);
    expect(phoneHits(hits)).toBe(2);
  });

  it('a session that ends while open shows the ended state, not 電腦沒回應', async () => {
    vi.useFakeTimers();
    let gone = false;
    stub({ '/station/phone.json': () => (gone ? new Response('no such session on this station', { status: 404 }) : json(view())()) });
    mount();
    await tick();
    expect(screen.getByText('兩處一起改。')).toBeTruthy();
    gone = true;
    await tick(2000);
    expect(screen.getByRole('heading', { name: '這個 session 已經結束了' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('idle and gate draw their own state icon', async () => {
    stub({ '/station/phone.json': json(view({ state: 'idle' })) });
    const first = mount();
    expect((await screen.findByRole('img', { name: 'build 4/7，停下來' })).getAttribute('title')).toBe('停下來');
    first.unmount();
    stub({ '/station/phone.json': json(view({ gate: { questions: [], since: T0, until: T0 } })) });
    mount();
    expect((await screen.findByRole('img', { name: 'build 4/7，等你' })).getAttribute('title')).toBe('等你');
  });
});

// A session on another computer (Mobile.tsx #/s/<id>?m=<machine>): scripts/station.js passes phone.json, /answer
// and /phone/say on through /station/peer/<machine>/ (lib/peers.js FORWARD), with that computer's token.
describe('MobileSession on another computer', () => {
  const P = '/station/peer/lab-pc';
  const peer = () => render(<MobileSession id="s9" machine="lab-pc" back={() => {}} />);
  const plain = (t: string, status: number) => () => new Response(t, { status });

  it('a line goes to the other computer\'s /phone/say', async () => {
    const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9' })), [P + '/phone/say']: created });
    peer();
    await screen.findByText('兩處一起改。');
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await waitFor(() => expect(hits.some((h) => h.url === P + '/phone/say')).toBe(true));
    const s = bodyOf(hits, P + '/phone/say');
    expect([s.get('id'), s.get('text'), s.get('nonce')]).toEqual(['s9', '下一句', null]);
  });

  it('a phone this station has not paired (401) says so and links to 遠端與配對, never 已經結束', async () => {
    stub({ [P + '/station/phone.json']: plain('pair this phone first: scan the QR on the station\'s 手機遠端 card', 401) });
    peer();
    const h = await screen.findByRole('heading', { level: 1 });
    expect(h.textContent).toBe('這支手機還沒配對');
    expect(document.querySelector('[data-block="m-session"]')!.textContent).toContain('lab-pc');
    expect(screen.getByRole('link', { name: '到「遠端與配對」配對這支手機' }).getAttribute('href')).toBe('#/remote');
    expect(screen.queryByText('這個 session 已經結束了')).toBeNull();
  });

  it('a 403 on the way (this station on loopback, or the other computer refusing) says 連 <machine> 被拒絕, not 還沒配對', async () => {
    stub({ [P + '/station/phone.json']: plain('only a paired phone reads another computer through this station', 403) });
    peer();
    const h = await screen.findByRole('heading', { level: 1 });
    expect(h.textContent).toBe('連 lab-pc 被拒絕');
    expect(document.querySelector('[data-block="m-session"]')!.getAttribute('data-state')).toBe('refused');
    expect(document.querySelector('[data-block="m-session"]')!.textContent).not.toContain('還沒配對');
    expect(screen.queryByRole('link', { name: '到「遠端與配對」配對這支手機' })).toBeNull();
    expect(screen.queryByText('這個 session 已經結束了')).toBeNull();
  });

  it('a refused page is not a dead end: 再試一次 reads again and opens the chat once the other computer accepts', async () => {
    let up = false;
    const hits = stub({ [P + '/station/phone.json']: () => (up ? json(view({ id: 's9' }))() : plain('only a paired phone reads another computer through this station', 403)()) });
    peer();
    await screen.findByRole('heading', { level: 1, name: '連 lab-pc 被拒絕' });
    expect(document.querySelector('[data-block="m-session"]')!.textContent).not.toContain('代為');
    const reads = () => hits.filter((h) => h.url.startsWith(P + '/station/phone.json')).length;
    expect(reads()).toBe(1);
    up = true;
    fireEvent.click(screen.getByRole('button', { name: '再試一次' }));
    expect(await screen.findByText('兩處一起改。')).toBeTruthy();
    expect(reads()).toBe(2);
  });

  it('再試一次 and 重新讀取對話 are drawn as outlined buttons, not bare text', async () => {
    stub({ [P + '/station/phone.json']: plain('only a paired phone reads another computer through this station', 403) });
    const first = peer();
    const again = await screen.findByRole('button', { name: '再試一次' });
    expect([again.getAttribute('data-slot'), again.getAttribute('type')]).toEqual(['button', 'button']);
    expect(again.className).toMatch(/(^|\s)border(\s|$)/);
    first.unmount();
    stub({ [P + '/station/phone.json']: plain('cannot reach lab-pc: connect ETIMEDOUT', 502) });
    peer();
    const reread = await screen.findByRole('button', { name: '重新讀取對話' });
    expect([reread.getAttribute('data-slot'), reread.getAttribute('type')]).toEqual(['button', 'button']);
    expect(reread.className).toMatch(/(^|\s)border(\s|$)/);
  });

  it('a photo from another computer\'s session goes through its /station/peer/<machine>/ prefix; this station\'s goes straight', async () => {
    stub({ [P + '/station/phone.json']: json(view({ id: 's9' })), '/station/phone.json': json(view()) });
    const first = peer();
    await screen.findByText('兩處一起改。');
    expect(document.querySelector('[data-block="m-detail-att"]')!.getAttribute('data-base')).toBe(P);
    first.unmount();
    mount();
    await screen.findByText('兩處一起改。');
    expect(document.querySelector('[data-block="m-detail-att"]')!.getAttribute('data-base')).toBeNull();
  });

  it('a computer this station is not paired with (404 no paired computer, or a refused token) says 這台電腦還沒和 <machine> 配對', async () => {
    stub({ [P + '/station/phone.json']: plain('no paired computer named lab-pc', 404) });
    const first = peer();
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('這台電腦還沒和 lab-pc 配對');
    first.unmount();
    stub({ [P + '/station/phone.json']: plain('lab-pc refused this station\'s token: pair it again from the 測站 sheet', 502) });
    peer();
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('這台電腦還沒和 lab-pc 配對');
  });

  it('an offline computer (502 cannot reach) says that computer is unreachable, keeps reading, and is not called ended', async () => {
    let up = false;
    stub({ [P + '/station/phone.json']: () => (up ? json(view({ id: 's9' }))() : plain('cannot reach lab-pc: connect ETIMEDOUT', 502)()) });
    peer();
    const a = await screen.findByRole('alert');
    expect(a.textContent).toContain('連不到 lab-pc');
    expect(screen.queryByText('這個 session 已經結束了')).toBeNull();
    up = true;
    fireEvent.click(screen.getByRole('button', { name: '重新讀取對話' }));
    expect(await screen.findByText('兩處一起改。')).toBeTruthy();
  });

  it('a peer session that really ended (its own 404) still reads 已經結束', async () => {
    stub({ [P + '/station/phone.json']: plain('no such session on this station', 404) });
    peer();
    expect(await screen.findByRole('heading', { name: '這個 session 已經結束了' })).toBeTruthy();
  });
});

const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const BG = [{ id: 'b1', type: 'local_agent', status: 'running', description: 'verifier', command: '', since: T0 }];
const plain = (t: string, status: number) => () => new Response(t, { status });
const created = () => new Response('', { status: 201 });
const tab = (name: string) => screen.getByRole('tab', { name: new RegExp('^' + name) });
const more = () => fireEvent.click(screen.getByRole('button', { name: '更多：交還電腦、停止、複製 session id' }));
// waitFor only retries on a throw, so a missing block must throw.
const shown = (block: string) => waitFor(() => {
  const b = document.querySelector<HTMLElement>('[data-block="' + block + '"]');
  if (!b) throw new Error(block + ' not shown yet');
  return b;
});
const ready = () => screen.findByText('兩處一起改。');
const quick = () => document.querySelector('[data-block="m-skill-quick"]') as HTMLElement;
afterEach(() => { changed.calls.length = 0; });

describe('MobileSession helpers', () => {
  it('groups tools, sums names, says the position, the refusal, the dispatches and the swipe', () => {
    expect(itemsOf(CHAT).map((i) => i.kind)).toEqual(['say', 'say', 'tools', 'say']);
    expect(toolSum(['Read', 'Read', 'Grep'])).toBe('Read ×2 · Grep');
    expect([posOf('build', ROUTE), posOf('', [])]).toEqual(['build 4/7', '—']);
    expect([leftSecs(T0 + 98_400, T0), leftSecs(T0 - 5, T0)]).toEqual([98, 0]);
    expect(sayWhy(0, 'network')).toContain('送不到電腦');
    expect(sayWhy(409, 'the phone has not attached this session')).not.toContain('接上遠端');
    expect(sayWhy(409, 'no live session to send the reply to')).toMatch(/^沒送出：這個 session 現在沒在跑/);
    expect(sayWhy(400, 'a message is at most 4000 characters')).toContain('超過 4000 個字');
    expect(dispatchesOf([{ role: 'tool', tool: 'Agent', label: 'plan reviewer' }, { role: 'tool', tool: 'Read', label: 'a.js' }], BG)).toEqual([{ label: 'plan reviewer', bg: false }, { label: 'verifier', bg: true }]);
    expect([paneSwipe(200, -80, 5, 412), paneSwipe(200, 80, 5, 412), paneSwipe(10, -80, 5, 412), paneSwipe(200, -80, 60, 412), paneSwipe(200, -30, 0, 412)]).toEqual([1, -1, 0, 0, 0]);
  });
});

describe('MobileSession page', () => {
  it('draws ← 任務名 •••, five tabs on 對話 and the chat, and no 接上遠端', async () => {
    stub({ '/station/phone.json': json(view({ project: 'fankeel' })) });
    mount();
    await ready();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(TASK);
    const head = document.querySelector('[data-block="m-session-head"]')!.textContent!;
    expect([head.includes('fankeel'), head.includes('build 4/7')]).toEqual([true, true]);
    expect(screen.getAllByRole('tab').map((t) => t.textContent!.replace(/\d+$/, ''))).toEqual(['對話', '進度', 'Diff', '派工', 'TODO']);
    expect(tab('對話').getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('log').getAttribute('aria-label')).toBe('和「' + TASK + '」的對話');
    expect(document.querySelector('[data-action="remote"]')).toBeNull();
  });

  it('the truncated project name keeps its full text in a title', async () => {
    stub({ '/station/phone.json': json(view({ project: 'fankeel-long-project-name' })) });
    mount();
    await ready();
    const name = document.querySelector('[data-block="m-session-head"] span.truncate') as HTMLElement;
    expect([name.textContent, name.title]).toEqual(['fankeel-long-project-name', 'fankeel-long-project-name']);
  });

  it('Diff is this session\'s files from phone.json\'s root, embedded; arrows and a swipe change tabs, an edge swipe does not', async () => {
    stub({ '/station/phone.json': json(view()) });
    mount();
    await ready();
    expect(changed.calls.at(-1)).toEqual([ROOT, 's1', '']);
    fireEvent.click(tab('Diff'));
    const files = document.querySelector('[data-block="m-files"]')!;
    expect([files.getAttribute('data-project'), files.getAttribute('data-embedded'), tab('Diff').textContent]).toEqual([ROOT, 'true', 'Diff2']);
    fireEvent.keyDown(tab('Diff'), { key: 'ArrowRight' });
    expect([tab('派工').getAttribute('aria-selected'), document.activeElement === tab('派工')]).toEqual(['true', true]);
    const panes = document.querySelector('[data-block="m-panes"]')!;
    fireEvent.touchStart(panes, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchEnd(panes, { changedTouches: [{ clientX: 200, clientY: 105 }] });
    expect(tab('TODO').getAttribute('aria-selected')).toBe('true');
    fireEvent.touchStart(panes, { touches: [{ clientX: 5, clientY: 100 }] });
    fireEvent.touchEnd(panes, { changedTouches: [{ clientX: 120, clientY: 100 }] });
    expect(tab('TODO').getAttribute('aria-selected')).toBe('true');
  });

  it('進度 lists the route, 派工 the agents and background tasks, TODO hands MobileTodos this root and task', async () => {
    stub({ '/station/phone.json': json(view({ chat: [...CHAT, { role: 'tool', tool: 'Agent', label: 'plan reviewer', at: T0 }], background: BG })) });
    mount();
    await ready();
    fireEvent.click(tab('進度'));
    const route = document.querySelector('[data-block="m-route"]')!;
    expect([...route.querySelectorAll('li')].map((li) => li.getAttribute('data-d'))).toEqual(['done', 'done', 'done', 'cur', 'next', 'next', 'next']);
    expect(route.textContent).toContain('這一站');
    fireEvent.click(tab('派工'));
    expect(document.querySelector('[data-block="m-dispatch"]')!.textContent).toMatch(/plan reviewer.*派出.*verifier.*背景跑著/);
    fireEvent.click(tab('TODO'));
    const todo = document.querySelector('[data-block="m-task-todo"]')!;
    expect(['data-base', 'data-root', 'data-task', 'data-empty'].map((a) => todo.getAttribute(a))).toEqual(['', ROOT, 's1', '這個任務沒有 TODO']);
  });

  it('a line goes to /phone/say without attaching or a nonce, and stays at the end of the chat as 已送達', async () => {
    const hits = stub({ '/station/phone.json': json(view()), '/phone/say': created });
    mount();
    await ready();
    fireEvent.click(tab('進度'));
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    const mine = await waitFor(() => { const li = document.querySelector('[data-block="m-chat"] [data-action="say"]'); if (!li) throw new Error('no echo'); return li; });
    expect([mine.textContent!.includes('下一句'), mine.textContent!.includes('已送達'), tab('對話').getAttribute('aria-selected')]).toEqual([true, true, 'true']);
    const b = bodyOf(hits, '/phone/say');
    expect([b.get('root'), b.get('id'), b.get('text'), b.has('nonce')]).toEqual([ROOT, 's1', '下一句', false]);
    expect(hits.some((h) => h.url.includes('/phone/attach'))).toBe(false);
  });

  it('a refused line says why inside the reply box, above the composer, and leaves no 已送達', async () => {
    stub({ '/station/phone.json': json(view()), '/phone/say': plain('a message is at most 4000 characters', 400) });
    mount();
    await ready();
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    const alert = await screen.findByRole('alert');
    const bar = document.querySelector('[data-block="m-reply"]')!;
    expect([alert.textContent!.includes('超過 4000 個字'), bar.contains(alert)]).toEqual([true, true]);
    expect(alert.compareDocumentPosition(bar.querySelector('form')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector('[data-block="m-chat"] [data-action="say"]')).toBeNull();
  });

  it('the reply box draws no hint line of its own above the composer; the composer’s one line says it (m-attach)', async () => {
    stub({ '/station/phone.json': json(view()) });
    mount();
    await ready();
    const bar = document.querySelector('[data-block="m-reply"]')!;
    expect([...bar.querySelectorAll(':scope > p')].map((p) => p.textContent)).toEqual([]);
  });

  it('a 409 no live session in the reply box reads in Chinese, not the English reason', async () => {
    stub({ '/station/phone.json': json(view()), '/phone/say': plain('no live session to send the reply to', 409) });
    mount();
    await ready();
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    const alert = await screen.findByRole('alert');
    expect([alert.textContent!.includes('沒在跑'), alert.textContent!.includes('no live session')]).toEqual([true, false]);
  });

  it('the same text sent again keeps its 已送達 echo until a later phone line brings it back', async () => {
    const said = { role: 'phone' as const, text: '下一句', at: T0 + 1000 };
    let cur = view({ at: T0 + 2000, chat: [...CHAT, said] });
    stub({ '/station/phone.json': () => json(cur)(), '/phone/say': created });
    mount();
    await ready();
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await waitFor(() => { if (!document.querySelector('[data-block="m-chat"] [data-action="say"]')) throw new Error('no echo'); });
    cur = view({ at: T0 + 9000, chat: [...CHAT, said, { role: 'assistant', text: '好。', at: T0 + 3000 }, { ...said, at: T0 + 8000 }] });
    await waitFor(() => expect(document.querySelector('[data-block="m-chat"] [data-action="say"]')).toBeNull(), { timeout: 3000 });
  });

  it('複製 session id says so when the clipboard is missing or refuses', async () => {
    stub({ '/station/phone.json': json(view()) });
    const r = mount();
    await ready();
    for (const clip of [undefined, { writeText: () => Promise.reject(new Error('denied')) }]) {
      Object.defineProperty(navigator, 'clipboard', { value: clip, configurable: true });
      more();
      fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '複製 session id' }));
      const alert = await screen.findByRole('alert');
      expect([alert.textContent!.includes('沒複製到'), alert.textContent!.includes('s1')]).toEqual([true, true]);
      await waitFor(() => expect(document.querySelector('[data-block="m-more"]')).toBeNull());
    }
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve() }, configurable: true });
    more();
    fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '複製 session id' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    r.unmount();
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('問判官 sends /fankeel-ask; 全部 skill opens five, and 看 diff switches to Diff and closes the panel', async () => {
    const hits = stub({ '/station/phone.json': json(view()), '/phone/say': created });
    mount();
    await ready();
    fireEvent.click(within(quick()).getByRole('button', { name: '問判官' }));
    await waitFor(() => expect(bodyOf(hits, '/phone/say').get('text')).toBe('/fankeel-ask'));
    expect((await screen.findByText('/fankeel-ask')).closest('[data-action="run-skill"]')!.textContent).toContain('已送出');
    fireEvent.click(within(quick()).getByRole('button', { name: /全部 skill/ }));
    const panel = await shown('m-skills');
    expect(within(panel).getAllByRole('button').filter((b) => b.dataset.action === 'run-skill')).toHaveLength(5);
    fireEvent.click(within(panel).getByRole('button', { name: /^看 diff/ }));
    await waitFor(() => expect(document.querySelector('[data-block="m-skills"]')).toBeNull());
    expect(tab('Diff').getAttribute('aria-selected')).toBe('true');
  });

  it('a session with no route keeps only 看 diff; an open gate holds 下一站 back', async () => {
    stub({ '/station/phone.json': json(view({ route: [], stage: '' })) });
    const first = mount();
    await ready();
    fireEvent.click(within(quick()).getByRole('button', { name: /全部 skill/ }));
    const on = within(await shown('m-skills')).getAllByRole('button').filter((b) => b.dataset.action === 'run-skill' && !(b as HTMLButtonElement).disabled);
    expect(on.map((b) => b.textContent)).toEqual(['看 diff切到 Diff 分頁']);
    first.unmount();
    stub({ '/station/phone.json': json(view({ gate: { questions: [], since: T0, until: T0 + 60e3 } })) });
    mount();
    await ready();
    const off = (name: string) => (within(quick()).getByRole('button', { name }) as HTMLButtonElement).disabled;
    expect([off('下一站'), off('問判官')]).toEqual([true, false]);
  });

  it('••• takes two presses to stop, posts the session with no nonce, and Android back closes it', async () => {
    const hits = stub({ '/station/phone.json': json(view()), '/station/stop': json({ ok: true }) });
    mount();
    await ready();
    more();
    await shown('m-more');
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    await waitFor(() => expect(document.querySelector('[data-block="m-more"]')).toBeNull());
    more();
    fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '停止這個 session' }));
    expect(hits.some((h) => h.url === '/station/stop')).toBe(false);
    fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '再按一次停止' }));
    await waitFor(() => expect(hits.some((h) => h.url === '/station/stop')).toBe(true));
    expect([bodyOf(hits, '/station/stop').get('session'), bodyOf(hits, '/station/stop').has('nonce')]).toEqual(['s1', false]);
    expect((await screen.findByRole('status')).textContent).toContain('已送出停止');
  });

  it('交還電腦 is enabled only while attached; a press posts /phone/detach and reads phone.json again', async () => {
    let cur = view({ attached: true });
    const hits = stub({ '/station/phone.json': () => json(cur)(), '/phone/detach': plain('detached', 200) });
    mount();
    await ready();
    cur = view();
    more();
    fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '交還電腦' }));
    await waitFor(() => expect(hits.some((h) => h.url === '/phone/detach')).toBe(true));
    const f = bodyOf(hits, '/phone/detach');
    expect([f.get('root'), f.get('id'), f.has('nonce')]).toEqual([ROOT, 's1', false]);
    await waitFor(() => expect(phoneHits(hits)).toBe(2));
    more();
    expect((within(await shown('m-more')).getByRole('button', { name: '交還電腦' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('an ended session says so, and ← still goes back', async () => {
    const back = vi.fn();
    stub({ '/station/phone.json': plain('no such session on this station', 404) });
    mount(back);
    expect(await screen.findByRole('heading', { name: '這個 session 已經結束了' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '返回' }));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('another computer: reads, says, lists files and stops through /station/peer/<machine>/, with no nonce', async () => {
    const P = '/station/peer/lab-pc';
    const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9' })), [P + '/phone/say']: created, [P + '/station/stop']: json({ ok: true }) });
    render(<MobileSession id="s9" machine="lab-pc" back={() => {}} />);
    await ready();
    expect(changed.calls.at(-1)).toEqual([ROOT, 's9', P]);
    fireEvent.click(tab('TODO'));
    expect(document.querySelector('[data-block="m-task-todo"]')!.getAttribute('data-base')).toBe(P);
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await waitFor(() => expect(hits.some((h) => h.url === P + '/phone/say')).toBe(true));
    more();
    fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '停止這個 session' }));
    fireEvent.click(within(await shown('m-more')).getByRole('button', { name: '再按一次停止' }));
    await waitFor(() => expect(hits.some((h) => h.url === P + '/station/stop')).toBe(true));
    expect([bodyOf(hits, P + '/station/stop').get('session'), bodyOf(hits, P + '/phone/say').has('nonce')]).toEqual(['s9', false]);
    expect(hits.filter((h) => !h.url.startsWith(P + '/'))).toEqual([]);
  });

  it('phone.json\'s jussay reaches the composer as voice; before the first read none is given, and a station that sends no jussay counts as having it (design §13)', async () => {
    const voice = () => document.querySelector('[data-block="m-detail-att"]')!.getAttribute('data-voice');
    stub({ '/station/phone.json': json(view({ jussay: false })) });
    const first = mount();
    expect(voice()).toBe('undefined');
    await waitFor(() => expect(voice()).toBe('false'));
    first.unmount();
    stub({ '/station/phone.json': json(view()) });
    mount();
    await waitFor(() => expect(voice()).toBe('true'));
  });

  it('重新偵測 JUSSAY reads phone.json again at once, not on the next 2 s poll', async () => {
    vi.useFakeTimers();
    const hits = stub({ '/station/phone.json': json(view({ jussay: null })) });
    mount();
    await tick();
    expect(document.querySelector('[data-block="m-detail-att"]')!.getAttribute('data-voice')).toBe('null');
    const before = phoneHits(hits);
    fireEvent.click(screen.getByRole('button', { name: '重新偵測 JUSSAY' }));
    await tick(10);
    expect(phoneHits(hits)).toBe(before + 1);
  });
});

const Q = 'Design -> Plan | fankeel : 照這份設計進 plan？';
const GATE = { questions: [{ header: 'Design -> Plan', question: Q, options: [{ label: '再改設計' }, { label: 'Go to Plan (Recommended)' }] }], since: T0 - 60e3, until: T0 + 98e3, plain: ['做了什麼：設計寫好了'], report: '## 報告\n內容' };
const GATE2 = { questions: [{ question: 'Q1？', options: [{ label: 'a1' }, { label: 'a2' }] }, { question: 'Q2？', options: [{ label: 'b1' }, { label: 'b2' }] }], since: T0 - 60e3, until: T0 + 98e3 };
const GATE4 = {
  questions: [1, 2, 3, 4].map((k) => ({ header: '題 ' + k, question: 'Q' + k + '？', options: [{ label: 'r' + k + ' (Recommended)', description: '建議的' }, { label: 'o' + k }] })),
  since: T0 - 60e3, until: T0 + 98e3, plain: ['做了什麼：盤點'], report: '## 報告\n' + '很長的一段報告。'.repeat(400),
};
const answers = (hits: Hit[]) => hits.filter((h) => h.url.endsWith('/answer')).map((h) => JSON.parse(new URLSearchParams(h.init!.body as URLSearchParams).get('answers')!));
const peek = () => document.querySelector('[data-block="m-gate-peek"]') as HTMLElement;
const sheet = () => document.querySelector('[data-block="m-gate-sheet"]');
const GO = { name: /^Go to Plan/ };
/** 送出在 sheet 的拇指區；Composer 的 mock 也有一顆「送出下一句」，所以只在 sheet 裡找。 */
const sendIn = () => within(sheet() as HTMLElement).getByRole('button', { name: /^送出/ });
const h2 = () => sheet()!.querySelector('[data-page] h2')!.textContent;

describe('MobileSession gate sheet', () => {
  it('the peek\'s truncated question keeps its full text in a title', async () => {
    stub({ '/station/phone.json': json(view({ gate: GATE })) });
    mount();
    await screen.findByRole('radio', GO);
    const q = peek().querySelector('span.truncate') as HTMLElement;
    expect([q.textContent, q.title]).toEqual([Q, Q]);
  });

  it('a gate raises its sheet with the 為什麼 row folded; a pick and 送出 are held 5 s in the peek, then posted with no nonce', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
    mount();
    const go = await screen.findByRole('radio', GO);
    const why = sheet()!.querySelector('[data-block="m-ask-why"]') as HTMLDetailsElement;
    expect([why.open, why.textContent!.includes('設計寫好了'), why.textContent!.includes('內容')]).toEqual([false, true, true]);
    expect(screen.getByRole('link', { name: '看完整報告' }).getAttribute('href')).toBe('/f/s1/gate');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(go);
    expect(sheet()).not.toBeNull();
    fireEvent.click(sendIn());
    expect(sheet()).toBeNull();
    expect([peek().getAttribute('data-state'), peek().textContent!.includes('已送出「Go to Plan」')]).toEqual(['sent', true]);
    expect(answers(hits)).toEqual([]);
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    const b = bodyOf(hits, '/answer');
    expect(JSON.parse(b.get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)' });
    expect([b.get('id'), b.get('root'), b.get('nonce')]).toEqual(['s1', ROOT, '']);
  });

  it('看完整報告 comes before the ask in the sheet, so reading and focus order follow the row it sits on', async () => {
    stub({ '/station/phone.json': json(view({ gate: GATE })) });
    mount();
    await screen.findByRole('radio', GO);
    const link = within(sheet() as HTMLElement).getByRole('link', { name: '看完整報告' });
    expect(link.compareDocumentPosition(sheet()!.querySelector('[data-block="m-ask"]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('復原答案 inside the hold posts nothing and brings 回答這題 back without raising the sheet again', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
    mount();
    const go = await screen.findByRole('radio', GO);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(go);
    fireEvent.click(sendIn());
    fireEvent.click(screen.getByRole('button', { name: '復原答案' }));
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    expect([answers(hits), sheet()]).toEqual([[], null]);
    expect(within(peek()).getByRole('button', { name: /回答這題/ })).toBeTruthy();
  });

  it('稍後再答 and Android back fold the sheet to the peek; 回答這題 and 進度 › 回答這題 open it again', async () => {
    stub({ '/station/phone.json': json(view({ gate: GATE })) });
    mount();
    await screen.findByRole('radio', GO);
    fireEvent.click(screen.getByRole('button', { name: '稍後再答' }));
    await waitFor(() => expect(sheet()).toBeNull());
    expect(peek().textContent).toContain(Q);
    fireEvent.click(within(peek()).getByRole('button', { name: /回答這題/ }));
    await screen.findByRole('radio', GO);
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    await waitFor(() => expect(sheet()).toBeNull());
    fireEvent.click(tab('進度'));
    fireEvent.click(within(await shown('m-gate-now')).getByRole('button', { name: '回答這題' }));
    expect(await screen.findByRole('radio', GO)).toBeTruthy();
  });

  it('a two-question gate says 2 題 and sends both answers in one /answer, the unpicked one as its first option', async () => {
    vi.useFakeTimers();
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE2 })), '/answer': created });
    mount();
    await tick();
    expect(peek().textContent).toContain('2 題');
    fireEvent.click(screen.getByRole('radio', { name: /^a2/ }));
    fireEvent.click(sendIn());
    expect(peek().textContent).toContain('已送出「2 個答案」');
    await tick(HOLD_MS + 10);
    expect(answers(hits)).toEqual([{ 'Q1？': 'a2', 'Q2？': 'b1' }]);
  });

  it('a held answer whose gate goes away is not sent, and says so', async () => {
    vi.useFakeTimers();
    let cur = view({ gate: GATE });
    const hits = stub({ '/station/phone.json': () => json(cur)(), '/answer': created });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('radio', GO));
    fireEvent.click(sendIn());
    cur = view();
    await tick(2000);
    expect(screen.getByRole('alert').textContent).toContain('已經在終端答了');
    await tick(HOLD_MS);
    expect(answers(hits)).toEqual([]);
  });

  it('a gate past its time is handed back to the terminal: no sheet, and the composer says a line', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: { ...GATE, until: T0 - 1000 } })), '/phone/say': created });
    mount();
    await waitFor(() => expect(peek()?.getAttribute('data-state')).toBe('gone'));
    // The sheet rises from an effect after the render that drew the peek, so a sync check would pass too early.
    await expect(screen.findByRole('radio', GO, { timeout: 300 })).rejects.toThrow();
    expect(sheet()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await waitFor(() => expect(hits.some((h) => h.url === '/phone/say')).toBe(true));
  });

  it('on a one-question gate the composer sends its words as the answer', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
    mount();
    await screen.findByRole('radio', GO);
    fireEvent.click(screen.getByRole('button', { name: '稍後再答' }));
    await waitFor(() => expect(sheet()).toBeNull());
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    expect(answers(hits)).toEqual([{ [Q]: '下一句' }]);
    expect(hits.some((h) => h.url === '/phone/say')).toBe(false);
  });

  it('another computer\'s gate is answered through /station/peer/<machine>/answer and links no /f/ report; offline, the sheet stays up but cannot send: 開機後才能答', async () => {
    const P = '/station/peer/lab-pc';
    let up = true;
    const hits = stub({ [P + '/station/phone.json']: () => (up ? json(view({ id: 's9', gate: GATE }))() : new Response('cannot reach lab-pc', { status: 502 })), [P + '/answer']: created });
    const first = render(<MobileSession id="s9" machine="lab-pc" back={() => {}} />);
    const go = await screen.findByRole('radio', GO);
    expect(screen.queryByRole('link', { name: '看完整報告' })).toBeNull();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(go);
    fireEvent.click(sendIn());
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    expect(bodyOf(hits, P + '/answer').get('id')).toBe('s9');
    expect(hits.filter((h) => !h.url.startsWith(P + '/'))).toEqual([]);
    first.unmount();
    vi.useRealTimers();
    render(<MobileSession id="s9" machine="lab-pc" back={() => {}} />);
    await screen.findByRole('radio', GO);
    up = false;
    await waitFor(() => expect((screen.getByRole('radio', GO) as HTMLButtonElement).disabled).toBe(true), { timeout: 3000 });
    expect([Boolean(sheet()), (sendIn() as HTMLButtonElement).disabled, sheet()!.textContent!.includes('開機後才能答'), peek().textContent!.includes('開機後才能答')]).toEqual([true, true, true, true]);
  });

  it('one failed read of another computer while on question 3 of 3 keeps the picks once the next read succeeds', async () => {
    vi.useFakeTimers();
    const P = '/station/peer/lab-pc';
    const G3 = { questions: ['Q1？', 'Q2？', 'Q3？'].map((q, i) => ({ question: q, options: [{ label: 'x' + i }, { label: 'y' + i }] })), since: T0 - 60e3, until: T0 + 98e3 };
    let up = true;
    stub({ [P + '/station/phone.json']: () => (up ? json(view({ id: 's9', gate: G3 }))() : new Response('cannot reach lab-pc', { status: 502 })) });
    render(<MobileSession id="s9" machine="lab-pc" back={() => {}} />);
    await tick();
    fireEvent.click(screen.getByRole('radio', { name: /^y0/ }));
    fireEvent.click(screen.getByRole('button', { name: '下一題' }));
    fireEvent.click(screen.getByRole('radio', { name: /^y1/ }));
    await tick(ADVANCE_MS);
    expect(h2()).toBe('Q3？');
    up = false;
    await tick(2000);
    expect([Boolean(sheet()), (screen.getByRole('radio', { name: /^y2/ }) as HTMLButtonElement).disabled]).toEqual([true, true]);
    up = true;
    await tick(2000);
    fireEvent.click(screen.getByRole('button', { name: '上一題' }));
    expect(screen.getByRole('radio', { name: /^y1/ }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: '上一題' }));
    expect(screen.getByRole('radio', { name: /^y0/ }).getAttribute('aria-checked')).toBe('true');
  });

  it('a multiSelect answer says its picks without (Recommended)', () => {
    const q = { question: 'M？', multiSelect: true, options: [{ label: 'A (Recommended)' }, { label: 'B' }] };
    expect(shortOfAnswers([q], { 'M？': 'A (Recommended), B' })).toBe('A, B');
    expect(shortOfAnswers([q], { 'M？': 'B, 自己寫的' })).toBe('B, 自己寫的');
  });
});

describe('MobileSession gate sheet, one question at a time (design §11, mockup F1)', () => {
  it('with a long report the options and 送出 sit outside the report\'s scroller, the 為什麼 row starts folded, and only one question is drawn', async () => {
    stub({ '/station/phone.json': json(view({ gate: GATE4 })) });
    mount();
    await screen.findByRole('radio', { name: /^r1/ });
    const report = sheet()!.querySelector('[data-scroll="report"]')!;
    expect(report.querySelector('[data-block="m-ask-report"]')).not.toBeNull();
    expect([...sheet()!.querySelectorAll('[role="radio"], [data-action="send"]')].filter((el) => report.contains(el))).toEqual([]);
    expect(sheet()!.querySelectorAll('[data-action="send"]')).toHaveLength(1);
    expect((sheet()!.querySelector('[data-block="m-ask-why"]') as HTMLDetailsElement).open).toBe(false);
    expect(sheet()!.querySelector('[data-block="m-ask-why"] > summary')!.textContent).toBe('為什麼這樣建議');
    expect(sheet()!.querySelectorAll('[data-page]')).toHaveLength(1);
  });

  it('› and ‹ change the question; a chip jumps to its question and carries aria-current', async () => {
    stub({ '/station/phone.json': json(view({ gate: GATE4 })) });
    mount();
    await screen.findByRole('radio', { name: /^r1/ });
    expect(h2()).toBe('Q1？');
    expect((screen.getByRole('button', { name: '上一題' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '下一題' }));
    expect(h2()).toBe('Q2？');
    fireEvent.click(screen.getByRole('button', { name: '上一題' }));
    expect(h2()).toBe('Q1？');
    const chips = within(screen.getByRole('navigation', { name: '題號' })).getAllByRole('button');
    expect(chips).toHaveLength(4);
    fireEvent.click(chips[3]);
    expect([h2(), chips[3].getAttribute('aria-current'), chips[0].getAttribute('aria-current')]).toEqual(['Q4？', 'step', null]);
    expect((screen.getByRole('button', { name: '下一題' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('a pick moves on after 220 ms and 其他 does not; a sideways swipe on the question changes it too', async () => {
    vi.useFakeTimers();
    stub({ '/station/phone.json': json(view({ gate: GATE4 })) });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('radio', { name: /^o1/ }));
    expect(h2()).toBe('Q1？');
    await tick(ADVANCE_MS);
    expect(h2()).toBe('Q2？');
    fireEvent.click(screen.getByRole('radio', { name: /^其他/ }));
    await tick(ADVANCE_MS);
    expect(h2()).toBe('Q2？');
    const pane = sheet()!.querySelector('[data-scroll="ask"]')!;
    fireEvent.touchStart(pane, { touches: [{ clientX: 300, clientY: 400 }], changedTouches: [{ clientX: 300, clientY: 400 }] });
    fireEvent.touchEnd(pane, { changedTouches: [{ clientX: 200, clientY: 405 }] });
    expect(h2()).toBe('Q3？');
    fireEvent.touchStart(pane, { touches: [{ clientX: 300, clientY: 400 }], changedTouches: [{ clientX: 300, clientY: 400 }] });
    fireEvent.touchEnd(pane, { changedTouches: [{ clientX: 400, clientY: 402 }] });
    expect(h2()).toBe('Q2？');
  });

  it('送出 can be pressed before every question is answered: the foot says 已選 1 / 4 題 and the button how many go as recommended', async () => {
    vi.useFakeTimers();
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE4 })), '/answer': created });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('radio', { name: /^o1/ }));
    const foot = sheet()!.querySelector('[data-block="m-ask-foot"]') as HTMLElement;
    expect(foot.textContent).toContain('已選 1 / 4 題');
    const undo = within(foot).getByText('送出後 5 秒內可以復原');
    expect(undo.closest('.sr-only')).toBeNull();
    // At 412 it shared a third of the 送出 row and broke into three lines mid-word: it gets the foot's full width.
    expect(undo.parentElement).toBe(foot);
    const send = within(foot).getByRole('button', { name: /^送出/ }) as HTMLButtonElement;
    expect([send.textContent, send.disabled]).toEqual(['送出 4 個答案（3 題照建議）', false]);
    fireEvent.click(send);
    await tick(HOLD_MS + 10);
    expect(answers(hits)).toEqual([{ 'Q1？': 'o1', 'Q2？': 'r2 (Recommended)', 'Q3？': 'r3 (Recommended)', 'Q4？': 'r4 (Recommended)' }]);
  });
});

describe('MobileSession gate sheet, its other three states (mockup F1: 沒有題目、讀取中、讀不到)', () => {
  it('a gate answered elsewhere while the sheet is up says 這道 gate 已經答完了, and 回到對話 folds the sheet', async () => {
    vi.useFakeTimers();
    let cur = view({ gate: GATE });
    stub({ '/station/phone.json': () => json(cur)() });
    mount();
    await tick();
    expect(sheet()!.querySelector('[role="radio"]')).not.toBeNull();
    cur = view();
    await tick(2000);
    const ask = sheet()!.querySelector('[data-block="m-ask"]') as HTMLElement;
    expect([ask.getAttribute('data-state'), ask.textContent!.includes('這道 gate 已經答完了'), ask.querySelector('[role="radio"]')]).toEqual(['empty', true, null]);
    expect(screen.queryByRole('link', { name: '看完整報告' })).toBeNull();
    fireEvent.click(within(ask).getByRole('button', { name: '回到對話' }));
    await tick();
    expect(sheet()).toBeNull();
  });

  it('a gate whose questions have not come yet draws the skeleton, busy, then the questions once they come', async () => {
    vi.useFakeTimers();
    let cur = view({ gate: GATE });
    stub({ '/station/phone.json': () => json(cur)() });
    mount();
    await tick();
    cur = view({ gate: { ...GATE, questions: [] } });
    await tick(2000);
    const ask = sheet()!.querySelector('[data-block="m-ask"]')!;
    expect([ask.getAttribute('data-state'), ask.getAttribute('aria-busy'), ask.querySelectorAll('[data-skel="opt"]').length]).toEqual(['loading', 'true', 3]);
    expect(ask.textContent).toContain('正在讀這道 gate 的題目');
    expect(screen.queryByRole('link', { name: '看完整報告' })).toBeNull();
    cur = view({ gate: GATE });
    await tick(2000);
    expect(within(sheet() as HTMLElement).getByRole('radio', GO)).toBeTruthy();
  });

  it('this station not answering while the sheet is up says 讀不到這道 gate 的題目; 重新讀取題目 reads at once, and the pick is still there after', async () => {
    vi.useFakeTimers();
    let up = true;
    const hits = stub({ '/station/phone.json': () => (up ? json(view({ gate: GATE4 }))() : new Response('down', { status: 500 })) });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('radio', { name: /^o1/ }));
    up = false;
    await tick(2000);
    const ask = sheet()!.querySelector('[data-block="m-ask"]') as HTMLElement;
    expect([ask.getAttribute('data-state'), ask.getAttribute('role'), ask.textContent!.includes('讀不到這道 gate 的題目')]).toEqual(['error', 'alert', true]);
    expect(screen.queryByRole('link', { name: '看完整報告' })).toBeNull();
    const before = phoneHits(hits);
    up = true;
    fireEvent.click(within(ask).getByRole('button', { name: '重新讀取題目' }));
    await tick(10);
    expect(phoneHits(hits)).toBe(before + 1);
    expect(sheet()!.querySelector('[data-block="m-ask-foot"]')!.textContent).toContain('已選 1 / 4 題');
  });
});
