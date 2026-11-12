import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GateDrawer, HeldToast } from './GateDrawer';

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
});
