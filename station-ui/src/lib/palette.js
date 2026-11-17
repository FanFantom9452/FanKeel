// station-ui/src/lib/palette.js — ⌘K 的五組：等你 → 執行中 → 文件 → 頁面 → 動作。cmdk 用 value 過濾，所以每個 value
// 都是唯一的；文件那組的 value 帶著伺服端命中的那段字（hit），全文搜到、標題卻不含字詞的頁不會被 cmdk 濾掉。
// tests/station-v2-palette.test.js 用 node 直接 import 這個檔，所以這裡只 import model.js，不 import 任何 .ts。
import { PAGES } from './model.js';

/**
 * @typedef {{ key: string, kind: 'gate'|'href'|'theme'|'reload', label: string, hint: string|null,
 *   value: string, id?: string, href?: string, sub?: string|null }} PaletteItem
 * @typedef {{ heading: string, items: PaletteItem[] }} PaletteGroup
 * @typedef {{ project: string, pkey: string, path: string, title: string|null, role: string, count: number,
 *   before: string, hit: string, after: string }} DocHit
 * @typedef {{ q: string, n: number, hits: DocHit[] }} DocSearch
 */

const join = (...parts) => parts.filter(Boolean).join(' ');

/** hrefOf('docs') + '?path=' + …；route.ts 是 .ts，這裡不能 import，所以寫成它的值 '#/docs'。 */
export const docHref = (path) => '#/docs?path=' + encodeURIComponent(path);

// 最近一次搜尋的命中，依 path 記著：⌘K 只帶 path 到文件頁，文件頁從這裡拿 pkey 與搜的字詞。
let lastQ = '';
const lastByPath = new Map();

/** @param {DocSearch} res */
export function rememberHits(res) {
  lastQ = res.q || '';
  lastByPath.clear();
  for (const h of res.hits || []) if (!lastByPath.has(h.path)) lastByPath.set(h.path, h);
}

/** @returns {{ hit: DocHit, q: string }|null} */
export function hitFor(path) {
  const hit = lastByPath.get(path);
  return hit ? { hit, q: lastQ } : null;
}

/**
 * GET /station/search?q= ；serve 沒回答、回非 2xx 或不是那個形狀都是 null。
 * @param {string} q @param {typeof fetch} [fetchImpl] @returns {Promise<DocSearch|null>}
 */
export async function searchDocs(q, fetchImpl = (url, opts) => fetch(url, opts)) {
  try {
    const r = await fetchImpl('/station/search?q=' + encodeURIComponent(String(q).trim()), { cache: 'no-store' });
    if (!r.ok) return null;
    const res = await r.json();
    if (!res || !Array.isArray(res.hits)) return null;
    return res;
  } catch {
    return null;
  }
}

/**
 * 打字用的搜尋：最後一個鍵之後 wait 毫秒才問，晚到的舊答案丟掉；空字串立刻交 []。
 * @param {(hits: DocHit[]) => void} onHits @param {typeof fetch} [fetchImpl] @param {number} [wait] @returns {(q: string) => void}
 */
export function docQuery(onHits, fetchImpl, wait = 200) {
  let timer = null;
  let seq = 0;
  return (q) => {
    const text = String(q || '').trim();
    const n = ++seq;
    if (timer) clearTimeout(timer);
    if (!text) return onHits([]);
    timer = setTimeout(async () => {
      const res = await searchDocs(text, fetchImpl);
      if (n !== seq) return;
      // 只記交給 onHits 的那份：晚到的舊答案若也記，hitFor 會拿到舊字詞的命中。
      if (res) rememberHits(res);
      onHits(res ? res.hits : []);
    }, wait);
  };
}

/**
 * @param {import('./model.js').WaitingCard[]|null|undefined} waiting
 * @param {import('./model.js').RunningRow[]|null|undefined} running
 * @param {DocHit[]|null|undefined} [docs] 文件搜尋的結果（docQuery 交出來的），畫前 5 筆
 * @returns {PaletteGroup[]} 空的組不列。
 */
export function paletteGroups(waiting, running, docs = []) {
  /** @type {PaletteGroup[]} */
  const groups = [
    {
      heading: '等你',
      items: (waiting || []).map((c) => ({
        key: 'w:' + c.id,
        kind: 'gate',
        id: c.id,
        label: c.question || c.task || c.id.slice(0, 8),
        // Gates at one stage ask the same question, so the session name is what tells the rows apart.
        sub: c.question ? c.task : null,
        hint: join(c.project, c.id.slice(0, 8)) || null,
        value: join('等你', c.task, c.project, c.id, c.question),
      })),
    },
    {
      heading: '執行中',
      items: (running || []).map((r) => ({
        key: 'r:' + r.id,
        kind: 'href',
        href: '/#/s/' + encodeURIComponent(r.id),
        label: r.task || '未命名的任務',
        hint: join(r.project, r.stage, r.id.slice(0, 8)) || null,
        value: join('執行中', r.task, r.project, r.id),
      })),
    },
    {
      heading: '文件',
      items: (docs || []).slice(0, 5).map((d) => ({
        key: 'd:' + d.pkey + ':' + d.path,
        kind: 'href',
        href: docHref(d.path),
        label: d.title || d.path,
        sub: d.project + ' · ' + d.path,
        hint: d.count + ' 處',
        value: join('文件', d.title, d.project, d.pkey, d.path, d.hit),
      })),
    },
    {
      heading: '頁面',
      items: PAGES.map((p) => ({
        key: 'p:' + p.key,
        kind: 'href',
        href: p.href,
        label: p.label,
        hint: null,
        value: join('頁面', p.label, p.key),
      })),
    },
    {
      heading: '動作',
      items: [
        { key: 'a:theme', kind: 'theme', label: '切換深色／淺色', hint: null, value: '動作 主題 theme 深色 淺色' },
        { key: 'a:reload', kind: 'reload', label: '現在重新讀取資料', hint: null, value: '動作 重新讀取 reload' },
      ],
    },
  ];
  return groups.filter((g) => g.items.length > 0);
}
