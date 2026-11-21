import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StationData } from '@/lib/route';
import { HOLD_MS } from '@/lib/answer.js';
import { MobileSession, itemsOf, leftSecs, posOf, sayWhy, toolSum } from './MobileSession';
import type { Line } from './MobileSession';

// mounts counts Composer instances (a remount drops a draft); results keeps what each onSend returned.
const media = vi.hoisted(() => ({ mounts: 0, results: [] as unknown[] }));
vi.mock('@/components/MobileMedia', async () => {
  const { useState } = await import('react');
  return {
    Composer: (p: { sessionId: string; base?: string; onSend(text: string): unknown }) => {
      const [n] = useState(() => ++media.mounts);
      return <form data-block="m-detail-att" data-session={p.sessionId} data-base={p.base} data-mount={n}><button type="button" onClick={() => { media.results.push(p.onSend('下一句')); }}>送出下一句</button></form>;
    },
  };
});
vi.mock('@/components/MobileFiles', () => ({
  useChanged: () => ({ files: [{ path: 'lib/a.js' }, { path: 'lib/b.js' }], error: false, retry: () => {} }),
  MobileFiles: (p: { project: string; changed: { error: boolean }; onBack(): void }) => <section data-block="m-files" data-project={p.project} data-error={String(p.changed.error)}><button type="button" onClick={p.onBack}>回 session</button></section>,
}));

const T0 = Date.now();
const ROOT = 'F:\\ymlab\\fankeel';
const TASK = 'lib/handoff.js 計畫檔名';
const CHAT: Line[] = [
  { role: 'desktop', text: 'group handoff 的檔名要帶計畫 stem', at: T0 }, { role: 'assistant', text: '好，先看 fileFor。', at: T0 },
  { role: 'tool', tool: 'Read', label: 'lib/handoff.js', at: T0 }, { role: 'tool-end', at: T0 }, { role: 'tool', tool: 'Read', label: 'lib/render.js', at: T0 },
  { role: 'tool', tool: 'Grep', label: 'handoffPath', at: T0 }, { role: 'assistant', text: '兩處一起改。', at: T0 },
];
const ROOT2 = 'F:\\ymlab\\other';
const view = (more: object = {}) => ({ id: 's1', root: ROOT, task: TASK, stage: 'build', route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], state: 'running', attached: false, gate: null, chat: CHAT, ...more });
const DATA = { sessions: [{ id: 's1', pkey: ROOT, root: ROOT, task: TASK }, { id: 's2', pkey: ROOT2, root: ROOT2, task: '另一個任務' }], nonce: 'n1' } as unknown as StationData;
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
const mount = (back = () => {}) => render(<MobileSession id="s1" data={DATA} back={back} />);
const phoneHits = (hits: Hit[]) => hits.filter((h) => h.url.startsWith('/station/phone.json')).length;
// Under fake timers findBy/waitFor never tick, so time and the fetch promises are flushed by hand.
const tick = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const IDLE = '停止這個 session：按兩次才停';
const ARMED = '再按一次停止「' + TASK + '」';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('MobileSession helpers', () => {
  it('groups tools, sums their names, says the position and the refusal', () => {
    expect(itemsOf(CHAT).map((i) => i.kind)).toEqual(['say', 'say', 'tools', 'say']);
    expect(toolSum(['Read', 'Read', 'Grep'])).toBe('Read ×2 · Grep');
    expect([posOf('build', view().route), posOf('', [])]).toEqual(['build 4/7', '—']);
    expect(sayWhy(0, 'network')).toContain('送不到電腦');
    expect(sayWhy(409, 'the phone has not attached this session')).toContain('接上遠端');
    expect(sayWhy(404, 'no such session')).toContain('找不到這個 session');
    expect(sayWhy(400, 'a message is at most 4000 characters')).toContain('超過 4000 個字');
  });
});

describe('MobileSession', () => {
  it('draws the head and the chat; 改過的檔 swaps the page and comes back', async () => {
    stub({ '/station/phone.json': json(view()) });
    mount();
    expect(await screen.findByText('兩處一起改。')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(TASK);
    expect(screen.getByText('build 4/7')).toBeTruthy();
    expect(screen.getByRole('log').getAttribute('aria-label')).toBe('和「' + TASK + '」的對話');
    expect(screen.getByText('Read ×2 · Grep')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '改過的檔：2 個' }));
    expect(document.querySelector('[data-block="m-files"]')!.getAttribute('data-project')).toBe(ROOT);
    fireEvent.click(screen.getByRole('button', { name: '回 session' }));
    expect(screen.getByRole('log')).toBeTruthy();
  });

  it('a local stop with no nonce in the station data omits the nonce field', async () => {
    const hits = stub({ '/station/phone.json': json(view()), '/station/stop': json({ ok: true }) });
    render(<MobileSession id="s1" data={{ ...DATA, nonce: undefined } as unknown as StationData} back={() => {}} />);
    await screen.findByText('兩處一起改。');
    fireEvent.click(screen.getByRole('button', { name: IDLE }));
    fireEvent.click(screen.getByRole('button', { name: ARMED }));
    await waitFor(() => expect(hits.some((h) => h.url === '/station/stop')).toBe(true));
    expect(bodyOf(hits, '/station/stop').has('nonce')).toBe(false);
  });

  it('停止 needs a second press, then posts the session and the nonce', async () => {
    const hits = stub({ '/station/phone.json': json(view()), '/station/stop': () => new Response('{}', { status: 200 }) });
    mount();
    await screen.findByText('兩處一起改。');
    fireEvent.click(screen.getByRole('button', { name: '停止這個 session：按兩次才停' }));
    expect(hits.some((h) => h.url === '/station/stop')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '再按一次停止「' + TASK + '」' }));
    await waitFor(() => expect(hits.some((h) => h.url === '/station/stop')).toBe(true));
    expect([bodyOf(hits, '/station/stop').get('session'), bodyOf(hits, '/station/stop').get('nonce')]).toEqual(['s1', 'n1']);
  });

  it('says a line through /phone/say and shows why a refused one stayed', async () => {
    const hits = stub({ '/station/phone.json': json(view()), '/phone/say': () => new Response('the phone has not attached this session', { status: 409 }) });
    mount();
    await screen.findByText('兩處一起改。');
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('接上遠端');
    const bar = document.querySelector('[data-block="m-session-bar"]')!;
    expect(bar.contains(alert)).toBe(true);
    expect(alert.compareDocumentPosition(bar.querySelector('form')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const b = bodyOf(hits, '/phone/say');
    expect([b.get('root'), b.get('id'), b.get('text'), b.get('nonce')]).toEqual([ROOT, 's1', '下一句', 'n1']);
  });

  it('接上遠端 posts /phone/attach', async () => {
    const hits = stub({ '/station/phone.json': json(view()), '/phone/attach': () => new Response('ok', { status: 200 }) });
    mount();
    await screen.findByText('兩處一起改。');
    fireEvent.click(screen.getByRole('button', { name: '接上遠端：下一回合結束時改由手機接手' }));
    await waitFor(() => expect(hits.some((h) => h.url === '/phone/attach')).toBe(true));
    expect(bodyOf(hits, '/phone/attach').get('id')).toBe('s1');
  });

  it('an ended session says so, links to 完成, and back still works', async () => {
    const back = vi.fn();
    stub({ '/station/phone.json': () => new Response('no such session on this station', { status: 404 }) });
    mount(back);
    expect(await screen.findByRole('heading', { name: '這個 session 已經結束了' })).toBeTruthy();
    expect(screen.getByRole('link', { name: '在「完成」看它做了什麼' }).getAttribute('href')).toBe('#/done');
    fireEvent.click(screen.getByRole('button', { name: '回到現在' }));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('an armed 停止 is filled destructive and disarms after 4 s without posting', async () => {
    vi.useFakeTimers();
    const hits = stub({ '/station/phone.json': json(view()) });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('button', { name: IDLE }));
    expect(screen.getByRole('button', { name: ARMED }).className).toContain('bg-destructive');
    await tick(3999);
    expect(screen.getByRole('button', { name: ARMED })).toBeTruthy();
    await tick(1);
    expect(screen.getByRole('button', { name: IDLE })).toBeTruthy();
    expect(hits.some((h) => h.url === '/station/stop')).toBe(false);
  });

  it('a refused stop says why in Chinese, not the server English', async () => {
    stub({ '/station/phone.json': json(view()), '/station/stop': json({ ok: false, reason: 'that session is not running: no live process' }, 409) });
    mount();
    await screen.findByText('兩處一起改。');
    fireEvent.click(screen.getByRole('button', { name: IDLE }));
    fireEvent.click(screen.getByRole('button', { name: ARMED }));
    const a = await screen.findByRole('alert');
    expect(a.textContent).toContain('已經沒在跑了');
    expect(a.textContent).not.toContain('not running');
  });

  it('a stop that went through says so until phone.json reads it idle', async () => {
    vi.useFakeTimers();
    let cur = view();
    stub({ '/station/phone.json': () => json(cur)(), '/station/stop': json({ ok: true }) });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('button', { name: IDLE }));
    fireEvent.click(screen.getByRole('button', { name: ARMED }));
    await tick();
    expect(screen.getByRole('status').textContent).toContain('已送出停止');
    expect((screen.getByRole('button', { name: '正在停止「' + TASK + '」' }) as HTMLButtonElement).disabled).toBe(true);
    cur = view({ state: 'idle' });
    await tick(2000);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('button', { name: IDLE })).toBeTruthy();
  });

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

  it('an attached session shows 接上遠端 pressed and aria-disabled: still focusable, so its state is read and its focus ring drawn; a press posts nothing', async () => {
    const hits = stub({ '/station/phone.json': json(view({ attached: true })), '/phone/attach': () => new Response('ok', { status: 200 }) });
    mount();
    const b = (await screen.findByRole('button', { name: '手機已接上這個 session' })) as HTMLButtonElement;
    expect([b.getAttribute('aria-pressed'), b.getAttribute('aria-disabled'), b.disabled]).toEqual(['true', 'true', false]);
    b.focus();
    expect(document.activeElement).toBe(b);
    fireEvent.click(b);
    await act(async () => {});
    expect(hits.some((h) => h.url === '/phone/attach')).toBe(false);
  });

  it('an attach that went through reads phone.json again at once', async () => {
    let cur = view();
    const hits = stub({ '/station/phone.json': () => json(cur)(), '/phone/attach': () => new Response('attached', { status: 201 }) });
    mount();
    await screen.findByText('兩處一起改。');
    cur = view({ attached: true });
    fireEvent.click(screen.getByRole('button', { name: '接上遠端：下一回合結束時改由手機接手' }));
    expect(await screen.findByRole('button', { name: '手機已接上這個 session' })).toBeTruthy();
    expect(phoneHits(hits)).toBe(2);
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

  it('switching to another session drops the old chat and posts to the new root', async () => {
    const hits = stub({ '/station/phone.json?id=s1': json(view()), '/station/phone.json?id=s2': () => new Response('boom', { status: 500 }), '/phone/say': () => new Response('ok', { status: 201 }) });
    const { rerender } = mount();
    await screen.findByText('兩處一起改。');
    rerender(<MobileSession id="s2" data={DATA} back={() => {}} />);
    expect(screen.queryByText('兩處一起改。')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('另一個任務');
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await waitFor(() => expect(hits.some((h) => h.url === '/phone/say')).toBe(true));
    expect([bodyOf(hits, '/phone/say').get('root'), bodyOf(hits, '/phone/say').get('id')]).toEqual([ROOT2, 's2']);
  });
});

const Q = 'Design -> Plan | fankeel : 照這份設計進 plan？';
const GATE = { questions: [{ header: 'Design -> Plan', question: Q, options: [{ label: '再改設計' }, { label: 'Go to Plan (Recommended)' }] }], since: T0 - 60e3, until: T0 + 98e3 };
const posted = (hits: { url: string }[]) => hits.some((h) => h.url === '/answer');

describe('MobileSession gate pin', () => {
  it('seconds left', () => {
    expect([leftSecs(T0 + 98_400, T0), leftSecs(T0 - 5, T0)]).toEqual([98, 0]);
  });

  it('a tapped option is held five seconds, then posted to /answer', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': () => new Response('', { status: 201 }) });
    render(<MobileSession id="s1" data={DATA} back={() => {}} />);
    const go = await screen.findByRole('button', { name: 'Go to Plan' });
    expect(document.querySelector('[data-block="m-gate-pin"]')!.textContent).toContain(Q);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(go);
    expect(screen.getByRole('status').textContent).toContain('秒內可以復原');
    expect(posted(hits)).toBe(false);
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    const b = bodyOf(hits, '/answer');
    expect(JSON.parse(b.get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)' });
    expect([b.get('id'), b.get('root'), b.get('nonce')]).toEqual(['s1', 'F:\\ymlab\\fankeel', 'n1']);
  });

  it('復原答案 inside the hold cancels the post and brings the options back', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': () => new Response('', { status: 201 }) });
    render(<MobileSession id="s1" data={DATA} back={() => {}} />);
    const go = await screen.findByRole('button', { name: 'Go to Plan' });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(go);
    fireEvent.click(screen.getByRole('button', { name: '復原答案' }));
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    expect(posted(hits)).toBe(false);
    expect(screen.getByRole('button', { name: 'Go to Plan' })).toBeTruthy();
  });

  it('on a one-question gate the composer sends its words as the answer, not as a line', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': () => new Response('', { status: 201 }) });
    render(<MobileSession id="s1" data={DATA} back={() => {}} />);
    await screen.findByRole('button', { name: 'Go to Plan' });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    expect(JSON.parse(bodyOf(hits, '/answer').get('answers')!)).toEqual({ [Q]: '下一句' });
    expect(hits.some((h) => h.url === '/phone/say')).toBe(false);
  });

  it('a refused answer reopens the options with the reason', async () => {
    stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': () => new Response('gone', { status: 409 }) });
    render(<MobileSession id="s1" data={DATA} back={() => {}} />);
    const go = await screen.findByRole('button', { name: 'Go to Plan' });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(go);
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    expect(screen.getByRole('alert').textContent).toContain('沒送到');
    expect(screen.getByRole('button', { name: 'Go to Plan' })).toBeTruthy();
  });
});

const GATE2 = { questions: [{ question: 'Q1？', options: [{ label: 'a1' }, { label: 'a2' }] }, { question: 'Q2？', options: [{ label: 'b1' }, { label: 'b2' }] }], since: T0 - 60e3, until: T0 + 98e3 };
const MULTI = { questions: [{ question: 'M？', multiSelect: true, options: [{ label: 'x' }, { label: 'y' }, { label: 'z' }] }], since: T0 - 60e3, until: T0 + 98e3 };
const sentAnswers = (hits: Hit[]) => hits.filter((h) => h.url === '/answer').map((h) => JSON.parse(new URLSearchParams(h.init!.body as URLSearchParams).get('answers')!));
const pin = () => document.querySelector('[data-block="m-gate-pin"]')!;
const status = () => screen.getByRole('status').textContent;
const GO = { name: 'Go to Plan' };
const created = () => new Response('', { status: 201 });
// An /answer that never comes back: the hold has fired, the post is still out.
const pending = () => new Promise<Response>(() => {}) as unknown as Response;

describe('MobileSession gate pin, edges', () => {
  it('counts the hold down each second', async () => {
    vi.useFakeTimers();
    stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': pending });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('button', GO));
    expect(status()).toContain('5 秒內可以復原');
    await tick(1000);
    expect(status()).toContain('4 秒內可以復原');
  });

  it('says session 收到了 once the answer lands', async () => {
    vi.useFakeTimers();
    stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('button', GO));
    await tick(HOLD_MS + 10);
    expect(status()).toContain('已送出「Go to Plan」 · session 收到了');
  });

  it('an undo that loses the race says 來不及復原', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': pending });
    mount();
    const go = await screen.findByRole('button', GO);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(go);
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS));
    expect(posted(hits)).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '復原答案' }));
    expect(status()).toContain('來不及復原');
    expect(screen.queryByRole('button', { name: '復原答案' })).toBeNull();
  });

  it('a held answer whose gate goes away is not sent, and says so', async () => {
    vi.useFakeTimers();
    let cur = view({ gate: GATE });
    const hits = stub({ '/station/phone.json': () => json(cur)(), '/answer': created });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('button', GO));
    cur = view();
    await tick(2000);
    expect(screen.getByRole('alert').textContent).toContain('已經在終端答了');
    await tick(HOLD_MS);
    expect(posted(hits)).toBe(false);
  });

  it('a refusal stays on screen after its gate goes away', async () => {
    vi.useFakeTimers();
    let cur = view({ gate: GATE });
    stub({ '/station/phone.json': () => json(cur)(), '/answer': () => new Response('no gate is waiting on the station for this session', { status: 409 }) });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('button', GO));
    await tick(HOLD_MS + 10);
    expect(screen.getByRole('alert').textContent).toContain('可能已經在終端答了');
    cur = view();
    await tick(2000);
    expect(screen.getByRole('alert').textContent).toContain('可能已經在終端答了');
  });

  it('leaving the page inside the hold does not send the answer', async () => {
    vi.useFakeTimers();
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
    const { rerender } = mount();
    await tick();
    fireEvent.click(screen.getByRole('button', GO));
    rerender(<MobileSession id="s2" data={DATA} back={() => {}} />);
    await tick(HOLD_MS + 10);
    expect(posted(hits)).toBe(false);
  });

  it('a new gate while an answer is held drops it and shows the new options', async () => {
    vi.useFakeTimers();
    let cur = view({ gate: GATE });
    const hits = stub({ '/station/phone.json': () => json(cur)(), '/answer': created });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('button', GO));
    cur = view({ gate: { ...GATE, since: T0 } });
    await tick(2000);
    expect(screen.getByRole('button', GO)).toBeTruthy();
    expect(pin().getAttribute('data-state')).toBeNull();
    await tick(HOLD_MS);
    expect(posted(hits)).toBe(false);
  });

  it('a double tap inside the hold posts once', async () => {
    vi.useFakeTimers();
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
    mount();
    await tick();
    const go = screen.getByRole('button', GO);
    fireEvent.click(go);
    fireEvent.click(go);
    await tick(HOLD_MS + 10);
    expect(sentAnswers(hits)).toHaveLength(1);
  });

  it('a gate past its time is handed back to the terminal, and the composer talks again', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: { ...GATE, until: T0 - 1000 } })), '/phone/say': created });
    mount();
    await waitFor(() => { if (!document.querySelector('[data-block="m-gate-pin"][data-state="gone"]')) throw new Error('no gone pin yet'); });
    expect(pin().textContent).toContain('hook 已把這題交回終端');
    expect(screen.queryByRole('button', GO)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await waitFor(() => expect(hits.some((h) => h.url === '/phone/say')).toBe(true));
    expect(posted(hits)).toBe(false);
  });

  it('the pin counts down on the station\'s clock (phone.json at): a phone an hour ahead still shows the options, and the composer answers', async () => {
    const at = T0 - 3600e3;
    const hits = stub({ '/station/phone.json': json(view({ at, gate: { ...GATE, since: at - 60e3, until: at + 98e3 } })), '/answer': created, '/phone/say': created });
    mount();
    await screen.findByRole('button', GO);
    expect(pin().getAttribute('data-state')).toBeNull();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    expect(sentAnswers(hits)).toEqual([{ [Q]: '下一句' }]);
    expect(hits.some((h) => h.url === '/phone/say')).toBe(false);
  });

  it('a two-question gate takes one pick per question, then sends both', async () => {
    vi.useFakeTimers();
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE2 })), '/answer': created });
    mount();
    await tick();
    const send = () => pin().querySelector('[data-action="send"]') as HTMLButtonElement;
    expect([send().textContent, send().disabled]).toEqual(['每一題都要有答案', true]);
    fireEvent.click(screen.getByRole('button', { name: 'a2' }));
    expect(screen.getByRole('button', { name: 'a2' }).getAttribute('aria-pressed')).toBe('true');
    expect(send().disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'b1' }));
    expect([send().textContent, send().disabled]).toEqual(['送出 2 個答案', false]);
    expect(posted(hits)).toBe(false);
    fireEvent.click(send());
    await tick(HOLD_MS + 10);
    expect(sentAnswers(hits)).toEqual([{ 'Q1？': 'a2', 'Q2？': 'b1' }]);
  });

  it('on a two-question gate the composer still says a line', async () => {
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE2 })), '/phone/say': created, '/answer': created });
    mount();
    await screen.findByRole('button', { name: 'a1' });
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await waitFor(() => expect(hits.some((h) => h.url === '/phone/say')).toBe(true));
    expect(posted(hits)).toBe(false);
  });

  it('a one-question multiSelect gate takes several picks, then one 送出 joined with ", "', async () => {
    vi.useFakeTimers();
    const hits = stub({ '/station/phone.json': json(view({ gate: MULTI })), '/answer': created });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('button', { name: 'x' }));
    fireEvent.click(screen.getByRole('button', { name: 'z' }));
    expect(screen.getByRole('button', { name: 'x' }).getAttribute('aria-pressed')).toBe('true');
    await tick(HOLD_MS + 10);
    expect(posted(hits)).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '送出答案' }));
    await tick(HOLD_MS + 10);
    expect(sentAnswers(hits)).toEqual([{ 'M？': 'x, z' }]);
  });

  it('keeps one composer while a gate comes and is answered', async () => {
    vi.useFakeTimers();
    let cur = view();
    stub({ '/station/phone.json': () => json(cur)(), '/answer': pending });
    mount();
    await tick();
    const n = () => document.querySelector('[data-block="m-detail-att"]')!.getAttribute('data-mount');
    const first = n();
    cur = view({ gate: GATE });
    await tick(2000);
    expect(screen.getByRole('button', GO)).toBeTruthy();
    expect(n()).toBe(first);
    fireEvent.click(screen.getByRole('button', GO));
    expect(n()).toBe(first);
  });

  it('a refused composer answer hands back false, so the composer keeps the words', async () => {
    stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': () => new Response('gone', { status: 409 }) });
    mount();
    await screen.findByRole('button', GO);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    media.results.length = 0;
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    await expect(media.results[0]).resolves.toBe(false);
  });

  it('the bar draws one rule and 44px icon buttons 8px apart', async () => {
    stub({ '/station/phone.json': json(view()) });
    mount();
    await screen.findByText('兩處一起改。');
    const bar = document.querySelector('[data-block="m-session-bar"]')!;
    expect(bar.className.split(' ')).toEqual(expect.arrayContaining(['border-t', '[&>form]:border-t-0']));
    expect(bar.querySelector('[data-action="remote"]')!.parentElement!.className.split(' ')).toContain('gap-2');
    for (const a of ['remote', 'files', 'stop']) expect(bar.querySelector('[data-action="' + a + '"]')!.className.split(' ')).toContain('m-icon-btn');
  });

  it('the icon row sits 8px under the chat log: the bar rule is 1px, so the row pads 8 (pt-2), not 4', async () => {
    stub({ '/station/phone.json': json(view()) });
    mount();
    await screen.findByText('兩處一起改。');
    const row = document.querySelector('[data-block="m-session-bar"] [data-action="remote"]')!.parentElement!;
    expect(row.className.split(' ')).toContain('pt-2');
    expect(row.className.split(' ')).not.toContain('pt-1');
  });

  it('an answer still out when the session ends stays ended once it lands: its 收到了 does not read phone.json again', async () => {
    vi.useFakeTimers();
    let cur: () => Response = json(view({ gate: GATE }));
    let land!: (r: Response) => void;
    const hits = stub({ '/station/phone.json': () => cur(), '/answer': () => new Promise<Response>((r) => { land = r; }) as unknown as Response });
    mount();
    await tick();
    fireEvent.click(screen.getByRole('button', GO));
    await tick(HOLD_MS);
    expect(posted(hits)).toBe(true);
    cur = () => new Response('no such session on this station', { status: 404 });
    await tick(2000);
    expect(screen.getByRole('heading', { name: '這個 session 已經結束了' })).toBeTruthy();
    const seen = phoneHits(hits);
    cur = json(view());
    land(created());
    await tick(4000);
    expect(screen.getByRole('heading', { name: '這個 session 已經結束了' })).toBeTruthy();
    expect(phoneHits(hits)).toBe(seen);
  });

  it('under StrictMode the dev double-mount leaves a held answer alone; a real unmount still drops it', async () => {
    vi.useFakeTimers();
    const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
    const strict = () => render(<StrictMode><MobileSession id="s1" data={DATA} back={() => {}} /></StrictMode>);
    const first = strict();
    await tick();
    fireEvent.click(screen.getByRole('button', GO));
    await tick(HOLD_MS + 10);
    expect(sentAnswers(hits)).toHaveLength(1);
    first.unmount();
    const second = strict();
    await tick();
    fireEvent.click(screen.getByRole('button', GO));
    second.unmount();
    await tick(HOLD_MS + 10);
    expect(sentAnswers(hits)).toHaveLength(1);
  });

  it('an ended session stays ended: phone.json is not read again', async () => {
    vi.useFakeTimers();
    let up = false;
    const hits = stub({ '/station/phone.json': () => (up ? json(view())() : new Response('no such session on this station', { status: 404 })) });
    mount();
    await tick();
    expect(screen.getByRole('heading', { name: '這個 session 已經結束了' })).toBeTruthy();
    up = true;
    await tick(4000);
    expect(screen.getByRole('heading', { name: '這個 session 已經結束了' })).toBeTruthy();
    expect(phoneHits(hits)).toBe(1);
  });
});

// A session on another computer (Mobile.tsx #/s/<id>?m=<machine>): scripts/station.js passes phone.json, /answer,
// /phone/say and /phone/attach on through /station/peer/<machine>/ (lib/peers.js FORWARD), with that computer's token.
describe('MobileSession on another computer', () => {
  const P = '/station/peer/lab-pc';
  const peer = () => render(<MobileSession id="s9" machine="lab-pc" data={DATA} back={() => {}} />);
  const plain = (t: string, status: number) => () => new Response(t, { status });

  it('reads, says, attaches and answers through /station/peer/<machine>/ without this station\'s nonce; stop and files are drawn, the /f/ report is not', async () => {
    const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9', gate: GATE })), [P + '/phone/attach']: created, [P + '/answer']: created });
    peer();
    const go = await screen.findByRole('button', GO);
    expect(hits[0].url).toBe(P + '/station/phone.json?id=s9');
    expect(document.querySelector('[data-block="m-session-head"]')!.textContent).toContain('lab-pc');
    const bar = document.querySelector('[data-block="m-session-bar"]')!;
    expect([Boolean(bar.querySelector('[data-action="stop"]')), Boolean(bar.querySelector('[data-action="files"]')), screen.queryByRole('link', { name: '看完整報告' })]).toEqual([true, true, null]);
    fireEvent.click(screen.getByRole('button', { name: '接上遠端：下一回合結束時改由手機接手' }));
    await waitFor(() => expect(hits.some((h) => h.url === P + '/phone/attach')).toBe(true));
    expect([bodyOf(hits, P + '/phone/attach').get('id'), bodyOf(hits, P + '/phone/attach').get('nonce')]).toEqual(['s9', null]);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(go);
    await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
    const b = bodyOf(hits, P + '/answer');
    expect([b.get('id'), b.get('nonce')]).toEqual(['s9', '']);
    expect(hits.filter((h) => !h.url.startsWith(P + '/'))).toEqual([]);
  });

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

  it('停止 goes to the other computer\'s /station/stop with the session and without this station\'s nonce', async () => {
    const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9' })), [P + '/station/stop']: json({ ok: true }) });
    peer();
    await screen.findByText('兩處一起改。');
    fireEvent.click(screen.getByRole('button', { name: IDLE }));
    expect(hits.some((h) => h.url === P + '/station/stop')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: ARMED }));
    await waitFor(() => expect(hits.some((h) => h.url === P + '/station/stop')).toBe(true));
    const b = bodyOf(hits, P + '/station/stop');
    expect([b.get('session'), b.get('nonce')]).toEqual(['s9', null]);
    expect(hits.some((h) => h.url === '/station/stop')).toBe(false);
    expect(await screen.findByRole('status')).toBeTruthy();
  });

  it('改過的檔 counts the other computer\'s changes for this session through its /station/files/tree, and opens the list', async () => {
    const entry = (path: string, kind: 'file' | 'dir') => ({ path, kind, status: kind === 'file' ? 'M' : null, add: kind === 'file' ? 1 : null, del: kind === 'file' ? 0 : null, claimedBy: null });
    const tree = { entries: [entry('lib', 'dir'), entry('lib/a.js', 'file'), entry('lib/b.js', 'file'), entry('lib/c.js', 'file')] };
    const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9' })), [P + '/station/files/tree']: json(tree) });
    peer();
    // 3, not the mocked useChanged's 2: the count is the other computer's, read through the prefix.
    const b = await screen.findByRole('button', { name: '改過的檔：3 個' });
    const asked = hits.find((h) => h.url.startsWith(P + '/station/files/tree'))!;
    const q = new URL(asked.url, 'http://x').searchParams;
    expect([q.get('project'), q.get('mode'), q.get('scope')]).toEqual([ROOT, 'changes', 'session:s9']);
    expect(hits.some((h) => h.url.startsWith('/station/files/'))).toBe(false);
    fireEvent.click(b);
    expect(document.querySelector('[data-block="m-files"]')!.getAttribute('data-project')).toBe(ROOT);
  });

  it('a peer files/tree read that fails hands the list the error state', async () => {
    stub({ [P + '/station/phone.json']: json(view({ id: 's9' })), [P + '/station/files/tree']: plain('cannot reach lab-pc', 502) });
    peer();
    const b = await screen.findByRole('button', { name: '改過的檔：— 個' });
    fireEvent.click(b);
    await waitFor(() => expect(document.querySelector('[data-block="m-files"]')!.getAttribute('data-error')).toBe('true'));
  });

  it('a peer phone.json with no root leaves 改過的檔 disabled and reads no tree', async () => {
    const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9', root: undefined })) });
    peer();
    await screen.findByText('兩處一起改。');
    expect((screen.getByRole('button', { name: '改過的檔：— 個' }) as HTMLButtonElement).disabled).toBe(true);
    expect(hits.some((h) => h.url.includes('/station/files/tree'))).toBe(false);
  });

  it.each([[502, 'lab-pc refused', '測站沒停下它（502）'], [409, 'that session is not running (ended)', '這個 session 已經沒在跑了']])('a peer stop answered %i shows its reason under the bar and keeps the session', async (status, why, said) => {
    stub({ [P + '/station/phone.json']: json(view({ id: 's9' })), [P + '/station/stop']: plain(why, status) });
    peer();
    await screen.findByText('兩處一起改。');
    fireEvent.click(screen.getByRole('button', { name: IDLE }));
    fireEvent.click(screen.getByRole('button', { name: ARMED }));
    expect((await screen.findByRole('alert')).textContent).toContain(said);
    expect(screen.queryByRole('status')).toBeNull();
  });
});

// station-113: once the phone has attached, 交還電腦 hands the session back through POST /phone/detach (scripts/station.js).
describe('MobileSession 交還電腦', () => {
  const BACK = /交還電腦/;
  const done = () => new Response('detached\n', { status: 200 });

  it('an attached session shows 交還電腦 as a 44px icon button; a press posts /phone/detach with root, id and the nonce, then reads phone.json again', async () => {
    let cur = view({ attached: true });
    const hits = stub({ '/station/phone.json': () => json(cur)(), '/phone/detach': done });
    mount();
    const b = await screen.findByRole('button', { name: BACK });
    expect([b.getAttribute('title'), b.getAttribute('data-action')]).toEqual(['交還電腦', 'detach']);
    expect(b.className.split(' ')).toContain('m-icon-btn');
    expect(b.parentElement!.className.split(' ')).toContain('gap-2');
    cur = view();
    fireEvent.click(b);
    await waitFor(() => expect(hits.some((h) => h.url === '/phone/detach')).toBe(true));
    const f = bodyOf(hits, '/phone/detach');
    expect([f.get('root'), f.get('id'), f.get('nonce')]).toEqual([ROOT, 's1', 'n1']);
    expect(await screen.findByRole('button', { name: '接上遠端：下一回合結束時改由手機接手' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: BACK })).toBeNull();
    expect(phoneHits(hits)).toBe(2);
  });

  it('a session the phone has not attached draws no 交還電腦', async () => {
    stub({ '/station/phone.json': json(view()) });
    mount();
    await screen.findByText('兩處一起改。');
    expect(screen.queryByRole('button', { name: BACK })).toBeNull();
    expect(document.querySelector('[data-action="detach"]')).toBeNull();
  });

  it('a refused 交還電腦 says why under the bar, in Chinese', async () => {
    stub({ '/station/phone.json': json(view({ attached: true })), '/phone/detach': () => new Response('no such session on this station', { status: 404 }) });
    mount();
    fireEvent.click(await screen.findByRole('button', { name: BACK }));
    const a = await screen.findByRole('alert');
    expect(a.textContent).toContain('測站沒收下（404）');
    expect(document.querySelector('[data-block="m-session-bar"]')!.contains(a)).toBe(true);
  });

  it('on another computer 交還電腦 posts that computer\'s /phone/detach without this station\'s nonce', async () => {
    const P = '/station/peer/lab-pc';
    const hits = stub({ [P + '/station/phone.json']: json(view({ id: 's9', attached: true })), [P + '/phone/detach']: done });
    render(<MobileSession id="s9" machine="lab-pc" data={DATA} back={() => {}} />);
    fireEvent.click(await screen.findByRole('button', { name: BACK }));
    await waitFor(() => expect(hits.some((h) => h.url === P + '/phone/detach')).toBe(true));
    const f = bodyOf(hits, P + '/phone/detach');
    expect([f.get('id'), f.get('nonce')]).toEqual(['s9', null]);
    expect(hits.some((h) => h.url === '/phone/detach')).toBe(false);
  });
});
