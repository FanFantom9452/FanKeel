// station-ui/src/lib/lazy.ts — 延後載入的 bundle（2026-11-19 spec §8）：editor.js（CodeMirror，G 的 src/lazy/editor.tsx）與 review.js（回顧，H 的 src/lazy/review.tsx）各是一支 classic IIFE，用到才插 <script>；有 CSS 的（HAS_CSS）另有 <name>.css，一併插 <link>。
// 它們不自帶 React：這個模組一載入就把 app.js 的 React、ReactDOM、jsx-runtime 掛到 window.__fkShared（vite.config.ts 的 SHARED 對到這裡）。入口檔最後一行 (window.__fkLazy ??= {})[name] = {...}。
// vitest 下沒有建好的 bundle，直接 import 入口檔；那個分支在 build 時 MODE 是 production 被拿掉，app.js 不含 import(。
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as jsx from 'react/jsx-runtime';
import { useEffect, useState } from 'react';

export type LazyName = 'editor' | 'review';
export type LazyModule = Record<string, unknown>;
export type FkShared = { React: typeof React; ReactDOM: typeof ReactDOM; jsx: typeof jsx };

declare global {
  interface Window {
    __fkShared?: FkShared;
    __fkLazy?: Partial<Record<LazyName, LazyModule>>;
  }
}

window.__fkShared = { React, ReactDOM, jsx };

// app.js 所在的資料夾：file:// 下是 index.html 旁邊，serve 下是 /station-v2/（scripts/station.js 改寫參照）；拿不到 currentScript 時（vitest）就是 /station-v2/。
const SRC = (document.currentScript as HTMLScriptElement | null)?.src ?? '';
export const BASE = SRC ? SRC.slice(0, SRC.lastIndexOf('/') + 1) : '/station-v2/';
const cache = new Map<LazyName, Promise<LazyModule>>();

// 只有入口 import 了 CSS 的 bundle 才出 <name>.css：editor.js 的樣式由 CodeMirror 在執行時插，沒有 editor.css，
// 問了就是每次開檔一個 404。lazy.test.ts 對著 assets/station-v2/ 守這張表。
const HAS_CSS: Record<LazyName, boolean> = { editor: false, review: true };

// 讀不到就把那個 <link> 拿掉，不留一個壞的參照。
function addCss(name: LazyName): void {
  if (!HAS_CSS[name] || document.head.querySelector('link[data-lazy="' + name + '"]')) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = BASE + name + '.css';
  l.dataset.lazy = name;
  l.onerror = () => l.remove();
  document.head.appendChild(l);
}

// 入口檔不 export，模組掛在 window.__fkLazy 上：build 的 <script> 與 vitest 的 import 都從這裡拿。
function hung(name: LazyName): Promise<LazyModule> {
  const m = window.__fkLazy?.[name];
  return m ? Promise.resolve(m) : Promise.reject(new Error(name + '.js 載完了，但沒有掛上 window.__fkLazy.' + name));
}

export function fromScript(name: LazyName): Promise<LazyModule> {
  addCss(name);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = BASE + name + '.js';
    s.onload = () => resolve(hung(name));
    s.onerror = () => reject(new Error('讀不到 ' + BASE + name + '.js'));
    document.head.appendChild(s);
  });
}

export function loadLazy(name: LazyName): Promise<LazyModule> {
  let p = cache.get(name);
  if (!p) {
    const path = '../lazy/' + name + '.tsx';
    p = import.meta.env.MODE === 'test' ? import(/* @vite-ignore */ path).then(() => hung(name)) : fromScript(name);
    // 載不到就忘掉，下次進這頁再試一次。
    p.catch(() => cache.delete(name));
    cache.set(name, p);
  }
  return p;
}

export function useLazy(name: LazyName): { mod: LazyModule | null; error: Error | null } {
  const [state, setState] = useState<{ mod: LazyModule | null; error: Error | null }>({ mod: null, error: null });
  useEffect(() => {
    let alive = true;
    loadLazy(name).then(
      (mod) => alive && setState({ mod, error: null }),
      (e: unknown) => alive && setState({ mod: null, error: e instanceof Error ? e : new Error(String(e)) }),
    );
    return () => {
      alive = false;
    };
  }, [name]);
  return state;
}
