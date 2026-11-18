// station-ui/src/components/Docs.tsx — 文件頁 #/docs（mockup-docs.html）：要你做的事、四塊 KPI、文件｜週報兩個分頁。
// 文件分頁是搜尋・過期・閱讀三張卡並排；過期卡的看全部是 #/docs?health=1（每專案每項的矩陣）；#/docs/prose 是寫作風格寬卡。
// 週報分頁 #/docs?tab=weekly 畫 Weekly.tsx 的 WeeklyPane。資料：GET /station/search、/station/docs-health、/station/doc、/station/weekly。
// #/docs?path= 是 ⌘K 的文件項目：只帶 path，所以依序試每個專案的 pkey。
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Copy, RefreshCw, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
import { Prose } from '@/components/Prose';
import { WeeklyPane, rangeText, useWeekly, weeklyHref, weeklyUntil } from '@/components/Weekly';
import { getJson, getText } from '@/lib/fetch';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import './Docs.css';

type Hit = { project: string; pkey: string; path: string; title: string | null; role: string; count: number; before: string; hit: string; after: string };
type Found = { q: string; n: number; hits: Hit[] };
type MapCard = { pkey: string; generatedAt?: string; buckets?: { label: string; count: number }[]; plannedNotBuilt?: string[]; filing?: { index: string; rows: { bucket: string; role: string }[] } | null };
type Entry = { pkey: string | null; proj: string; path: string; line: number; q: string; why: string; role?: string; k?: string };
type Reader = { from: 'hits' | 'items' | 'stale'; at: number; list: Entry[] };
type Read = 'loading' | 'error' | { body: string } | null;

const num = (n: number | null | undefined) => Number(n || 0).toLocaleString('en-US');
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
// 實體那一支排在字詞之後：在 & 上字詞沒中，就整個吃掉 &lt; 之類，q=lt 不會切進實體裡。
const mark = (html: string, q: string) => {
  if (!q) return html;
  const re = new RegExp('(' + esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')|&(?:#\\d+|\\w+);', 'gi');
  return html.replace(/(<[^>]+>)|([^<]+)/g, (_m, tag?: string, txt?: string) => tag ?? (txt ?? '').replace(re, (m, w?: string) => (w ? '<mark class="dk-mark">' + w + '</mark>' : m)));
};
const inline = (s: string, q: string) =>
  mark(esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<span class="dk-a" title="$2">$1</span>'), q);

/** markdown → HTML 字串（先全部 esc）；每塊記得第一行，含 line 的那塊標 .hl；第一個 # 標題當 title，不畫進內文。 */
export function md(text: string, q = '', line = 0) {
  const L = text.split(/\r?\n/);
  const out: string[] = [];
  const meta: Record<string, string> = {};
  const LIST = /^\s*([-*]|\d+\.)\s+/;
  let i = 0;
  let title = '';
  if (L[0] === '---') {
    for (i = 1; i < L.length && L[i] !== '---'; i++) {
      const m = /^(\w+):\s*(.*)$/.exec(L[i]);
      if (m) meta[m[1]] = m[2];
    }
    i++;
  }
  const blk = (tag: string, from: number, to: number, html: string, cls = '') => {
    const hit = line > 0 && line >= from && line <= to;
    const c = [cls, hit ? 'hl' : ''].filter(Boolean).join(' ');
    out.push(`<${tag} data-l="${from}"${c ? ` class="${c}"` : ''}${hit ? ' id="dk-line"' : ''}>${html}</${tag}>`);
  };
  const tr = (r: string, td: string) => '<tr>' + r.trim().replace(/^\||\|$/g, '').split('|').map((c) => `<${td}>${inline(c.trim(), q)}</${td}>`).join('') + '</tr>';
  while (i < L.length) {
    const l = L[i];
    const a = i + 1;
    const h = /^(#{1,6})\s+(.*)$/.exec(l);
    if (!l.trim()) i++;
    else if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) (out.push('<hr>'), i++);
    else if (/^\s*```/.test(l)) {
      let e = i + 1;
      while (e < L.length && !/^\s*```/.test(L[e])) e++;
      blk('pre', a, e + 1, '<code>' + mark(esc(L.slice(i + 1, e).join('\n')), q) + '</code>');
      i = e + 1;
    } else if (h) {
      if (h[1].length === 1 && !title) title = h[2];
      else blk('h' + Math.min(h[1].length + 1, 5), a, a, inline(h[2], q));
      i++;
    } else if (/^\s*\|/.test(l)) {
      const rows: string[] = [];
      while (i < L.length && /^\s*\|/.test(L[i])) rows.push(L[i++]);
      const b = rows.filter((r) => !/^\s*\|[\s:|-]+\|\s*$/.test(r));
      blk('div', a, i, '<table><thead>' + tr(b[0] ?? '', 'th') + '</thead><tbody>' + b.slice(1).map((r) => tr(r, 'td')).join('') + '</tbody></table>', 'dk-tw');
    } else if (LIST.test(l)) {
      const tag = /^\s*\d+\./.test(l) ? 'ol' : 'ul';
      const items: { a: number; t: string }[] = [];
      for (; i < L.length && L[i].trim() && (LIST.test(L[i]) || /^\s{2,}\S/.test(L[i])); i++) {
        if (LIST.test(L[i])) items.push({ a: i + 1, t: L[i].replace(LIST, '') });
        else items[items.length - 1].t += ' ' + L[i].trim();
      }
      out.push(`<${tag}>` + items.map((it) => `<li data-l="${it.a}"${line === it.a ? ' class="hl" id="dk-line"' : ''}>${inline(it.t, q)}</li>`).join('') + `</${tag}>`);
    } else if (/^>/.test(l)) {
      const qq: string[] = [];
      while (i < L.length && /^>/.test(L[i])) qq.push(L[i++].replace(/^>\s?/, ''));
      blk('blockquote', a, i, inline(qq.join(' '), q));
    } else {
      const p: string[] = [];
      do p.push(L[i++]);
      while (i < L.length && L[i].trim() && !/^\s*(```|#{1,6}\s|\||([-*]|\d+\.)\s|>)/.test(L[i]));
      blk('p', a, i, inline(p.join(' '), q));
    }
  }
  return { html: out.join(''), meta, title };
}

const cards = (data: PageProps['data']) => (Array.isArray(data?.projects) ? (data.projects as { docs?: MapCard[] }[]) : []).flatMap((p) => p.docs ?? []);
const proseDirs = (data: PageProps['data']) => Object.keys((data?.profiles as { projects?: Record<string, unknown> } | undefined)?.projects ?? {});
const base = (dir: string) => dir.split(/[\\/]/).filter(Boolean).pop() ?? dir;

/** 依序試每個 pkey；網路斷了（status 0）就停。 */
async function readDoc(pkeys: string[], path: string): Promise<string | null> {
  for (const pkey of pkeys) {
    const got = await getText('/station/doc?pkey=' + encodeURIComponent(pkey) + '&path=' + encodeURIComponent(path));
    if (got.ok) return got.data;
    if (got.status === 0) return null;
  }
  return null;
}

/** 中間截：開頭讓位，檔名留著；title 帶全文（mockup-review F7：dk-proj 從中間截）。 */
function Mid({ text }: { text: string }) {
  const cut = Math.max(text.lastIndexOf('/'), text.lastIndexOf('\\'));
  const at = cut > 0 ? cut : Math.max(0, text.length - 10);
  return <span className="dk-mid" dir="auto" title={text}><span className="dk-mid-h">{text.slice(0, at)}</span><span className="dk-mid-t">{text.slice(at)}</span></span>;
}

type Item = { path: string; target?: string; docAge?: number; declared?: boolean; sub?: string | null; age?: number; named?: number; dir?: string; total?: number; missing?: string; name?: string; tag?: string; note?: string };
type Cell = { n: number; items?: Item[] };
type Row = { pkey: string; name: string; dir: string; files: number; noTree: boolean; last: string | null; cells: Record<string, Cell | null> };
type Health = { at: string; projects: Row[] };

const KINDS = [
  { k: 'drift', src: 'docs-audit', ctx: false, s: '要重讀', l: '要重讀的頁', tip: '頁面上次確認之後，它描述的程式碼又改了，內容可能已經不對。', fix: '重讀頁面：內容還對就更新 last_verified，不對就改內容。' },
  { k: 'landed', src: 'docs-audit', ctx: false, s: '可歸檔', l: '可歸檔的計畫', tip: '計畫點名的檔案都已建好或刪掉，而且 3 天以上沒動。', fix: '確認做完，就把計畫移進 archive。' },
  { k: 'index', src: 'docs-audit', ctx: false, s: '索引要改', l: 'README 要改的列', tip: '索引列了不存在的頁，或漏了現有的頁。', fix: '漏的補一列，指空的刪掉。' },
  { k: 'diagram', src: 'docs-audit', ctx: false, s: '圖缺檔', l: '要補檔的圖', tip: '一張 mermaid 圖列出某個目錄的檔案，目錄後來多了檔。', fix: '把缺的檔名補進圖。' },
  { k: 'flows', src: 'docs-audit', ctx: false, s: '舊流程圖', l: '要重貼的流程圖', tip: '頁裡由 scripts/flows.js 貼上的流程圖，和程式碼現在畫出來的不一樣。', fix: '跑 node scripts/flows.js gen 重貼。' },
  { k: 'broken', src: 'docs-check', ctx: false, s: '壞連結', l: '壞掉的連結', tip: '連結或 path:line 引用已經對不上。', fix: '改成現在的路徑或行號；引用附上引文，行號移位時就會被抓到。' },
  { k: 'unfiled', src: 'docs-audit', ctx: true, s: '沒人查', l: '沒人檢查的檔', tip: '不在 .fankeel/docs.json 任何分類裡，左邊六項都沒檢查到它們；只供參考，不算缺陷。', fix: '是文件，就在 docs.json 給它們一個分類。' },
];
const kindOf = (k: string) => KINDS.find((K) => K.k === k) ?? KINDS[0];
const TAG: Record<string, string> = { gone: '指向的東西不在了', moved: '行號移位', 'past-end': '超過檔尾', orphan: '找不到宣告', 'open-fence': 'code fence 沒關', 'long-sentence': '句子太長', 'into-archive': '指進 archive', binding: 'binding 超過七條', 'bare-code': '沒標語言的 code' };
const pad = (n: number) => String(n).padStart(2, '0');
const when = (iso?: string | null, d = new Date(iso ?? '')) => (iso && Number.isFinite(d.getTime()) ? `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}` : '—');
const split = (p: string, m = /^(.*?)(?::(\d+))?$/.exec(p) as RegExpExecArray) => ({ file: m[1], line: m[2] ? Number(m[2]) : 0 });

function noteOf(k: string, it: Item) {
  if (k === 'drift') return `${it.docAge} 天前${it.declared ? '確認過' : '最後修改'}；之後 ${it.target} 又改了`;
  if (k === 'landed') return `點名的 ${it.named} 個檔都在；${it.age} 天沒動`;
  if (k === 'index') return it.target ? `索引列了 ${it.target}，它不在了` : '索引沒列這份';
  if (k === 'diagram') return `${it.dir} 有 ${it.total} 個檔，圖只列 ${it.named} 個；缺 ${it.missing}`;
  if (k === 'flows') return `流程圖 ${it.name} 和程式碼畫的不一樣`;
  const m = k === 'broken' ? /^(names|links to) (.*)$/.exec(it.note ?? '') : null;
  return m ? (m[1] === 'names' ? '點名 ' : '連到 ') + m[2] : k === 'broken' ? it.note ?? '' : '';
}
const defects = (p: Row) => KINDS.reduce((a, K) => a + (K.ctx ? 0 : p.cells[K.k]?.n ?? 0), 0);
function pickOf(rows: Row[], want: { pkey: string; k: string } | null) {
  const row = want && rows.find((p) => p.pkey === want.pkey);
  if (row && want && row.cells[want.k]?.n) return { row, k: want.k };
  for (const p of rows) for (const K of KINDS) if (!K.ctx && p.cells[K.k]?.n) return { row: p, k: K.k };
  return null;
}
/** 清單的一條 → 閱讀欄的一份：停在引用的那一行，why 說它是哪一種、為什麼。 */
function entryOf(row: Row, k: string, it: Item): Entry {
  const K = kindOf(k);
  const p = split(it.path);
  return { pkey: row.pkey, proj: row.name, path: p.file, line: p.line, q: '', k, why: [K.l, it.tag ? TAG[it.tag] ?? it.tag : '', noteOf(k, it), p.line ? `停在第 ${p.line} 行` : ''].filter(Boolean).join(' · ') };
}
/** 過期卡：每個專案（最近修改的在前）每一項缺陷（不含 unfiled）的每一條，攤成一張清單。 */
const staleOf = (rows: Row[]) => rows.flatMap((row) => KINDS.filter((K) => !K.ctx).flatMap((K) => (row.cells[K.k]?.items ?? []).map((it) => entryOf(row, K.k, it))));

function ProjectMap({ row, card }: { row: Row; card: MapCard | null }) {
  const b = card?.buckets ?? [];
  const tot = b.reduce((a, x) => a + x.count, 0);
  const planned = card?.plannedNotBuilt ?? [];
  return (
    <>
      <DialogTitle dir="auto">{row.name}</DialogTitle>
      <DialogDescription className="font-mono" dir="auto">{row.dir}</DialogDescription>
      {!card ? <p className="text-sm">這個專案沒有 <code>.fankeel/map.md</code>。在它的根目錄跑 <code>node scripts/map.js</code> 寫一份，這裡就會列出狀態、還沒建的計畫和歸檔位置。</p> : (
        <>
          <h3 className="text-sm font-semibold">狀態 <span className="dk-muted">map 數到 {num(tot)} 份</span></h3>
          {tot ? <div className="dk-bar" role="img" aria-label={b.map((x) => x.label + ' ' + x.count).join('、')}>{b.map((x) => <i key={x.label} className={'dk-sb dk-sb-' + x.label} style={{ flex: `${x.count} 1 0` }} />)}</div>
            : <p className="dk-muted">這份 map 是舊格式，沒有狀態統計；重跑 node scripts/map.js 會補上。</p>}
          <h3 className="text-sm font-semibold">還沒建 <span className="dk-muted">planned, not built · {planned.length}</span></h3>
          {planned.length ? <ul>{planned.map((x) => <li key={x}><Mid text={x} /></li>)}</ul> : <p className="dk-muted">沒有。</p>}
          <h3 className="text-sm font-semibold">歸檔位置 <span className="dk-muted">{card.filing ? 'index · ' + card.filing.index : '沒宣告文件樹'}</span></h3>
          {card.filing?.rows.length ? <table className="dk-mx"><caption className="sr-only">每個目錄當哪一種文件檢查</caption><thead><tr><th scope="col">目錄</th><th scope="col">當作</th></tr></thead>
            <tbody>{card.filing.rows.map((r) => <tr key={r.bucket}><td><Mid text={r.bucket} /></td><td><span className="dk-role">{r.role}</span></td></tr>)}</tbody></table>
            : <p className="dk-muted">每份 markdown 都當 reference 檢查。</p>}
          <p className="dk-muted text-xs"><code>.fankeel/map.md</code> 生成於 {when(card.generatedAt)}</p>
        </>
      )}
    </>
  );
}

export function Docs({ data, route, go }: PageProps) {
  const onProse = route.parts[0] === 'prose';
  const full = route.query.get('health') === '1';
  const tab: 'docs' | 'weekly' = route.query.get('tab') === 'weekly' ? 'weekly' : 'docs';
  const w = useWeekly(weeklyUntil(route));
  const nonce = typeof data?.nonce === 'string' ? data.nonce : '';
  const [sub, setSub] = useState(full ? 'stale' : 'search');
  const [wsub, setWsub] = useState('questions');
  const show = (r: Reader) => (setReader(r), setSub('reader'));
  const [q, setQ] = useState('');
  const [round, setRound] = useState(0);
  const [res, setRes] = useState<Found | null>(null);
  const [searching, setSearching] = useState<'idle' | 'loading' | 'error'>('idle');
  const [reader, setReader] = useState<Reader | null>(null);
  const [read, setRead] = useState<Read>(null);
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [proseAt, setProseAt] = useState<string | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const foot = useRef<HTMLElement>(null);
  const entry = reader ? reader.list[reader.at] ?? null : null;
  const path = route.query.get('path');
  const dirs = proseDirs(data);
  const proseDir = proseAt && dirs.includes(proseAt) ? proseAt : dirs[0] ?? '';

  useEffect(() => {
    const text = q.trim();
    setSearching(text ? 'loading' : 'idle');
    if (!text) return setRes(null);
    let alive = true;
    const t = setTimeout(async () => {
      const got = await getJson<Found>('/station/search?q=' + encodeURIComponent(text));
      if (!alive) return;
      if (got.ok && Array.isArray(got.data?.hits)) (setRes(got.data), setSearching('idle'));
      else setSearching('error');
    }, 200);
    return () => (clearTimeout(t), void (alive = false));
  }, [q, round]);

  useEffect(() => {
    if (!path) return;
    show({ from: 'hits', at: 0, list: [{ pkey: null, proj: '', path, line: 0, q: '', why: '從 ⌘K 打開；這一頁依序在每個專案裡找這個路徑' }] });
  }, [path]);

  useEffect(() => {
    if (!entry) return;
    let alive = true;
    setRead('loading');
    void readDoc(entry.pkey ? [entry.pkey] : cards(data).map((c) => c.pkey), entry.path).then((b) => alive && setRead(b === null ? 'error' : { body: b }));
    return () => void (alive = false);
  }, [entry?.pkey, entry?.path, entry?.line]);

  const doc = useMemo(() => (read && typeof read === 'object' ? md(read.body, entry?.q ?? '', entry?.line ?? 0) : null), [read, entry?.q, entry?.line]);
  useEffect(() => document.getElementById('dk-line')?.scrollIntoView({ block: 'center' }), [doc]);

  const step = (by: number) => setReader((r) => (r && r.at + by >= 0 && r.at + by < r.list.length ? { ...r, at: r.at + by } : r));
  const open = useRef(reader);
  open.current = reader;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (document.querySelector('[role="dialog"]') || (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable],[role="tab"]'))) return;
      if (e.key === '/') (e.preventDefault(), box.current?.focus(), box.current?.select());
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const r = open.current;
        const by = e.key === 'ArrowLeft' ? -1 : 1;
        if (r && r.at + by >= 0 && r.at + by < r.list.length) (e.preventDefault(), step(by));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openHit = (s: Found, i: number) =>
    show({ from: 'hits', at: i, list: s.hits.map((x) => ({ pkey: x.pkey, proj: x.project, path: x.path, line: 0, q: s.q, role: x.role, why: `含「${s.q}」${num(x.count)} 處，已標出` })) });
  const copy = async () => {
    if (!entry) return;
    const said = (s: 'ok' | 'fail') => (setCopied(s), setTimeout(() => setCopied('idle'), 2000));
    try {
      if (!navigator.clipboard) throw new Error('no clipboard');
      await navigator.clipboard.writeText(entry.path);
      said('ok');
    } catch {
      // 不是 https、或使用者拒絕剪貼簿：把路徑選起來，讓人自己按 Ctrl+C。
      const at = foot.current?.querySelector('.dk-mid');
      if (at) window.getSelection()?.selectAllChildren(at);
      said('fail');
    }
  };

  const [health, setHealth] = useState<Health | null>(null);
  const [healthErr, setHealthErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [want, setWant] = useState<{ pkey: string; k: string } | null>(null);
  const [mapOf, setMapOf] = useState<Row | null>(null);
  const loadHealth = async (fresh: boolean) => {
    setBusy(true);
    const got = await getJson<Health>('/station/docs-health' + (fresh ? '?fresh=1' : ''));
    setBusy(false);
    if (!got.ok) return setHealthErr(got.why || 'station 回了 ' + got.status);
    if (!Array.isArray(got.data?.projects)) return setHealthErr('回應裡沒有 projects');
    setHealth(got.data);
    setHealthErr(null);
  };
  useEffect(() => void loadHealth(false), []);
  const openItem = (row: Row, k: string, i: number) => show({ from: 'items', at: i, list: (row.cells[k]?.items ?? []).map((it) => entryOf(row, k, it)) });
  const rows = (health?.projects ?? []).slice().sort((a, b) => (b.last ?? '').localeCompare(a.last ?? ''));
  const bad = rows.filter((p) => defects(p) > 0).length;
  const sel = pickOf(rows, want);
  // 清單的列也比 line 與 kind：同一個檔在兩種檢查、或同一檔的兩行，index 相同不算按下。
  const pressed = (from: Reader['from'], i: number, x: { pkey: string; path: string; line?: number; k?: string }) =>
    reader?.from === from && reader.at === i && entry?.pkey === x.pkey && entry.path === x.path && entry.line === (x.line ?? 0) && entry.k === x.k;

  const results = !q.trim() ? (
    <><p className="font-semibold">搜全部專案的文件內文</p><p className="dk-muted">在上面的格子打字，例如 <code>compact.at</code>：含這個字詞的 reference、guide、decision 頁會列在這裡，次數多的在上，點一頁就在右邊讀。</p></>
  ) : searching === 'error' ? (
    <div role="alert" className="dk-warn"><p><b>搜尋沒有回答</b></p><p>GET /station/search 沒有回應：搜尋要 node scripts/station.js serve 開著。確認 serve 在跑之後再試一次。</p>
      <Button variant="outline" size="sm" onClick={() => setRound((n) => n + 1)}>重試搜尋</Button></div>
  ) : !res || (searching === 'loading' && res.q !== q.trim()) ? (
    <p role="status" aria-busy="true" className="dk-muted">搜尋中…</p>
  ) : !res.hits.length ? (
    <><p className="dk-count" role="status"><span><b>0</b> 頁含「<span dir="auto">{res.q}</span>」</span></p>
      <p className="dk-muted">檢查拼字，或換一個字詞。archive、plan、report 不在搜尋範圍；要找計畫，到 Sessions 找那個任務。</p>
      <Button variant="outline" size="sm" onClick={() => setQ('')}>清空搜尋</Button></>
  ) : (
    <>
      <p className="dk-count" role="status"><span><b>{num(res.n)}</b> 頁含「<span dir="auto">{res.q}</span>」{res.n > res.hits.length ? `，列出次數最多的 ${res.hits.length} 頁` : ''}</span><span className="dk-muted">次數多的在上</span></p>
      <ol className="dk-list" aria-label="符合的文件">
        {res.hits.map((x, i) => (
          <li key={x.pkey + '\0' + x.path}><button type="button" className="dk-row" data-action="open-doc" aria-controls="dk-reader" aria-pressed={pressed('hits', i, x)} onClick={() => openHit(res, i)}>
            <span className="dk-row-top"><span className="dk-hit-t" dir="auto" dangerouslySetInnerHTML={{ __html: mark(esc(x.title || x.path), res.q) }} /><span className="dk-muted">{num(x.count)} 處</span></span>
            <span className="dk-snip" dir="auto">{x.before}<mark className="dk-mark">{x.hit}</mark>{x.after}</span>
            <span className="dk-row-top"><Mid text={x.project} /><Mid text={x.path} /><span className="dk-role">{x.role}</span></span>
          </button></li>
        ))}
      </ol>
      {res.n > res.hits.length && <p className="dk-muted">其餘 {num(res.n - res.hits.length)} 頁次數較少；加一個字詞把範圍縮小。</p>}
    </>
  );

  const findings = (row: Row, k: string, K = kindOf(k), c = row.cells[k] as Cell, items = c.items ?? []) => (
    <section data-block="docs-findings" className="dk-findings" aria-labelledby="dk-f-h">
      <h3 id="dk-f-h" className="text-sm font-semibold"><Mid text={row.name} /> · {K.l} <span className="dk-muted">{num(c.n)} 條 · <span className="font-mono">{K.src}</span></span></h3>
      <p className="text-sm">{K.tip} {K.fix}</p>
      {items.length ? (
        <ol className="dk-list" aria-labelledby="dk-f-h">
          {items.map((it, i) => {
            const p = split(it.path);
            const n = noteOf(k, it);
            return (
              <li key={it.path + i}><button type="button" className="dk-row" data-action="open-doc" aria-controls="dk-reader" aria-pressed={pressed('items', i, { pkey: row.pkey, path: p.file, line: p.line, k })} onClick={() => openItem(row, k, i)}>
                <span className="dk-row-top"><Mid text={p.file} />{p.line > 0 && <span className="dk-muted">:{p.line}</span>}{it.tag && <span className="dk-role">{TAG[it.tag] ?? it.tag}</span>}</span>
                {n && <span className="dk-muted">{n}</span>}
                {it.sub && !/no commit subject/.test(it.sub) && <span className="dk-muted" dir="auto">之後的提交：{it.sub}</span>}
              </button></li>
            );
          })}
        </ol>
      ) : <p className="dk-muted">{K.src} 只給這一項的數字（{num(c.n)} 份），不列檔名。完整清單要在終端跑下面那一行。</p>}
      <p className="dk-muted text-xs">{items.length < c.n ? `列出前 ${num(items.length)} 條，共 ${num(c.n)} 條` : `共 ${num(c.n)} 條`}；完整清單：<code>node scripts/{k === 'unfiled' ? 'docs-check' : K.src}.js --root {row.dir}</code></p>
    </section>
  );

  const rerun = <Button variant="outline" size="sm" disabled={busy} aria-busy={busy || undefined} onClick={() => void loadHealth(true)}><RefreshCw />{busy ? '檢查中…' : '重新檢查'}</Button>;
  const healthBody = !health ? (
    healthErr ? <div role="alert" className="dk-warn"><p>讀不到文件檢查：{healthErr}。確認 station serve 在跑，再按重新檢查。</p>{rerun}</div>
      : <p role="status" aria-busy="true" className="dk-muted">每個專案跑一次 docs-check 與 docs-audit，第一次要幾秒…</p>
  ) : (
    <>
      <div className="dk-h-top">
        <p className="dk-caps"><span><b>{num(rows.length)}</b> 個專案</span><span><b>{num(rows.reduce((a, p) => a + (p.files || 0), 0))}</b> 份 markdown</span><span><b>{num(bad)}</b> 個有缺陷</span></p>
        {rerun}<span className="dk-muted">上次 {when(health.at)}，結果留 10 分鐘</span>
      </div>
      {healthErr && <p role="alert" className="dk-warn">這次沒有讀到：{healthErr}；表上是上次的結果。</p>}
      <div className="sd-scroll"><table className="dk-mx">
        <caption className="sr-only">每個專案在每一項檢查的條數；專案依最近的修改排序</caption>
        <thead><tr><th scope="col">專案</th>{KINDS.map((K) => <th key={K.k} scope="col" title={K.l} className={K.ctx ? 'dk-ctx' : undefined}>{K.s}</th>)}</tr></thead>
        <tbody>{rows.map((p) => (
          <tr key={p.pkey} className={sel?.row.pkey === p.pkey ? 'is-on' : undefined}>
            <th scope="row"><button type="button" className="dk-p" aria-haspopup="dialog" title={p.dir + '：看它的 map'} onClick={() => setMapOf(p)}><Mid text={p.name} /></button><span className="dk-muted text-xs">{num(p.files)} 份 · {when(p.last)}</span></th>
            {KINDS.map((K) => {
              const c = p.cells[K.k];
              const na = K.k === 'unfiled' && p.noTree;
              if (!c?.n) return <td key={K.k} className="dk-ok">{na ? <span title={p.name + ' 沒宣告文件樹，不分歸檔'}>—</span> : <Check className="size-4" aria-hidden />}<span className="sr-only">{na ? '沒宣告文件樹' : '沒有'}</span></td>;
              return <td key={K.k}><button type="button" className={'dk-n' + (K.ctx ? ' dk-n-ctx' : '')} aria-pressed={sel?.row.pkey === p.pkey && sel.k === K.k} aria-label={`${p.name}：${K.l} ${num(c.n)} 條，看清單`} onClick={() => setWant({ pkey: p.pkey, k: K.k })}>{num(c.n)}</button></td>;
            })}
          </tr>
        ))}</tbody>
      </table></div>
      {/* Docs.css 沒有 summary 的規則，焦點環與 coarse 44px 用 utility 給（同 Button 的 ring）。 */}
      <details className="dk-key"><summary className="cursor-pointer rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11 pointer-coarse:content-center">每一欄在查什麼</summary><dl>{KINDS.map((K) => <div key={K.k}><dt>{K.l} <span className="dk-muted font-mono">{K.src}</span></dt><dd>{K.tip}</dd></div>)}</dl></details>
      {sel ? findings(sel.row, sel.k) : <p className="dk-muted">每個專案每一項都沒問題。下次有頁面該重讀、連結壞掉，這張表會標出條數。</p>}
    </>
  );

  const prose = !dirs.length ? (
    <div data-block="docs-prose" data-state="empty"><p className="dk-muted">這一頁沒有列出任何專案的設定，所以沒有 .fankeel/prose.md 可以改；在專案裡跑過一次 fankeel，它就會出現在這裡。</p></div>
  ) : (
    <>
      <div className="dk-field">
        <label htmlFor="dk-pp" className="text-sm font-medium">專案</label>
        <select id="dk-pp" className="dk-select" value={proseDir} onChange={(e) => setProseAt(e.target.value)}>
          {dirs.map((p) => <option key={p} value={p} title={p}>{base(p)}</option>)}
        </select>
      </div>
      <Prose key={proseDir} project={proseDir} nonce={data?.nonce} />
    </>
  );

  const staleN = rows.reduce((a, p) => a + defects(p), 0);
  const files = rows.reduce((a, p) => a + (p.files || 0), 0);
  const stale = staleOf(rows);
  const top = w.reports[0] ?? null;
  const prev = w.reports[1] ?? null;
  const range = top ? rangeText(top.since || top.until, top.until) : '';
  const todo = [
    ...(top && w.latest?.open ? [{ text: `週報 ${range} 有 ${w.latest.open} 題待回覆`, href: weeklyHref(top.until), action: 'open-weekly' }] : []),
    ...(staleN ? [{ text: `${num(staleN)} 頁過期要處理`, href: hrefOf('docs') + '?health=1' }] : []),
  ];
  const where = bad > 1 ? `${bad} 個專案` : bad === 1 ? '都在 ' + (rows.find((p) => defects(p) > 0)?.name ?? '') : '每個專案都沒問題';
  const TOP = [{ id: 'docs' as const, label: '文件', n: health ? num(staleN) : null, href: hrefOf('docs') }, { id: 'weekly' as const, label: '週報', n: w.latest ? String(w.latest.open) : null, href: weeklyHref() }];

  const find = (
    <form role="search" aria-label="搜尋文件" className="dk-find" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="dk-q" className="text-sm font-medium">搜尋文件內文</label>
      <div className="dk-box"><Search className="size-4" aria-hidden />
        <input ref={box} id="dk-q" type="search" autoComplete="off" spellCheck={false} value={q} data-action="search-docs" placeholder="例如 remote、ui.lang、compact.at" aria-controls="panel-results" aria-describedby="dk-q-hint" onChange={(e) => setQ(e.target.value)} />
        <kbd className="dk-kbd">/</kbd></div>
      <p id="dk-q-hint" className="dk-muted text-xs">搜{health ? ' ' + num(rows.length) + ' 個專案' : '全部專案'}的 reference、guide、decision 內文；archive、plan、report 不搜。打字就搜，<kbd>/</kbd> 從這頁任何地方跳回這格。</p>
    </form>
  );
  const searchCard = (
    <ToolCard title="搜尋結果" count={res?.hits.length} block="docs-search" scroll>
      {find}
      <div id="panel-results" data-block="docs-results" className="dk-panel">{results}</div>
    </ToolCard>
  );
  const staleCard = (
    <ToolCard title="過期的頁" count={health ? staleN : undefined} more={hrefOf('docs') + '?health=1'} block="docs-stale" scroll>
      {!health ? (healthErr ? <p role="alert" className="dk-warn">讀不到文件檢查：{healthErr}</p> : <p role="status" aria-busy="true" className="dk-muted">每個專案跑一次 docs-check 與 docs-audit，第一次要幾秒…</p>)
        : !stale.length ? <p className="dk-muted">每個專案每一項都沒問題。</p>
        : <ol className="dk-list" aria-label="過期的頁，最近修改的專案在前">{stale.map((x, i) => (
          <li key={x.pkey + '\0' + x.k + '\0' + x.path + ':' + x.line + '\0' + i}><button type="button" className="dk-row" data-action="open-doc" aria-controls="dk-reader" aria-pressed={pressed('stale', i, { pkey: x.pkey ?? '', path: x.path, line: x.line, k: x.k })} onClick={() => show({ from: 'stale', at: i, list: stale })}>
            <span className="dk-row-top"><Mid text={x.path} />{x.line > 0 && <span className="dk-muted">:{x.line}</span>}</span>
            <span className="dk-muted" dir="auto">{x.proj} · {x.why}</span>
          </button></li>))}</ol>}
      <div className="dk-h-top">{health && <span className="dk-muted text-xs">檢查於 {when(health.at)}</span>}{rerun}</div>
    </ToolCard>
  );
  const back = <Button variant="outline" size="sm" onClick={() => go(hrefOf('docs'))}>回搜尋</Button>;
  const readerEl = (
    <article data-block="docs-reader" id="dk-reader" className="dk-reader" aria-labelledby="rd-t" data-state={!entry ? 'empty' : read === 'loading' || read === 'error' ? read : undefined}>
      {!entry || !reader ? (
        <><h2 id="rd-t" className="font-semibold">還沒打開文件</h2><p className="dk-muted">從搜尋結果或過期的頁點一份，內容就顯示在這裡，搜的字詞會標出來；← → 換上一份、下一份。</p></>
      ) : (
        <>
          <header className="dk-rd-head">
            <div className="dk-rd-top"><Mid text={entry.proj || '—'} />{entry.role && <span className="dk-role">{entry.role}</span>}
              <div className="dk-rd-nav" role="group" aria-label="換一份">
                <Button variant="ghost" size="sm" aria-label="上一份" title="上一份（←）" disabled={reader.at === 0} onClick={() => step(-1)}><ChevronLeft /></Button>
                <span className="dk-pos" aria-live="polite">{reader.at + 1} / {reader.list.length}</span>
                <Button variant="ghost" size="sm" aria-label="下一份" title="下一份（→）" disabled={reader.at >= reader.list.length - 1} onClick={() => step(1)}><ChevronRight /></Button>
              </div></div>
            <h2 id="rd-t" className="dk-rd-title" dir="auto">{doc?.title || entry.path.split('/').pop()}</h2>
            <p className="dk-muted">{entry.why}</p>
            {doc && (doc.meta.status || doc.meta.last_verified) && <dl className="dk-fm">{['status', 'last_verified'].filter((k) => doc.meta[k]).map((k) => <div key={k}><dt>{k}</dt><dd className="font-mono">{doc.meta[k]}</dd></div>)}</dl>}
          </header>
          {read === 'loading' ? <p className="dk-rd-body dk-muted" role="status" aria-busy="true">讀取中…</p>
            : read === 'error' ? <div className="dk-rd-body dk-warn" role="alert"><p><b>讀不到 {entry.path}</b></p><p>GET /station/doc 沒有給這份：檔案可能在搜尋之後被移走或改名，已經不在 git 追蹤裡。重新搜尋會拿到現在的路徑。</p></div>
            : <div className="dk-rd-body" tabIndex={0} aria-label="文件內容" dangerouslySetInnerHTML={{ __html: doc?.html || '<p class="dk-muted">這份文件是空的：只有標題，沒有內文。</p>' }} />}
          <footer ref={foot} className="dk-rd-foot"><Mid text={entry.path + (entry.line ? ':' + entry.line : '')} />
            <Button variant="outline" size="sm" data-action="copy-path" onClick={() => void copy()}>{copied === 'ok' ? <Check /> : <Copy />}{copied === 'ok' ? '已複製' : copied === 'fail' ? '沒複製到，已選取路徑，按 Ctrl+C' : '複製路徑'}</Button></footer>
        </>
      )}
    </article>
  );

  return (
    <div data-block="docs-page" className="dk">
      <h1 className="sr-only">文件</h1>
      <div data-block="docs-todo" className="dk-todo"><AskBanner items={todo} /><a className="dk-style" href={hrefOf('docs', 'prose')}>寫作風格</a></div>
      <ul data-block="docs-kpi" className="dk-kpis" aria-label="文件頁的四個數字：週報待回覆、過期的頁、最新一期完成、文件">
        <li><KpiTile label="週報待回覆" value={w.latest ? w.latest.open + ' 題' : '—'} sub={top ? `最新一期 ${range} · 共 ${w.latest?.total ?? 0} 題` : '還沒有週報'} tone={w.latest?.open ? 'warn' : undefined} emphasis={!!w.latest?.open} /></li>
        <li><KpiTile label="過期的頁" value={health ? num(staleN) + ' 頁' : '—'} sub={health ? where : '檢查中'} tone={!health ? undefined : staleN ? 'bad' : 'ok'} /></li>
        <li><KpiTile label="最新一期完成" value={top ? num(top.done) + ' 件' : '—'} sub={top ? `進行中 ${num(top.ongoing)}` + (prev ? ` · 前一期 ${num(prev.done)} 件` : '') : '還沒有週報'} spark={w.reports.slice(0, 8).reverse().map((r) => r.done)} /></li>
        <li><KpiTile label="文件" value={health ? num(files) + ' 份' : '—'} sub="archive、plan、report 不搜" /></li>
      </ul>
      <div role="tablist" aria-label="文件頁的分頁" data-block="docs-tabs" className="dk-tabs">
        {TOP.map((t, i) => (
          <button key={t.id} type="button" role="tab" id={'tab-' + t.id} aria-controls={'panel-' + t.id} aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} className="dk-tab" data-action={t.id === 'weekly' ? 'open-weekly' : undefined} onClick={() => go(t.href)}
            onKeyDown={(e) => {
              const next = e.key === 'ArrowRight' || e.key === 'ArrowLeft' ? TOP[(i + 1) % TOP.length] : null;
              if (next) (e.preventDefault(), go(next.href), document.getElementById('tab-' + next.id)?.focus());
            }}>
            {t.label}{t.n && <span className="dk-tab-n">{t.n}</span>}
          </button>
        ))}
      </div>
      {tab === 'weekly' ? (
        <div role="tabpanel" id="panel-weekly" aria-labelledby="tab-weekly" className="dk-panel">
          <SegTabs block="weekly-subtabs" active={wsub} onPick={setWsub} tabs={[{ key: 'questions', label: '問題', count: w.latest?.open }, { key: 'report', label: '報告' }, { key: 'list', label: '歷次', count: w.list.st === 'ok' ? w.reports.length : undefined }]} />
          <WeeklyPane w={w} nonce={nonce} sub={wsub} />
        </div>
      ) : (
        <div role="tabpanel" id="panel-docs" aria-labelledby="tab-docs" className="dk-panel">
          <SegTabs block="docs-subtabs" active={sub} onPick={setSub} tabs={[{ key: 'search', label: onProse ? '寫作風格' : '搜尋', count: res && !onProse ? res.hits.length : undefined }, { key: 'stale', label: '過期', count: health ? staleN : undefined }, { key: 'reader', label: '閱讀' }]} />
          <div data-block="docs-pane" className="dk-pane" data-sub={sub}>
            {onProse ? <div className="dk-cell dk-wide" data-sub-id="search"><ToolCard title="寫作風格" block="docs-style">{prose}{back}</ToolCard></div>
              : full ? <div className="dk-cell dk-wide" data-sub-id="stale"><ToolCard title="要處理的文件" count={health ? bad : undefined} block="docs-stale"><div data-block="docs-health" data-state={health ? undefined : healthErr ? 'error' : 'loading'} className="dk-panel">{healthBody}</div>{back}</ToolCard></div>
              : <><div className="dk-cell" data-sub-id="search">{searchCard}</div><div className="dk-cell" data-sub-id="stale">{staleCard}</div></>}
            <div className="dk-cell" data-sub-id="reader">{readerEl}</div>
          </div>
        </div>
      )}
      <Dialog open={mapOf !== null} onOpenChange={(o) => !o && setMapOf(null)}>
        <DialogContent data-block="docs-project">{mapOf && <ProjectMap row={mapOf} card={cards(data).find((c) => c.pkey === mapOf.pkey) ?? null} />}</DialogContent>
      </Dialog>
    </div>
  );
}
