// station-ui/src/components/FileViewer.test.tsx — 檔案內容欄（spec §4；mockup .fankeel/build/2026-11-19-station-desktop/mockup.html 的 #f-content、#f-diff、#f-edit、#f-warn、#f-saved、#f-big）。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { tags as t } from '@lezer/highlight';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as files from '@/lib/files';
import { FileViewer, SYNTAX, changedLines, darkSyntax, diffDoc, lightSyntax, sizeText, type MakeEditor } from './FileViewer';

vi.mock('@/lib/files', () => ({
  fetchRead: vi.fn(), fetchDiff: vi.fn(), writeFile: vi.fn(),
  downloadHref: (p: string, f: string) => `/station/files/download?project=${p}&path=${f}`,
}));
const read = (over: Partial<{ text: string | null; size: number; binary: boolean; tooBig: boolean; claimedBy: string | null }> = {}) =>
  vi.mocked(files.fetchRead).mockResolvedValue({ ok: true, data: { path: 'lib/remote.js', size: 7600, binary: false, tooBig: false, text: 'a\nb\nc', claimedBy: null, ...over } });
// 假的編輯器：一個 textarea，props 掛在 data-* 上，打字觸發 onChange。
const fake: MakeEditor = async (o) => {
  const t = document.createElement('textarea');
  t.value = o.doc; t.readOnly = !o.editable; t.dataset.marks = JSON.stringify(o.marks ?? null); t.dataset.line = String(o.line ?? '');
  t.oninput = () => o.onChange();
  o.parent.append(t);
  return { text: () => t.value, destroy: () => t.remove() };
};
const area = (c: HTMLElement) => c.querySelector('textarea') as HTMLTextAreaElement;
const draw = (p: Partial<Parameters<typeof FileViewer>[0]> = {}) =>
  render(<FileViewer project="pk" path="lib/remote.js" mode="content" nonce="n0" editor={fake} who={(id) => '任務 ' + id} {...p} />);
async function editing(c: HTMLElement) {
  await waitFor(() => expect(c.querySelector('[data-action="edit"]')).not.toBeNull());
  fireEvent.click(c.querySelector('[data-action="edit"]')!);
  await waitFor(() => expect(area(c).readOnly).toBe(false));
}
// 對比：oklch → sRGB（CSS Color 4 的 OKLab 矩陣，超出色域就夾住），WCAG 2 相對亮度。
// color-mix(in oklab, X 16%, transparent) 疊在底上，等於在 sRGB 裡 16% 的 X 蓋在底上。
function rgbOf(s: string): number[] {
  const m = s.match(/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/);
  if (!m) throw new Error('not an oklch() colour: ' + s);
  const [L, C, H] = m.slice(1).map(Number);
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, ss = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * ss, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * ss, -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * ss];
  return lin.map((v) => { const c = Math.min(1, Math.max(0, v)); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; });
}
const lum = (c: number[]) => { const [r, g, b] = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (x: number[], y: number[]) => { const [hi, lo] = [lum(x), lum(y)].sort((p, q) => q - p); return (hi + 0.05) / (lo + 0.05); };
const over = (fg: number[], a: number, bg: number[]) => fg.map((v, i) => a * v + (1 - a) * bg[i]);
const cssFile = (f: string) => readFileSync(resolve(__dirname, f), 'utf8');
// index.css 的 :root（淺）或 .dark（深）色票；var(--x) 往下解一層。
function tokensOf(sel: ':root' | '.dark'): (name: string) => string {
  const css = cssFile('../index.css'), at = css.indexOf('\n' + sel + ' {'), body = css.slice(at, css.indexOf('}', at));
  const get = (n: string): string => {
    const v = body.match(new RegExp('--' + n + ':\\s*([^;]+);'))?.[1].trim();
    if (!v) throw new Error(sel + ' has no --' + n);
    return v.startsWith('var(--') ? get(v.slice(6, -1)) : v;
  };
  return (v) => (v.startsWith('var(--') ? get(v.slice(6, -1)) : get(v));
}
const darkInk = () => cssFile('Files.css').match(/\.dark \.fv-code \.cm-content \{ color: (oklch\([^)]+\)); \}/)?.[1] ?? 'missing';
const realEditor = () => {
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
};

afterEach(() => vi.clearAllMocks());

describe('FileViewer helpers', () => {
  it('diffDoc strips the marker, numbers by the new file (deletions by the old) and heads each hunk', () => {
    const d = diffDoc({ path: 'x', hunks: [{ oldStart: 3, newStart: 3, lines: [' a', '-b', '+B', ' c'] }] });
    expect(d.doc).toBe('@@ -3 +3 @@\na\nb\nB\nc');
    expect(d.marks).toEqual([{ label: '', cls: 'hunk' }, { label: '3', cls: '' }, { label: '4', cls: 'del' }, { label: '4', cls: 'add' }, { label: '5', cls: '' }]);
  });
  it('diffDoc drops git\'s 「\\ No newline at end of file」 so the lines after it keep their numbers', () => {
    const d = diffDoc({ path: 'x', hunks: [{ oldStart: 1, newStart: 1, lines: ['-a', '\\ No newline at end of file', '+a', ' b'] }] });
    expect(d.doc).toBe('@@ -1 +1 @@\na\na\nb');
    expect(d.marks.map((m) => m.label)).toEqual(['', '1', '1', '2']);
  });
  it('changedLines counts differing lines; sizeText says KB or MB', () => {
    expect(changedLines('a\nb\nc', 'a\nB\nc')).toBe(1);
    expect(changedLines('a', 'a\nb')).toBe(1);
    expect(sizeText(7600)).toBe('7.4 KB');
    expect(sizeText(3 * 1048576)).toBe('3.0 MB');
  });
});

describe('FileViewer', () => {
  it('content: one fetch of one file, its lines and size, an edit button and a download', async () => {
    read();
    const { container } = draw();
    await waitFor(() => expect(area(container)?.value).toBe('a\nb\nc'));
    expect(files.fetchRead).toHaveBeenCalledTimes(1);
    expect(files.fetchRead).toHaveBeenCalledWith({ project: 'pk', path: 'lib/remote.js' });
    expect(container.textContent).toContain('3 行 · 7.4 KB');
    expect(area(container).readOnly).toBe(true);
    expect(container.querySelector('[data-action="edit"]')).not.toBeNull();
    expect(container.querySelector('[data-action="download"]')!.getAttribute('href')).toBe('/station/files/download?project=pk&path=lib/remote.js');
  });
  it('readOnly never shows 編輯', async () => {
    read();
    const { container } = draw({ readOnly: true });
    await waitFor(() => expect(area(container)).not.toBeNull());
    expect(container.querySelector('[data-action="edit"]')).toBeNull();
  });
  it('diff: reads /diff with the scope and hands the marks to the editor', async () => {
    vi.mocked(files.fetchDiff).mockResolvedValue({ ok: true, data: { path: 'x', hunks: [{ oldStart: 1, newStart: 1, lines: ['+n'] }] } });
    const { container } = draw({ mode: 'diff', scope: 'session:s1' });
    await waitFor(() => expect(area(container)).not.toBeNull());
    expect(files.fetchDiff).toHaveBeenCalledWith({ project: 'pk', path: 'lib/remote.js', scope: 'session:s1' });
    expect(JSON.parse(area(container).dataset.marks!)).toEqual([{ label: '', cls: 'hunk' }, { label: '1', cls: 'add' }]);
    expect(container.querySelector('[data-action="edit"]')).toBeNull();
  });
  it('too big or binary: no editor, the size and a download', async () => {
    read({ text: null, tooBig: true, size: 3 * 1048576 });
    const { container } = draw();
    await waitFor(() => expect(container.textContent).toContain('太大，不在這裡顯示'));
    expect(area(container)).toBeNull();
    expect(screen.getByRole('link', { name: '下載 remote.js，3.0 MB' })).not.toBeNull();
  });
  it('edit → type → Ctrl+S saves with the nonce and says when', async () => {
    read();
    vi.mocked(files.writeFile).mockResolvedValue({ ok: true, data: { ok: true, savedAt: new Date(2026, 10, 19, 14, 32).getTime() } });
    const { container } = draw();
    await editing(container);
    fireEvent.input(area(container), { target: { value: 'a\nB\nc' } });
    expect(container.textContent).toContain('改了 1 行，還沒存');
    await act(async () => { fireEvent.keyDown(area(container), { key: 's', ctrlKey: true }); });
    expect(files.writeFile).toHaveBeenCalledWith({ nonce: 'n0', project: 'pk', path: 'lib/remote.js', text: 'a\nB\nc', force: undefined });
    await waitFor(() => expect(container.textContent).toContain('已存 14:32'));
  });
  it('a file another running session claims asks before saving; 仍要存 sends force', async () => {
    read({ claimedBy: 's1' });
    vi.mocked(files.writeFile).mockResolvedValue({ ok: true, data: { ok: true, savedAt: Date.now() } });
    const { container } = draw();
    await editing(container);
    expect(container.textContent).toContain('任務 s1');
    fireEvent.input(area(container), { target: { value: 'x' } });
    fireEvent.keyDown(area(container), { key: 's', ctrlKey: true });
    expect(container.querySelector('[data-block="d-save-warn"]')!.textContent).toContain('「任務 s1」也在改');
    expect(files.writeFile).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(container.querySelector('[data-action="save-anyway"]')!); });
    expect(files.writeFile).toHaveBeenCalledWith({ nonce: 'n0', project: 'pk', path: 'lib/remote.js', text: 'x', force: true });
    expect(container.querySelector('[data-block="d-save-warn"]')).toBeNull();
  });
  it('the server saying claimed raises the same warning; refused says the device cannot write', async () => {
    read();
    vi.mocked(files.writeFile).mockResolvedValueOnce({ ok: true, data: { ok: false, reason: 'claimed', by: 's2' } }).mockResolvedValueOnce({ ok: true, data: { ok: false, reason: 'refused' } });
    const { container } = draw();
    await editing(container);
    fireEvent.input(area(container), { target: { value: 'x' } });
    await act(async () => { fireEvent.keyDown(area(container), { key: 's', ctrlKey: true }); });
    expect(container.querySelector('[data-block="d-save-warn"]')!.textContent).toContain('任務 s2');
    await act(async () => { fireEvent.click(container.querySelector('[data-action="save-anyway"]')!); });
    expect(container.textContent).toContain('沒存成：這台不能寫這個檔');
  });
  it('a failed save says 沒存成 with the reason and never 已存', async () => {
    read();
    vi.mocked(files.writeFile).mockResolvedValue({ ok: false, status: 500, why: 'HTTP 500' });
    const { container } = draw();
    await editing(container);
    fireEvent.input(area(container), { target: { value: 'x' } });
    await act(async () => { fireEvent.keyDown(area(container), { key: 's', ctrlKey: true }); });
    expect(container.textContent).toContain('沒存成：HTTP 500');
    expect(container.textContent).not.toContain('已存');
  });
  it('結束編輯 after a save draws the saved text, not the text first read', async () => {
    read();
    vi.mocked(files.writeFile).mockResolvedValue({ ok: true, data: { ok: true, savedAt: Date.now() } });
    const { container } = draw();
    await editing(container);
    fireEvent.input(area(container), { target: { value: 'a\nB\nc' } });
    await act(async () => { fireEvent.keyDown(area(container), { key: 's', ctrlKey: true }); });
    fireEvent.click(container.querySelector('[data-action="end-edit"]')!);
    await waitFor(() => expect(area(container).readOnly).toBe(true));
    expect(area(container).value).toBe('a\nB\nc');
  });
  it('a changed file with no hunks says there is no text diff, with a download, never 沒有改動', async () => {
    vi.mocked(files.fetchDiff).mockResolvedValue({ ok: true, data: { path: 'x', hunks: [] } });
    const { container } = draw({ mode: 'diff', changed: true });
    await waitFor(() => expect(container.textContent).toContain('這個檔有改動，但沒有文字差異可以顯示'));
    expect(container.textContent).not.toContain('沒有這個檔的改動');
    expect(container.querySelector('.fv-empty a[href="/station/files/download?project=pk&path=lib/remote.js"]')).not.toBeNull();
  });
  it('a file not in this scope’s changes says so, not 這個檔有改動', async () => {
    vi.mocked(files.fetchDiff).mockResolvedValue({ ok: true, data: { path: 'x', hunks: [] } });
    const { container } = draw({ mode: 'diff', changed: false });
    await waitFor(() => expect(container.textContent).toContain('這個範圍沒有這個檔的改動'));
    expect(container.textContent).not.toContain('這個檔有改動');
  });
  it('when the caller does not know, no hunks claims neither 有改動 nor 沒有改動', async () => {
    vi.mocked(files.fetchDiff).mockResolvedValue({ ok: true, data: { path: 'x', hunks: [] } });
    const { container } = draw({ mode: 'diff' });
    await waitFor(() => expect(container.textContent).toContain('沒有文字差異可以顯示'));
    expect(container.textContent).not.toContain('這個檔有改動');
    expect(container.textContent).not.toContain('沒有這個檔的改動');
  });
  it('a save that resolves after the file switched is dropped: the new file keeps its own text', async () => {
    vi.mocked(files.fetchRead).mockImplementation(async (q) => ({ ok: true, data: { path: q.path, size: 1, binary: false, tooBig: false, text: q.path === 'b.js' ? 'b' : 'a', claimedBy: null } }));
    let done!: (v: Awaited<ReturnType<typeof files.writeFile>>) => void;
    vi.mocked(files.writeFile).mockImplementation(() => new Promise((r) => (done = r)));
    const { container, rerender } = draw({ path: 'a.js' });
    await editing(container);
    fireEvent.input(area(container), { target: { value: 'x' } });
    fireEvent.keyDown(area(container), { key: 's', ctrlKey: true });
    rerender(<FileViewer project="pk" path="b.js" mode="content" nonce="n0" editor={fake} />);
    await waitFor(() => expect(area(container)?.value).toBe('b'));
    await act(async () => { done({ ok: true, data: { ok: true, savedAt: Date.now() } }); });
    await editing(container);
    expect(area(container).value).toBe('b');
    expect(container.textContent).not.toContain('已存');
  });
  it.each([
    ['an HTTP failure', { ok: false, status: 500, why: 'HTTP 500' }, 'a.js 沒存成：HTTP 500'],
    ['refused', { ok: true, data: { ok: false, reason: 'refused' } }, 'a.js 沒存成：這台不能寫這個檔'],
    ['claimed', { ok: true, data: { ok: false, reason: 'claimed', by: 's2' } }, 'a.js 沒存成：「任務 s2」也在改這個檔'],
  ] as const)('a save that fails (%s) after the file switched still says so, naming the old file', async (_, got, said) => {
    vi.mocked(files.fetchRead).mockImplementation(async (q) => ({ ok: true, data: { path: q.path, size: 1, binary: false, tooBig: false, text: q.path === 'b.js' ? 'b' : 'a', claimedBy: null } }));
    let done!: (v: Awaited<ReturnType<typeof files.writeFile>>) => void;
    vi.mocked(files.writeFile).mockImplementation(() => new Promise((r) => (done = r)));
    const { container, rerender } = draw({ path: 'a.js' });
    await editing(container);
    fireEvent.input(area(container), { target: { value: 'x' } });
    fireEvent.keyDown(area(container), { key: 's', ctrlKey: true });
    rerender(<FileViewer project="pk" path="b.js" mode="content" nonce="n0" editor={fake} who={(id) => '任務 ' + id} />);
    await waitFor(() => expect(area(container)?.value).toBe('b'));
    await act(async () => { done(got as Awaited<ReturnType<typeof files.writeFile>>); });
    expect(container.querySelector('.fv-tools')!.textContent).toContain(said);
    expect(area(container).value).toBe('b');
    expect(container.querySelector('[data-block="d-save-warn"]')).toBeNull();
  });
  it('typing during a save keeps the later edits counted: 已存 names only what was saved and 結束編輯 still asks', async () => {
    read();
    let done!: (v: Awaited<ReturnType<typeof files.writeFile>>) => void;
    vi.mocked(files.writeFile).mockImplementation(() => new Promise((r) => (done = r)));
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { container } = draw();
    await editing(container);
    fireEvent.input(area(container), { target: { value: 'a\nB\nc' } });
    fireEvent.keyDown(area(container), { key: 's', ctrlKey: true });
    fireEvent.input(area(container), { target: { value: 'a\nB\nC' } });
    await act(async () => { done({ ok: true, data: { ok: true, savedAt: new Date(2026, 10, 19, 14, 32).getTime() } }); });
    expect(container.textContent).toContain('已存 14:32，之後改的 1 行還沒存');
    fireEvent.click(container.querySelector('[data-action="end-edit"]')!);
    expect(ask).toHaveBeenCalledWith('放棄還沒存的 1 行？');
    ask.mockRestore();
  });
  it('複製路徑 says 已複製 once the clipboard took it, 複製失敗 on a refusal or no clipboard', async () => {
    const had = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const clip = (writeText?: () => Promise<void>) => Object.defineProperty(navigator, 'clipboard', { value: writeText ? { writeText } : undefined, configurable: true });
    read();
    const { container } = draw();
    await waitFor(() => expect(area(container)).not.toBeNull());
    const btn = () => container.querySelector('[data-action="copy-path"]')!;
    const fail = '複製失敗（這個網址不能用剪貼簿）';
    try {
      clip();
      await act(async () => { fireEvent.click(btn()); });
      expect(container.textContent).toContain(fail);
      const write = vi.fn(() => Promise.resolve());
      clip(write);
      await act(async () => { fireEvent.click(btn()); });
      expect(write).toHaveBeenCalledWith('lib/remote.js');
      expect(container.textContent).toContain('已複製');
      expect(container.textContent).not.toContain(fail);
      clip(() => Promise.reject(new Error('denied')));
      await act(async () => { fireEvent.click(btn()); });
      expect(container.textContent).toContain(fail);
      expect(container.textContent).not.toContain('已複製');
    } finally {
      if (had) Object.defineProperty(navigator, 'clipboard', had); else delete (navigator as { clipboard?: unknown }).clipboard;
    }
  });
  it('the real editor draws the text with line numbers', async () => {
    Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => new DOMRect();
    read({ text: 'const x = 1;' });
    const { container } = render(<FileViewer project="pk" path="a.js" mode="content" readOnly />);
    await waitFor(() => expect(container.querySelector('.cm-content')?.textContent).toBe('const x = 1;'));
    expect(container.querySelector('.cm-lineNumbers')).not.toBeNull();
  });
  // CodeMirror joins lines with \n unless told otherwise: saving a CRLF file untouched rewrote every line ending.
  it('the real editor saves a CRLF file untouched as the same CRLF bytes, and an LF file as LF', async () => {
    Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => new DOMRect();
    vi.mocked(files.writeFile).mockResolvedValue({ ok: true, data: { ok: true, savedAt: Date.now() } });
    for (const text of ['a\r\nb\r\n\r\nc\r\n', 'a\nb\n']) {
      read({ text });
      const { container, unmount } = render(<FileViewer project="pk" path="a.txt" mode="content" nonce="n0" />);
      await waitFor(() => expect(container.querySelector('[data-action="edit"]')).not.toBeNull());
      fireEvent.click(container.querySelector('[data-action="edit"]')!);
      await waitFor(() => expect(container.querySelector('.cm-content')?.getAttribute('contenteditable')).toBe('true'));
      await act(async () => { fireEvent.keyDown(container.querySelector('.cm-content')!, { key: 's', ctrlKey: true }); });
      expect(vi.mocked(files.writeFile).mock.lastCall?.[0].text).toBe(text);
      unmount();
    }
  });
  // CodeMirror's base theme is light-only (#f5f5f5 gutter): on the dark page the line numbers sat in a white strip.
  it('the real editor paints its gutter and caret from the page tokens, not a fixed light colour', async () => {
    Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => new DOMRect();
    read({ text: 'x' });
    const { container } = render(<FileViewer project="pk" path="a.js" mode="content" readOnly />);
    await waitFor(() => expect(container.querySelector('.cm-gutters')).not.toBeNull());
    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n')
      + [...(document.adoptedStyleSheets ?? [])].flatMap((s) => [...s.cssRules].map((r) => r.cssText)).join('\n');
    const rule = (sel: string) => css.match(new RegExp('\\s' + sel.replace('.', '\\.') + '\\s*\\{[^}]*var\\(--[^}]*\\}'))?.[0] ?? '';
    expect(rule('.cm-gutters')).toMatch(/background-color:\s*var\(--card\)/);
    expect(rule('.cm-gutters')).toMatch(/[^-]color:\s*var\(--sd-muted-ink\)/);
    expect(rule('.cm-gutters')).toMatch(/border-color:\s*var\(--border\)/);
    expect(rule('.cm-content')).toMatch(/caret-color:\s*var\(--foreground\)/);
  });
});

describe('syntax colours (station-ui-17, mockup-syntax.html opt-a)', () => {
  it.each([['light', ':root'], ['dark', '.dark']] as const)('every %s syntax colour, the text and the line numbers reach 4.5:1 on the page', (theme, sel) => {
    const tok = tokensOf(sel), bg = rgbOf(tok('background')), card = rgbOf(tok('card'));
    const text = theme === 'dark' ? darkInk() : tok('foreground');
    for (const [name, v] of [...Object.entries(SYNTAX[theme]), ['text', text]]) {
      expect(ratio(rgbOf(v.startsWith('var(') ? tok(v) : v), bg), theme + ' ' + name).toBeGreaterThanOrEqual(4.5);
    }
    expect(ratio(rgbOf(tok('sd-muted-ink')), card), theme + ' gutter').toBeGreaterThanOrEqual(4.5);
  });
  it('the two styles carry the mockup colours and FileViewer no longer uses defaultHighlightStyle', () => {
    expect(lightSyntax.module!.getRules()).toContain('oklch(0.47 0.17 305)');
    expect(darkSyntax.module!.getRules()).toContain('oklch(0.76 0.13 310)');
    expect(darkSyntax.module!.getRules()).toContain('italic');
    expect(cssFile('FileViewer.tsx')).not.toMatch(/defaultHighlightStyle/);
    expect(darkInk()).toBe('oklch(0.93 0 0)');
  });
  it('the real editor colours code with the dark style under html.dark and switches when the page theme flips', async () => {
    realEditor();
    const root = document.documentElement;
    root.classList.add('dark');
    try {
      read({ text: 'const x = 1;' });
      const { container } = render(<FileViewer project="pk" path="a.js" mode="content" readOnly />);
      const kw = () => [...container.querySelectorAll('.cm-content span')].find((s) => s.textContent === 'const');
      const dark = darkSyntax.style([t.definitionKeyword])!, light = lightSyntax.style([t.definitionKeyword])!;
      expect(dark).not.toBe(light);
      await waitFor(() => expect(kw()?.className).toBe(dark));
      root.classList.remove('dark');
      await waitFor(() => expect(kw()?.className).toBe(light));
    } finally {
      root.classList.remove('dark');
    }
  });
  it.each([['light', ':root'], ['dark', '.dark']] as const)('on %s changed rows every syntax colour and the text keep 4.5:1, and the + − marks on theirs', (theme, sel) => {
    const tok = tokensOf(sel), bg = rgbOf(tok('background')), card = rgbOf(tok('card'));
    const ok = rgbOf(tok('sd-ok')), bad = rgbOf(tok('destructive'));
    const rows = { add: over(ok, 0.16, bg), del: over(bad, 0.16, bg) };
    const text = theme === 'dark' ? darkInk() : tok('foreground');
    for (const [name, v] of [...Object.entries(SYNTAX[theme]), ['text', text]]) {
      for (const [row, under] of Object.entries(rows)) expect(ratio(rgbOf(v.startsWith('var(') ? tok(v) : v), under), theme + ' ' + name + ' on ' + row).toBeGreaterThanOrEqual(4.5);
    }
    const mark = rgbOf(tok('foreground'));
    expect(ratio(mark, over(ok, 0.16, card)), theme + ' +').toBeGreaterThanOrEqual(4.5);
    expect(ratio(mark, over(bad, 0.16, card)), theme + ' −').toBeGreaterThanOrEqual(4.5);
  });
  it('Files.css paints changed rows green from --sd-ok, not the grey --chart-2, and the marks in the page ink', () => {
    const css = cssFile('Files.css');
    expect(css).toContain('.fv-add { background: color-mix(in oklab, var(--sd-ok) 16%, transparent); }');
    expect(css).toContain('.fv-del { background: color-mix(in oklab, var(--destructive) 16%, transparent); }');
    expect(css).not.toMatch(/\.fv-(add|del) \{[^}]*--chart-2/);
    expect(css).toMatch(/\.fv-s-add \{[^}]*color: var\(--foreground\)/);
    expect(css).toMatch(/\.fv-s-del \{[^}]*color: var\(--foreground\)/);
  });
  it('the real editor marks changed rows with + and − in their own gutter, not by colour alone', async () => {
    realEditor();
    vi.mocked(files.fetchDiff).mockResolvedValue({ ok: true, data: { path: 'a.js', hunks: [{ oldStart: 1, newStart: 1, lines: [' a', '-b', '+B'] }] } });
    const { container } = render(<FileViewer project="pk" path="a.js" mode="diff" />);
    await waitFor(() => expect(container.querySelector('.fv-sign .fv-s-add')).not.toBeNull());
    expect(container.querySelector('.fv-sign .fv-s-add')!.textContent).toBe('+');
    expect(container.querySelector('.fv-sign .fv-s-del')!.textContent).toBe('−');
    expect(container.querySelectorAll('.fv-sign .fv-s-add, .fv-sign .fv-s-del')).toHaveLength(2);
    expect(container.querySelectorAll('.cm-line.fv-add')).toHaveLength(1);
    expect(container.querySelectorAll('.cm-line.fv-del')).toHaveLength(1);
  });
  it('content mode has no sign gutter', async () => {
    realEditor();
    read({ text: 'x' });
    const { container } = render(<FileViewer project="pk" path="a.js" mode="content" readOnly />);
    await waitFor(() => expect(container.querySelector('.cm-lineNumbers')).not.toBeNull());
    expect(container.querySelector('.fv-sign')).toBeNull();
  });
});
describe('editor.js entry and fv styles', () => {
  it('the lazy entry hangs FileViewer on window.__fkLazy.editor, on its last line', async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    await import('@/lazy/editor');
    expect((window as unknown as { __fkLazy: { editor: { FileViewer: unknown } } }).__fkLazy.editor.FileViewer).toBe(FileViewer);
    const src = readFileSync(resolve(__dirname, '../lazy/editor.tsx'), 'utf8').trim().split('\n');
    expect(src[src.length - 1]).toBe('(window.__fkLazy ??= {}).editor = { FileViewer };');
  });
  it('every fv control is 44px and the download keeps a focus ring', async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const css = readFileSync(resolve(__dirname, 'Files.css'), 'utf8');
    expect(css).toMatch(/\.fv-tools \[data-slot="button"\][^{]*\{[^}]*min-block-size: 44px; min-inline-size: 44px/);
    expect(css).toMatch(/\.fv-icon:focus-visible[^{]*\{[^}]*outline: 2px solid var\(--ring\)/);
    expect(css).toMatch(/\.fv-add \{/);
  });
});
