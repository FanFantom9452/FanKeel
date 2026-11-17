import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Palette } from './Palette';
import { docQuery, hitFor, paletteGroups, searchDocs } from '@/lib/palette.js';
import { hrefOf } from '@/lib/route';

const WAIT = [{ id: 'aaaaaaaa-1', root: 'r', project: 'fankeel', task: '等最久', route: null, question: '要進 design 嗎？', answerable: true, waitedMs: 1, waited: '等了 1 分', stage: null, step: null, steps: null, questions: [], stages: [], cur: -1, cost: null, account: null }];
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
  const HIT = { project: 'fankeel', pkey: 'F:/ymlab/fankeel', path: 'docs/03-decisions/2026-10-22-ui-lang.md', title: 'ui.lang 決策', role: 'decision', count: 7, before: '… 看 ', hit: 'Band', after: ' 的設定' };
  const box = () => document.querySelector('[cmdk-input]') as HTMLElement;
  it('a 文件 group sits before 頁面, each hit linking to the docs page by its path; the old-station item is gone', () => {
    const g = paletteGroups(WAIT, [], [HIT]);
    expect(g.map((x) => x.heading)).toEqual(['等你', '文件', '頁面', '動作']);
    expect(g[1].items[0]).toMatchObject({ kind: 'href', href: hrefOf('docs') + '?path=' + encodeURIComponent(HIT.path), label: 'ui.lang 決策', sub: 'fankeel · ' + HIT.path, hint: '7 處' });
    expect(g.flatMap((x) => x.items).some((i) => i.key === 'a:old' || i.hint === '舊版')).toBe(false);
  });
  it('a doc hit survives cmdk filtering on the searched word; picking it hands back its href, and onQuery gets the text', () => {
    const onPick = vi.fn();
    const onQuery = vi.fn();
    // cmdk matches fuzzily, and 'Band' is a subsequence of HIT's path, so the word here has letters found only in hit.
    render(<Palette open onOpenChange={() => {}} groups={paletteGroups([], [], [{ ...HIT, hit: 'zephyr' }])} onPick={onPick} onQuery={onQuery} />);
    fireEvent.change(box(), { target: { value: 'zephyr' } });
    expect(onQuery).toHaveBeenLastCalledWith('zephyr');
    const first = document.querySelector('[cmdk-item]') as HTMLElement;
    expect(first.textContent).toContain('ui.lang 決策');
    fireEvent.click(first);
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ kind: 'href', href: '#/docs?path=' + encodeURIComponent(HIT.path) }));
  });
  it('docQuery asks /station/search once for the last text, remembers each hit by path, and answers [] for blank', async () => {
    const fetchImpl = vi.fn(async (_url: string) => new Response(JSON.stringify({ q: 'Band', n: 1, hits: [HIT] })));
    const onHits = vi.fn();
    const ask = docQuery(onHits, fetchImpl as unknown as typeof fetch, 10);
    ask('Ba');
    ask('Band');
    await waitFor(() => expect(onHits).toHaveBeenCalledWith([HIT]));
    expect(fetchImpl.mock.calls.map((c) => c[0])).toEqual(['/station/search?q=Band']);
    expect(hitFor(HIT.path)).toEqual({ hit: HIT, q: 'Band' });
    ask('  ');
    expect(onHits).toHaveBeenLastCalledWith([]);
    expect(await searchDocs('x', (async () => new Response('down', { status: 500 })) as unknown as typeof fetch)).toBeNull();
  });
  it('docQuery drops an answer that comes back after newer text was typed', async () => {
    let answer: (r: Response) => void = () => {};
    const fetchImpl = vi.fn(() => new Promise<Response>((ok) => { answer = ok; }));
    const onHits = vi.fn();
    const ask = docQuery(onHits, fetchImpl as unknown as typeof fetch, 0);
    ask('Band');
    await waitFor(() => expect(fetchImpl).toHaveBeenCalledTimes(1));
    ask('');
    answer(new Response(JSON.stringify({ q: 'Band', n: 1, hits: [HIT] })));
    await new Promise((ok) => setTimeout(ok, 10));
    expect(onHits.mock.calls).toEqual([[[]]]);
  });
  it('a stale answer arriving after a newer one does not replace what hitFor remembers', async () => {
    const answers: ((r: Response) => void)[] = [];
    const fetchImpl = vi.fn(() => new Promise<Response>((ok) => { answers.push(ok); }));
    const onHits = vi.fn();
    const ask = docQuery(onHits, fetchImpl as unknown as typeof fetch, 0);
    ask('Ba');
    await waitFor(() => expect(fetchImpl).toHaveBeenCalledTimes(1));
    ask('Band');
    await waitFor(() => expect(fetchImpl).toHaveBeenCalledTimes(2));
    answers[1](new Response(JSON.stringify({ q: 'Band', n: 1, hits: [HIT] })));
    await waitFor(() => expect(onHits).toHaveBeenCalledWith([HIT]));
    answers[0](new Response(JSON.stringify({ q: 'Ba', n: 1, hits: [{ ...HIT, hit: 'Ba' }] })));
    await new Promise((ok) => setTimeout(ok, 10));
    expect(hitFor(HIT.path)).toEqual({ hit: HIT, q: 'Band' });
  });
  it('the input and the keyboard-selected item each draw a visible focus ring', () => {
    // An a11y pass flagged the palette: the input is outline-hidden and cmdk items never take DOM focus
    // (the input keeps it, aria-activedescendant points at data-selected), so neither showed where focus was.
    render(<Palette open onOpenChange={() => {}} groups={groups} onPick={() => {}} />);
    expect(box().className).toMatch(/focus-visible:ring-2/);
    const item = document.querySelector('[cmdk-item]') as HTMLElement;
    expect(item.className).toMatch(/data-selected:ring-2/);
  });
});
