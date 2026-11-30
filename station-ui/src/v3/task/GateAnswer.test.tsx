// covers: v3-gate#gate-answer
// station-ui/src/v3/task/GateAnswer.test.tsx — G 組 Task 1：回答框的送出字、回條與被拒；api 與 pages 都換成假的。關卡頁 GatePage 已刪（station-ui-31），它那組測試一起拿掉。
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const api = vi.hoisted(() => ({ usePoll: vi.fn(), postAnswer: vi.fn() }));
vi.mock('../api', () => api);
import { GateAnswer, answerText, lastSent, usdText, waitText } from './GateAnswer';
import { GATE_FX, LONG_FX, QUESTION_FX, atFx } from './fixtures';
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
describe('GateAnswer interactions', () => {
  const radio = (i: number) => document.querySelectorAll<HTMLInputElement>('[data-action=pick]')[i];
  const pending = () => { let done!: (r: { ok: boolean; status: number; text: string }) => void; api.postAnswer.mockReturnValue(new Promise((r) => { done = r; })); return done; };
  it('a radio change picks that option, and clear-pick takes the pick back', () => {
    render(<GateAnswer gate={GATE_FX} />);
    fireEvent.click(radio(1));
    expect(radio(1).checked).toBe(true);
    expect(sendBtn().textContent).toBe('送出「先改這塊」');
    fireEvent.click(document.querySelector('[data-action=clear-pick]')!);
    expect(radio(1).checked).toBe(false);
    expect(sendBtn().textContent).toBe('送出回答');
    expect((sendBtn() as HTMLButtonElement).disabled).toBe(true);
    expect(document.querySelector('[data-action=clear-pick]')).toBeNull();
  });
  it('a digit typed in the textarea stays text and does not pick an option', () => {
    render(<GateAnswer gate={GATE_FX} />);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: '1' });
    expect(radio(0).checked).toBe(false);
    expect(sendBtn().textContent).toBe('送出回答');
  });
  it('a pick with typed text shows ＋你打的字 and sends the label, a newline, then the text', async () => {
    api.postAnswer.mockResolvedValue({ ok: true, status: 201, text: '' });
    render(<GateAnswer gate={GATE_FX} />);
    fireEvent.click(radio(0));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '補一句' } });
    expect(sendBtn().textContent).toBe('送出「照這樣，畫其餘」＋你打的字');
    await act(async () => { fireEvent.click(sendBtn()); });
    expect(api.postAnswer).toHaveBeenCalledWith(GATE_FX, { [QUESTION_FX]: '照這樣，畫其餘 (Recommended)\n補一句' });
    expect(screen.getByRole('status').textContent).toBe('已送出「照這樣，畫其餘」· 10:50');
  });
  it('⌘+Enter sends like Ctrl+Enter', async () => {
    api.postAnswer.mockResolvedValue({ ok: true, status: 201, text: '' });
    render(<GateAnswer gate={GATE_FX} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '好' } });
    await act(async () => { fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', metaKey: true }); });
    expect(api.postAnswer).toHaveBeenCalledWith(GATE_FX, { [QUESTION_FX]: '好' });
  });
  it('while busy and after 已送出 a second send and a digit key do nothing', async () => {
    const done = pending();
    render(<GateAnswer gate={GATE_FX} />);
    const root = document.querySelector('[data-block="gate-answer"]')!;
    fireEvent.keyDown(root, { key: '1' });
    await act(async () => { fireEvent.click(sendBtn()); });
    expect(sendBtn().textContent).toBe('送出中…');
    await act(async () => { fireEvent.keyDown(root, { key: 'Enter', ctrlKey: true }); });
    fireEvent.keyDown(root, { key: '2' });
    expect(api.postAnswer).toHaveBeenCalledTimes(1);
    expect(radio(0).checked).toBe(true);
    expect(radio(1).checked).toBe(false);
    await act(async () => { done({ ok: true, status: 201, text: '' }); });
    await act(async () => { fireEvent.keyDown(root, { key: 'Enter', ctrlKey: true }); });
    fireEvent.keyDown(root, { key: '3' });
    expect(api.postAnswer).toHaveBeenCalledTimes(1);
    expect(radio(2).checked).toBe(false);
    expect(document.querySelector('[data-action=clear-pick]')).toBeNull();
  });
  it('a rejected postAnswer is status 0: says station serve is unreachable and lets the user retry', async () => {
    api.postAnswer.mockRejectedValue(new Error('Failed to fetch'));
    render(<GateAnswer gate={GATE_FX} />);
    fireEvent.click(radio(2));
    await act(async () => { fireEvent.click(sendBtn()); });
    expect(screen.getByRole('status').textContent).toBe('沒有送出：連不上 station serve，確認它還在跑再送一次');
    expect(document.querySelector('[data-state=refused]')).toBeTruthy();
    expect((sendBtn() as HTMLButtonElement).disabled).toBe(false);
    expect(lastSent(GATE_FX.id)?.what).not.toBe('暫停');
  });
  it('a 400 shows the first line of the body', async () => {
    api.postAnswer.mockResolvedValue({ ok: false, status: 400, text: 'answers every question asked — 1 asked, 0 answered\nmore\n' });
    render(<GateAnswer gate={GATE_FX} />);
    fireEvent.click(radio(0));
    await act(async () => { fireEvent.click(sendBtn()); });
    expect(screen.getByRole('status').textContent).toBe('沒有送出：station 回了 400：answers every question asked — 1 asked, 0 answered');
  });
  it('the receipt line carries its full text in title in idle, refused and sent', async () => {
    const { container } = render(<GateAnswer gate={GATE_FX} />);
    const rc = () => container.querySelector('.ga-rcpt .clamp1')!;
    expect(rc().getAttribute('title')).toBe(rc().textContent);
    expect(rc().getAttribute('title')).toContain(LONG_FX);
    expect(rc().getAttribute('title')).toContain('選一項或打字之後才能送出');
    fireEvent.click(radio(0));
    expect(rc().getAttribute('title')).toBe(rc().textContent);
    expect(rc().getAttribute('title')).toContain('Ctrl/⌘+Enter');
    api.postAnswer.mockResolvedValue({ ok: false, status: 409, text: '' });
    await act(async () => { fireEvent.click(sendBtn()); });
    expect(rc().getAttribute('title')).toBe(rc().textContent);
    expect(rc().getAttribute('title')).toContain('沒有送出：這關已經不在等了');
    api.postAnswer.mockResolvedValue({ ok: true, status: 201, text: '' });
    await act(async () => { fireEvent.click(sendBtn()); });
    expect(rc().getAttribute('title')).toBe('已送出「照這樣，畫其餘」· 10:50');
    expect(rc().textContent).toBe(rc().getAttribute('title'));
  });
});
