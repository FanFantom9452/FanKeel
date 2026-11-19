import * as React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BASE, fromScript, loadLazy, useLazy } from './lazy';

afterEach(() => {
  document.head.querySelectorAll('script[src*="/station-v2/"], link[data-lazy]').forEach((n) => n.remove());
  delete window.__fkLazy;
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
