// station-ui/src/components/GatePage.test.tsx — F11 關卡整頁：Board 換成假的，只看 GatePage 給它的 props 與它回報的改動；
// fetch 與計時器都是假的，扣住的 HOLD_MS 一步一步推。
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOLD_MS } from '@/lib/answer.js';
import type { Session } from '@/lib/model.js';
import { hrefOf, parseRoute } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GatePage, GateTodos, answersOf, bodyLines, detailFrom, gateTodosOf, markLine } from './GatePage';
import type { ReactElement } from 'react';
import { toast } from 'sonner';
import { useHeld } from './GateDrawer';
import { GatePage as V3GatePage } from '../v3/task/GatePage';
import { GATE_FX } from '../v3/task/fixtures';

vi.mock('sonner', () => ({ Toaster: () => null, toast: { custom: vi.fn(), success: vi.fn(), error: vi.fn(), info: vi.fn(), dismiss: vi.fn() } }));
const toastOf = () => vi.mocked(toast.custom).mock.calls[0][0] as unknown as (id: number) => ReactElement;
function HeldProbe() {
  return <p data-probe>{[...useHeld()].join(',')}</p>;
}

const reg = vi.hoisted(() => [] as { key: string; label: string; icon: unknown; render(s: Session, p: PageProps): unknown }[]);
vi.mock('@/lib/worktabs', () => ({ registerWorkTab: (t: (typeof reg)[number]) => { reg.push(t); } }));

vi.mock('@/components/Board', () => ({
  Board: (p: { src: string; readOnly: boolean; onChange(c: { node: string; kind: string; text: string }[]): void }) => (
    <div data-block="board-pane" data-src={p.src} data-readonly={String(p.readOnly)}>
      <button type="button" onClick={() => p.onChange([{ node: 'pane', kind: 'mark', text: 'Pane 概覽' }, { node: 'v2_gate', kind: 'rename', text: '「關卡」→「關卡整頁」' }])}>假改動</button>
    </div>
  ),
}));
// v3 關卡頁（design §3 最後一條）：api 與 pages 換成假的，跟 v3/task/GateAnswer.test.tsx 同一套；v2 的模組都不 import v3/api。
const v3api = vi.hoisted(() => ({ usePoll: vi.fn(), postAnswer: vi.fn() }));
vi.mock('../v3/api', () => v3api);
vi.mock('../v3/pages', () => ({ registerPage: () => {} }));

const NOW = Date.parse('2026-11-17T02:00:00Z');
const ID = '1f5af144-0c0f-4025-9cec-3eaa2275ed4f';
const Q = 'Design -> Plan | fankeel : TODO 全表盤點，照這份設計進 plan？';
const OPTS = [
  { label: '再改設計', description: '留在 design，說哪一塊要改' },
  { label: 'Go to Plan (Recommended)', description: '照 design.md 拆任務' },
  { label: '收工', description: '停在這裡' },
];
const SESSION: Session & { boards: { name: string }[] } = {
  id: ID, root: 'F:\\ymlab\\fankeel', project: 'fankeel', task: 'TODO 全表盤點', state: 'live', stage: 'design',
  gateAt: NOW - 4 * 60e3, pending: { questions: [{ question: Q, header: 'Design -> Plan', options: OPTS }] }, boards: [{ name: 'station-v2' }],
};
const LOAD = { loading: false, hasData: true, error: null, readAt: NOW };
const ROUTE = parseRoute('#/work/' + ID + '/gate');

let reply = { status: 201, text: '' };
let other = { status: 404, text: 'not found' };
const fetchMock = vi.fn(async (url: string, _opts?: RequestInit) => {
  const r = url === '/answer' ? reply : other;
  return { status: r.status, ok: r.status < 300, text: async () => r.text };
});
const answerCalls = () => fetchMock.mock.calls.filter((c) => c[0] === '/answer');
const bodyOf = () => new URLSearchParams(String(answerCalls()[0][1]!.body));

class FakeRec {
  static last: FakeRec | null = null;
  lang = ''; interimResults = false; continuous = false;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => this.onend?.());
  constructor() { FakeRec.last = this; }
}

const page = (o: { session?: Partial<Session>; reload?: () => void; go?: (h: string) => void; sessions?: Session[] } = {}) =>
  render(<GatePage data={{ sessions: o.sessions ?? [{ ...SESSION, ...o.session }], nonce: 'n1' }} load={LOAD} now={NOW}
    route={parseRoute('#/s/' + ID + '/gate')} go={o.go ?? (() => {})} reload={o.reload ?? (() => {})} openGate={() => {}} />);
const card = () => document.querySelector('[data-block="gate-card"]') as HTMLElement;
const board = () => document.querySelector('[data-block="board-pane"]') as HTMLElement;
const sendBtn = () => card().querySelector('[data-action="answer-send"]') as HTMLButtonElement | null;
const freeBox = () => screen.getByLabelText('或寫自己的答案') as HTMLTextAreaElement;
const hold = () => act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });

beforeEach(() => {
  vi.useFakeTimers();
  reply = { status: 201, text: '' };
  other = { status: 404, text: 'not found' };
  vi.clearAllMocks();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

describe('GatePage F11 回答', () => {
  it('lists the recommended option first and checked, and hands the board its src, editable while the gate waits', () => {
    page();
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios.map((r) => r.value)).toEqual(['Go to Plan (Recommended)', '再改設計', '收工']);
    expect(radios[0].checked).toBe(true);
    expect(sendBtn()!.textContent).toBe('送出「Go to Plan」');
    expect(board().getAttribute('data-src')).toBe('/station/board/' + ID + '/station-v2.json');
    expect(board().getAttribute('data-readonly')).toBe('false');
  });
  it('hands the board the one named gate, not the first listed', () => {
    page({ session: { boards: [{ name: 'design-x' }, { name: 'gate' }] } as Partial<Session> });
    expect(board().getAttribute('data-src')).toBe('/station/board/' + ID + '/gate.json');
  });
  it('F1: 送出 goes back to 現在 with a 復原 toast, holds the card there, and POSTs /answer only after HOLD_MS', async () => {
    const reload = vi.fn(), go = vi.fn();
    page({ reload, go });
    const probe = render(<HeldProbe />);
    fireEvent.click(sendBtn()!);
    expect(go).toHaveBeenCalledWith(hrefOf('now'));
    expect(probe.container.textContent).toContain(ID + '@' + SESSION.gateAt);
    expect(render(toastOf()(1)).container.textContent).toContain('已送出「Go to Plan」');
    expect(answerCalls()).toHaveLength(0);
    await hold();
    expect(answerCalls()).toHaveLength(1);
    expect(bodyOf().get('nonce')).toBe('n1');
    expect(bodyOf().get('id')).toBe(ID);
    expect(JSON.parse(bodyOf().get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)' });
    expect(reload).toHaveBeenCalled();
    expect(vi.mocked(toast.success)).toHaveBeenCalled();
  });
  it('復原 on the toast inside the hold sends nothing, releases the card and returns to the gate page', async () => {
    const go = vi.fn();
    page({ go });
    const probe = render(<HeldProbe />);
    fireEvent.click(sendBtn()!);
    const t = render(toastOf()(1));
    fireEvent.click(t.container.querySelector('[data-action="undo"]')!);
    await hold();
    expect(answerCalls()).toHaveLength(0);
    expect(probe.container.textContent).not.toContain(ID + '@');
    expect(go).toHaveBeenLastCalledWith(hrefOf('work', ID, 'gate'));
    expect(sendBtn()!.disabled).toBe(false);
    expect(board().getAttribute('data-readonly')).toBe('false');
    expect(vi.mocked(toast.dismiss)).toHaveBeenCalledWith(1);
  });
  it('復原 after the hold fired says the answer already went out, keeps the card held and stays on 現在', async () => {
    const go = vi.fn();
    page({ go });
    const probe = render(<HeldProbe />);
    fireEvent.click(sendBtn()!);
    const t = render(toastOf()(1));
    await hold();
    fireEvent.click(t.container.querySelector('[data-action="undo"]')!);
    expect(answerCalls()).toHaveLength(1);
    expect(String(vi.mocked(toast.info).mock.calls[0]?.[0])).toContain('已經送出');
    expect(go).toHaveBeenLastCalledWith(hrefOf('now'));
    expect(probe.container.textContent).toContain(ID + '@' + SESSION.gateAt);
    expect(vi.mocked(toast.dismiss)).toHaveBeenCalledWith(1);
  });
  it('the crumb starts at 現在, and 取消 goes back there without sending', () => {
    page();
    const crumb = document.querySelector('[data-block="gate-head"] nav')!;
    expect([...crumb.querySelectorAll('a')].map((a) => a.textContent + ' ' + a.getAttribute('href')))
      .toEqual(['現在 ' + hrefOf('now'), 'TODO 全表盤點 ' + hrefOf('work', ID)]);
    expect(card().querySelector('[data-action="gate-cancel"]')!.getAttribute('href')).toBe(hrefOf('now'));
    expect(answerCalls()).toHaveLength(0);
  });
  it('回工作 opens the work page and 看對話 its chat tab', () => {
    page();
    expect(screen.getByRole('link', { name: '回工作' }).getAttribute('href')).toBe(hrefOf('work', ID));
    expect(screen.getByRole('link', { name: '看對話' }).getAttribute('href')).toBe(hrefOf('work', ID, 'chat'));
  });
  it('board marks write the 標記 line, the attach line counts every change, and the answer carries the line', async () => {
    page();
    expect(card().textContent).toContain('白板沒有改動，只送出答案');
    fireEvent.click(screen.getByRole('button', { name: '假改動' }));
    expect(freeBox().value).toBe('標記：pane「Pane 概覽」');
    expect(card().textContent).toContain('連同 2 個白板改動一起送出');
    expect(document.querySelector('[data-block="board-changes"]')!.textContent).toContain('v2_gate');
    fireEvent.click(sendBtn()!);
    await hold();
    expect(JSON.parse(bodyOf().get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)\n標記：pane「Pane 概覽」' });
  });
  it('a refusal puts the form back with why and next, and the board editable again', async () => {
    reply = { status: 409, text: 'not waiting' };
    page();
    const probe = render(<HeldProbe />);
    fireEvent.click(sendBtn()!);
    expect(probe.container.textContent).toContain(ID + '@' + SESSION.gateAt);
    await hold();
    expect(probe.container.textContent).not.toContain(ID + '@');
    expect(card().querySelector('[role="alert"]')!.textContent).toContain('這個關卡已經不在等了');
    expect(sendBtn()).not.toBeNull();
    expect(board().getAttribute('data-readonly')).toBe('false');
    expect(vi.mocked(toast.error)).toHaveBeenCalled();
  });
  it('a multiSelect question starts unpicked, and free text alone answers it', () => {
    page({ session: { pending: { questions: [{ question: Q, options: OPTS, multiSelect: true }] } } });
    expect(sendBtn()!.disabled).toBe(true);
    expect(sendBtn()!.textContent).toBe('每一題選一個答案才能送出');
    fireEvent.change(freeBox(), { target: { value: '先看 Pane' } });
    expect(sendBtn()!.disabled).toBe(false);
    expect(sendBtn()!.textContent).toBe('送出「自己的答案」');
  });
  it('a digit picks the single question and Ctrl+Enter sends', () => {
    page();
    const root = document.querySelector('[data-block="gate-page"]')!;
    fireEvent.keyDown(root, { key: '2' });
    expect(sendBtn()!.textContent).toBe('送出「再改設計」');
    fireEvent.keyDown(root, { key: 'Enter', ctrlKey: true });
    expect(render(toastOf()(1)).container.textContent).toContain('已送出「再改設計」');
  });
  it('the mic fills the field, reads 錄音中，按一下停止 while on, and never sends', () => {
    Object.assign(window, { webkitSpeechRecognition: FakeRec });
    page();
    const mic = card().querySelector('[data-action="mic"]') as HTMLButtonElement;
    expect(mic.textContent).toBe('用講的');
    fireEvent.click(mic);
    expect(mic.getAttribute('aria-pressed')).toBe('true');
    expect(mic.textContent).toBe('錄音中，按一下停止');
    act(() => FakeRec.last!.onresult!({ results: [Object.assign([{ transcript: '先看 Pane' }], { isFinal: true })] }));
    expect(freeBox().value).toBe('先看 Pane');
    fireEvent.click(mic);
    expect(FakeRec.last!.stop).toHaveBeenCalled();
    expect(mic.getAttribute('aria-pressed')).toBe('false');
    expect(answerCalls()).toHaveLength(0);
  });
  it('a session not at a gate keeps the board read-only and offers no answer; an unlisted id says so', () => {
    const { unmount } = page({ session: { gateAt: null, pending: null } });
    expect(board().getAttribute('data-readonly')).toBe('true');
    expect(sendBtn()).toBeNull();
    expect(card().textContent).toContain('沒有停在關卡');
    unmount();
    page({ sessions: [] });
    expect(document.querySelector('[data-block="gate-page"]')!.getAttribute('data-state')).toBe('empty');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('找不到這個 session');
    expect(screen.getByRole('link', { name: '工作' }).getAttribute('href')).toBe(hrefOf('work'));
  });
  it('a mark added while the mic is on survives the next recognizer result and goes out with the answer', async () => {
    Object.assign(window, { webkitSpeechRecognition: FakeRec });
    page();
    fireEvent.click(card().querySelector('[data-action="mic"]')!);
    fireEvent.click(screen.getByRole('button', { name: '假改動' }));
    act(() => FakeRec.last!.onresult!({ results: [[{ transcript: '先看 Pane' }]] }));
    expect(freeBox().value).toBe('先看 Pane\n標記：pane「Pane 概覽」');
    fireEvent.click(sendBtn()!);
    await hold();
    expect(JSON.parse(bodyOf().get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)\n先看 Pane\n標記：pane「Pane 概覽」' });
  });
  it('clicking a radio picks that option alone; checkboxes turn on and off', () => {
    const { unmount } = page();
    fireEvent.click(screen.getByRole('radio', { name: /收工/ }));
    expect(sendBtn()!.textContent).toBe('送出「收工」');
    expect((screen.getAllByRole('radio') as HTMLInputElement[]).filter((r) => r.checked).map((r) => r.value)).toEqual(['收工']);
    unmount();
    page({ session: { pending: { questions: [{ question: Q, options: OPTS, multiSelect: true }] } } });
    fireEvent.click(screen.getByRole('checkbox', { name: /再改設計/ }));
    expect(sendBtn()!.textContent).toBe('送出「再改設計」');
    fireEvent.click(screen.getByRole('checkbox', { name: /收工/ }));
    expect(sendBtn()!.textContent).toBe('送出「2 個選項」');
    fireEvent.click(screen.getByRole('checkbox', { name: /再改設計/ }));
    expect(sendBtn()!.textContent).toBe('送出「收工」');
  });
  it('digits typed in the answer field or with the board focused do not pick an option', () => {
    page();
    fireEvent.keyDown(freeBox(), { key: '2' });
    fireEvent.keyDown(screen.getByRole('button', { name: '假改動' }), { key: '3' });
    expect(sendBtn()!.textContent).toBe('送出「Go to Plan」');
  });
  it('a recognizer error says why and the end of that run keeps the message', () => {
    Object.assign(window, { webkitSpeechRecognition: FakeRec });
    page();
    const mic = card().querySelector('[data-action="mic"]') as HTMLButtonElement;
    const status = () => card().querySelector('[role="status"]')!.textContent;
    fireEvent.click(mic);
    act(() => { FakeRec.last!.onerror!({ error: 'not-allowed' }); FakeRec.last!.onend!(); });
    expect(status()).toBe('沒有麥克風權限：到瀏覽器設定允許');
    expect(mic.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(mic);
    act(() => { FakeRec.last!.onerror!({ error: 'no-speech' }); FakeRec.last!.onend!(); });
    expect(status()).toBe('沒聽清楚：再按一次麥克風');
    fireEvent.click(mic);
    act(() => FakeRec.last!.onend!());
    expect(status()).toBe('聽好了：可以改字，按送出才會送');
  });
  it('before the first read it shows loading, and a failed read shows why and next', () => {
    const draw = (load: typeof LOAD | { loading: boolean; hasData: boolean; error: { why: string; next: string } | null; readAt: number | null }) =>
      render(<GatePage data={null} load={load} now={NOW} route={parseRoute('#/s/' + ID + '/gate')} go={() => {}} reload={() => {}} openGate={() => {}} />);
    const a = draw({ loading: true, hasData: false, error: null, readAt: null });
    expect(document.querySelector('[data-block="gate-page"]')!.getAttribute('data-state')).toBe('loading');
    expect(document.querySelector('[data-block="gate-page"]')!.getAttribute('aria-busy')).toBe('true');
    a.unmount();
    draw({ loading: false, hasData: false, error: { why: '連不上 station serve', next: '確認它還在跑' }, readAt: null });
    expect(document.querySelector('[data-block="gate-page"]')!.getAttribute('data-state')).toBe('error');
    expect(screen.getByRole('alert').textContent).toBe('連不上 station serve確認它還在跑');
  });
});

describe('markLine and answersOf', () => {
  it('markLine appends, replaces and removes the 標記 line, keeping typed lines', () => {
    const m = [{ node: 'a', kind: 'mark', text: 'A' }];
    expect(markLine('先看這裡', m)).toBe('先看這裡\n標記：a「A」');
    expect(markLine('先看這裡\n標記：old「x」', m)).toBe('先看這裡\n標記：a「A」');
    expect(markLine('先看這裡\n標記：a「A」', [])).toBe('先看這裡');
  });
  it('free text answers an unpicked question, and is added to question 1 when every question is picked', () => {
    const qs = [{ question: 'A', options: [] }, { question: 'B', options: [] }];
    expect(answersOf(qs, { 0: ['x'] }, '')).toBeNull();
    expect(answersOf(qs, { 0: ['x'] }, '我的話')).toEqual({ A: 'x', B: '我的話' });
    expect(answersOf(qs, { 0: ['x'], 1: ['y'] }, '附註')).toEqual({ A: 'x\n附註', B: 'y' });
    expect(answersOf(qs, { 0: ['x'] }, '標記：n「N」')).toBeNull();
  });
});

const DETAIL = (body: unknown) => 'window.STATION_DETAIL = window.STATION_DETAIL || {};\nwindow.STATION_DETAIL[' + JSON.stringify(ID) + '] = ' + JSON.stringify(body) + ';\n';
const REPORT = {
  gate: { stage: 'design', path: '.fankeel/build/task-1/design.md', text: '做法一句話：搬到 React\n規模：換殼', gate: { plain: { done: '畫了 12 頁 mockup', decide: '照這份設計進 plan' }, next: 'plan 拆 24 組' } },
  shells: [{ id: 'bee6xlceo', state: 'done', code: 0, command: 'await: survey stage agent', startedAt: '2026-11-17T01:00:00Z' }],
};
const flush = () => act(async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); });
const report = () => document.querySelector('[data-block="gate-report"]') as HTMLElement;
const shells = () => document.querySelector('[data-block="gate-shells"]') as HTMLElement;
// design §3：server 用 lib/mdhtml.js reportHtml 轉好的本文；沒有 ## 的報告依結構切成 section[id]，path:line 是 md-ref 連結。
const HTML_TEXT = '# Survey\n\n- scripts/await.js:409 — pageLine 只印 page:\n- modules: lib/act.js — touched\n\n```json gate\n{"plain":{}}\n```';
const HTML = '<section id="r-1"><ul><li><a class="md-ref" href="#/files?path=scripts%2Fawait.js&amp;mode=content&amp;line=409">scripts/await.js:409</a> — pageLine 只印 page:</li></ul></section>'
  + '<section id="r-2"><ul><li>modules: lib/act.js — touched</li></ul></section>';
const HTML_REPORT = { ...REPORT, gate: { ...REPORT.gate, text: HTML_TEXT, html: HTML, toc: [{ id: 'r-1', title: '檔案位置' }, { id: 'r-2', title: 'modules' }] } };
const fold = () => report().querySelector('[data-block="report-fold"]') as HTMLDetailsElement | null;

describe('GatePage 報告本文（gate-report design §3）', () => {
  it('bodyLines counts the lines above the closing json gate block', () => {
    expect(bodyLines(HTML_TEXT)).toBe(4);
    expect(bodyLines('a\nb')).toBe(2);
    expect(bodyLines('a\n\n```json gate\n{}\n```\n')).toBe(1);
  });
  it('with html the fold draws the rendered body, a 跳到 row and 看原稿, and no <pre> until 看原稿 opens', async () => {
    other = { status: 200, text: DETAIL(HTML_REPORT) };
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBeNull();
    expect(fold()!.querySelector('summary')!.textContent).toContain('報告本文 4 行');
    const body = fold()!.querySelector('[data-block="report-body"]')!;
    expect(body.querySelectorAll('section[id]')).toHaveLength(2);
    expect(body.querySelector('a.md-ref')!.getAttribute('href')).toBe('#/files?path=scripts%2Fawait.js&mode=content&line=409');
    const jumps = [...fold()!.querySelectorAll('[data-block="report-toc"] a[data-action="toc-jump"]')].map((a) => [a.textContent, a.getAttribute('href')]);
    expect(jumps).toEqual([['檔案位置', '#r-1'], ['modules', '#r-2']]);
    expect(report().textContent).toContain('看原稿 8 行');
    expect(report().querySelector('pre')).toBeNull();
  });
  it('跳到 opens the fold without touching the hash route, and 看原稿 draws the raw text', async () => {
    other = { status: 200, text: DETAIL(HTML_REPORT) };
    page();
    await flush();
    const before = location.hash;
    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) { scrolled.push(this); };
    // the 跳到 row lives inside the fold, so it is only clickable once the fold is open
    fold()!.open = true;
    expect(fireEvent.click(fold()!.querySelector('a[data-action="toc-jump"]')!)).toBe(false);
    expect(scrolled.map((e) => e.id)).toEqual(['r-1']);
    expect(location.hash).toBe(before);
    expect(fireEvent.click(fold()!.querySelector('[data-block="report-toc"] a[data-action="raw-open"]')!)).toBe(false);
    const raw = report().querySelector('#rp-rawfold') as HTMLDetailsElement;
    expect(raw.open).toBe(true);
    expect(scrolled.map((e) => e.id)).toEqual(['r-1', 'rp-rawfold']);
    expect(raw.querySelector('pre')!.textContent).toBe(HTML_TEXT);
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });
  it('without html it falls back to the raw <pre>, says why, and shows no 看原稿', async () => {
    other = { status: 200, text: DETAIL(REPORT) };
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBe('fallback');
    expect(report().querySelector('pre')!.textContent).toBe(REPORT.gate.text);
    expect(report().textContent).toContain('先照原稿顯示');
    expect(report().textContent).not.toContain('看原稿');
    expect(fold()).toBeNull();
  });
  it('a report that is only its gate block (html null) shows the plain rows, no fallback line and no <pre>', async () => {
    other = { status: 200, text: DETAIL({ ...REPORT, gate: { ...REPORT.gate, text: '```json gate\n{"plain":{}}\n```', html: null, toc: [] } }) };
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBeNull();
    expect(report().textContent).toContain('畫了 12 頁 mockup');
    expect(report().textContent).not.toContain('先照原稿顯示');
    expect(report().querySelector('pre')).toBeNull();
  });
});

describe('GatePage 報告與背景工作', () => {
  it("detailFrom reads this id's line of the two-line script", () => {
    expect(detailFrom(DETAIL(REPORT), ID)).toEqual(REPORT);
    expect(detailFrom(DETAIL(REPORT), 'other')).toBeNull();
    expect(detailFrom('window.STATION = {};', ID)).toBeNull();
  });
  it('draws the stage report, its plain rows, the full-text fold and the shells', async () => {
    other = { status: 200, text: DETAIL(REPORT) };
    page();
    await flush();
    for (const t of ['design 報告', '要你決定', '照這份設計進 plan', 'plan 拆 24 組', '報告全文 2 行']) expect(report().textContent).toContain(t);
    expect(shells().textContent).toContain('await: survey stage agent');
    expect(shells().textContent).toContain('exit 0');
  });
  it('a failed read says why, and 重新讀取報告 reads again', async () => {
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBe('error');
    expect(report().textContent).toContain('station 回了 404');
    other = { status: 200, text: DETAIL(REPORT) };
    fireEvent.click(report().querySelector('[data-action="retry"]')!);
    await flush();
    expect(fetchMock.mock.calls.filter((c) => c[0] === '/station/detail/' + ID + '.js')).toHaveLength(2);
    expect(report().textContent).toContain('design 報告');
  });
  it('no report and no shells are empty states, and the answer card still answers', async () => {
    other = { status: 200, text: DETAIL({ gate: null, shells: [] }) };
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBe('empty');
    expect(shells().getAttribute('data-state')).toBe('empty');
    expect(sendBtn()).not.toBeNull();
  });
  it('a report file that is there but cannot be opened names the path and says to check permissions', async () => {
    other = { status: 200, text: DETAIL({ gate: { stage: 'design', error: 'EACCES', path: '.fankeel/build/task-1/design.md' }, shells: [] }) };
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBe('error');
    expect(report().querySelector('[role="alert"]')!.textContent).toBe('讀不到 .fankeel/build/task-1/design.md：檔案在，但打不開。檢查檔案權限或有沒有被其他程式鎖住，再讀一次。');
    expect(report().querySelector('[data-action="retry"]')).not.toBeNull();
  });
  it("a report whose error is 'none' is the empty state, not an error", async () => {
    other = { status: 200, text: DETAIL({ gate: { stage: 'design', error: 'none', path: '.fankeel/build/task-1/design.md' }, shells: [] }) };
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBe('empty');
    expect(report().textContent).toContain('這一站還沒寫報告');
    expect(report().querySelector('[role="alert"]')).toBeNull();
  });
  it('shows the first five shells, counts the running ones and links the rest to the session', async () => {
    const list = Array.from({ length: 7 }, (_, i) => ({ id: 'sh' + i, state: i < 2 ? 'running' : 'done', code: i < 2 ? null : 0, command: 'cmd ' + i }));
    other = { status: 200, text: DETAIL({ gate: null, shells: list }) };
    page();
    await flush();
    const rows = shells().querySelectorAll('li');
    expect(rows).toHaveLength(5);
    expect(shells().querySelector('h2')!.textContent).toBe('背景工作 2 在跑 · 5 結束');
    expect(rows[0].getAttribute('data-state')).toBe('running');
    expect(rows[0].firstElementChild!.textContent).toBe('在跑');
    expect(rows[2].firstElementChild!.textContent).toBe('結束 · exit 0');
    const more = shells().querySelector('a')!;
    expect(more.textContent).toBe('其餘 2 個在「經過」分頁');
    expect(more.getAttribute('href')).toBe(hrefOf('work', ID, 'trail'));
  });
  it('a fetch that never reaches the server says 連不上 station serve', async () => {
    fetchMock.mockImplementationOnce(async () => { throw new TypeError('Failed to fetch'); });
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBe('error');
    expect(report().textContent).toContain('讀不到報告：連不上 station serve');
  });
  it('a body that breaks off mid-read says 讀取中斷, not that the server is down', async () => {
    fetchMock.mockImplementationOnce(async () => ({ status: 200, ok: true, text: async (): Promise<string> => { throw new TypeError('network error'); } }));
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBe('error');
    expect(report().textContent).toContain('讀不到報告：讀取中斷');
    expect(report().textContent).not.toContain('連不上 station serve');
  });
});

describe('GatePage 窄螢幕與觸控', () => {
  const css = readFileSync(resolve(__dirname, 'GatePage.css'), 'utf8');
  it('lifts the sticky footer above the bottom tab bar below md', () => {
    expect(css).toMatch(/@media \(max-width: 767px\) \{ \.gp-foot \{ inset-block-end: calc\(57px \+ env\(safe-area-inset-bottom\)\); \} \}/);
  });
  it('gives send, mic and 取消 a 44px touch height', () => {
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRec;
    page();
    expect(sendBtn()!.className).toContain('pointer-coarse:min-h-11');
    expect(card().querySelector('[data-action="mic"]')!.className).toContain('pointer-coarse:min-h-11');
    expect(card().querySelector('[data-action="gate-cancel"]')!.className).toContain('pointer-coarse:min-h-11');
  });
  it('points a failed report to the one above, not to the left', async () => {
    page();
    await flush();
    expect(shells().textContent).toContain('原因寫在上面的報告');
    expect(shells().textContent).not.toContain('左邊');
  });
  it('titles a stageless report without a stray space', async () => {
    other = { status: 200, text: DETAIL({ gate: { error: 'none' }, shells: [] }) };
    page();
    await flush();
    expect(report().querySelector('h2')!.textContent).toBe('這一站報告');
  });
});

describe('Gate 分頁（工作 › Gate，spec §3）', () => {
  const props = (go: (h: string) => void = vi.fn()): PageProps =>
    ({ data: { sessions: [SESSION], nonce: 'n1' }, load: LOAD, now: NOW, route: ROUTE, go, reload: () => {}, openGate: () => {} });
  const gateTab = () => reg.find((t) => t.key === 'gate')!;
  it('registers one tab: key gate, labelled Gate, with an icon', () => {
    expect(reg.map((t) => [t.key, t.label])).toEqual([['gate', 'Gate']]);
    expect(gateTab().icon).toBeTruthy();
  });
  it('the tab draws the answer card, the board, the report and the shells, but no page crumb', () => {
    render(gateTab().render(SESSION, props()) as ReactElement);
    expect(card()).not.toBeNull();
    expect(board().getAttribute('data-readonly')).toBe('false');
    expect(document.querySelector('[data-block="gate-report"]')).not.toBeNull();
    expect(document.querySelector('[data-block="gate-shells"]')).not.toBeNull();
    expect(document.querySelector('[data-block="gate-head"]')).toBeNull();
  });
  it('a digit picks and Ctrl+Enter sends from inside the tab', () => {
    render(gateTab().render(SESSION, props()) as ReactElement);
    const root = document.querySelector('[data-block="gate-page"]')!;
    fireEvent.keyDown(root, { key: '3' });
    expect(sendBtn()!.textContent).toBe('送出「收工」');
    fireEvent.keyDown(root, { key: 'Enter', ctrlKey: true });
    expect(render(toastOf()(1)).container.textContent).toContain('已送出「收工」');
  });
  it('送出 from the tab goes to 現在 and holds; 復原 sends nothing and comes back to the Gate tab', async () => {
    const go = vi.fn();
    render(gateTab().render(SESSION, props(go)) as ReactElement);
    fireEvent.click(sendBtn()!);
    expect(go).toHaveBeenCalledWith(hrefOf('now'));
    fireEvent.click(render(toastOf()(1)).container.querySelector('[data-action="undo"]')!);
    await hold();
    expect(answerCalls()).toHaveLength(0);
    expect(go).toHaveBeenLastCalledWith(hrefOf('work', ID, 'gate'));
  });
  it('inside Work the tab pads its own sides; the full page leaves that to the page shell', () => {
    render(gateTab().render(SESSION, props()) as ReactElement);
    expect(document.querySelector('[data-block="gate-page"]')!.classList).toContain('px-4');
    document.body.innerHTML = '';
    page();
    expect(document.querySelector('[data-block="gate-page"]')!.classList).not.toContain('px-4');
  });
  it('not at a gate, the tab points to 經過 instead of the old session page', () => {
    render(gateTab().render({ ...SESSION, gateAt: null, pending: null }, props()) as ReactElement);
    expect(card().querySelector('a')!.getAttribute('href')).toBe(hrefOf('work', ID, 'trail'));
  });
});

// spec §12（F2）：一份 56 列的 survey 報告，13 條 do now；第 8 條的標題帶反引號，Watch 段前有一段說明。
const TITLE = (id: string) => (id === 'now-8' ? '`/phone/attach`｜沒人呼叫' : '條目 ' + id + '｜標題');
const NOW_IDS = Array.from({ length: 13 }, (_, i) => 'now-' + (i + 1));
const SURVEY_TEXT = [
  '> fankeel map — 3338 markdown files', '', 'entries: 56 listed, 56 in TODO', '',
  '- do now：' + NOW_IDS.map(TITLE).join('；'), '', '## Ready', '',
  ...NOW_IDS.map((id, i) => '- ' + id + ' ' + TITLE(id) + ' — 證據 ' + id + ' — do now' + (i === 0 ? '（只要關檔）' : '')),
  ...['user-1', 'user-2'].map((id) => '- ' + id + ' ' + TITLE(id) + ' — 證據 — needs the user（要你在 Desktop 上親手點）'),
  '', '## Needs a decision', '',
  ...Array.from({ length: 5 }, (_, i) => '- dec-' + (i + 1) + ' ' + TITLE('dec-' + (i + 1)) + ' — 證據 — needs the user（本輪 gate 問）'),
  '', '## Blocked', '',
  ...Array.from({ length: 8 }, (_, i) => '- blk-' + (i + 1) + ' ' + TITLE('blk-' + (i + 1)) + ' — 證據 — waiting on 11-26'),
  '', '## Watch', '', '留著看的條目，下次盤點再看。', '',
  ...Array.from({ length: 28 }, (_, i) => '- watch-' + (i + 1) + ' ' + TITLE('watch-' + (i + 1)) + ' — keep'),
].join('\n');
const SURVEY = { gate: { stage: 'survey', path: '.fankeel/build/task-1/survey.md', text: SURVEY_TEXT, gate: { plain: { decide: '照這 13 條進 design' } } }, shells: [] };
const todosBlock = () => document.querySelector('[data-block="gate-todos"]') as HTMLElement | null;
const todoRows = () => [...document.querySelectorAll('[data-action="todo-open"]')] as HTMLButtonElement[];

describe('GatePage 盤點的 TODO 清單（spec §12，F2）', () => {
  it('gateTodosOf puts the 13 do-now rows on top in the do-now line order and the other 43 under their headings', () => {
    const l = gateTodosOf(SURVEY_TEXT)!;
    expect(l.now.map((t) => t.id)).toEqual(NOW_IDS);
    expect(l.now[0].note).toBe('只要關檔');
    expect(l.now[7]).toMatchObject({ id: 'now-8', title: '/phone/attach｜沒人呼叫', word: '馬上做', verdict: 'now' });
    expect(l.groups.map((g) => [g.key, g.name, g.rows.length])).toEqual([['Ready', 'Ready', 2], ['Needs a decision', '待決定', 5], ['Blocked', '卡住', 8], ['Watch', 'Watch', 28]]);
    expect(l.groups[0].rows[0]).toMatchObject({ id: 'user-1', verdict: 'user', word: '要你出手', note: '要你在 Desktop 上親手點' });
    expect(l.groups[2].rows[0]).toMatchObject({ id: 'blk-1', verdict: 'wait', word: '等條件', note: '等11-26' });
    expect(l.groups[3].rows[0]).toMatchObject({ id: 'watch-1', verdict: 'keep', word: '留著看', note: '' });
    expect(l.now.length + l.groups.reduce((n, g) => n + g.rows.length, 0)).toBe(56);
  });
  it('todo rows sit 8px apart and carry a visible focus ring and a right chevron', () => {
    render(<GateTodos list={gateTodosOf(SURVEY_TEXT)!} onOpen={() => {}} />);
    const row = todoRows()[0];
    expect(row.closest('ul')!.className.split(' ')).toEqual(expect.arrayContaining(['flex', 'flex-col', 'gap-2']));
    expect(row.className.split(' ')).toEqual(expect.arrayContaining(['focus-visible:ring-[3px]', 'focus-visible:ring-ring/50']));
    expect(row.textContent).toContain('›');
  });
  it('a report with no do-now line and no TODO rows is not a patrol', () => {
    expect(gateTodosOf('做法一句話：搬到 React\n規模：換殼')).toBeNull();
  });
  it('a do-now title with no row still lists, with no id and no group; a row with no known verdict says 沒寫結論', () => {
    const l = gateTodosOf(['- do now：`沒有這列`；有一列', '', '## Ready', '- a-1 有一列 — do now', '- b-2 沒結論的列', '- c-3 怪結論 — 證據 — maybe later'].join('\r\n'))!;
    expect(l.now).toEqual([
      { id: null, title: '沒有這列', verdict: 'now', word: '馬上做', note: '', group: '' },
      expect.objectContaining({ id: 'a-1', title: '有一列' }),
    ]);
    expect(l.groups).toHaveLength(1);
    expect(l.groups[0].rows).toEqual([
      expect.objectContaining({ id: 'b-2', title: '沒結論的列', verdict: 'other', word: '沒寫結論' }),
      expect.objectContaining({ id: 'c-3', title: '怪結論', verdict: 'other', word: 'maybe later', note: '證據' }),
    ]);
    render(<GateTodos list={l} onOpen={() => {}} />);
    expect(todoRows()[0].getAttribute('data-todo')).toBe('');
  });
  it('clicking a row in the second group opens its flattened index', () => {
    const l = gateTodosOf(SURVEY_TEXT)!;
    const onOpen = vi.fn();
    render(<GateTodos list={l} onOpen={onOpen} />);
    const second = document.querySelectorAll('[data-block="gate-todo-group"]')[1];
    fireEvent.click(second.querySelectorAll('[data-action="todo-open"]')[2]);
    expect(onOpen).toHaveBeenCalledWith(13 + 2 + 2);
  });
  it('a survey gate draws 56 rows verdict first, the 13 do-now on top, the groups folded below, all above the board', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    page({ session: { stage: 'survey' } });
    await flush();
    const rows = todoRows();
    expect(rows).toHaveLength(56);
    expect(rows.slice(0, 13).map((r) => r.getAttribute('data-todo'))).toEqual(NOW_IDS);
    expect(rows.map((r) => r.getAttribute('data-index'))).toEqual(rows.map((_, i) => String(i)));
    expect(rows[0].firstElementChild!.textContent).toBe('馬上做');
    expect(rows[0].textContent).toContain('條目 now-1｜標題（now-1）');
    expect(rows[0].textContent).toContain('只要關檔');
    expect(rows[0].className).toContain('pointer-coarse:min-h-12');
    const groups = [...todosBlock()!.querySelectorAll('[data-block="gate-todo-group"]')] as HTMLDetailsElement[];
    expect(groups.map((g) => g.querySelector('summary')!.textContent)).toEqual(['Ready 2 條', '待決定 5 條', '卡住 8 條', 'Watch 28 條']);
    expect(groups.every((g) => !g.open)).toBe(true);
    expect(todosBlock()!.textContent).toContain('13 條這輪要帶，另外看過 43 條');
    expect(todosBlock()!.compareDocumentPosition(board()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it('GateTodos with only groups says no 另外看過 is missing and names the empty do-now; every verdict is on its row', () => {
    const row = (verdict: 'now' | 'user' | 'wait' | 'keep' | 'other', i: number) => ({ id: 'v-' + i, title: verdict, verdict, word: verdict, note: '', group: 'G' });
    const groups = [{ key: 'G', name: 'G', rows: (['user', 'wait', 'keep', 'other'] as const).map(row) }];
    render(<GateTodos list={{ now: [], groups }} onOpen={() => {}} />);
    expect(todosBlock()!.textContent).toContain('survey 這輪沒有判為 do now 的條目。');
    expect(todosBlock()!.textContent).toContain('另外看過 4 條');
    expect(todoRows().map((r) => r.getAttribute('data-verdict'))).toEqual(['user', 'wait', 'keep', 'other']);
    document.body.innerHTML = '';
    render(<GateTodos list={{ now: [row('now', 9)], groups: [] }} onOpen={() => {}} />);
    expect(todosBlock()!.textContent).not.toContain('另外看過');
    expect(todosBlock()!.textContent).not.toContain('沒有判為 do now');
    expect(todoRows()[0].getAttribute('data-verdict')).toBe('now');
  });
  it('a design report draws no TODO list even when its text has a Ready section of do-now rows', async () => {
    other = { status: 200, text: DETAIL({ gate: { ...REPORT.gate, stage: 'design', text: '## Ready\n\n- x-1 t — e — do now\n- x-2 u — e — do now' }, shells: [] }) };
    page();
    await flush();
    expect(todosBlock()).toBeNull();
  });
});

// station-data 的 projects[].todos（lib/station.js todoOf）：now-1、now-2 在這個專案，now-3 只在別的專案。
const PROJECTS = [{ todos: [
  { pkey: 'r/fankeel', folder: 'docs/90-agent/todo', open: [
    { id: 'now-1', title: '條目 now-1｜標題', state: 'ready', description: '只有 md', body: '來源：測試\n完成條件：點開看得到' },
    { id: 'now-2', title: '條目 now-2｜標題', state: 'ready', body: '來源：第二條' },
    { id: 'now-13', title: '條目 now-13｜標題', state: 'ready', body: '來源：最後一條' },
  ] },
  { pkey: 'r/Trovara', folder: 'x/todo', open: [{ id: 'now-3', title: '別專案的同名條目', state: 'ready' }] },
] }];
const SURVEY_SESSION = { ...SESSION, stage: 'survey', pkey: 'r/fankeel' } as Session;
const surveyPage = () => render(<GatePage data={{ sessions: [SURVEY_SESSION], nonce: 'n1', projects: PROJECTS }} load={LOAD} now={NOW}
  route={parseRoute('#/s/' + ID + '/gate')} go={() => {}} reload={() => {}} openGate={() => {}} />);
const todoPanel = () => document.querySelector('[data-block="todo-panel"]') as HTMLElement | null;
const panelTitle = () => todoPanel()!.querySelector('h2')!.textContent;

describe('GatePage 盤點清單的 TODO 面板（spec §12，F2）', () => {
  it('a row opens todo-panel in place of the list, steps in list order, and 關閉面板 brings the list back focused on that row', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    surveyPage();
    await flush();
    fireEvent.click(todoRows()[0]);
    expect(todosBlock()).toBeNull();
    expect(panelTitle()).toBe('條目 now-1｜標題');
    expect(todoPanel()!.textContent).toContain('第 1 / 56 條');
    expect((todoPanel()!.querySelector('[data-action="todo-prev"]') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(todoPanel()!.querySelector('[data-action="todo-next"]')!);
    expect(panelTitle()).toBe('條目 now-2｜標題');
    fireEvent.click(todoPanel()!.querySelector('[data-action="todo-prev"]')!);
    expect(panelTitle()).toBe('條目 now-1｜標題');
    expect(sendBtn()).not.toBeNull();
    const close = todoPanel()!.querySelector('[data-action="close-todo"]')!;
    expect(close.getAttribute('href')).toBe(hrefOf('gate', ID));
    fireEvent.click(close);
    expect(todoPanel()).toBeNull();
    expect(todoRows()).toHaveLength(56);
    expect(document.activeElement).toBe(todoRows()[0]);
  });
  it('a row the station has no entry for in this project opens the empty panel naming its id, and closes back', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    surveyPage();
    await flush();
    fireEvent.click(todoRows()[2]);
    expect(todoPanel()!.getAttribute('data-state')).toBe('empty');
    expect(todoPanel()!.textContent).toContain('now-3');
    fireEvent.click(todoPanel()!.querySelector('[data-action="close-todo"]')!);
    expect(todoPanel()).toBeNull();
    expect(document.activeElement).toBe(todoRows()[2]);
  });
  it('inside 工作 › Gate the panel closes to the Gate tab', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    const tab = reg.find((t) => t.key === 'gate')!;
    render(tab.render(SURVEY_SESSION, { data: { sessions: [SURVEY_SESSION], nonce: 'n1', projects: PROJECTS }, load: LOAD, now: NOW, route: ROUTE, go: () => {}, reload: () => {}, openGate: () => {} }) as ReactElement);
    await flush();
    fireEvent.click(todoRows()[1]);
    expect(panelTitle()).toBe('條目 now-2｜標題');
    expect(todoPanel()!.querySelector('[data-action="close-todo"]')!.getAttribute('href')).toBe(hrefOf('work', ID, 'gate'));
  });
  it('inside 工作 › Gate, 關閉面板 closes in place and the Gate tab stays', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    const tab = reg.find((t) => t.key === 'gate')!;
    render(tab.render(SURVEY_SESSION, { data: { sessions: [SURVEY_SESSION], nonce: 'n1', projects: PROJECTS }, load: LOAD, now: NOW, route: ROUTE, go: () => {}, reload: () => {}, openGate: () => {} }) as ReactElement);
    await flush();
    fireEvent.click(todoRows()[1]);
    fireEvent.click(todoPanel()!.querySelector('[data-action="close-todo"]')!);
    expect(todoPanel()).toBeNull();
    expect(todoRows()).toHaveLength(56);
    expect(document.activeElement).toBe(todoRows()[1]);
  });
  it('下一條 from the last do-now row goes on to the first grouped row', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    surveyPage();
    await flush();
    const first = todoRows()[13].getAttribute('data-todo')!;
    fireEvent.click(todoRows()[12]);
    fireEvent.click(todoPanel()!.querySelector('[data-action="todo-next"]')!);
    expect(todoPanel()!.textContent).toContain(first);
  });
  it('關閉面板 on a grouped row reopens its group and puts the focus back on that row, also after 下一條 past the last do-now row', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    surveyPage();
    await flush();
    const closeIt = () => fireEvent.click(todoPanel()!.querySelector('[data-action="close-todo"]')!);
    fireEvent.click(todoRows()[14]);
    closeIt();
    expect(document.activeElement).toBe(todoRows()[14]);
    expect((document.activeElement!.closest('details') as HTMLDetailsElement).open).toBe(true);
    fireEvent.click(todoRows()[12]);
    fireEvent.click(todoPanel()!.querySelector('[data-action="todo-next"]')!);
    closeIt();
    expect(document.activeElement).toBe(todoRows()[13]);
    expect((document.activeElement!.closest('details') as HTMLDetailsElement).open).toBe(true);
  });
  it('a report that shrinks under an open row drops the panel instead of leaving it dangling', async () => {
    const stale = (g: typeof SURVEY.gate) => DETAIL({ ...SURVEY, gate: { ...g, error: 'stale' } });
    const shortText = SURVEY_TEXT.split('\n').filter((l) => !/^- (watch|blk|dec|user)-/.test(l)).join('\n');
    other = { status: 200, text: stale(SURVEY.gate) };
    surveyPage();
    await flush();
    fireEvent.click(todoRows()[55]);
    expect(todoPanel()).not.toBeNull();
    other = { status: 200, text: stale({ ...SURVEY.gate, text: shortText }) };
    fireEvent.click(document.querySelector('[data-action="retry"]')!);
    await flush();
    expect(todoRows()).toHaveLength(13);
    expect(todoPanel()).toBeNull();
    other = { status: 200, text: stale(SURVEY.gate) };
    fireEvent.click(document.querySelector('[data-action="retry"]')!);
    await flush();
    expect(todoRows()).toHaveLength(56);
    expect(todoPanel()).toBeNull();
  });
  it('a ctrl-click or middle-click on 關閉面板 is left to the browser: the panel stays', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    surveyPage();
    await flush();
    fireEvent.click(todoRows()[0]);
    const close = () => todoPanel()!.querySelector('[data-action="close-todo"]')!;
    fireEvent.click(close(), { ctrlKey: true });
    fireEvent.click(close(), { metaKey: true });
    fireEvent.click(close(), { shiftKey: true });
    fireEvent.click(close(), { altKey: true });
    fireEvent.click(close(), { button: 1 });
    expect(todoPanel()).not.toBeNull();
    fireEvent.click(close());
    expect(todoPanel()).toBeNull();
  });
});

describe('GatePage 盤點的 TODO 清單：line 1 以 id 開頭（pane-35）', () => {
  const PICKED = readFileSync(resolve(__dirname, '../../../tests/fixtures/pane-survey/task-20261125T124742-survey.md'), 'utf8');
  it('the 2026-11-25 report gives all 30 do-now rows their id, and every row opens by it', () => {
    const l = gateTodosOf(PICKED)!;
    expect(l.now).toHaveLength(30);
    expect(l.now.filter((t) => !t.id)).toEqual([]);
    expect(l.now[0]).toMatchObject({ id: 'ask-5', title: 'ask 一次只收一題', verdict: 'now' });
    expect(l.now[29]).toMatchObject({ id: 'pane-34', title: 'Pane TODO survey 開著卻空白' });
    render(<GateTodos list={l} onOpen={() => {}} />);
    expect(todoRows().slice(0, 30).map((b) => b.getAttribute('data-todo'))).toEqual(l.now.map((t) => t.id));
  });
  it('a leading id with no row keeps its id; an item with no id still falls back to its title', () => {
    const l = gateTodosOf(['- do now：a-1 改寫過；z-9 沒有這列；有一列', '', '## Ready', '- a-1 原本的長標題 — do now', '- b-2 有一列 — do now'].join('\n'))!;
    expect(l.now).toEqual([
      expect.objectContaining({ id: 'a-1', title: '原本的長標題' }),
      { id: 'z-9', title: '沒有這列', verdict: 'now', word: '馬上做', note: '', group: '' },
      expect.objectContaining({ id: 'b-2', title: '有一列' }),
    ]);
  });
});

const strip = (f: string) => readFileSync(resolve(__dirname, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** Every declaration of the rules that list sel as one of their selectors (Mobile.test.tsx:38). */
const rule = (src: string, sel: string) => [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(/,(?![^()]*\))/).map((x) => x.trim()).includes(sel)).map((m) => m[2]).join(';');

describe('報告本文的 css（lib/mdhtml.js reportHtml 的元素）', () => {
  const gate = strip('GatePage.css');
  const v3 = strip('../v3/task/gate.css');
  it('a md-kv dl lays its <div> rows into the two-column grid', () => {
    expect(rule(gate, '.rp-body dl')).toMatch(/grid-template-columns/);
    expect(rule(gate, '.rp-body dl div')).toMatch(/display:\s*contents/);
  });
  it('blocks inside a section are spaced, and sections further apart', () => {
    expect(rule(gate, '.rp-body section > * + *')).toMatch(/margin-block-start:\s*8px/);
    expect(rule(gate, '.rp-body section + section')).toMatch(/margin-block-start:\s*24px/);
  });
  it('the sticky 跳到 row is static below md, and above md the jump margin covers three wrapped rows (3x44 + 2x8 + 2x8 padding + 2 border = 166)', () => {
    expect(gate).toMatch(/@media \(max-width: 767px\) \{[^@]*\.rp-toc \{[^}]*position:\s*static/);
    const wide = gate.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    const m = /scroll-margin-block-start:\s*(\d+)px/.exec(rule(wide, '.rp-body [id]'));
    expect(Number(m?.[1])).toBeGreaterThanOrEqual(166);
    // below md the toc is static, but Shell's sticky header (min-h-14, more when it wraps) still covers the top: Review.css's 72px
    expect(gate).toMatch(/@media \(max-width: 767px\) \{[^@]*\.rp-body \[id\][^{]*\{[^}]*scroll-margin-block-start:\s*72px/);
  });
  it('v3 .gp3-md: 44px path:line links, CJK line-height, tables scroll in their own box, long lines wrap', () => {
    const ref = rule(v3, '.gp3-md a.md-ref');
    expect(ref).toMatch(/min-block-size:\s*44px/);
    expect(ref).toMatch(/display:\s*inline-flex/);
    const md = rule(v3, '.gp3-md');
    expect(md).toMatch(/line-height:\s*1\.75/);
    expect(md).toMatch(/overflow-wrap:\s*anywhere/);
    expect(rule(v3, '.gp3-md .md-table')).toMatch(/overflow-x:\s*auto/);
    expect(rule(v3, '.gp3-md pre')).toMatch(/white-space:\s*pre-wrap/);
    expect(rule(v3, '.gp3-md dl div')).toMatch(/display:\s*contents/);
    // 44px md-ref targets in neighbouring items keep 8px between them
    expect(rule(v3, '.gp3-md li + li')).toMatch(/margin-block-start:\s*8px/);
  });
  it('v3 .gp3-md: a path:line link that wraps under another keeps 8px from it (4px margin above and below each)', () => {
    expect(rule(v3, '.gp3-md a.md-ref')).toMatch(/margin-block:\s*4px/);
  });
  it('v3 at 720px and below: the page is the one scroller, the report and the options flow in it, the fold summary is 44px', () => {
    const narrow = /@media \(max-width: 720px\) \{([^@]*)\n\}/.exec(v3)?.[1] ?? '';
    expect(rule(narrow, '.gp3')).toMatch(/overflow-y:\s*auto/);
    expect(rule(narrow, '.gp3-body')).toMatch(/flex:\s*none/);
    expect(rule(narrow, '.gp3-read')).toMatch(/overflow:\s*visible/);
    expect(rule(narrow, '.gp3-ans')).toMatch(/overflow:\s*visible/);
    expect(rule(v3, '.gp3-fold > summary')).toMatch(/min-block-size:\s*44px/);
  });
});

describe('station-ui-26 點擊區 44x44', () => {
  const gate = strip('GatePage.css');
  const work = strip('Work.css');
  it('the option input covers its whole label, transparent, as Mobile.css does for the photo input', () => {
    expect(rule(gate, '.gp-opt')).toMatch(/position:\s*relative/);
    const input = rule(gate, '.gp-opt > input');
    expect(input).toMatch(/position:\s*absolute/);
    expect(input).toMatch(/inset:\s*0/);
    expect(input).toMatch(/inline-size:\s*100%/);
    expect(input).toMatch(/block-size:\s*100%/);
    expect(input).toMatch(/margin:\s*0/);
    expect(input).toMatch(/opacity:\s*0/);
    expect(input).not.toMatch(/outline:\s*none/);
  });
  it('a drawn mark stands in for the native circle or box, one per option, round for radio and square for checkbox', () => {
    page();
    const opts = [...card().querySelectorAll('label.gp-opt')];
    expect(opts.length).toBe(3);
    for (const o of opts) {
      const m = o.querySelector(':scope > .gp-mark');
      expect(m, o.textContent ?? '').toBeTruthy();
      expect(m!.getAttribute('aria-hidden')).toBe('true');
      expect(m!.getAttribute('data-kind')).toBe('dot');
    }
    expect(rule(gate, '.gp-mark')).toMatch(/inline-size:\s*16px/);
    expect(rule(gate, '.gp-mark[data-kind="box"]')).toMatch(/border-radius:\s*4px/);
    expect(rule(gate, '.gp-opt:has(input:checked) .gp-mark')).toMatch(/background:\s*var\(--primary\)/);
  });
  it('the splitter box is 44px across and still takes 4px of the row; its line is the ::before', () => {
    const split = rule(work, '.wk-split');
    expect(split).toMatch(/flex:\s*0 0 44px/);
    expect(split).toMatch(/width:\s*44px/);
    expect(split).toMatch(/margin-inline:\s*-20px/);
    expect(split).toMatch(/background:\s*transparent/);
    expect(rule(work, '.wk-split::before')).toMatch(/inline-size:\s*4px/);
    const tall = rule(work, '.wk-dock[data-side="bottom"] .wk-split');
    expect(tall).toMatch(/height:\s*44px/);
    expect(tall).toMatch(/margin-block:\s*-20px/);
    expect(rule(work, '.wk-dock[data-side="bottom"] .wk-split::before')).toMatch(/block-size:\s*4px/);
    expect(rule(work, '.wk-handle')).toMatch(/flex:\s*0 0 4px/);
  });
});

describe('v3 關卡頁的報告本文（gate-report design §3）', () => {
  afterEach(() => v3api.usePoll.mockReset());
  it('draws the server html under 依據 when the gate carries it', () => {
    v3api.usePoll.mockReturnValue({ data: { ...GATE_FX, html: HTML }, error: null, loading: false });
    render(<V3GatePage id={GATE_FX.id} />);
    const r = document.querySelector('.gp3-read [data-block="gate-report"]')!;
    expect(r.querySelectorAll('section[id]')).toHaveLength(2);
    // v3 is served under /v3 and parseV3 reads #/files as home, so the link goes to the v2 files page at /
    expect(r.querySelector('a.md-ref')!.getAttribute('href')).toBe('/#/files?path=scripts%2Fawait.js&mode=content&line=409');
    expect(document.querySelector('[data-block="gate-basis"]')).not.toBeNull();
  });
  it('draws no report block when the gate has no html, and the plain rows and basis stay', () => {
    v3api.usePoll.mockReturnValue({ data: GATE_FX, error: null, loading: false });
    render(<V3GatePage id={GATE_FX.id} />);
    expect(document.querySelector('[data-block="gate-report"]')).toBeNull();
    expect(document.querySelector('[data-block="gate-plain"]')!.textContent).toContain('首頁與任務頁重畫完');
    expect(document.querySelector('[data-block="gate-basis"]')).not.toBeNull();
  });
  it('folds a long report into a closed <details> whose 44px summary carries the 報告本文 heading; a short one reads in flow', () => {
    const long = HTML + '<section id="r-3"><p>' + '長'.repeat(700) + '</p></section>';
    v3api.usePoll.mockReturnValue({ data: { ...GATE_FX, html: long }, error: null, loading: false });
    const { unmount } = render(<V3GatePage id={GATE_FX.id} />);
    const r = document.querySelector('[data-block="gate-report"]')!;
    const d = r.querySelector<HTMLDetailsElement>('details.gp3-fold')!;
    expect(d.open).toBe(false);
    expect(d.querySelector(':scope > summary h2#gp3-rh')!.textContent).toBe('報告本文');
    expect(d.querySelector('.gp3-md section#r-3')).not.toBeNull();
    unmount();
    v3api.usePoll.mockReturnValue({ data: { ...GATE_FX, html: HTML }, error: null, loading: false });
    render(<V3GatePage id={GATE_FX.id} />);
    expect(document.querySelector('[data-block="gate-report"] details')).toBeNull();
    expect(document.querySelector('[data-block="gate-report"] > .gp3-md')).not.toBeNull();
  });
  // server 沒轉出報告送 html: null，只有 gate 的報告轉出 ''；兩種都不畫空的報告本文。
  it.each([['null', null], ['empty', '']])('draws no report block when html is %s', (_, html) => {
    v3api.usePoll.mockReturnValue({ data: { ...GATE_FX, html }, error: null, loading: false });
    render(<V3GatePage id={GATE_FX.id} />);
    expect(document.querySelector('[data-block="gate-report"]')).toBeNull();
    expect(document.querySelector('[data-block="gate-basis"]')).not.toBeNull();
  });
});
