import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOLD_MS } from '@/lib/answer.js';
import { parseRoute, type PageProps, type StationData } from '@/lib/route';
import { Session } from './Session';
const seen = vi.hoisted(() => ({ onMore: null as null | (() => void) }));
vi.mock('@/components/SessionTabs', () => ({
  SessionTimeline: () => '經過分頁', SessionCost: () => '花費分頁', SessionDispatch: () => '派工分頁',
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
const card = () => document.querySelector('[data-block="gate-card"]') as HTMLElement;
const answerBtn = () => card().querySelector('[data-action="answer"]') as HTMLButtonElement;
const head = () => document.querySelector('[data-block="session-head"]') as HTMLElement;
let answerStatus = 201, detailBody: string | null = null, paneBody: object | null = null, talkPages: Record<string, object> = {};
// The pane route answers 404 with readPane's reason as {error} (scripts/station.js:833); 'missing' is the only no-file one.
let paneMiss = 'missing', talkFail: Record<string, number> = {}, talkHang: string | null = null;
const net = vi.fn(async (url: string, _opts?: RequestInit) => {
  // 0: the POST never comes back (the page also reads detail and Pane, so a once-mock would hit those first).
  if (url === '/answer' && answerStatus === 0) return new Promise<Response>(() => {});
  if (url === '/answer') return new Response(answerStatus === 201 ? '' : 'not waiting', { status: answerStatus });
  if (url.startsWith('/station/detail/') && detailBody !== null) return new Response(detailBody, { status: 200 });
  if (url.startsWith('/station/pane/') && paneBody) return new Response(JSON.stringify(paneBody), { status: 200 });
  if (url.startsWith('/station/pane/')) return new Response(JSON.stringify({ error: paneMiss }), { status: 404 });
  if (talkHang && url.endsWith(talkHang)) return new Promise<Response>(() => {});
  if (url.startsWith('/station/talk/') && talkFail[url.split('from=')[1]]) return new Response('boom', { status: talkFail[url.split('from=')[1]] });
  const talk = url.startsWith('/station/talk/') ? talkPages[url.split('from=')[1]] : undefined;
  if (talk) return new Response(JSON.stringify(talk), { status: 200 });
  return new Response('not found', { status: 404 });
});
const posts = () => net.mock.calls.filter(([u]) => u === '/answer');
const sentAnswers = () => JSON.parse((posts()[0][1]!.body as URLSearchParams).get('answers')!);
const hold = () => act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
beforeEach(() => { answerStatus = 201; detailBody = null; paneBody = null; talkPages = {}; paneMiss = 'missing'; talkFail = {}; talkHang = null; net.mockClear(); vi.stubGlobal('fetch', net); vi.useFakeTimers(); });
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
    answerStatus = 0;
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

const DETAIL = { events: [{ t: NOW - 70 * MIN, kind: 'out', text: 'station parity inventory' }] };
// 細節檔照 lib/station.js:1280-1281 寫兩句：先保證全域物件在，再放這個 id 那一筆。
const script = (id: string, d: object) =>
  'window.STATION_DETAIL = window.STATION_DETAIL || {};\nwindow.STATION_DETAIL[' + JSON.stringify(id) + '] = ' + JSON.stringify(d) + ';';
const withDetail = { ...ROW, hasDetail: true };
const panel = () => document.querySelector('[role="tabpanel"]') as HTMLElement;
const aside = () => document.querySelector('[data-block="session-pane"]') as HTMLElement;
const talkCalls = () => net.mock.calls.map(([u]) => u).filter((u) => u.startsWith('/station/talk/'));
const paneCalls = () => net.mock.calls.filter(([u]) => u.startsWith('/station/pane/'));
const TALK = (from: number, n: number) => ({ total: 3, from, counts: { user: 2, claude: 1, compact: 0 }, skipped: {}, turns: Array.from({ length: n }, () => ({ kind: 'user', text: '開始' })) });

describe('Session tabs', () => {
  beforeEach(() => { vi.useRealTimers(); seen.onMore = null; });
  it('shows five tabs with 經過 selected, a click or ArrowRight goes to that tab, and no Pane file yet is said', async () => {
    const p = props();
    render(<Session {...p} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['經過', '花費', '派工', '對話', '任務卡']);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    fireEvent.click(tabs[3]);
    expect(p.go).toHaveBeenCalledWith('#/s/' + ID + '/talk');
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(p.go).toHaveBeenLastCalledWith('#/s/' + ID + '/cost');
    await waitFor(() => expect(aside().getAttribute('data-state')).toBe('none'));
    expect(aside().textContent).toContain('還沒有 Pane 檔');
  });
  it('經過 reads the two-statement detail script, mounts SessionTimeline, and keeps 攔截 under it', async () => {
    detailBody = script(ID, DETAIL);
    render(<Session {...props([withDetail])} />);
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
    const { rerender } = render(<Session {...props([withDetail])} />);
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
    render(<Session {...props([withDetail])} />);
    await waitFor(() => expect(panel().textContent).toContain('經過分頁'));
    expect(screen.getAllByRole('tab')[1].querySelector('[aria-label="沒有資料"]')).not.toBeNull();
  });
  it('the Pane aside shows the rows hooks/pane.ts wrote', async () => {
    paneBody = { at: NOW, rows: [{ block: 'stage', text: 'design 2/6 · 等你 4:00' }], away: null };
    render(<Session {...props()} />);
    await waitFor(() => expect(aside().getAttribute('data-state')).toBe('list'));
    expect(aside().textContent).toContain('design 2/6 · 等你 4:00');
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
    const { rerender } = render(<Session {...props([{ ...ROW, intercepts: { error: 'EACCES' } }])} />);
    expect(document.querySelector('[data-block="intercepts"] [role="alert"]')!.textContent).toContain('EACCES');
    rerender(<Session {...props([{ ...ROW, intercepts: { total: 0 } }])} />);
    expect(document.querySelector('[data-block="intercepts"]')!.textContent).toContain('沒有攔截');
  });
});

// mockup.html 的 state sheet 與控制項列：分頁鈕的載入與錯誤、Pane 的 loading／empty／error、任務卡的等你回答與 commit 列。
describe('Session tabs and Pane, the mockup states', () => {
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
  it('the Pane aside is a busy skeleton before the first read', () => {
    net.mockImplementationOnce(() => new Promise<Response>(() => {}));
    render(<Session {...props()} />);
    expect([aside().getAttribute('data-state'), aside().getAttribute('aria-busy')]).toEqual(['loading', 'true']);
    expect(aside().querySelectorAll('.sd-sk').length).toBeGreaterThan(0);
  });
  it('a Pane file with no rows says nothing has run yet', async () => {
    paneBody = { at: NOW, rows: [], away: null };
    render(<Session {...props()} />);
    await waitFor(() => expect(aside().getAttribute('data-state')).toBe('empty'));
    expect(aside().textContent).toContain('這個 session 還沒派工、也沒開 shell');
  });
  it('a Pane read that fails for another reason than 404 is an alert, and 重新讀取 Pane reads again', async () => {
    net.mockImplementationOnce(async () => new Response('boom', { status: 500 }));
    render(<Session {...props()} />);
    await waitFor(() => expect(aside().getAttribute('data-state')).toBe('error'));
    expect(aside().querySelector('[role="alert"]')!.textContent).toContain('Pane 讀不到');
    paneBody = { at: NOW, rows: [{ block: 'stage', text: 'design 2/6' }], away: null };
    fireEvent.click(screen.getByRole('button', { name: '重新讀取 Pane' }));
    await waitFor(() => expect(aside().getAttribute('data-state')).toBe('list'));
    expect(paneCalls()).toHaveLength(2);
  });
  it('a Pane 404 for an unreadable file is an alert naming the reason, not 還沒有 Pane 檔', async () => {
    paneMiss = 'unreadable';
    render(<Session {...props()} />);
    await waitFor(() => expect(aside().getAttribute('data-state')).toBe('error'));
    expect(aside().querySelector('[role="alert"]')!.textContent).toContain('unreadable');
    expect(aside().textContent).not.toContain('還沒有 Pane 檔');
    paneMiss = 'missing';
    fireEvent.click(screen.getByRole('button', { name: '重新讀取 Pane' }));
    await waitFor(() => expect(aside().getAttribute('data-state')).toBe('none'));
  });
  it('the Pane aside lists the gates passed and the commands stopped while away', async () => {
    paneBody = { at: NOW, rows: [], away: { since: NOW - 30 * MIN, passed: ['survey'], stopped: [{ kind: 'release', command: 'node scripts/release.js' }] } };
    render(<Session {...props()} />);
    await waitFor(() => expect(aside().querySelector('[data-block="pane-away"]')).not.toBeNull());
    const away = aside().querySelector('[data-block="pane-away"]')!;
    for (const t of ['離開中 · 自 00:55', 'survey', 'release', 'node scripts/release.js']) expect(away.textContent).toContain(t);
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
  it('攔截 with hits counts them by hook and rule and lists the latest', () => {
    const m = { total: 3, byRule: [{ hook: 'guard', rule: 'no-stash', n: 3 }], recent: [{ at: '2026-11-17T01:20:00', hook: 'guard', rule: 'no-stash', digest: 'git stash', decision: 'deny' }] };
    render(<Session {...props([{ ...ROW, intercepts: m }])} />);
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
  it('below 1024px the Pane aside sorts after the tabs: the grid dissolves and the pane takes order 1', () => {
    expect(css).toMatch(/@media \(max-width: 1023px\) \{ \.sd-grid \{ display: contents; \} \.sd-grid > \.sd-pane \{ order: 1; \} \}/);
  });
});
