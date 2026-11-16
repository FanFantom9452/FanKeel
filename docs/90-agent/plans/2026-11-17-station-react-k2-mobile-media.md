---
status: design-intent
last_verified: 2026-11-17
---

# K2 mobile-media：/m 的輸入框（上傳、附檔、語音）與掃 QR Implementation Plan

**Goal:** 把舊 /m（`assets/station/mobile.js`）的照片上傳、附檔、語音輸入與掃 QR 照舊版行為搬成 React 的 `Composer` 與 `ScanQr`，給 K1 的 `Mobile` 用。
**Architecture:** 純函式（縮圖、上傳網址、上傳、訊息本文、`[圖片]` 行、配對碼、QR 讀取、對焦）放 `station-ui/src/lib/scan.ts`，各自測；`station-ui/src/components/MobileMedia.tsx` 只有兩個元件，持有畫面狀態並呼叫 `scan.ts`。`Composer` 不自己送 `/phone/say`：它把文字加 `[圖片] <路徑>` 行組成一段交給 `onSend`，送與被拒由 K1 處理。`ScanQr` 先用瀏覽器的 `BarcodeDetector`，沒有時（iOS Safari）在執行時以 `<script src="/station/vendor/jsqr.js">` 載入解碼器、用它掛的全域 `jsQR`，與舊版相同；X 保留這個檔照舊服務（索引 `## 共用介面`）。不加任何 npm 相依。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（strict）、vitest 5.1.0 + jsdom 31.0.0、@testing-library/react 16.3.3、lucide-react 1.72.0、Tailwind 4.3.5；不加新相依（QR 解碼器是既有的 `assets/station/vendor/jsqr.js`）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- station-ui 的指令（`station-ui/package.json:6-10`）：`npm run check` 是 `tsc --noEmit`，`npm test` 是 `vitest run`。本組每個 task 結束時兩者在 `station-ui/` 下都要綠；單檔測試用 `cd station-ui && npx vitest run <file>`。
- vitest 收 `src/**/*.test.{ts,tsx}`（A 組把 `station-ui/vite.config.ts` 的 `include` 放寬，本組依賴 A），環境 `jsdom`，setup 是 `./src/vitest-setup.ts`（每個測試後 `cleanup()`）。`@` 指 `station-ui/src`（`vite.config.ts:44`、`tsconfig.json:16`）。
- tsconfig：`strict: true`、`isolatedModules: true`、`moduleResolution: "bundler"`、`jsx: "react-jsx"`、`types: ["vite/client", "node"]`（`station-ui/tsconfig.json`）。不用 `any`；瀏覽器沒有型別的 API（`SpeechRecognition`、`BarcodeDetector`）用本檔自己的最小型別加 `as unknown as`。
- 不加任何 npm 相依（CONTRIBUTING.md：no new dependency）：本組不改 `station-ui/package.json`、`station-ui/package-lock.json`、`NOTICE.md`，也不從 npm 取 jsQR。QR 解碼器照舊版在執行時載 `/station/vendor/jsqr.js`（`assets/station/mobile.js:1851-1877`），用全域 `jsQR`；它的型別在 `scan.ts` 裡以 `declare global { interface Window { jsQR?: JsQr } }` 自己宣告；測試用 `vi.stubGlobal('jsQR', …)` 換掉它。
- 不重建 `assets/station-v2/`：那是 W 組的事（索引的規則）。本組不跑 `npm run build`。
- 畫面文字一律繁體中文；字串照舊 /m 的 zh 字串（`assets/station/mobile.js:28-73`）逐字搬，不翻新。
- station-ui 檔案用 2 格縮排、單引號、分號；檔頭第一行是 `// <path> — <中文一句>`（見 `station-ui/vite.config.ts:2`、`vitest-setup.ts:1`）。
- 伺服端形狀不改（索引「舊頁原始碼」列：`scripts/station.js` 只 Read）：
  - `POST /phone/upload?root=<root>&id=<id>&ext=<ext>`（`scripts/station.js:1167-1201`）：body 是原始位元組，`Content-Type` 必須 `image/*`，否則 415 `an image only`；沒有配對裝置 cookie 時要 `nonce=<nonce>`，否則 403；`ext` 是 `png|jpeg|gif|webp`（`jpg` 當 `jpeg`），位元組開頭要對得上，否則 415；超過 10 MB 回 413 `image over 10 MB`；成功 `201 text/plain`，本文是存檔的完整路徑加換行。
  - `GET /phone/img?root=<root>&id=<id>&name=<name>`（`scripts/station.js:1149-1163`）：`name` 必須符合 `/^\d+-[0-9a-f]{6}\.(png|jpeg|gif|webp)$/`，否則 404。
- 舊版的數字照搬：一則最多 4 張（`PH_MAX`）、長邊縮到 1568px（`PH_EDGE`）、JPEG 品質 0.85（`PH_Q`）（`assets/station/mobile.js:205-207`）；語音 `lang = 'zh-TW'`、`interimResults`、`continuous`，只填字、永不自動送（`mobile.js:1638-1677`）；掃 QR 每 300ms 讀一次、jsQR 路徑把畫面縮到寬 480 再解（`mobile.js:1851-1906`）。
- 共用介面（索引 `## 共用介面`）：`Composer`、`ScanQr` 的 props 一字不改；`Got<T>` 從 A 的 `@/lib/fetch` 取型別；`/station/vendor/jsqr.js` 由 X 保留服務（`GET` 回 200）。`scan.ts` 的其他匯出是 K2 內部，K1 只用 `Composer` 與 `ScanQr`。
- 每個 task 的 Dispatch 底線：`implementer, opus, high`（architectural，`dispatchFor`，`lib/profile.js:498`）。

## Risks

- `/station/vendor/jsqr.js` 在執行時才載，`npm run check` 與 vitest 都看不出它有沒有被服務；X 若把 `vendor/jsqr.js` 從 `SERVED` 拿掉，iOS Safari（沒有 `BarcodeDetector`）的掃描會直接走 `onCancel()` — Task 3 — 照索引 `## 共用介面` 的 X 列（保留、回 200）；本組只測載入的行為（`<script>` 的 `src`、`load`、`error`），不測伺服端。
- A 的 `station-ui/src/lib/fetch.ts` 還沒寫時 `import type { Got } from '@/lib/fetch'` 會讓 `tsc` 失敗 — Task 1 — 先確認檔案存在且匯出 `Got`（索引：K2 依賴 A）。
- 舊 /m 的 composer 會讀 session 的 `waiting` 與 `state` 決定停用與提示（`mobile.js:1209-1215`），也會在跨機時給網址加 `/station/peer/<machine>` 前綴（`mobile.js:1761`）；`Composer` 的 props 沒有這些，所以本組只畫「這回合跑完就送進去」那一句，送出被拒時把文字放回框裡也做不到（`onSend` 回 `void`）— Task 2 — 照介面做，不加 props；在 return 裡告訴 K1 這三件要它包在外面。
- 舊版在 gate 卡的「自己寫」框也能附一張圖（`mobile.js:2391-2399`），那是 K1 的 gate 卡；`scan.ts` 的 `shrink`、`upload`、`shotsOf`、`imgUrl` 等匯出是 K2 內部，不在 `## 共用介面`，K1 只用 `Composer` 與 `ScanQr`，所以 F10 的 gate 卡不附圖 — Task 1 — 照樣匯出給本組的元件與測試用，return 裡說明這一項沒搬。
- `ScanQr` 只有 `onCancel`，舊版的「取消」與「輸入配對碼」兩顆鈕、以及相機被拒時自動改成輸入碼，三種結果都只能回 `onCancel` — Task 3 — 只畫「取消」，相機拿不到或解碼器載不到時呼叫 `onCancel()`，由 K1 決定接著畫輸入碼頁。

## Task 1: scan.ts 的照片與上傳

**Files:**
- Modify: `station-ui/src/lib/scan.ts` — 新檔：`PH_MAX`、`PH_EDGE`、`PH_Q`、`fitEdge`、`shrink`、`uploadUrl`、`upload`、`refusalOf`、`bodyOf`、`shotsOf`、`imgUrl`
- Read: `station-ui/src/lib/fetch.ts` — A 的 `Got<T>` 型別
- Read: `assets/station/mobile.js` — 舊版 `fitEdge`、`shrink`（`:1181-1202`）、`upUrl`、`upload`、`push`（`:1766-1795`）、`say` 的本文（`:2196-2215`）、`shotsOf`（`:1030-1051`）
- Read: `scripts/station.js` — `/phone/upload` 與 `/phone/img` 的規則（`:1149-1201`）
- Test: `station-ui/src/lib/scan.test.ts`

**Interfaces:**
- Consumes: `Got<T>` from `@/lib/fetch`（A）：`{ ok: true; data: T } | { ok: false; status: number; why: string }`
- Produces: `PH_MAX = 4`、`PH_EDGE = 1568`、`PH_Q = 0.85`；`fitEdge(w: number, h: number, edge?: number): { w: number; h: number }`；`shrink(file: Blob, win?: Window): Promise<Blob>`；`type Target = { root: string; id: string; nonce?: string }`；`uploadUrl(to: Target, type: string): string`；`type XhrCtor`；`upload(blob: Blob, to: Target, onProgress?: (f: number) => void, XHR?: XhrCtor, fetchImpl?: typeof fetch): Promise<Got<string>>`；`refusalOf(status: number, why: string): string`；`bodyOf(text: string, paths: string[]): string`；`shotsOf(text: string): { text: string; names: string[] }`；`imgUrl(root: string, id: string, name: string): string`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

In `station-ui/src/lib/scan.test.ts`, write:

```ts
// station-ui/src/lib/scan.test.ts — scan.ts 的縮圖、上傳、本文與配對碼（照舊 /m）。
import { describe, expect, it, vi } from 'vitest';
import { PH_EDGE, bodyOf, fitEdge, imgUrl, refusalOf, shotsOf, upload, uploadUrl, type XhrCtor } from './scan';

class FakeXhr {
  static all: FakeXhr[] = [];
  url = ''; headers: Record<string, string> = {}; body: unknown = null; status = 0; responseText = '';
  upload: { onprogress: ((e: { lengthComputable: boolean; loaded: number; total: number }) => void) | null } = { onprogress: null };
  onload: (() => void) | null = null; onerror: (() => void) | null = null;
  open(_m: string, url: string) { this.url = url; }
  setRequestHeader(k: string, v: string) { this.headers[k] = v; }
  send(b: unknown) { this.body = b; FakeXhr.all.push(this); }
  reply(status: number, text: string) { this.status = status; this.responseText = text; this.onload?.(); }
}
const XHR = FakeXhr as unknown as XhrCtor;
const TO = { root: 'F:\\ws', id: 's1' };

describe('fitEdge', () => {
  it('shrinks the long edge to PH_EDGE and never grows a small photo', () => {
    expect(fitEdge(4000, 3000)).toEqual({ w: PH_EDGE, h: 1176 });
    expect(fitEdge(800, 600)).toEqual({ w: 800, h: 600 });
  });
});

describe('uploadUrl', () => {
  it('names root, id and the type\'s extension, and the nonce only when there is one', () => {
    expect(uploadUrl(TO, 'image/jpeg')).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=jpeg');
    expect(uploadUrl({ ...TO, nonce: 'n0' }, 'image/png')).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=png&nonce=n0');
    expect(uploadUrl(TO, '')).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=png');
  });
});

describe('upload', () => {
  it('posts the raw blob with its type, reports progress, and answers the saved path', async () => {
    FakeXhr.all = [];
    const prog = vi.fn();
    const blob = new Blob(['x'], { type: 'image/png' });
    const got = upload(blob, TO, prog, XHR);
    const x = FakeXhr.all[0];
    expect(x.headers['content-type']).toBe('image/png');
    expect(x.body).toBe(blob);
    x.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 4 });
    expect(prog).toHaveBeenCalledWith(0.25);
    x.reply(201, 'F:\\ws\\.fankeel\\phone\\s1\\uploads\\1-abcdef.png\n');
    expect(await got).toEqual({ ok: true, data: 'F:\\ws\\.fankeel\\phone\\s1\\uploads\\1-abcdef.png' });
  });
  it('a refusal keeps its status and first line; a lost station is status 0', async () => {
    FakeXhr.all = [];
    const one = upload(new Blob(['x'], { type: 'image/gif' }), TO, undefined, XHR);
    FakeXhr.all[0].reply(415, 'the bytes are not a gif\n');
    expect(await one).toEqual({ ok: false, status: 415, why: 'the bytes are not a gif' });
    const two = upload(new Blob(['x'], { type: 'image/gif' }), TO, undefined, XHR);
    FakeXhr.all[1].onerror?.();
    expect(await two).toEqual({ ok: false, status: 0, why: 'network' });
  });
  it('with no XMLHttpRequest it posts through fetch', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('F:\\p\\2-012345.jpeg\n', { status: 201 }));
    const got = await upload(new Blob(['x'], { type: 'image/jpeg' }), TO, undefined, undefined, fetchImpl as unknown as typeof fetch);
    expect(got).toEqual({ ok: true, data: 'F:\\p\\2-012345.jpeg' });
    expect(fetchImpl.mock.calls[0][0]).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=jpeg');
    expect(fetchImpl.mock.calls[0][1]).toMatchObject({ method: 'POST', headers: { 'content-type': 'image/jpeg' } });
  });
});

describe('refusalOf', () => {
  it('says what the station said, or that nothing arrived', () => {
    expect(refusalOf(413, 'image over 10 MB')).toBe('測站沒收下（413）：image over 10 MB');
    expect(refusalOf(0, 'network')).toBe('沒送到：可以再按一次');
  });
});

describe('bodyOf, shotsOf and imgUrl', () => {
  it('the text first, then one [圖片] line per photo; an empty text leaves only the photos', () => {
    expect(bodyOf('  看這張  ', ['F:\\p\\1-abcdef.png'])).toBe('看這張\n[圖片] F:\\p\\1-abcdef.png');
    expect(bodyOf(' ', ['a', 'b'])).toBe('[圖片] a\n[圖片] b');
  });
  it('shotsOf takes back only the lines shaped like a saved upload', () => {
    expect(shotsOf('看這張\n[圖片] F:\\p\\1-abcdef.png\n[圖片] notes.txt')).toEqual({ text: '看這張\n[圖片] notes.txt', names: ['1-abcdef.png'] });
    expect(shotsOf('沒有圖')).toEqual({ text: '沒有圖', names: [] });
  });
  it('imgUrl asks /phone/img for one saved photo', () => {
    expect(imgUrl('F:\\ws', 's1', '1-abcdef.png')).toBe('/phone/img?root=F%3A%5Cws&id=s1&name=1-abcdef.png');
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/lib/scan.test.ts
```

失敗訊息是 `Failed to resolve import "./scan"`。

3. Write the minimal implementation.

In `station-ui/src/lib/scan.ts`, write:

```ts
// station-ui/src/lib/scan.ts — /m 的照片縮圖、上傳、訊息本文與掃 QR，照 assets/station/mobile.js 舊版搬。
import type { Got } from '@/lib/fetch';

// 一則最多四張，每張在手機上縮成 Claude 讀圖的長邊，再大只多花上傳時間和 token（mobile.js:203-207）。
export const PH_MAX = 4;
export const PH_EDGE = 1568;
export const PH_Q = 0.85;
// /phone/upload 存檔的檔名形狀（scripts/station.js:1154、1197）。
const SHOT_LINE = /^\[圖片\] (.+)$/;
const SHOT_NAME = /^\d+-[0-9a-f]{6}\.(?:png|jpeg|gif|webp)$/;

export function fitEdge(w: number, h: number, edge = PH_EDGE): { w: number; h: number } {
  const s = Math.min(1, edge / Math.max(w, h));
  return { w: Math.round(w * s), h: Math.round(h * s) };
}

// 畫在白底上（透明 PNG 才不會變黑），轉成 JPEG；瀏覽器解不了就照原檔送。
export async function shrink(file: Blob, win: Window = window): Promise<Blob> {
  if (typeof win.createImageBitmap !== 'function') return file;
  const bmp = await win.createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const to = fitEdge(bmp.width, bmp.height);
  const c = win.document.createElement('canvas');
  c.width = to.w;
  c.height = to.h;
  const g = c.getContext('2d');
  if (!g) return (bmp.close(), file);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, to.w, to.h);
  g.drawImage(bmp, 0, 0, to.w, to.h);
  bmp.close();
  return new Promise((ok) => c.toBlob((b) => ok(b || file), 'image/jpeg', PH_Q));
}

export type Target = { root: string; id: string; nonce?: string };

export function uploadUrl(to: Target, type: string): string {
  const ext = (String(type || '').split('/')[1] || 'png').replace(/[^a-z0-9]/g, '') || 'png';
  const q = new URLSearchParams({ root: to.root, id: to.id, ext });
  if (to.nonce) q.set('nonce', to.nonce);
  return '/phone/upload?' + q.toString().replace(/\+/g, '%20');
}

type Progress = { lengthComputable: boolean; loaded: number; total: number };
type XhrLike = {
  open(method: string, url: string): void; setRequestHeader(k: string, v: string): void; send(body: Blob): void;
  upload: { onprogress: ((e: Progress) => void) | null }; onload: (() => void) | null; onerror: (() => void) | null;
  status: number; responseText: string;
};
export type XhrCtor = new () => XhrLike;

const firstLine = (text: string) => String(text || '').trim().split('\n')[0];

// 原始位元組直接上去，不走 postForm；有 XMLHttpRequest 時才報得出進度（mobile.js:1775-1795）。
export function upload(
  blob: Blob,
  to: Target,
  onProgress?: (f: number) => void,
  XHR: XhrCtor | undefined = globalThis.XMLHttpRequest as unknown as XhrCtor | undefined,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<Got<string>> {
  const url = uploadUrl(to, blob.type);
  if (!XHR) {
    return fetchImpl(url, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': blob.type }, body: blob }).then(
      async (r): Promise<Got<string>> => {
        const text = String(await r.text()).trim();
        return r.ok ? { ok: true, data: text } : { ok: false, status: r.status, why: firstLine(text) };
      },
      (): Got<string> => ({ ok: false, status: 0, why: 'network' }),
    );
  }
  return new Promise((done) => {
    const x = new XHR();
    x.open('POST', url);
    x.setRequestHeader('content-type', blob.type);
    x.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total && onProgress) onProgress(e.loaded / e.total);
    };
    x.onload = () => {
      const text = String(x.responseText || '').trim();
      done(x.status >= 200 && x.status < 300 ? { ok: true, data: text } : { ok: false, status: x.status, why: firstLine(text) });
    };
    x.onerror = () => done({ ok: false, status: 0, why: 'network' });
    x.send(blob);
  });
}

// 舊 /m 的 gate.refused 與 gate.failed 兩句（mobile.js:64）。
export function refusalOf(status: number, why: string): string {
  return status === 0 ? '沒送到：可以再按一次' : `測站沒收下（${status}）：${why}`;
}

// 文字在前，每張照片一行「[圖片] <存檔路徑>」；session 讀的就是那個檔（mobile.js:2196-2203）。
export function bodyOf(text: string, paths: string[]): string {
  return [String(text || '').trim(), ...paths.map((p) => '[圖片] ' + p)].filter(Boolean).join('\n');
}

// 一則手機訊息帶的照片：只有長得像 /phone/upload 存檔名的「[圖片]」行算，其他行照舊是字（mobile.js:1030-1044）。
export function shotsOf(text: string): { text: string; names: string[] } {
  const names: string[] = [];
  const rest = String(text)
    .split('\n')
    .filter((line) => {
      const m = SHOT_LINE.exec(line);
      const name = m ? m[1].trim().split(/[\\/]/).pop() || '' : '';
      if (!SHOT_NAME.test(name)) return true;
      names.push(name);
      return false;
    })
    .join('\n')
    .trim();
  return names.length ? { text: rest, names } : { text: String(text), names };
}

export function imgUrl(root: string, id: string, name: string): string {
  return '/phone/img?' + new URLSearchParams({ root, id, name }).toString().replace(/\+/g, '%20');
}
```

4. Run it and watch it pass:

```
cd station-ui && npx vitest run src/lib/scan.test.ts
cd station-ui && npm run check
```

5. Commit：`git add station-ui/src/lib/scan.ts station-ui/src/lib/scan.test.ts`，訊息 `feat(station-ui): scan.ts photo shrink and /phone/upload`。

## Task 2: Composer（文字、附照片、語音）

**Flows:** F10

**Files:**
- Modify: `station-ui/src/components/MobileMedia.tsx` — 新檔：`Composer`
- Read: `station-ui/src/lib/scan.ts` — Task 1 的 `PH_MAX`、`PH_EDGE`、`PH_Q`、`shrink`、`upload`、`refusalOf`、`bodyOf`
- Read: `assets/station/mobile.js` — 舊 composer（`:1204-1246`）、`pick`、`drop`（`:1807-1835`）、`listen`（`:1638-1677`）、zh 字串（`:49-63`）
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F10.html` — `m-detail-att` 區塊的版面
- Read: `.fankeel/build/task-20261116T163417/mockup-review.md` — F10 的觸控規則（coarse pointer 下點擊區至少 44px、safe-area 用 `max()`）
- Test: `station-ui/src/components/MobileMedia.test.tsx`

**Interfaces:**
- Consumes: `PH_MAX`、`PH_EDGE`、`PH_Q`、`shrink(file: Blob, win?: Window): Promise<Blob>`、`upload(blob: Blob, to: Target, onProgress?: (f: number) => void, XHR?: XhrCtor, fetchImpl?: typeof fetch): Promise<Got<string>>`、`refusalOf(status: number, why: string): string`、`bodyOf(text: string, paths: string[]): string`（Task 1）
- Produces: `export function Composer(props: { sessionId: string; root: string; nonce?: string; onSend(text: string): void }): JSX.Element` — 根元素 `form[data-block="m-detail-att"]`；`data-action` 有 `send`、`mic`、`pick`、`ph-add`、`ph-x`；提示行是 `p[data-say][role="status"]`。`onSend` 收到的是 `bodyOf(文字, 每張的存檔路徑)`；呼叫後框與照片清空

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

In `station-ui/src/components/MobileMedia.test.tsx`, write:

```tsx
// station-ui/src/components/MobileMedia.test.tsx — /m 的 Composer 與 ScanQr（照舊 /m 的行為）。
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Composer } from './MobileMedia';

class FakeXhr {
  static all: FakeXhr[] = [];
  url = ''; headers: Record<string, string> = {}; body: unknown = null; status = 0; responseText = '';
  upload: { onprogress: ((e: { lengthComputable: boolean; loaded: number; total: number }) => void) | null } = { onprogress: null };
  onload: (() => void) | null = null; onerror: (() => void) | null = null;
  open(_m: string, url: string) { this.url = url; }
  setRequestHeader(k: string, v: string) { this.headers[k] = v; }
  send(b: unknown) { this.body = b; FakeXhr.all.push(this); }
  reply(status: number, text: string) { this.status = status; this.responseText = text; this.onload?.(); }
}
type Result = { isFinal: boolean; 0: { transcript: string } };
class FakeRec {
  static last: FakeRec | null = null;
  lang = ''; interimResults = false; continuous = false;
  onresult: ((e: { results: Result[] }) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null; onend: (() => void) | null = null;
  start = vi.fn(() => { FakeRec.last = this; });
  stop = vi.fn(() => { this.onend?.(); });
}

const say = () => document.querySelector('[data-say]')!.textContent;
const box = () => screen.getByLabelText('給 Claude 的下一句') as HTMLTextAreaElement;
const sendBtn = () => screen.getByRole('button', { name: '送出' }) as HTMLButtonElement;
function pickFiles(files: File[]) {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  fireEvent.change(input);
}
const png = (n: string) => new File([n], n + '.png', { type: 'image/png' });

beforeEach(() => {
  FakeXhr.all = [];
  FakeRec.last = null;
  vi.stubGlobal('XMLHttpRequest', FakeXhr);
});
afterEach(() => vi.unstubAllGlobals());

describe('Composer', () => {
  it('typing turns 送出 on, and 送出 hands the trimmed text to onSend and empties the field', () => {
    const onSend = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" onSend={onSend} />);
    expect(sendBtn().disabled).toBe(true);
    expect(say()).toBe('這回合跑完就送進去');
    fireEvent.change(box(), { target: { value: '  先跑 lint  ' } });
    expect(sendBtn().disabled).toBe(false);
    fireEvent.click(sendBtn());
    expect(onSend).toHaveBeenCalledWith('先跑 lint');
    expect(box().value).toBe('');
  });

  it('photos go up to /phone/upload with the nonce, 送出 waits for them, and each becomes a [圖片] line', async () => {
    const onSend = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" nonce="n0" onSend={onSend} />);
    pickFiles([png('a'), new File(['b'], 'b.jpg', { type: 'image/jpeg' })]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(2));
    expect(FakeXhr.all[0].url).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=png&nonce=n0');
    expect(FakeXhr.all[1].headers['content-type']).toBe('image/jpeg');
    act(() => FakeXhr.all[0].upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 2 }));
    expect(screen.getByRole('img', { name: '上傳中 50%' })).toBeTruthy();
    expect(sendBtn().disabled).toBe(true);
    expect(say()).toBe('第 1 張還在上傳，傳完才能送出');
    act(() => {
      FakeXhr.all[0].reply(201, 'F:\\ws\\uploads\\1-abcdef.png\n');
      FakeXhr.all[1].reply(201, 'F:\\ws\\uploads\\2-012345.jpeg\n');
    });
    await waitFor(() => expect(sendBtn().disabled).toBe(false));
    fireEvent.change(box(), { target: { value: '看這兩張' } });
    fireEvent.click(sendBtn());
    expect(onSend).toHaveBeenCalledWith('看這兩張\n[圖片] F:\\ws\\uploads\\1-abcdef.png\n[圖片] F:\\ws\\uploads\\2-012345.jpeg');
    expect(document.querySelectorAll('[data-photo]')).toHaveLength(0);
  });

  it('a fifth photo is not added and the hint says why; the add button goes', async () => {
    render(<Composer sessionId="s1" root="F:\ws" onSend={() => {}} />);
    pickFiles(['a', 'b', 'c', 'd', 'e'].map(png));
    await waitFor(() => expect(FakeXhr.all).toHaveLength(4));
    expect(document.querySelectorAll('[data-photo]')).toHaveLength(4);
    expect(screen.getByText('最多 4 張：多選的沒有加進來')).toBeTruthy();
    expect(document.querySelector('[data-action="ph-add"]')).toBeNull();
  });

  it('a refused upload drops that photo and says what the station said; ph-x removes one by hand', async () => {
    render(<Composer sessionId="s1" root="F:\ws" onSend={() => {}} />);
    pickFiles([png('a'), png('b')]);
    await waitFor(() => expect(FakeXhr.all).toHaveLength(2));
    act(() => FakeXhr.all[0].reply(415, 'an image only\n'));
    await waitFor(() => expect(document.querySelectorAll('[data-photo]')).toHaveLength(1));
    expect(say()).toBe('測站沒收下（415）：an image only');
    fireEvent.click(screen.getByRole('button', { name: '拿掉第 1 張' }));
    expect(document.querySelectorAll('[data-photo]')).toHaveLength(0);
  });

  it('the mic fills the field in zh-TW and never sends; a second tap stops it', () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRec);
    const onSend = vi.fn();
    render(<Composer sessionId="s1" root="F:\ws" onSend={onSend} />);
    fireEvent.change(box(), { target: { value: '先' } });
    fireEvent.click(screen.getByRole('button', { name: '用講的輸入' }));
    const rec = FakeRec.last!;
    expect(rec.lang).toBe('zh-TW');
    expect(rec.continuous && rec.interimResults).toBe(true);
    expect(say()).toBe('聆聽中… 再按一次停止');
    act(() => rec.onresult?.({ results: [{ isFinal: true, 0: { transcript: '跑測試' } }] }));
    expect(box().value).toBe('先 跑測試');
    fireEvent.click(screen.getByRole('button', { name: '錄音中，按一下停止' }));
    expect(rec.stop).toHaveBeenCalled();
    expect(say()).toBe('聽好了：可以改字，按送出才會送');
    expect(onSend).not.toHaveBeenCalled();
  });

  it('a refused microphone says how to allow it; no speech API means no mic button', () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeRec);
    const { unmount } = render(<Composer sessionId="s1" root="F:\ws" onSend={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '用講的輸入' }));
    act(() => { FakeRec.last!.onerror?.({ error: 'not-allowed' }); FakeRec.last!.onend?.(); });
    expect(say()).toBe('沒有麥克風權限：到瀏覽器設定允許，或改按鍵盤上的語音鍵');
    unmount();
    vi.unstubAllGlobals();
    render(<Composer sessionId="s1" root="F:\ws" onSend={() => {}} />);
    expect(screen.queryByRole('button', { name: '用講的輸入' })).toBeNull();
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/MobileMedia.test.tsx
```

失敗訊息是 `Failed to resolve import "./MobileMedia"`。

3. Write the minimal implementation.

In `station-ui/src/components/MobileMedia.tsx`, write:

```tsx
// station-ui/src/components/MobileMedia.tsx — /m 的輸入框（文字、附照片、語音）與掃 QR，照 assets/station/mobile.js 舊版搬（F10）。
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, CircleAlert, ImagePlus, Info, Mic, X } from 'lucide-react';
import { PH_EDGE, PH_MAX, PH_Q, bodyOf, refusalOf, shrink, upload } from '@/lib/scan';

type Photo = { key: string; url: string; pct: number; path: string | null };
type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type Rec = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<SpeechResult> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void;
};
type RecCtor = new () => Rec;

const MIC_ON = '聆聽中… 再按一次停止';
const MIC_DONE = '聽好了：可以改字，按送出才會送';
const MIC_DENIED = '沒有麥克風權限：到瀏覽器設定允許，或改按鍵盤上的語音鍵';
const MIC_MISSED = '沒聽清楚：再按一次麥克風';
const TAP = 'inline-flex size-11 shrink-0 items-center justify-center rounded-full active:opacity-70 disabled:opacity-40';

function speechOf(): RecCtor | null {
  const w = globalThis as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}
const objectUrl = (file: Blob) => (typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '');
const revoke = (url: string) => {
  if (url && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
};

export function Composer(props: { sessionId: string; root: string; nonce?: string; onSend(text: string): void }) {
  const { sessionId, root, nonce, onSend } = props;
  const [draft, setDraft] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [over, setOver] = useState(false);
  const [note, setNote] = useState('');
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState(false);
  const seq = useRef(0);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const recRef = useRef<Rec | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const SR = speechOf();
  useEffect(() => () => recRef.current?.stop(), []);

  const up = photos.findIndex((x) => x.path === null);
  const canSend = up < 0 && Boolean(draft.trim() || photos.length);
  const hint = note || (up >= 0 ? `第 ${up + 1} 張還在上傳，傳完才能送出` : '這回合跑完就送進去' + (SR && !listening ? ' · 按麥克風用講的' : ''));

  const patch = (key: string, change: Partial<Photo>) => setPhotos((list) => list.map((x) => (x.key === key ? { ...x, ...change } : x)));
  const drop = (key: string) => setPhotos((list) => list.filter((x) => (x.key === key ? (revoke(x.url), false) : true)));

  // 最多 PH_MAX 張；多選的不加，提示說為什麼（mobile.js:1814-1835）。
  function pick(files: File[]) {
    const room = PH_MAX - photos.length;
    setOver(files.length > room);
    setNote('');
    for (const file of files.slice(0, Math.max(0, room))) {
      const key = 'ph' + ++seq.current;
      setPhotos((list) => [...list, { key, url: objectUrl(file), pct: 0, path: null }]);
      void shrink(file)
        .then((blob) => upload(blob, { root, id: sessionId, nonce }, (f) => patch(key, { pct: Math.min(99, Math.round(f * 100)) })))
        .then((got) => {
          if (got.ok) patch(key, { path: got.data, pct: 100 });
          else {
            drop(key);
            setNote(refusalOf(got.status, got.why));
          }
        });
    }
  }

  // 語音只填字、永不送；再按一次停止（mobile.js:1638-1677）。
  function listen() {
    if (recRef.current) {
      recRef.current.stop();
      return;
    }
    if (!SR) return;
    const base = draftRef.current ? draftRef.current.replace(/\s*$/, ' ') : '';
    let failed = false;
    const rec = new SR();
    rec.lang = 'zh-TW';
    rec.interimResults = true;
    rec.continuous = true;
    rec.onresult = (e) => {
      const all = Array.from(e.results);
      const fin = all.filter((r) => r.isFinal).map((r) => r[0].transcript).join('');
      const mid = all.filter((r) => !r.isFinal).map((r) => r[0].transcript).join('');
      setDraft(base + fin + mid);
      setInterim(Boolean(mid));
    };
    rec.onerror = (e) => {
      failed = true;
      setNote(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? MIC_DENIED : MIC_MISSED);
    };
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
      setInterim(false);
      if (!failed) setNote(draftRef.current.trim() ? MIC_DONE : '');
    };
    recRef.current = rec;
    setListening(true);
    setNote(MIC_ON);
    rec.start();
  }

  function send(e: FormEvent) {
    e.preventDefault();
    if (!canSend) return;
    const text = bodyOf(draft, photos.map((x) => x.path as string));
    recRef.current?.stop();
    photos.forEach((x) => revoke(x.url));
    setDraft('');
    setPhotos([]);
    setOver(false);
    setNote('');
    onSend(text);
  }

  const boxId = 'cmp-' + sessionId;
  return (
    <form className="flex flex-col gap-2 border-t p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" data-block="m-detail-att" onSubmit={send}>
      {photos.length > 0 && (
        <div className="flex flex-col gap-2">
          <ul className="flex gap-2 overflow-x-auto" aria-label="要附上的照片">
            {photos.map((x, i) => (
              <li key={x.key} className="relative size-16 shrink-0 overflow-hidden rounded-md bg-muted" data-photo={x.path ? 'done' : 'up'}>
                {x.url ? <img className="size-full object-cover" src={x.url} alt={`第 ${i + 1} 張照片`} /> : <ImagePlus className="m-auto size-6" aria-hidden="true" />}
                {x.path === null && (
                  <span className="absolute inset-0 grid place-items-center bg-black/50 text-xs text-white" role="img" aria-label={`上傳中 ${x.pct}%`}>{x.pct}</span>
                )}
                <button type="button" className="absolute right-0 top-0 inline-flex size-6 items-center justify-center bg-black/60 text-white active:opacity-70" data-action="ph-x" aria-label={`拿掉第 ${i + 1} 張`} onClick={() => drop(x.key)}><X className="size-4" aria-hidden="true" /></button>
              </li>
            ))}
            {photos.length < PH_MAX && (
              <li><button type="button" className={TAP + ' size-16 rounded-md border border-dashed'} data-action="ph-add" aria-label={`加照片，還能加 ${PH_MAX - photos.length} 張`} onClick={() => fileRef.current?.click()}><ImagePlus aria-hidden="true" /></button></li>
            )}
          </ul>
          {over && <p className="flex items-center gap-1 text-sm text-[var(--sd-warn)]"><CircleAlert className="size-4" aria-hidden="true" />最多 {PH_MAX} 張：多選的沒有加進來</p>}
          <details className="text-xs text-[var(--sd-muted-ink)]">
            <summary className="flex min-h-6 cursor-pointer items-center gap-1"><Info className="size-4" aria-hidden="true" />{photos.length}/{PH_MAX} · 最多 {PH_MAX} 張 · 自動縮到 {PH_EDGE}px</summary>
            <p>每張在手機上先縮成長邊 {PH_EDGE}px 的 JPEG（品質 {PH_Q}），通常 300–600 KB。這是 Claude 讀圖的大小，再大只多花上傳時間和 token。單張上傳上限 10 MB。</p>
          </details>
        </div>
      )}
      <div className="flex items-end gap-1">
        {SR && <button type="button" className={TAP + (listening ? ' bg-[var(--sd-ok)] text-white ring-2 ring-[var(--sd-ok)]' : '')} data-action="mic" aria-pressed={listening} aria-label={listening ? '錄音中，按一下停止' : '用講的輸入'} onClick={listen}><Mic aria-hidden="true" /></button>}
        <label className="sr-only" htmlFor={boxId}>給 Claude 的下一句</label>
        <textarea id={boxId} name="text" rows={1} className={'min-h-11 min-w-0 flex-1 resize-none rounded-md border bg-transparent px-3 py-2' + (interim ? ' italic' : '')} placeholder="給 Claude 的下一句…" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <label className={TAP + ' cursor-pointer'} aria-label="加照片，一次可選多張">
          <input ref={fileRef} type="file" accept="image/*" multiple hidden data-action="pick"
            onChange={(e) => { const files = Array.from(e.target.files || []); e.target.value = ''; if (files.length) pick(files); }} />
          <ImagePlus aria-hidden="true" />
        </label>
        <button type="submit" className={TAP + ' bg-primary text-primary-foreground'} data-action="send" aria-label="送出" disabled={!canSend}><ArrowUp aria-hidden="true" /></button>
      </div>
      <p className="min-h-5 text-xs text-[var(--sd-muted-ink)]" role="status" data-say>{hint}</p>
    </form>
  );
}
```

4. Run it and watch it pass:

```
cd station-ui && npx vitest run src/components/MobileMedia.test.tsx
cd station-ui && npm run check
```

`--sd-warn`、`--sd-muted-ink`、`--sd-ok` 是 A 在 `index.css` 定義的 token（索引 `## 共用介面`）；沒定義時 jsdom 不在意，`npm run check` 也不檢 CSS。

5. Commit：`git add station-ui/src/components/MobileMedia.tsx station-ui/src/components/MobileMedia.test.tsx`，訊息 `feat(station-ui): mobile Composer with photos and voice`。

## Task 3: ScanQr（掃 QR）

**Flows:** F10

**Files:**
- Modify: `station-ui/src/lib/scan.ts` — 加 `codeIn`、`QrRead`、`JsQr`、`Window.jsQR` 的全域型別、`loadJsQr`、`qrReader`、`focusAt`
- Modify: `station-ui/src/components/MobileMedia.tsx` — 加 `ScanQr`
- Read: `assets/station/mobile.js` — `codeIn`（`:371-375`）、`focusAt`（`:1605-1616`）、`pairHtml`（`:1573-1582`）、`stopScan`、`reader`（執行時載 `/station/vendor/jsqr.js`，`:1851-1877`）、`scan`（`:1843-1906`）、pair 字串（`:29-30`、`:72-73`）
- Read: `assets/station/vendor/jsqr.js` — 只看檔頭：它掛的全域是 `jsQR`（X 保留、照舊服務）
- Test: `station-ui/src/lib/scan.test.ts`
- Test: `station-ui/src/components/MobileMedia.test.tsx`

**Interfaces:**
- Consumes: `Composer`（Task 2，同檔）；`/station/vendor/jsqr.js`（X 保留服務）載入後掛的全域 `window.jsQR(data: Uint8ClampedArray, width: number, height: number): { data: string } | null`
- Produces: `codeIn(text: string): string | null`（配對網址 `#/pair/<8 碼>` 或單獨 8 碼，回大寫 8 碼）；`type QrRead = () => Promise<string[]>`；`type JsQr`；`loadJsQr(doc?: Document, win?: { jsQR?: JsQr }): Promise<JsQr>`（已有 `window.jsQR` 就直接用，否則加 `<script src="/station/vendor/jsqr.js">`，`load` 後取全域，`error` 或沒掛上就 reject）；`qrReader(v: HTMLVideoElement, load?: () => Promise<JsQr>, scope?: object, makeCanvas?: () => HTMLCanvasElement): Promise<QrRead>`；`focusAt(track: FocusTrack | null | undefined, x: number, y: number): Promise<void> | null`；`export function ScanQr(props: { onCode(text: string): void; onCancel(): void }): JSX.Element` — 根元素 `div[data-block="m-pair-camera"]`；`onCode` 收到第一個 `codeIn` 認得的 QR 原文（K1 再用自己的規則取碼），之後相機關掉；相機拿不到、被拒或解碼器載不到時呼叫 `onCancel()`；「取消」鈕 `data-action="cancel-pair"` 關相機再呼叫 `onCancel()`；卸載時關相機

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing tests.

In `station-ui/src/lib/scan.test.ts`, change the two import lines to:

```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PH_EDGE, bodyOf, codeIn, fitEdge, focusAt, imgUrl, loadJsQr, qrReader, refusalOf, shotsOf, upload, uploadUrl, type JsQr, type XhrCtor } from './scan';
```

In `station-ui/src/lib/scan.test.ts`, append at the end:

```ts
describe('codeIn', () => {
  it('takes the code off a pairing url or eight typed characters, upper-cased', () => {
    expect(codeIn('https://pc.ts.net/m#/pair/ab12cd34')).toBe('AB12CD34');
    expect(codeIn('  ab12cd34 ')).toBe('AB12CD34');
    expect(codeIn('https://pc.ts.net/m#/pair/ab12cd345')).toBeNull();
    expect(codeIn('hello')).toBeNull();
  });
});

describe('qrReader', () => {
  const video = { videoWidth: 960, videoHeight: 540 } as HTMLVideoElement;
  it('uses BarcodeDetector for qr_code where the browser has it', async () => {
    const made: unknown[] = [];
    class BD { constructor(o: unknown) { made.push(o); } detect() { return Promise.resolve([{ rawValue: 'a' }, { rawValue: 'b' }]); } }
    const load = vi.fn();
    const read = await qrReader(video, load, { BarcodeDetector: BD });
    expect(await read()).toEqual(['a', 'b']);
    expect(made).toEqual([{ formats: ['qr_code'] }]);
    expect(load).not.toHaveBeenCalled();
  });
  it('else loads jsQR once and reads the frame shrunk to 480 wide', async () => {
    const jsQR: JsQr = (_d, w, h) => ({ data: `${w}x${h}` });
    const cx = { drawImage: vi.fn(), getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(4), width: w, height: h }) };
    const canvas = { width: 0, height: 0, getContext: () => cx } as unknown as HTMLCanvasElement;
    const load = vi.fn(async () => jsQR);
    const read = await qrReader(video, load, {}, () => canvas);
    expect(await read()).toEqual(['480x270']);
    expect(await qrReader({ videoWidth: 0, videoHeight: 0 } as HTMLVideoElement, load, {}, () => canvas).then((r) => r())).toEqual([]);
  });
});

describe('loadJsQr', () => {
  const tag = () => document.querySelector('script[src="/station/vendor/jsqr.js"]')!;
  afterEach(() => { vi.unstubAllGlobals(); document.querySelectorAll('script').forEach((s) => s.remove()); });
  it('loads /station/vendor/jsqr.js and takes the global it sets; a window.jsQR already there adds no script', async () => {
    const jsQR: JsQr = () => null;
    const got = loadJsQr();
    vi.stubGlobal('jsQR', jsQR);
    tag().dispatchEvent(new Event('load'));
    expect(await got).toBe(jsQR);
    tag().remove();
    expect(await loadJsQr()).toBe(jsQR);
    expect(document.querySelector('script')).toBeNull();
  });
  it('a script that fails, or loads without the global, rejects', async () => {
    const one = loadJsQr();
    tag().dispatchEvent(new Event('error'));
    await expect(one).rejects.toThrow('jsQR did not load');
    tag().remove();
    const two = loadJsQr();
    tag().dispatchEvent(new Event('load'));
    await expect(two).rejects.toThrow('jsQR missing');
  });
});

describe('focusAt', () => {
  it('one single-shot focus at the point, then back to continuous; a camera that cannot is left alone', async () => {
    const applyConstraints = vi.fn().mockResolvedValue(undefined);
    const track = { getCapabilities: () => ({ focusMode: ['single-shot', 'continuous'], pointsOfInterest: {} }), applyConstraints };
    await focusAt(track, 0.25, 0.5);
    expect(applyConstraints.mock.calls).toEqual([
      [{ advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x: 0.25, y: 0.5 }] }] }],
      [{ advanced: [{ focusMode: 'continuous' }] }],
    ]);
    expect(focusAt({ getCapabilities: () => ({ focusMode: ['continuous'] }), applyConstraints }, 0, 0)).toBeNull();
    expect(focusAt(null, 0, 0)).toBeNull();
  });
});
```

In `station-ui/src/components/MobileMedia.test.tsx`, change `import { Composer } from './MobileMedia';` to:

```tsx
import { Composer, ScanQr } from './MobileMedia';
```

In `station-ui/src/components/MobileMedia.test.tsx`, append at the end:

```tsx
describe('ScanQr', () => {
  function camera(caps: object = {}) {
    const track = { stop: vi.fn(), getCapabilities: () => caps, applyConstraints: vi.fn().mockResolvedValue(undefined) };
    const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
    return { track, getUserMedia };
  }
  beforeEach(() => {
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  });
  afterEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true });
  });

  it('opens the back camera, skips a QR with no pairing code, and hands back the first that has one', async () => {
    const { track, getUserMedia } = camera();
    const detect = vi.fn().mockResolvedValueOnce([{ rawValue: 'hello' }]).mockResolvedValue([{ rawValue: 'https://pc.ts.net/m#/pair/AB12CD34' }]);
    vi.stubGlobal('BarcodeDetector', class { detect = detect; });
    const onCode = vi.fn();
    render(<ScanQr onCode={onCode} onCancel={() => {}} />);
    expect(document.querySelector('[data-block="m-pair-camera"]')).toBeTruthy();
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: 'environment' }, audio: false });
    await waitFor(() => expect(onCode).toHaveBeenCalledWith('https://pc.ts.net/m#/pair/AB12CD34'), { timeout: 2000 });
    expect(detect).toHaveBeenCalledTimes(2);
    expect(track.stop).toHaveBeenCalled();
  });

  it('no camera, or a refused one, goes back through onCancel', async () => {
    const onCancel = vi.fn();
    const { unmount } = render(<ScanQr onCode={() => {}} onCancel={onCancel} />);
    expect(onCancel).toHaveBeenCalledTimes(1);
    unmount();
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: vi.fn().mockRejectedValue(new Error('NotAllowedError')) }, configurable: true });
    render(<ScanQr onCode={() => {}} onCancel={onCancel} />);
    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(2));
  });

  it('with no BarcodeDetector it loads /station/vendor/jsqr.js; a script that fails goes back through onCancel', async () => {
    camera();
    const onCancel = vi.fn();
    render(<ScanQr onCode={() => {}} onCancel={onCancel} />);
    await waitFor(() => expect(document.querySelector('script[src="/station/vendor/jsqr.js"]')).toBeTruthy());
    act(() => { document.querySelector('script[src="/station/vendor/jsqr.js"]')!.dispatchEvent(new Event('error')); });
    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
  });

  it('取消 turns the camera off and cancels; leaving the screen turns it off too', async () => {
    const { track } = camera();
    vi.stubGlobal('BarcodeDetector', class { detect = () => Promise.resolve([]); });
    const onCancel = vi.fn();
    const { unmount } = render(<ScanQr onCode={() => {}} onCancel={onCancel} />);
    await waitFor(() => expect(document.querySelector('video')).toBeTruthy());
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: '取消配對，回到上一頁' }));
    expect(onCancel).toHaveBeenCalled();
    expect(track.stop).toHaveBeenCalledTimes(1);
    unmount();
    const second = camera();
    const again = render(<ScanQr onCode={() => {}} onCancel={() => {}} />);
    await act(async () => {});
    again.unmount();
    expect(second.track.stop).toHaveBeenCalled();
  });

  it('a camera that can single-shot says 點畫面重新對焦, and a tap focuses there', async () => {
    const { track } = camera({ focusMode: ['single-shot', 'continuous'] });
    vi.stubGlobal('BarcodeDetector', class { detect = () => Promise.resolve([]); });
    render(<ScanQr onCode={() => {}} onCancel={() => {}} />);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('點畫面重新對焦'));
    fireEvent.click(document.querySelector('[data-action="focus"]')!);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('已對焦'));
    expect(track.applyConstraints).toHaveBeenCalledWith({ advanced: [{ focusMode: 'single-shot' }] });
  });
});
```

2. Run them and watch them fail:

```
cd station-ui && npx vitest run src/lib/scan.test.ts src/components/MobileMedia.test.tsx
```

失敗訊息是 `codeIn is not a function`（或 `does not provide an export named 'codeIn'`）與 `ScanQr` 未定義。

3. Write the minimal implementation.

In `station-ui/src/lib/scan.ts`, append at the end:

```ts
// 配對網址裡的碼，或打的 8 個字（mobile.js:371-375）。
export function codeIn(text: string): string | null {
  const s = String(text == null ? '' : text);
  const m = /#\/pair\/([A-Za-z0-9]{8})(?![A-Za-z0-9])/.exec(s) || /^\s*([A-Za-z0-9]{8})\s*$/.exec(s);
  return m ? m[1].toUpperCase() : null;
}

export type QrRead = () => Promise<string[]>;
export type JsQr = (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null;
type Detector = { detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]> };
type DetectorCtor = new (o: { formats: string[] }) => Detector;

// /station/vendor/jsqr.js 掛的全域；不打包、不加 npm 相依，型別在這裡自己宣告。
declare global { interface Window { jsQR?: JsQr } }

// 沒有 BarcodeDetector 時才在執行時載 /station/vendor/jsqr.js，用它掛的全域 jsQR（mobile.js:1856-1863）。
export function loadJsQr(doc: Document = document, win: { jsQR?: JsQr } = window): Promise<JsQr> {
  if (win.jsQR) return Promise.resolve(win.jsQR);
  return new Promise((ok, no) => {
    const s = doc.createElement('script');
    s.src = '/station/vendor/jsqr.js';
    s.onload = () => (win.jsQR ? ok(win.jsQR) : no(new Error('jsQR missing')));
    s.onerror = () => no(new Error('jsQR did not load'));
    (doc.head || doc.body).appendChild(s);
  });
}

// 有 BarcodeDetector 就用它；沒有（iOS Safari）就用 jsQR，畫面先縮到寬 480 再解（mobile.js:1848-1877）。
export async function qrReader(
  v: HTMLVideoElement,
  load: () => Promise<JsQr> = loadJsQr,
  scope: object = globalThis,
  makeCanvas: () => HTMLCanvasElement = () => document.createElement('canvas'),
): Promise<QrRead> {
  const BD = (scope as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
  if (BD) {
    const det = new BD({ formats: ['qr_code'] });
    return () => det.detect(v).then((codes) => (codes || []).map((c) => c.rawValue));
  }
  const jsQR = await load();
  const cv = makeCanvas();
  return async () => {
    const w = v.videoWidth || 0;
    const h = v.videoHeight || 0;
    if (!w || !h) return [];
    cv.width = Math.min(w, 480);
    cv.height = Math.round((h * cv.width) / w);
    const cx = cv.getContext('2d');
    if (!cx) return [];
    cx.drawImage(v, 0, 0, cv.width, cv.height);
    const img = cx.getImageData(0, 0, cv.width, cv.height);
    const hit = jsQR(img.data, img.width, img.height);
    return hit && hit.data ? [hit.data] : [];
  };
}

export type FocusTrack = { getCapabilities?(): unknown; applyConstraints?(c: unknown): Promise<void> };

// 點畫面：在那一點對焦一次再回連續對焦；不支援單次對焦的相機不碰，回 null（mobile.js:1605-1616）。
export function focusAt(track: FocusTrack | null | undefined, x: number, y: number): Promise<void> | null {
  const caps = (track && track.getCapabilities ? track.getCapabilities() : null) as { focusMode?: string[]; pointsOfInterest?: unknown } | null;
  const modes = (caps && caps.focusMode) || [];
  if (!track || !track.applyConstraints || !modes.includes('single-shot')) return null;
  const apply = track.applyConstraints.bind(track);
  const one: Record<string, unknown> = { focusMode: 'single-shot' };
  if (caps && caps.pointsOfInterest) one.pointsOfInterest = [{ x, y }];
  return Promise.resolve(apply({ advanced: [one] })).then(() => {
    if (modes.includes('continuous')) return apply({ advanced: [{ focusMode: 'continuous' }] });
  });
}
```

In `station-ui/src/components/MobileMedia.tsx`, change the scan import line to:

```tsx
import { PH_EDGE, PH_MAX, PH_Q, bodyOf, codeIn, focusAt, qrReader, refusalOf, shrink, upload, type QrRead } from '@/lib/scan';
```

In `station-ui/src/components/MobileMedia.tsx`, change `import { useEffect, useRef, useState, type FormEvent } from 'react';` to:

```tsx
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
```

In `station-ui/src/components/MobileMedia.tsx`, append at the end:

```tsx
const FOCUS = '點畫面重新對焦';

// 掃桌機設定頁的配對 QR：後鏡頭、每 300ms 讀一次，第一個帶配對碼的就交出去並關相機（mobile.js:1843-1906）。
export function ScanQr(props: { onCode(text: string): void; onCancel(): void }) {
  const latest = useRef(props);
  latest.current = props;
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const stopRef = useRef<() => void>(() => {});
  const [cap, setCap] = useState('');

  useEffect(() => {
    let alive = true;
    let timer = 0;
    const stop = () => {
      alive = false;
      window.clearTimeout(timer);
      stream.current?.getTracks().forEach((k) => k.stop());
      stream.current = null;
    };
    stopRef.current = stop;
    const md = navigator.mediaDevices;
    if (!md || typeof md.getUserMedia !== 'function') {
      latest.current.onCancel();
      return stop;
    }
    md.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(
      async (s) => {
        if (!alive) return s.getTracks().forEach((k) => k.stop());
        stream.current = s;
        const v = video.current;
        if (!v) return;
        v.srcObject = s;
        void Promise.resolve(v.play()).catch(() => {});
        const track = s.getVideoTracks()[0];
        const caps = (track && track.getCapabilities ? track.getCapabilities() : null) as { focusMode?: string[] } | null;
        if (caps && (caps.focusMode || []).includes('single-shot')) setCap(FOCUS);
        let read: QrRead;
        try {
          read = await qrReader(v);
        } catch {
          stop();
          latest.current.onCancel();
          return;
        }
        const again = () => { if (alive) timer = window.setTimeout(tick, 300); };
        const tick = () => {
          if (!alive) return;
          read().then((raws) => {
            const hit = (raws || []).find((raw) => codeIn(raw));
            if (hit && alive) { stop(); latest.current.onCode(hit); } else again();
          }, again);
        };
        tick();
      },
      () => {
        if (alive) latest.current.onCancel();
      },
    );
    return stop;
  }, []);

  function focus(e: MouseEvent<HTMLButtonElement>) {
    const track = stream.current ? stream.current.getVideoTracks()[0] : null;
    const r = e.currentTarget.getBoundingClientRect();
    const got = focusAt(track, r.width ? (e.clientX - r.left) / r.width : 0.5, r.height ? (e.clientY - r.top) / r.height : 0.5);
    if (!got) return;
    setCap('對焦中');
    got.then(() => setCap('已對焦'), () => setCap(FOCUS));
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black text-white" data-block="m-pair-camera">
      <button type="button" className="absolute inset-0" data-action="focus" aria-label={FOCUS} onClick={focus}>
        <video ref={video} className="size-full object-cover" playsInline muted />
      </button>
      <div className="pointer-events-none absolute inset-x-0 top-0 p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <h2 className="text-lg font-semibold">掃桌機測站上的 QR</h2>
        <p className="text-sm">在 設定 › 手機遠端</p>
      </div>
      <div className="pointer-events-none absolute left-1/2 top-1/2 size-60 -translate-x-1/2 -translate-y-1/2 border-2 border-white/80" role="img" aria-label="相機取景框" />
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p className="min-h-5 text-sm" role="status">{cap}</p>
        <button type="button" className="inline-flex min-h-11 items-center gap-1 rounded-full bg-white/15 px-4 active:opacity-70" data-action="cancel-pair" aria-label="取消配對，回到上一頁" onClick={() => { stopRef.current(); latest.current.onCancel(); }}><X aria-hidden="true" />取消</button>
      </div>
    </div>
  );
}
```

4. Run them and watch them pass:

```
cd station-ui && npx vitest run src/lib/scan.test.ts src/components/MobileMedia.test.tsx
cd station-ui && npm run check
cd station-ui && npm test
```

5. Commit：`git add station-ui/src/lib/scan.ts station-ui/src/lib/scan.test.ts station-ui/src/components/MobileMedia.tsx station-ui/src/components/MobileMedia.test.tsx`，訊息 `feat(station-ui): mobile ScanQr with BarcodeDetector and jsQR`。

## Coverage

| promise | task |
|---|---|
| F10 — guest — 手機回 gate — /m 首頁 — /m (new React，phone) — gate 卡 — sheet 送出後卡片標「已送出」，`data-action="open-gate"` | Task 2、Task 3（/m 的輸入框與配對掃描；gate 卡、sheet 與 `open-gate` 是 K1 的 `Mobile`） |
| 舊 /m 的上傳、附檔、語音、掃 QR 照舊版搬進 F10。 | Task 1（上傳 `POST /phone/upload`、`GET /phone/img` 的網址與 `[圖片]` 行）、Task 2（附檔、語音）、Task 3（掃 QR） |
