import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GateDrawer, GateToaster, HeldToast } from './GateDrawer';

const Q = '要帶著這份盤點進 design 嗎？';
const GATE = {
  id: 'b91d2c07-0000-4000-8000-000000000001', root: 'F:\\ws', project: 'fankeel', task: 'Station 改版評估', route: 'Survey → Design', waited: '等了 14 分',
  questions: [{ question: Q, header: 'Survey→Design', options: [
    { label: 'Stay in Survey', description: '再盤點一輪' },
    { label: 'Go to Design (Recommended)', description: '畫 mockup' },
    { label: '暫停', description: '先停' },
  ] }],
};
const drawer = () => document.querySelector('[data-block="gate-drawer"]') as HTMLElement | null;

describe('GateDrawer', () => {
  it('lists the recommended option first, numbered and checked, and the send button names it', () => {
    render(<GateDrawer gate={GATE} open onOpenChange={() => {}} onSubmit={() => {}} />);
    const radios = within(drawer()!).getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(radios[0].getAttribute('aria-checked')).toBe('true');
    expect(drawer()!.textContent).toMatch(/Go to Design \(Recommended\)[\s\S]*Stay in Survey[\s\S]*暫停/);
    expect(within(drawer()!).getByRole('button', { name: '送出「Go to Design」' })).toBeTruthy();
  });
  it('a digit picks that option and Ctrl+Enter sends the whole map', () => {
    const onSubmit = vi.fn();
    render(<GateDrawer gate={GATE} open onOpenChange={() => {}} onSubmit={onSubmit} />);
    fireEvent.keyDown(drawer()!, { key: '2' });
    expect(within(drawer()!).getByRole('button', { name: '送出「Stay in Survey」' })).toBeTruthy();
    fireEvent.keyDown(drawer()!, { key: 'Enter', ctrlKey: true });
    expect(onSubmit).toHaveBeenCalledWith({ [Q]: 'Stay in Survey' }, 'Stay in Survey');
  });
  it('Escape asks to close, and a closed drawer is not in the document, so not in the Tab order', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<GateDrawer gate={GATE} open onOpenChange={onOpenChange} onSubmit={() => {}} />);
    fireEvent.keyDown(drawer()!, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    rerender(<GateDrawer gate={GATE} open={false} onOpenChange={onOpenChange} onSubmit={() => {}} />);
    expect(drawer()).toBeNull();
  });
  it('a multiSelect question says where to answer it, and the send button is off with that reason', () => {
    const multi = { ...GATE, questions: [{ ...GATE.questions[0], multiSelect: true }] };
    render(<GateDrawer gate={multi} open onOpenChange={() => {}} onSubmit={() => {}} />);
    const send = drawer()!.querySelector('[data-action="send"]') as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    expect(send.textContent).toContain('完整報告頁');
    expect(within(drawer()!).getByRole('link', { name: /看完整報告/ }).getAttribute('href')).toBe('/f/b91d2c07-0000-4000-8000-000000000001/gate');
  });
});

describe('GateDrawer keys and shapes', () => {
  const hint = () => drawer()!.textContent!.includes('選擇 ·');
  it('a digit with Ctrl, ⌘ or Alt held is left to the browser and picks nothing', () => {
    render(<GateDrawer gate={GATE} open onOpenChange={() => {}} onSubmit={() => {}} />);
    for (const mod of ['ctrlKey', 'metaKey', 'altKey']) {
      expect(fireEvent.keyDown(drawer()!, { key: '2', [mod]: true }), mod).toBe(true);
      expect(within(drawer()!).getByRole('button', { name: '送出「Go to Design」' })).toBeTruthy();
    }
  });
  it('the single-question hint names Ctrl/⌘ and digits', () => {
    render(<GateDrawer gate={GATE} open onOpenChange={() => {}} onSubmit={() => {}} />);
    expect(hint()).toBe(true);
    expect(drawer()!.textContent).toContain('Ctrl/⌘+Enter 送出');
  });
  it('the sheet footer keeps 稍後再答 and send on a row of their own, below the hint', () => {
    render(<GateDrawer gate={GATE} open onOpenChange={() => {}} onSubmit={() => {}} />);
    const send = drawer()!.querySelector('[data-action="send"]') as HTMLElement;
    const later = drawer()!.querySelector('[data-action="close-sheet"]') as HTMLElement;
    const row = send.parentElement!;
    expect(later.parentElement).toBe(row);
    expect(row.textContent).not.toContain('選擇 ·');
    expect(row.className).not.toContain('flex-wrap');
  });
  it('a single question with no options shows no digit hint', () => {
    const empty = { ...GATE, questions: [{ question: Q, options: [] }] };
    render(<GateDrawer gate={empty} open onOpenChange={() => {}} onSubmit={() => {}} />);
    expect(hint()).toBe(false);
    expect(drawer()!.textContent).not.toContain('1–0');
  });
  it('a multi-question gate sends every answer, with no digit hint, and digits pick nothing', () => {
    const Q2 = '先做哪一段？';
    const two = { ...GATE, questions: [GATE.questions[0], { question: Q2, header: '順序', options: [{ label: '外殼' }, { label: '抽屜' }] }] };
    const onSubmit = vi.fn();
    render(<GateDrawer gate={two} open onOpenChange={() => {}} onSubmit={onSubmit} />);
    expect(within(drawer()!).getAllByRole('radio')).toHaveLength(5);
    expect(hint()).toBe(false);
    expect(fireEvent.keyDown(drawer()!, { key: '2' })).toBe(true);
    const send = within(drawer()!).getByRole('button', { name: '送出 2 個答案' });
    fireEvent.keyDown(drawer()!, { key: 'Enter', ctrlKey: true });
    expect(onSubmit).toHaveBeenCalledWith({ [Q]: 'Go to Design (Recommended)', [Q2]: '外殼' }, '2 個答案');
    fireEvent.click(send);
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });
  it('Ctrl+Enter on an incomplete gate sends nothing, and the send button is off with the reason', () => {
    const blank = { ...GATE, questions: [GATE.questions[0], { question: '沒有選項的題', options: [] }] };
    const onSubmit = vi.fn();
    render(<GateDrawer gate={blank} open onOpenChange={() => {}} onSubmit={onSubmit} />);
    fireEvent.keyDown(drawer()!, { key: 'Enter', ctrlKey: true });
    fireEvent.keyDown(drawer()!, { key: 'Enter', metaKey: true });
    expect(onSubmit).not.toHaveBeenCalled();
    const send = drawer()!.querySelector('[data-action="send"]') as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    expect(send.textContent).toBe('每一題選一個答案才能送出');
  });
  it('a multiSelect gate shows no digit hint and Ctrl+Enter sends nothing', () => {
    const onSubmit = vi.fn();
    const multi = { ...GATE, questions: [{ ...GATE.questions[0], multiSelect: true }] };
    render(<GateDrawer gate={multi} open onOpenChange={() => {}} onSubmit={onSubmit} />);
    expect(hint()).toBe(false);
    fireEvent.keyDown(drawer()!, { key: 'Enter', ctrlKey: true });
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('GateDrawer on a phone', () => {
  const real = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = ((query: string) => ({
      matches: query === '(max-width: 767px)', media: query, onchange: null,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = real;
  });
  it('is the Vaul bottom drawer, with the same block, options and send button', () => {
    const onSubmit = vi.fn();
    render(<GateDrawer gate={GATE} open onOpenChange={() => {}} onSubmit={onSubmit} />);
    const box = drawer()!;
    expect(box.hasAttribute('data-vaul-drawer')).toBe(true);
    expect(within(box).getAllByRole('radio')).toHaveLength(3);
    fireEvent.click(within(box).getByRole('button', { name: '送出「Go to Design」' }));
    expect(onSubmit).toHaveBeenCalledWith({ [Q]: 'Go to Design (Recommended)' }, 'Go to Design');
  });
});

describe('HeldToast', () => {
  it('names what was sent and to whom, and offers 復原', () => {
    const onUndo = vi.fn();
    render(<HeldToast short="Go to Design" task="Station 改版評估" seconds={5} onUndo={onUndo} onDismiss={() => {}} />);
    const box = screen.getByRole('status');
    expect(box.getAttribute('data-block')).toBe('toast');
    expect(box.textContent).toContain('已送出「Go to Design」');
    expect(box.textContent).toContain('Station 改版評估');
    fireEvent.click(screen.getByRole('button', { name: '復原' }));
    expect(onUndo).toHaveBeenCalled();
  });

  it('lets a long 復原 label wrap inside the toast and keeps both buttons 44px to tap', () => {
    render(<HeldToast short="x" task="t" seconds={5} onUndo={() => {}} onDismiss={() => {}} />);
    const undo = screen.getByRole('button', { name: '復原' });
    const close = screen.getByRole('button', { name: '關閉通知' });
    // The action row shrinks, but never below its buttons' own minimum (no min-w-0 / min-w-11 override).
    const actions = undo.parentElement!.className.split(/\s+/);
    expect(actions).not.toContain('shrink-0');
    expect(actions).not.toContain('min-w-0');
    const undoCls = undo.className.split(/\s+/);
    expect(undoCls).toEqual(expect.arrayContaining(['whitespace-normal', 'h-auto', 'min-h-11', 'break-keep', 'wrap-normal']));
    expect(undoCls).not.toContain('min-w-11');
    expect(close.className.split(/\s+/)).toEqual(expect.arrayContaining(['min-h-11', 'min-w-11']));
  });
});

describe('GateToaster', () => {
  it('sits 24px off the bottom and clear of the main column scrollbar on the right', async () => {
    render(<GateToaster />);
    act(() => {
      toast('x');
    });
    const list = await waitFor(() => {
      const el = document.querySelector('[data-sonner-toaster]');
      expect(el).not.toBeNull();
      return el as HTMLElement;
    });
    expect(list.style.getPropertyValue('--offset-bottom')).toBe('24px');
    expect(list.style.getPropertyValue('--offset-right')).toBe('32px');
  });
});
