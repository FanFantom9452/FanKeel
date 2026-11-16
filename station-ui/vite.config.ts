/// <reference types="vitest/config" />
// station-ui/vite.config.ts — station v2 打成一支 classic script（design §2）。
// build.lib + formats ['iife']：一個 app.js、一個 app.css（lib 模式 cssCodeSplit 預設關）；
// index.html 由 indexHtml() 寫。三個檔都進 ../assets/station-v2/，commit 進 repo。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(ROOT, '..', 'assets', 'station-v2');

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
  plugins: [react(), tailwindcss(), indexHtml()],
  resolve: { alias: { '@': path.resolve(ROOT, 'src') } },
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
