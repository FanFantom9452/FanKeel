import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Prose, countOf, toggleRule } from './Prose';

const RULES = [
  { id: 'conclusion', zh: '先講結論', en: 'Conclusion first', text: 'Conclusion first, then why.' },
  { id: 'one', zh: '一句一件事', en: 'One thing a sentence', text: 'One sentence says one thing: two things are two sentences.' },
];
const DIR = 'F:\\ymlab\\fankeel';
function serve(o: { get?: number; getBody?: string; post?: number } = {}) {
  const calls: { url: string; body: string }[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, opts?: RequestInit) => {
    calls.push({ url, body: String(opts?.body ?? '') });
    if (url.startsWith('/station/prose')) return new Response(o.getBody ?? JSON.stringify({ text: RULES[0].text, length: 27, suggested: 550, max: 1200, rules: RULES }), { status: o.get ?? 200 });
    return new Response((o.post ?? 200) === 200 ? '{"ok":true}' : 'nonce is stale', { status: o.post ?? 200 });
  }));
  return calls;
}
afterEach(() => vi.unstubAllGlobals());
const saveBtn = () => screen.getByRole('button', { name: '存成 prose.md' }) as HTMLButtonElement;

describe('Prose', () => {
  it('counts graphemes against the limits, and a rule toggles in and out', () => {
    expect(countOf('ab😀', 550, 1200)).toEqual({ n: 3, tone: 'ok', say: '3 字元，建議 550 以內' });
    expect(countOf('x'.repeat(600), 550, 1200).tone).toBe('warn');
    expect(countOf('x'.repeat(1201), 550, 1200).say).toBe('1201 字元，超過上限 1200：存不進去，刪掉 1 字元才能存');
    expect(toggleRule(toggleRule('Mine.', RULES[1].text), RULES[1].text)).toBe('Mine.');
  });
  it('reads the project prose, marks the rules in it, and saves only after a change', async () => {
    const calls = serve();
    render(<Prose project={DIR} nonce="n1" />);
    const box = (await screen.findByLabelText(/你的風格/)) as HTMLTextAreaElement;
    expect(calls[0].url).toBe('/station/prose?project=' + encodeURIComponent(DIR));
    expect(screen.getByRole('button', { name: /先講結論/ }).getAttribute('aria-pressed')).toBe('true');
    expect(saveBtn().disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /一句一件事/ }));
    expect(box.value).toBe(RULES[0].text + '\n' + RULES[1].text);
    fireEvent.click(saveBtn());
    await screen.findByText(/已存進/);
    const form = new URLSearchParams(calls[1].body);
    expect([calls[1].url, form.get('nonce'), form.get('project'), form.get('text')]).toEqual(['/prose', 'n1', DIR, box.value]);
  });
  it('over the limit the save button stays off; a refused save says why and keeps the text', async () => {
    serve({ post: 403 });
    render(<Prose project={DIR} />);
    const box = (await screen.findByLabelText(/你的風格/)) as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: 'x'.repeat(1201) } });
    expect(saveBtn().disabled).toBe(true);
    fireEvent.change(box, { target: { value: 'Mine.' } });
    fireEvent.click(saveBtn());
    expect((await screen.findByRole('alert')).textContent).toContain('nonce is stale');
    expect(box.value).toBe('Mine.');
  });
  it('a new project prop reads that project', async () => {
    const calls = serve();
    const { rerender } = render(<Prose project={DIR} />);
    await screen.findByLabelText(/你的風格/);
    rerender(<Prose project="F:\ymlab\other" />);
    await waitFor(() => expect(calls.map((c) => c.url)).toContain('/station/prose?project=' + encodeURIComponent('F:\\ymlab\\other')));
  });
  it('a save that finishes after the project changed leaves the new project alone', async () => {
    let finish: (r: Response) => void = () => {};
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.startsWith('/station/prose')) {
        const text = url.endsWith(encodeURIComponent(DIR)) ? 'A text.' : 'B text.';
        return Promise.resolve(new Response(JSON.stringify({ text, length: 7, suggested: 550, max: 1200, rules: RULES })));
      }
      return new Promise<Response>((r) => (finish = r));
    }));
    const { rerender } = render(<Prose project={DIR} />);
    fireEvent.change(await screen.findByLabelText(/你的風格/), { target: { value: 'Mine.' } });
    fireEvent.click(saveBtn());
    rerender(<Prose project="F:\ymlab\other" />);
    await waitFor(() => expect((screen.getByLabelText(/你的風格/) as HTMLTextAreaElement).value).toBe('B text.'));
    await act(async () => finish(new Response('{"ok":true}')));
    expect(screen.queryByText(/已存進/)).toBeNull();
    expect(saveBtn().disabled).toBe(true);
  });
  it('a GET the station answered with an error says what it answered', async () => {
    serve({ get: 404, getBody: 'no such project\nstack line' });
    render(<Prose project={DIR} />);
    const msg = (await screen.findByRole('alert')).textContent ?? '';
    expect(msg).toContain('404');
    expect(msg).toContain('no such project');
    expect(msg).not.toContain('stack line');
  });
  it('an unreadable prose.md is the error state; no project is the empty state', async () => {
    serve({ get: 404 });
    const { container, unmount } = render(<Prose project={DIR} />);
    await waitFor(() => expect(container.querySelector('[data-block="docs-prose"][data-state="error"]')).not.toBeNull());
    unmount();
    expect(render(<Prose project="" />).container.querySelector('[data-state="empty"]')).not.toBeNull();
  });
});
