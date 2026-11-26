// station-ui/src/lib/board.ts — gate 整頁白板的資料與純函式（L2 組）。
// 讀：GET <src>（/station/board/<id>/<name>.json，scripts/station.js:921-946）回 BoardState；
// 寫：POST 同一網址去掉 .json，op=edit|mark|drop，帶 nonce（scripts/station.js:587）。
// 改動列的 kind 是 lib/board-edit.js:87、92 寫的 'edit' 或 'mark'；batch 照 assets/station/board-edit.js:364 opFor。
export type BoardChange = { node: string; kind: string; text: string };
export type Tool = 'select' | 'add-node' | 'add-edge' | 'mark';
export type Op = { op: string; id?: string; f?: Record<string, unknown>; rec?: Record<string, unknown> };
export type RawChange = { at: number; kind: string; text: string; target: string | null; inverse: { ops?: Op[] } | null; sent: boolean; dropped: boolean };
export type Problem = { code: string; id: string | null; line: number | null; message: string; fix: string; level: string };
export type LegendRow = { id: string; name: string; def: string; color: string; tint: string; glyph?: string; n: number };
export type View = { id: string; title: string; dir: string; nodes: number; lanes: number; forks: number; details: number; legend: { rows: LegendRow[] } | null; svg: string };
export type BoardState = {
  svg: string | null; check: { ok: boolean; problems: Problem[] } | null; changes: RawChange[]; editable: boolean;
  root: string | null; dir: string; categories: { id: string; name: string }[]; views: View[] | null;
  viewsError: string | null;
};
export type Res<T> = { ok: true; data: T } | { ok: false; status: number; why: string };
export type VB = { x: number; y: number; w: number; h: number; s: number };
export type Edit =
  | { t: 'rename'; id: string; label: string; edge?: boolean } | { t: 'move'; id: string; x: number; y: number; w: number; h: number }
  | { t: 'delete'; id: string } | { t: 'dir'; id: string; dir: string } | { t: 'add-node'; id: string; view: string; cat: string; x: number; y: number }
  | { t: 'add-edge'; id: string; view: string; from: string; to: string; loop: boolean };

// Chartroom 排 LR 與 TB，另外兩個是它們的鏡像（lib/diagram/flip.js）。
export const DIRS = ['LR', 'RL', 'TB', 'BT'];
export const DIR_NAME: Record<string, string> = { LR: '由左往右', RL: '由右往左', TB: '由上往下', BT: '由下往上' };
export const KEY_TOOL: Record<string, Tool> = { v: 'select', n: 'add-node', e: 'add-edge', m: 'mark' };

// 已送出（上一個 gate 就給了 agent）或已撤回的列是歷史，不是這個 gate 的改動。
const isLive = (c: RawChange) => !c.dropped && !c.sent;
// 標記有 target；改動的節點從反向 batch 讀：set/del 的 id，或 add 的 rec.node / rec.edge。
function nodeOf(c: RawChange): string {
  if (c.target) return c.target;
  const op = c.inverse?.ops?.[0], rec = op?.rec ?? {};
  return String(op?.id ?? rec.node ?? rec.edge ?? '');
}
export const toChanges = (list: RawChange[]): BoardChange[] => list.filter(isLive).map((c) => ({ node: nodeOf(c), kind: c.kind, text: c.text }));
export function lastLive(list: RawChange[]): number {
  for (let i = list.length - 1; i >= 0; i--) if (isLive(list[i])) return i;
  return -1;
}

export function opFor(e: Edit): { ops: Op[] } {
  switch (e.t) {
    case 'rename': return { ops: [{ op: 'set', id: e.id, f: { label: e.label } }] };
    case 'move': return { ops: [{ op: 'set', id: e.id, f: { x: e.x, y: e.y, w: e.w, h: e.h } }] };
    case 'delete': return { ops: [{ op: 'del', id: e.id }] };
    case 'dir': return { ops: [{ op: 'set', id: e.id, f: { dir: e.dir === 'TB' || e.dir === 'BT' ? 'TB' : 'LR', flip: e.dir === 'RL' || e.dir === 'BT' } }] };
    case 'add-node': return { ops: [{ op: 'add', rec: { node: e.id, in: e.view, label: '新節點', icon: 'fk:' + e.cat, x: e.x, y: e.y, w: 160, h: 64 } }] };
    case 'add-edge': return { ops: [{ op: 'add', rec: { edge: e.id, in: e.view, from: e.from, to: e.to, arrow: 'end', ...(e.loop ? { dash: true } : {}) } }] };
  }
}
export function textFor(e: Edit, was = ''): string {
  switch (e.t) {
    case 'rename': return (e.edge ? '改連線 ' + e.id + ' 文字：' : '改名 ' + e.id + '：') + was + ' → ' + e.label;
    case 'move': return '移動 ' + e.id;
    case 'delete': return '刪除 ' + e.id;
    case 'dir': return '排版改成' + (DIR_NAME[e.dir] ?? e.dir);
    case 'add-node': return '新增節點 ' + e.id;
    case 'add-edge': return (e.loop ? '新增回圈 ' : '新增連線 ') + e.from + ' → ' + e.to;
  }
}
// id 是整張 board 共用的：看每個視圖的圖，不只畫面上這一個。
export function newId(prefix: string, st: BoardState): string {
  const all = (st.views ?? []).map((v) => v.svg).join('') + (st.svg ?? '');
  for (let n = 1; ; n++) if (!all.includes('data-id="' + prefix + n + '"')) return prefix + n;
}
// 從根到畫面上這個視圖的路徑；board 已經沒有的視圖丟掉，空的回到根。
export function cleanPath(path: string[], st: BoardState | null): string[] {
  const ids = new Set((st?.views ?? []).map((v) => v.id)), p = path.filter((id) => ids.has(id));
  return p.length ? p : [st?.root ?? ''];
}
// 檢查有錯時 svg 是 null：留著上一張圖（board-edit.js:421-423）。
export const merge = (prev: BoardState | null, next: BoardState): BoardState =>
  ({ ...next, svg: next.svg ?? prev?.svg ?? null, views: next.views ?? prev?.views ?? null });

// 縮放：s 是每個 board 單位幾個螢幕 px。下限 67%（mockup-review.md:153），已經比它小時不再縮。
// READ：組名是 14px 的 SVG 字，14 × 0.86 = 12.04px，不低於 12px 的下限。
export const MIN = 0.67, MAX = 3, READ = 0.86;
export const STEPS = [0.67, 0.8, 1, 1.25, 1.5, 2, 3];
export function zoomAt(vb: VB, s: number, px: number, py: number): VB {
  s = Math.max(Math.min(MIN, vb.s), Math.min(MAX, s));
  const bx = vb.x + px / vb.s, by = vb.y + py / vb.s;
  return { x: bx - px / s, y: by - py / s, w: (vb.w * vb.s) / s, h: (vb.h * vb.s) / s, s };
}
export function stepZoom(vb: VB, dir: 1 | -1, w: number, h: number): VB {
  if (dir < 0 && vb.s <= MIN) return vb;
  const s = dir > 0 ? STEPS.find((x) => x > vb.s + 0.001) ?? MAX : [...STEPS].reverse().find((x) => x < vb.s - 0.001) ?? MIN;
  return zoomAt(vb, s, w / 2, h / 2);
}
// 整張圖放進框裡、置中（SVG 預設的 xMidYMid meet）；框沒有大小時當 1:1。
export function fitView(b: number[], r: { width: number; height: number }): VB {
  if (!(r.width > 0 && r.height > 0 && b[2] > 0 && b[3] > 0)) return { x: b[0] || 0, y: b[1] || 0, w: b[2] || 0, h: b[3] || 0, s: 1 };
  const s = Math.min(r.width / b[2], r.height / b[3]);
  return { x: b[0] - (r.width / s - b[2]) / 2, y: b[1] - (r.height / s - b[3]) / 2, w: r.width / s, h: r.height / s, s };
}
// 第一眼：整張圖的字還讀得到就整張（null），否則從左邊以 READ 比例開始（board-edit.js:113-122）。
export function startView(b: number[], r: { width: number; height: number }): VB | null {
  if (!(r.width > 0 && r.height > 0 && b[2] > 0 && b[3] > 0) || Math.min(r.width / b[2], r.height / b[3]) >= READ) return null;
  const w = r.width / READ, h = r.height / READ;
  return { x: w > b[2] ? b[0] - (w - b[2]) / 2 : b[0], y: h > b[3] ? b[1] - (h - b[3]) / 2 : b[1], w, h, s: READ };
}
export const panBy = (vb: VB, dx: number, dy: number): VB => ({ ...vb, x: vb.x - dx / vb.s, y: vb.y - dy / vb.s });
export const pctOf = (vb: VB | null | undefined) => (vb ? Math.round(vb.s * 100) + '%' : '依寬度');
export function boxOfSvg(svg: string): number[] {
  const m = /viewBox="([^"]*)"/.exec(svg);
  return m ? m[1].trim().split(/[\s,]+/).map(Number) : [0, 0, 0, 0];
}
// 泳道標題跟著平移貼在畫布邊上，不超過自己那條帶（board-edit.js:158-160）。
export const headShift = (stick: string, at: number, max: number, vb: VB | null) => (vb ? Math.min(max, Math.max(0, (stick === 'x' ? vb.x : vb.y) - at)) : 0);

export const postUrl = (src: string) => src.replace(/\.json$/, '');
export const fileOf = (src: string) => decodeURIComponent(postUrl(src).split('/').pop() ?? '') + '.board';
function whyOf(status: number, j: unknown, t: string): string {
  const o = j as { errors?: { message?: string; code?: string }[]; error?: string } | null;
  if (o && Array.isArray(o.errors)) return o.errors.map((e) => e.message || e.code).join('; ');
  if (o && o.error) return String(o.error);
  return String(t || status).trim().split('\n')[0].slice(0, 300);
}
async function call(url: string, init: RequestInit, fetchImpl: typeof fetch): Promise<Res<BoardState>> {
  let r: Response, t: string;
  // 連線在讀 body 時斷掉也是連不到：不收在這裡，拖過的節點會停在半路、沒有任何說明。
  try { r = await fetchImpl(url, init); t = await r.text(); } catch { return { ok: false, status: 0, why: '連不到 station' }; }
  let j: unknown = null;
  try { j = JSON.parse(t); } catch { j = null; }
  if (!r.ok || !j || typeof j !== 'object') return { ok: false, status: r.status, why: whyOf(r.status, j, t) };
  return { ok: true, data: j as BoardState };
}
export const readBoard = (src: string, fetchImpl: typeof fetch = fetch) => call(src, { cache: 'no-store' }, fetchImpl);
export const postBoard = (src: string, fields: Record<string, string>, nonce: string, fetchImpl: typeof fetch = fetch) =>
  call(postUrl(src), { method: 'POST', body: new URLSearchParams({ nonce, ...fields }) }, fetchImpl);

// station-data.js 是 `window.STATION = {…};`：取第一個 = 之後、去掉結尾 ; 再 JSON.parse。
export function nonceOf(text: string): string {
  try {
    const o = JSON.parse(text.slice(text.indexOf('=') + 1).trim().replace(/;\s*$/, ''));
    return o && typeof o.nonce === 'string' ? o.nonce : '';
  } catch { return ''; }
}
let NONCE: string | null = null;
export async function stationNonce(fetchImpl: typeof fetch = fetch): Promise<string> {
  if (NONCE !== null) return NONCE;
  try {
    const r = await fetchImpl('/station/station-data.js', { cache: 'no-store' }), n = r.ok ? nonceOf(await r.text()) : '';
    if (n) NONCE = n;
    return n;
  } catch { return ''; }
}
