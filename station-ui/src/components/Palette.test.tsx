import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Palette } from './Palette';
import { paletteGroups } from '@/lib/palette.js';

const WAIT = [{ id: 'aaaaaaaa-1', root: 'r', project: 'fankeel', task: '等最久', route: null, question: '要進 design 嗎？', recommended: null, answerable: true, waitedMs: 1, waited: '等了 1 分', optionCount: 0, stage: null, step: null, steps: null, questions: [], stages: [], cur: -1, cost: null, account: null }];
const groups = paletteGroups(WAIT, []);

describe('Palette', () => {
  it('draws its groups in order inside the cmdk-palette block', () => {
    render(<Palette open onOpenChange={() => {}} groups={groups} onPick={() => {}} />);
    const box = document.querySelector('[data-block="cmdk-palette"]');
    expect(box).not.toBeNull();
    const heads = [...document.querySelectorAll('[cmdk-group-heading]')].map((h) => h.textContent);
    expect(heads).toEqual(['等你', '頁面', '動作']);
  });
  it('picking a waiting item hands back its id', () => {
    const onPick = vi.fn();
    render(<Palette open onOpenChange={() => {}} groups={groups} onPick={onPick} />);
    fireEvent.click(document.querySelector('[cmdk-item]') as HTMLElement);
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ kind: 'gate', id: 'aaaaaaaa-1' }));
  });
  it('a waiting row shows its session name under the question', () => {
    render(<Palette open onOpenChange={() => {}} groups={groups} onPick={() => {}} />);
    const row = document.querySelector('[cmdk-item]') as HTMLElement;
    expect(row.textContent).toContain('要進 design 嗎？');
    expect(row.textContent).toContain('等最久');
  });
  it('closed, it leaves nothing in the page', () => {
    // The sr-only title once sat outside DialogContent, absolutely placed under main's content,
    // and stretched the window into a second scrollbar.
    const { container } = render(<Palette open={false} onOpenChange={() => {}} groups={groups} onPick={() => {}} />);
    expect(container.innerHTML).toBe('');
    expect(document.querySelector('[data-slot="dialog-header"]')).toBeNull();
  });
  it('Escape asks to close', () => {
    const onOpenChange = vi.fn();
    render(<Palette open onOpenChange={onOpenChange} groups={groups} onPick={() => {}} />);
    fireEvent.keyDown(document.querySelector('[cmdk-input]') as HTMLElement, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
