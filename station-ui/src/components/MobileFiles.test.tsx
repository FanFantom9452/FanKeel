import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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
const EDITOR = {
  FileViewer: (p: { path: string; mode: string; scope?: string; readOnly?: boolean }) => <div data-testid="viewer" data-path={p.path} data-mode={p.mode} data-scope={p.scope} data-readonly={String(Boolean(p.readOnly))} />,
};
lazy.loadLazy.mockResolvedValue(EDITOR);
import { MobileFiles, dirOf, nameOf, sizeWords, useChanged } from './MobileFiles';

const P = 'F:\\ymlab\\fankeel';
const entry = (path: string, more: object = {}) => ({ path, kind: 'file', status: 'M', add: 3, del: 1, claimedBy: null, ...more });
const TREE = { entries: [entry('lib/remote.js', { add: 111, del: 39 }), { path: 'lib', kind: 'dir', status: null, add: null, del: null, claimedBy: null }, entry('assets/pane/chip.png', { add: null, del: null }), entry('lib/old.js', { status: 'D', add: 0, del: 40 })] };
const read = (more: object = {}) => ({ ok: true, data: { path: 'lib/remote.js', size: 4200, binary: false, tooBig: false, text: 'x', claimedBy: null, ...more } });
const tree = (entries: object[] = TREE.entries) => ({ ok: true, data: { entries } });
function Page({ onBack = () => {}, session = 's1' }: { onBack?(): void; session?: string }) {
  const changed = useChanged(P, session);
  return <MobileFiles changed={changed} project={P} task="Pane 遠端 chip 被拒時顯示原因" onBack={onBack} />;
}
const list = () => document.querySelector('[data-block="m-files"]') as HTMLElement;
// waitFor only retries on a throw, so a null from querySelector must throw.
const shown = (block: string) => waitFor(() => {
  const b = document.querySelector<HTMLElement>('[data-block="' + block + '"]');
  if (!b) throw new Error(block + ' not shown yet');
  return b;
});
const REMOTE = '打開 lib/remote.js：+111 −39';
async function openRemote(got: object) {
  files.fetchTree.mockResolvedValue(tree());
  files.fetchRead.mockResolvedValue(got);
  render(<Page />);
  fireEvent.click(await screen.findByRole('button', { name: REMOTE }));
}
// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Mobile.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rulesOf = (sel: string) => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1].split(',').some((x) => x.trim() === sel)).map((m) => m[2]).join(';');

afterEach(() => { files.fetchTree.mockReset(); files.fetchRead.mockReset(); lazy.loadLazy.mockReset(); lazy.loadLazy.mockResolvedValue(EDITOR); });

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
    expect(await screen.findByRole('button', { name: REMOTE })).toBeTruthy();
    expect(files.fetchTree).toHaveBeenCalledWith({ project: P, mode: 'changes', scope: 'session:s1' });
    expect(list().querySelectorAll('[data-action="open-file"]').length).toBe(3);
    expect(list().querySelector('[data-count]')!.textContent).toContain('3');
    expect(screen.getByRole('heading', { level: 1, name: '改過的檔' })).toBeTruthy();
  });

  it('opens a file full screen, read only, switches to 改動, downloads, and comes back to the same list', async () => {
    await openRemote(read());
    const v = await screen.findByTestId('viewer');
    expect(list().hasAttribute('inert')).toBe(true);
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

  it('a binary file gets only a download', async () => {
    files.fetchTree.mockResolvedValue(tree());
    files.fetchRead.mockResolvedValue(read({ path: 'assets/pane/chip.png', size: 18 * 1024, binary: true, text: null }));
    render(<Page />);
    fireEvent.click(await screen.findByRole('button', { name: '打開 assets/pane/chip.png' }));
    expect((await shown('m-file-blocked')).dataset.variant).toBe('binary');
    expect(screen.queryByTestId('viewer')).toBeNull();
    expect(screen.getByRole('link', { name: '下載 · 18 KB' }).getAttribute('download')).toBe('chip.png');
  });

  it('a deleted file skips the read, shows the change and offers no download', async () => {
    files.fetchTree.mockResolvedValue(tree());
    files.fetchRead.mockImplementation(async (q: { path: string }) => (q.path === 'lib/old.js' ? { ok: false, status: 404, why: 'no such file on this page' } : read()));
    render(<Page />);
    fireEvent.click(await screen.findByRole('button', { name: '打開 lib/old.js：+0 −40' }));
    const v = await screen.findByTestId('viewer');
    expect([v.dataset.path, v.dataset.mode]).toEqual(['lib/old.js', 'diff']);
    const content = screen.getByRole('button', { name: '看內容（檔已刪除）' }) as HTMLButtonElement;
    expect([content.disabled, content.getAttribute('aria-pressed')]).toEqual([true, 'false']);
    expect(files.fetchRead).not.toHaveBeenCalledWith(expect.objectContaining({ path: 'lib/old.js' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('link', { name: /下載/ })).toBeNull();
  });

  it('a too-big file gets only a download with its size', async () => {
    await openRemote(read({ size: 3 * 1048576, tooBig: true, text: null }));
    expect((await shown('m-file-blocked')).dataset.variant).toBe('too-big');
    expect(screen.getByText('超過 2 MB，下載後用「檔案」app 打開')).toBeTruthy();
    expect(screen.getByRole('link', { name: '下載 · 3.0 MB' }).getAttribute('download')).toBe('remote.js');
    expect(screen.queryByTestId('viewer')).toBeNull();
  });

  it('an empty file says so on 內容 and still shows 改動', async () => {
    await openRemote(read({ size: 0, text: '' }));
    expect(await screen.findByText('這個檔是空的')).toBeTruthy();
    expect(screen.queryByTestId('viewer')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '看改動' }));
    expect(screen.getByTestId('viewer').dataset.mode).toBe('diff');
  });

  it('a file that did not come back reads again on 重新讀取', async () => {
    files.fetchTree.mockResolvedValue(tree());
    files.fetchRead.mockResolvedValueOnce({ ok: false, status: 0, why: 'network' }).mockResolvedValueOnce(read());
    render(<Page />);
    fireEvent.click(await screen.findByRole('button', { name: REMOTE }));
    expect((await screen.findByRole('alert')).textContent).toContain('電腦沒回應');
    fireEvent.click(screen.getByRole('button', { name: '重新讀取' }));
    expect(await screen.findByTestId('viewer')).toBeTruthy();
    expect(files.fetchRead).toHaveBeenCalledTimes(2);
  });

  it('a 404 and a 403 say why, not 電腦沒回應', async () => {
    await openRemote({ ok: false, status: 404, why: 'no such file on this page' });
    const a = await screen.findByRole('alert');
    expect(a.textContent).toContain('找不到');
    expect(a.textContent).not.toContain('電腦沒回應');
    fireEvent.click(screen.getByRole('button', { name: '返回改過的檔' }));
    files.fetchRead.mockResolvedValue({ ok: false, status: 403, why: 'only a paired phone reads another computer through this station' });
    fireEvent.click(screen.getByRole('button', { name: REMOTE }));
    const b = await screen.findByRole('alert');
    expect(b.textContent).toContain('only a paired phone reads another computer through this station');
    expect(b.textContent).not.toContain('電腦沒回應');
  });

  it('a viewer that fails to load says so, and 重新讀取 loads it again', async () => {
    lazy.loadLazy.mockRejectedValueOnce(new Error('editor.js 404'));
    await openRemote(read());
    const a = await screen.findByRole('alert');
    expect(a.textContent).toContain('看檔元件');
    expect(a.textContent).not.toContain('電腦沒回應');
    fireEvent.click(screen.getByRole('button', { name: '重新讀取' }));
    expect(await screen.findByTestId('viewer')).toBeTruthy();
    expect(lazy.loadLazy).toHaveBeenCalledTimes(2);
  });

  it('empty and unreachable lists say so; 重新讀取 asks again', async () => {
    files.fetchTree.mockResolvedValueOnce({ ok: false, status: 0, why: 'network' }).mockResolvedValueOnce(tree([]));
    render(<Page />);
    expect((await screen.findByRole('alert')).textContent).toContain('讀不到改過的檔');
    fireEvent.click(screen.getByRole('button', { name: '重新讀取' }));
    expect(await screen.findByText('還沒改任何檔')).toBeTruthy();
    expect(files.fetchTree).toHaveBeenCalledTimes(2);
  });

  it('a new session that fails to load shows the error, not the old list', async () => {
    files.fetchTree.mockResolvedValueOnce(tree()).mockResolvedValueOnce({ ok: false, status: 0, why: 'network' });
    const { rerender } = render(<Page />);
    await screen.findByRole('button', { name: REMOTE });
    rerender(<Page session="s2" />);
    expect(screen.queryByRole('button', { name: REMOTE })).toBeNull();
    expect((await screen.findByRole('alert')).textContent).toContain('讀不到改過的檔');
    expect(screen.queryByRole('button', { name: REMOTE })).toBeNull();
    expect(files.fetchTree).toHaveBeenLastCalledWith({ project: P, mode: 'changes', scope: 'session:s2' });
  });

  it('a row lays icon, name and +/− side by side, though .m-row stacks its children', async () => {
    expect(rulesOf('.m-row')).toMatch(/flex-direction:\s*column/);
    expect(rulesOf('.m-row-1')).toMatch(/display:\s*flex/);
    expect(rulesOf('.m-row-1')).not.toMatch(/flex-direction:\s*column/);
    files.fetchTree.mockResolvedValue(tree());
    render(<Page />);
    const row = await screen.findByRole('button', { name: REMOTE });
    expect(row.children.length).toBe(1);
    const line = row.firstElementChild as HTMLElement;
    expect(line.classList.contains('m-row-1')).toBe(true);
    expect(line.querySelector('svg')).toBeTruthy();
    expect(line.textContent).toContain('remote.js');
    expect(line.textContent).toContain('+111');
  });

  it('opening a file moves focus into it, and closing it returns focus to the row', async () => {
    files.fetchTree.mockResolvedValue(tree());
    files.fetchRead.mockResolvedValue(read());
    render(<Page />);
    const row = await screen.findByRole('button', { name: REMOTE });
    row.focus();
    fireEvent.click(row);
    await screen.findByTestId('viewer');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '返回改過的檔' }));
    fireEvent.click(screen.getByRole('button', { name: '返回改過的檔' }));
    expect(document.activeElement).toBe(row);
  });

  it('a swipe from the left edge goes back', async () => {
    const onBack = vi.fn();
    files.fetchTree.mockResolvedValue(tree());
    render(<Page onBack={onBack} />);
    await screen.findByRole('button', { name: REMOTE });
    act(() => {
      fireEvent.touchStart(list(), { touches: [{ clientX: 8, clientY: 300 }] });
      fireEvent.touchEnd(list(), { changedTouches: [{ clientX: 140, clientY: 310 }] });
    });
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('a swipe that starts away from the edge, or runs mostly up and down, does not go back', async () => {
    const onBack = vi.fn();
    files.fetchTree.mockResolvedValue(tree());
    render(<Page onBack={onBack} />);
    await screen.findByRole('button', { name: REMOTE });
    act(() => {
      fireEvent.touchStart(list(), { touches: [{ clientX: 40, clientY: 300 }] });
      fireEvent.touchEnd(list(), { changedTouches: [{ clientX: 200, clientY: 300 }] });
    });
    act(() => {
      fireEvent.touchStart(list(), { touches: [{ clientX: 8, clientY: 300 }] });
      fireEvent.touchEnd(list(), { changedTouches: [{ clientX: 140, clientY: 420 }] });
    });
    expect(onBack).not.toHaveBeenCalled();
  });
});

describe('MobileFiles in the session page', () => {
  it('useChanged with a base reads the tree through /station/peer/<machine>/', async () => {
    files.fetchTree.mockResolvedValue(tree());
    const seen: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (u: string) => { seen.push(u); return new Response('{}'); }));
    function Peer() { const c = useChanged(P, 's9', '/station/peer/lab-pc'); return <MobileFiles changed={c} project={P} task="t" onBack={() => {}} embedded />; }
    render(<Peer />);
    await screen.findByRole('button', { name: REMOTE });
    const [q, via] = files.fetchTree.mock.calls[0];
    expect(q).toEqual({ project: P, mode: 'changes', scope: 'session:s9' });
    await via('/station/files/tree?project=x', undefined);
    expect(seen).toEqual(['/station/peer/lab-pc/station/files/tree?project=x']);
    vi.unstubAllGlobals();
  });

  it('embedded draws no back button and no h1, keeps the list named, and still opens a file', async () => {
    files.fetchTree.mockResolvedValue(tree());
    files.fetchRead.mockResolvedValue(read());
    function Pane() { const c = useChanged(P, 's1'); return <MobileFiles changed={c} project={P} task="t" onBack={() => {}} embedded />; }
    render(<Pane />);
    await screen.findByRole('button', { name: REMOTE });
    expect(files.fetchTree.mock.calls[0]).toEqual([{ project: P, mode: 'changes', scope: 'session:s1' }]);
    expect(list().querySelector('[data-action="back"]')).toBeNull();
    expect(screen.queryByRole('heading', { level: 1, name: '改過的檔' })).toBeNull();
    expect(document.getElementById(list().getAttribute('aria-labelledby')!)!.textContent).toBe('改過的檔');
    fireEvent.click(screen.getByRole('button', { name: REMOTE }));
    expect(await screen.findByTestId('viewer')).toBeTruthy();
  });

  it('a file view is one history entry: Android back closes it to the list, ← pops its own entry, and an edge swipe does nothing', async () => {
    const push = vi.spyOn(window.history, 'pushState');
    const pop = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    await openRemote(read());
    await screen.findByTestId('viewer');
    expect(push).toHaveBeenCalledTimes(1);
    const view = document.querySelector('[data-block="m-file-view"]')!;
    fireEvent.touchStart(view, { touches: [{ clientX: 8, clientY: 300 }] });
    fireEvent.touchEnd(view, { changedTouches: [{ clientX: 140, clientY: 310 }] });
    expect(document.querySelector('[data-block="m-file-view"]')).not.toBeNull();
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    await waitFor(() => expect(document.querySelector('[data-block="m-file-view"]')).toBeNull());
    expect([list().hasAttribute('inert'), pop.mock.calls.length]).toEqual([false, 0]);
    fireEvent.click(screen.getByRole('button', { name: REMOTE }));
    await screen.findByTestId('viewer');
    fireEvent.click(screen.getByRole('button', { name: '返回改過的檔' }));
    expect(document.querySelector('[data-block="m-file-view"]')).toBeNull();
    expect([push.mock.calls.length, pop.mock.calls.length]).toEqual([2, 1]);
    push.mockRestore();
    pop.mockRestore();
  });
});
