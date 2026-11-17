// station-ui/src/components/List.tsx — F4 全部清單（mockup-F4.html）：停了沒收的釘在最上面、其餘分頁；清掉不跳確認框，
// 列先移走，8 秒內可復原，之後才 POST（一列 /clear，整批每個 registry 一次 /clear-stale；回應照共用介面「JSON 端點」）。
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, CircleCheck, Search, X } from 'lucide-react';
import { postForm } from '@/lib/fetch';
import { Button } from '@/components/ui/button';
import { Missing } from '@/components/BlockState';
import { readAtLabel } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import type { Session } from '@/lib/model.js';
import type { Got } from '@/lib/fetch';
import './List.css';

export const FRESH_MS = 12 * 3600e3; // lib/registry.js:24 STALE_MS
export const PER = 100;
export const UNDO_S = 8;
const ROUTE = ['初始化中', 'survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const STATE_WORD = { live: '在跑', stale: '停了沒收', down: '已結束' } as const;
type St = keyof typeof STATE_WORD;
type SortKey = 'task' | 'stage' | 'burn' | 'usd' | 'state' | 'started' | 'updated';
const COLS: [SortKey, string, boolean][] = [['task', '任務', false], ['stage', '停在', false], ['burn', 'context', true], ['usd', '花費', true], ['state', '狀態', false], ['started', '開始', false], ['updated', '最後動作', false]];
export type Row = {
  key: string; id: string; root: string; reg: string; task: string; stage: string | null; step: number; steps: number;
  burn: number | null; usd: number; state: St; started: number; updated: number; hasDetail: boolean; ask: string; running: number | null;
};
export type Filter = { q: string; state: 'all' | St; reg: string; stage: string; sort: SortKey; dir: 1 | -1; page: number };
export const START: Filter = { q: '', state: 'all', reg: '', stage: '', sort: 'updated', dir: -1, page: 1 };
/** 按了清掉、station 還沒回報的列：只把 stale 蓋成 down；資料一說 live 或 down 就照資料。 */
export type Cleared = ReadonlySet<string>;

type Raw = Session & { burn?: unknown; usd?: unknown; started?: unknown; hasDetail?: unknown; running?: unknown; record?: { fields?: { ask?: unknown } } | null };
export const toMs = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const tail = (root: string) => root.split(/[\\/]/).filter(Boolean).pop() ?? root;

export function rowsOf(sessions: Session[]): Row[] {
  return sessions.map((x) => {
    const s = x as Raw, ask = s.record?.fields?.ask;
    const state: St = s.state === 'live' ? 'live' : s.state === 'stale' ? 'stale' : 'down';
    return {
      key: s.id + '|' + s.root, id: s.id, root: s.root, reg: s.project || tail(s.root), task: s.task || '',
      stage: s.stage || null, step: num(s.step) ?? 0, steps: num(s.steps) ?? 0, burn: num(s.burn), usd: num(s.usd) ?? 0,
      state, started: toMs(s.started) || 0, updated: toMs(s.updated) || 0, hasDetail: s.hasDetail === true,
      ask: typeof ask === 'string' ? ask : '', running: num(s.running),
    };
  });
}
export const isFresh = (r: Row, now: number) => now - r.updated < FRESH_MS;
export const stateOf = (r: Row, cleared: Cleared): St => (r.state === 'stale' && cleared.has(r.key) ? 'down' : r.state);

function val(r: Row, k: SortKey, cleared: Cleared): string | number {
  if (k === 'task') return r.task || '\uffff';
  if (k === 'stage') return ROUTE.indexOf(r.stage ?? '');
  if (k === 'burn') return r.burn ?? -1;
  if (k === 'state') return { live: 0, stale: 1, down: 2 }[stateOf(r, cleared)];
  return r[k];
}
const hit = (r: Row, f: Filter) => {
  if ((f.reg && r.root !== f.reg) || (f.stage && r.stage !== f.stage)) return false;
  const q = f.q.trim().toLowerCase();
  return !q || [r.task, r.id, r.reg, r.ask].join(' ').toLowerCase().includes(q);
};
export function viewOf(rows: Row[], f: Filter, cleared: Cleared) {
  const m = rows.filter((r) => hit(r, f));
  const cmp = (a: Row, b: Row) => {
    const x = val(a, f.sort, cleared), y = val(b, f.sort, cleared);
    const d = typeof x === 'string' || typeof y === 'string' ? String(x).localeCompare(String(y), 'zh-Hant') : x - y;
    return f.dir * d || b.updated - a.updated;
  };
  const stale = f.state === 'all' || f.state === 'stale' ? m.filter((r) => stateOf(r, cleared) === 'stale').sort(cmp) : [];
  const rest = f.state === 'stale' ? [] : m.filter((r) => { const s = stateOf(r, cleared); return s !== 'stale' && (f.state === 'all' || s === f.state); }).sort(cmp);
  return { stale, rest };
}
export function countsOf(rows: Row[], cleared: Cleared) {
  const c = { all: rows.length, live: 0, stale: 0, down: 0, regs: new Map<string, { label: string; n: number }>(), stages: new Map<string, number>() };
  for (const r of rows) {
    c[stateOf(r, cleared)]++;
    const g = c.regs.get(r.root) ?? { label: r.reg, n: 0 };
    c.regs.set(r.root, { ...g, n: g.n + 1 });
    if (r.stage) c.stages.set(r.stage, (c.stages.get(r.stage) ?? 0) + 1);
  }
  return c;
}
const sortWord = (f: Filter) => (COLS.find((c) => c[0] === f.sort)?.[1] ?? '') + (f.dir > 0 ? '由小到大' : '由大到小');
export function filterWords(f: Filter, label: (root: string) => string) {
  const w: string[] = [];
  if (f.q) w.push('搜尋「' + f.q + '」');
  if (f.state !== 'all') w.push('狀態「' + STATE_WORD[f.state] + '」');
  if (f.reg) w.push('registry「' + label(f.reg) + '」');
  if (f.stage) w.push('停在「' + f.stage + '」');
  return w.length ? '目前的篩選是' + w.join('、') + '；換個關鍵字，或清掉篩選。' : '';
}
export const tok = (n: number | null) => (n === null ? null : n < 1000 ? String(n) : n < 1e6 ? Math.round(n / 1000) + 'k' : (n / 1e6).toFixed(1) + 'M');
const money = (v: number) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pad = (n: number) => String(n).padStart(2, '0');
const dateLabel = (t: number, now: number) => {
  const d = new Date(t), md = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  return d.getFullYear() === new Date(now).getFullYear() ? md : d.getFullYear() + '-' + md;
};
const fullLabel = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export function relLabel(t: number, now: number) {
  const s = (now - t) / 1000;
  if (s < 0 || s >= 7 * 86400) return dateLabel(t, now);
  if (s < 60) return '剛剛';
  if (s < 3600) return Math.floor(s / 60) + ' 分前';
  return s < 86400 ? Math.floor(s / 3600) + ' 小時前' : Math.floor(s / 86400) + ' 天前';
}

/** station 拒絕的原因（scripts/station.js:1249,1253、lib/clear.js 的 reason）→ 畫在那一列下面的話。 */
export function whyWord(reason: string) {
  if (/running|live/.test(reason)) return '沒清掉：它又在跑了。你按下之後，這個 session 的 Claude Code 又回報了一次，station 不清在跑的 session。打開它看看是誰接手。';
  if (/fresh/.test(reason)) return '沒清掉：它 12 小時內還有動作，station 不清。確定那個 Claude Code 已經關了，再按「仍然清掉」。';
  return '沒清掉：' + reason;
}
const json = (t: string): { why?: unknown; refused?: unknown } | null => {
  try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; }
};
type Outcome = { ok: true } | { ok: false; lost: boolean; why: string };
/** POST /clear：200 {"ok":true}；409 {"ok":false,"why":…}；status 0 是沒送到。 */
export function rowOutcome(got: Got<string>): Outcome {
  if (got.ok) return { ok: true };
  if (got.status === 0) return { ok: false, lost: true, why: '' };
  const v = json(got.why);
  return { ok: false, lost: false, why: whyWord(typeof v?.why === 'string' ? v.why : got.why) };
}
/** POST /clear-stale：被拒的 "<id>: <reason>" → id → reason；讀不懂時 '*' 代表這個 registry 全部；沒送到是 null。 */
export function staleOutcome(got: Got<string>): Map<string, string> | null {
  if (!got.ok && got.status === 0) return null;
  const v = json(got.ok ? got.data : got.why), out = new Map<string, string>();
  if (!v || !Array.isArray(v.refused)) return got.ok ? out : out.set('*', 'station 回了 ' + got.status);
  for (const line of v.refused) {
    const s = String(line), at = s.indexOf(': ');
    if (at > 0) out.set(s.slice(0, at), s.slice(at + 2));
  }
  return out;
}

type Project = { root: string; gone?: boolean; unreadable?: number; mapAt?: string | number | null; build?: { name: string; files: number }[] };
type View = ReturnType<typeof viewOf>;
type Act = { cleared: Cleared; errors: ReadonlyMap<string, string>; offline: boolean; clear(keys: string[], force: boolean, bulk: boolean): void; toast: ReactNode };
type LineProps = { now: number; act: Act; picked: string[]; onPick(key: string, on: boolean): void };
const LINK = 'text-primary underline underline-offset-4';
const CODE = 'font-mono text-xs [overflow-wrap:anywhere]';
const nameOf = (r: Row) => (r.task ? '「' + (Array.from(r.task).length > 24 ? Array.from(r.task).slice(0, 24).join('') + '…' : r.task) + '」' : '未命名 session ' + r.id.slice(0, 8));

/** 中間截斷：頭讓位，尾巴 6 個字留著，路徑只差在結尾也分得出來。 */
function Mid({ text }: { text: string }) {
  const seg = Array.from(text), at = seg.length > 14 ? seg.length - 6 : seg.length;
  return <span className="ls-mid" dir="auto" title={text}><span className="ls-mid-h">{seg.slice(0, at).join('')}</span>{at < seg.length && <span className="ls-mid-t">{seg.slice(at).join('')}</span>}</span>;
}
function Cmd({ text }: { text: string }) {
  const [done, setDone] = useState<'' | 'ok' | 'fail'>('');
  // 沒有 clipboard（不安全的來源）或被拒都走 catch：說沒複製到，不是靜靜沒反應。
  const copy = () => void Promise.resolve().then(() => navigator.clipboard.writeText(text))
    .then(() => { setDone('ok'); setTimeout(() => setDone(''), 2000); }, () => setDone('fail'));
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md bg-muted px-4 py-2 text-[var(--sd-muted-ink)]">
      <code className={'min-w-0 flex-[1_1_20rem] ' + CODE}>{text}</code>
      <Button variant="outline" size="sm" data-action="copy-cmd" onClick={copy}>{done === 'ok' ? '已複製' : '複製指令'}</Button>
      {done === 'fail' && <p role="alert" className="m-0 basis-full text-xs text-destructive">沒複製到：瀏覽器不讓這頁用剪貼簿，請自己選取上面的指令。</p>}
    </div>
  );
}
function Pick({ id, label, value, opts, onPick }: { id: string; label: string; value: string; opts: { v: string; main: string; sub?: string; n: number }[]; onPick(v: string): void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const cur = opts.find((o) => o.v === value) ?? { v: value, main: value, n: 0 };
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', out);
    return () => document.removeEventListener('pointerdown', out);
  }, [open]);
  return (
    // relatedTarget 是 null 時不關：Safari 按下不可聚焦的地方焦點落到 body，選項的 click 還沒到就會被收掉；那種按下由 pointerdown 管。
    <div ref={box} className="relative flex min-w-0 flex-col gap-1" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <span className="text-xs text-muted-foreground" id={id + '-l'}>{label}</span>
      <Button variant="outline" className="min-w-32 max-w-64 justify-between" aria-haspopup="listbox" aria-expanded={open} aria-labelledby={`${id}-l ${id}-v`} onClick={() => setOpen(!open)}>
        <span id={id + '-v'} className="truncate">{cur.main}</span><ChevronDown aria-hidden="true" />
      </Button>
      {open && (
        <div role="listbox" aria-label={label} className="ls-pop">
          {opts.map((o) => (
            <button key={o.v} type="button" role="option" aria-selected={o.v === value} className="ls-opt" title={o.sub} onClick={() => { onPick(o.v); setOpen(false); }}>
              <span className="flex min-w-0 flex-1 flex-col gap-1"><Mid text={o.main} />{o.sub && <code className="font-mono text-xs text-muted-foreground">{o.sub}</code>}</span>
              <span className="tabular-nums text-muted-foreground">{o.n}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function Head({ f, onSort }: { f: Filter; onSort(k: SortKey): void }) {
  return (
    <thead><tr>
      <th scope="col"><span className="sr-only">選來比較</span></th>
      {COLS.map(([k, word, isNum]) => {
        const on = f.sort === k, Ico = on ? (f.dir > 0 ? ArrowUp : ArrowDown) : ArrowUpDown;
        return (
          <th key={k} scope="col" aria-sort={on ? (f.dir > 0 ? 'ascending' : 'descending') : 'none'} className={(isNum ? 'ls-num ' : '') + 'ls-c-' + k}>
            <button type="button" className="ls-sort" data-on={on ? '' : undefined} onClick={() => onSort(k)}>{word}<Ico className="size-4" aria-hidden="true" /></button>
          </th>
        );
      })}
      <th scope="col"><span className="sr-only">動作</span></th>
    </tr></thead>
  );
}
function Line({ r, now, act, picked, onPick }: LineProps & { r: Row }) {
  const st = stateOf(r, act.cleared), fresh = st === 'stale' && isFresh(r, now), err = act.errors.get(r.key);
  const on = picked.includes(r.key), fr = 'fr-' + r.id, open = hrefOf('session', r.id);
  return (
    <>
      <tr data-key={r.key} data-st={st} data-picked={on ? '' : undefined}>
        <td className="text-center">
          <input type="checkbox" className="mt-1 size-4 accent-primary disabled:opacity-40" checked={on} disabled={!r.hasDetail} onChange={(e) => onPick(r.key, e.target.checked)}
            aria-label={`選「${r.task || '未命名 ' + r.id.slice(0, 8)}」來比較`} aria-describedby={r.hasDetail ? undefined : 'no-transcript'} title={r.hasDetail ? undefined : '沒有對話紀錄，沒有細節可比'} />
        </td>
        <td className="min-w-0">
          <a className={'ls-task' + (r.task ? '' : ' font-normal text-muted-foreground')} href={open} dir="auto">{r.task || '未命名 session'}</a>
          <div className="flex min-w-0 items-baseline gap-1 text-xs text-muted-foreground"><Mid text={r.reg} /><span aria-hidden="true">·</span><code className="shrink-0 font-mono">{r.id.slice(0, 8)}</code></div>
          {fresh && <p className="ls-fresh" id={fr}>{relLabel(r.updated, now)}還有動作。station 只清 12 小時沒動的；確定那個 Claude Code 已經關了，再按「仍然清掉」。</p>}
          {r.ask && <div className="mt-1 flex min-w-0 gap-2 text-xs text-muted-foreground" title={r.ask}><span className="shrink-0 text-foreground">要求</span><span className="truncate" dir="auto">{r.ask}</span></div>}
        </td>
        <td className="ls-c-stage">
          <span className="block font-mono text-xs">{r.stage ?? <Missing />}</span>
          {r.steps
            ? <span className="flex items-center gap-2 text-xs"><span className="ls-prog" aria-hidden="true"><span style={{ inlineSize: Math.round((r.step / r.steps) * 100) + '%' }} /></span><span className="tabular-nums text-muted-foreground">{r.step}/{r.steps}</span></span>
            : <span className="text-xs text-muted-foreground">還沒排路線</span>}
        </td>
        <td className="ls-num ls-c-burn tabular-nums">{tok(r.burn) ?? <Missing />}</td>
        <td className="ls-num tabular-nums">{money(r.usd)}</td>
        <td><span className="ls-pill" data-st={st}>{STATE_WORD[st]}</span>{st === 'live' && r.running !== null && <span className="block text-xs tabular-nums text-muted-foreground">{r.running} 個 agent</span>}</td>
        <td className="ls-c-started text-xs tabular-nums text-muted-foreground" title={r.started ? fullLabel(r.started) : undefined}>{r.started ? dateLabel(r.started, now) : <Missing />}</td>
        <td className="text-xs tabular-nums text-muted-foreground" title={fullLabel(r.updated)}>{relLabel(r.updated, now)}</td>
        <td className="text-end">
          {st === 'stale' ? (
            <Button variant="outline" size="sm" data-action="clear-row" data-force={fresh ? '1' : undefined} aria-describedby={fresh ? fr : act.offline ? 'ro-why' : undefined}
              aria-invalid={err ? true : undefined} disabled={act.offline} onClick={() => act.clear([r.key], fresh, false)}>
              {fresh ? '仍然清掉' : '清掉'}<span className="sr-only">{nameOf(r)}</span>
            </Button>
          ) : st === 'live' ? <a className={LINK} href={open}>打開</a> : null}
        </td>
      </tr>
      {err && (
        <tr className="ls-err"><td /><td colSpan={8}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><p className="m-0 max-w-[65ch]">{err}</p><a className={LINK} href={open}>打開這個 session</a></div>
        </td></tr>
      )}
    </>
  );
}
function StaleBody({ v, f, line, plugin }: { v: View; f: Filter; line: LineProps; plugin: string }) {
  const n = v.stale.length;
  if (!n && f.state !== 'stale') return null;
  const { act, now } = line;
  const regs = new Set(v.stale.map((r) => r.root)).size, old = v.stale.filter((r) => !isFresh(r, now)), nf = n - old.length;
  const say = n
    ? `登記還開著，卻找不到在跑的 Claude Code，所以一直掛在首頁上${regs > 1 ? `；分在 ${regs} 個 registry` : ''}。清掉後移到「已結束」，紀錄都留著。${nf ? `其中 ${nf} 個 12 小時內還有動作，要一個一個確認。` : ''}`
    : '沒有要清的。首頁上只剩在跑和等你的 session。';
  return (
    <tbody data-block="list-stale" aria-labelledby="stale-h">
      <tr className="ls-grp"><th colSpan={9} scope="colgroup">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex min-w-0 flex-[1_1_24rem] flex-col gap-1">
            <span className="text-sm font-semibold" id="stale-h">停了沒收 <span className="tabular-nums">{n}</span></span>
            <span className="text-muted-foreground">{say}</span>
          </div>
          {old.length > 0 && (
            <Button data-action="clear" disabled={act.offline} aria-describedby={act.offline ? 'ro-why' : undefined}
              onClick={() => act.clear(old.map((r) => r.key), false, true)}>{(nf ? '清掉其中 ' : '清掉這 ') + old.length + ' 個'}</Button>
          )}
        </div>
        {act.offline && n > 0 && (
          <div className="mt-4 flex flex-col gap-2">
            <p className="m-0" id="ro-why">這一頁是存成檔案的副本，送不出清除。到終端機一個一個清：</p>
            <Cmd text={`node ${plugin}/scripts/task.js clear <id> --root "<registry>"`} />
          </div>
        )}
      </th></tr>
      {v.stale.slice(0, PER).map((r) => <Line key={r.key} r={r} {...line} />)}
      {n > PER && <tr><td colSpan={9} className="text-[13px] text-muted-foreground">先列出前 {PER} 個；清掉後其餘 {n - PER} 個會補上來。</td></tr>}
    </tbody>
  );
}
function RestBody({ v, f, line, label, onReset }: { v: View; f: Filter; line: LineProps; label(root: string): string; onReset(): void }) {
  if (f.state === 'stale') return null;
  const n = v.rest.length;
  if (!n && !v.stale.length) {
    return (
      <tbody data-block="list-rows"><tr><td colSpan={9}>
        <p className="m-0 max-w-[65ch]"><b>沒有符合的 session。</b>{filterWords(f, label)}</p>
        <Button variant="outline" className="mt-2" data-action="reset-filters" onClick={onReset}>清掉篩選，看全部</Button>
      </td></tr></tbody>
    );
  }
  const p = Math.min(Math.max(1, f.page), Math.max(1, Math.ceil(n / PER)));
  const live = v.rest.filter((r) => stateOf(r, line.act.cleared) === 'live').length;
  return (
    <tbody data-block="list-rows" aria-labelledby={v.stale.length && n ? 'rest-h' : undefined}>
      {v.stale.length > 0 && n > 0 && (
        <tr className="ls-grp ls-grp-rest"><th colSpan={9} scope="colgroup">
          <span className="flex flex-col gap-1">
            <span className="text-sm font-semibold" id="rest-h">其餘 <span className="tabular-nums">{n}</span></span>
            <span className="text-muted-foreground">在跑 {live}、已結束 {n - live}，依{sortWord(f)}排</span>
          </span>
        </th></tr>
      )}
      {v.rest.slice((p - 1) * PER, p * PER).map((r) => <Line key={r.key} r={r} {...line} />)}
    </tbody>
  );
}
function Pager({ n, f, stale, onPage }: { n: number; f: Filter; stale: boolean; onPage(p: number): void }) {
  const pages = Math.ceil(n / PER);
  if (f.state === 'stale' || pages <= 1) return null;
  const p = Math.min(Math.max(1, f.page), pages), from = (p - 1) * PER;
  return (
    <nav aria-label="清單的分頁" className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <span className="text-muted-foreground">{stale ? '其餘的' : ''}第 <span className="tabular-nums">{from + 1}–{Math.min(n, from + PER)}</span> 個，共 <span className="tabular-nums">{n}</span> 個</span>
      <div className="flex flex-wrap gap-1">
        <Button variant="outline" size="sm" disabled={p === 1} onClick={() => onPage(p - 1)}>上一頁</Button>
        {Array.from({ length: pages }, (_, i) => (
          <Button key={i} variant={i + 1 === p ? 'secondary' : 'outline'} size="sm" aria-current={i + 1 === p ? 'page' : undefined} aria-label={`第 ${i + 1} 頁`} onClick={() => onPage(i + 1)}>{i + 1}</Button>
        ))}
        <Button variant="outline" size="sm" disabled={p === pages} onClick={() => onPage(p + 1)}>下一頁</Button>
      </div>
    </nav>
  );
}
function RegNote({ root, p, n, label, now, plugin }: { root: string; p: Project | undefined; n: number; label: string; now: number; plugin: string }) {
  if (!p) return null;
  const head = (t: string) => <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1"><h2 className="text-base font-semibold">{t}</h2><code className={CODE + ' text-muted-foreground'}>{root}</code></div>;
  const box = 'flex flex-col gap-4 rounded-[10px] border p-4';
  if (p.gone) {
    return (
      <section data-block="list-registry" data-state="gone" aria-label="選中的 registry" className={box}>
        {head('這個 registry 不在了')}
        <p className="m-0 max-w-[65ch]">這裡已經沒有 <code className={CODE}>.fankeel/sessions/</code>，所以清單是空的。它會一直留在 registry 選單裡，直到用名字忘掉它：</p>
        <Cmd text={`node ${plugin}/scripts/station.js --forget "${root}"`} />
      </section>
    );
  }
  const build = p.build ?? [], bad = p.unreadable ?? 0, map = toMs(p.mapAt);
  const facts: [string, string | null][] = [['session', n + ' 個'], ['解析不了的 session 檔', bad + ' 個'],
    ['map.md', Number.isFinite(map) ? '更新於 ' + dateLabel(map, now) : null], ['build 資料夾', build.length ? build.length + ' 個' : null]];
  return (
    <section data-block="list-registry" data-state="selected" aria-label="選中的 registry" className={box}>
      {head(label)}
      <dl className="m-0 flex flex-wrap gap-x-8 gap-y-2">
        {facts.map(([k, val]) => <div key={k} className="flex flex-col gap-1"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="m-0 tabular-nums">{val ?? <Missing />}</dd></div>)}
      </dl>
      {build.length > 0 && <p className="m-0 text-xs text-muted-foreground">最新的：{build.slice(0, 3).map((b) => `${b.name}（${b.files} 個檔）`).join('、')}</p>}
      {bad > 0 && <p className="m-0 max-w-[65ch] text-xs">有 session 檔解析不了：等那個 session 寫完再看一次；一直都在就是檔案壞了，到 <code className={CODE}>.fankeel/sessions/</code> 刪掉壞掉的 .json。</p>}
    </section>
  );
}

type Job = { keys: string[]; force: boolean; bulk: boolean };
type Note = { job: Job; kind: 'sent' | 'done' | 'error'; what: string; when: string; retry?: Job; show?: boolean };
const T = '[data-block="list-table"] ';
const find = (sel: string) => document.querySelector<HTMLElement>(sel);
const sentWord = (posts: number, regs: number) => (!posts ? '沒有送：這些 session 已經不在清單上。'
  : `已送給 station（${posts === regs && regs > 1 ? regs + ' 個 registry，各送一次' : posts > 1 ? posts + ' 次' : '一次'}），不能再復原。`);

/** 清掉：列先標成清掉（移出停了沒收），倒數 UNDO_S 秒才送；滑鼠或焦點在 toast 上時倒數停住；倒數中離開這頁就立刻送。 */
function useClear(rows: Row[], p: PageProps, onCleared: (keys: string[]) => void): Act {
  const [cleared, setCleared] = useState<Set<string>>(() => new Set());
  const [errors, setErrors] = useState<Map<string, string>>(() => new Map());
  const [note, setNote] = useState<Note | null>(null);
  const [left, setLeft] = useState(0);
  const [held, setHeld] = useState(false);
  const job = useRef<Job | null>(null);
  const focusTo = useRef<(() => HTMLElement | null) | null>(null);
  const live = useRef({ rows, p });
  live.current = { rows, p };
  const offline = p.data?.serve !== true;
  // 前一批還在送時已經換了新的一批：送完只動自己那張 toast，不蓋掉新的倒數和復原。
  const own = (j: Job, next: (n: Note) => Note) => setNote((n) => (n?.job === j ? next(n) : n));
  const mark = (keys: string[], on: boolean) => setCleared((c) => { const n = new Set(c); for (const k of keys) { if (on) n.add(k); else n.delete(k); } return n; });

  const send = async (j: Job) => {
    const { rows: all, p: q } = live.current;
    const rawNonce = q.data?.nonce, nonce = typeof rawNonce === 'string' ? rawNonce : '';
    const byRoot = new Map<string, Row[]>();
    for (const r of all) if (j.keys.includes(r.key)) byRoot.set(r.root, [...(byRoot.get(r.root) ?? []), r]);
    const back = new Map<string, string>();
    let lost = false, posts = 0;
    for (const [root, rs] of byRoot) {
      // /clear-stale 清掉這個 registry 每一個 stale，篩選藏起來的也算：只有它的舊列全在這批裡才用它。
      const old = all.filter((r) => r.root === root && r.state === 'stale' && !isFresh(r, q.now));
      if (j.bulk && old.every((r) => j.keys.includes(r.key))) {
        posts++;
        const out = staleOutcome(await postForm('/clear-stale', { root, nonce }));
        if (!out) { lost = true; rs.forEach((r) => back.set(r.key, '')); continue; }
        for (const r of rs) { const why = out.get(r.id) ?? out.get('*'); if (why !== undefined) back.set(r.key, whyWord(why)); }
        continue;
      }
      for (const r of rs) {
        posts++;
        const out = rowOutcome(await postForm('/clear', { root, id: r.id, nonce, ...(j.force ? { force: '1' } : {}) }));
        if (!out.ok) { back.set(r.key, out.why); lost ||= out.lost; }
      }
    }
    const failed = [...back.keys()];
    mark(failed, false);
    setErrors((e) => { const n = new Map(e); back.forEach((w, k) => { if (w) n.set(k, w); }); return n; });
    if (lost) own(j, () => ({ job: j, kind: 'error', what: `沒送到 station：${location.host} 沒回應。`, when: `這 ${failed.length} 個都還沒清，已放回「停了沒收」。`, retry: { ...j, keys: failed } }));
    else if (failed.length) own(j, () => ({ job: j, kind: 'error', what: `清掉 ${j.keys.length - failed.length} 個，${failed.length} 個沒清。`, when: '沒清的放回「停了沒收」最上面，寫著原因。', show: true }));
    else own(j, (n) => ({ ...n, kind: 'done', when: sentWord(posts, byRoot.size) }));
    q.reload();
  };
  const commit = () => {
    const j = job.current;
    job.current = null; setLeft(0);
    if (j) { setNote((n) => n && { ...n, kind: 'done', when: '送給 station 中…' }); void send(j); }
  };
  const clear = (keys: string[], force: boolean, bulk: boolean) => {
    if (!keys.length || offline) return;
    if (job.current) commit();
    const j = { keys, force, bulk };
    job.current = j;
    mark(keys, true);
    onCleared(keys);
    // 按下的按鈕（例如「再送一次」）可能跟著 toast 換掉，focusout 不一定來；新的倒數從沒停住開始。
    setHeld(false);
    focusTo.current = () => find(`${T}[data-action="clear"], ${T}[data-action="clear-row"]`) ?? find('[data-block="list-undo"] [data-action="undo"]');
    setErrors((e) => { const n = new Map(e); keys.forEach((k) => n.delete(k)); return n; });
    const one = !bulk && keys.length === 1 ? rows.find((r) => r.key === keys[0]) : undefined;
    setNote({ job: j, kind: 'sent', what: one ? `已清掉${nameOf(one)}，移到「已結束」` : `已清掉 ${keys.length} 個停了沒收的 session，移到「已結束」`, when: '' });
    setLeft(UNDO_S);
  };
  const undo = () => {
    const j = job.current;
    job.current = null; setLeft(0); setNote(null);
    if (!j) return;
    mark(j.keys, false);
    focusTo.current = () => [...document.querySelectorAll(T + 'tr[data-key]')].find((t) => t.getAttribute('data-key') === j.keys[0])?.querySelector<HTMLElement>('[data-action="clear-row"]')
      ?? find(T + '[data-action="clear"]') ?? find('#list-q');
  };
  const dismiss = () => { if (job.current) commit(); setNote(null); focusTo.current = () => find('#list-q'); };
  useEffect(() => { const to = focusTo.current; focusTo.current = null; to?.()?.focus(); });
  useEffect(() => {
    if (left <= 0 || held) return;
    const t = setTimeout(() => (left === 1 ? commit() : setLeft(left - 1)), 1000);
    return () => clearTimeout(t);
  }, [left, held]);
  useEffect(() => () => { const j = job.current; job.current = null; if (j) void send(j); }, []);

  const toast = note && (
    <div data-block="list-undo" data-state={note.kind} className="ls-toast" role={note.kind === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      {note.kind !== 'error' && <CircleCheck className="size-4 shrink-0 text-[var(--sd-ok)]" aria-hidden="true" />}
      <div className="min-w-0 flex-1">
        <p className="m-0 [overflow-wrap:anywhere]">{note.kind === 'error' ? <><b>{note.what}</b>{note.when}</> : note.what}</p>
        {note.kind !== 'error' && <p className="m-0 text-xs text-muted-foreground">{note.kind === 'sent' ? `${left} 秒內可以復原；之後才真的送給 station。` : note.when}</p>}
      </div>
      {note.kind === 'sent' && <Button variant="outline" size="sm" data-action="undo" onClick={undo}>復原清除</Button>}
      {note.retry && <Button variant="outline" size="sm" data-action="retry" onClick={() => note.retry && clear(note.retry.keys, note.retry.force, note.retry.bulk)}>再送一次</Button>}
      {note.show && <Button variant="outline" size="sm" data-action="show-refused" onClick={() => document.querySelector('.ls-err')?.scrollIntoView?.({ block: 'center' })}>看沒清掉的</Button>}
      <Button variant="ghost" size="icon" data-action="dismiss" aria-label="關閉通知" onClick={dismiss}><X aria-hidden="true" /></Button>
    </div>
  );
  return { cleared, errors, offline, clear, toast };
}

export function List(props: PageProps) {
  const { data, load, now, route, reload } = props;
  const rows = useMemo(() => rowsOf(data?.sessions ?? []), [data]);
  const [f, setF] = useState<Filter>(() => ({ ...START, reg: route.query.get('reg') ?? '' }));
  const [picked, setPicked] = useState<string[]>([]);
  const act = useClear(rows, props, (keys) => setPicked((p) => p.filter((k) => !keys.includes(k))));
  const rawProjects = data?.projects, rawPlugin = data?.plugin;
  const projects: Project[] = Array.isArray(rawProjects) ? rawProjects : [];
  const plugin = typeof rawPlugin === 'string' ? rawPlugin : '<plugin>';
  const c = countsOf(rows, act.cleared), v = viewOf(rows, f, act.cleared);
  v.stale.sort((a, b) => Number(act.errors.has(b.key)) - Number(act.errors.has(a.key)));
  const label = (root: string) => c.regs.get(root)?.label ?? root;
  const set = (x: Partial<Filter>) => setF((o) => ({ ...o, ...x, page: 1 }));
  const reset = () => setF((o) => ({ ...START, sort: o.sort, dir: o.dir }));
  const sortBy = (k: SortKey) => setF((o) => ({ ...o, sort: k, page: 1, dir: o.sort === k ? (o.dir === 1 ? -1 : 1) : k === 'task' || k === 'stage' || k === 'state' ? 1 : -1 }));
  const onPick = (key: string, on: boolean) => setPicked((p) => [...p.filter((k) => k !== key), ...(on ? [key] : [])].slice(-2));
  const line: LineProps = { now, act, picked, onPick };
  const stages = [...c.stages.keys()].sort((a, b) => (ROUTE.indexOf(a) + 1 || 99) - (ROUTE.indexOf(b) + 1 || 99));
  const state = !data ? (load.loading ? 'loading' : 'error') : rows.length ? 'ok' : 'empty';
  const cmp = hrefOf('sessions') + '?cmp=' + encodeURIComponent(picked.map((k) => k.split('|')[0]).join(','));
  return (
    <div data-block="list-screen" className="flex max-w-[88rem] flex-col gap-6">
      <header data-block="list-head" className="flex flex-col gap-2">
        <nav aria-label="位置" className="flex items-center gap-1 text-xs text-muted-foreground">
          <a className="inline-flex min-h-6 items-center hover:text-foreground hover:underline" href={hrefOf('sessions')}>Sessions</a>
          <ChevronRight className="size-3" aria-hidden="true" /><span aria-current="page">全部清單</span>
        </nav>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="text-xl font-semibold">全部清單</h1>
          <p className="m-0 text-[13px] text-muted-foreground">{data ? <><span className="tabular-nums">{c.all}</span> 個 session · <span className="tabular-nums">{c.regs.size}</span> 個 registry</> : <Missing />}</p>
          <a className={'ms-auto inline-flex min-h-6 items-center text-[13px] ' + LINK} href={hrefOf('live')}>只看進行中的</a>
        </div>
      </header>
      <form data-block="list-filters" className="flex flex-wrap items-end gap-x-6 gap-y-4" role="search" aria-label="篩選清單" onSubmit={(e) => e.preventDefault()}>
        <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1 sm:max-w-96">
          <label htmlFor="list-q" className="text-xs text-muted-foreground">找 session</label>
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute start-2 size-4 text-muted-foreground" aria-hidden="true" />
            <input id="list-q" type="search" autoComplete="off" aria-describedby="list-q-help" placeholder="任務、id、registry 或要求" value={f.q} onChange={(e) => set({ q: e.target.value })}
              className="h-9 w-full min-w-0 rounded-md border border-input bg-background ps-8 pe-2 text-sm transition-colors duration-150 hover:border-ring" />
          </div>
          <span id="list-q-help" className="sr-only">比對任務名稱、session id、registry 與要求</span>
        </div>
        <fieldset className="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
          <legend className="text-xs text-muted-foreground">狀態</legend>
          <div className="flex flex-wrap gap-1">
            {(['all', 'live', 'stale', 'down'] as const).map((k) => (
              <label key={k} className="ls-chip">
                <input type="radio" name="list-st" value={k} checked={f.state === k} onChange={() => set({ state: k })} />
                <span>{k === 'all' ? '全部' : STATE_WORD[k]}</span><span className="text-xs tabular-nums opacity-80">{c[k]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Pick id="list-reg" label="Registry" value={f.reg} onPick={(reg) => set({ reg })}
          opts={[{ v: '', main: '全部', n: c.all }, ...[...c.regs].sort((a, b) => b[1].n - a[1].n).map(([root, g]) => ({ v: root, main: g.label, sub: root, n: g.n }))]} />
        <Pick id="list-stg" label="停在哪一站" value={f.stage} onPick={(stage) => set({ stage })} opts={[{ v: '', main: '全部', n: c.all }, ...stages.map((s) => ({ v: s, main: s, n: c.stages.get(s) ?? 0 }))]} />
        <p className="m-0 ms-auto flex min-h-9 items-center gap-2 text-[13px] text-muted-foreground" role="status">
          <span>符合 <span className="tabular-nums">{v.stale.length + v.rest.length}</span> 個</span>
          {(f.q || f.state !== 'all' || f.reg || f.stage) && <Button variant="ghost" size="sm" data-action="reset-filters" onClick={reset}>清掉篩選</Button>}
        </p>
      </form>
      {f.reg && <RegNote root={f.reg} p={projects.find((x) => x.root === f.reg)} n={c.regs.get(f.reg)?.n ?? 0} label={label(f.reg)} now={now} plugin={plugin} />}
      <div data-block="list-table" data-state={state} className="min-w-0" aria-busy={state === 'loading' || undefined}>
        <span id="no-transcript" className="sr-only">沒有對話紀錄的 session 沒有細節可比，不能勾。</span>
        {data && load.error && <p data-state="stale" className="mb-2 text-xs text-muted-foreground">{load.error.why} · 最後讀到 {readAtLabel(load.readAt)}，下面是那時的資料</p>}
        {state === 'error' ? (
          <div role="alert" className="flex flex-wrap items-center gap-4 rounded-lg border border-destructive/40 p-4 text-sm">
            <p className="m-0 flex-1"><b>讀不到清單。</b>{load.error?.why ?? '還沒讀到 station-data.js'}；{load.error?.next ?? '確認 station 還開著，再讀一次。'}</p>
            <Button variant="outline" onClick={reload}>重新讀取清單</Button>
          </div>
        ) : state === 'empty' ? (
          <p className="m-0 max-w-[65ch] text-sm"><b>還沒有 session。</b>在任何專案的 Claude Code 裡打 <code className="font-mono text-xs">/fankeel</code> 開一個任務，它就會出現在這裡，每 3 秒更新一次。</p>
        ) : (
          <>
            <div className="sd-scroll">
              <table className="ls-table">
                <caption className="sr-only">全部 session：停了沒收的排在最上面，其餘依{sortWord(f)}排</caption>
                <colgroup><col className="ls-w-pick" /><col /><col className="ls-w-stg" /><col className="ls-w-n" /><col className="ls-w-usd" /><col className="ls-w-st" /><col className="ls-w-d" /><col className="ls-w-d2" /><col className="ls-w-act" /></colgroup>
                <Head f={f} onSort={sortBy} />
                {state === 'loading'
                  ? <tbody>{Array.from({ length: 6 }, (_, i) => <tr key={i}><td colSpan={9}><span className="block h-4 w-3/5 bg-muted motion-safe:animate-pulse [animation-iteration-count:3]" /></td></tr>)}</tbody>
                  : <><StaleBody v={v} f={f} line={line} plugin={plugin} /><RestBody v={v} f={f} line={line} label={label} onReset={reset} /></>}
              </table>
            </div>
            <Pager n={v.rest.length} f={f} stale={v.stale.length > 0} onPage={(page) => setF((o) => ({ ...o, page }))} />
          </>
        )}
      </div>
      {picked.length > 0 && (
        <div data-block="list-selbar" className="ls-selbar" role="region" aria-label="勾來比較的 session">
          <span>已勾 <b className="tabular-nums">{picked.length}</b> 個</span>
          <span className="text-xs text-muted-foreground">最多兩個；再勾會換掉最早勾的</span>
          {picked.length < 2
            ? <Button variant="outline" size="sm" disabled data-action="compare">再勾一個才能比較</Button>
            : <Button size="sm" asChild data-action="compare"><a href={cmp}>比較這兩個</a></Button>}
          <Button variant="ghost" size="sm" data-action="unpick" onClick={() => setPicked([])}>取消勾選</Button>
        </div>
      )}
      {act.toast}
    </div>
  );
}
