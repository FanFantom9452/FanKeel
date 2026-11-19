import * as React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BASE, fromScript, loadLazy, useLazy } from './lazy';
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
    const p = fromScript('editor');
    const s = document.head.querySelector('script[src$="editor.js"]') as HTMLScriptElement;
    expect(s.src).toMatch(/\/station-v2\/editor\.js$/);
    const l = document.head.querySelector('link[data-lazy="editor"]') as HTMLLinkElement;
    expect([l.rel, l.getAttribute('href')]).toEqual(['stylesheet', '/station-v2/editor.css']);
    window.__fkLazy = { editor: { FileViewer: 1 } };
    s.dispatchEvent(new Event('load'));
    await expect(p).resolves.toEqual({ FileViewer: 1 });
  });
  it('a bundle with no css of its own drops the stylesheet that failed, and a second load adds no second one', async () => {
    const p = fromScript('review');
    const l = document.head.querySelector('link[data-lazy="review"]')!;
    l.dispatchEvent(new Event('error'));
    expect(document.head.querySelector('link[data-lazy="review"]')).toBeNull();
    fromScript('editor');
    fromScript('editor');
    expect(document.head.querySelectorAll('link[data-lazy="editor"]')).toHaveLength(1);
    document.head.querySelector('script[src$="review.js"]')!.dispatchEvent(new Event('load'));
    await expect(p).rejects.toThrow('window.__fkLazy.review');
  });
  it('a script that cannot be fetched says which file', async () => {
    const p = fromScript('review');
    document.head.querySelector('script[src$="review.js"]')!.dispatchEvent(new Event('error'));
    await expect(p).rejects.toThrow('/station-v2/review.js');
  });
});

describe('loadLazy, useLazy', () => {
  it('under vitest an entry file that is not written yet rejects, and the next call tries again', async () => {
    const a = loadLazy('editor');
    await expect(a).rejects.toBeInstanceOf(Error);
    expect(loadLazy('editor')).not.toBe(a);
  });
  it('useLazy starts empty, then hands back the Error it could not load past', async () => {
    const { result } = renderHook(() => useLazy('review'));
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
    expect(c.define).toEqual({ 'process.env.NODE_ENV': '"production"' });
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
