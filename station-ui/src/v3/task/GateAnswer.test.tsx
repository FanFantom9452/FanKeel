// covers: v3-gate#gate-page
// covers: v3-gate#gate-plain
// covers: v3-gate#gate-basis
// covers: v3-gate#gate-answer
// station-ui/src/v3/task/GateAnswer.test.tsx — G 組 Task 1：回答框的送出字、回條與被拒，關卡頁的四塊；api 與 pages 都換成假的。
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const api = vi.hoisted(() => ({ usePoll: vi.fn(), postAnswer: vi.fn() }));
vi.mock('../api', () => api);
const pages = vi.hoisted(() => [] as string[]);
vi.mock('../pages', () => ({ registerPage: (p: string) => { pages.push(p); } }));
import { GateAnswer, answerText, lastSent, usdText, waitText } from './GateAnswer';
import { GatePage } from './GatePage';
import { GATE_FX, QUESTION_FX, atFx } from './fixtures';
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(atFx(10, 50)); });
afterEach(() => { vi.useRealTimers(); api.postAnswer.mockReset(); api.usePoll.mockReset(); });
const sendBtn = () => screen.getByRole('button', { name: /送出|已送出/ });
describe('formatters', () => {
  it('answerText follows v2: label, typed, or label + newline + typed', () => {
    expect(answerText('', '  ')).toBeNull();
    expect(answerText('暫停', '')).toBe('暫停');
    expect(answerText('', ' 先改 ')).toBe('先改');
    expect(answerText('先改這塊', '任務名超過兩行時收起來')).toBe('先改這塊\n任務名超過兩行時收起來');
  });
  it('waitText and usdText use the mockup words', () => {
    expect([23 * 60e3, (8 * 60 + 53) * 60e3, (3 * 24 + 2) * 3600e3, null].map(waitText)).toEqual(['23 分', '8 時 53 分', '3 天 2 時', '—']);
    expect([312.8, 0.004, null].map(usdText)).toEqual(['$312.80', '<$0.01', '—']);
  });
});
describe('GateAnswer', () => {
  it('starts disabled, picks with a digit, sends the raw label and shows 已送出 · HH:MM', async () => {
    api.postAnswer.mockResolvedValue({ ok: true, status: 201, text: 'answered 1 question\n' });
    const { container } = render(<GateAnswer gate={GATE_FX} />);
    expect((sendBtn() as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/上一關 10:20 送出/)).toBeTruthy();
    fireEvent.keyDown(container.querySelector('[data-block="gate-answer"]')!, { key: '1' });
    expect(sendBtn().textContent).toBe('送出「照這樣，畫其餘」');
    await act(async () => { fireEvent.click(sendBtn()); });
    expect(api.postAnswer).toHaveBeenCalledWith(GATE_FX, { [QUESTION_FX]: '照這樣，畫其餘 (Recommended)' });
    expect(screen.getByRole('status').textContent).toBe('已送出「照這樣，畫其餘」· 10:50');
    expect((sendBtn() as HTMLButtonElement).disabled).toBe(true);
    expect(lastSent(GATE_FX.id)).toEqual({ what: '照這樣，畫其餘', at: Date.now() });
  });
  it('sends typed text alone, and says why on 409', async () => {
    api.postAnswer.mockResolvedValue({ ok: false, status: 409, text: 'no gate is waiting on the station for this session\n' });
    render(<GateAnswer gate={GATE_FX} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '先改這塊，任務名超過兩行時收起來' } });
    expect(sendBtn().textContent).toBe('送出你打的字');
    await act(async () => { fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', ctrlKey: true }); });
    expect(api.postAnswer).toHaveBeenCalledWith(GATE_FX, { [QUESTION_FX]: '先改這塊，任務名超過兩行時收起來' });
    expect(screen.getByRole('status').textContent).toContain('這關已經不在等了');
    expect((sendBtn() as HTMLButtonElement).disabled).toBe(false);
  });
  it('compact clamps descriptions to 2 lines with the full text in title', () => {
    const { container } = render(<GateAnswer gate={GATE_FX} compact />);
    const small = container.querySelector('.ga-ot small')!;
    expect(small.className).toBe('clamp2');
    expect(small.getAttribute('title')).toBe(GATE_FX.options[0].description);
    expect(screen.getByText('建議')).toBeTruthy();
  });
});
describe('GatePage', () => {
  it('reads /station/v3/s/<id>/gate and shows question, plain lines, basis and the form', () => {
    api.usePoll.mockReturnValue({ data: GATE_FX, error: null, loading: false });
    render(<GatePage id={GATE_FX.id} />);
    expect(api.usePoll).toHaveBeenCalledWith('/station/v3/s/' + GATE_FX.id + '/gate');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(QUESTION_FX);
    expect(screen.getByText('沒驗過或風險')).toBeTruthy();
    expect(screen.getByText(GATE_FX.basis[0].path)).toBeTruthy();
    expect(document.querySelector('[data-block="gate-answer"]')).toBeTruthy();
    expect(pages).toContain('gate');
  });
  it('tells 200 null (no gate report) from 404 (no such session)', () => {
    api.usePoll.mockReturnValue({ data: null, error: null, loading: false });
    const { rerender } = render(<GatePage id="ffffffff-0000" />);
    expect(document.querySelector('[data-block="gate-page"]')!.getAttribute('data-state')).toBe('empty');
    expect(screen.getByText(/現在沒有停在關卡/)).toBeTruthy();
    api.usePoll.mockReturnValue({ data: null, error: 'no such session', loading: false });
    rerender(<GatePage id="ffffffff-0001" />);
    expect(screen.getByText('找不到這個 session')).toBeTruthy();
  });
  it('an answered gate (lastAnswer newer than askedAt) shows the receipt from lastAnswer, never the form', () => {
    api.usePoll.mockReturnValue({ data: { ...GATE_FX, lastAnswer: { text: '暫停', at: atFx(10, 40) } }, error: null, loading: false });
    render(<GatePage id={GATE_FX.id} />);
    expect(document.querySelector('[data-block="gate-page"]')!.getAttribute('data-state')).toBe('answered');
    expect(document.querySelector('[data-block="gate-answer"]')).toBeNull();
    expect(screen.getByText('已送出「暫停」· 10:40')).toBeTruthy();
  });
});
