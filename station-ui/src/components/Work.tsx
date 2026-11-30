// station-ui/src/components/Work.tsx — 工作頁（spec §3；synthesis.html ①③④⑦、mockup-F6.html）：左欄 Sessions／TODO、中間任務卡與分頁、
// 改的檔抽屜（預設在右，面板選單可移）。路由 #/work/<id>/<tab>?path=<檔>&left=todo&todo=<id>。分頁從 lib/worktabs.ts 來：
// gate、派工、經過、對話由 F2 在 Session.tsx 頂層註冊（下面的副作用 import 載入它；還沒註冊時就沒有那幾個分頁），diff 在這裡註冊、排第一。
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as RKeyboardEvent, PointerEvent as RPointerEvent, ReactNode } from 'react';
import { ChevronDown, ChevronUp, Copy, FileDiff, FolderOpen, ListTodo, PanelRight, Trash2, X } from 'lucide-react';
import { clockText, costByStage, detailOf, detailUrl, dollars, stageAt, took, type Detail } from '@/lib/detail';
import { getText, postForm, type Got } from '@/lib/fetch';
import { fetchDiff, fetchTree, type Hunk, type TreeEntry } from '@/lib/files';
import { PanelMenu, usePanel, useLayoutSync, type Place, type Side } from '@/lib/layout';
import { dayOf, usd } from '@/lib/model.js';
import type { Session } from '@/lib/model.js';
import { registerPage } from '@/lib/pages';
import { hrefOf } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import { NEED_WORD, costOf, lastOf, needOf, startOf, type Sess } from '@/lib/sessions';
import { registerWorkTab, workTab, workTabs } from '@/lib/worktabs';
import { toast } from 'sonner';
import { HOLD_MS, hold } from '@/lib/answer.js';
import { rowOutcome, staleOutcome, whyWord } from '@/lib/outcome';
import { Button } from '@/components/ui/button';
import { TodoPanel, plain, todoOrder, todoTone, type TodoEntry } from './TodoPanel';
import './Work.css';

import '@/components/Session';

/** 讀到的清單；字串是讀不到的原因（whyOf），null 是還在讀。 */
type Files = TreeEntry[] | string | null;
export type DiffRow = { kind: 'ctx' | 'add' | 'del'; old: number | null; new: number | null; text: string };
export type HistRow = { stage: string; took: string | null; answer: string | null; usd: string | null };
type TodoList = { pkey: string; folder: string | null; open: TodoEntry[] };
type Panel = ReturnType<typeof usePanel>;

const DAY = 864e5;
const ROW: Record<DiffRow['kind'], string | undefined> = { ctx: undefined, add: 'wk-d-add', del: 'wk-d-del' };
const MARK: Record<DiffRow['kind'], string> = { ctx: ' ', add: '+', del: '−' };
const Delta = ({ add, del }: { add: number | null; del: number | null }) => <span className="num"><span className="wk-add">+{add ?? 0}</span> <span className="wk-del">−{del ?? 0}</span></span>;
const base = (p: string) => p.split('/').pop() || p;
const dirOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '');
const countOf = (f: Files) => (Array.isArray(f) ? f.length : f === null ? '…' : '—');
/** fetch.ts 的 why 換成人話：network、not json、HTTP n 是它自己的字；其他是 station 回應的第一行，接在狀態碼後面。 */
function whyOf(g: Extract<Got<unknown>, { ok: false }>): string {
  if (g.why === 'network') return '連不上 station serve';
  if (g.why === 'not json') return 'station 回的不是 JSON';
  return 'station 回了 ' + g.status + (/^HTTP \d+$/.test(g.why) ? '' : '：' + g.why);
}
/** 在 hrefOf 的結果後面接 query：set 裡 null 是拿掉。 */
function withQuery(href: string, q: URLSearchParams, set: Record<string, string | null>): string {
  const next = new URLSearchParams(q);
  for (const [k, v] of Object.entries(set)) if (v === null) next.delete(k); else next.set(k, v);
  const s = next.toString();
  return href + (s ? '?' + s : '');
}

/** 這幾天裡，這個 session 的花費占全部 session 同幾天的幾 %；分母是 0 時 null。 */
export function shareOf(all: Sess[], s: Sess, days: Set<string>): number | null {
  const sum = (x: Sess) => (x.days ?? []).reduce((n, d) => n + (d.day && days.has(d.day) && typeof d.usd === 'number' ? d.usd : 0), 0);
  const total = all.reduce((n, x) => n + sum(x), 0);
  return total > 0 ? Math.round((sum(s) / total) * 100) : null;
}
export const lastDays = (now: number, n: number): Set<string> => new Set(Array.from({ length: n }, (_, i) => dayOf(now - i * DAY)));
/** 任務卡的關卡紀錄：seq 每一步一列；耗時到下一步（最後一步到現在），回答取那一站最後一個 gate 的答案，花費取 costByStage。 */
export function historyOf(d: Detail, now: number): HistRow[] {
  const seq = d.seq || [];
  const cost = new Map(costByStage(d).stages.map((g) => [g.stage, g.total]));
  const answers = new Map<string, string>();
  for (const e of d.events || []) {
    const st = e.kind === 'gate' ? stageAt(seq, e.t) : null, a = e.kind === 'gate' ? e.qs.map((q) => q.a).filter(Boolean).join('；') : '';
    if (st && a) answers.set(st, a);
  }
  return seq.map((x, i) => ({ stage: x.stage, took: took((seq[i + 1]?.at ?? now) - x.at), answer: answers.get(x.stage) ?? null, usd: cost.get(x.stage) ? dollars(cost.get(x.stage)!) : null }));
}
/** 一段 hunk 逐行配上舊、新行號（行首 ' '、'-'、'+'）。 */
export function diffRows(h: Hunk): DiffRow[] {
  let o = h.oldStart, n = h.newStart;
  return h.lines.map((l) => {
    const text = l.slice(1);
    if (l[0] === '+') return { kind: 'add', old: null, new: n++, text };
    if (l[0] === '-') return { kind: 'del', old: o++, new: null, text };
    return { kind: 'ctx', old: o++, new: n++, text };
  });
}
function todosOf(data: StationData | null): TodoList[] {
  const raw = (data as { projects?: unknown } | null)?.projects;
  const out: TodoList[] = [], seen = new Set<string>();
  for (const p of Array.isArray(raw) ? (raw as { todos?: TodoList[] }[]) : []) for (const t of p.todos ?? []) if (t && !seen.has(t.pkey)) { seen.add(t.pkey); out.push(t); }
  return out;
}

// 清掉（todo station-ui-20）：「現在」被拒時叫人到這裡按「仍然清掉」（Now.tsx 的 clearWord）。
const FRESH_MS = 12 * 3600e3; // lib/registry.js:24 STALE_MS：12 小時內有動作的 stale，station 不清，要 force
const LOST = '連不上 station serve；確認它還在跑再試一次';
const timers = { setTimeout: (f: () => void, t: number) => window.setTimeout(f, t), clearTimeout: (t: number) => window.clearTimeout(t) };
const nonceOf = (p: PageProps) => (typeof p.data?.nonce === 'string' ? p.data.nonce : '');
/** 停了 12 小時以上、station 會清的 stale session，依 registry（root）分組。 */
export function staleByRoot(all: Sess[], now: number): Map<string, Sess[]> {
  const out = new Map<string, Sess[]>();
  for (const s of all) if (s.state === 'stale' && s.root && now - lastOf(s) >= FRESH_MS) out.set(s.root, [...(out.get(s.root) ?? []), s]);
  return out;
}
/** 先扣 HOLD_MS，toast 上可復原；時間到才 send。send 回 null 是全清掉，字串是第一個沒清掉的原因；done 在送完或復原後跑。 */
function held(what: string, send: () => Promise<string | null>, done: () => void) {
  const h = hold(async () => {
    const why = await send();
    if (why === null) toast.success(what + '：清掉了', { description: '工作頁的 Sessions 清單裡仍查得到它。' });
    else toast.error(what + '：沒有全部清掉', { description: why });
    done();
  }, HOLD_MS, timers);
  toast(what, { description: HOLD_MS / 1000 + ' 秒內可以復原', duration: HOLD_MS, action: { label: '復原', onClick: () => { if (h.cancel()) done(); } } });
}
function ClearStale({ p, all }: { p: PageProps; all: Sess[] }) {
  const [busy, setBusy] = useState(false);
  const groups = staleByRoot(all, p.now);
  const n = [...groups.values()].reduce((k, l) => k + l.length, 0);
  if (!n) return null;
  const off = p.data?.serve !== true;
  const go = () => {
    setBusy(true);
    held('要清掉 ' + n + ' 個停了的 session', async () => {
      let why: string | null = null;
      for (const root of groups.keys()) {
        const out = staleOutcome(await postForm('/clear-stale', { root, nonce: nonceOf(p) }));
        if (!out) return LOST;
        const first = [...out.values()][0];
        if (first !== undefined && why === null) why = whyWord(first);
      }
      return why;
    }, () => { setBusy(false); p.reload(); });
  };
  return (
    <button type="button" className="wk-desk" data-action="clear-stale" disabled={busy || off} aria-busy={busy || undefined}
      title={off ? '這頁不是 station serve 給的，不能清；用 task.js clear' : '清掉停了 12 小時以上的 ' + n + ' 個 session'} onClick={go}>
      <Trash2 aria-hidden="true" />{busy ? '清除中…' : '清掉 ' + n + ' 個'}
    </button>
  );
}
function ForceClear({ s, p }: { s: Sess; p: PageProps }) {
  const [busy, setBusy] = useState(false);
  if (s.state !== 'stale' || !s.root) return null;
  const root = s.root;
  const off = p.data?.serve !== true;
  const go = () => {
    setBusy(true);
    held('要清掉「' + (s.task ?? s.id.slice(0, 8)) + '」', async () => {
      const r = rowOutcome(await postForm('/clear', { root, id: s.id, nonce: nonceOf(p), force: '1' }));
      return r.ok ? null : r.lost ? LOST : r.why;
    }, () => { setBusy(false); p.reload(); });
  };
  return (
    <button type="button" className="wk-desk" data-action="clear-row" disabled={busy || off} aria-busy={busy || undefined}
      title="這個 session 停了：確認它的 Claude Code 已經關了再按" onClick={go}>
      <Trash2 aria-hidden="true" />{busy ? '清除中…' : '仍然清掉'}
    </button>
  );
}

// 抽屜讀到的改動檔，diff 分頁拿來切上一個、下一個；以 session id 為鍵。
const changed = new Map<string, TreeEntry[]>();
function useChanged(s: Sess | null): Files {
  const [files, setFiles] = useState<Files>(null);
  useEffect(() => {
    if (!s?.pkey) return void setFiles(null);
    let alive = true;
    setFiles(changed.get(s.id) ?? null);
    void fetchTree({ project: s.pkey, mode: 'changes', scope: 'session:' + s.id }).then((g) => {
      if (!alive) return;
      if (!g.ok) return setFiles(whyOf(g));
      const list = g.data.entries.filter((e) => e.kind === 'file');
      changed.set(s.id, list); setFiles(list);
    });
    return () => { alive = false; };
  }, [s?.id, s?.pkey, String(s?.updated ?? '')]);
  return files;
}
/** 字串是讀不到的原因。 */
function useDetail(id: string, updated: unknown): Detail | string | null {
  const [d, setD] = useState<Detail | string | null>(null);
  useEffect(() => {
    let alive = true; setD(null);
    void getText(detailUrl(id)).then((r) => { if (alive) setD(r.ok ? detailOf(r.data, id) ?? 'station 回的內容讀不懂' : whyOf(r)); });
    return () => { alive = false; };
  }, [id, String(updated ?? '')]);
  return d;
}

function Splitter({ panel, label }: { panel: Panel; label: string }) {
  const tall = panel.side === 'bottom';
  const sign = panel.side === 'left' ? 1 : -1;
  const from = () => panel.width ?? (tall ? 220 : 280);
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget, start = tall ? e.clientY : e.clientX, w = from();
    el.setPointerCapture(e.pointerId);
    const move = (m: PointerEvent) => panel.setWidth(w + sign * ((tall ? m.clientY : m.clientX) - start));
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up);
  };
  const key = (e: RKeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowLeft: -16, ArrowUp: -16, ArrowRight: 16, ArrowDown: 16 }[e.key];
    if (d) { e.preventDefault(); panel.setWidth(from() + (tall ? -d : sign * d)); }
  };
  return <div role="separator" tabIndex={0} aria-orientation={tall ? 'horizontal' : 'vertical'} title={'拖曳調整' + label + (tall ? '高度' : '寬度')} className="wk-split" onPointerDown={down} onKeyDown={key} />;
}
function Dock({ id, label, panel, children }: { id: string; label: string; panel: Panel; children: ReactNode }) {
  const size = panel.width ?? undefined;
  const split = <Splitter panel={panel} label={label} />;
  return (
    <section className="wk-dock" data-panel={id} data-side={panel.side} aria-label={label + ' 面板'} style={panel.side === 'bottom' ? { height: size } : { width: size }}>
      {panel.side !== 'left' && split}
      <div className="wk-dock-in">{children}</div>
      {panel.side === 'left' && split}
    </section>
  );
}

function Left({ p, all, sel }: { p: PageProps; all: Sess[]; sel: Sess | null }) {
  const q = p.route.query;
  const todo = q.get('left') === 'todo';
  const here = hrefOf('work', sel?.id, p.route.tab);
  const todos = todosOf(p.data).filter((t) => !sel?.pkey || t.pkey === sel.pkey).flatMap((t) => t.open).sort(todoOrder);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const row = list.current?.querySelector('[aria-current]'), box = list.current?.closest('.wk-dock-in');
    // 900px 以下整頁直排、清單不自己捲：這時 scrollIntoView 會把整頁捲到最下面的 Sessions，離開中間的任務卡。
    if (row && box && box.scrollHeight > box.clientHeight) row.scrollIntoView({ block: 'nearest' });
  }, [sel?.id, todo]);
  return (
    <>
      <header className="wk-ph">
        <nav className="wk-seg" aria-label="左欄顯示">
          <a href={withQuery(here, q, { left: null })} aria-current={!todo || undefined}>Sessions <span className="num">{all.length}</span></a>
          <a href={withQuery(here, q, { left: 'todo' })} aria-current={todo || undefined}><ListTodo aria-hidden="true" />TODO <span className="num">{todos.length}</span></a>
        </nav>
        <ClearStale p={p} all={all} />
        <PanelMenu id="sessions" label="Sessions" />
      </header>
      {todo ? (
        <ul data-block="work-todo" className="wk-list">{todos.map((x, i) => {
          const t = todoTone(x, p.now);
          return <li key={x.id ?? i} data-need={t.tone || undefined}><a href={withQuery(here, q, { todo: x.id })}><span dir="auto" title={plain(x.title)}>{plain(x.title)}</span><span className="wk-tone" title={t.text}>{t.text}</span></a></li>;
        })}</ul>
      ) : (
        <ul ref={list} data-block="work-list" className="wk-list">{all.map((s) => {
          const label = s.task || s.id.slice(0, 8);
          return (
          <li key={s.id} data-row={s.id} data-need={needOf(s)} aria-current={s.id === sel?.id || undefined}><a href={withQuery(hrefOf('work', s.id), q, { path: null, todo: null })}>
            <span dir="auto" title={label}>{label}</span><span className="wk-tone" title={(s.stage ?? '') + ' · ' + NEED_WORD[needOf(s)]}>{s.stage ?? ''} · {NEED_WORD[needOf(s)]}</span></a></li>);
        })}</ul>
      )}
    </>
  );
}

function Changes({ s, p, files }: { s: Sess; p: PageProps; files: Files }) {
  const cur = p.route.query.get('path');
  return (
    // d-changes is the dock panel beside the card, not a card row, so the card mockup does not draw it; design.md Q6 asks "動了哪些 commit 和檔案" and this is where the file list lives.
    <div data-block="d-changes" className="wk-changes">
      <header className="wk-ph">
        <span className="wk-ph-t">改的檔 <span className="num">{countOf(files)}</span></span>
        <a className="wk-link" href={withQuery(hrefOf('files'), new URLSearchParams(), { project: s.pkey ?? null, scope: 'session:' + s.id, mode: 'diff' })}><FolderOpen aria-hidden="true" />到檔案頁</a>
        <PanelMenu id="changes" label="改的檔" />
      </header>
      {files === null ? <p className="wk-empty">讀取中…</p> : typeof files === 'string' ? <p className="wk-empty">讀不到改的檔：{files}</p> : !files.length ? <p className="wk-empty">這個 session 還沒有改到檔案。</p> : (
        <ul className="wk-files">{files.map((f) => (
          <li key={f.path} aria-current={f.path === cur || undefined}><a data-action="open-diff" href={withQuery(hrefOf('work', s.id, 'diff'), p.route.query, { path: f.path })} title={f.claimedBy ? f.claimedBy + ' 也在改這個檔' : f.path}>
            <span className="wk-dir">{dirOf(f.path)}</span>{base(f.path)}</a><Delta add={f.add} del={f.del} /></li>))}</ul>
      )}
    </div>
  );
}

function DiffPane({ s, p }: { s: Sess; p: PageProps }) {
  const path = p.route.query.get('path');
  const [hunks, setHunks] = useState<Hunk[] | null>(null);
  const [why, setWhy] = useState('');
  useEffect(() => {
    if (!path || !s.pkey) return;
    let alive = true;
    setHunks(null); setWhy('');
    void fetchDiff({ project: s.pkey, path, scope: 'session:' + s.id }).then((g) => {
      if (alive) { if (g.ok) setHunks(g.data.hunks); else setWhy(whyOf(g)); }
    });
    return () => { alive = false; };
  }, [s.id, s.pkey, path]);
  if (!path) return <p className="wk-empty">在改的檔裡點一個檔，這裡會出現它的 diff。</p>;
  const files = changed.get(s.id) ?? [];
  const i = files.findIndex((f) => f.path === path), f = files[i];
  const step = (d: number) => files[i + d] && p.go(withQuery(hrefOf('work', s.id, 'diff'), p.route.query, { path: files[i + d].path }));
  return (
    <div data-block="d-diff" className="wk-diff">
      <header className="wk-dbar">
        <code dir="auto"><span className="wk-dir">{dirOf(path)}</span>{base(path)}</code>
        {f && <Delta add={f.add} del={f.del} />}
        {i >= 0 && <span className="wk-dnav"><button type="button" aria-label="上一個檔" disabled={i === 0} onClick={() => step(-1)}><ChevronUp aria-hidden="true" /></button>
          <span className="num">{i + 1} / {files.length}</span>
          <button type="button" aria-label="下一個檔" disabled={i >= files.length - 1} onClick={() => step(1)}><ChevronDown aria-hidden="true" /></button></span>}
        <a className="wk-link" href={withQuery(hrefOf('files'), new URLSearchParams(), { project: s.pkey ?? null, path })}>在檔案頁看全文</a>
      </header>
      {hunks === null ? <p className="wk-empty">{why ? '讀不到 diff：' + why : '讀取中…'}</p> : !hunks.length ? <p className="wk-empty">沒有可顯示的差異（二進位檔或已經一樣）</p> : (
        <div className="wk-dbody">{hunks.map((h, k) => (
          <table key={k} className="wk-hunk"><tbody><tr className="wk-d-head"><td colSpan={3}>@@ −{h.oldStart} +{h.newStart} @@</td></tr>
            {diffRows(h).map((r, j) => <tr key={j} className={ROW[r.kind]}><td className="num">{r.old ?? ''}</td><td className="num">{r.new ?? ''}</td><td><pre>{MARK[r.kind]}{r.text}</pre></td></tr>)}
          </tbody></table>))}</div>
      )}
    </div>
  );
}
registerWorkTab({ key: 'diff', icon: FileDiff, label: 'diff', render: (s, p) => <DiffPane s={s as Sess} p={p} /> });

function Bar({ pct, label, fact }: { pct: number | null; label: string; fact: string }) {
  return <span className="wk-mini" data-fact={fact}>{label} <span className="wk-mini-bar"><span style={{ width: (pct ?? 0) + '%' }} /></span> <span className="num">{pct === null ? '—' : pct + '%'}</span></span>;
}
// 任務卡（handoff-sweep R15，docs/90-agent/records/task-20261129T142248/mockup.html 方向 A）：狀態 → 要求 → 做到了沒 → 還欠，繞圈與花費摺起來。
// 資料是 session 列的 taskRecord.card（lib/gatepage.js parseCardMd）；舊卡沒有的節是 null，畫成一句說明，不壞。
type CardStatusMd = { kind: 'landed' | 'stopped' | 'unrecorded'; stage: string | null; why: string | null; last: { head: string; picked: string } | null };
type CardPromise = { r: string; state: 'run' | 'commit' | 'none' | 'cut'; text: string; evidence: string };
type CardOwe = { who: 'you' | 'agent'; text: string; link: string | null };
type CardMd = { ask: string; commits: { sha: string; subject: string }[]; files: string[];
  status?: CardStatusMd | null; promises?: CardPromise[] | null; owed?: CardOwe[] | null; redo?: { n: number; by: 'stays' | 'moves' } | null };
type Rec = { dir: string; files: string[]; error: string | null; card: CardMd | null };
type CardSess = Sess & { taskRecord?: Rec | null };
const STATE_WORD: Record<CardPromise['state'], string> = { run: '有實跑', commit: '只有 commit', none: '沒做', cut: '劃掉' };
const STATE_ORDER = ['run', 'commit', 'none', 'cut'] as const;
const SHA = /^[0-9a-f]{7,40}$/;

/** 卡上提到的檔：只有檔名的接在這個任務的 records 目錄後面，開檔案頁。 */
export function fileHref(s: Sess, dir: string | null, p: string): string {
  const full = p.includes('/') || !dir ? p : dir + '/' + p;
  return withQuery(hrefOf('files'), new URLSearchParams(), { project: s.pkey ?? null, path: full });
}
/** 還欠一列的連結，只認 index 共用介面的四種：TODO id 開左欄那一條，gate／…關卡在這個 session 正等著回答時開 Gate 分頁（沒有開著的關卡，Gate 分頁是空的，所以不給連結），[字](#/…) 照它，repo 相對路徑開檔案頁；無與其他都是 null。 */
export function oweTarget(link: string | null, s: Sess): { href: string; to: string; title: string } | null {
  if (!link || link === '無') return null;
  const md = /^\[([^\]]*)\]\((#\/[^)]*)\)$/.exec(link);
  if (md) return { href: md[2], to: md[1] || '打開', title: md[2] };
  if (/^[a-z][\w-]*-\d+$/i.test(link)) return { href: withQuery(hrefOf('work', s.id), new URLSearchParams(), { todo: link }), to: 'TODO 條目', title: '在工作頁左欄打開這一條 TODO' };
  if (/^gate$/i.test(link) || /關卡$/.test(link)) return needOf(s) !== 'wait' ? null : { href: hrefOf('work', s.id, 'gate'), to: (s.stage ? s.stage + ' ' : '') + '關卡', title: '打開這個 session 的 Gate 分頁' };
  if (/^\[.*\]\(.*\)$/.test(link) || /\s/.test(link)) return null;
  return { href: fileHref(s, null, link), to: base(link), title: link };
}
/** 狀態列的一句：先講還欠幾件、幾件等你，再講承諾有幾項還沒做到（不重複做到了沒的計數）。 */
export function tallyLine(promises: CardPromise[] | null, owed: CardOwe[] | null): string {
  const o = owed ?? [], you = o.filter((x) => x.who === 'you').length;
  const head = o.length ? '還欠 ' + o.length + ' 件，' + you + ' 件等你' : '沒有還欠';
  if (!promises) return head + '。';
  if (!promises.length) return head + '；這個任務沒有列出承諾。';
  const short = promises.filter((x) => x.state === 'commit' || x.state === 'none').length;
  return head + '；' + promises.length + ' 項承諾裡' + (short ? ' ' + short + ' 項還沒做到。' : '每項都做到或劃掉了。');
}
const Who = ({ w }: { w: CardOwe['who'] }) => <span className="ca-who" data-who={w}>{w === 'you' ? '你' : 'agent'}</span>;

function CardStatus({ s, rec, need, wait }: { s: Sess; rec: Rec | null; need: string; wait: ReactNode }) {
  const c = rec?.card ?? null, st = c?.status ?? null;
  if (!rec || !c || !st) {
    const why = rec?.error ? '讀不到這個任務的紀錄：' + rec.error : c ? '這張卡是舊格式，沒有狀態行。' : '這個任務還沒有寫卡；任務停下（task.js down）時寫。';
    return <section className="ca-status" data-block="card-status" aria-label="狀態"><div className="ca-status-main">{wait}<p className="ca-meta">{why}</p></div></section>;
  }
  const title = st.kind === 'stopped' ? '停在 ' + (st.stage ?? '—') : st.kind === 'landed' ? '已收尾' : '收尾沒記錄';
  return (
    <section className="ca-status" data-block="card-status" data-state={st.kind} aria-label={'狀態：' + title}>
      <div className="ca-status-main">
        <h3 className="ca-status-h">{title}</h3>
        {st.kind !== 'landed' && <p className="ca-why" dir="auto">{st.why ?? '沒寫原因'}</p>}
        <p className="ca-tally">{tallyLine(c.promises ?? null, c.owed ?? null)}</p>
        <p className="ca-meta">{st.last && <>最後一題：{st.last.head} → <span dir="auto">{st.last.picked}</span> · </>}
          {rec.files.includes('land.md') ? <a className="sd-link" href={fileHref(s, rec.dir, 'land.md')}>land.md</a> : rec.dir.split('/').pop()}</p>
      </div>
      {need === 'wait' ? wait
        : st.kind === 'stopped' ? <Button size="sm" asChild><a href={hrefOf('work', s.id, 'gate')} data-action="open-gate">回 {st.stage} 關卡</a></Button>
        : st.kind === 'unrecorded' ? <Button variant="outline" size="sm" asChild><a href={hrefOf('work', s.id, 'trail')}>看經過分頁</a></Button> : null}
    </section>
  );
}

function PromiseRow({ x, s, dir, owed }: { x: CardPromise; s: Sess; dir: string | null; owed: CardOwe[] }) {
  const cut = x.state === 'cut';
  const mine = owed.filter((o) => new RegExp('(^|[^\\w])' + x.r + '(?!\\d)').test(o.text));
  const parts = x.evidence.split(/、\s*/).filter(Boolean);
  const ev = parts.map((e, i) => <span key={i}>{i > 0 && '、'}{SHA.test(e) ? <code className="sd-code">{e}</code>
    : /[/.]/.test(e) && !/\s/.test(e) ? <a className="sd-link" href={fileHref(s, dir, e)}>{base(e)}</a> : <span dir="auto">{e}</span>}</span>);
  return (
    <li className={cut ? 'ca-cut' : undefined}><details>
      <summary data-action="open-evidence"><span className="ca-st" data-s={x.state}>{STATE_WORD[x.state]}</span><span className="ca-r">{x.r}</span>
        <span className="ca-t" dir="auto">{x.text}</span><span className="ca-ev" title={x.evidence}>{SHA.test(x.evidence) ? <code className="sd-code">{x.evidence}</code> : base(x.evidence)}</span></summary>
      <dl className="ca-more">
        <dt>{cut ? '原因' : '證據'}</dt><dd>{cut ? <span dir="auto">{x.evidence}</span> : ev}</dd>
        {!cut && <><dt>還欠</dt><dd>{mine.length ? mine.map((o, i) => <span key={i}><Who w={o.who} /> {o.text} </span>) : <span className="sd-muted">沒有</span>}</dd></>}
      </dl>
    </details></li>
  );
}

function Promises({ list, owed, s, dir }: { list: CardPromise[] | null; owed: CardOwe[] | null; s: Sess; dir: string | null }) {
  const solo = 'ca-box' + (owed === null || !list || !list.length ? ' ca-box-solo' : '');
  if (!list || !list.length) {
    return (
      <section className={solo} data-block="card-promises" data-state="empty" aria-label="做到了沒">
        <header className="ca-box-h"><h3>做到了沒</h3></header>
        <div className="ca-empty">{list ? <><p><b>這個任務沒有列出承諾</b></p><p className="sd-muted">design.md 沒有 R 編號的承諾，卡上沒有項目可逐列對；要確認做完沒，對照上面的要求和「花費與改動」裡的 commit。</p></>
          : <p className="sd-muted">這張卡是舊格式，沒有「做到了沒」一節；任務再停下一次（task.js down）會重寫這張卡。</p>}</div>
      </section>
    );
  }
  const n = { run: 0, commit: 0, none: 0, cut: 0 };
  for (const x of list) n[x.state]++;
  return (
    <section className={solo} data-block="card-promises" aria-label="做到了沒">
      <header className="ca-box-h"><h3>做到了沒</h3>
        <p className="ca-sum">{STATE_ORDER.filter((k) => n[k]).map((k) => <span key={k}><b>{n[k]}</b> {STATE_WORD[k]}</span>)}<span>共 {list.length} 項承諾</span></p>
        <span className="ca-strip" aria-hidden="true" style={{ '--n': list.length } as CSSProperties}>{list.map((x, i) => <i key={i} data-s={x.state} />)}</span>
      </header>
      <ol className="ca-rows">{list.map((x) => <PromiseRow key={x.r} x={x} s={s} dir={dir} owed={owed ?? []} />)}</ol>
    </section>
  );
}

function Owed({ list, s }: { list: CardOwe[]; s: Sess }) {
  if (!list.length) return <section className="ca-owed" data-block="card-owed" data-state="empty" aria-label="還欠"><h3>沒有還欠</h3><p className="sd-muted">每項承諾都有實跑，或在關卡劃掉了。</p></section>;
  const you = list.filter((o) => o.who === 'you').length;
  const order = [...list].sort((a, b) => (a.who === 'you' ? 0 : 1) - (b.who === 'you' ? 0 : 1));
  return (
    <section className="ca-owed" data-block="card-owed" aria-label="還欠">
      <h3>還欠 {list.length} 件：{you} 件等你，{list.length - you} 件 agent 補</h3>
      <ul className="ca-owe">{order.map((o, i) => {
        const t = oweTarget(o.link, s);
        const body = <><Who w={o.who} /><span className="ca-owe-t" dir="auto">{o.text}</span>{t && <span className="ca-to">{t.to} <span className="ca-chev" aria-hidden="true">›</span></span>}</>;
        return <li key={i}>{t ? <a className="ca-owe-a" data-action="open-owed" href={t.href} title={t.title}>{body}</a> : <div className="ca-owe-a">{body}</div>}</li>;
      })}</ul>
    </section>
  );
}

function TaskCard({ s, p, all, files, openFiles }: { s: CardSess; p: PageProps; all: Sess[]; files: Files; openFiles(): void }) {
  const d = useDetail(s.id, s.updated);
  const [said, setSaid] = useState('');
  const route = s.route ?? [];
  const at = s.stage ? route.indexOf(s.stage) : -1;
  const need = needOf(s);
  const list = Array.isArray(files) ? files : [];
  const add = list.reduce((n, f) => n + (f.add ?? 0), 0), del = list.reduce((n, f) => n + (f.del ?? 0), 0);
  const resume = 'claude --resume ' + s.id;
  // 走 http 的區網、手機網址不是安全來源，navigator.clipboard 不存在。
  const copy = () => navigator.clipboard
    ? void navigator.clipboard.writeText(resume).then(() => setSaid('已複製：' + resume), () => setSaid('瀏覽器擋下剪貼簿，請手動複製：' + resume))
    : setSaid('這個網址不能用剪貼簿，請手動複製：' + resume);
  const rows = d && typeof d !== 'string' ? historyOf(d, p.now) : [];
  const rec = s.taskRecord ?? null, c = rec?.card ?? null, dir = rec?.dir ?? null;
  const title = s.task ?? s.id.slice(0, 8);
  const commits = c?.commits ?? [], redo = c?.redo ?? null;
  // card-wait is the waiting state of the status strip (回答／展開 beside a gate that is open): the card mockup draws only the stopped-state button 回 <stage> 關卡, so the strip is an added block the mockup does not draw; kept because an open gate is the state a session is usually in when the card is read.
  const wait = (
    <div data-block="card-wait" className="wk-wait" data-need={need}>
      {need === 'wait' ? <>卡在 {s.stage}，等你回答 <Button size="sm" data-action="answer" onClick={() => p.openGate(s.id)}>回答</Button> <Button variant="outline" size="sm" asChild><a href={hrefOf('work', s.id, 'gate')}>展開</a></Button></> : <>{s.stage ?? '—'} · {NEED_WORD[need]}</>}
    </div>
  );
  const laps = '退回 ' + (s.backtracks ?? 0) + ' 次' + (redo ? ' · 設計重來 ' + redo.n + ' 次（' + (redo.by === 'stays' ? '停留' : '退回') + '）' : '')
    + ' · 關卡回答 ' + rows.filter((r) => r.answer).length + ' 次';
  const spend = [took(p.now - startOf(s)) ?? '—', usd(costOf(s)) ?? '—', commits.length + ' commit', countOf(files) + ' 個檔'].join(' · ');
  return (
    <article data-block="task-card" className="wk-card ca">
      <header data-block="card-head" className="wk-card-head">
        <h2 dir="auto">{title}</h2>
        <span className="wk-route" aria-label={'第 ' + (at + 1) + ' 站，共 ' + route.length + ' 站：' + (s.stage ?? '')}>
          {route.map((r, i) => <span key={r + i} className="wk-dot" data-at={i < at ? 'done' : i === at ? 'now' : undefined} />)}
          <span className="wk-stage">{s.stage}</span>
        </span>
        <button type="button" className="wk-desk" title={'複製 ' + resume + '，在 Desktop 或終端機接著這段對話'} onClick={copy}><Copy aria-hidden="true" />複製接續指令</button>
        <ForceClear s={s} p={p} />
        <span role="status" aria-live="polite" className="wk-said">{said}</span>
      </header>
      <CardStatus s={s} rec={rec} need={need} wait={wait} />
      {c && <dl className="sd-kv-col ca-ask" data-block="card-ask"><div><dt>要求</dt><dd dir="auto">{c.ask && c.ask !== title ? c.ask : <span className="sd-muted">同上方標題</span>}</dd></div></dl>}
      {c && <Promises list={c.promises ?? null} owed={c.owed ?? null} s={s} dir={dir} />}
      {c && c.owed && <Owed list={c.owed} s={s} />}
      <details className="ca-fold" data-block="card-laps">
        <summary><span className="ca-fold-h">中間繞了幾圈</span><span className="ca-fold-v">{laps}</span></summary>
        {/* card-history is the body of card-laps: design.md Q5 "退回幾次、我在關卡選過什麼"; the mockup draws only the folded summary row. */}
        <table data-block="card-history" className="wk-hist">
          <caption>關卡紀錄</caption>
          <thead><tr><th>站</th><th>耗時</th><th>關卡回答</th><th>花費</th></tr></thead>
          <tbody>{rows.length ? rows.map((r, i) => <tr key={i}><td>{r.stage}</td><td className="num">{r.took ?? '—'}</td><td dir="auto">{r.answer ?? '—'}</td><td className="num">{r.usd ?? '—'}</td></tr>)
            : <tr><td colSpan={4} className="wk-empty">{typeof d === 'string' ? '讀不到關卡紀錄：' + d : d ? '還沒有走過任何一站。' : '讀取中…'}</td></tr>}</tbody>
        </table>
      </details>
      <details className="ca-fold" data-block="card-spend">
        <summary><span className="ca-fold-h">花費與改動</span><span className="ca-fold-v">{spend}</span></summary>
        {/* card-facts is the body of card-spend: design.md Q6 "花了多少時間和 token"; the mockup draws only the folded summary row. */}
        <dl data-block="card-facts" className="wk-facts">
          <div><dt>開始</dt><dd className="num">{clockText(startOf(s) || null) ?? '—'}</dd></div>
          <div><dt>經過</dt><dd className="num">{took(p.now - startOf(s)) ?? '—'}</dd></div>
          <div data-fact="usd"><dt>這個任務花了</dt><dd className="num">{usd(costOf(s)) ?? '—'}</dd>
            <dd className="wk-shares"><Bar pct={shareOf(all, s, lastDays(p.now, 1))} label="今天" fact="today" /><Bar pct={shareOf(all, s, lastDays(p.now, 7))} label="本週" fact="week" /></dd></div>
          <div data-fact="files"><dt>改的檔</dt><dd><button type="button" className="wk-link num" onClick={openFiles}>{countOf(files)}</button> <Delta add={add} del={del} /></dd></div>
        </dl>
        {commits.length > 0 && <ol className="sd-list ca-commits">{commits.map((x) => <li key={x.sha}><code className="sd-code">{x.sha.slice(0, 9)}</code> <span dir="auto">{x.subject}</span></li>)}</ol>}
      </details>
    </article>
  );
}

export function Work(p: PageProps) {
  useLayoutSync(p.data);
  const all = useMemo(() => [...((p.data?.sessions ?? []) as Sess[])].sort((a, b) => lastOf(b) - lastOf(a)), [p.data]);
  const sel = all.find((s) => s.id === p.route.id) ?? (p.route.id ? null : all[0] ?? null);
  const left = usePanel('sessions', 'left');
  const drawer = usePanel('changes', 'right');
  const files = useChanged(sel);
  const asked = p.route.tab ?? 'card';
  // 舊網址的 cost、plan 這類分頁（#/s/<id>/plan、/f/<id>/plan）沒有對應的工作分頁：落到任務卡，不畫佔位字（todo station-ui-18）。
  const tab = asked === 'card' || workTab(asked) ? asked : 'card';
  const q = p.route.query;
  const [peek, setPeek] = useState(false);
  useEffect(() => setPeek(false), [tab]);
  // 換分頁時內容從頭開始：從任務卡下方點「還欠」進 Gate 分頁，不能帶著任務卡捲下去的位置，把問題標題壓到分頁列底下。
  const pane = useRef<HTMLDivElement>(null);
  useEffect(() => { pane.current?.scrollTo?.(0, 0); }, [tab, sel?.id]);
  // Gate 與派工分頁要寬：抽屜自己收起，不寫回位置（synthesis.html ⑦⑨）。
  const tucked = (tab === 'gate' || tab === 'dispatch') && !peek;
  const slots: Record<Side, ReactNode[]> = { left: [], right: [], bottom: [] };
  const put = (side: Place, node: ReactNode) => { if (side !== 'hidden') slots[side].push(node); };
  put(left.side, <Dock key="sessions" id="sessions" label="Sessions" panel={left}><Left p={p} all={all} sel={sel} /></Dock>);
  if (sel && !tucked) put(drawer.side, <Dock key="changes" id="changes" label="改的檔" panel={drawer}><Changes s={sel} p={p} files={files} /></Dock>);
  const openFiles = () => { setPeek(true); if (drawer.side === 'hidden') drawer.setSide('right'); };
  const todoId = q.get('todo');
  const todos = todosOf(p.data).filter((t) => !sel?.pkey || t.pkey === sel.pkey);
  const open = todos.flatMap((t) => t.open).sort(todoOrder);
  const ti = open.findIndex((x) => x.id === todoId);
  const path = q.get('path');
  const reg = tab === 'card' ? null : workTab(tab);
  let body: ReactNode;
  if (todoId) {
    body = <TodoPanel id={todoId} entry={open[ti] ?? null} folder={todos.find((t) => t.open.includes(open[ti]))?.folder ?? null} closeHref={withQuery(hrefOf('work', sel?.id, p.route.tab), q, { todo: null })}
      index={ti + 1} count={open.length} onStep={(d) => open[ti + d]?.id && p.go(withQuery(hrefOf('work', sel?.id, p.route.tab), q, { todo: open[ti + d].id }))} />;
  } else if (!sel) {
    body = <p className="wk-empty">{!p.data ? '讀取中…' : p.route.id ? '找不到這個 session（連結可能過期了）。' + (all.length ? '從左邊的 Sessions 列表挑一個。' : '')
      : '還沒有 session。在任一個專案資料夾開 Claude Code 跑 /fankeel，就會出現在這裡。'}</p>;
  } else if (tab === 'card') {
    body = <TaskCard s={sel} p={p} all={all} files={files} openFiles={openFiles} />;
  } else {
    body = reg ? reg.render(sel as Session, p) : <TaskCard s={sel} p={p} all={all} files={files} openFiles={openFiles} />;
  }
  const tabHref = (t: string) => withQuery(t === 'card' ? hrefOf('work', sel?.id) : hrefOf('work', sel?.id, t), q, { todo: null });
  return (
    <div className="wk" data-block="work">
      {slots.left.length > 0 && <div className="wk-slot" data-slot="left">{slots.left}</div>}
      {left.side === 'hidden' && <button type="button" className="wk-handle" title="叫回 Sessions 面板" aria-label="叫回 Sessions 面板" onClick={() => left.setSide('left')} />}
      <div className="wk-mid">
        <main className="wk-centre" aria-label="中間：任務卡與打開的分頁">
          {sel && (
            <nav data-block="work-tabs" className="wk-tabs" aria-label="分頁">
              <a href={tabHref('card')} aria-current={tab === 'card' || undefined}>任務卡</a>
              {workTabs().map((t) => t.key !== 'diff' ? (
                <a key={t.key} href={tabHref(t.key)} aria-current={tab === t.key || undefined} data-tab={t.key}><t.icon aria-hidden="true" />{t.label}</a>
              ) : path ? (
                <span key="diff" className="wk-tab-file" data-tab="diff" aria-current={tab === 'diff' || undefined}>
                  <a href={tabHref('diff')} className="num"><t.icon aria-hidden="true" />{base(path)}</a>
                  <a href={withQuery(hrefOf('work', sel.id), q, { path: null })} aria-label={'關閉 ' + base(path) + ' 分頁'}><X aria-hidden="true" /></a>
                </span>
              ) : null)}
              <span className="wk-tabs-sp" />
              {(tucked || drawer.side === 'hidden') && <button type="button" className="wk-ib" aria-label="打開改的檔面板" title="打開改的檔面板" onClick={openFiles}><PanelRight aria-hidden="true" /></button>}
            </nav>
          )}
          <div className="wk-pane" ref={pane}>{body}</div>
        </main>
        {slots.bottom.length > 0 && <div className="wk-slot" data-slot="bottom">{slots.bottom}</div>}
      </div>
      {slots.right.length > 0 && <div className="wk-slot" data-slot="right">{slots.right}</div>}
    </div>
  );
}

registerPage('work', (p) => <Work {...p} />);
