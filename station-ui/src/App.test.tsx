import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

it('draws the ready marker the file:// check looks for', () => {
  const { container } = render(<App />);
  expect(container.querySelector('[data-v2-ready="1"]')).not.toBeNull();
});

const ASK = (q: string) => ({ questions: [{ question: q, header: 'Survey→Design', options: [{ label: 'Go (Recommended)' }, { label: 'Stay' }] }] });
const sessionOf = (id: string, task: string, q: string, gateAt: number) => ({ id, root: 'F:\\ws', project: 'fankeel', task, state: 'live', gateAt, pending: ASK(q) });

describe('App hold, undo and refusal', () => {
  let sessions: ReturnType<typeof sessionOf>[];
  let answer: { status: number; text: string };
  let posts: number;

  beforeEach(() => {
    vi.useFakeTimers();
    const t = Date.now();
    sessions = [sessionOf('aaaaaaaa-1', '任務甲', '甲要進 design 嗎？', t - 120e3), sessionOf('bbbbbbbb-2', '任務乙', '乙要進 design 嗎？', t - 60e3)];
    answer = { status: 201, text: '' };
    posts = 0;
    vi.stubGlobal('fetch', async (url: string) => {
      if (url === '/answer') {
        posts++;
        return { ok: answer.status === 201, status: answer.status, text: async () => answer.text };
      }
      return { ok: true, status: 200, text: async () => 'window.STATION = ' + JSON.stringify({ nonce: 'n', sessions }) + ';\n' };
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  const cards = () => document.querySelector('[data-block="home-waiting"]')!.textContent!;
  const drawer = () => document.querySelector('[data-block="gate-drawer"]')?.textContent ?? null;
  const open = (task: string) => {
    const card = [...document.querySelectorAll('[data-block="home-waiting"] article')].find((a) => a.textContent!.includes(task))!;
    fireEvent.click(card.querySelector('[data-action="open-gate"]')!);
  };
  const send = () => fireEvent.click(document.querySelector('[data-block="gate-drawer"] [data-action="send"]')!);
  async function ready() {
    render(<App />);
    await pass(0);
    expect(cards()).toContain('任務甲');
  }

  it('submit closes the drawer and hides that card while the answer is held', async () => {
    await ready();
    open('任務甲');
    send();
    await pass(1000);
    expect(drawer()).toBeNull();
    expect(cards()).not.toContain('任務甲');
    expect(cards()).toContain('任務乙');
    expect(posts).toBe(0);
  });

  it('undo inside the hold reopens the drawer on that gate and shows the card again', async () => {
    await ready();
    open('任務甲');
    send();
    await pass(1000);
    fireEvent.click(document.querySelector('[data-block="toast"] [data-action="undo"]')!);
    await pass(0);
    expect(drawer()).toContain('甲要進 design 嗎？');
    expect(cards()).toContain('任務甲');
    await pass(6000);
    expect(posts).toBe(0);
  });

  it('a refused POST reopens its drawer when none is open', async () => {
    answer = { status: 409, text: 'not waiting' };
    await ready();
    open('任務甲');
    send();
    await pass(5100);
    expect(posts).toBe(1);
    expect(drawer()).toContain('甲要進 design 嗎？');
    expect(cards()).toContain('任務甲');
  });

  it('a refused POST leaves a second gate the user opened since in the drawer', async () => {
    answer = { status: 409, text: 'not waiting' };
    await ready();
    open('任務甲');
    send();
    await pass(1000);
    open('任務乙');
    await pass(4100);
    expect(posts).toBe(1);
    expect(drawer()).toContain('乙要進 design 嗎？');
    expect(drawer()).not.toContain('甲要進 design 嗎？');
  });

  it('a new gate on the same session shows its card even while the old answer is still held', async () => {
    await ready();
    open('任務甲');
    send();
    await pass(5100);
    expect(posts).toBe(1);
    // The hook took the answer and the session reached its next gate before the next poll.
    sessions = [{ ...sessions[0], gateAt: Date.now(), pending: ASK('甲的下一關？') }, sessions[1]];
    await pass(3000);
    expect(cards()).toContain('甲的下一關？');
  });
});
