// station-ui/src/components/FileViewer.test.tsx — 檔案內容欄（spec §4；mockup station-desktop #f-content、#f-diff、#f-edit、#f-warn、#f-saved、#f-big）。
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as files from '@/lib/files';
import { FileViewer, changedLines, diffDoc, sizeText, type MakeEditor } from './FileViewer';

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

afterEach(() => vi.clearAllMocks());

describe('FileViewer helpers', () => {
  it('diffDoc strips the marker, numbers by the new file (deletions by the old) and heads each hunk', () => {
    const d = diffDoc({ path: 'x', hunks: [{ oldStart: 3, newStart: 3, lines: [' a', '-b', '+B', ' c'] }] });
    expect(d.doc).toBe('@@ -3 +3 @@\na\nb\nB\nc');
    expect(d.marks).toEqual([{ label: '', cls: 'hunk' }, { label: '3', cls: '' }, { label: '4', cls: 'del' }, { label: '4', cls: 'add' }, { label: '5', cls: '' }]);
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
  it('the real editor draws the text with line numbers', async () => {
    Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => new DOMRect();
    read({ text: 'const x = 1;' });
    const { container } = render(<FileViewer project="pk" path="a.js" mode="content" readOnly />);
    await waitFor(() => expect(container.querySelector('.cm-content')?.textContent).toBe('const x = 1;'));
    expect(container.querySelector('.cm-lineNumbers')).not.toBeNull();
  });
});
