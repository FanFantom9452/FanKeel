import * as React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BASE, fromScript, loadLazy, useLazy, type LazyName } from './lazy';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LAZY, lazyConfig, lazyEntries } from '../../vite.config';

afterEach(() => {
  document.head.querySelectorAll('script[src*="/station-v2/"], link[data-lazy]').forEach((n) => n.remove());
  delete window.__fkLazy;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('lazy', () => {
  it('app.js shares its own React with the lazy bundles', () => {
    expect(window.__fkShared?.React).toBe(React);
    expect(typeof window.__fkShared?.jsx.jsx).toBe('function');
    expect(typeof window.__fkShared?.ReactDOM.createPortal).toBe('function');
  });
  it('with no app.js script to sit beside, the bundles are under /station-v2/', () => {
    expect(BASE).toBe('/station-v2/');
  });
  it('a lazy bundle is one script tag and one stylesheet, and once it hangs its module on window.__fkLazy the promise has it', async () => {
    const p = fromScript('review');
    const s = document.head.querySelector('script[src$="review.js"]') as HTMLScriptElement;
    expect(s.src).toMatch(/\/station-v2\/review\.js$/);
    const l = document.head.querySelector('link[data-lazy="review"]') as HTMLLinkElement;
    expect([l.rel, l.getAttribute('href')]).toEqual(['stylesheet', '/station-v2/review.css']);
    window.__fkLazy = { review: { Review: 1 } };
    s.dispatchEvent(new Event('load'));
    await expect(p).resolves.toEqual({ Review: 1 });
  });
  // The files page asked for /station-v2/editor.css and got a 404 on every open: editor.js has no css.
  it('a stylesheet is asked for only where the shipped bundle has one', () => {
    const dir = path.resolve(__dirname, '..', '..', '..', 'assets', 'station-v2');
    for (const name of LAZY) {
      fromScript(name);
      const asked = document.head.querySelector('link[data-lazy="' + name + '"]')?.getAttribute('href') ?? null;
      expect(asked, name).toBe(fs.existsSync(path.join(dir, name + '.css')) ? '/station-v2/' + name + '.css' : null);
    }
  });
  it('a stylesheet that fails is dropped, and a second load adds no second one', async () => {
    const p = fromScript('review');
    document.head.querySelector('link[data-lazy="review"]')!.dispatchEvent(new Event('error'));
    expect(document.head.querySelector('link[data-lazy="review"]')).toBeNull();
    document.head.querySelector('script[src$="review.js"]')!.dispatchEvent(new Event('load'));
    await expect(p).rejects.toThrow('window.__fkLazy.review');
    fromScript('review');
    fromScript('review');
    expect(document.head.querySelectorAll('link[data-lazy="review"]')).toHaveLength(1);
  });
  it('a script that cannot be fetched says which file', async () => {
    const p = fromScript('review');
    document.head.querySelector('script[src$="review.js"]')!.dispatchEvent(new Event('error'));
    await expect(p).rejects.toThrow('/station-v2/review.js');
  });
});

// editor.tsx 與 review.tsx 都寫好了：沒有入口檔的情形要用一個 src/lazy/ 底下沒有檔案的名字。
const ABSENT = 'absent' as LazyName;

describe('loadLazy, useLazy', () => {
  it('under vitest an entry file that is not written yet rejects, and the next call tries again', async () => {
    const a = loadLazy(ABSENT);
    await expect(a).rejects.toBeInstanceOf(Error);
    const b = loadLazy(ABSENT);
    expect(b).not.toBe(a);
    await expect(b).rejects.toBeInstanceOf(Error);
  });
  it('under vitest a written entry file loads its module, and the next call reuses it', async () => {
    const a = loadLazy('review');
    await expect(a).resolves.toEqual({ Review: expect.any(Function) });
    expect(loadLazy('review')).toBe(a);
  });
  it('useLazy starts empty, then hands back the Error it could not load past', async () => {
    const { result } = renderHook(() => useLazy(ABSENT));
    expect(result.current).toEqual({ mod: null, error: null });
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));
    expect(result.current.mod).toBeNull();
  });
});

// 走 build 的路（<script> 插進來、掛上 window.__fkLazy）；每個測試重新 import，lazy.ts 的快取才是空的。
describe('useLazy over a built bundle', () => {
  async function fresh() {
    vi.stubEnv('MODE', 'production');
    vi.resetModules();
    return import('./lazy');
  }
  function land(name: 'editor' | 'review', mod: Record<string, unknown>) {
    window.__fkLazy = { ...window.__fkLazy, [name]: mod };
    act(() => {
      document.head.querySelector('script[src$="' + name + '.js"]')!.dispatchEvent(new Event('load'));
    });
  }
  it('useLazy hands back the module once its bundle lands', async () => {
    const { useLazy } = await fresh();
    const { result } = renderHook(() => useLazy('editor'));
    land('editor', { FileViewer: 1 });
    await waitFor(() => expect(result.current).toEqual({ mod: { FileViewer: 1 }, error: null }));
  });
  it('useLazy loads the new bundle when its name changes', async () => {
    const { useLazy } = await fresh();
    const { result, rerender } = renderHook(({ name }: { name: 'editor' | 'review' }) => useLazy(name), { initialProps: { name: 'editor' } });
    rerender({ name: 'review' });
    land('review', { Review: 1 });
    await waitFor(() => expect(result.current.mod).toEqual({ Review: 1 }));
  });
  it('a bundle that lands after useLazy moved to another name does not overwrite the new one', async () => {
    const { loadLazy, useLazy } = await fresh();
    const { result, rerender } = renderHook(({ name }: { name: 'editor' | 'review' }) => useLazy(name), { initialProps: { name: 'editor' } });
    rerender({ name: 'review' });
    land('review', { Review: 1 });
    await waitFor(() => expect(result.current.mod).toEqual({ Review: 1 }));
    land('editor', { FileViewer: 1 });
    await act(() => loadLazy('editor'));
    expect(result.current.mod).toEqual({ Review: 1 });
  });
  it('a bundle that fails after useLazy moved to another name does not overwrite the new one with its error', async () => {
    const { loadLazy, useLazy } = await fresh();
    const { result, rerender } = renderHook(({ name }: { name: 'editor' | 'review' }) => useLazy(name), { initialProps: { name: 'editor' } });
    rerender({ name: 'review' });
    land('review', { Review: 1 });
    await waitFor(() => expect(result.current.mod).toEqual({ Review: 1 }));
    const stale = loadLazy('editor');
    act(() => {
      document.head.querySelector('script[src$="editor.js"]')!.dispatchEvent(new Event('error'));
    });
    await act(() => stale.catch(() => {}));
    expect(result.current).toEqual({ mod: { Review: 1 }, error: null });
  });
  it('a rejection that is not an Error still reaches useLazy as an Error', async () => {
    const { useLazy } = await fresh();
    const make = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string, o?: ElementCreationOptions) => {
      if (tag === 'script') throw 'boom';
      return make(tag, o);
    });
    const { result } = renderHook(() => useLazy('review'));
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));
    expect(result.current.error!.message).toBe('boom');
  });
});

describe('lazyConfig', () => {
  it('each lazy bundle is one IIFE named after it with its css beside it, reading React off window.__fkShared', () => {
    expect(LAZY).toEqual(['editor', 'review']);
    const c = lazyConfig('review', '/out');
    const lib = c.build!.lib as { entry: string; formats: string[]; fileName: () => string; cssFileName: string };
    expect(lib.entry.replace(/\\/g, '/')).toMatch(/station-ui\/src\/lazy\/review\.tsx$/);
    expect([lib.formats, lib.fileName(), lib.cssFileName]).toEqual([['iife'], 'review.js', 'review']);
    expect([c.build!.outDir, c.build!.emptyOutDir, c.configFile]).toEqual(['/out', false, false]);
    const ro = c.build!.rollupOptions as { external: string[]; output: { globals: Record<string, string> } };
    expect(ro.external).toEqual(['react', 'react-dom', 'react/jsx-runtime']);
    expect(ro.output.globals).toEqual({ react: '__fkShared.React', 'react-dom': '__fkShared.ReactDOM', 'react/jsx-runtime': '__fkShared.jsx' });
    // @lezer 讀 process.env.LOG：除了 NODE_ENV，process.env 本身也要換掉，延後 bundle 才是不碰 process 的 classic script。
    expect(c.define).toEqual({ 'process.env.NODE_ENV': '"production"', 'process.env': '{}' });
  });
  it('an entry file not written yet is skipped', () => {
    const src = fs.mkdtempSync(path.join(os.tmpdir(), 'fk-lazy-'));
    try {
      expect(lazyEntries(src)).toEqual([]);
      fs.mkdirSync(path.join(src, 'lazy'));
      fs.writeFileSync(path.join(src, 'lazy', 'review.tsx'), '');
      expect(lazyEntries(src)).toEqual(['review']);
    } finally {
      fs.rmSync(src, { recursive: true, force: true });
    }
  });
});

// 真的跑一次 vite build：設定檔複製到 station-ui 底下的暫存資料夾（node_modules 往上一層找得到），
// 放兩層深，lazyConfig 預設的 ../assets/station-v2 也落在暫存資料夾裡。另開 node 跑 CLI，不在 jsdom
// 裡跑 vite；NODE_ENV=production，不然 plugin-react 產出的 react/jsx-dev-runtime 不在 external 裡。
describe('npm run build with a lazy entry', () => {
  const UI = path.resolve(__dirname, '..', '..');
  let tmp = '';
  afterEach(() => {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
    tmp = '';
  });
  it('writes review.js and review.css beside app.js, app.css and index.html, a classic script reading React off __fkShared', () => {
    tmp = fs.mkdtempSync(path.join(UI, '.lazy-build-'));
    const root = path.join(tmp, 'station-ui');
    const out = path.join(tmp, 'out');
    fs.mkdirSync(path.join(root, 'src', 'lazy'), { recursive: true });
    fs.copyFileSync(path.join(UI, 'vite.config.ts'), path.join(root, 'vite.config.ts'));
    fs.writeFileSync(path.join(root, 'src', 'main.tsx'), "import './main.css';\ndocument.title = 'fk-main';\n");
    fs.writeFileSync(path.join(root, 'src', 'main.css'), 'body { margin: 0; }\n');
    fs.writeFileSync(path.join(root, 'src', 'lazy', 'review.css'), '.fk-review { color: red; }\n');
    fs.writeFileSync(
      path.join(root, 'src', 'lazy', 'review.tsx'),
      "import './review.css';\nimport * as React from 'react';\nimport { createPortal } from 'react-dom';\n" +
        'export function Review() { return <div className="fk-review">{React.version}{typeof createPortal}</div>; }\n',
    );
    const vite = path.join(UI, 'node_modules', 'vite', 'bin', 'vite.js');
    execFileSync(process.execPath, [vite, 'build', '--config', path.join(root, 'vite.config.ts'), '--outDir', out, '--logLevel', 'error'], {
      cwd: root,
      env: { ...process.env, NODE_ENV: 'production' },
      stdio: 'pipe',
    });
    expect(fs.readdirSync(out).sort()).toEqual(['app.css', 'app.js', 'index.html', 'review.css', 'review.js']);
    expect(fs.readFileSync(path.join(out, 'app.js'), 'utf8')).toContain('fk-main');
    const js = fs.readFileSync(path.join(out, 'review.js'), 'utf8');
    expect(js).not.toContain('import(');
    expect(js).not.toContain('import.meta');
    for (const g of ['__fkShared.React', '__fkShared.ReactDOM', '__fkShared.jsx']) expect(js).toContain(g);
    expect(fs.readFileSync(path.join(out, 'review.css'), 'utf8')).toContain('.fk-review');
  }, 120_000);
});
