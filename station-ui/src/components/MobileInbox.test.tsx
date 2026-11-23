// station-ui/src/components/MobileInbox.test.tsx — 等你收件匣（prototype.html inboxHTML）：列上答、復原、別台走 peer、離線列、範圍。
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALL, MobileInbox, inScope, scopeLabel } from './MobileInbox';
import type { MRow } from './MobileInbox';

// Group B's panel; here one button per option of the first question, sending it.
vi.mock('@/components/MobileAsk', () => ({
  MobileAsk: (p: { questions: { question: string; options: { label: string }[] }[]; compact?: boolean; onSend(a: Record<string, string>): void }) => (
    <div data-block="m-ask" data-compact={String(Boolean(p.compact))}>
      {p.questions[0].options.map((o) => <button key={o.label} type="button" onClick={() => p.onSend({ [p.questions[0].question]: o.label })}>{o.label}</button>)}
    </div>),
}));

const Q = 'Build -> Verify | fankeel : 進 verify？';
const ask = (n = 1, multi = false) => ({ plain: ['做了什麼：…'], questions: Array.from({ length: n }, (_, i) => ({ question: i ? Q + i : Q, header: 'Build→Verify', multiSelect: multi, options: [{ label: 'Go to Verify (Recommended)' }, { label: 'Stay in Build' }] })) });
const row = (id: string, more: Partial<MRow> = {}): MRow => ({ id, root: 'F:\\ymlab\\fankeel', task: '任務 ' + id, project: 'fankeel', stage: 'build', route: ['build', 'verify'], gate: true, state: 'gate', updated: 0, away: null, machine: 'pc', ask: ask(), ...more });
const hits: { url: string; body: URLSearchParams }[] = [];
let status = 201;
beforeEach(() => {
  hits.length = 0;
  status = 201;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    hits.push({ url, body: new URLSearchParams(init.body as URLSearchParams) });
    return new Response(status === 201 ? 'answered 1 question' : 'no gate is waiting on the station for this session', { status });
  }));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const draw = (rows: MRow[], scope = ALL, open = vi.fn()) => { render(<MobileInbox rows={rows} scope={scope} host="pc" open={open} />); return open; };
const wait5 = () => act(() => vi.advanceTimersByTimeAsync(5000));

describe('MobileInbox', () => {
  it('a one-question single-select ask is answered on the row: 已回答, 復原 for 5 s, then one POST /answer', async () => {
    draw([row('a')]);
    expect(screen.getByRole('heading', { name: '1 個在等你' })).toBeTruthy();
    expect(document.querySelector('[data-block="m-ask"]')!.getAttribute('data-compact')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Go to Verify (Recommended)' }));
    expect(screen.getByText('已回答 · Go to Verify')).toBeTruthy();
    expect(screen.getByRole('button', { name: '復原' })).toBeTruthy();
    expect(hits).toHaveLength(0);
    await wait5();
    expect(hits.map((h) => [h.url, h.body.get('id'), h.body.get('root'), h.body.get('answers')])).toEqual([['/answer', 'a', 'F:\\ymlab\\fankeel', JSON.stringify({ [Q]: 'Go to Verify (Recommended)' })]]);
    expect(screen.getByRole('status').textContent).toBe('已送出「任務 a」：Go to Verify');
  });
  it('復原 inside the 5 s cancels: nothing is posted and the options come back', async () => {
    draw([row('a')]);
    fireEvent.click(screen.getByRole('button', { name: 'Stay in Build' }));
    fireEvent.click(screen.getByRole('button', { name: '復原' }));
    await wait5();
    expect(hits).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Stay in Build' })).toBeTruthy();
  });
  it('a refused answer puts the row back and says why', async () => {
    status = 409;
    draw([row('a')]);
    fireEvent.click(screen.getByRole('button', { name: 'Stay in Build' }));
    await wait5();
    expect(screen.getByRole('status').textContent).toContain('這個關卡已經不在等了');
    expect(screen.getByRole('button', { name: 'Stay in Build' })).toBeTruthy();
  });
  it("another computer's row opens #/s/<id>?m=<machine> and answers through /station/peer/<machine>/answer", async () => {
    const open = draw([row('b', { machine: 'lab' })]);
    const link = screen.getByRole('link', { name: /任務 b/ });
    expect(link.getAttribute('href')).toBe('#/s/b?m=lab');
    fireEvent.click(link);
    expect(open).toHaveBeenCalledWith('b', 'lab');
    fireEvent.click(screen.getByRole('button', { name: 'Stay in Build' }));
    await wait5();
    expect(hits.map((h) => h.url)).toEqual(['/station/peer/lab/answer']);
  });
  it("the same session at its next gate shows that gate's options, not the last answer", async () => {
    const draw2 = (rows: MRow[]) => <MobileInbox rows={rows} scope={ALL} host="pc" open={vi.fn()} />;
    const { rerender } = render(draw2([row('a')]));
    fireEvent.click(screen.getByRole('button', { name: 'Stay in Build' }));
    await wait5();
    rerender(draw2([row('a', { stage: 'verify', ask: { plain: [], questions: [{ question: 'Verify -> Land | fankeel : 收工？', options: [{ label: 'Land (Recommended)' }] }] } })]));
    expect(screen.getByRole('button', { name: 'Land (Recommended)' })).toBeTruthy();
  });
  it('a session that left its gate and comes back to the same question shows the options again', async () => {
    const draw2 = (rows: MRow[]) => <MobileInbox rows={rows} scope={ALL} host="pc" open={vi.fn()} />;
    const { rerender } = render(draw2([row('a')]));
    fireEvent.click(screen.getByRole('button', { name: 'Stay in Build' }));
    await wait5();
    rerender(draw2([row('a', { gate: false, ask: null, state: 'running' })]));
    rerender(draw2([row('a')]));
    expect(screen.getByRole('button', { name: 'Stay in Build' })).toBeTruthy();
  });
  it("an earlier answer going out keeps a later row's held toast and its 復原", async () => {
    draw([row('a'), row('b')]);
    const tap = (id: string) => fireEvent.click(within(document.querySelector('[data-sid="' + id + '"]') as HTMLElement).getByRole('button', { name: 'Stay in Build' }));
    tap('a');
    await act(() => vi.advanceTimersByTimeAsync(2000));
    tap('b');
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(hits.map((h) => h.body.get('id'))).toEqual(['a']);
    expect(screen.getByRole('status').textContent).toContain('已回答「任務 b」');
    fireEvent.click(screen.getByRole('button', { name: '復原' }));
    await wait5();
    expect(hits).toHaveLength(1);
  });
  it('leaving the inbox while an answer is held sends nothing, and coming back shows the options', async () => {
    const { unmount } = render(<MobileInbox rows={[row('a')]} scope={ALL} host="pc" open={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Stay in Build' }));
    unmount();
    await wait5();
    expect(hits).toHaveLength(0);
    draw([row('a')]);
    expect(screen.getByRole('button', { name: 'Stay in Build' })).toBeTruthy();
  });
  it("an off machine's row says so under its own heading, with no answer buttons", () => {
    draw([row('a'), row('c', { machine: 'laptop', was: true, seen: 0 })]);
    const off = document.querySelector('[data-block="m-inbox-off"]') as HTMLElement;
    expect(within(off).getByRole('heading').textContent).toBe('離線機器上在等的 1 個');
    expect(off.textContent).toContain('laptop 離線');
    expect(off.querySelector('[data-block="m-ask"]')).toBeNull();
    expect(screen.getByRole('heading', { name: '1 個在等你' })).toBeTruthy();
  });
  it('two questions, or a multiSelect one, are answered on the session page', () => {
    const open = draw([row('d', { ask: ask(2) }), row('e', { ask: ask(1, true) })]);
    expect(document.querySelector('[data-block="m-ask"]')).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: '回答 2 題' }));
    expect(open).toHaveBeenCalledWith('d', undefined);
    expect(screen.getByRole('link', { name: '選答案' })).toBeTruthy();
  });
  it('a left swipe on a one-tap row sends its recommended option', async () => {
    draw([row('a', { ask: { plain: [], questions: [{ question: Q, options: [{ label: 'Stay' }, { label: 'Go (Recommended)' }] }] } })]);
    const li = document.querySelector('[data-sid="a"]')!;
    fireEvent.touchStart(li, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchEnd(li, { changedTouches: [{ clientX: 100, clientY: 110 }] });
    await wait5();
    expect(hits[0].body.get('answers')).toBe(JSON.stringify({ [Q]: 'Go (Recommended)' }));
  });
  it('a one-tap row with no (Recommended) option does not answer on a swipe, and the hint names no swipe', async () => {
    draw([row('a', { ask: { plain: [], questions: [{ question: Q, options: [{ label: 'Stay' }, { label: 'Go' }] }] } })]);
    const li = document.querySelector('[data-sid="a"]')!;
    fireEvent.touchStart(li, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchEnd(li, { changedTouches: [{ clientX: 100, clientY: 110 }] });
    await wait5();
    expect([hits.length, screen.queryByText(/往左滑/), screen.getByText(/點選項就送出/).textContent]).toEqual([0, null, '點選項就送出；送出後 5 秒內可以復原。']);
  });
  it('scope hides the rows outside it; nothing left says 都處理完了 and names the scope', () => {
    expect([inScope(row('a'), { machine: 'pc', project: null }), inScope(row('a'), { machine: null, project: 'thesis' })]).toEqual([true, false]);
    expect([scopeLabel(ALL), scopeLabel({ machine: 'pc', project: 'fankeel' })]).toEqual(['全部機器 · 全部專案', 'pc · fankeel']);
    draw([row('a'), row('f', { gate: false, ask: null, state: 'running' })], { machine: null, project: 'thesis' });
    expect(screen.getByRole('heading', { name: '都處理完了' })).toBeTruthy();
    expect(screen.getByText(/「全部機器 · thesis」沒有在等你的/)).toBeTruthy();
  });
});
