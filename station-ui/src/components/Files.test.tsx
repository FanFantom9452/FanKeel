// station-ui/src/components/Files.test.tsx — 檔案頁（spec §4、§8；mockup .fankeel/build/2026-11-19-station-desktop/mockup.html 的 #f-mode-*、#f-from-work、#f-search）。
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as files from '@/lib/files';
import * as fetch from '@/lib/fetch';
import { loadLazy } from '@/lib/lazy';
import { registerPage } from '@/lib/pages';
import { parseRoute, type PageProps } from '@/lib/route';
import { Files, filesHref, groupChanges, pushRecent, recentOf } from './Files';

const Viewer = (p: { path: string; mode: string; line?: number; scope?: string; nonce?: string; changed?: boolean; tools?: ReactNode }) =>
  <div data-testid="viewer" data-path={p.path} data-mode={p.mode} data-line={p.line ?? ''} data-scope={p.scope} data-nonce={p.nonce} data-changed={String(p.changed)}>{p.tools}</div>;
const lay = vi.hoisted(() => ({ width: 320 as number | null, sync: vi.fn() }));
vi.mock('@/lib/files', () => ({ fetchTree: vi.fn(), fetchRead: vi.fn(), searchFiles: vi.fn(), downloadHref: () => '#' }));
vi.mock('@/lib/pages', () => ({ registerPage: vi.fn() }));
vi.mock('@/lib/lazy', () => ({ loadLazy: vi.fn() }));
vi.mock('@/lib/layout', async (orig) => ({ ...(await orig<typeof import('@/lib/layout')>()), usePanel: () => ({ side: 'left', setSide: vi.fn(), width: lay.width, setWidth: vi.fn() }), PanelMenu: () => null, useLayoutSync: lay.sync }));
vi.mock('@/lib/fetch', async (orig) => ({ ...(await orig<typeof import('@/lib/fetch')>()), postForm: vi.fn(async () => ({ ok: true, data: '' })) }));

// registerPage 在 import 時就叫了；afterEach 的 clearAllMocks 會清掉它，先記下來。
const registered = vi.mocked(registerPage).mock.calls.map(([k]) => k);
const css = readFileSync(resolve(__dirname, 'Files.css'), 'utf8');
const E = (path: string, kind: 'file' | 'dir' = 'file', over = {}) => ({ path, kind, status: null, add: null, del: null, claimedBy: null, ...over });
const CHANGES = [E('lib/files.js', 'file', { status: 'A', add: 142, del: 0 }), E('lib/remote.js', 'file', { status: 'M', add: 12, del: 3, claimedBy: 's1' }), E('hooks/pane.ts', 'file', { status: 'M', add: 9, del: 2 })];
const data = (mode?: string) => ({ sessions: [{ id: 's1', root: '/r', pkey: 'pk', task: 'TODO 全表盤點', stage: 'build', step: 4, steps: 7, updated: 2 }], nonce: 'n0', profiles: { machine: { values: mode ? { 'ui.files.mode': mode } : {} } } });
const props = (hash: string, d = data(), go = vi.fn()) => ({ data: d, load: 'ok', now: 0, route: parseRoute(hash), go, reload() {}, openGate() {} }) as unknown as PageProps;
beforeEach(() => {
  localStorage.clear(); lay.width = 320;
  vi.mocked(loadLazy).mockResolvedValue({ FileViewer: Viewer } as never);
  vi.mocked(files.fetchTree).mockImplementation(async (q) => ({ ok: true, data: { entries:
    q.mode === 'changes' ? CHANGES : q.mode === 'path' ? [E('lib', 'dir'), E(q.path ?? '')] : q.path === 'lib' ? [E('lib/remote.js')] : q.path ? [] : [E('lib', 'dir'), E('README.md')] } }));
});
afterEach(() => vi.clearAllMocks());

describe('Files helpers', () => {
  it('filesHref drops empty keys; groupChanges heads each folder with its count', () => {
    expect(filesHref({ project: 'pk', path: 'lib/a.js', mode: 'diff', scope: undefined })).toBe('#/files?project=pk&path=lib%2Fa.js&mode=diff');
    expect(groupChanges(CHANGES).map((x) => ('dir' in x ? 'D:' + x.dir + ':' + x.n : x.e.path))).toEqual(['D:hooks:1', 'hooks/pane.ts', 'D:lib:2', 'lib/files.js', 'lib/remote.js']);
  });
  it('recent files are newest first, unique, at most 20', () => {
    for (let i = 0; i < 22; i++) pushRecent('pk', 'f' + i);
    pushRecent('pk', 'f5');
    expect(recentOf('pk')).toHaveLength(20);
    expect(recentOf('pk').slice(0, 2)).toEqual(['f5', 'f21']);
  });
});

describe('Files page', () => {
  it('registers itself, and never imports FileViewer except as a type', () => {
    expect(registered).toContain('files');
    const src = readFileSync(resolve(__dirname, 'Files.tsx'), 'utf8');
    expect(src).not.toMatch(/^import (?!type )[^;]*FileViewer/m);
    expect(src).toMatch(/loadLazy\('editor'\)/);
  });
  it('syncs the layout on every render; no stored width falls back to 320px', () => {
    lay.width = null;
    const p = props('#/files');
    const { container, rerender } = render(<Files {...p} />);
    expect(lay.sync).toHaveBeenCalledWith(p.data);
    const n = lay.sync.mock.calls.length;
    rerender(<Files {...p} />);
    expect(lay.sync.mock.calls.length).toBeGreaterThan(n);
    expect((container.querySelector('[data-block="d-files"]') as HTMLElement).style.getPropertyValue('--df-w')).toBe('320px');
  });
  it('opens in the mode ui.files.mode remembers; with none, 改動', async () => {
    const a = render(<Files {...props('#/files', data('tree'))} />);
    await waitFor(() => expect(a.container.textContent).toContain('README.md'));
    expect(a.container.textContent).toContain('沒選檔');
    a.unmount();
    const b = render(<Files {...props('#/files')} />);
    await waitFor(() => expect(b.container.querySelector('[data-action="open-diff"]')).not.toBeNull());
    expect(b.container.querySelector('[data-block="d-tree"]')!.textContent).toContain('3 個檔');
    expect(loadLazy).not.toHaveBeenCalled();
  });
  it('picking a mode writes ui.files.mode on the machine layer', async () => {
    const { container } = render(<Files {...props('#/files')} />);
    fireEvent.click(container.querySelector('[data-tm-to="tree"]')!);
    expect(fetch.postForm).toHaveBeenCalledWith('/profile', { nonce: 'n0', scope: 'machine', key: 'ui.files.mode', value: 'tree' });
    await waitFor(() => expect(container.textContent).toContain('README.md'));
  });
  it('改動 takes a commit sha and compares that commit', () => {
    const go = vi.fn();
    const { container } = render(<Files {...props('#/files', data(), go)} />);
    fireEvent.change(screen.getByPlaceholderText('commit sha'), { target: { value: ' abc1234 ' } });
    fireEvent.click(container.querySelector('[data-action="commit-scope"]')!);
    expect(go).toHaveBeenLastCalledWith(filesHref({ project: 'pk', scope: 'commit:abc1234' }));
  });
  it('a folder in the tree loads its children on demand', async () => {
    const { container } = render(<Files {...props('#/files', data('tree'))} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /^lib/ })).not.toBeNull());
    fireEvent.click(screen.getByRole('button', { name: /^lib/ }));
    await waitFor(() => expect(container.textContent).toContain('remote.js'));
    expect(files.fetchTree).toHaveBeenCalledWith({ project: 'pk', mode: 'tree', scope: 'worktree', path: 'lib' });
  });
  it('a 5000-entry folder draws only the rows in view', async () => {
    vi.mocked(files.fetchTree).mockResolvedValue({ ok: true, data: { entries: Array.from({ length: 5000 }, (_, i) => E('f' + i + '.js')) } });
    const { container } = render(<Files {...props('#/files', data('tree'))} />);
    await waitFor(() => expect(container.textContent).toContain('f0.js'));
    expect(container.querySelectorAll('[data-block="d-tree"] li').length).toBeLessThan(60);
  });
  it('from work: the session scope, the lazy viewer in diff with the nonce, and up/down through the changed files', async () => {
    const go = vi.fn();
    const { container } = render(<Files {...props('#/files?project=pk&path=lib/files.js&scope=session:s1&mode=diff', data(), go)} />);
    await waitFor(() => expect(container.querySelector('[data-action="next-change"]')).not.toBeNull());
    expect(loadLazy).toHaveBeenCalledWith('editor');
    expect((container.querySelector('[data-action="change-scope"]') as HTMLSelectElement).value).toBe('session:s1');
    expect(files.fetchTree).toHaveBeenCalledWith({ project: 'pk', mode: 'changes', scope: 'session:s1' });
    const v = screen.getByTestId('viewer');
    expect([v.dataset.path, v.dataset.mode, v.dataset.scope, v.dataset.nonce]).toEqual(['lib/files.js', 'diff', 'session:s1', 'n0']);
    expect(container.textContent).toContain('2/3');
    fireEvent.click(container.querySelector('[data-action="next-change"]')!);
    expect(go).toHaveBeenLastCalledWith(filesHref({ project: 'pk', path: 'lib/remote.js', mode: 'diff', scope: 'session:s1' }));
  });
  it('search lists names and hit lines; a hit opens at its line', async () => {
    vi.mocked(files.searchFiles).mockImplementation(async (q) => ({ ok: true, data: { hits: q.kind === 'name' ? [] : [{ path: 'lib/remote.js', line: 34, text: 'const LOCAL = new Set' }] } }));
    const go = vi.fn();
    const { container } = render(<Files {...props('#/files', data(), go)} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'LOCAL' } });
    await waitFor(() => expect(container.querySelector('.df-hit')).not.toBeNull(), { timeout: 1000 });
    expect(container.textContent).toContain('1 檔 · 1 行');
    fireEvent.click(container.querySelector('.df-hit')!);
    expect(go).toHaveBeenLastCalledWith(filesHref({ project: 'pk', path: 'lib/remote.js', mode: 'content', line: 34 }));
  });
  it('opening a file records it for 只看檔案', async () => {
    const { container } = render(<Files {...props('#/files', data('tree'))} />);
    await waitFor(() => expect(container.textContent).toContain('README.md'));
    fireEvent.click(screen.getByRole('link', { name: /README\.md/ }));
    expect(recentOf('pk')).toEqual(['README.md']);
    fireEvent.click(container.querySelector('[data-tm-to="flat"]')!);
    expect(container.querySelector('[data-block="d-tree"]')!.textContent).toContain('最近開過 1 個');
  });
  it('a .md file offers the rendered view, drawn by Docs md()', async () => {
    vi.mocked(files.fetchRead).mockResolvedValue({ ok: true, data: { path: 'a.md', size: 9, binary: false, tooBig: false, text: '# T\n\nhello', claimedBy: null } });
    const { container } = render(<Files {...props('#/files?project=pk&path=a.md&mode=doc')} />);
    await waitFor(() => expect(container.querySelector('.df-doc p[data-l]')?.textContent).toBe('hello'));
    expect(container.querySelector('[data-view="doc"]')!.getAttribute('aria-pressed')).toBe('true');
  });
  it('tree rows are the mockup 36px and keep a focus ring', () => {
    expect(css).toMatch(/\.df-row \{[^}]*block-size: 36px/);
    expect(css).toMatch(/\.df-row:focus-visible[^{]*\{[^}]*outline: 2px solid var\(--ring\)/);
    expect(css).toMatch(/\.df-icon \{[^}]*min-block-size: 44px; min-inline-size: 44px/);
  });
  it('the search and sha inputs draw their own focus ring', () => {
    expect(css).toMatch(/\.df-find input:focus-visible[^{]*\{[^}]*outline: 2px solid var\(--ring\)/);
    const src = readFileSync(resolve(__dirname, 'Files.tsx'), 'utf8');
    for (const id of ['df-q', 'df-sha']) expect(src).toMatch(new RegExp(`<form [^>]*className="df-find"[^>]*>(?:(?!</form>)[\\s\\S])*<input [^>]*id="${id}"`));
  });
});

const BAD = { ok: false as const, status: 500, why: 'boom' };
const deferred = <T,>() => { let res!: (v: T) => void; const p = new Promise<T>((r) => (res = r)); return { p, res }; };
const two = () => ({ ...data('tree'), sessions: [...data().sessions, { id: 's2', root: '/q', pkey: 'pk2', task: '別的', stage: 'plan', step: 1, steps: 7, updated: 1 }] });
type Tree = Awaited<ReturnType<typeof files.fetchTree>>;

describe('Files page, when a read fails', () => {
  it('the editor bundle failing to load says so and retries', async () => {
    vi.mocked(loadLazy).mockRejectedValueOnce(new Error('讀不到 editor.js'));
    const { container } = render(<Files {...props('#/files?project=pk&path=a.js')} />);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('檢視器載入失敗'));
    fireEvent.click(screen.getByRole('button', { name: '重試' }));
    await waitFor(() => expect(screen.getByTestId('viewer')).not.toBeNull());
    expect(container.textContent).not.toContain('載入檢視器');
  });
  it('a failed change list is an error line, not 0 個檔', async () => {
    vi.mocked(files.fetchTree).mockResolvedValue(BAD);
    const { container } = render(<Files {...props('#/files')} />);
    await waitFor(() => expect(container.querySelector('[data-block="d-tree"] [role="alert"]')?.textContent).toContain('boom'));
    expect(container.querySelector('[data-block="d-tree"]')!.textContent).not.toContain('0 個檔');
  });
  it('a folder that fails to open says so', async () => {
    const ok = vi.mocked(files.fetchTree).getMockImplementation()!;
    vi.mocked(files.fetchTree).mockImplementation(async (q) => (q.path === 'lib' ? BAD : ok(q)));
    const { container } = render(<Files {...props('#/files', data('tree'))} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /^lib/ })).not.toBeNull());
    fireEvent.click(screen.getByRole('button', { name: /^lib/ }));
    await waitFor(() => expect(container.querySelector('[data-block="d-tree"] [role="alert"]')?.textContent).toContain('lib'));
  });
  it('a failed path chain says so', async () => {
    const ok = vi.mocked(files.fetchTree).getMockImplementation()!;
    vi.mocked(files.fetchTree).mockImplementation(async (q) => (q.mode === 'path' ? BAD : ok(q)));
    const { container } = render(<Files {...props('#/files?project=pk&path=a.js', data('path'))} />);
    await waitFor(() => expect(container.querySelector('[data-block="d-tree"] [role="alert"]')?.textContent).toContain('boom'));
  });
  it('a failed search says so', async () => {
    vi.mocked(files.searchFiles).mockResolvedValue(BAD);
    const { container } = render(<Files {...props('#/files')} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'LOCAL' } });
    await waitFor(() => expect(container.querySelector('[data-block="d-tree"] [role="alert"]')?.textContent).toContain('搜尋'), { timeout: 1000 });
  });
  it('a bad commit sha says why and goes nowhere', () => {
    const go = vi.fn();
    const { container } = render(<Files {...props('#/files', data(), go)} />);
    fireEvent.change(screen.getByPlaceholderText('commit sha'), { target: { value: 'xyz' } });
    fireEvent.click(container.querySelector('[data-action="commit-scope"]')!);
    expect(go).not.toHaveBeenCalled();
    expect(container.textContent).toContain('請輸入 4 到 40 位十六進位的 commit sha');
  });
  it('a mode the profile refuses to store is put back, with the reason', async () => {
    vi.mocked(fetch.postForm).mockResolvedValueOnce({ ok: false, status: 403, why: 'bad nonce' });
    const { container } = render(<Files {...props('#/files')} />);
    fireEvent.click(container.querySelector('[data-tm-to="tree"]')!);
    await waitFor(() => expect(container.querySelector('[data-tm-to="changes"]')!.getAttribute('aria-pressed')).toBe('true'));
    expect(screen.getByRole('alert').textContent).toContain('bad nonce');
  });
  it('editing a refused commit sha clears its error and aria-invalid', () => {
    const { container } = render(<Files {...props('#/files')} />);
    const sha = screen.getByPlaceholderText('commit sha');
    fireEvent.change(sha, { target: { value: 'xyz' } });
    fireEvent.click(container.querySelector('[data-action="commit-scope"]')!);
    expect(sha.getAttribute('aria-invalid')).toBe('true');
    expect(container.textContent).toContain('請輸入 4 到 40 位十六進位的 commit sha');
    fireEvent.change(sha, { target: { value: 'abc' } });
    expect(sha.getAttribute('aria-invalid')).toBe('false');
    expect(container.textContent).not.toContain('請輸入 4 到 40 位十六進位的 commit sha');
  });
  it('a refused first mode does not undo a second mode picked while it was saving', async () => {
    let fail!: () => void;
    vi.mocked(fetch.postForm).mockImplementationOnce(() => new Promise((r) => { fail = () => r({ ok: false, status: 403, why: 'bad nonce' }); }));
    const { container } = render(<Files {...props('#/files')} />);
    fireEvent.click(container.querySelector('[data-tm-to="tree"]')!);
    fireEvent.click(container.querySelector('[data-tm-to="flat"]')!);
    await act(async () => fail());
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('bad nonce'));
    expect(container.querySelector('[data-tm-to="flat"]')!.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('Files page, keys, scrolling and late answers', () => {
  it('/ focuses the search box, but not while typing in a field', () => {
    render(<Files {...props('#/files')} />);
    const q = screen.getByRole('searchbox'), sha = screen.getByPlaceholderText('commit sha');
    act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true })));
    expect(document.activeElement).toBe(q);
    sha.focus();
    act(() => void sha.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true })));
    expect(document.activeElement).toBe(sha);
  });
  it('scrolling the 5000-row list draws the rows scrolled to', async () => {
    vi.mocked(files.fetchTree).mockResolvedValue({ ok: true, data: { entries: Array.from({ length: 5000 }, (_, i) => E('f' + i + '.js')) } });
    const { container } = render(<Files {...props('#/files', data('tree'))} />);
    await waitFor(() => expect(container.textContent).toContain('f0.js'));
    const el = container.querySelector('.df-scroll') as HTMLElement;
    Object.defineProperty(el, 'scrollTop', { configurable: true, value: 36 * 3000 });
    fireEvent.scroll(el);
    await waitFor(() => expect(container.textContent).toContain('f3000.js'));
    expect(container.textContent).not.toContain('f0.js');
    expect(container.querySelectorAll('[data-block="d-tree"] li').length).toBeLessThan(60);
  });
  it('switching project mid-load drops the old project late tree', async () => {
    const late = deferred<Tree>();
    vi.mocked(files.fetchTree).mockImplementation((q) => (q.project === 'pk' ? late.p : Promise.resolve({ ok: true, data: { entries: [E('B.md')] } })));
    const { container, rerender } = render(<Files {...props('#/files?project=pk', two())} />);
    rerender(<Files {...props('#/files?project=pk2', two())} />);
    await waitFor(() => expect(container.textContent).toContain('B.md'));
    await act(async () => late.res({ ok: true, data: { entries: [E('A.md')] } }));
    expect(container.textContent).not.toContain('A.md');
  });
  it('switching project mid-load drops the old project late path chain', async () => {
    const late = deferred<Tree>();
    vi.mocked(files.fetchTree).mockImplementation((q) => (q.project === 'pk' && q.mode === 'path' ? late.p
      : Promise.resolve({ ok: true, data: { entries: q.mode === 'path' ? [E('newdir', 'dir'), E('a.js')] : [] } })));
    const d = { ...two(), profiles: { machine: { values: { 'ui.files.mode': 'path' } } } };
    const { container, rerender } = render(<Files {...props('#/files?project=pk&path=a.js', d)} />);
    rerender(<Files {...props('#/files?project=pk2&path=a.js', d)} />);
    await waitFor(() => expect(container.textContent).toContain('newdir'));
    await act(async () => late.res({ ok: true, data: { entries: [E('olddir', 'dir'), E('a.js')] } }));
    expect(container.textContent).not.toContain('olddir');
  });
  it('the side selects are 44px tall', () => {
    expect(css).toMatch(/\.df-side \.dk-select \{[^}]*min-block-size: 44px/);
  });
  it('the side selects shrink to the side; the scope select and the sha form take the same full width', () => {
    expect(css).toMatch(/\.df-side \.dk-select \{[^}]*min-inline-size: 0; max-inline-size: 100%/);
    expect(css).toMatch(/\.df-head > \.dk-select, \.df-head > \.df-find \{[^}]*flex: 1 1 100%/);
    expect(css).toMatch(/\.df-find input \{[^}]*min-inline-size: 0/);
  });
  it('at 900px and narrower the side list stacks above the viewer and scrolls on its own', () => {
    const m = css.match(/@media \(max-width: 900px\) \{([\s\S]*?)\n\}/);
    expect(m).not.toBeNull();
    expect(m![1]).toMatch(/\.df, \.df\[data-side\] \{[^}]*grid-template-columns: minmax\(0, 1fr\)/);
    expect(m![1]).toMatch(/\.df\[data-side\] > \.df-side \{[^}]*order: 0/);
    expect(m![1]).toMatch(/\.df-side \{[^}]*max-block-size: [^;]+;[^}]*overflow: auto/);
  });
  it('rows are 44px on touch or narrow screens, the virtual list steps by that height and follows a media change until unmount', async () => {
    expect(css).toMatch(/@media \(pointer: coarse\), \(max-width: 640px\) \{\s*\.df-row \{[^}]*block-size: 44px/);
    const TOUCH = '(pointer: coarse), (max-width: 640px)';
    const real = window.matchMedia;
    // 螢幕從桌面變成觸控／窄螢幕時，change 要讓列高跟著換；卸載後不再聽。
    let touch = false;
    const heard = new Set<() => void>();
    const remove = vi.fn((_: string, f: () => void) => heard.delete(f));
    window.matchMedia = ((query: string) => ({
      get matches() { return query === TOUCH && touch; },
      media: query,
      addEventListener: (_: string, f: () => void) => { if (query === TOUCH) heard.add(f); },
      removeEventListener: remove,
    })) as unknown as typeof window.matchMedia;
    try {
      vi.mocked(files.fetchTree).mockResolvedValue({ ok: true, data: { entries: Array.from({ length: 100 }, (_, i) => E('f' + i + '.js')) } });
      const { container, unmount } = render(<Files {...props('#/files', data('tree'))} />);
      await waitFor(() => expect(container.textContent).toContain('f0.js'));
      const ul = () => (container.querySelector('[data-block="d-tree"] ul') as HTMLElement).style.blockSize;
      expect(ul()).toBe('3600px');
      touch = true;
      act(() => heard.forEach((f) => f()));
      expect(ul()).toBe('4400px');
      expect(heard.size).toBeGreaterThan(0);
      unmount();
      expect(remove).toHaveBeenCalledWith('change', expect.any(Function));
      expect(heard.size).toBe(0);
    } finally { window.matchMedia = real; }
  });
  it('tells the viewer whether the open file is in this scope\'s changes, and nothing until the list is in', async () => {
    let done!: () => void;
    vi.mocked(files.fetchTree).mockImplementation((q) => (q.mode === 'changes' ? new Promise((r) => (done = () => r({ ok: true, data: { entries: CHANGES } }))) : Promise.resolve({ ok: true, data: { entries: [] } })));
    const a = render(<Files {...props('#/files?project=pk&path=README.md&mode=diff')} />);
    await waitFor(() => expect(screen.getByTestId('viewer').dataset.changed).toBe('undefined'));
    await act(async () => done());
    expect(screen.getByTestId('viewer').dataset.changed).toBe('false');
    a.unmount();
    vi.mocked(files.fetchTree).mockResolvedValue({ ok: true, data: { entries: CHANGES } });
    render(<Files {...props('#/files?project=pk&path=lib/remote.js&mode=diff')} />);
    await waitFor(() => expect(screen.getByTestId('viewer').dataset.changed).toBe('true'));
  });
});
