// station-ui/src/components/Board.tsx — gate 整頁的白板（mockup-F11 board-pane；舊版 assets/station/board-edit.js）。
// 工具列只放 選取、標記給 AI、復原 與「更多工具」選單（新增節點、新增連線、刪除、排版方向；排版方向再開 4 項）。
// 每次寫入都寫進 .board、在改動清單多一列；onChange 收到的是還沒送出、沒撤回的列。
// 深色下 Chartroom 的節點顏色寫死，所以畫布放進內縮 16px、底色約 #e1e1e1 的框（Board.css）。
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import { Check, ChevronDown, ChevronRight, CircleCheck, Ellipsis, Lock, MessageSquareDot, MousePointer2, Pencil, Scan, Spline, SquarePlus } from 'lucide-react';
import { Trash2, TriangleAlert, Undo2, Workflow, ZoomIn, ZoomOut } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DIRS, DIR_NAME, KEY_TOOL, boxOfSvg, cleanPath, fileOf, fitView, headShift, lastLive, merge, newId, opFor, panBy, pctOf } from '@/lib/board';
import { postBoard, readBoard, startView, stationNonce, stepZoom, textFor, toChanges, zoomAt } from '@/lib/board';
import type { BoardChange, BoardState, Edit, Tool, VB } from '@/lib/board';
import './Board.css';

export type { BoardChange } from '@/lib/board';

const NAME: Record<Tool, string> = { select: '選取', 'add-node': '新增節點', 'add-edge': '新增連線', mark: '標記給 AI' };
const KEY: Record<Tool, string> = { select: 'V', 'add-node': 'N', 'add-edge': 'E', mark: 'M' };
const HINT: Record<Tool, string> = { select: '拖節點移動，雙擊改名；拖空白處平移', 'add-node': '點空白處放一個節點；拖空白處仍是平移',
  'add-edge': '先點起點的節點，再點終點的節點', mark: '點一個節點，寫下要 AI 看什麼；標記會寫進答案' };
// 螢幕寬 520px 以下時，滑鼠提示隱藏、顯示這句往右滑的提示（不看板子多寬）；
// 比框還寬的板子以 86% 打開，靠左，右邊在框外。
const TOUCH = <span className="bd-hint-touch">，往右滑看更多</span>;
// 圖例的線與記號：[名字, 意思, 32×24 的圖]
const MARKS = [
  ['實線', '往下一步', '<path d="M2 12h28" stroke="currentColor" stroke-width="1.5"/>'],
  ['虛線', '繞回前面重做，或跳過一段的路', '<path d="M2 12h28" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4"/>'],
  ['› 記號', '這個節點有細節圖；點它，或選取後按 Enter', '<circle cx="16" cy="12" r="9" fill="currentColor"/><path d="M14 8l4 4-4 4" fill="none" stroke="var(--background)" stroke-width="2"/>'],
];
type Editor = { kind: 'rename' | 'mark'; id: string; value: string; old: string; rest: string[]; edge: boolean };
type Box = { x: number; y: number; w: number; h: number };
type Gesture = { kind: 'pan' | 'drag'; x0: number; y0: number; vb: VB; dx: number; dy: number; moved: boolean; g?: Element; box?: Box; was?: string | null };

// 節點形狀在 SVG 自己單位裡的框，穿過群組上的 transform（board-edit.js:450-460）；沒有 getBBox 時不拖。
function boxOf(g: Element): Box | null {
  const s = (g.querySelector('.cr-shape, .cr-frame') ?? g) as SVGGraphicsElement;
  if (typeof s.getBBox !== 'function') return null;
  const b = s.getBBox(), sm = s.getScreenCTM?.(), vm = s.ownerSVGElement?.getScreenCTM?.();
  if (!sm || !vm) return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
  const m = vm.inverse().multiply(sm), x = m.a * b.x + m.c * b.y + m.e, y = m.b * b.x + m.d * b.y + m.f;
  const x2 = m.a * (b.x + b.width) + m.c * (b.y + b.height) + m.e, y2 = m.b * (b.x + b.width) + m.d * (b.y + b.height) + m.f;
  return { x: Math.round(x), y: Math.round(y), w: Math.round(x2 - x), h: Math.round(y2 - y) };
}
// .board 裡節點的 x/y 相對於它的 frame，SVG 是平的：找包住它的最小 frame（board-edit.js:461-470）。
function frameOf(svg: Element, b: Box): Box {
  let best: Box | null = null;
  for (const f of Array.from(svg.querySelectorAll('[data-type="frame"]'))) {
    const r = boxOf(f);
    if (r && r.x <= b.x && r.y <= b.y && r.x + r.w >= b.x + b.w && r.y + r.h >= b.y + b.h && (!best || r.w * r.h < best.w * best.h)) best = r;
  }
  return best ?? { x: 0, y: 0, w: 0, h: 0 };
}
const labels = (el: Element) => Array.from(el.querySelectorAll('text.cr-label')).map((t) => (t.textContent ?? '').trim());

export function Board({ src, readOnly, onChange }: { src: string; readOnly: boolean; onChange(changes: BoardChange[]): void }) {
  const [st, setSt] = useState<BoardState | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>('select');
  const [sel, setSel] = useState<string | null>(null), [from, setFrom] = useState<string | null>(null); // 選取的節點、連線的起點
  const [cat, setCat] = useState('service'), [loop, setLoop] = useState(false); // 新節點的類別、新連線畫成回圈
  const [path, setPath] = useState<string[]>([]);
  const [vb, setVb] = useState<VB | null | undefined>(undefined); // undefined：這個視圖還沒看過
  const [menu, setMenu] = useState<null | 'more' | 'dir'>(null), [ed, setEd] = useState<Editor | null>(null);
  const viewRef = useRef<HTMLDivElement>(null), canvasRef = useRef<HTMLDivElement>(null), moreRef = useRef<HTMLDivElement>(null);
  const said = useRef(onChange), gest = useRef<Gesture | null>(null), swallow = useRef(false);
  said.current = onChange;

  useEffect(() => {
    let live = true;
    readBoard(src).then((r) => {
      if (!live) return;
      if (r.ok) { setSt(r.data); setErr(null); } else setErr('讀不到白板：' + r.why);
    });
    return () => { live = false; };
  }, [src, readOnly]);
  useEffect(() => { if (st) said.current(toChanges(st.changes)); }, [st]);

  const on = Boolean(st?.editable) && !readOnly;
  const views = st?.views ?? [];
  const p = cleanPath(path, st);
  const view = views.find((v) => v.id === p[p.length - 1]) ?? null;
  const svg = view?.svg ?? st?.svg ?? '';
  const base = boxOfSvg(svg);
  const here = view?.id ?? st?.root ?? '';
  const live = st ? toChanges(st.changes).length : 0;
  const dirNow = view?.dir ?? st?.dir ?? 'LR';
  const rect = () => canvasRef.current?.getBoundingClientRect() ?? { left: 0, top: 0, width: 0, height: 0 };
  const cur = () => vb ?? fitView(base, rect());
  const at = (cx: number, cy: number) => { const r = rect(), c = cur(); return { x: Math.round(c.x + (cx - r.left) / c.s), y: Math.round(c.y + (cy - r.top) / c.s) }; };

  // 每次畫完：套上 viewBox、泳道標題的位移、選取的節點。React 只在 svg 字串變了才換掉內容。
  useLayoutEffect(() => {
    const el = canvasRef.current?.querySelector('svg');
    if (!el) return;
    const r = rect();
    if (vb === undefined && r.width > 0 && r.height > 0) setVb(startView(base, r));
    const v = vb ?? null;
    el.setAttribute('viewBox', (v ? [v.x, v.y, v.w, v.h] : base).join(' '));
    if (v) el.setAttribute('preserveAspectRatio', 'xMinYMin meet'); else el.removeAttribute('preserveAspectRatio');
    el.querySelectorAll('[data-lane-head]').forEach((h) => {
      const s = h.getAttribute('data-stick') ?? '', d = headShift(s, Number(h.getAttribute('data-at')), Number(h.getAttribute('data-max')), v);
      if (d) h.setAttribute('transform', s === 'x' ? `translate(${d} 0)` : `translate(0 ${d})`); else h.removeAttribute('transform');
    });
    el.querySelectorAll('[data-id]').forEach((x) => { const id = x.getAttribute('data-id'); x.toggleAttribute('data-bd-on', Boolean(id) && (id === sel || id === from)); });
  });
  useEffect(() => {
    if (!menu) return;
    const off = (e: Event) => { if (!moreRef.current?.contains(e.target as Node)) setMenu(null); };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [menu]);
  // React 的 onWheel 是 passive，攔不住 Ctrl+滾輪（觸控板捏合也是這個）的頁面縮放，所以自己掛。
  const wheel = useRef<(e: WheelEvent) => void>(() => {});
  wheel.current = (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const r = rect(), c = cur();
    setVb(zoomAt(c, c.s * Math.exp(-e.deltaY * 0.002), e.clientX - r.left, e.clientY - r.top));
  };
  useEffect(() => {
    const v = viewRef.current, h = (e: WheelEvent) => wheel.current(e);
    v?.addEventListener('wheel', h, { passive: false });
    return () => v?.removeEventListener('wheel', h);
  }, []);

  // 沒有 nonce 照送，伺服端只會回一個跟原因無關的拒絕：先在這裡說清楚。
  const send = async (fields: Record<string, string>) => {
    const nonce = await stationNonce();
    if (!nonce) { setErr('讀不到 station 的通行碼，改動沒有寫進去；重新整理頁面再試'); return false; }
    const r = await postBoard(src, fields, nonce);
    if (r.ok) { setSt((prev) => merge(prev, r.data)); setErr(null); } else setErr(r.status === 0 ? '連不到 station，改動沒有寫進去' : '沒有寫進去：' + r.why);
    return r.ok;
  };
  const edit = (e: Edit, was?: string) => send({ op: 'edit', batch: JSON.stringify(opFor(e)), text: textFor(e, was) });
  const go = (next: string[]) => { setPath(next); setVb(undefined); setSel(null); setFrom(null); setEd(null); viewRef.current?.focus(); };
  const open = (to: string) => go([...p, to]);
  const pick = (t: Tool) => { setTool(t); setFrom(null); setMenu(null); setEd(t === 'mark' && sel ? { kind: 'mark', id: sel, value: '', old: '', rest: [], edge: false } : null); };
  const undo = () => { const i = st ? lastLive(st.changes) : -1; if (on && i >= 0) void send({ op: 'drop', at: String(i) }); };
  const del = () => { if (on && sel) { const id = sel; setSel(null); setMenu(null); void edit({ t: 'delete', id }); } };
  const setDir = (d: string) => { setMenu(null); if (on && here && d !== dirNow) void edit({ t: 'dir', id: here, dir: d }); };
  const zoom = (z: 'in' | 'out' | 'one' | 'fit') => {
    const r = rect(), c = cur();
    if (z === 'fit') setVb(null);
    else if (z === 'one') setVb(zoomAt(c, 1, r.width / 2, r.height / 2));
    else setVb(stepZoom(c, z === 'in' ? 1 : -1, r.width, r.height));
  };
  // 寫不進去時編輯框留著，打的字還在。
  const save = async () => {
    if (!ed) return;
    const v = ed.value.trim();
    if (!v || (ed.kind === 'rename' && v === ed.old)) return setEd(null);
    const ok = ed.kind === 'mark'
      ? await send({ op: 'mark', target: ed.id, note: v })
      : await edit({ t: 'rename', id: ed.id, label: [v, ...ed.rest].join('\n'), edge: ed.edge }, [ed.old, ...ed.rest].join('\n'));
    if (ok) setEd(null);
  };

  const onClick = (e: MouseEvent) => {
    if (swallow.current) { swallow.current = false; return; }
    const t = e.target as Element, to = t.closest('[data-badge]')?.getAttribute('data-view');
    if (to) return open(to); // › 在每個工具、唯讀時都能進細節圖
    if (!on || !st) return;
    const g = t.closest('[data-type="node"]'), id = g?.getAttribute('data-id') ?? null;
    if (tool === 'add-node') { if (!g) void edit({ t: 'add-node', id: newId('n', st), view: here, cat, ...at(e.clientX, e.clientY) }); return; }
    if (!id) { if (tool === 'select') setSel(null); return; }
    if (tool === 'add-edge') {
      if (!from) { setSel(id); setFrom(id); } else if (id !== from) { setFrom(null); void edit({ t: 'add-edge', id: newId('e', st), view: here, from, to: id, loop }); }
      return;
    }
    setSel(id);
    if (tool === 'mark') setEd({ kind: 'mark', id, value: '', old: '', rest: [], edge: false });
  };
  const onDouble = (e: MouseEvent) => {
    if (!on) return;
    const t = e.target as Element, g = t.closest('[data-type="node"]');
    if (g) { const ls = labels(g); return setEd({ kind: 'rename', id: g.getAttribute('data-id') ?? '', value: ls[0] ?? '', old: ls[0] ?? '', rest: ls.slice(1), edge: false }); }
    // 連線的字畫在自己的 data-label-for 群組裡，不在線上。
    const lab = t.closest('[data-label-for]'), id = lab?.getAttribute('data-label-for') ?? t.closest('[data-type="edge"]')?.getAttribute('data-id');
    if (!id) return;
    const pill = lab ?? Array.from(canvasRef.current?.querySelectorAll('[data-label-for]') ?? []).find((x) => x.getAttribute('data-label-for') === id);
    const ls = pill ? labels(pill) : [];
    setEd({ kind: 'rename', id, value: ls[0] ?? '', old: ls[0] ?? '', rest: ls.slice(1), edge: true });
  };
  // 空白處拖曳平移（每個工具都行），選取工具下拖節點移動。
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    swallow.current = false;
    const t = e.target as Element, g = t.closest('[data-type="node"]'), c = cur();
    if (e.button || ed || gest.current || t.closest('[data-badge]')) return; // 第二根手指不另起手勢
    const box = g && on && tool === 'select' ? boxOf(g) : null;
    if (g && box) gest.current = { kind: 'drag', x0: e.clientX, y0: e.clientY, vb: c, dx: 0, dy: 0, moved: false, g, box, was: g.getAttribute('transform') };
    else if (!g) gest.current = { kind: 'pan', x0: e.clientX, y0: e.clientY, vb: c, dx: 0, dy: 0, moved: false };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const k = gest.current;
    if (!k) return;
    const dx = e.clientX - k.x0, dy = e.clientY - k.y0;
    if (!k.moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    if (!k.moved) e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(k, { moved: true, dx, dy });
    if (k.kind === 'pan') setVb(panBy(k.vb, dx, dy));
    else k.g?.setAttribute('transform', `translate(${dx / k.vb.s} ${dy / k.vb.s})` + (k.was ? ' ' + k.was : ''));
  };
  const undrag = (k: Gesture) => { if (k.was) k.g?.setAttribute('transform', k.was); else k.g?.removeAttribute('transform'); };
  const onUp = () => {
    const k = gest.current;
    gest.current = null;
    if (!k || !k.moved) return;
    swallow.current = true;
    if (k.kind !== 'drag' || !k.g || !k.box) return;
    const f = frameOf(k.g.closest('svg') ?? k.g, k.box);
    void edit({ t: 'move', id: k.g.getAttribute('data-id') ?? '', x: Math.round(k.box.x + k.dx / k.vb.s - f.x), y: Math.round(k.box.y + k.dy / k.vb.s - f.y), w: k.box.w, h: k.box.h })
      .then((ok) => { if (!ok) undrag(k); });
  };
  const onCancel = () => { if (gest.current?.kind === 'drag') undrag(gest.current); gest.current = null; };
  // 白板有焦點時：+ − 0 與方向鍵管視圖；V N E M 換工具；Delete、Ctrl+Z；Enter 開 ›，Esc 回上一層。
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const t = e.target as Element, low = e.key.toLowerCase(), d = 40;
    if (e.key === 'Enter') {
      const mine = sel ? Array.from(e.currentTarget.querySelectorAll('[data-badge]')).find((x) => x.getAttribute('data-badge') === sel) : null;
      const to = t.closest('[data-badge]')?.getAttribute('data-view') ?? (t === e.currentTarget ? mine?.getAttribute('data-view') : null);
      if (to) { e.preventDefault(); open(to); }
      return;
    }
    if (t !== e.currentTarget) return;
    if (e.key === 'Escape' && p.length > 1) go(p.slice(0, -1));
    else if (e.key === '+' || e.key === '=') zoom('in');
    else if (e.key === '-') zoom('out');
    else if (e.key === '0') zoom('fit');
    else if (e.key.startsWith('Arrow')) setVb(panBy(cur(), e.key === 'ArrowLeft' ? d : e.key === 'ArrowRight' ? -d : 0, e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0));
    else if ((e.ctrlKey || e.metaKey) && low === 'z') undo();
    else if (e.key === 'Delete' || e.key === 'Backspace') del();
    else if (!e.ctrlKey && !e.metaKey && !e.altKey && KEY_TOOL[low] && on) pick(KEY_TOOL[low]);
    else return;
    e.preventDefault();
  };

  const tb = (t: Tool, Icon: LucideIcon) => (
    <Button type="button" variant="ghost" size="sm" className="bd-tool" data-action="board-tool" data-tool={t} aria-pressed={tool === t} title={NAME[t] + '（' + KEY[t] + '）'} disabled={!on} onClick={() => pick(t)}><Icon aria-hidden="true" />{NAME[t]}</Button>);
  const inMenu = tool === 'add-node' || tool === 'add-edge';
  const nameOf = (id: string) => (id === st?.root ? '總覽' : views.find((v) => v.id === id)?.title ?? id);
  const probs = st?.check?.problems ?? [];
  return (
    <section data-block="board-pane" className="bd" aria-labelledby="bd-h">
      <header className="bd-head">
        <h2 id="bd-h" className="bd-h2">白板</h2>
        <code className="bd-file">{fileOf(src)}</code>
        <span className="bd-edit" data-on={on ? '' : undefined} role="status">
          {on ? <Pencil aria-hidden="true" /> : <Lock aria-hidden="true" />}{on ? 'session 停在關卡，可以改圖' : '唯讀：session 不在關卡'}
        </span>
      </header>
      <div data-block="board-toolbar" role="toolbar" aria-label="白板編輯" className="bd-toolbar">
        {tb('select', MousePointer2)}
        {tb('mark', MessageSquareDot)}
        <Button type="button" variant="ghost" size="sm" className="bd-tool" data-action="board-undo" title="復原（Ctrl+Z）" aria-label={live ? `復原，還有 ${live} 個改動` : '復原'}
          disabled={!on || !live} onClick={undo}><Undo2 aria-hidden="true" />復原{live > 0 && <span className="bd-n">{live}</span>}</Button>
        <div className="bd-more" ref={moreRef} onKeyDown={(e) => { if (e.key === 'Escape' && menu) { e.stopPropagation(); setMenu(null); } }}>
          <Button type="button" variant="ghost" size="sm" className="bd-tool" data-action="board-more" aria-haspopup="menu" aria-expanded={menu !== null} aria-pressed={inMenu || undefined}
            onClick={() => setMenu(menu ? null : 'more')}><Ellipsis aria-hidden="true" />{inMenu ? '更多：' + NAME[tool] : '更多工具'}<ChevronDown aria-hidden="true" /></Button>
          {menu && (
            <div role="menu" aria-label="更多白板工具" className="bd-menu">
              <Button type="button" role="menuitem" variant="ghost" size="sm" className="bd-mi" data-action="board-tool" data-tool="add-node" title="新增節點（N）" disabled={!on} onClick={() => pick('add-node')}><SquarePlus aria-hidden="true" />新增節點</Button>
              <Button type="button" role="menuitem" variant="ghost" size="sm" className="bd-mi" data-action="board-tool" data-tool="add-edge" title="新增連線（E）" disabled={!on} onClick={() => pick('add-edge')}><Spline aria-hidden="true" />新增連線</Button>
              <Button type="button" role="menuitem" variant="ghost" size="sm" className="bd-mi" data-action="board-delete" title="刪除（Delete）" disabled={!on || !sel} onClick={del}><Trash2 aria-hidden="true" />{sel ? <>刪除 <code>{sel}</code></> : '刪除選取的節點'}</Button>
              <Button type="button" role="menuitem" variant="ghost" size="sm" className="bd-mi" data-action="board-dir-menu" aria-haspopup="menu" aria-expanded={menu === 'dir'} disabled={!on}
                onClick={() => setMenu(menu === 'dir' ? 'more' : 'dir')}><Workflow aria-hidden="true" />排版方向：{DIR_NAME[dirNow]}<ChevronRight aria-hidden="true" /></Button>
              {menu === 'dir' && (
                <div role="menu" aria-label="排版方向" className="bd-menu bd-sub">{DIRS.map((d) => (
                  <Button key={d} type="button" role="menuitemradio" aria-checked={d === dirNow} variant="ghost" size="sm" className="bd-mi" data-action="board-dir" data-dir={d} disabled={!on}
                    onClick={() => setDir(d)}><Check className={d === dirNow ? '' : 'invisible'} aria-hidden="true" />{DIR_NAME[d]}</Button>))}</div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="bd-hint-row">
        {ed ? (
          <form data-block="board-editor" className="bd-editor" onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <label htmlFor="bd-ed">{ed.kind === 'mark' ? `標記 ${ed.id} 給 AI` : ed.edge ? `連線 ${ed.id} 的文字` : `改名 ${ed.id}`}</label>
            <input id="bd-ed" autoFocus value={ed.value} placeholder={ed.kind === 'mark' ? '要 AI 看什麼' : ed.edge ? '連線上的文字' : '節點名稱'}
              onChange={(e) => { const value = e.target.value; setEd((x) => x && { ...x, value }); }}
              onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); setEd(null); viewRef.current?.focus(); } }} />
            <span className="bd-keys">Enter 存檔 · Esc 取消</span>
          </form>
        ) : (
          <p className="bd-hint" role="status">{on ? <><b>{NAME[tool]}</b><span>{HINT[tool]}{tool === 'select' && <><span className="bd-hint-mouse">，Ctrl+滾輪縮放</span>{TOUCH}</>}</span></> : <span>關卡停下時才能改圖；現在可以平移、縮放、進細節圖{TOUCH}</span>}</p>
        )}
        {on && tool === 'add-node' && st && st.categories.length > 0 && (<><label className="bd-keys" htmlFor="bd-cat">類別</label>
          <select id="bd-cat" className="bd-select" value={cat} onChange={(e) => setCat(e.target.value)}>{st.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></>)}
        {on && tool === 'add-edge' && <Button type="button" variant="ghost" size="sm" className="bd-tool" data-action="board-loop" aria-pressed={loop} title="新連線畫成虛線，接回前面的步驟" onClick={() => setLoop(!loop)}>回圈（虛線）</Button>}
      </div>
      {err && <p role="alert" className="bd-err">{err}</p>}
      {st?.viewsError && <p role="alert" className="bd-err">細節圖畫不出來：{st.viewsError}</p>}
      {!st && !err && <p role="status" className="bd-hint">讀取白板中…</p>}
      <div className="bd-viewbar">
        <nav data-block="board-crumbs" aria-label="白板的視圖" className="bd-crumbs">
          <ol className="bd-crumb-list">
            {p.map((id, i) => (
              <li key={id}>{i > 0 && <ChevronRight className="bd-crumb-sep" aria-hidden="true" />}
                {i === p.length - 1 ? <span aria-current="page" className="bd-here">{nameOf(id)}</span>
                  : <button type="button" data-action="board-view" data-view={id} className="bd-crumb" onClick={() => go(p.slice(0, i + 1))}>{nameOf(id)}</button>}</li>
            ))}
          </ol>
          {view && (
            <span className="bd-counts" dir="auto">
              {view.id === st?.root && <span className="bd-vtitle" title={view.title}>{view.title}</span>}
              <span><b>{view.nodes}</b> 個節點</span>
              {view.lanes > 0 && <span><b>{view.lanes}</b> 條泳道</span>}
              {view.forks > 0 && <span><b>{view.forks}</b> 個分岔條</span>}
              {view.details > 0 && <span><b>{view.details}</b> 個細節圖</span>}
              <span>{p.length > 1 ? 'Esc 回上一層' : '選 › 按 Enter 打開'}</span>
            </span>
          )}
          {views.length > 1 && (
            <><label className="sr-only" htmlFor="bd-jump">跳到另一個視圖</label>
              <select id="bd-jump" className="bd-select" data-action="board-jump" value={here}
                onChange={(e) => go(e.target.value === st?.root ? [e.target.value] : [st?.root ?? '', e.target.value])}>
                {views.map((v) => <option key={v.id} value={v.id}>{nameOf(v.id) + ' · ' + v.nodes}</option>)}
              </select></>
          )}
        </nav>
        <div data-block="board-zoom" role="group" aria-label="縮放" className="bd-zoom">
          <Button type="button" variant="ghost" size="sm" data-action="board-zoom" data-z="out" aria-label="縮小（−）" title="縮小（−）" onClick={() => zoom('out')}><ZoomOut aria-hidden="true" /></Button>
          <Button type="button" variant="ghost" size="sm" className="bd-pct" data-action="board-zoom" data-z="one" title="回到 100%"
            aria-label={vb ? `目前 ${pctOf(vb)}，回到 100%` : '目前依寬度縮放，回到 100%'} onClick={() => zoom('one')}>{pctOf(vb)}</Button>
          <Button type="button" variant="ghost" size="sm" data-action="board-zoom" data-z="in" aria-label="放大（+）" title="放大（+）" onClick={() => zoom('in')}><ZoomIn aria-hidden="true" /></Button>
          <Button type="button" variant="ghost" size="sm" data-action="board-zoom" data-z="fit" title="符合畫面（0）" aria-pressed={!vb} onClick={() => zoom('fit')}><Scan aria-hidden="true" />符合畫面</Button>
        </div>
      </div>
      <div ref={viewRef} data-block="board" className="bd-view" tabIndex={0} data-tool={tool} aria-label="白板：方向鍵平移，+ 與 − 縮放，0 符合畫面"
        onClick={onClick} onDoubleClick={onDouble} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel} onKeyDown={onKey}>
        <div ref={canvasRef} className="bd-canvas" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      {st?.check && (
        <div data-block="board-check" className="bd-check" data-ok={probs.length ? undefined : ''} role="status">
          <p className="bd-check-h">{probs.length ? <TriangleAlert aria-hidden="true" /> : <CircleCheck aria-hidden="true" />}
            <span>檢查：<b>{probs.length}</b> 個問題{probs.length ? (st.check.ok ? '，都是警告，圖照樣畫得出來' : '，有錯誤，先照修法改 .board') : ''}</span></p>
          {probs.length > 0 && (
            <ul className="bd-probs">{probs.map((q, i) => (
              <li key={i}><span><code>{q.code}</code>{q.id && <b> {q.id}</b>}{q.line ? <span className="bd-muted"> 第 {q.line} 行</span> : null}</span>
                <span className="bd-prob-m" dir="auto">{q.message}{q.fix && <span className="bd-muted"> 修法：{q.fix}</span>}</span></li>
            ))}</ul>
          )}
        </div>
      )}
      {view?.legend && (
        <details data-block="board-legend" className="bd-legend">
          <summary className="bd-sum"><ChevronRight className="bd-sum-chev" aria-hidden="true" />圖例
            <span className="bd-muted">這個視圖用到 <b>{view.legend.rows.filter((r) => r.n).length}</b> 種類別</span></summary>
          <ul className="bd-lg">
            {view.legend.rows.map((r) => (
              <li key={r.id} className={r.n ? '' : 'bd-lg-zero'}>
                <svg viewBox="0 0 24 24" className="bd-lg-chip" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="5" fill={r.tint} stroke={r.color} />
                  <g transform="translate(5 5) scale(0.58)" fill="none" stroke={r.color} strokeWidth="2" dangerouslySetInnerHTML={{ __html: r.glyph ?? '' }} /></svg>
                <span className="bd-lg-name">{r.name} <code>fk:{r.id}</code></span><span className="bd-lg-n">{r.n}</span><span className="bd-lg-d">{r.def}</span>
              </li>
            ))}
            {MARKS.map(([n, d, shape]) => (
              <li key={n}><svg viewBox="0 0 32 24" className="bd-lg-chip" aria-hidden="true" dangerouslySetInnerHTML={{ __html: shape }} />
                <span className="bd-lg-name">{n}</span><span className="bd-lg-n" /><span className="bd-lg-d">{d}</span></li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
