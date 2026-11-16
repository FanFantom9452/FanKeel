import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOLD_MS } from '@/lib/answer.js';
import { parseRoute, type PageProps, type StationData } from '@/lib/route';
import { Session } from './Session';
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
const card = () => document.querySelector('[data-block="gate-card"]') as HTMLElement;
const answerBtn = () => card().querySelector('[data-action="answer"]') as HTMLButtonElement;
const head = () => document.querySelector('[data-block="session-head"]') as HTMLElement;
let answerStatus = 201, detailBody: string | null = null, paneBody: object | null = null, talkPages: Record<string, object> = {};
const net = vi.fn(async (url: string, _opts?: RequestInit) => {
  if (url === '/answer') return new Response(answerStatus === 201 ? '' : 'not waiting', { status: answerStatus });
  if (url.startsWith('/station/detail/') && detailBody !== null) return new Response(detailBody, { status: 200 });
  if (url.startsWith('/station/pane/') && paneBody) return new Response(JSON.stringify(paneBody), { status: 200 });
  const talk = url.startsWith('/station/talk/') ? talkPages[url.split('from=')[1]] : undefined;
  if (talk) return new Response(JSON.stringify(talk), { status: 200 });
  return new Response('not found', { status: 404 });
});
const posts = () => net.mock.calls.filter(([u]) => u === '/answer');
const sentAnswers = () => JSON.parse((posts()[0][1]!.body as URLSearchParams).get('answers')!);
const hold = () => act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
beforeEach(() => { answerStatus = 201; detailBody = null; paneBody = null; talkPages = {}; net.mockClear(); vi.stubGlobal('fetch', net); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('Session head', () => {
  it('names the task, project, id, model and figures, and puts 關卡 right after the current stage', () => {
    render(<Session {...props()} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('TODO 全表盤點');
    for (const t of ['fankeel', '1f5af144', 'opus 5.5 · high', '1 時 13 分', '$4.21', '3（1 在跑）', 'design 2/6']) expect(head().textContent).toContain(t);
    expect([...head().querySelectorAll('.sd-step')].map((li) => li.getAttribute('data-at'))).toEqual(['done', 'cur', 'gate', 'todo', 'todo', 'todo', 'todo']);
    expect(head().querySelector('a[href="#/sessions"]')).not.toBeNull();
  });
  it('a missing figure is a dash read as 沒有資料, not a 0', () => {
    render(<Session {...props([{ ...ROW, usd: 0, agentUsd: 0, agents: undefined, stages: [] }])} />);
    expect(head().querySelectorAll('[aria-label="沒有資料"]')).toHaveLength(3);
  });
  it('an id the station does not list says so and points to the full list', () => {
    render(<Session {...props([], '#/s/deadbeef')} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('找不到這個 session');
    expect(head().getAttribute('data-state')).toBe('empty');
    expect(head().textContent).toContain('registry 裡沒有 deadbeef');
    expect(head().querySelector('a[href="#/list"]')!.textContent).toBe('到全部清單找這個任務');
  });
  it('before the first read the head and the gate card are skeletons', () => {
    render(<Session {...{ ...props([]), data: null, load: { loading: true, hasData: false, error: null, readAt: null } } as unknown as PageProps} />);
    expect([head().getAttribute('data-state'), head().getAttribute('aria-busy')]).toEqual(['loading', 'true']);
    expect([card().getAttribute('data-state'), card().getAttribute('aria-busy')]).toEqual(['loading', 'true']);
  });
  it('a failed first read is an alert with a retry on the head and on the gate card', () => {
    const p = { ...props([]), data: null, load: { loading: false, hasData: false, error: { why: 'station serve 沒有回應', next: '確認 station serve 還在跑' }, readAt: null } } as unknown as PageProps;
    render(<Session {...p} />);
    expect(head().getAttribute('data-state')).toBe('error');
    expect(head().querySelector('[role="alert"]')!.textContent).toContain('讀不到 session 資料');
    fireEvent.click(head().querySelector('[data-action="retry"]')!);
    expect(p.reload).toHaveBeenCalledTimes(1);
    expect(card().getAttribute('data-state')).toBe('error');
    expect(card().querySelector('[role="alert"]')).not.toBeNull();
    fireEvent.click(card().querySelector('[data-action="retry"]')!);
    expect(p.reload).toHaveBeenCalledTimes(2);
  });
});

describe('Session gate card (F1)', () => {
  it('lists the recommended option first and checked, and the answer button names it', () => {
    render(<Session {...props()} />);
    const radios = card().querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect([radios.length, radios[0].value, radios[0].checked]).toEqual([3, 'Go to Plan (Recommended)', true]);
    expect(answerBtn().textContent).toBe('送出「Go to Plan」');
    expect(card().querySelector('a[href="#/s/' + ID + '/gate"]')).not.toBeNull();
  });
  it('answer shows 已送出 at once, posts only after the hold, then reloads', async () => {
    const p = props();
    render(<Session {...p} />);
    fireEvent.click(answerBtn());
    expect(card().getAttribute('data-phase')).toBe('held');
    expect(card().textContent).toContain('已送出「Go to Plan」');
    expect(posts()).toHaveLength(0);
    await hold();
    expect(sentAnswers()).toEqual({ [Q]: 'Go to Plan (Recommended)' });
    expect((posts()[0][1]!.body as URLSearchParams).get('nonce')).toBe('n1');
    expect(card().getAttribute('data-phase')).toBe('sent');
    expect(card().textContent).toContain('session 已收到答案');
    expect(p.reload).toHaveBeenCalled();
  });
  it('復原 inside the hold brings the form back with the same pick and posts nothing', async () => {
    render(<Session {...props()} />);
    fireEvent.click(card().querySelectorAll('input[type="radio"]')[2]);
    fireEvent.click(answerBtn());
    fireEvent.click(card().querySelector('[data-action="undo"]')!);
    expect(card().getAttribute('data-phase')).toBe('form');
    expect(answerBtn().textContent).toBe('送出「收工」');
    await hold();
    expect(posts()).toHaveLength(0);
  });
  it('a refusal puts the form back with why and what to do next', async () => {
    answerStatus = 409;
    const p = props();
    render(<Session {...p} />);
    fireEvent.click(answerBtn());
    await hold();
    expect(card().getAttribute('data-phase')).toBe('form');
    expect(screen.getByRole('alert').textContent).toContain('已經不在等了');
    expect(answerBtn().disabled).toBe(false);
    fireEvent.click(card().querySelector('[data-action="retry"]')!);
    expect(p.reload).toHaveBeenCalled();
  });
  it('a digit picks that option and Ctrl+Enter answers', () => {
    render(<Session {...props()} />);
    fireEvent.keyDown(card(), { key: '2' });
    expect(answerBtn().textContent).toBe('送出「再改設計」');
    fireEvent.keyDown(card(), { key: 'Enter', ctrlKey: true });
    expect(card().textContent).toContain('已送出「再改設計」');
  });
  it('four questions of four options send four answers', async () => {
    const qs = [1, 2, 3, 4].map((n) => ({ question: '第 ' + n + ' 題', header: 'H' + n, options: ['甲', '乙', '丙', '丁'].map((l) => ({ label: l, description: '說明'.repeat(50) })) }));
    render(<Session {...props([{ ...ROW, pending: { questions: qs } }])} />);
    expect(answerBtn().textContent).toBe('送出 4 個答案');
    fireEvent.click(answerBtn());
    await hold();
    expect(Object.keys(sentAnswers())).toHaveLength(4);
  });
  it('a multiSelect question cannot be answered here and says where', () => {
    render(<Session {...props([{ ...ROW, pending: { questions: [{ ...ROW.pending.questions[0], multiSelect: true }] } }])} />);
    expect(answerBtn().disabled).toBe(true);
    expect(answerBtn().textContent).toContain('完整報告頁');
  });
  it('a gate with no questions handed to the station points to the terminal', () => {
    render(<Session {...props([{ ...ROW, pending: null }])} />);
    expect(card().getAttribute('data-phase')).toBe('terminal');
    expect(card().querySelector('h2')!.textContent).toBe('這個關卡的問題沒有交到 station');
    for (const t of ['Design -> Plan', '已等 4 分', '的終端回答']) expect(card().textContent).toContain(t);
  });
  it('the form card says how long it has waited and the sent card when it was sent', async () => {
    vi.setSystemTime(NOW);
    render(<Session {...props()} />);
    expect(card().textContent).toContain('已等 4 分');
    fireEvent.click(answerBtn());
    expect(card().querySelector('.sd-gate-meta')!.textContent).toContain('01:25');
  });
  it('an answer on one session does not show on the session the page routes to next', () => {
    const B = { ...ROW, id: 'b'.repeat(8), task: 'B 任務' };
    const { rerender } = render(<Session {...props([ROW, B])} />);
    fireEvent.click(answerBtn());
    rerender(<Session {...props([ROW, B], '#/s/' + B.id)} />);
    expect(card().getAttribute('data-phase')).toBe('form');
    expect(card().textContent).not.toContain('已送出');
  });
  it('once the hold has fired 復原 is disabled and says 送出中', async () => {
    net.mockImplementationOnce(() => new Promise<Response>(() => {}));
    render(<Session {...props()} />);
    fireEvent.click(answerBtn());
    await hold();
    const undo = card().querySelector<HTMLButtonElement>('[data-action="undo"]')!;
    expect(undo.disabled).toBe(true);
    expect(card().textContent).toContain('送出中');
    expect(card().textContent).not.toContain('秒內可以復原');
  });
  it('two questions with the same text keep their own picks', () => {
    const qs = [['甲', '乙'], ['丙', '丁']].map((ls) => ({ question: '同一題？', header: 'H', options: ls.map((label) => ({ label })) }));
    render(<Session {...props([{ ...ROW, pending: { questions: qs } }])} />);
    const radios = () => [...card().querySelectorAll<HTMLInputElement>('input[type="radio"]')].map((r) => r.checked);
    expect(radios()).toEqual([true, false, true, false]);
    fireEvent.click(card().querySelectorAll('input[type="radio"]')[3]);
    expect(radios()).toEqual([true, false, false, true]);
  });
  it('the sent card stays after the station stops listing the gate', async () => {
    const { rerender } = render(<Session {...props()} />);
    fireEvent.click(answerBtn());
    await hold();
    rerender(<Session {...props([{ ...ROW, gateAt: null, pending: null }])} />);
    expect(card().textContent).toContain('已送出「Go to Plan」');
  });
});

describe('Session styles', () => {
  // The last rule for a selector is the one the cascade keeps.
  const rule = (sel: string) => { const i = css.lastIndexOf('\n' + sel + ' {'); return i < 0 ? '' : css.slice(i, css.indexOf('}', i)); };
  it('under a coarse pointer the send button and both links are at least 44px', () => {
    const coarse = css.split('@media (pointer: coarse)')[1] ?? '';
    expect(coarse).toMatch(/\.sd-send[^{]*\.sd-link[^{]*\.sd-link-quiet[^{]*\{[^}]*min-block-size:\s*44px/);
  });
  it('the route strip joins its steps with a 24px line, draws the gate as a pill and no gate mark', () => {
    expect(rule('.sd-step + .sd-step::before')).toMatch(/inline-size:\s*24px/);
    expect(rule(".sd-step[data-at='gate'] .sd-step-name")).toMatch(/background:\s*var\(--primary\)/);
    expect(rule('.sd-gate-mark')).toMatch(/display:\s*none/);
  });
});
