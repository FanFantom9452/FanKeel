// station-ui/src/lib/layout.ts — 面板放哪一邊與多寬（spec §3「面板選單」、判決 2026-11-19-station-profile-prefs.md §4）。
// 位置寫 profile 機器層 ui.panels（POST /profile，連續改動 400 ms 合併成一次；失敗退回上次存好的）；localStorage fk.panels
// 留鏡像讓第一屏不跳。寬度只存 localStorage fk.panel.<id>.w。輪詢來的 ui.panels 只在第一次收到時採用：開著的頁不被別的視窗拉著重排。
// PanelMenu 用 createElement 寫，這個檔才能留在 .ts；它的 pm-* 樣式在 components/Work.css。
import { createElement as h, useEffect, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { Check, Ellipsis } from 'lucide-react';
import { toast } from 'sonner';
import { postForm, type Got } from '@/lib/fetch';
import { PAGE_KEYS, type PageKey, type StationData } from '@/lib/route';

export type Side = 'left' | 'right' | 'bottom';
export type Place = Side | 'hidden';
export type Panels = Record<string, Place>;
export type FilesMode = 'changes' | 'flat' | 'path' | 'tree';
export type Landing = PageKey;
const MODES: FilesMode[] = ['changes', 'flat', 'path', 'tree'];

const MIRROR = 'fk.panels';
const SAVE_MS = 400;
export const W_MIN = 160;
export const W_MAX = 720;
const PLACES: Place[] = ['left', 'right', 'bottom', 'hidden'];
const LABEL: Record<Place, string> = { left: '移到左側', right: '移到右側', bottom: '移到下方', hidden: '隱藏' };

function clean(v: unknown): Panels {
  const out: Panels = {};
  if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, s] of Object.entries(v)) if (PLACES.includes(s as Place)) out[k] = s as Place;
  return out;
}
// 無痕視窗或封鎖儲存時 localStorage 會丟例外：只是下次第一屏會跳一下，寬度只記在這一頁。
function readStore(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function writeStore(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* 見上 */ }
}
function readMirror(): Panels {
  try { return clean(JSON.parse(readStore(MIRROR) || '{}')); } catch { return {}; }
}
const mirror = () => writeStore(MIRROR, JSON.stringify(panels));

let panels: Panels = readMirror();
let saved: Panels = panels;
let seeded = false;
let nonce = '';
let timer: ReturnType<typeof setTimeout> | null = null;
let post: typeof postForm = postForm;
const fallbacks = new Map<string, Side>();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));

/** 測試換掉送出的那一層，並把 store 歸零（重讀 localStorage 鏡像）。 */
export function resetLayoutForTest(fake?: typeof postForm): void {
  if (timer) clearTimeout(timer);
  timer = null; post = fake ?? postForm; panels = readMirror(); seeded = false; nonce = '';
  saved = panels;
  fallbacks.clear();
  emit();
}

/** ui.panels 寫成 POST /profile 收的字串（lib/profile.js parsePanels）；空字串是清除。 */
export const panelsText = (p: Panels): string => Object.entries(p).map(([k, s]) => k + ':' + s).join(',');

/** station-data 的 profiles.machine.values；沒有機器層是 undefined。 */
const machineValues = (data: StationData | null): Record<string, unknown> | undefined =>
  (data?.profiles as { machine?: { values?: Record<string, unknown> } } | undefined)?.machine?.values;
const valuesOf = (data: StationData | null): Record<string, unknown> => machineValues(data) ?? {};
/** 機器層的 ui.*（F0）；不認得的值退回內建。 */
export function machineUi(data: StationData | null): { panels: Panels; filesMode: FilesMode; landing: Landing } {
  const v = valuesOf(data), m = v['ui.files.mode'] as FilesMode, l = v['ui.landing'] as Landing;
  return { panels: clean(v['ui.panels']), filesMode: MODES.includes(m) ? m : 'changes', landing: PAGE_KEYS.includes(l) ? l : 'now' };
}
/** 寫一個機器層 ui.* 鍵（G 的檔案頁列法、J1 的起始頁）；不丟例外，回 postForm 的 Got。 */
export const saveUi = (key: 'ui.files.mode' | 'ui.landing', value: string, nonce: string): Promise<Got<string>> =>
  post('/profile', { nonce, scope: 'machine', key, value });

async function flush(): Promise<void> {
  const want = panels;
  const got = await post('/profile', { nonce, scope: 'machine', key: 'ui.panels', value: panelsText(want) });
  if (got.ok) return void (saved = want);
  // 送出途中又改了：那次改動自己會再送一次，這裡不退。
  if (panels !== want) return;
  panels = saved;
  mirror();
  emit();
  toast.error('面板位置沒有存起來，已退回', { description: got.why });
}
function commit(next: Panels): void {
  panels = next;
  mirror();
  emit();
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; void flush(); }, SAVE_MS);
}
// 回到預設位置就拿掉這個鍵：ui.panels 只記改過的面板。
function movePanel(id: string, to: Place | null): void {
  const next = { ...panels };
  if (to === null || to === fallbacks.get(id)) delete next[id];
  else next[id] = to;
  commit(next);
}
const placeOf = (id: string): Place => panels[id] ?? fallbacks.get(id) ?? 'right';

/** 頁元件每次拿到新資料就呼叫：記下 nonce；ui.panels 只在第一次、且沒有待送的改動時採用。 */
export function useLayoutSync(data: StationData | null): void {
  useEffect(() => {
    if (!data) return;
    if (typeof data.nonce === 'string') nonce = data.nonce;
    if (seeded) return;
    seeded = true;
    const values = machineValues(data);
    // 機器層檔讀得到卻沒有 ui.panels 是「被清掉了」：也要蓋過鏡像，不然下一次移動會把舊的整張送回去。
    // 檔壞了伺服器一樣回 values {}（lib/profile.js read 把路徑放進 unreadable），那時留著鏡像。
    const unreadable = (data.profiles as { machine?: { unreadable?: unknown } } | undefined)?.machine?.unreadable;
    if (!values || timer || (Array.isArray(unreadable) && unreadable.length > 0)) return;
    panels = saved = clean(values['ui.panels']);
    mirror();
    emit();
  }, [data]);
}

const wKey = (id: string) => 'fk.panel.' + id + '.w';
const clampW = (px: number) => Math.round(Math.min(W_MAX, Math.max(W_MIN, px)));
function readW(id: string): number | null {
  const n = Number(readStore(wKey(id)));
  return Number.isFinite(n) && n > 0 ? clampW(n) : null;
}

export function usePanel(id: string, fallback: Side): { side: Place; setSide(side: Place): void; width: number | null; setWidth(px: number): void } {
  fallbacks.set(id, fallback);
  const side = useSyncExternalStore(subscribe, () => panels[id] ?? fallback);
  const [width, setW] = useState<number | null>(() => readW(id));
  return {
    side,
    setSide: (to) => movePanel(id, to),
    width,
    setWidth: (px) => {
      const w = clampW(px);
      setW(w);
      writeStore(wKey(id), String(w));
    },
  };
}

/** 面板標題列的 ⋯（synthesis.html ③）：移到左／右／下、隱藏、放回預設位置；目前位置打勾，選了就關。 */
export function PanelMenu({ id, label }: { id: string; label?: string }): ReactNode {
  const [open, setOpen] = useState(false);
  const cur = useSyncExternalStore(subscribe, () => placeOf(id));
  const moved = useSyncExternalStore(subscribe, () => id in panels);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);
  const name = (label ?? id) + ' 面板選單';
  const pick = (f: () => void) => () => { f(); setOpen(false); };
  const gap = h('span', { className: 'pm-gap', 'aria-hidden': true });
  return h('div', { className: 'pm', 'data-block': 'panel-menu', 'data-panel': id },
    h('button', { type: 'button', className: 'pm-btn', title: name, 'aria-label': name, 'aria-haspopup': 'menu', 'aria-expanded': open, onClick: () => setOpen((o) => !o) },
      h(Ellipsis, { 'aria-hidden': true })),
    open && h('div', { role: 'menu', 'aria-label': name, className: 'pm-menu' },
      ...PLACES.map((p) => h('button', { key: p, type: 'button', role: 'menuitemradio', 'aria-checked': cur === p, className: 'pm-item', 'data-action': 'panel-' + p, onClick: pick(() => movePanel(id, p)) },
        cur === p ? h(Check, { 'aria-hidden': true }) : gap, LABEL[p])),
      h('button', { key: 'reset', type: 'button', role: 'menuitem', className: 'pm-item', 'data-action': 'panel-reset', disabled: !moved, onClick: pick(() => movePanel(id, null)) }, gap, '放回預設位置'),
      h('p', { key: 'note', className: 'pm-note' }, '位置會自動記住')));
}
