// station-ui/src/lib/scan.test.ts — scan.ts 的縮圖、上傳、本文與配對碼（照舊 /m）。
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PH_EDGE, PH_Q, bodyOf, codeIn, fitEdge, focusAt, imgUrl, loadJsQr, qrReader, refusalOf, shotsOf, shrink, upload, uploadUrl, type JsQr, type XhrCtor } from './scan';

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
const SPACED = 'C:\\Users\\John Doe';

afterEach(() => vi.unstubAllGlobals());

// 假 window：createImageBitmap 解出 4000x3000，canvas 記下尺寸、底色與 toBlob 的參數。
function fakeWin(o: { decode?: 'none' | 'reject'; ctx?: boolean; out?: Blob | null } = {}) {
  const bmp = { width: 4000, height: 3000, close: vi.fn() };
  const fills: string[] = [];
  const g = { fillStyle: '', fillRect: vi.fn(() => { fills.push(g.fillStyle); }), drawImage: vi.fn() };
  const out = o.out === undefined ? new Blob(['j'], { type: 'image/jpeg' }) : o.out;
  const canvas = {
    width: 0, height: 0,
    getContext: vi.fn(() => (o.ctx === false ? null : g)),
    toBlob: vi.fn((cb: (b: Blob | null) => void, _type: string, _q: number) => cb(out)),
  };
  const win = {
    createImageBitmap: o.decode === 'none' ? undefined : vi.fn(() => (o.decode === 'reject' ? Promise.reject(new Error('bad')) : Promise.resolve(bmp))),
    document: { createElement: vi.fn(() => canvas) },
  } as unknown as Window;
  return { win, bmp, g, fills, canvas, out };
}

describe('fitEdge', () => {
  it('shrinks the long edge to PH_EDGE and never grows a small photo', () => {
    expect(fitEdge(4000, 3000)).toEqual({ w: PH_EDGE, h: 1176 });
    expect(fitEdge(800, 600)).toEqual({ w: 800, h: 600 });
  });
});

describe('shrink', () => {
  const file = new Blob(['p'], { type: 'image/png' });
  it('draws the photo at fitEdge size on white and answers a JPEG at PH_Q', async () => {
    const f = fakeWin();
    expect(await shrink(file, f.win)).toBe(f.out);
    expect([f.canvas.width, f.canvas.height]).toEqual([PH_EDGE, 1176]);
    expect(f.fills).toEqual(['#fff']);
    expect(f.g.fillRect).toHaveBeenCalledWith(0, 0, PH_EDGE, 1176);
    expect(f.g.drawImage).toHaveBeenCalledWith(f.bmp, 0, 0, PH_EDGE, 1176);
    expect(f.canvas.toBlob.mock.calls[0].slice(1)).toEqual(['image/jpeg', 0.85]);
    expect(PH_Q).toBe(0.85);
    expect(f.bmp.close).toHaveBeenCalled();
  });
  it('with no createImageBitmap it answers the file as it was', async () => {
    expect(await shrink(file, fakeWin({ decode: 'none' }).win)).toBe(file);
  });
  it('a photo the browser cannot decode goes as it was', async () => {
    expect(await shrink(file, fakeWin({ decode: 'reject' }).win)).toBe(file);
  });
  it('with no 2d context it closes the bitmap and answers the file', async () => {
    const f = fakeWin({ ctx: false });
    expect(await shrink(file, f.win)).toBe(file);
    expect(f.bmp.close).toHaveBeenCalled();
  });
  it('a canvas that gives no blob answers the file', async () => {
    expect(await shrink(file, fakeWin({ out: null }).win)).toBe(file);
  });
});

describe('uploadUrl', () => {
  it('names root, id and the type\'s extension, and the nonce only when there is one', () => {
    expect(uploadUrl(TO, 'image/jpeg')).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=jpeg');
    expect(uploadUrl({ ...TO, nonce: 'n0' }, 'image/png')).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=png&nonce=n0');
    expect(uploadUrl(TO, '')).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=png');
  });
  it('a space in the root is %20, never +', () => {
    expect(uploadUrl({ root: SPACED, id: 's1' }, 'image/png')).toBe('/phone/upload?root=C%3A%5CUsers%5CJohn%20Doe&id=s1&ext=png');
  });
  it('an extension keeps only lower-case letters and digits', () => {
    expect(uploadUrl(TO, 'image/svg+xml')).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=svgxml');
    expect(uploadUrl(TO, 'image/+')).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=png');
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
  it('a 200 is taken and a 3xx is refused', async () => {
    FakeXhr.all = [];
    const one = upload(new Blob(['x'], { type: 'image/png' }), TO, undefined, XHR);
    FakeXhr.all[0].reply(200, 'F:\\p\\3-abcdef.png\n');
    expect(await one).toEqual({ ok: true, data: 'F:\\p\\3-abcdef.png' });
    const two = upload(new Blob(['x'], { type: 'image/png' }), TO, undefined, XHR);
    FakeXhr.all[1].reply(302, 'moved\nelsewhere');
    expect(await two).toEqual({ ok: false, status: 302, why: 'moved' });
  });
  it('reports no progress it cannot compute, and needs no onProgress', async () => {
    FakeXhr.all = [];
    const prog = vi.fn();
    const one = upload(new Blob(['x'], { type: 'image/png' }), TO, prog, XHR);
    FakeXhr.all[0].upload.onprogress?.({ lengthComputable: false, loaded: 1, total: 4 });
    FakeXhr.all[0].upload.onprogress?.({ lengthComputable: true, loaded: 0, total: 0 });
    expect(prog).not.toHaveBeenCalled();
    FakeXhr.all[0].reply(201, 'a');
    await one;
    const two = upload(new Blob(['x'], { type: 'image/png' }), TO, undefined, XHR);
    expect(() => FakeXhr.all[1].upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 2 })).not.toThrow();
    FakeXhr.all[1].reply(201, 'b');
    expect(await two).toEqual({ ok: true, data: 'b' });
  });
  it('with neither XHR nor fetchImpl it uses the global XMLHttpRequest', async () => {
    FakeXhr.all = [];
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    const prog = vi.fn();
    const got = upload(new Blob(['x'], { type: 'image/png' }), TO, prog);
    expect(FakeXhr.all).toHaveLength(1);
    FakeXhr.all[0].upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 2 });
    expect(prog).toHaveBeenCalledWith(0.5);
    FakeXhr.all[0].reply(201, 'F:\\p\\4-abcdef.png\n');
    expect(await got).toEqual({ ok: true, data: 'F:\\p\\4-abcdef.png' });
  });
  it('a given XHR wins over a given fetchImpl', async () => {
    FakeXhr.all = [];
    const fetchImpl = vi.fn();
    const got = upload(new Blob(['x'], { type: 'image/png' }), TO, undefined, XHR, fetchImpl as unknown as typeof fetch);
    expect(FakeXhr.all).toHaveLength(1);
    FakeXhr.all[0].reply(201, 'c');
    expect(await got).toEqual({ ok: true, data: 'c' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it('a fetch refusal keeps its status and first line', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('image over 10 MB\nmore', { status: 413 }));
    const got = await upload(new Blob(['x'], { type: 'image/png' }), TO, undefined, undefined, fetchImpl as unknown as typeof fetch);
    expect(got).toEqual({ ok: false, status: 413, why: 'image over 10 MB' });
  });
  it('a fetch that never reaches the station is status 0', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const got = await upload(new Blob(['x'], { type: 'image/png' }), TO, undefined, undefined, fetchImpl as unknown as typeof fetch);
    expect(got).toEqual({ ok: false, status: 0, why: 'network' });
  });
  it('a reply body cut off mid-read is status 0, never a rejection', async () => {
    const r = { ok: true, status: 201, text: () => Promise.reject(new TypeError('network error')) };
    const fetchImpl = vi.fn().mockResolvedValue(r);
    const got = await upload(new Blob(['x'], { type: 'image/png' }), TO, undefined, undefined, fetchImpl as unknown as typeof fetch);
    expect(got).toEqual({ ok: false, status: 0, why: 'network' });
  });
  it('a fetchImpl without XHR posts through fetch, not the global XMLHttpRequest', async () => {
    FakeXhr.all = [];
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    const fetchImpl = vi.fn().mockResolvedValue(new Response('F:\\p\\2-012345.jpeg\n', { status: 201 }));
    const got = await upload(new Blob(['x'], { type: 'image/jpeg' }), TO, undefined, undefined, fetchImpl as unknown as typeof fetch);
    expect(got).toEqual({ ok: true, data: 'F:\\p\\2-012345.jpeg' });
    expect(fetchImpl.mock.calls[0][0]).toBe('/phone/upload?root=F%3A%5Cws&id=s1&ext=jpeg');
    expect(fetchImpl.mock.calls[0][1]).toMatchObject({ method: 'POST', headers: { 'content-type': 'image/jpeg' } });
    expect(FakeXhr.all).toHaveLength(0);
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
  it('shotsOf with no photo line answers the text untouched, whitespace and all', () => {
    expect(shotsOf('  沒有圖\n[圖片] notes.txt  \n')).toEqual({ text: '  沒有圖\n[圖片] notes.txt  \n', names: [] });
  });
  it('shotsOf trims what is left once a photo line is taken', () => {
    expect(shotsOf('  看這張  \n[圖片] 1-abcdef.png\n')).toEqual({ text: '看這張', names: ['1-abcdef.png'] });
  });
  it('imgUrl asks /phone/img for one saved photo', () => {
    expect(imgUrl('F:\\ws', 's1', '1-abcdef.png')).toBe('/phone/img?root=F%3A%5Cws&id=s1&name=1-abcdef.png');
    expect(imgUrl(SPACED, 's1', '1-abcdef.png')).toBe('/phone/img?root=C%3A%5CUsers%5CJohn%20Doe&id=s1&name=1-abcdef.png');
  });
});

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
