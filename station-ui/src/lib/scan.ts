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

// base: another computer's session goes through /station/peer/<machine> (lib/peers.js FORWARD passes /phone/upload on).
export type Target = { root: string; id: string; nonce?: string; base?: string };

export function uploadUrl(to: Target, type: string): string {
  const ext = (String(type || '').split('/')[1] || 'png').replace(/[^a-z0-9]/g, '') || 'png';
  const q = new URLSearchParams({ root: to.root, id: to.id, ext });
  if (to.nonce) q.set('nonce', to.nonce);
  return (to.base ?? '') + '/phone/upload?' + q.toString().replace(/\+/g, '%20');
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
// 呼叫端給了 fetchImpl 而沒給 XHR，就走 fetch：jsdom 與瀏覽器都有全域 XMLHttpRequest，不然注入的 fetch 永遠用不到。
export function upload(
  blob: Blob,
  to: Target,
  onProgress?: (f: number) => void,
  XHR?: XhrCtor,
  fetchImpl?: typeof fetch,
): Promise<Got<string>> {
  const url = uploadUrl(to, blob.type);
  const X = XHR ?? (fetchImpl ? undefined : (globalThis.XMLHttpRequest as unknown as XhrCtor | undefined));
  if (!X) {
    // 連線在讀回應本文時斷掉也是沒送到，不讓 r.text() 的拒絕漏給呼叫端。
    return (fetchImpl ?? globalThis.fetch)(url, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': blob.type }, body: blob })
      .then(async (r): Promise<Got<string>> => {
        const text = String(await r.text()).trim();
        return r.ok ? { ok: true, data: text } : { ok: false, status: r.status, why: firstLine(text) };
      })
      .catch((): Got<string> => ({ ok: false, status: 0, why: 'network' }));
  }
  return new Promise((done) => {
    const x = new X();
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
