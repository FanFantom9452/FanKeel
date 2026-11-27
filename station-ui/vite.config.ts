/// <reference types="vitest/config" />
// station-ui/vite.config.ts — station v2 打成 classic script（design §2）：build.lib + formats ['iife'] 寫 app.js、app.css，index.html 由 indexHtml() 寫，都進 ../assets/station-v2/，commit 進 repo。
// station v3（2026-11-27 spec §3）是第二個 IIFE：主 bundle 寫完後由 v3Bundle() 再打一次，入口 src/v3/main.tsx 不在就跳過，寫進 v2 outDir 旁邊的 station-v3/（自己的 emptyOutDir，v2 的清不到它）。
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

// 只收入口檔真的存在的延後 bundle；今天是 editor、review 兩個，入口檔還沒寫的名字不進清單，build 也不出它的檔。
export function lazyEntries(src = SRC): string[] {
  return LAZY.filter((name) => fs.existsSync(path.join(src, 'lazy', name + '.tsx')));
}

export function lazyConfig(name: string, outDir = OUT): InlineConfig {
  return {
    configFile: false,
    logLevel: 'warn',
    plugins: [react()],
    resolve: { alias: { '@': SRC } },
    // @lezer（editor.js）讀 `typeof process<'u'&&process.env&&…process.env.LOG`：只換 NODE_ENV 會留下 process.env。
    define: { 'process.env.NODE_ENV': JSON.stringify('production'), 'process.env': '{}' },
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

// v3 的頁 serve 在 /v3（scripts/station.js），所以參照寫絕對的 /station-v3/；fk-nonce 的 content 由 serve 填，src/v3/api.ts 的 postForm 要它。
export const V3_INDEX = `<!doctype html>
<html lang="zh-Hant" class="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="fk-nonce" content="">
<title>fankeel station v3</title>
<link rel="stylesheet" href="/station-v3/app.css">
</head>
<body>
<div id="root"></div>
<script src="/station-v3/app.js"></script>
</body>
</html>
`;

export function v3Entry(src = SRC): string | null {
  const f = path.join(src, 'v3', 'main.tsx');
  return fs.existsSync(f) ? f : null;
}

// v2 的 outDir 旁邊：assets/station-v2 → assets/station-v3；測試用 --outDir 指到暫存資料夾時跟著過去。
export const v3Out = (v2Out: string): string => path.join(path.dirname(v2Out), 'station-v3');

function v3IndexHtml(): Plugin {
  return {
    name: 'station-v3-index',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'index.html', source: V3_INDEX });
    },
  };
}

export function v3Config(entry: string, outDir: string): InlineConfig {
  return {
    configFile: false,
    logLevel: 'warn',
    plugins: [react(), tailwindcss(), v3IndexHtml()],
    resolve: { alias: { '@': SRC } },
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    publicDir: false,
    build: {
      outDir,
      // 自己的資料夾：清掉上一次的 v3 檔。v2 的 emptyOutDir 只清 station-v2，碰不到這裡。
      emptyOutDir: true,
      sourcemap: false,
      lib: { entry, name: 'StationV3', formats: ['iife'], fileName: () => 'app.js', cssFileName: 'app' },
    },
  };
}

function v3Bundle(): Plugin {
  let outDir = OUT;
  return {
    name: 'station-v3',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    async closeBundle() {
      const entry = v3Entry();
      if (entry) await build(v3Config(entry, v3Out(outDir)));
    },
  };
}

// 相對路徑，所以 file:// 直接開這個檔也找得到 app.js；serve 在 /v2 回這頁時把兩個參照改指
// /station-v2/（scripts/station.js）。classic script 放在 body 最後：file:// 下 origin 是 null，
// type="module" 會被 CORS 擋。
const INDEX = `<!doctype html>
<html lang="zh-Hant" class="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>fankeel station</title>
<link rel="stylesheet" href="app.css">
</head>
<body>
<div id="root"></div>
<script src="app.js"></script>
</body>
</html>
`;

function indexHtml(): Plugin {
  return {
    name: 'station-v2-index',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'index.html', source: INDEX });
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss(), indexHtml(), lazyBundles(), v3Bundle()],
  resolve: { alias: { '@': SRC } },
  // lib 模式不替換 process.env.*；React 會在瀏覽器裡讀到未定義的 process。只在 build 時定義：
  // vitest 要 React 的 development 版本，production 版不支援 act()。
  define: command === 'build' ? { 'process.env.NODE_ENV': JSON.stringify('production') } : {},
  publicDir: false,
  build: {
    outDir: OUT,
    emptyOutDir: true,
    sourcemap: false,
    lib: {
      entry: path.resolve(ROOT, 'src', 'main.tsx'),
      name: 'StationV2',
      formats: ['iife'],
      fileName: () => 'app.js',
      cssFileName: 'app',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/vitest-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
}));
