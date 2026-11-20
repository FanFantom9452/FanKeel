---
status: current
task: task-20261119T031644
---

# station 版面重新設計 — D2 延後載入 Implementation Plan

**Goal:** 讓編輯器與回顧各自打成一支用到才載的 classic IIFE（`editor.js`、`review.js`，有 CSS 時另出 `editor.css`、`review.css`），並給頁元件一個 `loadLazy`／`useLazy` 去載它們。
**Architecture:** `src/lib/lazy.ts` 一載入就把 app.js 的 React、ReactDOM、jsx-runtime 掛到 `window.__fkShared`，並宣告 `window.__fkLazy`、`window.__fkShared` 的全域型別；`loadLazy(name)` 在 app.js 旁插 `<link>` 與 `<script>`，script 載完讀 `window.__fkLazy[name]`，vitest 下直接 import 入口檔。`vite.config.ts` 加 `lazyBundles()` 外掛：主 bundle 寫完後，對每個存在的 `src/lazy/<name>.tsx` 用 `lazyConfig(name)` 再打一次 IIFE，`react`、`react-dom`、`react/jsx-runtime` 對到 `__fkShared`。入口檔還不在（G、H 未落地）時什麼都不多打，已 commit 的 `assets/station-v2/` 到 L 之前仍是舊的三個檔。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（strict）、Vite 8.3.8（`build.lib` + `formats: ['iife']`）、`@vitejs/plugin-react`、Vitest 5.1.0 + jsdom 31、@testing-library/react。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

## Global Constraints

- 只動本組 owns 的三個檔：`station-ui/src/lib/lazy.ts`（新檔）、`station-ui/src/lib/lazy.test.ts`（新檔）、`station-ui/vite.config.ts`。`station-ui/src/App.tsx`、`main.tsx` 不動——第一個 import `lazy.ts` 的是 D 組的 `App.tsx`（`ReviewPage` 用 `useLazy`），所以本組落地時 app.js 還不含 `__fkShared`，這是預期的。
- `tests/station-v2-bundle.test.js` 屬 L 組，本組不改；`assets/station-v2/` 屬 L 組，本組不重建、不 commit。驗證 build 一律 `--outDir F:/ymlab/fankeel/.fankeel/build/task-20261119T031644/scratch/d2-bundle`。
- 不加套件：`station-ui/package.json` 屬 G 組，devDependencies 全是釘死版本。
- app.js 與每支延後 bundle 都是 classic script：不含 `import.meta`、`import(`、`process.env`（`station-ui/src/App.test.tsx:409-411`、`tests/station-v2-bundle.test.js:48-54`）；`station-ui/src/main.tsx:2` 寫明不用 `import()`。`lazy.ts` 裡 vitest 專用的 `import()` 必須在 build 時被 `import.meta.env.MODE` 常數折疊拿掉。
- 現有 `vite.config.ts` 的主 bundle 設定（`indexHtml()`、`define` 只在 build 時、`emptyOutDir: true`、`test:` 區塊 `environment: 'jsdom'`、`setupFiles: ['./src/vitest-setup.ts']`、`include: ['src/**/*.test.{ts,tsx}']`）原樣保留；延後 bundle 一律 `emptyOutDir: false`，不然會清掉剛寫好的 app.js。
- 延後 bundle 的 CSS 只能是純 CSS（不走 Tailwind 外掛；utility class 由 app.css 的 Tailwind 掃 `src/**` 產生）；`Spend.css` 只從 `src/lazy/review.tsx` 被 import，所以它落在 `review.css`。
- 文字繁體中文；檔頭兩三行說明這檔做什麼（照 `vite.config.ts:2-4` 的寫法）。
- 測試指令：`cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/lazy.test.ts`；型別 `cd F:/ymlab/fankeel/station-ui && npx tsc --noEmit`。實作者只跑自己的測試檔。

## Risks

- vitest 下 `import(/* @vite-ignore */ '../lazy/' + name + '.tsx')` 的相對路徑要以 `lazy.ts` 為基準解析——Task 1，`loadLazy('editor')` 在入口檔不在時應 reject 一個說找不到檔的錯；若錯誤訊息裡的路徑不是 `src/lazy/editor.tsx`，改成 `new URL('../lazy/' + name + '.tsx', import.meta.url).href`。
- `document.currentScript` 只在 classic script 同步執行時有值；`lazy.ts` 的頂層在 app.js 執行當下跑，所以拿得到 app.js 的位址——Task 1，vitest 下是 null，`BASE` 退回 `/station-v2/`，測試照這個斷言。
- 在 jsdom 環境的測試裡 import `vite.config.ts`（它 import `vite`、`@tailwindcss/vite`）——Task 2，先只寫 `import { LAZY } from '../../vite.config'` 跑一次；vitest 啟動時已在 node 載過同一個檔，正常應能載入。
- Vite 8 以 rolldown 打包，`build.rollupOptions` 是相容別名——Task 2，scratch build 後若主 bundle 有 deprecation 警告但產物正確就照用；若 `external`／`globals` 沒生效（延後 bundle 內含 `__CLIENT_INTERNALS_DO_NOT_USE`），改名 `rolldownOptions`。
- 延後 bundle 自帶一份它 import 的 `@/lib/*` 副本，模組層狀態（例如 GateDrawer 的扣住清單）不與 app.js 共用——Task 2，在 `vite.config.ts` 檔頭寫明「入口只吃 props」。

## Task 1: `loadLazy`、`useLazy` 與 `window.__fkShared`

延後 bundle 的載入端（index `## 共用介面` 的 `loadLazy`、`useLazy` 兩列）。

**Files:**
- Modify: `station-ui/src/lib/lazy.ts` — 新檔：`LazyName`、`LazyModule`、全域 `window.__fkShared`／`window.__fkLazy` 型別、`BASE`、`fromScript`、`loadLazy`、`useLazy`
- Read: `station-ui/src/vitest-setup.ts` — 每個測試後 `cleanup()`
- Test: `station-ui/src/lib/lazy.test.ts`

**Interfaces:**
- Consumes: none
- Produces: `type LazyName = 'editor' | 'review'`；`type LazyModule = Record<string, unknown>`；`type FkShared = { React: typeof React; ReactDOM: typeof ReactDOM; jsx: typeof jsx }`；全域 `Window.__fkShared?: FkShared`、`Window.__fkLazy?: Partial<Record<LazyName, LazyModule>>`；`BASE: string`；`fromScript(name: LazyName): Promise<LazyModule>`；`loadLazy(name: LazyName): Promise<LazyModule>`；`useLazy(name: LazyName): { mod: LazyModule | null; error: Error | null }`

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test.

In `station-ui/src/lib/lazy.test.ts`, write the new file:

```ts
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
```

2. Run it and watch it fail.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/lazy.test.ts
```

失敗在 `station-ui/src/lib/lazy.ts` 還不存在。

3. Write the implementation.

In `station-ui/src/lib/lazy.ts`, write the new file:

```ts
// station-ui/src/lib/lazy.ts — 延後載入的 bundle（2026-11-19 spec §8）：editor.js（CodeMirror，G 的 src/lazy/editor.tsx）與 review.js（回顧，H 的 src/lazy/review.tsx）各是一支 classic IIFE，用到才插 <script>；有 CSS 的另有 <name>.css，一併插 <link>。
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

// 沒有 CSS 的 bundle 沒有 <name>.css：讀不到就把那個 <link> 拿掉，不留一個壞的參照。
function addCss(name: LazyName): void {
  if (document.head.querySelector('link[data-lazy="' + name + '"]')) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = BASE + name + '.css';
  l.dataset.lazy = name;
  l.onerror = () => l.remove();
  document.head.appendChild(l);
}

export function fromScript(name: LazyName): Promise<LazyModule> {
  addCss(name);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = BASE + name + '.js';
    s.onload = () => {
      const m = window.__fkLazy?.[name];
      if (m) resolve(m);
      else reject(new Error(name + '.js 載完了，但沒有掛上 window.__fkLazy.' + name));
    };
    s.onerror = () => reject(new Error('讀不到 ' + BASE + name + '.js'));
    document.head.appendChild(s);
  });
}

export function loadLazy(name: LazyName): Promise<LazyModule> {
  let p = cache.get(name);
  if (!p) {
    const path = '../lazy/' + name + '.tsx';
    p = import.meta.env.MODE === 'test' ? (import(/* @vite-ignore */ path) as Promise<LazyModule>) : fromScript(name);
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
```

4. Run it and watch it pass, then the types.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/lazy.test.ts
cd F:/ymlab/fankeel/station-ui && npx tsc --noEmit
```

`tsc` 不得有落在 `src/lib/lazy.ts`、`src/lib/lazy.test.ts` 的報錯。

5. Commit: `git add station-ui/src/lib/lazy.ts station-ui/src/lib/lazy.test.ts`，訊息 `feat(station-ui): loadLazy and useLazy for the lazy bundles, React shared on window.__fkShared`。

## Task 2: `editor.js`、`review.js` 兩支 IIFE 的 build

延後 bundle 的打包端（index `## 共用介面` 的「延後載入的 bundle」與 `station-ui/vite.config.ts` 兩列）。

**Files:**
- Modify: `station-ui/vite.config.ts` — 檔頭、`LAZY`、`SHARED`、`lazyEntries()`、`lazyConfig()`、`lazyBundles()` 外掛，主 bundle 的 plugins 加 `lazyBundles()`
- Read: `station-ui/src/lib/lazy.ts` — Task 1 掛的 `window.__fkShared` 欄位名（`React`、`ReactDOM`、`jsx`）
- Test: `station-ui/src/lib/lazy.test.ts`

**Interfaces:**
- Consumes: `window.__fkShared: { React, ReactDOM, jsx }`（Task 1）
- Produces: `LAZY: readonly ['editor', 'review']`；`lazyEntries(src?: string): string[]`（`src/lazy/<name>.tsx` 存在的那幾個名字）；`lazyConfig(name: string, outDir?: string): InlineConfig`；`npm run build` 在入口檔存在時於輸出資料夾多寫 `<name>.js`，入口有 import CSS 時再多 `<name>.css`

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test.

In `station-ui/src/lib/lazy.test.ts`, add to the imports at the top:

```ts
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LAZY, lazyConfig, lazyEntries } from '../../vite.config';
```

In `station-ui/src/lib/lazy.test.ts`, append at the end of the file:

```ts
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
```

2. Run it and watch it fail.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/lazy.test.ts
```

失敗在 `vite.config` 沒有匯出 `LAZY`、`lazyConfig`、`lazyEntries`。

3. Write the implementation.

In `station-ui/vite.config.ts`, replace lines 1-12 (head, imports, `ROOT`, `OUT`) with:

```ts
/// <reference types="vitest/config" />
// station-ui/vite.config.ts — station v2 打成 classic script（design §2）：build.lib + formats ['iife'] 寫 app.js、app.css，index.html 由 indexHtml() 寫，都進 ../assets/station-v2/，commit 進 repo。
// 延後載入的 editor.js、review.js（2026-11-19 spec §8）由 lazyBundles() 在主 bundle 寫完後各自再打一次 IIFE，入口檔 src/lazy/<name>.tsx 不在就跳過；入口 import 的 CSS 寫成 <name>.css（src/lib/lazy.ts 一併插 <link>）。
// 它們不帶 React：react、react-dom、react/jsx-runtime 對到 app.js 掛的 window.__fkShared（src/lib/lazy.ts）。
// 延後 bundle 自帶一份它 import 的 @/lib/* 副本，模組層狀態不與 app.js 共用——入口只吃 props。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, defineConfig, type InlineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(ROOT, '..', 'assets', 'station-v2');
const SRC = path.resolve(ROOT, 'src');

export const LAZY = ['editor', 'review'] as const;
const SHARED: Record<string, string> = { react: '__fkShared.React', 'react-dom': '__fkShared.ReactDOM', 'react/jsx-runtime': '__fkShared.jsx' };

// 入口檔已寫好的那幾個延後 bundle；G、H 還沒落地時是空的，build 只出主 bundle 的三個檔。
export function lazyEntries(src = SRC): string[] {
  return LAZY.filter((name) => fs.existsSync(path.join(src, 'lazy', name + '.tsx')));
}

export function lazyConfig(name: string, outDir = OUT): InlineConfig {
  return {
    configFile: false,
    logLevel: 'warn',
    plugins: [react()],
    resolve: { alias: { '@': SRC } },
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    publicDir: false,
    build: {
      outDir,
      // 不清：主 bundle 剛寫好的 app.js、app.css、index.html 在同一個資料夾。
      emptyOutDir: false,
      sourcemap: false,
      lib: { entry: path.join(SRC, 'lazy', name + '.tsx'), name: 'StationV2_' + name, formats: ['iife'], fileName: () => name + '.js', cssFileName: name },
      rollupOptions: { external: Object.keys(SHARED), output: { globals: SHARED } },
    },
  };
}

function lazyBundles(): Plugin {
  let outDir = OUT;
  return {
    name: 'station-v2-lazy',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    async closeBundle() {
      for (const name of lazyEntries()) await build(lazyConfig(name, outDir));
    },
  };
}
```

In `station-ui/vite.config.ts`, in `defineConfig` (old line 43), the plugin list adds `lazyBundles()`:

```ts
  plugins: [react(), tailwindcss(), indexHtml(), lazyBundles()],
```

4. Run it and watch it pass, then check the build without touching `assets/station-v2/`.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/lazy.test.ts
cd F:/ymlab/fankeel/station-ui && npx vite build --outDir F:/ymlab/fankeel/.fankeel/build/task-20261119T031644/scratch/d2-bundle
ls F:/ymlab/fankeel/.fankeel/build/task-20261119T031644/scratch/d2-bundle
cd F:/ymlab/fankeel/station-ui && npx tsc --noEmit
cd F:/ymlab/fankeel && git status --short assets/station-v2
```

`ls` 只見 `app.css app.js index.html`（`src/lazy/` 還沒有入口檔，`lazyBundles()` 什麼都不打）；`tsc` 不得有落在 `vite.config.ts`、`src/lib/lazy*.ts` 的報錯；最後一行不印任何東西（已 commit 的 bundle 沒被動到）。

5. Commit: `git add station-ui/vite.config.ts station-ui/src/lib/lazy.test.ts`，訊息 `feat(station-ui): editor.js and review.js build as lazy IIFE bundles once their entry exists`。

## Coverage

| promise | task |
|---|---|
| 不加 Electron；CodeMirror 6 與回顧圖表各自動態 import，只在用到的分頁載入。 | Task 1（`loadLazy`／`useLazy`、`window.__fkShared`、CSS `<link>`）、Task 2（`editor.js`／`review.js` 兩支 IIFE 的 build）；入口檔由 G、H 交，回顧外殼由 D 交，重建 bundle 由 L 交 |
