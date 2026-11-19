import { StrictMode } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { HOLD_MS } from '@/lib/answer.js';
import overview from '../../../lib/overview-fields.json';
import type { StationData } from '@/lib/route';
import { FIELDS, Mobile, answersOf, clashOf, clashesOf, codeIn, deviceName, kilo, kpisOf, leftOf, leftWords, outWords, paceOf, panelOf, progressOf, quotaLeft, sayRefusal, stageMedians, stopSession, stopWhy, tabOf } from './Mobile';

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
const sheet = () => document.querySelector('[data-block="m-gate-sheet"]') as HTMLElement | null;
const card = () => document.querySelector('[data-gate="' + GATE.id + '"]') as HTMLElement;
const pass = async (ms: number) => { await act(() => vi.advanceTimersByTimeAsync(ms)); await act(() => vi.advanceTimersByTimeAsync(10)); };
const bodyOf = (hits: Hit[]) => new URLSearchParams(hits.find((h) => h.url === '/answer')!.init!.body as URLSearchParams);
const openSheet = async () => fireEvent.click(await screen.findByRole('button', { name: '打開關卡：TODO 全表盤點' }));
async function sendGoToPlan() {
  await openSheet();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  fireEvent.click(within(sheet()!).getByRole('button', { name: '送出「Go to Plan」' }));
}
const hash = (h: string) => act(() => { window.location.hash = h; window.dispatchEvent(new HashChangeEvent('hashchange')); });
// The overview repeats the gate's question and the picked session's name, so list assertions read their own block.
const inGates = () => within(document.querySelector('[data-block="m-gates"]') as HTMLElement);
const inSessions = () => within(document.querySelector('[data-block="m-sessions"]') as HTMLElement);

beforeEach(() => { window.location.hash = ''; document.documentElement.classList.remove('dark'); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('Mobile helpers', () => {
  it('seconds left, wait words, tabs, answersOf', () => {
    expect([leftOf(T0 + 98_400, T0), leftOf(T0 - 5, T0)]).toEqual([98, 0]);
    expect(['', '#/ask', '#/rc', '#/done', '#/pair/AB12CD34'].map(tabOf)).toEqual(['home', 'ask', 'rc', 'done', 'home']);
    const qs = [{ question: 'a', options: [] }, { question: 'b', options: [], multiSelect: true }];
    expect(answersOf(qs, { 0: ['x'], 1: ['p', 'q'] }, { 0: ' 自己寫 ', 1: 'r' })).toEqual({ a: '自己寫', b: 'p, q, r' });
    expect([answersOf(qs, { 0: ['x'] }, {}), answersOf([], {}, {})]).toEqual([null, null]);
  });
});

describe('Mobile — F10 手機回 gate', () => {
  it('the answer-window countdown reads seconds below 100, then minutes, then hours', async () => {
    expect([99, 100, 720, 5999, 6000, 85_626].map(leftWords)).toEqual(['99 秒', '1 分', '12 分', '99 分', '1 時', '23 時']);
    stub({ '/station/mobile.json': json(model({ gates: [{ ...GATE, until: T0 + 85_626e3 }] })) });
    mount();
    await inGates().findByText(Q);
    expect(card().textContent).toContain('還 23 時 可以從手機答');
  });
  it('draws the gate card and the 等你 tab count', async () => {
    stub({ '/station/mobile.json': json(model()) });
    mount();
    await inGates().findByText(Q);
    expect(within(card()).getByText('3 個選項：再改設計 · Go to Plan (Recommended) · 收工')).toBeTruthy();
    expect(card().textContent).toContain('還 98 秒 可以從手機答');
    expect(card().textContent).toContain('等 4 分');
    expect(screen.getByRole('link', { name: '等你：1 個關卡' }).getAttribute('href')).toBe('#/ask');
  });
  it('open-gate puts the recommended option first and checked; answer marks the card 已送出 and posts after HOLD_MS', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/answer': text('', 201) });
    mount();
    await openSheet();
    const radios = within(sheet()!).getAllByRole('radio') as HTMLInputElement[];
    expect(radios.map((r) => r.value)).toEqual(['Go to Plan (Recommended)', '再改設計', '收工']);
    expect(radios[0].checked).toBe(true);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(within(sheet()!).getByRole('button', { name: '送出「Go to Plan」' }));
    expect(card().getAttribute('data-gate-state')).toBe('sent');
    expect(card().textContent).toContain('已送出「Go to Plan」');
    expect(card().textContent).toContain('5 秒內可以復原');
    expect(hits.some((h) => h.url === '/answer')).toBe(false);
    await pass(HOLD_MS);
    expect(JSON.parse(bodyOf(hits).get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)' });
    expect(card().textContent).toContain('session 收到了，正從下一站接著跑。');
  });
  it('a sent answer carries root, id and the page nonce, refreshes the list and calls reload', async () => {
    const reload = vi.fn();
    const hits = stub({ '/station/mobile.json': json(model()), '/answer': text('', 201) });
    mount(reload, { sessions: [], nonce: 'n0nce' });
    await sendGoToPlan();
    const before = hits.filter((h) => h.url === '/station/mobile.json').length;
    await pass(HOLD_MS);
    const body = bodyOf(hits);
    expect([body.get('nonce'), body.get('root'), body.get('id')]).toEqual(['n0nce', GATE.root, GATE.id]);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(hits.filter((h) => h.url === '/station/mobile.json').length).toBe(before + 1);
  });
  it('while held the card drops out of the 等你 count', async () => {
    stub({ '/station/mobile.json': json(model()), '/answer': text('', 201) });
    mount();
    await sendGoToPlan();
    expect(screen.queryByRole('link', { name: '等你：1 個關卡' })).toBeNull();
    expect(document.querySelector('#m-gates-h')!.parentElement!.textContent).toContain('0 個關卡');
  });
  it('picking another option renames the send button and sends that option', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/answer': text('', 201) });
    mount();
    await openSheet();
    fireEvent.click(within(sheet()!).getByRole('radio', { name: /再改設計/ }));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(within(sheet()!).getByRole('button', { name: '送出「再改設計」' }));
    await pass(HOLD_MS);
    expect(JSON.parse(bodyOf(hits).get('answers')!)).toEqual({ [Q]: '再改設計' });
  });
  it('a typed answer wins over the picked option', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/answer': text('', 201) });
    mount();
    await openSheet();
    fireEvent.change(within(sheet()!).getByRole('textbox', { name: '自己寫答案：' + Q }), { target: { value: ' 先改 X ' } });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(within(sheet()!).getByRole('button', { name: '送出「先改 X」' }));
    await pass(HOLD_MS);
    expect(JSON.parse(bodyOf(hits).get('answers')!)).toEqual({ [Q]: '先改 X' });
  });
  it('undo inside the hold sends nothing and reopens the sheet', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/answer': text('', 201) });
    mount();
    await sendGoToPlan();
    fireEvent.click(within(card()).getByRole('button', { name: '復原' }));
    await pass(HOLD_MS);
    expect(hits.some((h) => h.url === '/answer')).toBe(false);
    expect(sheet()).not.toBeNull();
    expect(card().getAttribute('data-gate-state')).toBeNull();
  });
  it('a 409 reopens the sheet with the reason, and the card is not marked sent', async () => {
    stub({ '/station/mobile.json': json(model()), '/answer': text('no pending gate', 409) });
    mount();
    await sendGoToPlan();
    await pass(HOLD_MS);
    expect(within(sheet()!).getByRole('alert').textContent).toContain('沒送到：這個關卡已經不在等了（no pending gate）');
    expect(card().getAttribute('data-gate-state')).toBeNull();
  });
  it('a refused answer reopens the sheet with what was typed still there', async () => {
    stub({ '/station/mobile.json': json(model()), '/answer': text('', 500) });
    mount();
    await openSheet();
    fireEvent.change(within(sheet()!).getByRole('textbox', { name: '自己寫答案：' + Q }), { target: { value: '先改 X' } });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(within(sheet()!).getByRole('button', { name: '送出「先改 X」' }));
    await pass(HOLD_MS);
    expect((within(sheet()!).getByRole('textbox') as HTMLTextAreaElement).value).toBe('先改 X');
    expect(within(sheet()!).getByRole('alert').textContent).toContain('station 回了 500');
  });
  it('close-sheet and Escape close the sheet without sending', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/answer': text('', 201) });
    mount();
    await openSheet();
    fireEvent.click(within(sheet()!).getByRole('button', { name: '關閉，不送出' }));
    expect(sheet()).toBeNull();
    await openSheet();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    expect(sheet()).toBeNull();
    expect(hits.some((h) => h.url === '/answer')).toBe(false);
    expect(card().getAttribute('data-gate-state')).toBeNull();
  });
  it('a gate with two questions needs both answered; a multi-select joins its ticks', async () => {
    const two = { ...GATE, questions: [
      { question: '先做哪個？', options: [{ label: 'A' }, { label: 'B' }] },
      { question: '帶哪些？', multiSelect: true, options: [{ label: 'C' }, { label: 'D' }] },
    ] };
    const hits = stub({ '/station/mobile.json': json(model({ gates: [two] })), '/answer': text('', 201) });
    mount();
    await screen.findByText('2 個問題要答：先做哪個？');
    expect(card().textContent).toContain('2 題，每題選一個');
    await openSheet();
    const send = () => within(sheet()!).getByRole('button', { name: /^送出|每一題/ }) as HTMLButtonElement;
    expect([send().disabled, send().textContent]).toEqual([true, '每一題都要有答案']);
    fireEvent.click(within(sheet()!).getByRole('radio', { name: 'A' }));
    fireEvent.click(within(sheet()!).getByRole('checkbox', { name: 'C' }));
    fireEvent.click(within(sheet()!).getByRole('checkbox', { name: 'D' }));
    fireEvent.click(within(sheet()!).getByRole('checkbox', { name: 'C' }));
    expect([send().disabled, send().textContent]).toEqual([false, '送出 2 個答案']);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(send());
    expect(card().textContent).toContain('已送出「2 個答案」');
    await pass(HOLD_MS);
    expect(JSON.parse(bodyOf(hits).get('answers')!)).toEqual({ '先做哪個？': 'A', '帶哪些？': 'D' });
  });
  it('a long question folds to four lines and expand-q opens it', async () => {
    const long = '這是一個很長的問題：'.repeat(12);
    stub({ '/station/mobile.json': json(model({ gates: [{ ...GATE, questions: [{ ...GATE.questions[0], question: long }] }] })) });
    mount();
    const more = await screen.findByRole('button', { name: '看完整題目' });
    const h3 = card().querySelector('h3')!;
    expect([more.getAttribute('aria-expanded'), more.getAttribute('aria-controls'), h3.hasAttribute('data-open')]).toEqual(['false', h3.id, false]);
    fireEvent.click(more);
    expect([more.getAttribute('aria-expanded'), more.textContent, h3.hasAttribute('data-open')]).toEqual(['true', '收起題目', true]);
    fireEvent.click(more);
    expect(h3.hasAttribute('data-open')).toBe(false);
    expect(screen.queryByRole('button', { name: '看完整題目' })).not.toBeNull();
  });
  it('a gate past its time is 交回終端 and its open-gate is off', async () => {
    stub({ '/station/mobile.json': json(model({ gates: [{ ...GATE, until: T0 - 1000 }] })) });
    mount();
    await screen.findByText('交回終端');
    const open = card().querySelector('[data-action="open-gate"]') as HTMLButtonElement;
    // aria-disabled, not disabled: a disabled button takes no focus, so a keyboard never reaches the reason it describes.
    expect([open.disabled, open.getAttribute('aria-disabled')]).toEqual([false, 'true']);
    fireEvent.click(open);
    expect(document.querySelector('[data-block="m-gate-sheet"]')).toBeNull();
    expect(document.getElementById(open.getAttribute('aria-describedby')!)!.textContent).toBe('hook 已把這題交回終端，要在電腦上答。');
  });

  it("close-sheet and Escape hand focus back to the card's open-gate", async () => {
    stub({ '/station/mobile.json': json(model()) });
    mount();
    const opener = await screen.findByRole('button', { name: '打開關卡：TODO 全表盤點' });
    opener.focus();
    fireEvent.click(opener);
    // jsdom does not move focus into the drawer, so it is put there by hand.
    const x = within(sheet()!).getByRole('button', { name: '關閉，不送出' });
    x.focus();
    fireEvent.click(x);
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(document.activeElement).toBe(card().querySelector('[data-action="open-gate"]'));
    fireEvent.click(card().querySelector('[data-action="open-gate"]')!);
    within(sheet()!).getAllByRole('radio')[0].focus();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(sheet()).toBeNull();
    expect(document.activeElement).toBe(card().querySelector('[data-action="open-gate"]'));
  });
  it("after a send the sent card's heading takes focus", async () => {
    stub({ '/station/mobile.json': json(model()), '/answer': text('', 201) });
    mount();
    await sendGoToPlan();
    await pass(20);
    const h3 = card().querySelector('h3')!;
    expect([h3.tabIndex, document.activeElement]).toEqual([-1, h3]);
  });
  it('the sent card stays after the gate leaves mobile.json', async () => {
    let answered = false;
    const hits = stub({ '/station/mobile.json': () => json(model(answered ? { gates: [] } : {}))(), '/answer': () => { answered = true; return text('', 201)(); } });
    mount();
    await sendGoToPlan();
    await pass(HOLD_MS);
    expect(answered).toBe(true);
    expect(hits.filter((h) => h.url === '/station/mobile.json').length).toBe(2);
    expect(card().getAttribute('data-gate-state')).toBe('sent');
    expect(card().textContent).toContain('session 收到了，正從下一站接著跑。');
    expect(document.querySelector('#m-gates-h')!.parentElement!.textContent).toContain('0 個關卡');
  });
  it('opening another gate clears a delivered card', async () => {
    const other = { ...GATE, id: 'g2', task: '別的任務' };
    let answered = false;
    stub({ '/station/mobile.json': () => json(model({ gates: answered ? [other] : [GATE, other] }))(), '/answer': () => { answered = true; return text('', 201)(); } });
    mount();
    await sendGoToPlan();
    await pass(HOLD_MS);
    expect(card().getAttribute('data-gate-state')).toBe('sent');
    fireEvent.click(screen.getByRole('button', { name: '打開關卡：別的任務' }));
    expect(card()).toBeNull();
  });
  it("a new gate from the same session is not drawn as the old one's sent card", async () => {
    let answered = false;
    stub({ '/station/mobile.json': () => json(model({ gates: [answered ? { ...GATE, since: T0 } : GATE] }))(), '/answer': () => { answered = true; return text('', 201)(); } });
    mount();
    await sendGoToPlan();
    await pass(HOLD_MS);
    expect(card().getAttribute('data-gate-state')).toBeNull();
    expect(screen.getByRole('link', { name: '等你：1 個關卡' })).toBeTruthy();
  });
  it('a plain close forgets what was picked and typed; reopening starts fresh', async () => {
    stub({ '/station/mobile.json': json(model()) });
    mount();
    const closers = [
      () => fireEvent.click(within(sheet()!).getByRole('button', { name: '關閉，不送出' })),
      () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' }),
    ];
    for (const close of closers) {
      await openSheet();
      fireEvent.click(within(sheet()!).getByRole('radio', { name: /再改設計/ }));
      fireEvent.change(within(sheet()!).getByRole('textbox'), { target: { value: '先改 X' } });
      close();
      expect(sheet()).toBeNull();
      await openSheet();
      expect((within(sheet()!).getByRole('textbox') as HTMLTextAreaElement).value).toBe('');
      expect((within(sheet()!).getByRole('radio', { name: /Go to Plan/ }) as HTMLInputElement).checked).toBe(true);
      fireEvent.click(within(sheet()!).getByRole('button', { name: '關閉，不送出' }));
    }
  });
  it('undo reopens the sheet with what was typed still there', async () => {
    stub({ '/station/mobile.json': json(model()), '/answer': text('', 201) });
    mount();
    await openSheet();
    fireEvent.change(within(sheet()!).getByRole('textbox'), { target: { value: '先改 X' } });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(within(sheet()!).getByRole('button', { name: '送出「先改 X」' }));
    fireEvent.click(within(card()).getByRole('button', { name: '復原' }));
    expect((within(sheet()!).getByRole('textbox') as HTMLTextAreaElement).value).toBe('先改 X');
  });
  it('undo after the hold ran out says it is too late', async () => {
    stub({ '/station/mobile.json': json(model()), '/answer': () => new Promise<Response>(() => {}) });
    mount();
    await sendGoToPlan();
    await pass(HOLD_MS);
    fireEvent.click(within(card()).getByRole('button', { name: '復原' }));
    expect(within(card()).getByRole('status').textContent).toContain('來不及復原');
    expect(within(card()).queryByRole('button', { name: '復原' })).toBeNull();
    expect(sheet()).toBeNull();
  });
  it('once the clock passes the hold while the answer is still in flight, the card says it is too late, not delivered', async () => {
    stub({ '/station/mobile.json': json(model()), '/answer': () => new Promise<Response>(() => {}) });
    const page = (now: number) => <Mobile data={null} load={LOAD} now={now} reload={() => {}} />;
    const { rerender } = render(page(T0));
    await openSheet();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    fireEvent.click(within(sheet()!).getByRole('button', { name: '送出「Go to Plan」' }));
    rerender(page(Date.now()));
    await pass(HOLD_MS);
    rerender(page(Date.now()));
    const said = within(card()).getByRole('status').textContent!;
    expect(said).toContain('來不及復原，答案已經在送了。');
    expect(said).not.toContain('session 收到了');
    expect(within(card()).queryByRole('button', { name: '復原' })).toBeNull();
  });
  it('a sent card superseded by a newer gate of the same session is not drawn again when that gate goes', async () => {
    let stage = 0;
    const gates = () => (stage === 0 ? [GATE] : stage === 1 ? [{ ...GATE, since: T0 }] : []);
    stub({ '/station/mobile.json': () => json(model({ gates: gates() }))(), '/answer': () => { stage = 1; return text('', 201)(); } });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    mount();
    await act(() => vi.advanceTimersByTimeAsync(10));
    fireEvent.click(screen.getByRole('button', { name: '打開關卡：TODO 全表盤點' }));
    fireEvent.click(within(sheet()!).getByRole('button', { name: '送出「Go to Plan」' }));
    await pass(HOLD_MS);
    expect(stage).toBe(1);
    expect(card().getAttribute('data-gate-state')).toBeNull();
    stage = 2;
    await pass(5000);
    expect(card()).toBeNull();
    expect(document.querySelector('[data-block="m-gates"]')!.textContent).not.toContain('已送出');
  });
  it('a newer gate of the same session arriving inside the hold cancels the held answer', async () => {
    let newer = false;
    const hits = stub({ '/station/mobile.json': () => json(model({ gates: [newer ? { ...GATE, since: T0 } : GATE] }))(), '/answer': text('', 400) });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    mount();
    await act(() => vi.advanceTimersByTimeAsync(10));
    fireEvent.click(screen.getByRole('button', { name: '打開關卡：TODO 全表盤點' }));
    fireEvent.click(within(sheet()!).getByRole('button', { name: '送出「Go to Plan」' }));
    newer = true;
    // The 5 s poll lands at 5000, the hold would fire at 5010.
    await act(() => vi.advanceTimersByTimeAsync(4991));
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(card().getAttribute('data-gate-state')).toBeNull();
    await pass(HOLD_MS);
    expect(hits.some((h) => h.url === '/answer')).toBe(false);
    expect(sheet()).toBeNull();
  });
});

describe('Mobile — list, errors, tabs', () => {
  it('lists open sessions under 進度, picks one for the overview, and folds past eight', async () => {
    const many = Array.from({ length: 9 }, (_, i) => row('s' + i, '第 ' + i + ' 個', i === 0 ? 'idle' : 'running'));
    stub({ '/station/mobile.json': json(model({ gates: [], tasks: many })) });
    window.location.hash = '#/progress';
    mount();
    await inSessions().findByText('第 0 個');
    expect(document.querySelectorAll('[data-action="show-overview"]')).toHaveLength(8);
    expect(document.querySelector('[data-state="idle"]')!.textContent).toBe('停下來');
    fireEvent.click(screen.getByRole('button', { name: /第 3 個/ }));
    expect(screen.getByRole('button', { name: /第 3 個/ }).getAttribute('aria-current')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: '再顯示 1 個' }));
    expect(document.querySelectorAll('[data-action="show-overview"]')).toHaveLength(9);
    expect(screen.getByRole('button', { name: '只看前 8 個' }).getAttribute('aria-expanded')).toBe('true');
    await hash('#/');
    expect(screen.getByText('沒有在等你答的關卡。')).toBeTruthy();
    expect(screen.getByRole('link', { name: '看 9 個開著的 session' }).getAttribute('href')).toBe('#/progress');
  });
  it('with 11 waiting gates only 3 cards show; 再顯示 8 張 opens the rest and 收起 folds them again', async () => {
    const gates = Array.from({ length: 11 }, (_, i) => ({ ...GATE, id: 'g' + i, task: '關卡' + i }));
    stub({ '/station/mobile.json': json(model({ gates })) });
    mount();
    await screen.findAllByText(Q);
    const cards = () => document.querySelectorAll('[data-block="m-gates"] article[data-gate]');
    expect(cards()).toHaveLength(3);
    const more = screen.getByRole('button', { name: '再顯示 8 張' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    expect(css).toMatch(/\.m-more[^}]*min-block-size: 44px/);
    fireEvent.click(more);
    expect(cards()).toHaveLength(11);
    const fold = screen.getByRole('button', { name: '收起' });
    expect(fold.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(fold);
    expect(cards()).toHaveLength(3);
  });
  it('the options line wraps to two lines instead of one ellipsis line', () => {
    expect(css).toMatch(/\.m-card-opts\s*\{[^}]*-webkit-line-clamp: 2/);
    expect(css).not.toMatch(/\.m-card-opts[^{]*\{[^}]*white-space: nowrap/);
  });
  it('the session at the gate is picked first; stopped sessions with a gate come first and read 等你', async () => {
    stub({ '/station/mobile.json': json(model({ gates: [GATE, { ...GATE, id: 'st1', task: '停著等你' }], stopped: [row('st1', '停著等你', 'gate', { gate: true })] })) });
    window.location.hash = '#/progress';
    mount();
    await screen.findAllByText(Q);
    const names = [...document.querySelectorAll('[data-action="show-overview"] .m-row-name')].map((n) => n.textContent);
    expect(names).toEqual(['停著等你', 'TODO 全表盤點', '合成聲音資料']);
    const states = [...document.querySelectorAll('[data-action="show-overview"] .m-state')].map((n) => n.textContent);
    expect(states).toEqual(['等你', '等你', '在跑']);
    const first = document.querySelector('[data-action="show-overview"]')!;
    expect([first.getAttribute('aria-current'), first.textContent!.includes('總覽中')]).toEqual(['true', true]);
    expect(document.querySelectorAll('[data-action="show-overview"][aria-current]')).toHaveLength(1);
  });
  it('nothing open: both lists say so and there is no link to zero sessions', async () => {
    stub({ '/station/mobile.json': json(model({ gates: [], tasks: [] })) });
    mount();
    await screen.findByText('沒有在等你答的關卡。');
    expect(screen.queryByRole('link', { name: /個開著的 session/ })).toBeNull();
    expect(screen.getByRole('link', { name: '等你' }).querySelector('.m-tab-n')).toBeNull();
    await hash('#/progress');
    expect(screen.getByText(/^電腦上沒有開著的 session。/)).toBeTruthy();
  });
  it('while the first read is out: busy, and no section claims to be empty', async () => {
    stub({ '/station/mobile.json': () => new Promise<Response>(() => {}) });
    mount();
    const gates = document.querySelector('[data-block="m-gates"]')!;
    expect(gates.getAttribute('aria-busy')).toBe('true');
    expect(gates.textContent).toContain('讀取中…');
    expect(screen.queryByText('沒有在等你答的關卡。')).toBeNull();
    await hash('#/progress');
    const sessions = document.querySelector('[data-block="m-sessions"]')!;
    expect(sessions.getAttribute('aria-busy')).toBe('true');
    expect(sessions.textContent).not.toContain('沒有開著的 session');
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
    expect(card()).toBeTruthy();
    expect(document.querySelector('.m-live-dot[data-off]')).not.toBeNull();
    down = false;
    fireEvent.click(within(alert).getByRole('button', { name: '重新連線' }));
    await act(async () => {});
    expect(hits.filter((h) => h.url === '/station/mobile.json')).toHaveLength(3);
    expect(inGates().queryByRole('alert')).toBeNull();
    expect(document.querySelector('[data-block="m-topbar"]')!.textContent).toContain('電腦連著');
  });
  it('遠端 and 完成 while the first read is out: 讀取中…, and neither claims to be empty', async () => {
    stub({ '/station/mobile.json': () => new Promise<Response>(() => {}) });
    window.location.hash = '#/rc';
    mount();
    const rc = document.querySelector('[data-block="m-rc"]')!;
    expect(rc.textContent).toContain('讀取中…');
    expect(rc.textContent).not.toMatch(/沒有開過|0 個連著/);
    await hash('#/done');
    const done = document.querySelector('[data-block="m-done"]')!;
    expect(done.textContent).toContain('讀取中…');
    expect(done.textContent).not.toMatch(/沒有完成的|0 筆/);
  });
  it('遠端 and 完成 on a 500 say when, on a 401 say to pair, and neither claims to be empty', async () => {
    stub({ '/station/mobile.json': text('boom', 500) });
    window.location.hash = '#/rc';
    const { unmount } = mount();
    expect((await screen.findByRole('alert')).textContent).toContain('連不到電腦：station 上次回應在 —。');
    expect(document.querySelector('[data-block="m-rc"]')!.textContent).not.toMatch(/沒有開過|0 個連著/);
    await hash('#/done');
    expect((await screen.findByRole('alert')).textContent).toContain('上次回應在');
    expect(document.querySelector('[data-block="m-done"]')!.textContent).not.toMatch(/沒有完成的|0 筆/);
    unmount();
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    mount();
    expect((await screen.findByRole('alert')).textContent).toContain('這支手機還沒配對');
    await hash('#/rc');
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
  it('empty 完成 and 遠端 tabs say so', async () => {
    stub({ '/station/mobile.json': json(model({ done: [] })) });
    window.location.hash = '#/done';
    mount();
    await screen.findByText('48 小時內沒有完成的');
    await hash('#/rc');
    expect(screen.getByText('沒有開過 Remote Control 的 session')).toBeTruthy();
  });
  it('a hashchange switches the tab, its title and the sections', async () => {
    stub({ '/station/mobile.json': json(model({ rc: { live: [{ id: 'r1', task: '連著的', name: '', machine: 'sh-pro6000' }], ended: [{ id: 'r2', task: '', name: '舊的', machine: 'sh-pro6000' }] } })) });
    mount();
    await inGates().findByText(Q);
    expect(screen.getByRole('link', { name: '現在' }).getAttribute('aria-current')).toBe('page');
    await hash('#/ask');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('等你');
    expect(screen.getByRole('link', { name: '等你：1 個關卡' }).getAttribute('aria-current')).toBe('page');
    expect([!!document.querySelector('[data-block="m-gates"]'), !!document.querySelector('[data-block="m-sessions"]')]).toEqual([true, false]);
    await hash('#/rc');
    const rc = document.querySelector('[data-block="m-rc"]')!;
    expect(rc.textContent).toMatch(/連著的[\s\S]*連著[\s\S]*舊的[\s\S]*已結束/);
    expect(document.querySelector('[data-block="m-gates"]')).toBeNull();
    await hash('#/progress');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('現在');
    expect(document.querySelector('[data-block="m-sessions"]')).not.toBeNull();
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
  it('phone and sheet are 412px wide at most; the tab bar is four columns', () => {
    expect(block('.m-phone')).toMatch(/max-inline-size:\s*412px/);
    expect(block('.m-sheet')).toMatch(/max-inline-size:\s*412px/);
    expect(block('.m-tabs')).toMatch(/grid-template-columns:\s*repeat\(4,/);
  });
  it('every tap target class is at least 44px tall', () => {
    for (const sel of ['.m-btn', '.m-send', '.m-own', ':is(.m-phone, .m-sheet) .sd-link', ':is(.m-phone, .m-sheet) .sd-opt']) expect(block(sel), sel).toMatch(/min-block-size:\s*44px/);
    expect(block('.m-icon-btn')).toMatch(/inline-size:\s*44px;\s*block-size:\s*44px/);
    for (const sel of ['.m-tab', '.m-row']) expect(block(sel), sel).toMatch(/min-block-size:\s*56px/);
  });
  it('the option input is a 44px box with its 20px mark inside, and the seg tabs sit 8px apart (todo station-ui-9, station-ui-4)', () => {
    const input = block(':is(.m-phone, .m-sheet) .sd-opt input');
    expect(input).toMatch(/appearance:\s*none/);
    expect(input).toMatch(/inline-size:\s*44px;\s*block-size:\s*44px/);
    expect(input).not.toMatch(/inline-size:\s*20px/);
    expect(block(':is(.m-phone, .m-sheet) .sd-opt input::before')).toMatch(/inline-size:\s*20px;\s*block-size:\s*20px/);
    expect(block(':is(.m-phone, .m-sheet) .sd-opt input[type="radio"]::before')).toMatch(/border-radius:\s*999px/);
    expect(block(':is(.m-phone, .m-sheet) .sd-opt input:checked::before')).toMatch(/border-color:\s*var\(--primary\)/);
    // Two stacked 44px inputs need GAP = 8 between them (lib/probes/a11y.js:12): 12px padding makes a one-line option 52px.
    expect(block(':is(.m-phone, .m-sheet) .sd-opt')).toMatch(/padding:\s*12px 8px/);
    expect(block('.m-seg')).toMatch(/(?<![-\w])gap:\s*8px/);
    expect(block('.m-seg')).not.toMatch(/(?<![-\w])gap:\s*4px/);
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
  it('every control drawn, card to sheet, carries a class that makes it a 44px target', async () => {
    const many = Array.from({ length: 9 }, (_, i) => row('s' + i, '第 ' + i + ' 個', 'running'));
    const long = '這是一個很長的問題：'.repeat(12);
    stub({ '/station/mobile.json': json(model({ tasks: many, gates: [{ ...GATE, questions: [{ ...GATE.questions[0], question: long }] }] })) });
    mount();
    await openSheet();
    const frame = document.querySelector('.m-frame > [data-block="m-phone"].m-phone')!;
    expect(frame).not.toBeNull();
    expect(sheet()!.classList.contains('m-sheet')).toBe(true);
    const tap = ['m-btn', 'm-icon-btn', 'm-send', 'm-row', 'm-tab', 'sd-link', 'sd-opt', 'm-own', 'm-fold-h', 'm-seg-tab'];
    // The composer is K2's (MobileMedia.test.tsx holds its 44px); here it is a stand-in.
    const controls = [...document.querySelectorAll('button, a[href], textarea, input, label, summary')].filter((el) => (!el.closest('.sd-opt') || el.matches('.sd-opt')) && !el.closest('[data-block="m-composer"]'));
    expect(controls.length).toBeGreaterThan(15);
    expect(controls.filter((el) => !tap.some((c) => el.classList.contains(c))).map((el) => el.outerHTML.slice(0, 80))).toEqual([]);
    expect(within(sheet()!).getByRole('button', { name: '送出「Go to Plan」' }).className).toMatch(/focus-visible:ring/);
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
const AWAY = { since: T0 - 37 * 60e3, minutes: 37, preanswered: ['survey'], stopped: null };
const withAway = () => model({ tasks: [row(GATE.id, 'TODO 全表盤點', 'gate', { gate: true, stage: 'design', away: AWAY }), row('529b3329', '合成聲音資料', 'running')] });
const DATA = { sessions: [
  { id: GATE.id, state: 'live', task: 'TODO 全表盤點', stage: 'design', claims: ['station-ui/src/App.tsx', 'lib/mobile.js'], notes: ['design：Band 拿掉'], next: '等你回答 design 的關卡', model: 'opus 5.5', effort: 'high', bridge: true, version: '0.234.0', usd: 2.57, agentUsd: 1.64 },
  { id: '529b3329', state: 'live', task: '合成聲音資料', stage: 'build', claims: ['station-ui/src/App.tsx'] },
] } as unknown as StationData;
const order = () => Array.from(document.querySelectorAll<HTMLElement>('[data-block="m-overview"] [data-field]')).map((e) => e.dataset.field);
const field = (k: string) => document.querySelector('[data-block="m-overview"] [data-field="' + k + '"]')!.textContent!;
const ov = () => document.querySelector('[data-block="m-overview"]') as HTMLElement;
const pairBlock = () => document.querySelector('[data-block="m-pair"]') as HTMLElement;
const codeBox = () => within(pairBlock()).getByRole('textbox', { name: '8 位配對碼' }) as HTMLInputElement;
const waitBox = () => screen.findByRole('textbox', { name: '8 位配對碼' });

describe('Mobile 總覽 — lib/overview-fields.json', () => {
  beforeEach(() => { window.location.hash = '#/progress'; });
  it('FIELDS is the shared list read from lib/overview-fields.json', () => {
    expect(FIELDS).toEqual(overview.fields);
    expect(overview.fields).toEqual(['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot']);
  });
  it('with every field fed, the overview carries one data-field per key, in the file’s order', async () => {
    stub({ '/station/mobile.json': json(withAway()), '/station/phone.json': json(PHONE) });
    render(<Mobile data={DATA} load={LOAD} now={T0} reload={() => {}} />);
    await screen.findByText('412k/800k');
    expect(order()).toEqual(overview.fields);
    expect(field('gate')).toContain('還 98 秒');
    expect(field('clash')).toContain('1 個檔 · 1 個 session');
    expect(field('away')).toMatch(/離開中 37 分[\s\S]*代答 1 站/);
    expect(field('task')).toMatch(/等你回答 design 的關卡[\s\S]*opus 5\.5 · high[\s\S]*✓ 連著/);
    expect(field('limits')).toMatch(/38%[\s\S]*61% \+8%/);
    expect(field('summary')).toMatch(/背景代理\s*1[\s\S]*背景終端\s*1[\s\S]*筆記/);
    expect(field('spend')).toContain('已知 $4.21');
    expect(field('foot')).toContain('fankeel v0.234.0');
  });
  it('on the phone (no station-data) the order holds, clash is absent, and spend says why it is empty', async () => {
    stub({ '/station/mobile.json': json(withAway()), '/station/phone.json': json(PHONE) });
    mount();
    await screen.findByText('412k/800k');
    expect(order()).toEqual(overview.fields.filter((k) => k !== 'clash'));
    expect(field('spend')).toContain('手機讀不到花費');
    expect(field('task')).toContain('下一步：—');
  });
  it('a phone.json 500 says so and offers 重新讀取總覽', async () => {
    stub({ '/station/mobile.json': json(model()), '/station/phone.json': text('boom', 500) });
    mount();
    await screen.findByText('重新讀取總覽');
    expect(document.querySelector('[data-block="m-overview"]')!.textContent).toContain('讀不到總覽：/station/phone.json 回 500。');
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
  it('while mobile.json or phone.json is out the overview is busy and claims nothing', async () => {
    stub({ '/station/mobile.json': () => new Promise<Response>(() => {}) });
    const { unmount } = mount();
    expect([ov().getAttribute('aria-busy'), ov().textContent]).toEqual(['true', '總覽讀取中…']);
    unmount();
    stub({ '/station/mobile.json': json(model()), '/station/phone.json': () => new Promise<Response>(() => {}) });
    mount();
    await inSessions().findByText('合成聲音資料');
    expect(ov().getAttribute('aria-busy')).toBe('true');
    expect(ov().textContent).toContain('讀取中…');
    expect(order()).toEqual([]);
  });
  it('nothing open: the overview says how to get one, with no fields', async () => {
    stub({ '/station/mobile.json': json(model({ gates: [], tasks: [] })) });
    mount();
    await screen.findByText('沒有 session 開著遠端。');
    expect(ov().textContent).toContain('/remote-control');
    expect([ov().hasAttribute('aria-busy'), order()]).toEqual([false, []]);
  });
  it('once answered, the overview’s gate field reads 已送出 instead of the countdown', async () => {
    stub({ '/station/mobile.json': json(model()), '/station/phone.json': json(PHONE), '/answer': text('', 201) });
    mount();
    await screen.findByText('412k/800k');
    expect(field('gate')).toContain('gate 在等');
    await hash('#/');
    await sendGoToPlan();
    await hash('#/progress');
    expect(field('gate')).toMatch(/已送出[\s\S]*等 session 接手/);
    expect(field('gate')).not.toContain('還 98 秒');
  });
  it('a gate past its time reads 交回終端 in the overview, not 還 0 秒', async () => {
    stub({ '/station/mobile.json': json(model({ gates: [{ ...GATE, until: T0 - 1000 }] })), '/station/phone.json': json({ ...PHONE, gate: { ...PHONE.gate, until: T0 - 1000 } }) });
    mount();
    await screen.findByText('412k/800k');
    expect(field('gate')).toContain('已交回終端');
    expect(field('gate')).not.toContain('還 0 秒');
  });
  it('the limits field draws — for readings it does not have yet', async () => {
    stub({ '/station/mobile.json': json(model()), '/station/phone.json': json({ ...PHONE, context: null, limits: null, background: [] }) });
    mount();
    await screen.findByText('背景代理');
    expect(document.querySelectorAll('[data-field="limits"] .m-meter[data-paint="none"]')).toHaveLength(3);
    expect(field('summary')).toMatch(/背景代理\s*0[\s\S]*背景終端\s*0/);
  });
  it('重新讀取總覽 reads phone.json again and clears the problem', async () => {
    let down = true;
    const hits = stub({ '/station/mobile.json': json(model()), '/station/phone.json': () => (down ? text('boom', 500)() : json(PHONE)()) });
    mount();
    const retry = await screen.findByRole('button', { name: '重新讀取總覽' });
    down = false;
    fireEvent.click(retry);
    await screen.findByText('412k/800k');
    expect(hits.filter((h) => h.url.startsWith('/station/phone.json'))).toHaveLength(2);
    expect(within(ov()).queryByRole('alert')).toBeNull();
  });
  it('picking another session re-reads phone.json for it and starts a fresh composer', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/station/phone.json': json(PHONE), '/phone/say': text('no such session', 404) });
    mount();
    fireEvent.click(await screen.findByRole('button', { name: '送出下一句' }));
    await screen.findByText(/測站找不到這個 session/);
    fireEvent.change(screen.getByRole('textbox', { name: '草稿' }), { target: { value: '寫到一半' } });
    fireEvent.click(inSessions().getByRole('button', { name: /合成聲音資料/ }));
    await act(async () => {});
    expect(hits.map((h) => h.url)).toContain('/station/phone.json?id=529b3329');
    expect(document.querySelector('[data-block="m-detail-att"]')!.getAttribute('data-session')).toBe('529b3329');
    expect((screen.getByRole('textbox', { name: '草稿' }) as HTMLInputElement).value).toBe('');
    expect(screen.queryByText(/測站找不到這個 session/)).toBeNull();
  });
});

describe('Mobile — Composer and pairing', () => {
  beforeEach(() => { window.location.hash = '#/progress'; });
  it('the composer posts /phone/say for the selected session and says why a refusal happened', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/station/phone.json': json(PHONE), '/phone/say': text('a message is already waiting for this turn to end\n', 409) });
    mount();
    fireEvent.click(await screen.findByRole('button', { name: '送出下一句' }));
    expect((await screen.findByText(/上一則還在等這一輪結束/)).getAttribute('role')).toBe('alert');
    const body = new URLSearchParams(hits.find((h) => h.url === '/phone/say')!.init!.body as string);
    expect([body.get('root'), body.get('id'), body.get('text')]).toEqual([GATE.root, GATE.id, '下一句']);
  });
  const pickRunning = async () => { fireEvent.click(await inSessions().findByRole('button', { name: /合成聲音資料/ })); await act(async () => {}); };
  const attachBtn = () => document.querySelector('[data-action="attach"]');
  it('a running session the phone has not attached shows 接上這個 session; an attached or gate one does not', async () => {
    let attached = false;
    stub({ '/station/mobile.json': json(model()), '/station/phone.json': () => json({ ...PHONE, attached })() });
    mount();
    await screen.findByRole('button', { name: '送出下一句' });
    expect(attachBtn()).toBeNull();
    await pickRunning();
    expect(attachBtn()).not.toBeNull();
    expect(screen.getByRole('button', { name: '送出下一句' })).toBeTruthy();
    attached = true;
    fireEvent.click(inSessions().getByRole('button', { name: /TODO 全表盤點/ }));
    fireEvent.click(inSessions().getByRole('button', { name: /合成聲音資料/ }));
    await act(async () => {});
    expect(attachBtn()).toBeNull();
  });
  it('the attach button shows for an unattached background session and not for a holding or idle one', async () => {
    const rows = [row('bg000001', '背景任務', 'background'), row('hold0001', '等待任務', 'holding'), row('idle0001', '閒置任務', 'idle')];
    stub({ '/station/mobile.json': json(model({ tasks: rows })), '/station/phone.json': json({ ...PHONE, attached: false }) });
    mount();
    await screen.findByRole('button', { name: '送出下一句' });
    const pick = async (name: RegExp) => { fireEvent.click(await inSessions().findByRole('button', { name })); await act(async () => {}); };
    await pick(/背景任務/);
    expect(attachBtn()).not.toBeNull();
    await pick(/等待任務/);
    expect(attachBtn()).toBeNull();
    await pick(/閒置任務/);
    expect(attachBtn()).toBeNull();
  });
  it('接上這個 session posts /phone/attach with root, id and nonce, then re-reads so the button goes; a refusal is told', async () => {
    let attached = false;
    let ok = false;
    const hits = stub({ '/station/mobile.json': json(model()), '/station/phone.json': () => json({ ...PHONE, attached })(), '/phone/attach': () => { if (ok) attached = true; return ok ? text('attached', 201)() : text('no such session', 404)(); } });
    mount(() => {}, { sessions: [], nonce: 'n0nce' });
    await pickRunning();
    fireEvent.click(attachBtn() as Element);
    await screen.findByText(/測站找不到這個 session/);
    expect(attachBtn()).not.toBeNull();
    ok = true;
    fireEvent.click(attachBtn() as Element);
    await act(async () => {});
    await act(async () => {});
    const posts = hits.filter((h) => h.url === '/phone/attach');
    const body = new URLSearchParams(posts[1].init!.body as string);
    expect([body.get('root'), body.get('id'), body.get('nonce')]).toEqual([GATE.root, '529b3329', 'n0nce']);
    expect(attachBtn()).toBeNull();
  });
  it('a refused send shows only the reason, not the words; an accepted one leaves no note', async () => {
    let refuse = true;
    const hits = stub({ '/station/mobile.json': json(model()), '/station/phone.json': json(PHONE), '/phone/say': () => (refuse ? text('boom', 500)() : text('queued', 201)()) });
    mount(() => {}, { sessions: [], nonce: 'n0nce' });
    fireEvent.click(await screen.findByRole('button', { name: '送出下一句' }));
    const note = await within(document.querySelector('[data-block="m-composer"]') as HTMLElement).findByRole('alert');
    expect(note.textContent).toBe('測站沒收下（500）：boom');
    expect(new URLSearchParams(hits.find((h) => h.url === '/phone/say')!.init!.body as string).get('nonce')).toBe('n0nce');
    refuse = false;
    fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
    await act(async () => {});
    expect(within(document.querySelector('[data-block="m-composer"]') as HTMLElement).queryByRole('alert')).toBeNull();
  });
  it('the 遠端 tab scans a QR and pairs with its code', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/station/remote/pair': json({ device: { id: 'd1' } }, 201) });
    window.location.hash = '#/rc';
    mount();
    fireEvent.click(await screen.findByRole('button', { name: '掃桌機測站上的 QR' }));
    fireEvent.click(screen.getByRole('button', { name: '掃到了' }));
    await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
    expect(new URLSearchParams(hits.find((h) => h.url === '/station/remote/pair')!.init!.body as string).get('code')).toBe('AB12CD34');
  });
  it('while scanning only the camera shows; 取消 or a camera that will not open falls back to the typed code, focused', async () => {
    stub({ '/station/mobile.json': json(model()) });
    window.location.hash = '#/rc';
    mount();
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
    window.location.hash = '#/rc';
    mount();
    fireEvent.change(await waitBox(), { target: { value: ' zz99yy88 ' } });
    fireEvent.submit(codeBox().closest('form')!);
    await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
    const body = new URLSearchParams(hits.find((h) => h.url === '/station/remote/pair')!.init!.body as string);
    expect([body.get('code'), body.get('name')]).toEqual(['ZZ99YY88', 'iPhone']);
    vi.restoreAllMocks();
  });
  it('a malformed code is refused on the field without posting', async () => {
    const hits = stub({ '/station/mobile.json': json(model()) });
    window.location.hash = '#/rc';
    mount();
    fireEvent.change(await waitBox(), { target: { value: 'short' } });
    fireEvent.click(within(pairBlock()).getByRole('button', { name: '配對這支手機' }));
    const err = await within(pairBlock()).findByRole('alert');
    expect(err.textContent).toBe('配對碼是 8 個英文字母或數字');
    expect([codeBox().getAttribute('aria-invalid'), codeBox().getAttribute('aria-describedby')]).toEqual(['true', err.id]);
    expect(hits.some((h) => h.url === '/station/remote/pair')).toBe(false);
  });
  it('a refused pairing says why and what to do', async () => {
    stub({ '/station/mobile.json': json(model()), '/station/remote/pair': text('code expired', 403) });
    window.location.hash = '#/rc';
    mount();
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
  it('after a pairing URL paired, leaving 首頁 and coming back never posts the spent code again', async () => {
    let paired = false;
    const hits = stub({
      '/station/mobile.json': () => (paired ? json(model())() : text('pair this phone first', 401)()),
      '/station/phone.json': json(PHONE),
      '/station/remote/pair': () => { paired = true; return json({ device: { id: 'd1' } }, 201)(); },
    });
    window.location.hash = '#/pair/ab12cd34';
    mount();
    await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
    await hash('#/ask');
    await hash('#/progress');
    await screen.findByText('412k/800k');
    await act(async () => {});
    expect(hits.filter((h) => h.url === '/station/remote/pair')).toHaveLength(1);
    expect(pairBlock()).toBeNull();
  });
  it('a refused pairing URL is spent: leaving 首頁 and coming back still unpaired does not post it again', async () => {
    const hits = stub({ '/station/mobile.json': text('pair this phone first', 401), '/station/remote/pair': text('code expired', 403) });
    window.location.hash = '#/pair/ab12cd34';
    mount();
    await screen.findByText(/配對沒成功（403）/);
    await hash('#/ask');
    await hash('#/');
    await waitBox();
    await act(async () => {});
    expect(hits.filter((h) => h.url === '/station/remote/pair')).toHaveLength(1);
  });
  it('while a pairing POST is out the submit is disabled', async () => {
    let answer: (r: Response) => void = () => {};
    stub({ '/station/mobile.json': json(model()), '/station/remote/pair': () => new Promise<Response>((r) => { answer = r; }) });
    window.location.hash = '#/rc';
    mount();
    fireEvent.change(await waitBox(), { target: { value: 'ab12cd34' } });
    fireEvent.submit(codeBox().closest('form')!);
    await screen.findByText('配對中…');
    expect((within(pairBlock()).getByRole('button', { name: '配對這支手機' }) as HTMLButtonElement).disabled).toBe(true);
    await act(async () => { answer(new Response(JSON.stringify({ device: { id: 'd1' } }), { status: 201 })); });
    await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
  });
  it('a successful pairing reads mobile.json again and moves focus to the note that says so', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/station/remote/pair': json({ device: { id: 'd1' } }, 201) });
    window.location.hash = '#/rc';
    mount();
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
  it('phone.json is read only on 首頁: 等你 and 遠端 never ask for it', async () => {
    const hits = stub({ '/station/mobile.json': json(model()), '/station/phone.json': json(PHONE) });
    for (const h of ['#/ask', '#/rc']) {
      hits.length = 0;
      window.location.hash = h;
      const { unmount } = mount();
      await screen.findByText(h === '#/ask' ? '1 個關卡' : '0 個連著');
      await act(async () => {});
      expect(hits.filter((x) => x.url.startsWith('/station/phone.json')), h).toEqual([]);
      unmount();
    }
  });
  it('現在 on a 401 offers the pairing section right there, under 卡你 and under 進度', async () => {
    stub({ '/station/mobile.json': text('pair this phone first', 401) });
    window.location.hash = '#/';
    mount();
    await screen.findByText('這支手機還沒配對，或配對失效了。');
    expect(within(pairBlock()).getByRole('button', { name: '掃桌機測站上的 QR' })).toBeTruthy();
    await hash('#/progress');
    expect(within(pairBlock()).getByRole('button', { name: '掃桌機測站上的 QR' })).toBeTruthy();
    expect(ov().textContent).not.toContain('沒有 session 開著遠端');
  });
  it('overview folds and pairing controls are 44px targets inside the 412px column', async () => {
    const block = (sel: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(',').map((x) => x.trim()).includes(sel)).map((m) => m[2]).join(';');
    expect(block('.m-fold-h')).toMatch(/min-block-size:\s*44px/);
    expect(block('.m-meter')).toMatch(/grid-template-columns:\s*32px minmax\(0, 1fr\) auto/);
    for (const sel of ['.m-ov-of', '.m-cfile', '.m-crow-l']) expect(block(sel), sel).toMatch(/min-inline-size:\s*0;[\s\S]*text-overflow:\s*ellipsis/);
    stub({ '/station/mobile.json': json(model()), '/station/phone.json': json(PHONE) });
    window.location.hash = '#/rc';
    const { unmount } = mount();
    await waitBox();
    const controls = [...pairBlock().querySelectorAll('button, input')];
    expect(controls.length).toBe(3);
    expect(controls.filter((el) => !['m-btn', 'm-own'].some((c) => el.classList.contains(c)))).toEqual([]);
    unmount();
    window.location.hash = '#/progress';
    mount();
    await screen.findByText('412k/800k');
    const sums = [...ov().querySelectorAll('summary')];
    expect(sums.length).toBe(3);
    expect(sums.every((s) => s.classList.contains('m-fold-h'))).toBe(true);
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
  it('停止 asks once more, posts /station/stop for the picked session with the page nonce, and tells a refusal', async () => {
    let code = 409;
    const hits = stub({
      '/station/mobile.json': json(model()), '/station/phone.json': json(PHONE),
      '/station/stop': () => (code === 200 ? json({ ok: true })() : text(JSON.stringify({ ok: false, reason: 'that session is not running: its entry is down' }), code)()),
    });
    window.location.hash = '#/progress';
    mount(() => {}, { sessions: [], nonce: 'n0nce' });
    const stop = () => document.querySelector('[data-block="m-stop"]') as HTMLElement;
    fireEvent.click(await screen.findByRole('button', { name: '停止這個 session' }));
    expect(hits.some((h) => h.url === '/station/stop')).toBe(false);
    fireEvent.click(within(stop()).getByRole('button', { name: '確定停止' }));
    expect((await within(stop()).findByRole('alert')).textContent).toBe('這個 session 已經沒在跑了，不用再停。重新整理看它現在的狀態。');
    const body = new URLSearchParams(hits.find((h) => h.url === '/station/stop')!.init!.body as string);
    expect([body.get('session'), body.get('nonce')]).toEqual([GATE.id, 'n0nce']);
    code = 200;
    fireEvent.click(within(stop()).getByRole('button', { name: '停止這個 session' }));
    fireEvent.click(within(stop()).getByRole('button', { name: '確定停止' }));
    await act(async () => {});
    expect(within(stop()).queryByRole('alert')).toBeNull();
    expect(within(stop()).getByRole('button', { name: '停止這個 session' })).toBeTruthy();
  });
});

describe('Mobile 現在 — first screen and the three tabs', () => {
  const now = () => render(<Mobile data={STN} load={LOAD} now={T0} reload={() => {}} />);
  const tab = (n: RegExp) => screen.getByRole('tab', { name: n });
  it('panelOf reads the hash; tabOf still reads it as 現在', () => {
    expect(['', '#/', '#/quota', '#/progress', '#/ask'].map(panelOf)).toEqual(['blocked', 'blocked', 'quota', 'progress', 'blocked']);
    expect(['#/quota', '#/progress'].map(tabOf)).toEqual(['home', 'home']);
  });
  it('first screen: four KPI tiles, the most overdue task with ⚠, 卡你 open with gates, then clashes, then stopped', async () => {
    stub({ '/station/mobile.json': json(model()) });
    now();
    await inGates().findByText(Q);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('現在');
    const kpi = document.querySelector('[data-block="now-kpi"]')!.textContent!;
    expect(kpi).toMatch(/等你[\s\S]*1 個關卡[\s\S]*最久 4 分 · 另有 1 個停了/);
    expect(kpi).toMatch(/5h 額度[\s\S]*剩 62%[\s\S]*7d 額度[\s\S]*剩 35%/);
    expect(kpi).toMatch(/今日落地[\s\S]*3 件[\s\S]*每件 \$9\.40/);
    const over = document.querySelector('[data-block="now-overdue"]')!;
    expect(over.textContent).toMatch(/最逾時[\s\S]*發版[\s\S]*design 1\/2[\s\S]*本站 14 分 \/ 中位 8 分/);
    expect(over.querySelector('svg')).not.toBeNull();
    expect([tab(/卡你/).getAttribute('aria-selected'), tab(/卡你/).textContent]).toEqual(['true', '卡你3']);
    expect(document.querySelector('[data-block="now-card-blocked"]')!.textContent).toMatch(/lib\/station\.js[\s\S]*設計、發版 都在改[\s\S]*1 個 session 停了沒收/);
    expect(document.querySelector('[data-block="m-overview"]')).toBeNull();
  });
  it('5h and 7d tiles take the desktop tone: 62% left is ok, 35% warn, 15% and 10% bad', async () => {
    stub({ '/station/mobile.json': json(model()) });
    const tones = () => ['5h 額度', '7d 額度'].map((l) => document.querySelector(`[data-block="now-kpi"] [aria-label="${l}"]`)!.getAttribute('data-tone'));
    const first = render(<Mobile data={STN} load={LOAD} now={T0} reload={() => {}} />);
    await inGates().findByText(Q);
    expect(tones()).toEqual(['ok', 'warn']);
    first.unmount();
    const [a, b] = (STN as unknown as { quota: { accounts: object[] } }).quota.accounts;
    const low = { ...STN, quota: { accounts: [{ ...a, windows: [{ end: T0 + 2 * H, steps: [{ v: 85 }] }], forecast: { at: T0, pct: 90, out: T0 + H } }, b] } } as unknown as StationData;
    render(<Mobile data={low} load={LOAD} now={T0} reload={() => {}} />);
    await inGates().findByText(Q);
    expect(tones()).toEqual(['bad', 'bad']);
  });
  it('arrow keys, Home and End move between the tabs and focus follows; one card shows at a time', async () => {
    stub({ '/station/mobile.json': json(model()) });
    now();
    await inGates().findByText(Q);
    fireEvent.keyDown(tab(/卡你/), { key: 'ArrowRight' });
    expect([tab(/額度/).getAttribute('aria-selected'), document.activeElement]).toEqual(['true', tab(/額度/)]);
    const quota = document.querySelector('[data-block="now-card-quota"]')!.textContent!;
    expect(quota).toMatch(/帳號 1[\s\S]*使用中[\s\S]*5h 剩 62% · 7d 剩 35%/);
    expect(quota).toMatch(/帳號 2[\s\S]*5h 剩 100% · 7d 剩 71% · 重設前用不完/);
    expect(document.querySelector('[data-block="m-gates"]')).toBeNull();
    fireEvent.keyDown(tab(/額度/), { key: 'End' });
    expect(tab(/進度/).getAttribute('aria-selected')).toBe('true');
    const rows = [...document.querySelectorAll('[data-block="now-card-progress"] [data-action="show-overview"]')];
    expect(rows.map((r) => [r.querySelector('.m-row-name')!.textContent, r.hasAttribute('data-over')])).toEqual([['發版', true], ['設計', false]]);
    expect(document.querySelector('[data-block="m-sessions"]')).toBeNull();
    expect(document.querySelector('[data-block="m-overview"]')).not.toBeNull();
    fireEvent.keyDown(tab(/進度/), { key: 'ArrowRight' });
    expect(tab(/卡你/).getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(tab(/卡你/), { key: 'ArrowLeft' });
    expect(tab(/進度/).getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(tab(/進度/), { key: 'Home' });
    expect([tab(/卡你/).getAttribute('aria-selected'), document.activeElement]).toEqual(['true', tab(/卡你/)]);
    expect(document.querySelectorAll('[role="tabpanel"]:not([hidden])')).toHaveLength(1);
  });
  it('the overdue strip opens 進度 with that task picked; with no station-data the tiles say so and 進度 lists the open sessions', async () => {
    stub({ '/station/mobile.json': json(model()) });
    const { unmount } = now();
    await inGates().findByText(Q);
    fireEvent.click(document.querySelector('[data-block="now-overdue"]')!);
    expect(tab(/進度/).getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('[data-block="now-card-progress"] [aria-current="true"] .m-row-name')!.textContent).toBe('發版');
    unmount();
    window.location.hash = '#/progress';
    mount();
    await inSessions().findByText('合成聲音資料');
    expect(document.querySelector('[data-block="now-card-progress"]')).toBeNull();
    expect(document.querySelector('[data-block="now-overdue"]')).toBeNull();
    expect(document.querySelector('[data-block="now-kpi"]')!.textContent).toMatch(/5h 額度[\s\S]*—[\s\S]*電腦連上後才有/);
  });
  it('paired with null quota, the quota tiles say 還沒有額度讀數, not 電腦連上後才有', async () => {
    stub({ '/station/mobile.json': json(model()) });
    mount(() => {}, { sessions: [] });
    await inGates().findByText(Q);
    const kpi = document.querySelector('[data-block="now-kpi"]')!.textContent!;
    expect(kpi).toMatch(/5h 額度[\s\S]*—[\s\S]*還沒有額度讀數[\s\S]*7d 額度[\s\S]*—[\s\S]*還沒有額度讀數/);
    expect(kpi).not.toContain('電腦連上後才有');
  });
  it('the tiles sit two by two, the tab bar is three 44px tabs, and the overdue strip spans both columns', () => {
    expect(css).toMatch(/\.m-kpis\s*\{[^}]*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
    expect(css).toMatch(/\.m-seg\s*\{[^}]*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
    expect(css).toMatch(/\.m-seg-tab\s*\{[^}]*min-block-size:\s*44px/);
    expect(css).toMatch(/\.m-over\s*\{[^}]*grid-column:\s*1 \/ -1/);
  });
});
