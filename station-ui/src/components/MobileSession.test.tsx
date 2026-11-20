import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StationData } from '@/lib/route';
import { MobileSession, itemsOf, posOf, sayWhy, toolSum } from './MobileSession';
import type { Line } from './MobileSession';

vi.mock('@/components/MobileMedia', () => ({
  Composer: (p: { sessionId: string; onSend(text: string): unknown }) => <form data-block="m-detail-att" data-session={p.sessionId}><button type="button" onClick={() => void p.onSend('下一句')}>送出下一句</button></form>,
}));
vi.mock('@/components/MobileFiles', () => ({
  useChanged: () => ({ files: [{ path: 'lib/a.js' }, { path: 'lib/b.js' }], error: false, retry: () => {} }),
  MobileFiles: (p: { project: string; onBack(): void }) => <section data-block="m-files" data-project={p.project}><button type="button" onClick={p.onBack}>回 session</button></section>,
}));

const T0 = Date.now();
const ROOT = 'F:\\ymlab\\fankeel';
const TASK = 'lib/handoff.js 計畫檔名';
const CHAT: Line[] = [
  { role: 'desktop', text: 'group handoff 的檔名要帶計畫 stem', at: T0 }, { role: 'assistant', text: '好，先看 fileFor。', at: T0 },
  { role: 'tool', tool: 'Read', label: 'lib/handoff.js', at: T0 }, { role: 'tool-end', at: T0 }, { role: 'tool', tool: 'Read', label: 'lib/render.js', at: T0 },
  { role: 'tool', tool: 'Grep', label: 'handoffPath', at: T0 }, { role: 'assistant', text: '兩處一起改。', at: T0 },
];
export const view = (more: object = {}) => ({ id: 's1', root: ROOT, task: TASK, stage: 'build', route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], state: 'running', attached: false, gate: null, chat: CHAT, ...more });
export const DATA = { sessions: [{ id: 's1', pkey: ROOT, root: ROOT, task: TASK }], nonce: 'n1' } as unknown as StationData;
type Hit = { url: string; init?: RequestInit };
export function stub(routes: Record<string, () => Response>) {
  const hits: Hit[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    hits.push({ url, init });
    const key = Object.keys(routes).find((k) => url.startsWith(k));
    return key ? routes[key]() : new Response('no route', { status: 404 });
  }));
  return hits;
}
export const json = (v: unknown, status = 200) => () => new Response(JSON.stringify(v), { status });
export const bodyOf = (hits: Hit[], url: string) => new URLSearchParams(hits.find((h) => h.url === url)!.init!.body as URLSearchParams);
const mount = (back = () => {}) => render(<MobileSession id="s1" data={DATA} back={back} />);

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('MobileSession helpers', () => {
  it('groups tools, sums their names, says the position and the refusal', () => {
    expect(itemsOf(CHAT).map((i) => i.kind)).toEqual(['say', 'say', 'tools', 'say']);
    expect(toolSum(['Read', 'Read', 'Grep'])).toBe('Read ×2 · Grep');
    expect([posOf('build', view().route), posOf('', [])]).toEqual(['build 4/7', '—']);
    expect(sayWhy(0, 'network')).toContain('送不到電腦');
    expect(sayWhy(409, 'the phone has not attached this session')).toContain('接上遠端');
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
    expect((await screen.findByRole('alert')).textContent).toContain('接上遠端');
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
});
