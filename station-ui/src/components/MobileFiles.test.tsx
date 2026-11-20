import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const files = vi.hoisted(() => ({
  fetchTree: vi.fn(),
  fetchRead: vi.fn(),
  downloadHref: (p: string, f: string) => '/station/files/download?project=' + encodeURIComponent(p) + '&path=' + encodeURIComponent(f),
}));
vi.mock('@/lib/files', () => files);
const lazy = vi.hoisted(() => ({ loadLazy: vi.fn() }));
vi.mock('@/lib/lazy', () => lazy);
lazy.loadLazy.mockResolvedValue({
  FileViewer: (p: { path: string; mode: string; scope?: string; readOnly?: boolean }) => <div data-testid="viewer" data-path={p.path} data-mode={p.mode} data-scope={p.scope} data-readonly={String(Boolean(p.readOnly))} />,
});
import { MobileFiles, dirOf, nameOf, sizeWords, useChanged } from './MobileFiles';

const P = 'F:\\ymlab\\fankeel';
const entry = (path: string, more: object = {}) => ({ path, kind: 'file', status: 'M', add: 3, del: 1, claimedBy: null, ...more });
const TREE = { entries: [entry('lib/remote.js', { add: 111, del: 39 }), { path: 'lib', kind: 'dir', status: null, add: null, del: null, claimedBy: null }, entry('assets/pane/chip.png', { add: null, del: null }), entry('lib/old.js', { status: 'D', add: 0, del: 40 })] };
const read = (more: object = {}) => ({ ok: true, data: { path: 'lib/remote.js', size: 4200, binary: false, tooBig: false, text: 'x', claimedBy: null, ...more } });
const tree = (entries: object[] = TREE.entries) => ({ ok: true, data: { entries } });
function Page({ onBack = () => {} }: { onBack?(): void }) {
  const changed = useChanged(P, 's1');
  return <MobileFiles changed={changed} project={P} task="Pane 遠端 chip 被拒時顯示原因" onBack={onBack} />;
}
const list = () => document.querySelector('[data-block="m-files"]') as HTMLElement;

afterEach(() => { files.fetchTree.mockReset(); files.fetchRead.mockReset(); });

describe('MobileFiles helpers', () => {
  it('name, folder, size words', () => {
    expect([nameOf('lib/remote.js'), dirOf('lib/remote.js'), dirOf('README.md')]).toEqual(['remote.js', 'lib/', '']);
    expect([sizeWords(900), sizeWords(18 * 1024), sizeWords(1.2 * 1048576)]).toEqual(['900 B', '18 KB', '1.2 MB']);
  });
});

describe('MobileFiles', () => {
  it('lists only the files of this session, with + and −, and asks for scope session:<id>', async () => {
    files.fetchTree.mockResolvedValue(tree());
    render(<Page />);
    expect(await screen.findByRole('button', { name: '打開 lib/remote.js：+111 −39' })).toBeTruthy();
    expect(files.fetchTree).toHaveBeenCalledWith({ project: P, mode: 'changes', scope: 'session:s1' });
    expect(list().querySelectorAll('[data-action="open-file"]').length).toBe(3);
    expect(list().querySelector('[data-count]')!.textContent).toContain('3');
    expect(screen.getByRole('heading', { level: 1, name: '改過的檔' })).toBeTruthy();
  });

  it('opens a file full screen, read only, switches to 改動, downloads, and comes back to the same list', async () => {
    files.fetchTree.mockResolvedValue(tree());
    files.fetchRead.mockResolvedValue(read());
    render(<Page />);
    fireEvent.click(await screen.findByRole('button', { name: '打開 lib/remote.js：+111 −39' }));
    const v = await screen.findByTestId('viewer');
    expect([v.dataset.path, v.dataset.mode, v.dataset.scope, v.dataset.readonly]).toEqual(['lib/remote.js', 'content', 'session:s1', 'true']);
    expect(screen.queryByRole('button', { name: /編輯/ })).toBeNull();
    expect(lazy.loadLazy).toHaveBeenCalledWith('editor');
    fireEvent.click(screen.getByRole('button', { name: '看改動' }));
    expect(screen.getByTestId('viewer').dataset.mode).toBe('diff');
    expect(screen.getByTestId('viewer').dataset.scope).toBe('session:s1');
    const dl = screen.getByRole('link', { name: '下載 remote.js' });
    expect([dl.getAttribute('href'), dl.getAttribute('download')]).toEqual([files.downloadHref(P, 'lib/remote.js'), 'remote.js']);
    fireEvent.click(screen.getByRole('button', { name: '返回改過的檔' }));
    expect(screen.queryByTestId('viewer')).toBeNull();
    expect(list().hasAttribute('inert')).toBe(false);
  });

  it('a binary file gets only a download, a deleted file opens on 改動', async () => {
    files.fetchTree.mockResolvedValue(tree());
    files.fetchRead.mockResolvedValue(read({ path: 'assets/pane/chip.png', size: 18 * 1024, binary: true, text: null }));
    render(<Page />);
    fireEvent.click(await screen.findByRole('button', { name: '打開 assets/pane/chip.png' }));
    // waitFor only retries on a throw, so a null from querySelector must throw.
    const blocked = await waitFor(() => {
      const b = document.querySelector<HTMLElement>('[data-block="m-file-blocked"]');
      if (!b) throw new Error('m-file-blocked not shown yet');
      return b;
    });
    expect(blocked.dataset.variant).toBe('binary');
    expect(screen.queryByTestId('viewer')).toBeNull();
    expect(screen.getByRole('link', { name: '下載 · 18 KB' }).getAttribute('download')).toBe('chip.png');
    fireEvent.click(screen.getByRole('button', { name: '返回改過的檔' }));
    files.fetchRead.mockResolvedValue(read({ path: 'lib/old.js' }));
    fireEvent.click(screen.getByRole('button', { name: '打開 lib/old.js：+0 −40' }));
    expect((await screen.findByTestId('viewer')).dataset.mode).toBe('diff');
  });

  it('empty and unreachable lists say so; 重新讀取 asks again', async () => {
    files.fetchTree.mockResolvedValueOnce({ ok: false, status: 0, why: 'network' }).mockResolvedValueOnce(tree([]));
    render(<Page />);
    expect((await screen.findByRole('alert')).textContent).toContain('讀不到改過的檔');
    fireEvent.click(screen.getByRole('button', { name: '重新讀取' }));
    expect(await screen.findByText('還沒改任何檔')).toBeTruthy();
    expect(files.fetchTree).toHaveBeenCalledTimes(2);
  });

  it('a swipe from the left edge goes back', async () => {
    const onBack = vi.fn();
    files.fetchTree.mockResolvedValue(tree());
    render(<Page onBack={onBack} />);
    await screen.findByRole('button', { name: '打開 lib/remote.js：+111 −39' });
    act(() => {
      fireEvent.touchStart(list(), { touches: [{ clientX: 8, clientY: 300 }] });
      fireEvent.touchEnd(list(), { changedTouches: [{ clientX: 140, clientY: 310 }] });
    });
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
